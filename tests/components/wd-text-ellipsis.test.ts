import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdTextEllipsis from '@/uni_modules/wot-ui/components/wd-text-ellipsis/wd-text-ellipsis.vue'
import { splitGraphemes, splitGraphemesFallback } from '@/uni_modules/wot-ui/components/wd-text-ellipsis/graphemes'
import {
  applyProbeResults,
  buildPrefix,
  buildReferenceText,
  buildTruncatedText,
  createSearchRange,
  estimateFitCount,
  fitsWithinRows,
  isSearchSettled,
  normalizeContent,
  normalizeRows,
  planProbeCounts,
  runTextEllipsisMeasurement,
  TEXT_ELLIPSIS_DOTS,
  type TextEllipsisBaseMetrics
} from '@/uni_modules/wot-ui/components/wd-text-ellipsis/engine'
import type { TextEllipsisExpose } from '@/uni_modules/wot-ui/components/wd-text-ellipsis/types'
import { Locale } from '@/uni_modules/wot-ui/locale'
import enUS from '@/uni_modules/wot-ui/locale/lang/en-US'

/**
 * 说明：jsdom 没有排版能力。以下组件用例用“字素宽度 + 逐字换行”的确定性模型模拟 selector query，
 * 只验证测量调度、截断搜索、事件与状态契约，不代表任何真实平台的排版结果。
 */

const LINE_HEIGHT = 20
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const isH5 = (process.env.UNI_PLATFORM || 'h5') === 'h5'

function graphemeWidth(grapheme: string): number {
  if (grapheme === '\u2060') return 0
  return /^[\x20-\x7e]$/.test(grapheme) ? 8 : 16
}

interface LayoutAtom {
  width: number
  breakLine?: boolean
}

function collectAtoms(node: Node, atoms: LayoutAtom[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    for (const { segment } of segmenter.segment(node.textContent || '')) {
      atoms.push(segment === '\n' || segment === '\r\n' ? { width: 0, breakLine: true } : { width: graphemeWidth(segment) })
    }
    return
  }
  if (!(node instanceof Element)) return
  if (node.classList.contains('wd-text-ellipsis__placeholder')) {
    const match = /width:\s*([\d.]+)px/.exec(node.getAttribute('style') || '')
    atoms.push({ width: match ? Number(match[1]) : 0 })
    return
  }
  if (node.classList.contains('wd-text-ellipsis__action') || node.classList.contains('wd-text-ellipsis__probe-action')) {
    // 操作文字 white-space: nowrap，作为整体换行。
    atoms.push({ width: measureInline(node) })
    return
  }
  node.childNodes.forEach((child) => collectAtoms(child, atoms))
}

function measureInline(element: Element): number {
  let width = 0
  for (const { segment } of segmenter.segment(element.textContent || '')) width += graphemeWidth(segment)
  return width
}

function layoutHeight(element: Element, containerWidth: number): number {
  const atoms: LayoutAtom[] = []
  element.childNodes.forEach((child) => collectAtoms(child, atoms))
  let lines = 1
  let x = 0
  for (const atom of atoms) {
    if (atom.breakLine) {
      lines++
      x = 0
      continue
    }
    if (x > 0 && x + atom.width > containerWidth) {
      lines++
      x = atom.width
    } else {
      x += atom.width
    }
  }
  return lines * LINE_HEIGHT
}

interface LayoutController {
  width: number
  queries: Array<Array<{ selector: string; all: boolean }>>
  paused: boolean
  pending: Array<() => void>
  release: () => void
  releaseNext: () => void
}

function installLayout(initialWidth = 160): LayoutController {
  const controller: LayoutController = {
    width: initialWidth,
    queries: [],
    paused: false,
    pending: [],
    release() {
      const list = controller.pending
      controller.pending = []
      list.forEach((run) => run())
    },
    releaseNext() {
      const run = controller.pending.shift()
      run?.()
    }
  }
  ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
    const ops: Array<{ selector: string; all: boolean }> = []
    let root: Element | null = null
    const query: any = {
      in(scope: any) {
        root = scope && scope.$el instanceof Element ? scope.$el : null
        return query
      },
      select(selector: string) {
        ops.push({ selector, all: false })
        return { boundingClientRect: () => query }
      },
      selectAll(selector: string) {
        ops.push({ selector, all: true })
        return { boundingClientRect: () => query }
      },
      exec(callback: (result: unknown) => void) {
        controller.queries.push([...ops])
        // 与小程序视图层一致：exec 时按当时布局取快照，结果异步返回。
        const measure = (element: Element) => {
          if (element.classList.contains('wd-text-ellipsis__body')) return { width: controller.width, height: 0 }
          if (element.classList.contains('wd-text-ellipsis__action')) return { width: measureInline(element), height: LINE_HEIGHT }
          return { width: controller.width, height: layoutHeight(element, controller.width) }
        }
        const snapshot = ops.map((op) => {
          const nodes = root ? Array.from(root.querySelectorAll(op.selector)) : []
          if (op.all) return nodes.map(measure)
          return nodes[0] ? measure(nodes[0]) : null
        })
        const run = () => callback(snapshot)
        if (controller.paused) controller.pending.push(run)
        else void Promise.resolve().then(run)
      }
    }
    return query
  })
  return controller
}

async function settle(times = 30) {
  for (let index = 0; index < times; index++) {
    await flushPromises()
  }
}

function displayText(wrapper: ReturnType<typeof mount>): string {
  return wrapper.get('.wd-text-ellipsis__content').text()
}

function visibleContent(wrapper: ReturnType<typeof mount>): string {
  return wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text > text').text()
}

const LONG_TEXT =
  '那一天我二十一岁，在我一生的黄金时代。我有好多奢望。我想爱，想吃，还想在一瞬间变成天上半明半暗的云。后来我才知道，生活就是个缓慢受锤的过程。'

describe('TextEllipsis 字素簇切分', () => {
  const cases: Array<[string, string[]]> = [
    ['👨‍👩‍👧‍👦家', ['👨‍👩‍👧‍👦', '家']],
    ['👍🏽👍🏿', ['👍🏽', '👍🏿']],
    ['🇨🇳🇺🇸🇯', ['🇨🇳', '🇺🇸', '🇯']],
    ['1️⃣#️⃣', ['1️⃣', '#️⃣']],
    ['e\u0301a\u0308', ['e\u0301', 'a\u0308']],
    ['a\r\nb', ['a', '\r\n', 'b']],
    ['\u1100\u1161\u11a8한', ['\u1100\u1161\u11a8', '한']],
    ['❤️‍🔥ok', ['❤️‍🔥', 'o', 'k']],
    ['🏴󠁧󠁢󠁥󠁮󠁧󠁿!', ['🏴󠁧󠁢󠁥󠁮󠁧󠁿', '!']],
    ['中文 English', ['中', '文', ' ', 'E', 'n', 'g', 'l', 'i', 's', 'h']]
  ]

  test.each(cases)('回退实现保持字素簇完整：%s', (input, expected) => {
    expect(splitGraphemesFallback(input)).toEqual(expected)
    expect(splitGraphemes(input)).toEqual(expected)
  })

  test('回退实现与 Intl.Segmenter 在 emoji、变音符、换行、中文长串上一致', () => {
    const corpus = [
      LONG_TEXT,
      '🧑🏻‍💻写代码😀😃🫠🫶🏾🇭🇰🇹🇼',
      'Ünïcödé café naïve résumé coöperate',
      'line1\nline2\r\nline3\ttab',
      'ส้มตำ กินข้าว',
      'مرحبا بالعالم',
      'שָׁלוֹם',
      'Supercalifragilisticexpialidocious1234567890'
    ]
    for (const text of corpus) {
      const native = Array.from(segmenter.segment(text), (part) => part.segment)
      expect(splitGraphemesFallback(text)).toEqual(native)
    }
  })

  test('孤立代理项单独成簇，不与相邻字符合并', () => {
    expect(splitGraphemesFallback('a\ud83dz')).toEqual(['a', '\ud83d', 'z'])
  })
})

describe('TextEllipsis 截断引擎', () => {
  test('规范化行数与内容', () => {
    expect(normalizeRows(3)).toBe(3)
    expect(normalizeRows(2.9)).toBe(2)
    expect(normalizeRows('4')).toBe(4)
    expect(normalizeRows(0)).toBe(1)
    expect(normalizeRows(-2)).toBe(1)
    expect(normalizeRows(Number.NaN)).toBe(1)
    expect(normalizeRows(Infinity)).toBe(1)
    expect(normalizeContent(undefined)).toBe('')
    expect(normalizeContent(null)).toBe('')
    expect(normalizeContent(12)).toBe('12')
    expect(buildReferenceText(3).split('\n')).toHaveLength(3)
  })

  test('前缀去掉末尾空白并只在字素簇边界截断', () => {
    const graphemes = splitGraphemes('你好 \n 👨‍👩‍👧世界')
    expect(buildPrefix(graphemes, 4)).toBe('你好')
    expect(buildPrefix(graphemes, 6)).toBe('你好 \n 👨‍👩‍👧')
    expect(buildTruncatedText(graphemes, 0)).toBe(TEXT_ELLIPSIS_DOTS)
    expect(buildTruncatedText(graphemes, 99)).toBe('你好 \n 👨‍👩‍👧世界...')
  })

  test('半行容差：rows 行内的亚像素误差视为放得下，多出一行视为溢出', () => {
    expect(fitsWithinRows(60, 60, 3)).toBe(true)
    expect(fitsWithinRows(69.5, 60, 3)).toBe(true)
    expect(fitsWithinRows(70, 60, 3)).toBe(false)
    expect(fitsWithinRows(80, 60, 3)).toBe(false)
  })

  test('候选规划：少量候选全部测量，大区间等距取点并包含首尾', () => {
    expect(planProbeCounts({ low: -1, high: 5 }, 8)).toEqual([0, 1, 2, 3, 4])
    const counts = planProbeCounts({ low: -1, high: 100 }, 8)
    expect(counts[0]).toBe(0)
    expect(counts[counts.length - 1]).toBe(99)
    expect(counts).toHaveLength(8)
    const hinted = planProbeCounts({ low: -1, high: 1000 }, 8, 300)
    expect(Math.min(...hinted)).toBeGreaterThanOrEqual(200)
    expect(Math.max(...hinted)).toBeLessThanOrEqual(400)
    expect(planProbeCounts({ low: 9, high: 10 }, 8)).toEqual([])
  })

  test('非单调结果仍严格收缩区间，最终数量一定被实测确认', () => {
    const range = applyProbeResults(createSearchRange(100), [
      { count: 10, fits: true },
      { count: 20, fits: false },
      { count: 30, fits: true },
      { count: 40, fits: false }
    ])
    expect(range).toEqual({ low: 10, high: 20 })
    expect(isSearchSettled({ low: 10, high: 11 })).toBe(true)
    expect(estimateFitCount(100, 2, 200, 40)).toBe(20)
  })

  function simulate(width: number, rows: number, total: number, perLine: number) {
    const graphemes = Array.from({ length: total }, () => '字')
    const heightFor = (count: number, extra: number) => Math.ceil((count + extra) / perLine) * LINE_HEIGHT
    return { graphemes, heightFor, width, rows }
  }

  test('运行器找到 rows 行内可放下的最长前缀并按批次测量', async () => {
    const { graphemes, heightFor } = simulate(160, 3, 200, 10)
    const probeBatches: number[][] = []
    const outcome = await runTextEllipsisMeasurement({
      graphemes,
      rows: 3,
      needTruncation: true,
      isStale: () => false,
      measureBase: async () => ({ width: 160, fullHeight: heightFor(200, 0), referenceHeight: 3 * LINE_HEIGHT }),
      measureProbes: async (counts) => {
        probeBatches.push(counts)
        // 候选 = 前缀 + 省略符（3 个半宽字）+ “展开”（2 个全宽字），折合 3.5 个全宽字。
        return counts.map((count) => heightFor(count, 3.5))
      }
    })
    expect(outcome).toMatchObject({ status: 'overflow', count: 26, noFit: false })
    expect(probeBatches.length).toBeLessThanOrEqual(4)
    probeBatches.forEach((batch) => expect(batch.length).toBeLessThanOrEqual(8))
  })

  test('运行器：放得下、宽度未知、读取失败、过期与仅判断溢出', async () => {
    const base = (metrics: Partial<TextEllipsisBaseMetrics> | null) => async () =>
      metrics && ({ width: 160, fullHeight: 40, referenceHeight: 40, ...metrics } as TextEllipsisBaseMetrics)
    const common = { graphemes: ['a', 'b'], rows: 2, needTruncation: true, isStale: () => false, measureProbes: async () => [20] }
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: base({}) })).toEqual({ status: 'fit', width: 160 })
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: base({ width: 0 }) })).toEqual({ status: 'unknown-width' })
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: base(null) })).toEqual({ status: 'failed' })
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: base({ referenceHeight: 0 }) })).toEqual({ status: 'failed' })
    expect(await runTextEllipsisMeasurement({ ...common, isStale: () => true, measureBase: base({}) })).toEqual({ status: 'stale' })
    expect(await runTextEllipsisMeasurement({ ...common, needTruncation: false, measureBase: base({ fullHeight: 80 }) })).toEqual({
      status: 'overflow',
      width: 160,
      count: null,
      rounds: 0
    })
    expect(await runTextEllipsisMeasurement({ ...common, requireActionWidth: true, measureBase: base({ fullHeight: 80 }) })).toEqual({
      status: 'failed'
    })
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: base({ fullHeight: 80 }), measureProbes: async () => null })).toEqual({
      status: 'failed'
    })
  })

  test('运行器：连省略符和操作都放不下时保留 0 个字素，操作仍可见', async () => {
    const outcome = await runTextEllipsisMeasurement({
      graphemes: ['长', '文'],
      rows: 1,
      needTruncation: true,
      isStale: () => false,
      measureBase: async () => ({ width: 10, fullHeight: 40, referenceHeight: 20 }),
      measureProbes: async (counts) => counts.map(() => 40)
    })
    expect(outcome).toMatchObject({ status: 'overflow', count: 0, noFit: true })
  })
})

describe('WdTextEllipsis 组件契约（jsdom 布局模型）', () => {
  const originalQuery = (globalThis as any).uni.createSelectorQuery
  let layout: LayoutController

  beforeEach(() => {
    layout = installLayout(160)
  })

  afterEach(() => {
    ;(globalThis as any).uni.createSelectorQuery = originalQuery
    Locale.use('zh-CN')
    document.body.innerHTML = ''
  })

  test('短文本不显示操作，也不改变原文与布局', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: '慢慢来，不要急' }, attachTo: document.body })
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).toContain('is-clamped')
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    expect(visibleContent(wrapper)).toBe('慢慢来，不要急')
    expect(wrapper.find('.wd-text-ellipsis__mirror').exists()).toBe(false)
    wrapper.unmount()
  })

  test('长文本收起后不超过 rows 行，省略符紧跟可见文字且操作在末行', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 2 }, attachTo: document.body })
    await settle()
    const shown = visibleContent(wrapper)
    expect(shown.endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    expect(LONG_TEXT.startsWith(shown.slice(0, -TEXT_ELLIPSIS_DOTS.length))).toBe(true)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开')
    expect(layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, 160)).toBe(2 * LINE_HEIGHT)
    // 再多一个字素就会溢出，确认取到的是最长前缀。
    const graphemes = splitGraphemes(LONG_TEXT)
    const kept = splitGraphemes(shown.slice(0, -TEXT_ELLIPSIS_DOTS.length)).length
    const probe = document.createElement('text')
    probe.innerHTML = `<text>${buildTruncatedText(graphemes, kept + 1)}</text><text class="wd-text-ellipsis__probe-action">展开</text>`
    expect(layoutHeight(probe, 160)).toBeGreaterThan(2 * LINE_HEIGHT)
    wrapper.unmount()
  })

  test('每轮只发起一次批量查询，首轮同时读取宽度、完整文本与参照', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT.repeat(4), rows: 3 }, attachTo: document.body })
    await settle()
    expect(layout.queries[0].map((op) => op.selector)).toEqual(['.wd-text-ellipsis__body', '.wd-text-ellipsis__full', '.wd-text-ellipsis__reference'])
    const probeQueries = layout.queries.slice(1)
    expect(probeQueries.length).toBeGreaterThan(0)
    expect(probeQueries.length).toBeLessThanOrEqual(4)
    probeQueries.forEach((ops) => expect(ops).toEqual([{ selector: '.wd-text-ellipsis__probe', all: true }]))
    expect(wrapper.find('.wd-text-ellipsis__mirror').exists()).toBe(false)
    wrapper.unmount()
  })

  test('非受控：点击展开与收起，事件不冒泡，焦点所在的操作节点保持同一元素', async () => {
    const onParentClick = vi.fn()
    const onToggle = vi.fn()
    const onUpdate = vi.fn()
    const Host = defineComponent({
      setup: () => () =>
        h('view', { class: 'host', onClick: onParentClick }, [
          h(WdTextEllipsis, { content: LONG_TEXT, rows: 1, onToggle, 'onUpdate:expanded': onUpdate })
        ])
    })
    const wrapper = mount(Host, { attachTo: document.body })
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.attributes('role')).toBe('button')
    expect(action.attributes('aria-expanded')).toBe('false')
    await action.trigger('click')
    expect(onToggle).toHaveBeenLastCalledWith({ expanded: true })
    expect(onUpdate).toHaveBeenLastCalledWith(true)
    expect(onParentClick).not.toHaveBeenCalled()
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    const expandedAction = wrapper.get('.wd-text-ellipsis__action')
    expect(expandedAction.element).toBe(action.element)
    expect(expandedAction.text()).toBe('收起')
    expect(expandedAction.attributes('aria-expanded')).toBe('true')
    await expandedAction.trigger('keydown', { key: 'Enter' })
    expect(onToggle).toHaveBeenLastCalledWith({ expanded: false })
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    expect(visibleContent(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    await wrapper.get('.wd-text-ellipsis__action').trigger('keydown', { key: ' ' })
    expect(onToggle).toHaveBeenCalledTimes(3)
    await wrapper.get('.wd-text-ellipsis__action').trigger('keydown', { key: 'Tab' })
    expect(onToggle).toHaveBeenCalledTimes(3)
    // 切换展开状态不需要重新测量。
    const queryCount = layout.queries.length
    await settle()
    expect(layout.queries.length).toBe(queryCount)
    wrapper.unmount()
  })

  test('受控：只派发请求，以 expanded 属性为准；改回非受控时保留最后状态', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1, expanded: false }, attachTo: document.body })
    await settle()
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    expect(visibleContent(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    await wrapper.setProps({ expanded: true })
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    await wrapper.setProps({ expanded: undefined })
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(visibleContent(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    wrapper.unmount()
  })

  test('toggle 方法与 measure 方法', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
    await settle()
    const exposed = wrapper.vm as unknown as TextEllipsisExpose
    exposed.toggle()
    await nextTick()
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    exposed.toggle(true)
    expect(wrapper.emitted('toggle')).toHaveLength(1)
    exposed.toggle(false)
    await nextTick()
    expect(wrapper.emitted('toggle')).toHaveLength(2)
    layout.width = 320
    const before = visibleContent(wrapper)
    const done = exposed.measure()
    await settle()
    await done
    expect(visibleContent(wrapper).length).toBeGreaterThan(before.length)
    wrapper.unmount()
  })

  test('expand-text / collapse-text 为空字符串时不显示对应操作', async () => {
    const pure = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1, expandText: '' }, attachTo: document.body })
    await settle()
    expect(pure.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleContent(pure).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    pure.unmount()

    const oneWay = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1, collapseText: '' }, attachTo: document.body })
    await settle()
    await oneWay.get('.wd-text-ellipsis__action').trigger('click')
    expect(oneWay.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleContent(oneWay)).toBe(LONG_TEXT)
    oneWay.unmount()
  })

  test('自定义文案与国际化默认文案；文案变化时操作节点保持不中断', async () => {
    Locale.use('en-US', enUS)
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.text()).toBe('Expand')
    await wrapper.setProps({ expandText: '查看全部' })
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('查看全部')
    expect(layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, 160)).toBe(LINE_HEIGHT)
    wrapper.unmount()
  })

  test('emoji、长单词与换行内容截断后不拆字素簇', async () => {
    const contents = [
      '👨‍👩‍👧‍👦👍🏽🇨🇳❤️‍🔥e\u0301'.repeat(8),
      'Supercalifragilisticexpialidocious'.repeat(4),
      '1234567890'.repeat(12),
      '第一行\n第二行\n第三行\n第四行'
    ]
    for (const content of contents) {
      const wrapper = mount(WdTextEllipsis, { props: { content, rows: 2 }, attachTo: document.body })
      await settle()
      const shown = visibleContent(wrapper)
      expect(shown.endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
      const prefix = shown.slice(0, -TEXT_ELLIPSIS_DOTS.length)
      const original = splitGraphemes(content)
      const kept = splitGraphemes(prefix)
      expect(kept).toEqual(original.slice(0, kept.length))
      expect(layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, 160)).toBeLessThanOrEqual(2 * LINE_HEIGHT)
      wrapper.unmount()
    }
  })

  test('组合变音符的前半个码位更窄时，截断仍停在字素簇边界', async () => {
    // 模型中 'e' 宽 8、'é'（e + U+0301）宽 16：按码位搜索会停在 'e' 与变音符之间。
    const content = 'e\u0301'.repeat(40)
    const wrapper = mount(WdTextEllipsis, { props: { content, rows: 1 }, attachTo: document.body })
    await settle()
    const prefix = visibleContent(wrapper).slice(0, -TEXT_ELLIPSIS_DOTS.length)
    expect(prefix.length % 2).toBe(0)
    expect(splitGraphemes(prefix).every((grapheme) => grapheme === 'e\u0301')).toBe(true)
    expect(splitGraphemes(prefix)).toHaveLength(6)
    wrapper.unmount()
  })

  test('测量期间内容快速变化时丢弃过期结果', async () => {
    layout.width = 100
    layout.paused = true
    const wrapper = mount(WdTextEllipsis, { props: { content: '一二三四五六七八', rows: 1 }, attachTo: document.body })
    await settle(5)
    expect(layout.pending).toHaveLength(1)
    await wrapper.setProps({ content: '短' })
    await settle(5)
    expect(layout.pending).toHaveLength(2)
    // 旧轮次的首轮结果先返回（溢出），新轮次随后提交“放得下”；旧轮次若继续搜索，会在最后写回过期截断。
    layout.releaseNext()
    await settle(5)
    layout.releaseNext()
    await settle(5)
    layout.paused = false
    layout.release()
    await settle()
    expect(visibleContent(wrapper)).toBe('短')
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    wrapper.unmount()
  })

  test('measure() 中途被新的测量取代时，等最新一次测量提交后再 resolve', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
    await settle()
    const narrow = visibleContent(wrapper)
    const exposed = wrapper.vm as unknown as TextEllipsisExpose
    layout.paused = true
    let resolved = false
    const first = exposed.measure().then(() => {
      resolved = true
    })
    await settle(5)
    expect(layout.pending).toHaveLength(1)
    layout.width = 320
    await wrapper.setProps({ content: `${LONG_TEXT}${LONG_TEXT}` })
    await settle(5)
    // 旧轮次的结果先返回但已过期：不提交，也不提前 resolve。
    layout.releaseNext()
    await settle(5)
    expect(resolved).toBe(false)
    layout.paused = false
    layout.release()
    await settle()
    await first
    expect(resolved).toBe(true)
    expect(visibleContent(wrapper).length).toBeGreaterThan(narrow.length)
    expect(visibleContent(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    wrapper.unmount()
  })

  test('卸载后迟到的查询结果不再提交，也不抛错', async () => {
    layout.paused = true
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
    await settle(5)
    const exposed = wrapper.vm as unknown as TextEllipsisExpose
    const pendingMeasure = exposed.measure()
    wrapper.unmount()
    await expect(pendingMeasure).resolves.toBeUndefined()
    expect(() => layout.release()).not.toThrow()
    await settle(5)
  })

  test('宽度未知时不猜测：保持行数截断占位且不显示操作，宽度可用后再计算', async () => {
    layout.width = 0
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 2 }, attachTo: document.body })
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).toContain('is-clamped')
    expect(wrapper.get('.wd-text-ellipsis__content').attributes('style')).toContain('-webkit-line-clamp: 2')
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    layout.width = 160
    await (wrapper.vm as unknown as TextEllipsisExpose).measure()
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(true)
    wrapper.unmount()
  })

  test('平台没有 selector query 时完整展示，不隐藏内容', async () => {
    ;(globalThis as any).uni.createSelectorQuery = undefined
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
    await settle()
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    wrapper.unmount()
  })

  test.runIf(isH5)('H5 容器宽度变化时由 ResizeObserver 触发重新测量，同帧通知推迟到下一帧合并处理', async () => {
    let notify: ((entries: Array<{ contentRect: { width: number } }>) => void) | null = null
    const disconnect = vi.fn()
    const originalObserver = (globalThis as any).ResizeObserver
    const originalRaf = (globalThis as any).requestAnimationFrame
    const originalCancelRaf = (globalThis as any).cancelAnimationFrame
    const frames = new Map<number, () => void>()
    let nextFrame = 0
    const flushFrames = () => {
      const pending = [...frames.values()]
      frames.clear()
      pending.forEach((callback) => callback())
    }
    const cancelFrame = vi.fn((id: number) => frames.delete(id))
    ;(globalThis as any).requestAnimationFrame = (callback: () => void) => {
      frames.set(++nextFrame, callback)
      return nextFrame
    }
    ;(globalThis as any).cancelAnimationFrame = cancelFrame
    ;(globalThis as any).ResizeObserver = class {
      constructor(callback: typeof notify) {
        notify = callback
      }
      observe() {}
      disconnect = disconnect
    }
    try {
      const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
      await settle()
      const narrow = visibleContent(wrapper)
      const queries = layout.queries.length
      // 首次通知只记录宽度；变化小于 0.5px（例如展开/收起只改变高度）不触发重新测量。
      notify!([{ contentRect: { width: 160 } }])
      flushFrames()
      notify!([{ contentRect: { width: 160.3 } }])
      flushFrames()
      await settle()
      expect(layout.queries.length).toBe(queries)
      // 比较基准是上次触发测量的宽度：连续的微小变化累计达到阈值后也会重新测量。
      notify!([{ contentRect: { width: 160.6 } }])
      flushFrames()
      await settle()
      expect(layout.queries.length).toBeGreaterThan(queries)
      const remeasured = layout.queries.length
      layout.width = 320
      notify!([{ contentRect: { width: 240 } }])
      notify!([{ contentRect: { width: 320 } }])
      // 回调内不同步重新测量，避免同一帧再次改变被观察节点；同帧多次通知只占用一个帧回调。
      expect(frames.size).toBe(1)
      await settle()
      expect(layout.queries.length).toBe(remeasured)
      flushFrames()
      await settle()
      expect(visibleContent(wrapper).length).toBeGreaterThan(narrow.length)
      notify!([{ contentRect: { width: 160 } }])
      expect(frames.size).toBe(1)
      wrapper.unmount()
      expect(cancelFrame).toHaveBeenCalledTimes(1)
      expect(frames.size).toBe(0)
      expect(disconnect).toHaveBeenCalled()
    } finally {
      ;(globalThis as any).ResizeObserver = originalObserver
      ;(globalThis as any).requestAnimationFrame = originalRaf
      ;(globalThis as any).cancelAnimationFrame = originalCancelRaf
    }
  })

  test.runIf(!isH5)('非 H5 宽度未知时等待节点进入视口再测量，只观察一次且不创建 ResizeObserver', async () => {
    const originalIntersection = (globalThis as any).uni.createIntersectionObserver
    const originalObserver = (globalThis as any).ResizeObserver
    const resizeObserver = vi.fn()
    const entries: Array<{ selector: string; callback: ((result: { intersectionRatio?: number }) => void) | null; disconnected: boolean }> = []
    ;(globalThis as any).ResizeObserver = resizeObserver
    ;(globalThis as any).uni.createIntersectionObserver = vi.fn(() => {
      const entry = { selector: '', callback: null as ((result: { intersectionRatio?: number }) => void) | null, disconnected: false }
      entries.push(entry)
      const observer: any = {
        relativeToViewport: () => observer,
        observe: (selector: string, callback: (result: { intersectionRatio?: number }) => void) => {
          entry.selector = selector
          entry.callback = callback
        },
        disconnect: () => {
          entry.disconnected = true
        }
      }
      return observer
    })
    try {
      layout.width = 0
      const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
      await settle()
      expect(entries).toHaveLength(1)
      expect(entries[0].selector).toBe('.wd-text-ellipsis__body')
      entries[0].callback?.({ intersectionRatio: 0 })
      await settle()
      expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
      layout.width = 160
      entries[0].callback?.({ intersectionRatio: 0.5 })
      await settle()
      expect(entries[0].disconnected).toBe(true)
      expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(true)
      expect(entries).toHaveLength(1)
      expect(resizeObserver).not.toHaveBeenCalled()
      wrapper.unmount()
    } finally {
      ;(globalThis as any).uni.createIntersectionObserver = originalIntersection
      ;(globalThis as any).ResizeObserver = originalObserver
    }
  })

  test('#action 插槽只渲染一次，按实测宽度在候选中占位', async () => {
    const expanded = ref(false)
    const wrapper = mount(WdTextEllipsis, {
      props: { content: LONG_TEXT, rows: 2 },
      slots: {
        action: ({ expanded: value }: { expanded: boolean }) => {
          expanded.value = value
          return value ? '收起全文' : '展开全文'
        }
      },
      attachTo: document.body
    })
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.text()).toBe('展开全文')
    expect(wrapper.findAll('.wd-text-ellipsis__action')).toHaveLength(1)
    expect(layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, 160)).toBe(2 * LINE_HEIGHT)
    const probeTexts = layout.queries.filter((ops) => ops[0].selector === '.wd-text-ellipsis__probe')
    expect(probeTexts.length).toBeGreaterThan(0)
    await action.trigger('click')
    expect(expanded.value).toBe(true)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起全文')
    wrapper.unmount()
  })

  test('初始展开且有 #action 插槽时，首次收起按插槽宽度补算截断位置，不超过 rows 行', async () => {
    const wrapper = mount(WdTextEllipsis, {
      props: { content: LONG_TEXT, rows: 1, expanded: true },
      slots: { action: ({ expanded }: { expanded: boolean }) => (expanded ? '收起全文' : '展开全文') },
      attachTo: document.body
    })
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起全文')
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    await wrapper.setProps({ expanded: false })
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开全文')
    expect(visibleContent(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    expect(layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, 160)).toBe(LINE_HEIGHT)
    wrapper.unmount()
  })

  const slotWidthResets: Array<[string, (wrapper: ReturnType<typeof mount>) => Promise<unknown>]> = [
    ['customStyle 变化', (wrapper) => wrapper.setProps({ customStyle: 'font-size:18px;' })],
    ['调用 measure()', (wrapper) => (wrapper.vm as unknown as TextEllipsisExpose).measure()]
  ]
  for (const [label, trigger] of slotWidthResets) {
    test(`展开期间${label}后作废插槽操作宽度：只判断溢出，收起后重新测量插槽宽度`, async () => {
      const wrapper = mount(WdTextEllipsis, {
        props: { content: LONG_TEXT, rows: 1 },
        slots: { action: ({ expanded }: { expanded: boolean }) => (expanded ? '收起全文' : '展开全文') },
        attachTo: document.body
      })
      await settle()
      await wrapper.get('.wd-text-ellipsis__action').trigger('click')
      await settle()
      const beforeReset = layout.queries.length
      const done = trigger(wrapper)
      await settle()
      await done
      const resetRuns = layout.queries.slice(beforeReset)
      expect(resetRuns.length).toBeGreaterThan(0)
      expect(resetRuns.some((ops) => ops[0].selector === '.wd-text-ellipsis__probe')).toBe(false)
      const beforeCollapse = layout.queries.length
      await wrapper.get('.wd-text-ellipsis__action').trigger('click')
      await settle()
      const collapseRuns = layout.queries.slice(beforeCollapse)
      expect(collapseRuns.length).toBeGreaterThan(0)
      expect(collapseRuns[0].map((op) => op.selector)).toContain('.wd-text-ellipsis__action')
      expect(collapseRuns.some((ops) => ops[0].selector === '.wd-text-ellipsis__probe')).toBe(true)
      expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开全文')
      expect(layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, 160)).toBe(LINE_HEIGHT)
      wrapper.unmount()
    })
  }

  function collapsedHeight(wrapper: ReturnType<typeof mount>, width: number): number {
    return layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, width)
  }

  // 模型中省略符宽 24、“展开”宽 32：30 宽的容器里“省略符 + 操作”必然占两行。
  test('rows=1 且连省略符和操作都放不下时只展示操作，不超过 rows 行，展开与收起仍可用', async () => {
    layout.width = 30
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.text()).toBe('展开')
    expect(action.attributes('tabindex')).toBe('0')
    expect(visibleContent(wrapper)).toBe('')
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).toContain('is-clamped')
    expect(collapsedHeight(wrapper, 30)).toBe(LINE_HEIGHT)

    await action.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起')

    await wrapper.get('.wd-text-ellipsis__action').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }], [{ expanded: false }]])
    expect(visibleContent(wrapper)).toBe('')
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).toContain('is-clamped')
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)

    // 容器变宽后恢复正常截断，不再按行数截断占位。
    layout.width = 160
    const done = (wrapper.vm as unknown as TextEllipsisExpose).measure()
    await settle()
    await done
    expect(visibleContent(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    expect(visibleContent(wrapper).length).toBeGreaterThan(TEXT_ELLIPSIS_DOTS.length)
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    expect(collapsedHeight(wrapper, 160)).toBe(LINE_HEIGHT)
    wrapper.unmount()
  })

  test('rows=2 时省略符与操作分两行放得下，照常展示省略符，不改为只展示操作', async () => {
    layout.width = 30
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 2 }, attachTo: document.body })
    await settle()
    expect(visibleContent(wrapper)).toBe(TEXT_ELLIPSIS_DOTS)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开')
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    expect(collapsedHeight(wrapper, 30)).toBe(2 * LINE_HEIGHT)
    wrapper.unmount()
  })

  test('#action 插槽放不下时同样只展示操作；内容变短后恢复原文且不显示操作', async () => {
    layout.width = 30
    const wrapper = mount(WdTextEllipsis, {
      props: { content: LONG_TEXT, rows: 1 },
      slots: { action: ({ expanded }: { expanded: boolean }) => (expanded ? '收起全文' : '展开全文') },
      attachTo: document.body
    })
    await settle()
    expect(wrapper.findAll('.wd-text-ellipsis__action')).toHaveLength(1)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开全文')
    expect(visibleContent(wrapper)).toBe('')
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).toContain('is-clamped')
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起全文')
    expect(visibleContent(wrapper)).toBe(LONG_TEXT)
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')

    await wrapper.setProps({ content: '短' })
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleContent(wrapper)).toBe('短')
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    wrapper.unmount()
  })

  test('只显示省略符（expand-text 为空）时照常展示省略符，不受操作放不下的处理影响', async () => {
    layout.width = 30
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1, expandText: '' }, attachTo: document.body })
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleContent(wrapper)).toBe(TEXT_ELLIPSIS_DOTS)
    expect(wrapper.get('.wd-text-ellipsis__content').classes()).not.toContain('is-clamped')
    wrapper.unmount()
  })

  test('rows 变化后重新计算，非法值按 1 行处理', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 3 }, attachTo: document.body })
    await settle()
    const three = visibleContent(wrapper)
    await wrapper.setProps({ rows: -1 })
    await settle()
    const one = visibleContent(wrapper)
    expect(one.length).toBeLessThan(three.length)
    expect(layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, 160)).toBe(LINE_HEIGHT)
    wrapper.unmount()
  })

  test('空内容不测量也不显示操作', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: '' }, attachTo: document.body })
    await settle()
    expect(layout.queries).toHaveLength(0)
    expect(displayText(wrapper)).toBe('')
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    wrapper.unmount()
  })

  test('customStyle 变化后保留当前结果并重新测量', async () => {
    const wrapper = mount(WdTextEllipsis, { props: { content: LONG_TEXT, rows: 1 }, attachTo: document.body })
    await settle()
    const shown = visibleContent(wrapper)
    const action = wrapper.get('.wd-text-ellipsis__action').element
    const queries = layout.queries.length
    layout.paused = true
    await wrapper.setProps({ customStyle: 'font-size: 18px;' })
    await settle(5)
    expect(layout.queries.length).toBeGreaterThan(queries)
    expect(visibleContent(wrapper)).toBe(shown)
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action)
    layout.paused = false
    layout.release()
    await settle()
    expect(visibleContent(wrapper)).toBe(shown)
    wrapper.unmount()
  })
})

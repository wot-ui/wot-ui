import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { compileString } from 'sass'
import { initPreContext, preCss } from '@dcloudio/uni-cli-shared'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdTextEllipsis from '../uni_modules/wot-ui-x/components/wd-text-ellipsis/wd-text-ellipsis.vue'
import { splitGraphemes, splitGraphemesFallback } from '../uni_modules/wot-ui-x/components/wd-text-ellipsis/graphemes'
import {
  applyProbeResults,
  buildPrefix,
  buildTruncatedText,
  createSearchRange,
  fitsWithinRows,
  normalizeRows,
  planProbeCounts,
  runTextEllipsisMeasurement,
  TEXT_ELLIPSIS_DOTS
} from '../uni_modules/wot-ui-x/components/wd-text-ellipsis/engine'
import { textEllipsisProps, type TextEllipsisExpose } from '../uni_modules/wot-ui-x/components/wd-text-ellipsis/types'
import { Locale } from '../uni_modules/wot-ui-x/locale'
import enUS from '../uni_modules/wot-ui-x/locale/lang/en-US'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

/**
 * 说明：jsdom 没有排版能力，也不是 uni-app x / Vapor 渲染。组件用例用“字素宽度 + 逐字换行”的确定性模型
 * 模拟 selector query，只验证测量调度、截断搜索、事件与状态契约，不代表任何真实平台的排版结果。
 */

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const isApp = platform === 'app' || platform === 'app-harmony'
const isWeb = platform === 'h5'
const isMp = platform.startsWith('mp-')

const LINE_HEIGHT = 20
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const tokens = resolveTheme()

const LONG_TEXT =
  '那一天我二十一岁，在我一生的黄金时代。我有好多奢望。我想爱，想吃，还想在一瞬间变成天上半明半暗的云。后来我才知道，生活就是个缓慢受锤的过程。'

function graphemeWidth(grapheme: string): number {
  if (grapheme === '\u2060') return 0
  return /^[\x20-\x7e]$/.test(grapheme) ? 8 : 16
}

interface LayoutAtom {
  width: number
  breakLine?: boolean
}

function measureInline(element: Element): number {
  let width = 0
  for (const { segment } of segmenter.segment(element.textContent || '')) width += graphemeWidth(segment)
  return width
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
    // 操作文字不换行，作为整体参与折行。
    atoms.push({ width: measureInline(node) })
    return
  }
  node.childNodes.forEach((child) => collectAtoms(child, atoms))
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

interface QueryOp {
  selector: string
  all: boolean
}

interface QueryRect {
  width: number
  height: number
}

interface QueryNode {
  boundingClientRect: () => FakeQuery
}

interface FakeQuery {
  in: (scope: unknown) => FakeQuery
  select: (selector: string) => QueryNode
  selectAll: (selector: string) => QueryNode
  exec: (callback: (result: unknown) => void) => void
}

interface IntersectionEntry {
  selector: string
  callback: ((result: { intersectionRatio?: number }) => void) | null
  disconnected: boolean
}

interface LayoutController {
  width: number
  queries: QueryOp[][]
  /** 每次候选查询执行时各候选节点的 innerHTML。 */
  probeSnapshots: string[][]
  paused: boolean
  pending: Array<() => void>
  resizeHandlers: Set<() => void>
  intersections: IntersectionEntry[]
  createIntersectionObserver: ReturnType<typeof vi.fn>
  release: () => void
  releaseNext: () => void
}

function installLayout(initialWidth = 160, options: { selectorQuery?: boolean } = {}): LayoutController {
  const controller: LayoutController = {
    width: initialWidth,
    queries: [],
    probeSnapshots: [],
    paused: false,
    pending: [],
    resizeHandlers: new Set(),
    intersections: [],
    createIntersectionObserver: vi.fn(),
    release() {
      const list = controller.pending
      controller.pending = []
      list.forEach((run) => run())
    },
    releaseNext() {
      const run = controller.pending.shift()
      if (run) run()
    }
  }
  const measure = (element: Element): QueryRect => {
    if (element.classList.contains('wd-text-ellipsis__body')) return { width: controller.width, height: 0 }
    if (element.classList.contains('wd-text-ellipsis__action')) return { width: measureInline(element), height: LINE_HEIGHT }
    return { width: controller.width, height: layoutHeight(element, controller.width) }
  }
  const createSelectorQuery = vi.fn(() => {
    const ops: QueryOp[] = []
    let root: Element | null = null
    const query: FakeQuery = {
      in(scope) {
        const element = scope && typeof scope === 'object' ? (scope as { $el?: unknown }).$el : null
        root = element instanceof Element ? element : null
        return query
      },
      select(selector) {
        ops.push({ selector, all: false })
        return { boundingClientRect: () => query }
      },
      selectAll(selector) {
        ops.push({ selector, all: true })
        return { boundingClientRect: () => query }
      },
      exec(callback) {
        controller.queries.push([...ops])
        // 与视图层一致：exec 时按当时布局取快照，结果异步返回。
        const scopeRoot = root
        const snapshot = ops.map((op) => {
          const nodes = scopeRoot ? Array.from(scopeRoot.querySelectorAll(op.selector)) : []
          if (op.all) return nodes.map(measure)
          return nodes[0] ? measure(nodes[0]) : null
        })
        if (scopeRoot && ops.some((op) => op.selector === '.wd-text-ellipsis__probe')) {
          controller.probeSnapshots.push(Array.from(scopeRoot.querySelectorAll('.wd-text-ellipsis__probe'), (node) => node.innerHTML))
        }
        const run = () => callback(snapshot)
        if (controller.paused) controller.pending.push(run)
        else void Promise.resolve().then(run)
      }
    }
    return query
  })
  controller.createIntersectionObserver.mockImplementation(() => {
    const entry: IntersectionEntry = { selector: '', callback: null, disconnected: false }
    controller.intersections.push(entry)
    const observer = {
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
  vi.stubGlobal('uni', {
    createSelectorQuery: options.selectorQuery === false ? undefined : createSelectorQuery,
    createIntersectionObserver: controller.createIntersectionObserver,
    onWindowResize: (handler: () => void) => controller.resizeHandlers.add(handler),
    offWindowResize: (handler: () => void) => controller.resizeHandlers.delete(handler)
  })
  return controller
}

async function settle(times = 30) {
  for (let index = 0; index < times; index++) await flushPromises()
}

const wrappers: VueWrapper[] = []

function mountEllipsis(props: Record<string, unknown>, slots?: Record<string, (scope: { expanded: boolean }) => string>) {
  const wrapper = mount(WdTextEllipsis, { props, slots, attachTo: document.body })
  wrappers.push(wrapper)
  return wrapper
}

function exposed(wrapper: VueWrapper): TextEllipsisExpose {
  return wrapper.vm as unknown as TextEllipsisExpose
}

function visibleText(wrapper: VueWrapper): string {
  return wrapper.get('.wd-text-ellipsis__content .wd-text-ellipsis__value').text()
}

function visibleHeight(wrapper: VueWrapper, width: number): number {
  return layoutHeight(wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text').element, width)
}

/** 收起占位：两个节点的修饰类同步；App 用原生 max-lines，其余端由内容容器的行数截断承接。 */
function clampState(wrapper: VueWrapper): { clamped: boolean; maxLines: string | undefined; lineClamp: string } {
  const content = wrapper.get('.wd-text-ellipsis__content')
  const text = wrapper.get('.wd-text-ellipsis__content > .wd-text-ellipsis__text')
  const clamped = content.classes().includes('wd-text-ellipsis__content--clamped')
  expect(text.classes().includes('wd-text-ellipsis__text--clamped')).toBe(clamped)
  const element = content.element as HTMLElement
  return { clamped, maxLines: text.attributes('max-lines'), lineClamp: element.style.getPropertyValue('-webkit-line-clamp') }
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

function css(element: Element, property: string): string {
  return (element as HTMLElement).style.getPropertyValue(property)
}

let layout: LayoutController

beforeEach(() => {
  layout = installLayout(160)
})

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) {
    if (wrapper.exists()) wrapper.unmount()
  }
  vi.unstubAllGlobals()
  Locale.add({ 'en-US': enUS })
  Locale.use('zh-CN')
  document.body.innerHTML = ''
})

describe('TextEllipsis X 字素簇与截断引擎', () => {
  it.each([
    ['👨‍👩‍👧‍👦家', ['👨‍👩‍👧‍👦', '家']],
    ['👍🏽👍🏿', ['👍🏽', '👍🏿']],
    ['🇨🇳🇺🇸🇯', ['🇨🇳', '🇺🇸', '🇯']],
    ['1️⃣#️⃣', ['1️⃣', '#️⃣']],
    ['e\u0301a\u0308', ['e\u0301', 'a\u0308']],
    ['a\r\nb', ['a', '\r\n', 'b']],
    ['❤️‍🔥ok', ['❤️‍🔥', 'o', 'k']],
    ['中文 English', ['中', '文', ' ', 'E', 'n', 'g', 'l', 'i', 's', 'h']]
  ])('回退实现与平台分段一致保持字素簇完整：%s', (input, expected) => {
    expect(splitGraphemesFallback(input)).toEqual(expected)
    expect(splitGraphemes(input)).toEqual(expected)
  })

  it('前缀只在字素簇边界截断并去掉末尾空白，半行容差与区间收缩保持确定', () => {
    const graphemes = splitGraphemes('你好 \n 👨‍👩‍👧世界')
    expect(buildPrefix(graphemes, 4)).toBe('你好')
    expect(buildTruncatedText(graphemes, 0)).toBe(TEXT_ELLIPSIS_DOTS)
    expect(normalizeRows(2.9)).toBe(2)
    expect(normalizeRows(-1)).toBe(1)
    expect(fitsWithinRows(69.5, 60, 3)).toBe(true)
    expect(fitsWithinRows(70, 60, 3)).toBe(false)
    expect(planProbeCounts({ low: -1, high: 5 }, 8)).toEqual([0, 1, 2, 3, 4])
    expect(
      applyProbeResults(createSearchRange(100), [
        { count: 10, fits: true },
        { count: 20, fits: false },
        { count: 30, fits: true }
      ])
    ).toEqual({ low: 10, high: 20 })
  })

  it('运行器：宽度未知不猜测，读取失败与过期结果不提交', async () => {
    const common = { graphemes: ['a', 'b'], rows: 2, needTruncation: true, isStale: () => false, measureProbes: async () => [20] }
    const base = { width: 160, fullHeight: 40, referenceHeight: 40 }
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: async () => ({ ...base, width: 0 }) })).toEqual({ status: 'unknown-width' })
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: async () => null })).toEqual({ status: 'failed' })
    expect(await runTextEllipsisMeasurement({ ...common, isStale: () => true, measureBase: async () => base })).toEqual({ status: 'stale' })
    expect(await runTextEllipsisMeasurement({ ...common, measureBase: async () => base })).toEqual({ status: 'fit', width: 160 })
  })

  it('运行器：连省略符和操作都放不下时保留 0 个字素并标记 noFit，放得下时不标记', async () => {
    const options = { graphemes: ['长', '文'], rows: 1, needTruncation: true, isStale: () => false }
    const base = async () => ({ width: 10, fullHeight: 40, referenceHeight: 20 })
    expect(await runTextEllipsisMeasurement({ ...options, measureBase: base, measureProbes: async (counts) => counts.map(() => 40) })).toMatchObject({
      status: 'overflow',
      count: 0,
      noFit: true
    })
    expect(
      await runTextEllipsisMeasurement({
        ...options,
        measureBase: base,
        measureProbes: async (counts) => counts.map((count) => (count < 1 ? 20 : 40))
      })
    ).toMatchObject({ status: 'overflow', count: 0, noFit: false })
  })
})

describe('WdTextEllipsis X 组件契约（浏览器 Vue 逻辑与确定性布局模型，不代表 Vapor 或原生排版）', () => {
  it('短文本不显示操作，测量结束后解除行数占位且不改动原文', async () => {
    const wrapper = mountEllipsis({ content: '慢慢来，不要急' })
    expect(clampState(wrapper)).toMatchObject({ clamped: true, maxLines: '1' })
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(clampState(wrapper)).toEqual({ clamped: false, maxLines: '-1', lineClamp: '' })
    expect(visibleText(wrapper)).toBe('慢慢来，不要急')
    expect(wrapper.find('.wd-text-ellipsis__mirror').exists()).toBe(false)
  })

  it('长文本收起后不超过 rows 行，省略符紧跟可见文字，操作在末行且取到最长前缀', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 2 })
    await settle()
    const shown = visibleText(wrapper)
    expect(shown.endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    expect(LONG_TEXT.startsWith(shown.slice(0, -TEXT_ELLIPSIS_DOTS.length))).toBe(true)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开')
    expect(visibleHeight(wrapper, 160)).toBe(2 * LINE_HEIGHT)
    expect(clampState(wrapper).clamped).toBe(false)
    const kept = splitGraphemes(shown.slice(0, -TEXT_ELLIPSIS_DOTS.length)).length
    const probe = document.createElement('text')
    probe.innerHTML = `<text>${buildTruncatedText(
      splitGraphemes(LONG_TEXT),
      kept + 1
    )}</text><text class="wd-text-ellipsis__probe-action">展开</text>`
    expect(layoutHeight(probe, 160)).toBeGreaterThan(2 * LINE_HEIGHT)
  })

  it('每轮只发起一次批量查询，首轮同时读取宽度、完整文本与参照', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT.repeat(4), rows: 3 })
    await settle()
    expect(layout.queries[0].map((op) => op.selector)).toEqual(['.wd-text-ellipsis__body', '.wd-text-ellipsis__full', '.wd-text-ellipsis__reference'])
    const probeQueries = layout.queries.slice(1)
    expect(probeQueries.length).toBeGreaterThan(0)
    expect(probeQueries.length).toBeLessThanOrEqual(4)
    probeQueries.forEach((ops) => expect(ops).toEqual([{ selector: '.wd-text-ellipsis__probe', all: true }]))
    expect(wrapper.find('.wd-text-ellipsis__mirror').exists()).toBe(false)
  })

  it('非受控：点击展开与收起，事件不冒泡，操作节点保持同一元素且切换不重新测量', async () => {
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
    wrappers.push(wrapper)
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    await action.trigger('click')
    expect(onToggle).toHaveBeenLastCalledWith({ expanded: true })
    expect(onUpdate).toHaveBeenLastCalledWith(true)
    expect(onParentClick).not.toHaveBeenCalled()
    expect(wrapper.get('.wd-text-ellipsis__content .wd-text-ellipsis__value').text()).toBe(LONG_TEXT)
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起')
    const queryCount = layout.queries.length
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(onToggle).toHaveBeenLastCalledWith({ expanded: false })
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    expect(wrapper.get('.wd-text-ellipsis__content .wd-text-ellipsis__value').text().endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    await settle()
    expect(layout.queries.length).toBe(queryCount)
  })

  it.runIf(isWeb)('Web 端操作具备按钮语义，Enter / 空格切换，其他按键不触发', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.attributes('role')).toBe('button')
    expect(action.attributes('tabindex')).toBe('0')
    expect(action.attributes('aria-expanded')).toBe('false')
    expect(action.attributes('aria-hidden')).toBeUndefined()
    await action.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    await nextTick()
    expect(action.attributes('aria-expanded')).toBe('true')
    await action.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('toggle')).toHaveLength(2)
    await action.trigger('keydown', { key: 'Tab' })
    expect(wrapper.emitted('toggle')).toHaveLength(2)
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
  })

  it.runIf(!isWeb)('原生与小程序端不在操作节点写入 Web 无障碍属性', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.attributes('role')).toBeUndefined()
    expect(action.attributes('tabindex')).toBeUndefined()
  })

  it('受控：只派发请求，以 expanded 属性为准；改回非受控时保留最后状态', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1, expanded: false })
    await settle()
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    expect(visibleText(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    await wrapper.setProps({ expanded: true })
    expect(visibleText(wrapper)).toBe(LONG_TEXT)
    await wrapper.setProps({ expanded: undefined })
    expect(visibleText(wrapper)).toBe(LONG_TEXT)
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(visibleText(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
  })

  it('toggle 方法与 measure 方法', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    exposed(wrapper).toggle()
    await nextTick()
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    exposed(wrapper).toggle(true)
    expect(wrapper.emitted('toggle')).toHaveLength(1)
    exposed(wrapper).toggle(false)
    await nextTick()
    expect(wrapper.emitted('toggle')).toHaveLength(2)
    layout.width = 320
    const before = visibleText(wrapper)
    const done = exposed(wrapper).measure()
    await settle()
    await done
    expect(visibleText(wrapper).length).toBeGreaterThan(before.length)
    expect(visibleHeight(wrapper, 320)).toBe(LINE_HEIGHT)
  })

  it('expand-text / collapse-text 为空字符串时不显示对应操作', async () => {
    const pure = mountEllipsis({ content: LONG_TEXT, rows: 1, expandText: '' })
    await settle()
    expect(pure.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleText(pure).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)

    const oneWay = mountEllipsis({ content: LONG_TEXT, rows: 1, collapseText: '' })
    await settle()
    await oneWay.get('.wd-text-ellipsis__action').trigger('click')
    expect(oneWay.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleText(oneWay)).toBe(LONG_TEXT)
  })

  it('默认文案跟随国际化，显式文案优先；文案变化时操作节点保持不中断', async () => {
    Locale.use('en-US', enUS)
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('Expand')
    const action = wrapper.get('.wd-text-ellipsis__action')
    await action.trigger('click')
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('Collapse')
    await wrapper.setProps({ collapseText: '收起全文', expandText: '查看全部' })
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    expect(action.text()).toBe('收起全文')
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('查看全部')
    expect(visibleHeight(wrapper, 160)).toBe(LINE_HEIGHT)
    Locale.use('zh-CN')
    await nextTick()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('查看全部')
  })

  it('emoji、长单词、长数字与换行内容截断后不拆字素簇', async () => {
    const contents = [
      '👨‍👩‍👧‍👦👍🏽🇨🇳❤️‍🔥e\u0301'.repeat(8),
      'Supercalifragilisticexpialidocious'.repeat(4),
      '1234567890'.repeat(12),
      '第一行\n第二行\n第三行\n第四行'
    ]
    for (const content of contents) {
      const wrapper = mountEllipsis({ content, rows: 2 })
      await settle()
      const shown = visibleText(wrapper)
      expect(shown.endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
      const kept = splitGraphemes(shown.slice(0, -TEXT_ELLIPSIS_DOTS.length))
      expect(kept).toEqual(splitGraphemes(content).slice(0, kept.length))
      expect(visibleHeight(wrapper, 160)).toBeLessThanOrEqual(2 * LINE_HEIGHT)
      wrapper.unmount()
    }
  })

  it('组合变音符的前半个码位更窄时，截断仍停在字素簇边界', async () => {
    const wrapper = mountEllipsis({ content: 'e\u0301'.repeat(40), rows: 1 })
    await settle()
    const prefix = visibleText(wrapper).slice(0, -TEXT_ELLIPSIS_DOTS.length)
    expect(splitGraphemes(prefix).every((grapheme) => grapheme === 'e\u0301')).toBe(true)
    expect(splitGraphemes(prefix)).toHaveLength(6)
  })

  it('测量期间内容快速变化时丢弃过期结果', async () => {
    layout.width = 100
    layout.paused = true
    const wrapper = mountEllipsis({ content: '一二三四五六七八', rows: 1 })
    await settle(5)
    expect(layout.pending).toHaveLength(1)
    await wrapper.setProps({ content: '短' })
    await settle(5)
    expect(layout.pending).toHaveLength(2)
    layout.releaseNext()
    await settle(5)
    layout.releaseNext()
    await settle(5)
    layout.paused = false
    layout.release()
    await settle()
    expect(visibleText(wrapper)).toBe('短')
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(clampState(wrapper).clamped).toBe(false)
  })

  it('measure() 中途被新的测量取代时，等最新一次测量提交后再 resolve', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const narrow = visibleText(wrapper)
    layout.paused = true
    let resolved = false
    const first = exposed(wrapper)
      .measure()
      .then(() => {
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
    expect(visibleText(wrapper).length).toBeGreaterThan(narrow.length)
    expect(visibleText(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
  })

  it('卸载后迟到的查询结果不再提交，监听全部解除', async () => {
    layout.paused = true
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle(5)
    expect(layout.resizeHandlers.size).toBe(1)
    const pendingMeasure = exposed(wrapper).measure()
    wrapper.unmount()
    await expect(pendingMeasure).resolves.toBeUndefined()
    expect(layout.resizeHandlers.size).toBe(0)
    expect(() => layout.release()).not.toThrow()
    await settle(5)
  })

  it('宽度未知时不猜测：保持行数截断占位且不显示操作，宽度可用后再计算', async () => {
    layout.width = 0
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 2 })
    await settle()
    expect(clampState(wrapper)).toEqual({ clamped: true, maxLines: '2', lineClamp: isApp ? '' : '2' })
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleText(wrapper)).toBe(LONG_TEXT)
    layout.width = 160
    await exposed(wrapper).measure()
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(true)
    expect(clampState(wrapper).clamped).toBe(false)
  })

  it.runIf(isMp)('小程序宽度未知时等待节点进入视口再测量，只观察一次', async () => {
    layout.width = 0
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    expect(layout.intersections).toHaveLength(1)
    const [entry] = layout.intersections
    expect(entry.selector).toBe('.wd-text-ellipsis__body')
    entry.callback?.({ intersectionRatio: 0 })
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    layout.width = 160
    entry.callback?.({ intersectionRatio: 0.5 })
    await settle()
    expect(entry.disconnected).toBe(true)
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(true)
    expect(layout.intersections).toHaveLength(1)
  })

  it.runIf(!isMp)('App / Web 不创建小程序可见性观察', async () => {
    layout.width = 0
    mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    expect(layout.createIntersectionObserver).not.toHaveBeenCalled()
  })

  it('平台没有 selector query 时完整展示，不隐藏内容', async () => {
    vi.unstubAllGlobals()
    layout = installLayout(160, { selectorQuery: false })
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    expect(visibleText(wrapper)).toBe(LONG_TEXT)
    expect(clampState(wrapper)).toEqual({ clamped: false, maxLines: '-1', lineClamp: '' })
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
  })

  it('窗口尺寸变化时保留当前结果直到新结果提交', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const narrow = visibleText(wrapper)
    layout.width = 320
    layout.paused = true
    layout.resizeHandlers.forEach((handler) => handler())
    await settle(5)
    expect(visibleText(wrapper)).toBe(narrow)
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(true)
    layout.paused = false
    layout.release()
    await settle()
    expect(visibleText(wrapper).length).toBeGreaterThan(narrow.length)
  })

  it.runIf(!isMp)('App / Web 的尺寸通知只提示可能变化，宽度以 selector query 复核', async () => {
    let notify: (() => void) | null = null
    const disconnect = vi.fn()
    const frames = new Map<number, () => void>()
    let nextFrame = 0
    const flushFrames = () => {
      const pending = [...frames.values()]
      frames.clear()
      pending.forEach((callback) => callback())
    }
    const cancelFrame = vi.fn((id: number) => frames.delete(id))
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
      frames.set(++nextFrame, callback)
      return nextFrame
    })
    vi.stubGlobal('cancelAnimationFrame', cancelFrame)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback
        }
        observe() {}
        disconnect = disconnect
      }
    )
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const narrow = visibleText(wrapper)
    const queries = layout.queries.length
    notify!()
    if (isWeb) {
      // Web 端在下一帧复核宽度，同帧多次通知只占用一个帧回调。
      notify!()
      expect(frames.size).toBe(1)
      await settle()
      expect(layout.queries.length).toBe(queries)
      flushFrames()
    }
    await settle()
    // 只复核宽度；宽度未变（例如展开导致的高度变化）不重新测量。
    expect(layout.queries.length).toBe(queries + 1)
    expect(layout.queries[queries]).toEqual([{ selector: '.wd-text-ellipsis__body', all: false }])
    layout.width = 320
    notify!()
    flushFrames()
    await settle()
    expect(visibleText(wrapper).length).toBeGreaterThan(narrow.length)
    if (isWeb) {
      notify!()
      expect(frames.size).toBe(1)
    }
    wrapper.unmount()
    if (isWeb) {
      expect(cancelFrame).toHaveBeenCalledTimes(1)
      expect(frames.size).toBe(0)
    }
    expect(disconnect).toHaveBeenCalled()
  })

  it.runIf(!isMp)('宽度复核查询在途时到达的尺寸通知不丢失，过渡结束时的宽度仍会重新测量', async () => {
    let notify: (() => void) | null = null
    const frames = new Map<number, () => void>()
    let nextFrame = 0
    const flushFrames = () => {
      const pending = [...frames.values()]
      frames.clear()
      pending.forEach((callback) => callback())
    }
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
      frames.set(++nextFrame, callback)
      return nextFrame
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback
        }
        observe() {}
        disconnect() {}
      }
    )
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const narrow = visibleText(wrapper)
    // 过渡中途：宽度尚未变化，复核查询发出后挂起。
    layout.paused = true
    notify!()
    flushFrames()
    await settle(5)
    expect(layout.pending).toHaveLength(1)
    // 过渡结束：最终宽度的通知在复核查询返回前到达。
    layout.width = 320
    notify!()
    flushFrames()
    await settle(5)
    layout.paused = false
    layout.release()
    await settle()
    expect(visibleText(wrapper).length).toBeGreaterThan(narrow.length)
  })

  it('#action 插槽按平台测量操作占位，收起后不超过 rows 行', async () => {
    const received = ref<boolean[]>([])
    const wrapper = mountEllipsis(
      { content: LONG_TEXT, rows: 2 },
      {
        action: ({ expanded }) => {
          received.value.push(expanded)
          return expanded ? '收起全文' : '展开全文'
        }
      }
    )
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.text()).toBe('展开全文')
    expect(wrapper.findAll('.wd-text-ellipsis__action')).toHaveLength(1)
    expect(visibleHeight(wrapper, 160)).toBe(2 * LINE_HEIGHT)
    const probes = layout.probeSnapshots.flat()
    expect(probes.length).toBeGreaterThan(0)
    if (isApp) {
      // App 的原生 text 片段不能设置占位宽度：候选直接渲染插槽文字，首轮不读取展示节点宽度。
      expect(layout.queries[0].map((op) => op.selector)).not.toContain('.wd-text-ellipsis__action')
      probes.forEach((html) => expect(html).toContain('展开全文'))
      probes.forEach((html) => expect(html).not.toContain('wd-text-ellipsis__placeholder'))
    } else {
      // 其余端插槽只渲染一次：按实测宽度占位，WORD JOINER 防止省略符与占位之间换行。
      expect(layout.queries[0].map((op) => op.selector)).toContain('.wd-text-ellipsis__action')
      probes.forEach((html) => expect(html).toMatch(/wd-text-ellipsis__placeholder[^>]*width:\s*64px/))
      probes.forEach((html) => expect(html).toContain('\u2060'))
      probes.forEach((html) => expect(html).not.toContain('展开全文'))
    }
    await action.trigger('click')
    expect(received.value[received.value.length - 1]).toBe(true)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起全文')
  })

  it('初始展开且有 #action 插槽时，首次收起按插槽宽度补算截断位置，不超过 rows 行', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1, expanded: true }, { action: ({ expanded }) => (expanded ? '收起全文' : '展开全文') })
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起全文')
    expect(visibleText(wrapper)).toBe(LONG_TEXT)
    await wrapper.setProps({ expanded: false })
    await settle()
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开全文')
    expect(visibleText(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    expect(visibleHeight(wrapper, 160)).toBe(LINE_HEIGHT)
    if (!isApp) {
      // 占位宽度取自收起态的插槽实测宽度，而不是展开期间缺省的空值。
      layout.probeSnapshots.flat().forEach((html) => expect(html).not.toMatch(/width:\s*undefinedpx/))
    }
  })

  const slotWidthResets: Array<[string, (wrapper: VueWrapper) => Promise<unknown>]> = [
    ['排版变化', (wrapper) => wrapper.setProps({ customStyle: 'font-size:18px;' })],
    ['调用 measure()', (wrapper) => exposed(wrapper).measure()]
  ]
  for (const [label, trigger] of slotWidthResets) {
    it.runIf(!isApp)(`展开期间${label}后作废插槽操作宽度：只判断溢出，收起后重新测量插槽宽度`, async () => {
      const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 }, { action: ({ expanded }) => (expanded ? '收起全文' : '展开全文') })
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
      expect(visibleHeight(wrapper, 160)).toBe(LINE_HEIGHT)
    })
  }

  // 模型中省略符宽 24、“展开”宽 32：30 宽的容器里“省略符 + 操作”必然占两行。
  it('rows=1 且连省略符和操作都放不下时只展示操作，不超过 rows 行，展开与收起仍可用', async () => {
    layout.width = 30
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const action = wrapper.get('.wd-text-ellipsis__action')
    expect(action.text()).toBe('展开')
    expect(visibleText(wrapper)).toBe('')
    expect(clampState(wrapper)).toEqual({ clamped: true, maxLines: '1', lineClamp: isApp ? '' : '1' })
    expect(visibleHeight(wrapper, 30)).toBe(LINE_HEIGHT)

    await action.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    expect(visibleText(wrapper)).toBe(LONG_TEXT)
    expect(clampState(wrapper).clamped).toBe(false)
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起')

    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }], [{ expanded: false }]])
    expect(visibleText(wrapper)).toBe('')
    expect(clampState(wrapper).clamped).toBe(true)
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action.element)

    // 容器变宽后恢复正常截断，不再按行数截断占位。
    layout.width = 160
    const done = exposed(wrapper).measure()
    await settle()
    await done
    expect(visibleText(wrapper).endsWith(TEXT_ELLIPSIS_DOTS)).toBe(true)
    expect(visibleText(wrapper).length).toBeGreaterThan(TEXT_ELLIPSIS_DOTS.length)
    expect(clampState(wrapper)).toEqual({ clamped: false, maxLines: '-1', lineClamp: '' })
    expect(visibleHeight(wrapper, 160)).toBe(LINE_HEIGHT)
  })

  it('rows=2 时省略符与操作分两行放得下，照常展示省略符，不改为只展示操作', async () => {
    layout.width = 30
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 2 })
    await settle()
    expect(visibleText(wrapper)).toBe(TEXT_ELLIPSIS_DOTS)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开')
    expect(clampState(wrapper).clamped).toBe(false)
    expect(visibleHeight(wrapper, 30)).toBe(2 * LINE_HEIGHT)
  })

  it('#action 插槽放不下时同样只展示操作；内容变短后恢复原文且不显示操作', async () => {
    layout.width = 30
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 }, { action: ({ expanded }) => (expanded ? '收起全文' : '展开全文') })
    await settle()
    expect(wrapper.findAll('.wd-text-ellipsis__action')).toHaveLength(1)
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('展开全文')
    expect(visibleText(wrapper)).toBe('')
    expect(clampState(wrapper).clamped).toBe(true)
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[{ expanded: true }]])
    expect(wrapper.get('.wd-text-ellipsis__action').text()).toBe('收起全文')
    expect(visibleText(wrapper)).toBe(LONG_TEXT)
    await wrapper.get('.wd-text-ellipsis__action').trigger('click')

    await wrapper.setProps({ content: '短' })
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleText(wrapper)).toBe('短')
    expect(clampState(wrapper).clamped).toBe(false)
  })

  it('只显示省略符（expand-text 为空）时照常展示省略符，不受操作放不下的处理影响', async () => {
    layout.width = 30
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1, expandText: '' })
    await settle()
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
    expect(visibleText(wrapper)).toBe(TEXT_ELLIPSIS_DOTS)
    expect(clampState(wrapper).clamped).toBe(false)
  })

  it('rows 变化后重新计算，非法值按 1 行处理', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 3 })
    await settle()
    const three = visibleText(wrapper)
    await wrapper.setProps({ rows: -1 })
    await settle()
    expect(visibleText(wrapper).length).toBeLessThan(three.length)
    expect(visibleHeight(wrapper, 160)).toBe(LINE_HEIGHT)
  })

  it('空内容不测量也不显示操作', async () => {
    const wrapper = mountEllipsis({ content: '' })
    await settle()
    expect(layout.queries).toHaveLength(0)
    expect(visibleText(wrapper)).toBe('')
    expect(wrapper.find('.wd-text-ellipsis__action').exists()).toBe(false)
  })

  it('customStyle 的文字排版变化后保留当前结果并重新测量，颜色变化不重新测量', async () => {
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle()
    const shown = visibleText(wrapper)
    const action = wrapper.get('.wd-text-ellipsis__action').element
    let queries = layout.queries.length
    await wrapper.setProps({ customStyle: 'color:#333;' })
    await settle()
    expect(layout.queries.length).toBe(queries)
    layout.paused = true
    await wrapper.setProps({ customStyle: 'color:#333;font-size:18px;' })
    await settle(5)
    expect(layout.queries.length).toBeGreaterThan(queries)
    expect(visibleText(wrapper)).toBe(shown)
    expect(wrapper.get('.wd-text-ellipsis__action').element).toBe(action)
    layout.paused = false
    layout.release()
    await settle()
    queries = layout.queries.length
    expect(visibleText(wrapper)).toBe(shown)
    await settle()
    expect(layout.queries.length).toBe(queries)
  })

  it('文字颜色与排版取自主题令牌，customStyle 的文字声明同步到展示文本和隐藏镜像', async () => {
    layout.paused = true
    const plain = mountEllipsis({ content: LONG_TEXT, rows: 1 })
    await settle(5)
    const value = plain.get('.wd-text-ellipsis__content .wd-text-ellipsis__value').element
    expect(css(value, 'color')).toBe(normalize('color', tokens['text-main']))
    expect(css(value, 'font-size')).toBe(tokens['typography-body-size-main'])
    expect(css(value, 'line-height')).toBe(tokens['typography-body-line-height-size-main'])
    layout.paused = false
    layout.release()
    await settle()
    expect(css(plain.get('.wd-text-ellipsis__action').element, 'color')).toBe(normalize('color', tokens['primary-6']))

    layout.paused = true
    const custom = mountEllipsis({ content: LONG_TEXT, rows: 1, customStyle: 'font-size:18px;line-height:28px;color:red;letter-spacing:1px;' })
    await settle(5)
    const texts = custom.findAll('.wd-text-ellipsis__text, .wd-text-ellipsis__value')
    // 展示文本与镜像（完整文本、参照）都使用同一份文字排版，测得的高度才与展示一致。
    expect(texts.length).toBeGreaterThanOrEqual(6)
    for (const text of texts) {
      expect(css(text.element, 'font-size')).toBe('18px')
      expect(css(text.element, 'line-height')).toBe('28px')
      expect(css(text.element, 'letter-spacing')).toBe('1px')
      expect(css(text.element, 'color')).toBe('red')
    }
    layout.paused = false
    layout.release()
    await settle()
    const action = custom.get('.wd-text-ellipsis__action').element
    expect(css(action, 'font-size')).toBe('18px')
    expect(css(action, 'color')).toBe(normalize('color', tokens['primary-6']))
  })

  it('仅 Web 端按父容器宽度测量，避免横向 flex 由全文或截断后的文本撑出宽度', () => {
    initPreContext(platform as Parameters<typeof initPreContext>[0], {}, undefined, true)
    const file = path.resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-text-ellipsis/index.scss')
    const compiled = compileString(preCss(fs.readFileSync(file, 'utf8'), file), { loadPaths: [path.dirname(file)] }).css
    const root = /\.wd-text-ellipsis\s*\{([^}]*)\}/.exec(compiled)?.[1] ?? ''
    expect(root).toContain('box-sizing: border-box;')
    expect(/(?:^|\s)width: 100%;/.test(root)).toBe(isWeb)
  })

  it('参照行文本只保留显式换行：非 App 端按 white-space: pre 编译，App 端不设置未验证的样式', async () => {
    layout.paused = true
    const wrapper = mountEllipsis({ content: LONG_TEXT, rows: 2 })
    await settle(5)
    const reference = wrapper.get('.wd-text-ellipsis__reference .wd-text-ellipsis__value')
    expect(reference.classes()).toContain('wd-text-ellipsis__reference-text')
    expect(reference.text()).toBe('国M\n国M')
    layout.paused = false
    layout.release()
    await settle()

    const file = path.resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-text-ellipsis/index.scss')
    const scss = fs.readFileSync(file, 'utf8')
    const ruleOf = (target: 'mp-weixin' | 'h5' | 'app' | 'app-harmony') => {
      initPreContext(target, {}, undefined, true)
      const compiled = compileString(preCss(scss, file), { loadPaths: [path.dirname(file)] }).css
      return /\.wd-text-ellipsis__reference-text\s*\{([^}]*)\}/.exec(compiled)?.[1] ?? ''
    }
    try {
      expect(ruleOf('mp-weixin')).toContain('white-space: pre;')
      expect(ruleOf('h5')).toContain('white-space: pre;')
      expect(ruleOf('app')).not.toContain('white-space')
      expect(ruleOf('app-harmony')).not.toContain('white-space')
    } finally {
      initPreContext(platform as 'mp-weixin' | 'h5' | 'app' | 'app-harmony', {}, undefined, true)
    }
  })
})

// 与 HBuilderV EasycomService.fetchVueComponentInfo 一致的解析格式。
const PROPERTY_RE = /^\s*\{([^}]+)\}\s+(\w+)\s+(\S.*)$/
const EVENT_RE = /^\s*\{([^}]+)\}\s+(\w+)\s+(\S.*)$/

function runtimeType(definition: unknown): string {
  const ctor = definition && typeof definition === 'object' && 'type' in definition ? (definition as { type?: unknown }).type : definition
  if (ctor === String) return 'String'
  if (ctor === Boolean) return 'Boolean'
  if (ctor === Number) return 'Number'
  throw new Error(`无法识别的运行时 prop 类型：${String(ctor)}`)
}

describe('TextEllipsis X VueDoc 与源码定义防漂移校验', () => {
  const vuePath = path.resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-text-ellipsis/wd-text-ellipsis.vue')
  const match = /<script\s+setup\b[^>]*>([\s\S]*?)<\/script>/.exec(fs.readFileSync(vuePath, 'utf8'))
  const script = match ? match[1] : ''
  const sourceFile = ts.createSourceFile('wd-text-ellipsis.vue.ts', script, ts.ScriptTarget.Latest, true)
  const firstStatement = sourceFile.statements[0]
  const vueDoc = firstStatement ? ts.getJSDocCommentsAndTags(firstStatement).filter(ts.isJSDoc)[0] : undefined

  function tagTexts(name: string): string[] {
    return (vueDoc?.tags ?? [])
      .filter((tag) => tag.tagName.getText() === name)
      .map((tag) => (typeof tag.comment === 'string' ? tag.comment : (tag.comment ?? []).map((part) => part.text).join('')).trim())
  }

  it('顶部 VueDoc 挂载于 script setup 首条语句，并保留运行时 props 声明', () => {
    expect(vueDoc).toBeDefined()
    expect(script).toContain('defineProps(textEllipsisProps)')
  })

  it('@property 与 textEllipsisProps 键集合及运行时类型 1:1 一致', () => {
    const parsed = tagTexts('property').map((comment) => PROPERTY_RE.exec(comment))
    expect(parsed.every(Boolean)).toBe(true)
    const docs = new Map(parsed.map((item) => [item![2], item![1].trim()]))
    expect(docs.size).toBe(parsed.length)
    expect([...docs.keys()].sort()).toEqual(Object.keys(textEllipsisProps).sort())
    for (const [name, definition] of Object.entries(textEllipsisProps)) expect(docs.get(name), name).toBe(runtimeType(definition))
  })

  it('@event 与 defineEmits 字符串数组 1:1 一致；v-model 的 update 事件由 expanded 属性说明', () => {
    const parsed = tagTexts('event').map((comment) => EVENT_RE.exec(comment))
    expect(parsed.every(Boolean)).toBe(true)
    const emits: string[] = []
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'defineEmits') {
        const [argument] = node.arguments
        if (!argument || !ts.isArrayLiteralExpression(argument)) throw new Error('defineEmits 仅支持字符串字面量数组')
        for (const element of argument.elements) {
          if (!ts.isStringLiteral(element)) throw new Error('defineEmits 包含非字符串字面量')
          emits.push(element.text)
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(sourceFile)
    expect(emits).toContain('update:expanded')
    expect(parsed.map((item) => item![2]).sort()).toEqual(emits.filter((name) => !name.startsWith('update:')).sort())
  })
})

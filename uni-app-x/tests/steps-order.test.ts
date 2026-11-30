import { readFileSync } from 'node:fs'
import path from 'node:path'
import { initPreContext, preJs } from '@dcloudio/uni-cli-shared'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSteps from '../uni_modules/wot-ui-x/components/wd-steps/wd-steps.vue'
import WdStep from '../uni_modules/wot-ui-x/components/wd-step/wd-step.vue'
import { alignOrder, type StepElement } from '../uni_modules/wot-ui-x/components/wd-steps/order'

// jsdom 下 import.meta.url 不是 file 协议，按工作区相对路径读取真实 SFC 源码；内容与 `?raw` 导入一致。
const workspaceRoot = process.cwd().endsWith('uni-app-x') ? path.resolve(process.cwd(), '..') : process.cwd()
const stepsSource = readFileSync(path.resolve(workspaceRoot, 'uni-app-x/uni_modules/wot-ui-x/components/wd-steps/wd-steps.vue'), 'utf8')

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信按声明的注册顺序；App/Web 按实际查询到的元素树/VNode 顺序。 */
const registrationOrder = platform === 'mp-weixin'
/** 只有 App/Web 分支存在“查询失败必须明确不可用”的契约；微信不使用查询。 */
const queryStrategy = platform === 'app' || platform === 'h5'

/**
 * 三个平台的查询入口都由本文件替换为可控探针，其余实现仍用真实模块。
 * probe.read 为 null 时委托真实实现，保证正常路径不是被伪造的。
 */
const probe = vi.hoisted(() => ({ read: null as null | (() => string[] | null), calls: 0 }))

vi.mock('../uni_modules/wot-ui-x/components/wd-steps/order', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-steps/order')>()
  return {
    ...actual,
    readElementOrder: (root: StepElement | null) => {
      probe.calls++
      return probe.read ? probe.read() : actual.readElementOrder(root)
    }
  }
})

vi.mock('../uni_modules/wot-ui-x/components/wd-steps/order-vnode', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-steps/order-vnode')>()
  return {
    ...actual,
    readVNodeOrder: (instance: Parameters<typeof actual.readVNodeOrder>[0]) => {
      probe.calls++
      return probe.read ? probe.read() : actual.readVNodeOrder(instance)
    }
  }
})

enableAutoUnmount(afterEach)

async function flush() {
  // 注册 → 初次读取 → 最多 2 次 nextTick 重试 → 提交
  for (let index = 0; index < 8; index++) await nextTick()
}

type Wrapper = ReturnType<typeof mount>

function mountList(ids: string[] = ['A', 'B', 'C'], stepsProps: Record<string, unknown> = { active: 1 }) {
  const items = ref(ids)
  const wrapper = mount(WdSteps, {
    props: stepsProps,
    slots: { default: () => items.value.map((id) => h(WdStep, { key: id, title: id })) }
  })
  return { items, wrapper }
}

const statusNames = ['finished', 'process', 'error', 'wait'] as const

function statusOf(step: ReturnType<Wrapper['find']>): string {
  return statusNames.find((name) => step.classes().includes('wd-step--' + name)) || ''
}

/** 标题 → 状态；同名标题不允许出现，用于确认平台顺序与状态来自同一序列。 */
function statusMap(wrapper: Wrapper): Record<string, string> {
  const map: Record<string, string> = {}
  for (const step of wrapper.findAll('.wd-step')) {
    const title = step.find('.wd-step__title')
    map[title.exists() ? title.text() : ''] = statusOf(step)
  }
  return map
}

/** 标题 → 序号（finished 的圆形显示对号，没有数字时为空）。 */
function numberMap(wrapper: Wrapper): Record<string, string> {
  const map: Record<string, string> = {}
  for (const step of wrapper.findAll('.wd-step')) {
    const title = step.find('.wd-step__title')
    const number = step.find('.wd-step__circle-text')
    map[title.exists() ? title.text() : ''] = number.exists() ? number.text() : ''
  }
  return map
}

/** DOM 顺序的标题；与状态/序号是两回事，微信允许二者不同。 */
function domTitles(wrapper: Wrapper): string[] {
  return wrapper
    .findAll('.wd-step')
    .map((step) => step.find('.wd-step__title').text())
    .filter((title) => title !== '')
}

function stepIds(wrapper: Wrapper): string[] {
  return wrapper.findAll('.wd-step').map((step) => step.attributes('id') || '')
}

function lineCount(wrapper: Wrapper): number {
  return wrapper.findAll('.wd-step__line').length
}

/** DOM 顺序中画了连接线的步骤标题；与序号一样受平台顺序影响。 */
function lineTitles(wrapper: Wrapper): string[] {
  return wrapper
    .findAll('.wd-step')
    .filter((step) => step.find('.wd-step__line').exists())
    .map((step) => step.find('.wd-step__title').text())
}

/** 只统计属于最外层 Steps 的连接线，避免嵌套 Steps 的线混入。 */
function outerLineCount(wrapper: Wrapper): number {
  const outer = wrapper.findAll('.wd-steps')[0]
  const lines = outer.findAll('.wd-step__line')
  return lines.filter((line) => line.element.closest('.wd-steps') === outer.element).length
}

beforeEach(() => {
  probe.read = null
  probe.calls = 0
  vi.restoreAllMocks()
})

describe('顺序校验纯函数', () => {
  it('完整且唯一的已注册顺序才算成功', () => {
    expect(alignOrder(['a', 'b', 'c'], ['a', 'b', 'c'])).toEqual({ ids: ['a', 'b', 'c'] })
    expect(alignOrder(['c', 'a', 'b'], ['a', 'b', 'c'])).toEqual({ ids: ['c', 'a', 'b'] })
    expect(alignOrder([], [])).toEqual({ ids: [] })
  })

  it('查询为空、仅部分结果、重复 id 都返回明确失败原因', () => {
    expect(alignOrder(null, ['a', 'b'])).toEqual({ ids: null, failure: 'query-failed' })
    expect(alignOrder(['a'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
    expect(alignOrder(['a', 'a', 'b'], ['a', 'b'])).toEqual({ ids: null, failure: 'duplicate-id' })
  })

  it('只接受已注册 id，嵌套 Steps 的成员不会误归外层', () => {
    expect(alignOrder(['inner-1', 'a', 'inner-2', 'b'], ['a', 'b'])).toEqual({ ids: ['a', 'b'] })
    expect(alignOrder(['inner-1', 'inner-2'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
  })
})

describe('三平台顺序基线（A/B/C，active=1）', () => {
  it('初始 A0/B1/C2：状态、序号与连线来自同一份有效顺序', async () => {
    const { wrapper } = mountList()
    await flush()
    expect(domTitles(wrapper)).toEqual(['A', 'B', 'C'])
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })
    expect(numberMap(wrapper)).toEqual({ A: '', B: '2', C: '3' })
    expect(lineCount(wrapper)).toBe(2)
    const lines = wrapper.findAll('.wd-step__line')
    expect(lines[0].classes()).toContain('is-active')
    expect(lines[1].classes()).not.toContain('is-active')
  })

  it('只反转已有 key：App/Web 变 C0/B1/A2，微信仍 A0/B1/C2，实例 id 保留', async () => {
    const { items, wrapper } = mountList()
    await flush()
    const before = new Map(wrapper.findAll('.wd-step').map((step) => [step.find('.wd-step__title').text(), step.attributes('id')]))
    items.value = ['C', 'B', 'A']
    await flush()
    expect(domTitles(wrapper)).toEqual(['C', 'B', 'A'])
    // 同一批 key 复用实例：标题对应的根 id 不变。
    for (const step of wrapper.findAll('.wd-step')) {
      expect(step.attributes('id')).toBe(before.get(step.find('.wd-step__title').text()))
    }
    if (registrationOrder) {
      // 注册顺序不随 key 重排移动：A 仍 finished，B 仍 process，C 仍 wait。
      expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })
      expect(numberMap(wrapper)).toEqual({ A: '', B: '2', C: '3' })
      // C 注册在末位没有线；A/B 都有线，但 DOM 顺序是 C/B/A。
      expect(lineCount(wrapper)).toBe(2)
      expect(lineTitles(wrapper)).toEqual(['B', 'A'])
    } else {
      expect(statusMap(wrapper)).toEqual({ C: 'finished', B: 'process', A: 'wait' })
      expect(numberMap(wrapper)).toEqual({ C: '', B: '2', A: '3' })
      expect(lineCount(wrapper)).toBe(2)
      expect(lineTitles(wrapper)).toEqual(['C', 'B'])
    }
  })

  it('前插 D：App/Web 为 D0，微信追加为末位 D3', async () => {
    const { items, wrapper } = mountList()
    await flush()
    items.value = ['D', 'A', 'B', 'C']
    await flush()
    expect(domTitles(wrapper)).toEqual(['D', 'A', 'B', 'C'])
    if (registrationOrder) {
      expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait', D: 'wait' })
      expect(numberMap(wrapper)).toEqual({ A: '', B: '2', C: '3', D: '4' })
      // D 在注册末位，DOM 首位但不画线；其余三项按注册位置各有一条线。
      expect(lineCount(wrapper)).toBe(3)
      expect(lineTitles(wrapper)).toEqual(['A', 'B', 'C'])
    } else {
      expect(statusMap(wrapper)).toEqual({ D: 'finished', A: 'process', B: 'wait', C: 'wait' })
      expect(numberMap(wrapper)).toEqual({ D: '', A: '2', B: '3', C: '4' })
      expect(lineCount(wrapper)).toBe(3)
      expect(lineTitles(wrapper)).toEqual(['D', 'A', 'B'])
    }
  })

  it('成员集合变化后，新顺序就绪前不继续消费旧索引', async () => {
    const { items, wrapper } = mountList()
    await flush()
    items.value = ['A', 'B', 'C', 'D']
    // 只等组件更新完成的一轮：此时新成员已注册，但有效顺序尚未发布。
    await nextTick()
    expect(wrapper.findAll('.wd-step')).toHaveLength(4)
    expect(statusMap(wrapper)).toEqual({ A: '', B: '', C: '', D: '' })
    expect(lineCount(wrapper)).toBe(0)
    await flush()
    expect(statusMap(wrapper)).not.toEqual({ A: '', B: '', C: '', D: '' })
  })

  it('删除非活动成员后按同一 active 重新比较，恢复项依平台追加或按视觉排序', async () => {
    const { items, wrapper } = mountList()
    await flush()
    items.value = ['B', 'C']
    await flush()
    expect(statusMap(wrapper)).toEqual({ B: 'finished', C: 'process' })

    items.value = ['A', 'B', 'C']
    await flush()
    expect(domTitles(wrapper)).toEqual(['A', 'B', 'C'])
    if (registrationOrder) {
      // B/C 仍然注册在前，恢复的 A 追加到末位。
      expect(statusMap(wrapper)).toEqual({ B: 'finished', C: 'process', A: 'wait' })
    } else {
      expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })
    }
  })

  it('删除最后一项后连接线更新，空组重新加入后恢复', async () => {
    const { items, wrapper } = mountList(['A', 'B', 'C'], { active: 3 })
    await flush()
    expect(lineCount(wrapper)).toBe(2)

    items.value = ['A', 'B']
    await flush()
    expect(lineCount(wrapper)).toBe(1)
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'finished' })

    items.value = []
    await flush()
    expect(wrapper.findAll('.wd-step')).toHaveLength(0)

    items.value = ['A', 'B']
    await flush()
    expect(lineCount(wrapper)).toBe(1)
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'finished' })
  })
})

describe('普通包装、条件挂载、隐藏与嵌套', () => {
  it('普通包装组件独立反转：Web 跟随重读，App 未通知属于已记录缺口，微信保持注册顺序', async () => {
    const wrappedOrder = ref(['A', 'B', 'C'])
    const WrappedList = defineComponent({
      setup() {
        return () =>
          h(
            'view',
            wrappedOrder.value.map((id) => h(WdStep, { key: id, title: id }))
          )
      }
    })
    const wrapper = mount(WdSteps, { props: { active: 1 }, slots: { default: () => h(WrappedList) } })
    await flush()
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })

    wrappedOrder.value = ['C', 'B', 'A']
    await flush()
    expect(domTitles(wrapper)).toEqual(['C', 'B', 'A'])
    if (platform === 'h5') {
      // Web 由局部 DOM childList 观察触发重读，索引跟随新的渲染顺序。
      expect(statusMap(wrapper)).toEqual({ C: 'finished', B: 'process', A: 'wait' })
    } else {
      // App 仅靠自身更新或成员通知重查：包装组件内部纯重排不会通知外层 Steps。
      // 这是本轮明确记录的 App 缺口，不能把微信/注册顺序结果当作 App 动态排序已交付。
      expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })
    }
  })

  it('v-if 真正卸载成员并按平台重新编号，恢复后 C 追加或回到视觉末位', async () => {
    const ids = ref(['A', 'B', 'C'])
    const showC = ref(true)
    const wrapper = mount(WdSteps, {
      props: { active: 1 },
      slots: {
        default: () => ids.value.map((id) => (id === 'C' && !showC.value ? null : h(WdStep, { key: id, title: id })))
      }
    })
    await flush()
    expect(lineCount(wrapper)).toBe(2)
    showC.value = false
    await flush()
    expect(domTitles(wrapper)).toEqual(['A', 'B'])
    expect(lineCount(wrapper)).toBe(1)
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process' })

    showC.value = true
    await flush()
    expect(domTitles(wrapper)).toEqual(['A', 'B', 'C'])
    expect(lineCount(wrapper)).toBe(2)
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })
  })

  it('仅 display 隐藏不卸载成员，邻居序号和连线不变', async () => {
    const { wrapper } = mountList(['A', 'B', 'C'])
    await flush()
    const before = statusMap(wrapper)
    const second = wrapper.findAll('.wd-step')[1]
    ;(second.element as HTMLElement).style.display = 'none'
    await flush()
    expect(wrapper.findAll('.wd-step')).toHaveLength(3)
    expect(statusMap(wrapper)).toEqual(before)
    expect(lineCount(wrapper)).toBe(2)
    ;(second.element as HTMLElement).style.display = ''
  })

  it('嵌套 Steps 的成员只注册到最近父级，外层序号、连线与状态不受影响', async () => {
    const outer = ref(['A', 'B'])
    const inner = ref(['I1', 'I2'])
    const wrapper = mount(WdSteps, {
      props: { active: 0 },
      slots: {
        default: () => [
          ...outer.value.map((id) => h(WdStep, { key: id, title: id })),
          h(WdSteps, { key: 'inner', active: 1, dot: true }, { default: () => inner.value.map((id) => h(WdStep, { key: id, title: id })) })
        ]
      }
    })
    await flush()
    expect(statusMap(wrapper)).toEqual({ A: 'process', B: 'wait', I1: 'finished', I2: 'process' })
    expect(outerLineCount(wrapper)).toBe(1)
    const outerBody = wrapper.findAll('.wd-steps__body')[0].element as HTMLElement
    const directSteps = Array.from(outerBody.children).filter((child) => child.classList.contains('wd-step'))
    expect(directSteps.map((child) => child.querySelector('.wd-step__title')?.textContent)).toEqual(['A', 'B'])

    // 内层插入不影响外层序号与连线。
    inner.value = ['I1', 'I2', 'I3']
    await flush()
    expect(statusMap(wrapper).A).toBe('process')
    expect(outerLineCount(wrapper)).toBe(1)
  })
})

describe.skipIf(!queryStrategy)('App/Web 查询失败与过期结果契约', () => {
  it('查询为 null 时保留成员锚点但清除序号/状态/连线，并给出诊断', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList()
    await flush()
    expect(lineCount(wrapper)).toBe(2)

    probe.read = () => null
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    // 成员锚点必须保留，不能靠删子项掩盖失败。
    expect(wrapper.findAll('.wd-step')).toHaveLength(3)
    expect(stepIds(wrapper).every((id) => id.startsWith('wot-step-x-'))).toBe(true)
    expect(statusMap(wrapper)).toEqual({ A: '', B: '', C: '' })
    expect(numberMap(wrapper)).toEqual({ A: '', B: '', C: '' })
    expect(lineCount(wrapper)).toBe(0)
    expect(wrapper.findAll('.wd-step')[0].classes()).toContain('is-order-unavailable')
    expect(warn).toHaveBeenCalled()
    expect(warn.mock.calls.at(-1)?.[0]).toContain('[wd-steps] 顺序不可用')
    expect(warn.mock.calls.at(-1)?.[0]).toContain('查询没有返回已渲染顺序')
  })

  it('只返回部分成员、重复锚点或仅他组成员都判为不可用', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList()
    await flush()
    const ids = stepIds(wrapper)

    const cases = [
      [() => ids.slice(0, 2), '只返回部分已注册成员'],
      [() => [ids[0], ids[0], ids[1], ids[2]], '顺序中出现重复 id'],
      [() => ['inner-1', 'inner-2'], '只返回部分已注册成员']
    ] as const
    for (const [index, [value, message]] of cases.entries()) {
      probe.read = value
      // 每次换一个实际变化的属性，确保触发新一轮查询而不是复用上一轮结果。
      await wrapper.setProps({ customStyle: `background-color:transparent;opacity:${index};` })
      await flush()
      expect(statusMap(wrapper)).toEqual({ A: '', B: '', C: '' })
      expect(lineCount(wrapper)).toBe(0)
      expect(vi.mocked(console.warn).mock.calls.at(-1)?.[0]).toContain(message)
    }
  })

  it('失败时不回落到注册顺序或上次成功快照，恢复完整查询后重新发布', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList(['A', 'B', 'C'], { active: 1 })
    await flush()
    probe.read = () => null
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    // 若回落到注册顺序，A 仍是 finished 且有连线；这里必须彻底不输出。
    expect(statusMap(wrapper)).toEqual({ A: '', B: '', C: '' })
    expect(lineCount(wrapper)).toBe(0)
    const failWarnCount = warn.mock.calls.length

    // 连续失败不重复刷屏。
    await wrapper.setProps({ customStyle: 'background-color:transparent;padding:0px;' })
    await flush()
    expect(warn.mock.calls.length).toBe(failWarnCount)

    probe.read = null
    await wrapper.setProps({ customStyle: 'background-color:transparent;' })
    await flush()
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })
    expect(lineCount(wrapper)).toBe(2)
  })

  it('成员变化期间返回的旧快照不会被当作成功', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { items, wrapper } = mountList()
    await flush()
    const stale = stepIds(wrapper)
    items.value = ['A', 'B', 'C', 'D']
    // 晚到的结果仍是旧的三项集合。
    probe.read = () => stale
    await flush()
    expect(wrapper.findAll('.wd-step')).toHaveLength(4)
    expect(statusMap(wrapper)).toEqual({ A: '', B: '', C: '', D: '' })
    expect(lineCount(wrapper)).toBe(0)
  })

  it('查询中卸载不会写回，也不会新增告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper } = mountList()
    await flush()
    const before = warn.mock.calls.length
    probe.read = () => null
    wrapper.unmount()
    await flush()
    expect(warn.mock.calls.length).toBe(before)
  })

  it('同一有效快照不重复查询，flush 后不形成更新循环', async () => {
    const { wrapper } = mountList()
    await flush()
    const first = probe.calls
    expect(first).toBeGreaterThan(0)
    await flush()
    await flush()
    expect(probe.calls - first).toBeLessThanOrEqual(3)
    expect(wrapper.findAll('.wd-step')).toHaveLength(3)
  })
})

describe('微信注册顺序策略', () => {
  it('微信不读取元素树/VNode，只按当前注册集合发布', async () => {
    if (!registrationOrder) return
    const { wrapper } = mountList()
    await flush()
    expect(probe.calls).toBe(0)
    expect(statusMap(wrapper)).toEqual({ A: 'finished', B: 'process', C: 'wait' })
  })
})

describe('Steps 平台依赖隔离（预处理检查，不代替目标编译）', () => {
  const compile = (target: 'app' | 'h5' | 'mp-weixin') => {
    initPreContext(target, {}, undefined, true)
    return preJs(stepsSource, 'wd-steps.vue')
  }

  it('App 只保留元素树读取，Web 只保留 VNode，微信只保留注册顺序', () => {
    try {
      const app = compile('app')
      expect(app).toContain('readElementOrder(body.value)')
      expect(app).not.toContain('order-vnode')
      expect(app).not.toContain('readVNodeOrder')
      expect(app).not.toMatch(/strategy = 'registration'/)

      const h5 = compile('h5')
      expect(h5).toContain('./order-vnode')
      expect(h5).toContain('readVNodeOrder(instance)')
      expect(h5).not.toContain('readElementOrder')

      const weixin = compile('mp-weixin')
      expect(weixin).toMatch(/strategy = 'registration'/)
      expect(weixin).not.toContain('order-vnode')
      expect(weixin).not.toContain('readVNodeOrder')
      expect(weixin).not.toContain('readElementOrder')
    } finally {
      // 恢复当前测试平台，避免影响后续测试文件的 SFC 预处理。
      initPreContext(platform as 'app' | 'h5' | 'mp-weixin', {}, undefined, true)
    }
  })
})

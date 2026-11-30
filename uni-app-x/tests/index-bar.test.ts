import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, isRef, nextTick, ref, type Ref } from 'vue'
import { handleAnchorMoved } from '../uni_modules/wot-ui-x/components/wd-index-anchor/move-mp'
import WdIndexBar from '../uni_modules/wot-ui-x/components/wd-index-bar/wd-index-bar.vue'
import WdIndexAnchor from '../uni_modules/wot-ui-x/components/wd-index-anchor/wd-index-anchor.vue'

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信只移动已有 key 时保持注册顺序；App/Web 跟随实际渲染位置。 */
const registrationOrder = platform === 'mp-weixin'

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], resize: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onResize: (callback: () => void) => pageHooks.resize.push(callback)
}))

interface Selection {
  selector: string
  all: boolean
}

let scrollTop = 0
let contentHeight = 600
let sidebarTop = 100
let itemHeight = 20
let anchorHeight = 40
let defer = false
let pending: Array<() => void> = []

function anchorNodes(scope: Element): Element[] {
  return Array.from(scope.querySelectorAll('.wd-index-anchor'))
}

function anchorRect(node: Element) {
  const bar = node.closest('.wd-index-bar') ?? document.body
  const index = anchorNodes(bar).indexOf(node)
  const transform = (node as HTMLElement).style?.transform ?? ''
  const pin = Number(/translateY\((-?[\d.]+)px\)/.exec(transform)?.[1] ?? 0)
  // 模拟真实 boundingClientRect：包含当前吸顶 transform。
  return { top: 10 + index * 100 - scrollTop + pin, left: 0, width: 300, height: anchorHeight }
}

function rectFor(scope: unknown, selector: string) {
  const root = ((scope as { $el?: Element } | null)?.$el ?? document.body) as Element
  if (selector.startsWith('#')) {
    const id = selector.slice(1)
    if (root.id === id) {
      if (root.classList.contains('wd-index-anchor')) return anchorRect(root)
      return { top: 10, left: 0, width: 300, height: 400 }
    }
    const node = root.querySelector(selector)
    if (!node) return null
    if (node.classList.contains('wd-index-bar__body')) return { top: 0, left: 0, width: 300, height: contentHeight }
    if (node.classList.contains('wd-index-anchor')) return anchorRect(node)
    return { top: 0, left: 0, width: 300, height: 20 }
  }
  if (selector === '.wd-index-bar__sidebar') {
    const node = root.querySelector(selector)
    if (!node) return null
    return { top: sidebarTop, left: 0, width: itemHeight, height: anchorNodes(root).length * itemHeight }
  }
  return null
}

function listFor(scope: unknown, selector: string) {
  const root = ((scope as { $el?: Element } | null)?.$el ?? document.body) as Element
  if (selector !== '.wd-index-bar__index') return []
  return Array.from(root.querySelectorAll(selector)).map(() => ({ top: sidebarTop, left: 0, width: itemHeight, height: itemHeight }))
}

function build(scope: unknown, selections: Selection[]) {
  return selections.map((item) => (item.all ? listFor(scope, item.selector) : rectFor(scope, item.selector)))
}

beforeEach(() => {
  scrollTop = 0
  contentHeight = 600
  sidebarTop = 100
  itemHeight = 20
  anchorHeight = 40
  defer = false
  pending = []
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.resize.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let scope: unknown = null
      const selections: Selection[] = []
      const query = {
        in(value: unknown) {
          scope = value
          return query
        },
        select(selector: string) {
          selections.push({ selector, all: false })
          return { boundingClientRect: () => query }
        },
        selectAll(selector: string) {
          selections.push({ selector, all: true })
          return { boundingClientRect: () => query }
        },
        exec(done: (result: unknown) => void) {
          const result = build(scope, selections)
          if (defer) pending.push(() => done(result))
          else done(result)
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function wait(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

async function settle(times = 60) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

type Names = string[] | Ref<string[]>

function mountBar(names: Names, props: Record<string, unknown> = {}) {
  const items = isRef(names) ? names : ref(names)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(WdIndexBar, props, {
            default: () => items.value.map((name) => h(WdIndexAnchor, { key: name, index: name }))
          })
      }
    }),
    { attachTo: document.body }
  )
  return { wrapper, items }
}

function labels(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-index-bar__index').map((item) => item.text())
}

function activeLabels(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('.wd-index-bar__index')
    .filter((item) => item.classes().includes('is-active'))
    .map((item) => item.text())
}

function scrollTo(wrapper: ReturnType<typeof mount>, value: number) {
  scrollTop = value
  wrapper.find('.wd-index-bar__content').element.dispatchEvent(new CustomEvent('scroll', { detail: { scrollTop: value } }))
}

function scrollAttribute(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-index-bar__content').attributes('scroll-top')
}

describe('IndexBar 注册、顺序与高亮', () => {
  it('注册后渲染侧栏，首项默认高亮', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    expect(labels(wrapper)).toEqual(['A', 'B', 'C'])
    expect(activeLabels(wrapper)).toEqual(['A'])
  })

  it('滚动按内容坐标反选，向上/向下都正确', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    scrollTo(wrapper, 120)
    await settle()
    expect(activeLabels(wrapper)).toEqual(['B'])
    scrollTo(wrapper, 20)
    await settle()
    expect(activeLabels(wrapper)).toEqual(['A'])
    scrollTo(wrapper, 250)
    await settle()
    expect(activeLabels(wrapper)).toEqual(['C'])
  })

  it('sticky 真实位移：当前锚点贴顶，下一组到达时被推走', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'], { sticky: true })
    await settle()
    scrollTo(wrapper, 20)
    await settle()
    let first = wrapper.findAll('.wd-index-anchor')[0]
    expect(first.attributes('style')).toContain('translateY(20px)')

    scrollTo(wrapper, 180)
    await settle()
    first = wrapper.findAll('.wd-index-anchor')[0]
    const second = wrapper.findAll('.wd-index-anchor')[1]
    // A 自然 top=-180，位移 60 → 视觉 top=-120；B 自然 top=-80，位移 60 → 视觉 top=-20。
    expect(first.attributes('style')).toContain('translateY(60px)')
    expect(second.attributes('style')).toContain('translateY(60px)')
  })

  it('仅移动已有 key：侧栏顺序遵循平台策略，滚动与吸顶按实际内容位置', async () => {
    const { wrapper, items } = mountBar(['A', 'B', 'C'], { sticky: true })
    await settle()
    items.value = ['C', 'B', 'A']
    await settle()
    // 微信注册顺序不变，靠空闲重测校正实际内容位置。
    if (registrationOrder) await wait(180)
    await settle()
    expect(labels(wrapper)).toEqual(registrationOrder ? ['A', 'B', 'C'] : ['C', 'B', 'A'])

    // 用户没有再次滚动时，也必须高亮当前视口顶部的 C。
    expect(activeLabels(wrapper)).toEqual(['C'])

    scrollTo(wrapper, 10)
    await settle()
    expect(activeLabels(wrapper)).toEqual(['C'])
    const pinned = wrapper.findAll('.wd-index-anchor').filter((item) => String(item.attributes('style')).includes('translateY(10px)'))
    expect(pinned.map((item) => item.text())).toEqual(['C'])

    const labelA = wrapper.findAll('.wd-index-bar__index').find((item) => item.text() === 'A')!
    await labelA.trigger('click')
    await settle()
    expect(scrollAttribute(wrapper)).toBe('200')
  })

  it.skipIf(!registrationOrder)('微信仅视图层移动、没有 Vue updated 时，原生 moved 仍校正高亮和定位', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'], { sticky: true })
    await settle()
    // 先耗尽初次渲染的空闲测量，避免旧定时器让本例误通过。
    await wait(180)
    await settle()
    const nodes = wrapper.findAll('.wd-index-anchor').map((item) => item.element)
    const body = nodes[0].parentElement!
    body.insertBefore(nodes[2], nodes[0])
    body.insertBefore(nodes[1], nodes[0])
    await settle()
    expect(activeLabels(wrapper)).toEqual(['A'])

    handleAnchorMoved.call({
      createSelectorQuery: () => ({
        select: () => ({ fields: () => ({ exec: (done) => done([{ id: nodes[2].id }]) }) })
      })
    })
    await settle()
    expect(labels(wrapper)).toEqual(['A', 'B', 'C'])
    expect(activeLabels(wrapper)).toEqual(['C'])
    await wrapper.findAll('.wd-index-bar__index')[0].trigger('click')
    await settle()
    expect(scrollAttribute(wrapper)).toBe('200')
  })

  it('吸顶状态下的空闲重测扣除 transform，偏移与高亮不跳动', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'], { sticky: true })
    await settle()
    scrollTo(wrapper, 20)
    await settle()
    expect(wrapper.findAll('.wd-index-anchor')[0].attributes('style')).toContain('translateY(20px)')
    await wait(180)
    await settle()
    expect(wrapper.findAll('.wd-index-anchor')[0].attributes('style')).toContain('translateY(20px)')
    expect(activeLabels(wrapper)).toEqual(['A'])
    // 20 是观测位置；未下发新的滚动指令，避免持续回写打断原生惯性。
    expect(scrollAttribute(wrapper)).toBe('0')
  })

  it('删除首项后活动身份回落到新的首项，测量随成员重建', async () => {
    const { wrapper, items } = mountBar(['A', 'B', 'C'])
    await settle()
    items.value = ['B', 'C']
    await settle()
    expect(labels(wrapper)).toEqual(['B', 'C'])
    expect(activeLabels(wrapper)).toEqual(['B'])
  })

  it('动态修改 index 更新侧栏文案与当前高亮，身份保持', async () => {
    const items = ref([
      { key: 'a', index: 'A' },
      { key: 'b', index: 'B' }
    ])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            WdIndexBar,
            {},
            {
              default: () => items.value.map((item) => h(WdIndexAnchor, { key: item.key, index: item.index }))
            }
          )
      }),
      { attachTo: document.body }
    )
    await settle()
    expect(labels(wrapper)).toEqual(['A', 'B'])
    expect(activeLabels(wrapper)).toEqual(['A'])

    items.value[0].index = 'Z'
    await settle()
    expect(labels(wrapper)).toEqual(['Z', 'B'])
    expect(activeLabels(wrapper)).toEqual(['Z'])
  })

  it('数字与字符串 index 严格身份，高亮落在对应位置', async () => {
    const items = ref<Array<string | number>>([0, '0', 1])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            WdIndexBar,
            {},
            {
              default: () => items.value.map((name) => h(WdIndexAnchor, { key: typeof name + ':' + String(name), index: name }))
            }
          )
      }),
      { attachTo: document.body }
    )
    await settle()
    expect(labels(wrapper)).toEqual(['0', '0', '1'])
    await wrapper.findAll('.wd-index-bar__index')[1].trigger('click')
    await settle()
    const classes = wrapper.findAll('.wd-index-bar__index').map((item) => item.classes().includes('is-active'))
    expect(classes).toEqual([false, true, false])
  })

  it('两个实例各自注册，侧栏与高亮互不串扰', async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h('view', {}, [
            h(WdIndexBar, { key: 'one' }, { default: () => ['A', 'B'].map((name) => h(WdIndexAnchor, { key: name, index: name })) }),
            h(WdIndexBar, { key: 'two' }, { default: () => ['X', 'Y'].map((name) => h(WdIndexAnchor, { key: name, index: name })) })
          ])
      }),
      { attachTo: document.body }
    )
    await settle()
    const bars = wrapper.findAll('.wd-index-bar')
    expect(bars).toHaveLength(2)
    expect(bars[0].findAll('.wd-index-bar__index').map((item) => item.text())).toEqual(['A', 'B'])
    expect(bars[1].findAll('.wd-index-bar__index').map((item) => item.text())).toEqual(['X', 'Y'])
    await bars[1].findAll('.wd-index-bar__index')[1].trigger('click')
    await settle()
    expect(
      bars[0]
        .findAll('.wd-index-bar__index')
        .filter((item) => item.classes().includes('is-active'))
        .map((item) => item.text())
    ).toEqual(['A'])
    expect(
      bars[1]
        .findAll('.wd-index-bar__index')
        .filter((item) => item.classes().includes('is-active'))
        .map((item) => item.text())
    ).toEqual(['Y'])
  })

  it('普通包装组件内仍能注册并排到正确顺序', async () => {
    const Shell = defineComponent({
      setup:
        (_, { slots }) =>
        () =>
          h('view', { class: 'anchor-shell' }, slots.default?.())
    })
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            WdIndexBar,
            {},
            {
              default: () => ['A', 'B', 'C'].map((name) => h(Shell, { key: name }, { default: () => h(WdIndexAnchor, { index: name }) }))
            }
          )
      }),
      { attachTo: document.body }
    )
    await settle()
    expect(labels(wrapper)).toEqual(['A', 'B', 'C'])
    expect(wrapper.findAll('.anchor-shell').length).toBe(3)
  })

  it('空列表不渲染侧栏，滚动与测量不抛错', async () => {
    const { wrapper } = mountBar([])
    await settle()
    expect(labels(wrapper)).toEqual([])
    scrollTo(wrapper, 100)
    await settle()
    expect(wrapper.find('.wd-index-bar__current-index').exists()).toBe(false)
  })

  it('隐藏后恢复重新测量，不沿用隐藏期间的零尺寸', async () => {
    const { wrapper } = mountBar(['A', 'B'], { sticky: true })
    await settle()
    pageHooks.hide.forEach((callback) => callback())
    await settle()
    expect(wrapper.findAll('.wd-index-anchor').every((item) => !String(item.attributes('style')).includes('translateY'))).toBe(true)
    pageHooks.show.forEach((callback) => callback())
    await settle()
    scrollTo(wrapper, 20)
    await settle()
    expect(wrapper.findAll('.wd-index-anchor')[0].attributes('style')).toContain('translateY(20px)')
  })

  it('卸载后迟到的测量回调不写回，也不产生未处理异常', async () => {
    defer = true
    const { wrapper } = mountBar(['A', 'B'])
    await settle()
    wrapper.unmount()
    const callbacks = pending
    pending = []
    expect(() => callbacks.forEach((callback) => callback())).not.toThrow()
  })
})

it('异步测量期间滚动时废弃跨帧坐标，重新测量后 B 仍定位到 100', async () => {
  const { wrapper } = mountBar(['A', 'B', 'C'], { sticky: true })
  await settle()
  defer = true
  pageHooks.resize.forEach((callback) => callback())
  await settle()
  const layoutCallbacks = pending.splice(0)
  layoutCallbacks.forEach((callback) => callback())
  await settle()
  // 此时锚点矩形已在 scrollTop=0 采集，但回调尚未返回。
  scrollTo(wrapper, 60)
  await settle()
  defer = false
  pending.splice(0).forEach((callback) => callback())
  await settle()
  await wrapper.findAll('.wd-index-bar__index')[1].trigger('click')
  await settle()
  expect(scrollAttribute(wrapper)).toBe('100')
})

it('测量连续失败时清除已有吸顶几何，不能使用旧布局定位', async () => {
  const { wrapper } = mountBar(['A', 'B', 'C'], { sticky: true })
  await settle()
  scrollTo(wrapper, 20)
  await settle()
  expect(wrapper.findAll('.wd-index-anchor')[0].attributes('style')).toContain('translateY(20px)')
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      throw new Error('query unavailable')
    }
  })
  pageHooks.resize.forEach((callback) => callback())
  await settle()
  await wait(180)
  await settle()
  expect(wrapper.findAll('.wd-index-anchor')[0].attributes('style')).not.toContain('translateY')
})

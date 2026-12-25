import type { TabsChange, TabsExpose, TabsProps } from '../uni_modules/wot-ui-x/components/wd-tabs/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, onMounted, reactive, ref } from 'vue'
import WdTabs from '../uni_modules/wot-ui-x/components/wd-tabs/wd-tabs.vue'
import WdTab from '../uni_modules/wot-ui-x/components/wd-tab/wd-tab.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { themeStyleEnabled } from '../uni_modules/wot-ui-x/styles/generated/theme-style.generated'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { createTabRegistry, type TabsOrderError } from '../uni_modules/wot-ui-x/components/wd-tabs/registry'
import { readElementOrder } from '../uni_modules/wot-ui-x/components/wd-tabs/order'
import * as vnodeOrder from '../uni_modules/wot-ui-x/components/wd-tabs/order-vnode'

const registrationOrder = ['mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')
const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], resize: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onResize: (callback: () => void) => pageHooks.resize.push(callback)
}))
enableAutoUnmount(afterEach)
let layoutHidden = false
let navOffset = 0
let paintedLineOffset = 0
let delayMeasurement = false
let pendingMeasurements: (() => void)[] = []
let pendingViewportChecks: (() => void)[] | undefined
beforeEach(() => {
  vi.useFakeTimers()
  pageHooks.show.length = pageHooks.hide.length = pageHooks.resize.length = 0
  layoutHidden = false
  navOffset = 0
  paintedLineOffset = 0
  delayMeasurement = false
  pendingMeasurements = []
  pendingViewportChecks = undefined
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let scope: { $el: Element }, selector: string, done: (nodes: { id: string }[] | null) => void
      const selections: string[] = []
      function rect(selector: string) {
        const node = scope.$el.querySelector(selector)
        if (!node || layoutHidden) return null
        if (selector === '.wd-tabs__scroller') return { left: 10, top: 20, width: 300, height: 40 }
        if (selector === '.wd-tabs__nav') {
          const width = Array.from(node.querySelectorAll(':scope > .wd-tabs__nav-item')).reduce(
            (sum, el) => sum + el.querySelector('.wd-tabs__title')!.textContent!.length * 8 + 32,
            0
          )
          return { left: 10 - navOffset, top: 20, width: Math.max(300, width), height: 40 }
        }
        if (selector === '.wd-tabs__line') {
          const center = parseFloat((node as HTMLElement).style.left) + paintedLineOffset
          return { left: 10 - navOffset + center - 12, top: 56, width: 24, height: 4 }
        }
        const item = node.closest('.wd-tabs__nav-item')!
        const siblings = Array.from(item.parentElement!.querySelectorAll(':scope > .wd-tabs__nav-item'))
        const widthOf = (el: Element) => el.querySelector('.wd-tabs__title')!.textContent!.length * 8 + 32
        const index = siblings.indexOf(item)
        const left = 10 - navOffset + siblings.slice(0, index).reduce((sum, el) => sum + widthOf(el), 0)
        const title = selector.endsWith('-title')
        return { left: left + (title ? 16 : 0), top: 20, width: title ? node.textContent!.length * 8 : widthOf(item), height: 40 }
      }
      const query = {
        in(value: typeof scope) {
          scope = value
          return query
        },
        select(value: string) {
          selections.push(value)
          return { boundingClientRect: () => query }
        },
        selectAll(value: string) {
          selector = value
          return query
        },
        fields(_fields: unknown, callback: typeof done) {
          done = callback
          return query
        },
        exec(callback?: (rects: unknown[]) => void) {
          if (callback) {
            const rects = selections.map(rect)
            if (pendingViewportChecks && selections.join(',') === '.wd-tabs__nav,.wd-tabs__scroller') {
              pendingViewportChecks.push(() => callback(rects))
            } else if (delayMeasurement && selections.some((name) => name.endsWith('-title'))) pendingMeasurements.push(() => callback(rects))
            else callback(rects)
            return
          }
          const elements = Array.from(scope.$el.querySelectorAll(selector.replace('>>>', ' ')))
          done(elements.map((node) => ({ id: node.id })))
        }
      }
      return query
    }
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})
async function settle() {
  for (let i = 0; i < 30; i++) await nextTick()
}
function cssRgb(hex: string) {
  const value = hex.replace('#', '').slice(0, 6)
  return `rgb(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)})`
}
const Shell = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      h('view', {}, slots.default?.())
})
type Item = { key: string; name?: string | number; disabled?: boolean }
function fixture(
  initial: Item[] = ['A', 'B', 'C'].map((name) => ({ key: name, name })),
  value: string | number = 'B',
  options: Partial<TabsProps> = {}
) {
  const items = ref(initial),
    model = ref(value),
    showB = ref(true),
    attached = ref(true),
    hidden = ref(false)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(
            'view',
            { style: hidden.value ? 'display:none' : '' },
            attached.value
              ? [
                  h(
                    WdTabs,
                    {
                      ...options,
                      modelValue: model.value,
                      'onUpdate:modelValue': (name: string | number) => {
                        model.value = name
                      }
                    },
                    {
                      default: () =>
                        h(
                          Shell,
                          {},
                          {
                            default: () =>
                              items.value
                                .filter((item) => item.key !== 'B' || showB.value)
                                .map((item) =>
                                  h(
                                    Shell,
                                    { key: item.key },
                                    {
                                      default: () =>
                                        h(
                                          WdTab,
                                          { name: item.name, title: item.key, disabled: item.disabled },
                                          {
                                            default: () => h('text', { class: 'content-' + item.key }, item.key + ' 内容')
                                          }
                                        )
                                    }
                                  )
                                )
                          }
                        )
                    }
                  )
                ]
              : []
          )
      }
    }),
    { attachTo: document.body }
  )
  const tabs = () => wrapper.getComponent(WdTabs)
  const names = () =>
    tabs()
      .findAll('.wd-tabs__title')
      .map((item) => item.text())
  const api = () => tabs().vm as unknown as TabsExpose
  return { wrapper, items, model, showB, attached, hidden, tabs, names, api }
}

describe('Tabs 横向导航', () => {
  function mountScrollableTabs() {
    const items = Array.from('ABCDEFGHIJKLMNOP', (name) => ({ key: name, name }))
    return fixture(items, 'A')
  }

  it('setActive 的 init 保持导航平滑滚动，关闭本次及回显的指示线动画，下一次普通选择恢复动画', async () => {
    const f = mountScrollableTabs()
    await settle()
    const line = f.tabs().get<HTMLElement>('.wd-tabs__line').element.style
    const nav = f.tabs().get('.wd-tabs__scroller')
    await f.api().setActive('H', true)
    await settle()
    expect(f.tabs().props('modelValue')).toBe('H')
    expect([line.left, line.transitionDuration]).toEqual(['300px', '0ms'])
    expect(nav.attributes('scroll-left')).toBe('150')
    expect(nav.attributes('scroll-with-animation')).toBe('true')

    await f.tabs().findAll('.wd-tabs__nav-item')[9].trigger('click')
    await settle()
    expect(f.model.value).toBe('J')
    expect([line.left, line.transitionDuration]).toEqual(['380px', '300ms'])
    expect(nav.attributes('scroll-left')).toBe('230')
    expect(nav.attributes('scroll-with-animation')).toBe('true')
    expect(f.tabs().emitted('update:modelValue')).toEqual([['H'], ['J']])
  })

  it('setScroll=false 选择和回显只切面板，显式定位和后续外部切换仍可更新导航', async () => {
    const f = mountScrollableTabs()
    await settle()
    const line = f.tabs().get<HTMLElement>('.wd-tabs__line').element.style
    const nav = f.tabs().get('.wd-tabs__scroller')
    expect([line.left, nav.attributes('scroll-left')]).toEqual(['20px', '0'])

    await f.api().setActive('H', false, false)
    await settle()
    expect(f.tabs().props('modelValue')).toBe('H')
    expect(f.wrapper.get('.content-A').isVisible()).toBe(false)
    expect(f.wrapper.get('.content-H').isVisible()).toBe(true)
    expect([line.left, nav.attributes('scroll-left')]).toEqual(['20px', '0'])
    expect(f.tabs().emitted('change')).toEqual([[{ index: 7, name: 'H' }]])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['H']])
    expect(f.tabs().emitted('click')).toBeUndefined()

    await f.api().updateLineStyle(false)
    await settle()
    expect(line.left).toBe('300px')
    await f.api().scrollIntoView()
    await settle()
    expect(nav.attributes('scroll-left')).toBe('150')

    await f.api().setActive('B', false, false)
    await settle()
    expect(f.tabs().props('modelValue')).toBe('B')
    expect([line.left, nav.attributes('scroll-left')]).toEqual(['300px', '150'])
    f.model.value = 'J'
    await settle()
    expect(f.wrapper.get('.content-J').isVisible()).toBe(true)
    expect([line.left, nav.attributes('scroll-left')]).toEqual(['380px', '230'])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['H'], ['B']])
  })

  it.each(['首轮迟到', '重试成功'])('快速往返后保留末项，一次显式定位接受%s的有效测量', async (delivery) => {
    const f = mountScrollableTabs()
    await settle()
    await f.api().setActive('J')
    await settle()
    await f.api().setActive('A')
    await settle()
    await f.api().setActive('J', false, false)
    await settle()
    const nav = f.tabs().get('.wd-tabs__scroller')
    delayMeasurement = true
    const locate = f.api().scrollIntoView()
    await settle()
    const original = pendingMeasurements.splice(0)
    expect(original).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(517)
    expect(nav.attributes('scroll-left')).toBe('0')
    const retry = pendingMeasurements.splice(0)
    expect(retry).toHaveLength(1)
    const background = f.api().updateLineStyle()
    await settle()
    expect(pendingMeasurements).toHaveLength(0)
    const [winner, late] = delivery === '首轮迟到' ? [original, retry] : [retry, original]
    winner[0]()
    await Promise.all([locate, background])
    await settle()
    expect(nav.attributes('scroll-left')).toBe('230')
    expect(nav.attributes('scroll-with-animation')).toBe('true')
    delayMeasurement = false
    await f.api().setActive('B')
    late[0]()
    await settle()
    expect(nav.attributes('scroll-left')).toBe('0')
  })

  it('新选择取消在途的两次显式定位测量', async () => {
    const f = mountScrollableTabs()
    await settle()
    await f.api().setActive('J', false, false)
    await settle()
    delayMeasurement = true
    const locate = f.api().scrollIntoView()
    await settle()
    await vi.advanceTimersByTimeAsync(510)
    const stale = pendingMeasurements.splice(0)
    expect(stale).toHaveLength(2)
    await f.api().setActive('H', false, false)
    await locate
    for (const done of stale) done()
    await settle()
    expect(f.tabs().get('.wd-tabs__scroller').attributes('scroll-left')).toBe('0')
    expect(f.tabs().get<HTMLElement>('.wd-tabs__line').element.style.left).toBe('20px')
  })

  it('跳过定位时，前一次选择的延迟测量不能挪动已保留的导航和指示线', async () => {
    const f = mountScrollableTabs()
    await settle()
    const line = f.tabs().get<HTMLElement>('.wd-tabs__line').element.style
    const nav = f.tabs().get('.wd-tabs__scroller')
    delayMeasurement = true
    f.model.value = 'J'
    await settle()
    expect(pendingMeasurements.length).toBeGreaterThan(0)
    await f.api().setActive('H', false, false)
    await settle()
    for (const complete of pendingMeasurements.splice(0)) complete()
    await settle()
    expect(f.tabs().props('modelValue')).toBe('H')
    expect([line.left, nav.attributes('scroll-left')]).toEqual(['20px', '0'])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['H']])
  })

  it('显式定位等待已经发起的异步保留位置选择，按最新面板滚动', async () => {
    const f = mountScrollableTabs()
    await settle()
    const selection = f.api().setActive('P', false, false)
    const locate = f.api().scrollIntoView()
    await Promise.all([selection, locate])
    await settle()
    expect(f.model.value).toBe('P')
    expect(f.tabs().get('.wd-tabs__scroller').attributes('scroll-left')).toBe('470')
  })

  it.each(['setActive', 'v-model'])('同一轮从六项增加至八项，%s 选择后可立即定位', async (selection) => {
    const makeItems = (names: string) => Array.from(names, (name) => ({ key: name.repeat(9), name }))
    const f = fixture(makeItems('ABCDEF'), 'A')
    await settle()
    expect(f.tabs().get('.wd-tabs__scroller').attributes('direction')).toBe('none')
    f.items.value = makeItems('ABCDEFGH')
    if (selection === 'v-model') f.model.value = 'H'
    await Promise.all([selection === 'setActive' ? f.api().setActive('H', false, false) : undefined, f.api().scrollIntoView()])
    await settle()
    const nav = f.tabs().get('.wd-tabs__scroller')
    expect(nav.attributes('direction')).toBe('horizontal')
    expect(f.wrapper.get('.content-HHHHHHHHH').isVisible()).toBe(true)
    expect(Number(nav.attributes('scroll-left'))).toBeGreaterThan(0)
  })

  it('等待选择时出现更新的保留位置意图，旧定位不滚动', async () => {
    const f = mountScrollableTabs()
    await settle()
    const first = f.api().setActive('P', false, false)
    const locate = f.api().scrollIntoView()
    const latest = f.api().setActive('H', false, false)
    await Promise.all([first, locate, latest])
    await settle()
    expect(f.model.value).toBe('H')
    expect(f.tabs().get('.wd-tabs__scroller').attributes('scroll-left')).toBe('0')
  })

  it('相同绑定值重发后仍停在半途，只按实际可达末端补正一次', async () => {
    const f = mountScrollableTabs()
    await settle()
    await f.api().setActive('P')
    await settle()
    const nav = f.tabs().get('.wd-tabs__scroller')
    navOffset = 180
    await f.api().scrollIntoView()
    await settle()
    expect(nav.attributes('scroll-with-animation')).toBe('true')
    // 模拟原生动画接受命令后停在 210，而实际末端为 640 - 300。
    navOffset = 210
    await vi.advanceTimersByTimeAsync(800)
    expect(nav.attributes('scroll-left')).toBe('340')
    expect(nav.attributes('scroll-with-animation')).toBe('false')
    pendingViewportChecks = []
    navOffset = 100
    await vi.advanceTimersByTimeAsync(1500)
    expect(pendingViewportChecks).toHaveLength(0)
  })

  it('末项居中目标超出滚动边界，已抵达实际末端时不重新下发', async () => {
    const f = mountScrollableTabs()
    await settle()
    await f.api().setActive('P')
    await settle()
    const nav = f.tabs().get('.wd-tabs__scroller')
    const command = nav.attributes('scroll-left')
    navOffset = 340
    pendingViewportChecks = []
    await vi.advanceTimersByTimeAsync(800)
    expect(pendingViewportChecks).toHaveLength(1)
    pendingViewportChecks[0]()
    await settle()
    expect(nav.attributes('scroll-left')).toBe(command)
    expect(nav.attributes('scroll-with-animation')).toBe('true')
  })

  it.each([
    ['代码选择禁用项', 'H', '150'],
    ['绑定值切到禁用项', 'H', '150'],
    ['首项继续右滑', 'A', '0'],
    ['末项继续左滑', 'P', '340']
  ])('%s保留当前项的滚动补正', async (action, active, destination) => {
    const items = Array.from('ABCDEFGHIJKLMNOP', (name) => ({ key: name, name, disabled: name === 'I' }))
    const f = fixture(items, 'B', { swipeable: true })
    await settle()
    await f.api().setActive(active)
    await settle()
    const nav = f.tabs().get('.wd-tabs__scroller')
    expect(nav.attributes('scroll-with-animation')).toBe('true')
    navOffset = 42
    if (action === '代码选择禁用项') await f.api().setActive('I')
    else if (action === '绑定值切到禁用项') f.model.value = 'I'
    else {
      const panels = f.tabs().get('.wd-tabs__panels')
      const start = { clientX: 100, clientY: 100 }
      const end = { clientX: active === 'A' ? 180 : 20, clientY: 100 }
      await panels.trigger('touchstart', { touches: [start] })
      await panels.trigger('touchmove', { touches: [end] })
      await panels.trigger('touchend', { touches: [], changedTouches: [end] })
    }
    await settle()
    expect(f.wrapper.get('.content-' + active).isVisible()).toBe(true)
    pendingViewportChecks = []
    await vi.advanceTimersByTimeAsync(600)
    expect(pendingViewportChecks).toHaveLength(1)
    pendingViewportChecks[0]()
    await settle()
    expect(nav.attributes('scroll-left')).toBe(destination)
    expect(nav.attributes('scroll-with-animation')).toBe('false')
  })

  it.each(['touchstart', 'touchmove', 'wheel', 'mousedown', '新选择', '隐藏', '卸载'])('视口复核已经发出时，%s取消迟到的补正', async (cancel) => {
    const f = mountScrollableTabs()
    await settle()
    await f.api().setActive('H')
    await settle()
    const nav = f.tabs().get('.wd-tabs__scroller')
    navOffset = 42
    pendingViewportChecks = []
    await vi.advanceTimersByTimeAsync(800)
    const reads = pendingViewportChecks.splice(0)
    expect(reads).toHaveLength(1)
    if (['touchstart', 'touchmove', 'wheel', 'mousedown'].includes(cancel)) await nav.trigger(cancel)
    if (cancel === '新选择') await f.api().setActive('J', false, false)
    if (cancel === '隐藏') pageHooks.hide.forEach((hide) => hide())
    if (cancel === '卸载') f.wrapper.unmount()
    for (const read of reads) read()
    await settle()
    expect(nav.attributes('scroll-left')).toBe('150')
    expect(nav.attributes('scroll-with-animation')).toBe('true')
  })

  it('标题徽标支持原地更新、替换与移除，text 指示线只测量标题', async () => {
    const badge = ref<{ value: number; max?: number }>()
    // 仅子项订阅计数。父 Tabs 不接收新的 props、插槽或点击，也要更新标题上的徽标。
    const InboxTab = defineComponent({
      setup: () => () => h(WdTab, { title: '收件箱', badgeProps: badge.value && { ...badge.value } })
    })
    const wrapper = mount(WdTabs, {
      props: { lineTheme: 'text' },
      slots: { default: () => h(InboxTab) },
      attachTo: document.body
    })
    await settle()
    const item = () => wrapper.get('.wd-tabs__nav-item')
    expect(item().text()).toBe('收件箱')
    badge.value = { value: 3, max: 9 }
    await settle()
    expect(item().get('.wd-badge__text').text()).toBe('3')
    badge.value.value = 4
    await settle()
    expect(item().get('.wd-badge__text').text()).toBe('4')
    badge.value.value = 12
    await settle()
    expect(item().get('.wd-badge__text').text()).toBe('9+')
    expect(wrapper.get<HTMLElement>('.wd-tabs__line').element.style.width).toBe('24px')
    badge.value = { value: 23 }
    await settle()
    expect(item().get('.wd-badge__text').text()).toBe('23')
    badge.value = undefined
    await settle()
    expect(item().find('.wd-badge').exists()).toBe(false)
    expect(item().get('.wd-tabs__title').text()).toBe('收件箱')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('六项等分，第七项启用滚动，移除后恢复；支持自定义阈值、强制布局和滚动条', async () => {
    const items = ref(['A', 'B', 'C', 'D', 'E', 'F'])
    const wrapper = mount(WdTabs, { slots: { default: () => items.value.map((title) => h(WdTab, { key: title, title })) } })
    const viewport = () => wrapper.get('.wd-tabs__scroller')
    await settle()
    expect(viewport().attributes('direction')).toBe('none')
    const fixedViewport = viewport().element
    items.value.push('G')
    await settle()
    expect(viewport().attributes('direction')).toBe('horizontal')
    expect(viewport().attributes('show-scrollbar')).toBe('false')
    if (process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android') expect(viewport().element).not.toBe(fixedViewport)
    else expect(viewport().element).toBe(fixedViewport)
    expect(wrapper.findAll('.wd-tabs__nav-item--slidable')).toHaveLength(7)
    items.value.pop()
    await settle()
    expect(viewport().attributes('direction')).toBe('none')
    expect(wrapper.findAll('.wd-tabs__nav-item--slidable')).toHaveLength(0)
    await wrapper.setProps({ slidableNum: 5 })
    await settle()
    expect(viewport().attributes('direction')).toBe('horizontal')
    await wrapper.setProps({ slidableNum: 10, slidable: 'always', showScrollbar: true })
    await settle()
    expect(viewport().attributes('direction')).toBe('horizontal')
    expect(viewport().attributes('show-scrollbar')).toBe('true')
    items.value = ['A']
    await wrapper.setProps({ slidable: 'auto', slidableNum: 0 })
    await settle()
    expect(viewport().attributes('direction')).toBe('horizontal')
  })

  it('远端初始项居中，浏览后刷新保持位置，公开方法可再次定位同项', async () => {
    const items = 'ABCDEFGHIJ'.split('').map((name) => ({ key: name, name, disabled: name === 'I' }))
    const f = fixture(items, 'H')
    await settle()
    const scroller = f.tabs().get('.wd-tabs__scroller')
    // H 中心为 300px，视口宽 300px。
    expect(scroller.attributes('scroll-left')).toBe('150')
    navOffset = 25
    const previousOffsets: (string | null)[] = []
    const observer = new MutationObserver((records) => previousOffsets.push(...records.map((record) => record.oldValue)))
    observer.observe(scroller.element, { attributeFilter: ['scroll-left'], attributeOldValue: true })
    try {
      await f.api().refresh()
      await f.tabs().findAll('.wd-tabs__nav-item')[8].trigger('click')
      await settle()
      expect(previousOffsets).toEqual([])
      expect(f.model.value).toBe('H')
      await f.api().scrollIntoView()
      await settle()
      expect(previousOffsets).toEqual(['150', '25'])
      expect(scroller.attributes('scroll-left')).toBe('150')
      expect(f.tabs().emitted('change')).toBeUndefined()
      f.model.value = 'B'
      await settle()
      expect(scroller.attributes('scroll-left')).toBe('0')
    } finally {
      observer.disconnect()
    }
  })
})

describe('Tabs 关系与事件契约（Vue/jsdom，不代表 Vapor）', () => {
  it.runIf(registrationOrder)('微信、支付宝不依赖 VNode，纯重排保留注册顺序，恢复子项追加且按名称选中', async () => {
    const reader = vi.spyOn(vnodeOrder, 'readVNodeOrder').mockReturnValue(null)
    const f = fixture()
    await settle()
    expect(await f.api().refresh()).toMatchObject({ strategy: 'registration', status: 'ready', names: ['A', 'B', 'C'] })
    f.items.value.reverse()
    await settle()
    expect(f.names()).toEqual(['A', 'B', 'C'])
    expect(f.model.value).toBe('B')
    f.showB.value = false
    await settle()
    expect(f.names()).toEqual(['A', 'C'])
    f.showB.value = true
    await settle()
    expect(f.names()).toEqual(['A', 'C', 'B'])
    expect(f.wrapper.get('.content-B').element.parentElement?.style.display).toBe('')
    await f.tabs().findAll('.wd-tabs__nav-item')[1].trigger('click')
    await settle()
    expect(f.model.value).toBe('C')
    expect(f.tabs().emitted('change')?.at(-1)).toEqual([{ index: 1, name: 'C' }])
    expect(f.tabs().emitted('error')).toBeUndefined()
    expect(reader).not.toHaveBeenCalled()
  })
  it('被新查询取消的 refresh 不返回旧快照作为成功结果', async () => {
    const f = fixture()
    await settle()
    const older = f.api().refresh()
    const newer = f.api().refresh()
    expect(await older).toMatchObject({ status: 'pending', names: [] })
    expect(await newer).toMatchObject({ status: 'ready', names: ['A', 'B', 'C'] })
  })
  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('VDOM 子树不可用时阻止旧标题切换，恢复后可重新交互', async () => {
    const f = fixture()
    await settle()
    const reader = vi.spyOn(vnodeOrder, 'readVNodeOrder').mockReturnValue(null)
    await f.tabs().findAll('.wd-tabs__nav-item')[0].trigger('click')
    await settle()
    expect(f.model.value).toBe('B')
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('click')).toBeUndefined()
    expect((await f.api().refresh()).status).toBe('failed')
    reader.mockRestore()
    await f.tabs().findAll('.wd-tabs__nav-item')[0].trigger('click')
    await settle()
    expect(f.model.value).toBe('A')
    expect((await f.api().refresh()).status).toBe('ready')
  })
  it('页面隐藏取消测量，恢复和 resize 重算位置', async () => {
    const f = fixture()
    await settle()
    pageHooks.hide.forEach((fn) => fn())
    await settle()
    expect(f.tabs().get('.wd-tabs__line').attributes('style')).toContain('opacity: 0')
    f.model.value = 'C'
    await settle()
    expect(f.tabs().get('.wd-tabs__line').attributes('style')).toContain('opacity: 0')
    pageHooks.show.forEach((fn) => fn())
    await settle()
    expect(f.tabs().get('.wd-tabs__line').attributes('style')).toContain('left: 100px')
    pageHooks.resize.forEach((fn) => fn())
    await settle()
    expect(f.tabs().get('.wd-tabs__line').attributes('style')).toContain('opacity: 1')
  })
  it.skipIf(process.env.WOT_X_TEST_UTS_PLATFORM !== 'app-android')('Android 终态蓝线偏离时无动画落回标题，已对齐时复用节点', async () => {
    const f = fixture()
    await settle()
    const line = () => f.tabs().get<HTMLElement>('.wd-tabs__line').element
    const original = line()
    await vi.advanceTimersByTimeAsync(400)
    expect(line()).toBe(original)

    await f.tabs().findAll('.wd-tabs__nav-item')[2].trigger('click')
    await settle()
    paintedLineOffset = -10.2857
    await vi.advanceTimersByTimeAsync(250)
    expect(line()).toBe(original)
    await vi.advanceTimersByTimeAsync(150)
    await settle()
    expect(line()).not.toBe(original)
    expect(line().style.left).toBe('100px')
    const restored = line()
    paintedLineOffset = 0
    await vi.advanceTimersByTimeAsync(500)
    expect(line()).toBe(restored)
  })

  it('共享同一个指示线节点，切换、宽度形态和动态重排更新位置', async () => {
    const f = fixture()
    await settle()
    const line = f.tabs().get('.wd-tabs__line')
    const element = line.element
    expect(f.tabs().findAll('.wd-tabs__line')).toHaveLength(1)
    expect(line.attributes('style')).toContain('left: 60px')
    expect((line.element as HTMLElement).style.transform).toBe('translate(-50%,0px)')
    await f.tabs().findAll('.wd-tabs__nav-item')[2].trigger('click')
    await settle()
    expect(f.tabs().get('.wd-tabs__line').element).toBe(element)
    expect(line.attributes('style')).toContain('left: 100px')
    expect(line.attributes('style')).toContain('transition-duration: 300ms')
    // 父受控值变化后，导航位置按当前结构重算。
    f.items.value.reverse()
    await settle()
    expect(line.attributes('style')).toContain(registrationOrder ? 'left: 100px' : 'left: 20px')
  })
  it('支持文字/整项/圆点形态及显式宽高，隐藏失败后重测恢复', async () => {
    const wrapper = mount(WdTabs, {
      props: { modelValue: 'wide', lineTheme: 'text' },
      slots: { default: () => h(WdTab, { name: 'wide', title: '长标题' }) },
      attachTo: document.body
    })
    await settle()
    const line = () => wrapper.get('.wd-tabs__line').attributes('style')
    expect(line()).toContain('width: 24px')
    await wrapper.setProps({ lineTheme: 'underline' })
    await settle()
    expect(line()).toContain('width: 56px')
    expect(line()).toContain('height: 2px')
    await wrapper.setProps({ lineTheme: 'dot' })
    await settle()
    expect(line()).toContain('width: 6px')
    expect(line()).toContain('height: 6px')
    await wrapper.setProps({ lineWidth: '36', lineHeight: 5 })
    await settle()
    expect(line()).toContain('width: 36px')
    expect(line()).toContain('height: 5px')
    expect(line()).toContain('left: 28px')
    expect(line()).toContain('transform: translate(-50%,0px)')
    // 带单位宽度仍由渲染器解析，中心不随宽度单位变化。
    for (const lineWidth of ['40px', '50%']) {
      await wrapper.setProps({ lineWidth })
      await settle()
      expect(line()).toContain('width: ' + lineWidth)
      expect(line()).toContain('left: 28px')
      expect(line()).toContain('transform: translate(-50%,0px)')
    }
    layoutHidden = true
    await (wrapper.vm as unknown as TabsExpose).updateLineStyle(false)
    await settle()
    expect(line()).toContain('opacity: 0')
    layoutHidden = false
    await (wrapper.vm as unknown as TabsExpose).updateLineStyle(false)
    await settle()
    expect(line()).toContain('opacity: 1')
  })
  it('text 形态指示线沿用 tabs-nav-line-height 令牌高度，显式 lineHeight 优先（回归）', async () => {
    const wrapper = mount(WdTabs, {
      props: { modelValue: 'wide', lineTheme: 'text' },
      slots: { default: () => h(WdTab, { name: 'wide', title: '长标题' }) },
      attachTo: document.body
    })
    await settle()
    const line = () => wrapper.get('.wd-tabs__line')
    const theme = resolveTheme()
    // 基线语义：text 与 normal 同用 tabs-nav-line-height；只有 underline 用 n-2、dot 用 n-6。
    expect(theme['tabs-nav-line-height']).not.toBe(theme['n-2'])
    expect(line().attributes('style')).toContain('height: ' + theme['tabs-nav-line-height'])
    expect(line().attributes('style')).toContain('bottom: ' + theme['tabs-nav-line-bottom'])
    expect(line().classes()).toContain('wd-tabs__line--nav-line-height')
    // 显式 lineHeight 仍然优先，并让出令牌 modifier。
    await wrapper.setProps({ lineHeight: 7 })
    await settle()
    expect(line().attributes('style')).toContain('height: 7px')
    expect(line().classes()).not.toContain('wd-tabs__line--nav-line-height')
    await wrapper.setProps({ lineTheme: 'underline', lineHeight: undefined })
    await settle()
    expect(line().attributes('style')).toContain('height: ' + theme['n-2'])
    await wrapper.setProps({ lineTheme: 'dot', lineHeight: undefined })
    await settle()
    expect(line().attributes('style')).toContain('height: ' + theme['n-6'])
  })
  it('快速切换的过期测量和卸载后的回调不会覆盖新位置', async () => {
    const f = fixture()
    await settle()
    delayMeasurement = true
    f.model.value = 'A'
    await settle()
    const stale = pendingMeasurements.splice(0)
    f.model.value = 'C'
    await settle()
    delayMeasurement = false
    pendingMeasurements.splice(0).forEach((done) => done())
    await settle()
    stale.forEach((done) => done())
    await settle()
    expect(f.tabs().get('.wd-tabs__line').attributes('style')).toContain('left: 100px')
    delayMeasurement = true
    const pending = f.api().updateLineStyle()
    await settle()
    f.wrapper.unmount()
    pendingMeasurements.splice(0).forEach((done) => done())
    await pending
    expect(vi.getTimerCount()).toBe(0)
  })
  it('注册跨包装子项，带 key 插入和重排保持显式 B 身份，并使用新索引派发事件', async () => {
    const f = fixture()
    await settle()
    expect(f.names()).toEqual(['A', 'B', 'C'])
    expect((await f.api().refresh()).names).toEqual(['A', 'B', 'C'])
    f.items.value = ['C', 'B', 'D', 'A'].map((name) => ({ key: name, name }))
    await settle()
    expect(f.names()).toEqual(registrationOrder ? ['A', 'B', 'C', 'D'] : ['C', 'B', 'D', 'A'])
    expect(f.model.value).toBe('B')
    expect(f.tabs().emitted('change')).toBeUndefined()
    const dIndex = registrationOrder ? 3 : 2
    await f.tabs().findAll('.wd-tabs__nav-item')[dIndex].trigger('click')
    await settle()
    expect(f.model.value).toBe('D')
    expect(f.tabs().emitted('click')?.at(-1)).toEqual([{ index: dIndex, name: 'D' }])
    expect(f.tabs().emitted('change')?.at(-1)).toEqual([{ index: dIndex, name: 'D' }])
    f.items.value.reverse()
    await settle()
    expect(f.names()).toEqual(registrationOrder ? ['A', 'B', 'C', 'D'] : ['A', 'D', 'B', 'C'])
    expect(f.model.value).toBe('D')
    expect(f.tabs().emitted('change')).toHaveLength(1)
  })
  it('条件删除和恢复不重复注册；删除活动项重新解析绑定值，不引用已卸载项', async () => {
    const f = fixture()
    await settle()
    f.showB.value = false
    await settle()
    expect(f.names()).toEqual(['A', 'C'])
    expect(f.wrapper.find('.content-B').exists()).toBe(false)
    expect(f.wrapper.find('.content-A').exists()).toBe(true)
    expect(f.model.value).toBe('B')
    expect(f.tabs().emitted('change')).toBeUndefined()
    f.showB.value = true
    await settle()
    expect((await f.api().refresh()).names).toEqual(registrationOrder ? ['A', 'C', 'B'] : ['A', 'B', 'C'])
    expect(f.model.value).toBe('B')
    f.items.value = []
    await settle()
    expect(f.names()).toEqual([])
  })
  it('未命名项使用平台策略的当前索引，显式数字名称优先', async () => {
    const f = fixture([{ key: 'A' }, { key: 'B' }, { key: 'C', name: 0 }], 0)
    await settle()
    // 显式名称与默认索引冲突时诊断，原型不猜测重复绑定身份。
    expect(f.tabs().emitted('error')?.at(-1)).toEqual([expect.objectContaining({ code: 'duplicate-name' })])
    f.items.value = [{ key: 'A' }, { key: 'B' }]
    f.model.value = 1
    await settle()
    expect((await f.api().refresh()).names).toEqual([0, 1])
    f.items.value.reverse()
    await settle()
    expect(f.names()).toEqual(registrationOrder ? ['A', 'B'] : ['B', 'A'])
    expect(f.wrapper.get(registrationOrder ? '.content-B' : '.content-A').element.parentElement?.style.display).toBe('')
    f.items.value = [
      { key: 'A', name: 10 },
      { key: 'B', name: 0 }
    ]
    f.model.value = 0
    await settle()
    expect(f.wrapper.get('.content-B').element.parentElement?.style.display).toBe('')
  })
  it('禁用项仅发 disabled；选中项点击不重复 change；外部值可切换', async () => {
    const f = fixture([
      { key: 'A', name: 'A', disabled: true },
      { key: 'B', name: 'B' }
    ])
    await settle()
    await f.tabs().findAll('.wd-tabs__nav-item')[0].trigger('click')
    await settle()
    expect(f.tabs().emitted('disabled')).toEqual([[{ index: 0, name: 'A' }]])
    expect(f.tabs().emitted('click')).toBeUndefined()
    await f.tabs().findAll('.wd-tabs__nav-item')[1].trigger('click')
    await settle()
    expect(f.tabs().emitted('change')).toBeUndefined()
    f.items.value[0].disabled = false
    f.model.value = 'A'
    await settle()
    expect(f.wrapper.get('.content-A').element.parentElement?.style.display).toBe('')
  })
  it('动态禁用活动项保留面板，恢复后仍可切换', async () => {
    const f = fixture([
      { key: 'A', name: 'A' },
      { key: 'B', name: 'B' }
    ])
    f.model.value = 'B'
    await settle()
    f.items.value[1].disabled = true
    await settle()
    expect(f.wrapper.get('.content-B').element.parentElement?.style.display).toBe('')
    expect(f.tabs().emitted('change')).toBeUndefined()
    f.items.value[1].disabled = false
    f.model.value = 'A'
    await settle()
    expect(f.wrapper.get('.content-A').element.parentElement?.style.display).toBe('')
  })
  it('嵌套 Tabs 只处理自己的子项，lazy=false 预创建内容且隐藏时仍可确认结构顺序', async () => {
    const wrapper = mount(WdTabs, {
      props: { modelValue: 'outer' },
      slots: {
        default: () =>
          h(
            WdTab,
            { name: 'outer', title: '外层' },
            {
              default: () =>
                h(
                  WdTabs,
                  { modelValue: 'inner' },
                  {
                    default: () => [
                      h(WdTab, { name: 'inner', title: '内层' }, { default: () => h('text', {}, '内层内容') }),
                      h(WdTab, { name: 'other', title: '其他', lazy: false }, { default: () => h('text', { class: 'preload' }, '预创建') })
                    ]
                  }
                )
            }
          )
      },
      attachTo: document.body
    })
    await settle()
    expect((await (wrapper.vm as unknown as TabsExpose).refresh()).names).toEqual(['outer'])
    expect(wrapper.find('.preload').exists()).toBe(true)
    const f = fixture()
    await settle()
    f.hidden.value = true
    f.items.value.reverse()
    await settle()
    expect((await f.api().refresh()).names).toEqual(registrationOrder ? ['A', 'B', 'C'] : ['C', 'B', 'A'])
    f.hidden.value = false
    await settle()
    expect(f.names()).toEqual(registrationOrder ? ['A', 'B', 'C'] : ['C', 'B', 'A'])
  })
  it('卸载后重新挂载不残留注册项或计时器', async () => {
    const f = fixture()
    await settle()
    f.attached.value = false
    await settle()
    f.items.value = [{ key: 'D', name: 'D' }]
    f.attached.value = true
    await settle()
    expect((await f.api().refresh()).names).toEqual(['D'])
    f.wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Tabs 初始化/外部值规范化与颜色语义', () => {
  const five = () => ['A', 'B', 'C', 'D', 'E'].map((name) => ({ key: name, name }))
  it('初始化合法索引且目标有显式 name 时按 change、update:modelValue 各回写一次', async () => {
    const f = fixture(five(), 3)
    await settle()
    expect(f.model.value).toBe('D')
    expect(f.tabs().emitted('change')).toEqual([[{ index: 3, name: 'D' }]])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['D']])
    expect(f.wrapper.get('.content-D').element.parentElement?.style.display).toBe('')
    // 父级回显、结构刷新和布局更新不是新的外部赋值，不能重复通知。
    f.items.value = f.items.value.map((item) => ({ ...item }))
    await settle()
    await f.api().updateLineStyle(false)
    await settle()
    expect(f.tabs().emitted('change')).toHaveLength(1)
    expect(f.tabs().emitted('update:modelValue')).toHaveLength(1)
  })
  it('显式数字 name 优先于同值索引，解析值相同时不发修正事件', async () => {
    const f = fixture(
      [
        { key: 'A', name: 10 },
        { key: 'B', name: 2 },
        { key: 'C', name: 0 }
      ],
      2
    )
    await settle()
    // 值 2 先匹配显式 name=2 的 B，而不是数字索引 2 的 C。
    expect(f.wrapper.get('.content-B').element.parentElement?.style.display).toBe('')
    expect(f.tabs().emitted('change')).toBeUndefined()
    f.model.value = 0
    await settle()
    expect(f.wrapper.get('.content-C').element.parentElement?.style.display).toBe('')
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('update:modelValue')).toBeUndefined()
  })
  it('外部数字索引规范化按平台当前顺序派发 index', async () => {
    const f = fixture(five(), 'A')
    await settle()
    f.items.value = f.items.value.slice().reverse()
    await settle()
    f.model.value = 1
    await settle()
    const name = registrationOrder ? 'B' : 'D'
    expect(f.model.value).toBe(name)
    expect(f.tabs().emitted('change')?.at(-1)).toEqual([{ index: 1, name }])
    expect(f.tabs().emitted('update:modelValue')?.at(-1)).toEqual([name])
  })
  it('未命名项把有效数字解释为当前索引，解析值相同不回写', async () => {
    const f = fixture([{ key: 'A' }, { key: 'B' }, { key: 'C' }], 1)
    await settle()
    expect(f.wrapper.get('.content-B').element.parentElement?.style.display).toBe('')
    expect(f.model.value).toBe(1)
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('update:modelValue')).toBeUndefined()
  })
  it('不存在的名称回退首项并回写首项标识', async () => {
    const f = fixture(
      [
        { key: 'A', name: 'A' },
        { key: 'B', name: 'B' }
      ],
      'missing'
    )
    await settle()
    expect(f.model.value).toBe('A')
    expect(f.tabs().emitted('change')).toEqual([[{ index: 0, name: 'A' }]])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['A']])
    expect(f.wrapper.get('.content-A').element.parentElement?.style.display).toBe('')
  })
  it('目标禁用时不发成功规范化事件；已有活动项被外部请求命中禁用项时保持面板', async () => {
    const initial = fixture(
      [
        { key: 'A', name: 'A', disabled: true },
        { key: 'B', name: 'B' }
      ],
      'A'
    )
    await settle()
    expect(initial.tabs().emitted('change')).toBeUndefined()
    expect(initial.tabs().emitted('update:modelValue')).toBeUndefined()
    expect(initial.model.value).toBe('A')

    const f = fixture(
      [
        { key: 'A', name: 'A' },
        { key: 'B', name: 'B' }
      ],
      'A'
    )
    await settle()
    f.items.value[1].disabled = true
    f.model.value = 'B'
    await settle()
    expect(f.wrapper.get('.content-A').element.parentElement?.style.display).toBe('')
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('update:modelValue')).toBeUndefined()
  })
  it('空集合挂载时不规范化到临时首项，子项就绪后只回写最终目标', async () => {
    const f = fixture([], 3)
    await settle()
    expect(f.names()).toEqual([])
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('update:modelValue')).toBeUndefined()
    f.items.value = five()
    await settle()
    expect(f.names()).toEqual(['A', 'B', 'C', 'D', 'E'])
    expect(f.model.value).toBe('D')
    expect(f.tabs().emitted('change')).toEqual([[{ index: 3, name: 'D' }]])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['D']])
  })
  it('子项分批挂载时等待注册稳定，不把临时首项回写给绑定值', async () => {
    const items = ref([
      { key: 'A', name: 'A' },
      { key: 'B', name: 'B' }
    ])
    const model = ref<string | number>(3)
    const wrapper = mount(
      defineComponent({
        setup() {
          onMounted(() => {
            void nextTick(() => {
              items.value = five()
            })
          })
          return () =>
            h(
              WdTabs,
              {
                modelValue: model.value,
                'onUpdate:modelValue': (value: string | number) => {
                  model.value = value
                }
              },
              {
                default: () => items.value.map((item) => h(WdTab, { key: item.key, name: item.name, title: item.key }))
              }
            )
        }
      }),
      { attachTo: document.body }
    )
    await settle()
    expect(wrapper.getComponent(WdTabs).emitted('change')).toEqual([[{ index: 3, name: 'D' }]])
    expect(wrapper.getComponent(WdTabs).emitted('update:modelValue')).toEqual([['D']])
    expect(model.value).toBe('D')
  })
  it('父级同帧快速改值只让最后有效值回写一次', async () => {
    const f = fixture(five(), 'A')
    await settle()
    f.model.value = 1
    f.model.value = 3
    await settle()
    expect(f.model.value).toBe('D')
    expect(f.tabs().emitted('change')).toEqual([[{ index: 3, name: 'D' }]])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['D']])
  })
  it('外部值与点击竞争时最后操作生效，被替代的请求不发修正事件', async () => {
    const f = fixture(five(), 'A')
    await settle()
    f.model.value = 3
    await nextTick()
    await f.tabs().findAll('.wd-tabs__nav-item')[1].trigger('click')
    await settle()
    expect(f.model.value).toBe('B')
    const changes = f.tabs().emitted<[TabsChange]>('change') || []
    expect(changes.at(-1)).toEqual([{ index: 1, name: 'B' }])
    expect(changes.some((entry) => entry[0].name === 'D')).toBe(false)
  })
  it('重复有效标识失败时不发规范化事件，修复后解析值相同仍不补发', async () => {
    const f = fixture([{ key: 'A' }, { key: 'B', name: 0 }], 0)
    await settle()
    expect(f.tabs().emitted('error')?.at(-1)).toEqual([expect.objectContaining({ code: 'duplicate-name' })])
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('update:modelValue')).toBeUndefined()
    f.items.value = [{ key: 'A' }]
    await settle()
    expect(f.model.value).toBe(0)
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('update:modelValue')).toBeUndefined()
  })
  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('顺序查询失败当次不回写，恢复后的有效快照只回写一次', async () => {
    const reader = vi.spyOn(vnodeOrder, 'readVNodeOrder').mockReturnValue(null)
    const f = fixture(five(), 3)
    await settle()
    expect(f.tabs().emitted('error')?.at(-1)).toEqual([expect.objectContaining({ code: 'order-unavailable' })])
    expect(f.model.value).toBe(3)
    expect(f.tabs().emitted('change')).toBeUndefined()
    expect(f.tabs().emitted('update:modelValue')).toBeUndefined()
    reader.mockRestore()
    expect(await f.api().refresh()).toMatchObject({ status: 'ready', names: ['A', 'B', 'C', 'D', 'E'] })
    await settle()
    expect(f.model.value).toBe('D')
    expect(f.tabs().emitted('change')).toEqual([[{ index: 3, name: 'D' }]])
    expect(f.tabs().emitted('update:modelValue')).toEqual([['D']])
  })
  it('只读绑定不接收回写时只通知一次，不因布局更新循环', async () => {
    const order: string[] = []
    const change = vi.fn(() => order.push('change'))
    const update = vi.fn(() => order.push('update'))
    const wrapper = mount(WdTabs, {
      props: { modelValue: 3, 'onUpdate:modelValue': update, onChange: change },
      slots: {
        default: () => ['A', 'B', 'C', 'D', 'E'].map((name) => h(WdTab, { key: name, name, title: name }, { default: () => h('text', {}, name) }))
      },
      attachTo: document.body
    })
    await settle()
    expect(change).toHaveBeenCalledTimes(1)
    expect(change).toHaveBeenLastCalledWith({ index: 3, name: 'D' })
    expect(update).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenLastCalledWith('D')
    expect(order).toEqual(['change', 'update'])
    await (wrapper.vm as unknown as TabsExpose).updateLineStyle(false)
    await wrapper.setProps({ modelValue: 3 })
    await settle()
    expect(change).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledTimes(1)
  })
  it('挂载后立即卸载，取消初始化查询且不发事件', async () => {
    const change = vi.fn()
    const update = vi.fn()
    const wrapper = mount(WdTabs, {
      props: { modelValue: 3, 'onUpdate:modelValue': update, onChange: change },
      slots: {
        default: () => ['A', 'B', 'C', 'D', 'E'].map((name) => h(WdTab, { key: name, name, title: name }))
      },
      attachTo: document.body
    })
    wrapper.unmount()
    await settle()
    expect(change).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('line-color 只覆盖当前指示线，切换和清空保留位置、动画及标题颜色', async () => {
    const options = reactive({ lineColor: '#9333ea', color: '#ff0000', inactiveColor: '#666666', lineWidth: 32, lineHeight: 5 })
    const f = fixture([{ key: 'A' }, { key: 'B', disabled: true }, { key: 'C' }], 0, options)
    await settle()
    const tabs = f.tabs()
    const line = tabs.get<HTMLElement>('.wd-tabs__line').element
    const titles = tabs.findAll<HTMLElement>('.wd-tabs__title')
    expect(line.style.backgroundColor).toBe(cssRgb('#9333ea'))
    expect(titles[0].element.style.color).toBe(cssRgb('#ff0000'))
    expect(titles[2].element.style.color).toBe(cssRgb('#666666'))
    const items = tabs.findAll('.wd-tabs__nav-item')
    await items[1].trigger('click')
    await settle()
    expect(tabs.emitted('disabled')).toEqual([[{ index: 1, name: 1 }]])
    expect(tabs.emitted('change')).toBeUndefined()
    options.lineColor = '#112233'
    await settle()
    expect(line.style.backgroundColor).toBe(cssRgb('#112233'))
    await items[2].trigger('click')
    await settle()
    expect(tabs.emitted('click')).toEqual([[{ index: 2, name: 2 }]])
    expect(tabs.emitted('change')).toEqual([[{ index: 2, name: 2 }]])
    expect(tabs.emitted('update:modelValue')).toEqual([[2]])
    expect(tabs.findAll('.wd-tabs__line')).toHaveLength(1)
    expect(tabs.get('.wd-tabs__line').element).toBe(line)
    expect(line.style.left).toBe('100px')
    expect(line.style.backgroundColor).toBe(cssRgb('#112233'))
    expect(line.style.transitionDuration).toBe('300ms')
    options.lineColor = ''
    await settle()
    expect(line.style.backgroundColor).toBe(cssRgb(resolveTheme('light')['tabs-nav-line-bg']))
    expect(line.style.width).toBe('32px')
    expect(line.style.height).toBe('5px')
    expect(line.style.left).toBe('100px')
    expect(line.style.transitionDuration).toBe('300ms')
    expect(tabs.emitted('change')).toHaveLength(1)
  })
  it('line-color 清空后把已由 SCSS 接管的颜色交回样式表', async () => {
    const has = themeStyleEnabled.has.bind(themeStyleEnabled)
    vi.spyOn(themeStyleEnabled, 'has').mockImplementation((key) => key === 'tabs.line|tabs-nav-line-bg|background-color|.wd-tabs__line' || has(key))
    const wrapper = mount(WdTabs, { slots: { default: () => h(WdTab, { title: 'A' }) }, attachTo: document.body })
    await settle()
    const line = wrapper.get<HTMLElement>('.wd-tabs__line').element
    expect(line.style.backgroundColor).toBe('')
    await wrapper.setProps({ lineColor: '#9333ea' })
    expect(line.style.backgroundColor).toBe(cssRgb('#9333ea'))
    await wrapper.setProps({ lineColor: '' })
    expect(line.style.backgroundColor).toBe('')
  })
  it('color 只改变激活文字，line-color 优先于 Provider，清空后恢复当前主题', async () => {
    const defaultLine = resolveTheme('light')['tabs-nav-line-bg']
    const activeColor = resolveTheme('light')['tabs-nav-color-active']
    const wrapper = mount(WdTabs, {
      props: { modelValue: 'A', color: '#ff0000' },
      slots: {
        default: () => [h(WdTab, { name: 'A', title: 'A' }), h(WdTab, { name: 'B', title: 'B' })]
      },
      attachTo: document.body
    })
    await settle()
    const title = wrapper.get('.wd-tabs__title').element as HTMLElement
    expect(title.style.color).toBe(cssRgb('#ff0000'))
    const line = wrapper.get('.wd-tabs__line').element as HTMLElement
    expect(line.style.backgroundColor).toBe(cssRgb(defaultLine))
    expect(line.style.backgroundColor).not.toBe(cssRgb('#ff0000'))

    const lineColor = ref('')
    const themed = mount(WdConfigProvider, {
      props: { themeVars: { tabsNavLineBg: '#00a870' } },
      slots: { default: () => h(WdTabs, { lineColor: lineColor.value }, () => h(WdTab, { title: 'A' })) },
      attachTo: document.body
    })
    await settle()
    const themedLine = themed.get<HTMLElement>('.wd-tabs__line').element
    expect(themedLine.style.backgroundColor).toBe(cssRgb('#00a870'))
    lineColor.value = '#9333ea'
    await settle()
    expect(themedLine.style.backgroundColor).toBe(cssRgb('#9333ea'))
    expect(themed.get<HTMLElement>('.wd-tabs__title').element.style.color).toBe(cssRgb(activeColor))
    expect(line.style.backgroundColor).toBe(cssRgb(defaultLine))
    await themed.setProps({ theme: 'dark', themeVars: { tabsNavLineBg: '#112233' } })
    expect(themedLine.style.backgroundColor).toBe(cssRgb('#9333ea'))
    lineColor.value = ''
    await settle()
    expect(themedLine.style.backgroundColor).toBe(cssRgb('#112233'))
    await themed.setProps({ themeVars: {} })
    expect(themedLine.style.backgroundColor).toBe(cssRgb(resolveTheme('dark')['tabs-nav-line-bg']))
  })
})

describe('Tabs 排序失败与异步失效', () => {
  function create() {
    const callbacks: ((ids: string[] | null) => void)[] = [],
      errors: TabsOrderError[] = []
    const registry = createTabRegistry(
      (done) => callbacks.push(done),
      (error) => errors.push(error)
    )
    const removeA = registry.register({ id: 'A', read: () => ({ name: 'A', title: 'A', disabled: false }) })
    registry.register({ id: 'B', read: () => ({ name: 'B', title: 'B', disabled: false }) })
    return { registry, callbacks, errors, removeA }
  }
  it('节点树 DFS 包括隐藏子项，按当前子树位置排序而非几何坐标', () => {
    const a = { id: 'A', children: [] },
      b = { id: 'B', children: [] }
    const root = { id: '', children: [{ id: 'wrap', children: [b] }, a] }
    expect(readElementOrder(root)).toEqual(['wrap', 'B', 'A'])
    root.children.reverse()
    expect(readElementOrder(root)).toEqual(['A', 'wrap', 'B'])
    expect(readElementOrder(null)).toBeNull()
  })
  it('过期查询不能覆盖新顺序；新快照排除嵌套的非所属节点', async () => {
    const f = create()
    const old = f.registry.refresh()
    const latest = f.registry.refresh()
    f.callbacks[1](['B', 'nested', 'A'])
    expect((await latest)?.map((item) => item.id)).toEqual(['B', 'A'])
    f.callbacks[0](['A', 'B'])
    expect(await old).toBeNull()
    expect(f.errors).toEqual([])
    f.registry.dispose()
  })
  it.each([null, [], ['A'], ['A', 'A']])('缺失或重复快照 %j 必须失败，不使用挂载顺序', async (ids) => {
    const f = create()
    const result = f.registry.refresh()
    f.callbacks[0](ids)
    expect(await result).toBeNull()
    expect(f.errors[0].code).toBe('order-unavailable')
    f.registry.dispose()
  })
  it('超时诊断；注销或卸载使晚到结果失效，清理所有计时', async () => {
    const f = create()
    const timed = f.registry.refresh()
    await vi.advanceTimersByTimeAsync(500)
    expect(await timed).toBeNull()
    expect(f.errors).toHaveLength(1)
    const removed = f.registry.refresh()
    f.removeA()
    f.callbacks[1](['A', 'B'])
    expect(await removed).toBeNull()
    const disposed = f.registry.refresh()
    f.registry.dispose()
    f.callbacks[2](['B'])
    expect(await disposed).toBeNull()
    expect(f.errors).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('同 id 重复注册报错，旧注销不会删除重新创建的新项', async () => {
    const f = create()
    expect(() => f.registry.register({ id: 'A', read: () => ({ title: '', disabled: false }) })).toThrow('重复注册')
    f.removeA()
    f.registry.register({ id: 'A', read: () => ({ name: 'new-A', title: '', disabled: false }) })
    f.removeA()
    const result = f.registry.refresh()
    f.callbacks[0](['A', 'B'])
    expect((await result)?.[0].value).toBe('new-A')
    f.registry.dispose()
  })
  it('缺失 VDOM 子树不能作为空列表或注册顺序返回', () => {
    expect(vnodeOrder.readVNodeOrder(null)).toBeNull()
    expect(vnodeOrder.readVNodeOrder({ subTree: null } as unknown as Parameters<typeof vnodeOrder.readVNodeOrder>[0])).toBeNull()
  })
})

it('App 元素仅通过公开 getAttribute 返回 id 时仍可读取结构顺序', () => {
  expect(
    readElementOrder({
      children: [
        { getAttribute: (key) => (key === 'id' ? 'B' : null), children: [] },
        { id: 'A', getAttribute: () => null, children: [] }
      ]
    })
  ).toEqual(['B', 'A'])
})

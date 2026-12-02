import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WdTab from '../uni_modules/wot-ui-x/components/wd-tab/wd-tab.vue'
import WdTabs from '../uni_modules/wot-ui-x/components/wd-tabs/wd-tabs.vue'
import type { TabName, TabsProps } from '../uni_modules/wot-ui-x/components/wd-tabs/types'

vi.mock('@dcloudio/uni-app', () => ({ onShow: vi.fn(), onHide: vi.fn(), onResize: vi.fn() }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

type Item = { name: TabName; title: string; disabled?: boolean; lazy?: boolean; customStyle?: string }
async function settle() {
  for (let tick = 0; tick < 30; tick++) await nextTick()
}

function mountTabs(initial: Item[], options: Partial<TabsProps> = {}) {
  const items = ref(initial.map((item) => ({ ...item })))
  const props = ref(options)
  const model = ref(initial[0].name)
  const host = mount(
    defineComponent({
      setup: () => () =>
        h(
          WdTabs,
          {
            ...props.value,
            modelValue: model.value,
            'onUpdate:modelValue': (value: TabName) => {
              model.value = value
            }
          },
          () => items.value.map((item) => h(WdTab, { ...item, key: item.name }, () => h('input', { 'aria-label': item.title })))
        )
    }),
    {
      attachTo: document.body,
      global: { stubs: { 'scroll-view': { template: '<div><slot /></div>' } } }
    }
  )
  return { tabs: host.getComponent(WdTabs), items, props, model }
}

/** 从实际触点派发可冒泡的事件，保留标题栏或面板的触摸路径。 */
async function swipe(field: Element, dx: number, dy = 0) {
  const start = { clientX: 100, clientY: 100 }
  const end = { clientX: start.clientX + dx, clientY: start.clientY + dy }
  for (const type of ['touchstart', 'touchmove', 'touchend']) {
    const point = type === 'touchstart' ? start : end
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.assign(event, { touches: type === 'touchend' ? [] : [point], changedTouches: [point] })
    field.dispatchEvent(event)
  }
  await settle()
}

const first = { name: 'first', title: '第一项' }
const second = { name: 0, title: '第二项' }
const third = { name: 'last', title: '第三项' }

describe('Tabs 经典版导航地图', () => {
  it('默认十项无入口、第十一项显示，支持非零自定义阈值；零始终关闭地图', async () => {
    const list = Array.from({ length: 10 }, (_, i) => ({ name: i, title: '标题' + i }))
    const { tabs, items, props } = mountTabs(list)
    const button = () => tabs.find('.wd-tabs__map-btn')
    await settle()
    expect(button().exists()).toBe(false)
    items.value.push({ name: 10, title: '标题10' })
    await settle()
    expect(button().isVisible()).toBe(true)
    await button().trigger('click')
    await settle()
    expect(tabs.get('.wd-tabs__map-header').text()).toBe('全部')

    props.value.mapNum = 0
    await settle()
    expect(button().exists()).toBe(false)
    expect(tabs.find('.wd-tabs__mask').exists()).toBe(false)
    items.value = items.value.slice(0, 2)
    props.value.mapNum = 2
    await settle()
    expect(button().exists()).toBe(false)
    props.value.mapNum = 1
    await settle()
    expect(button().isVisible()).toBe(true)
  })

  it('自定义地图标题；禁用项只通知 disabled，选中数字名称后关闭，遮罩关闭不重复派发', async () => {
    const { tabs, model } = mountTabs([first, { ...third, disabled: true }, second], { mapNum: 2, mapTitle: '切换频道' })
    const header = () => tabs.find('.wd-tabs__map-header')
    const isOpen = () => header().exists() && header().isVisible()
    await settle()
    await tabs.get('.wd-tabs__map-btn').trigger('click')
    await settle()
    expect(isOpen()).toBe(true)
    expect(header().text()).toBe('切换频道')
    const choices = tabs.findAll('.wd-tabs__map-nav-item')
    expect(choices.map((choice) => choice.text())).toEqual(['第一项', '第三项', '第二项'])
    await choices[1].trigger('click')
    await settle()
    expect(isOpen()).toBe(true)
    expect(model.value).toBe('first')
    expect(tabs.emitted('disabled')).toEqual([[{ index: 1, name: 'last' }]])
    expect(tabs.emitted('click')).toBeUndefined()
    expect(tabs.emitted('change')).toBeUndefined()
    expect(tabs.emitted('update:modelValue')).toBeUndefined()

    await choices[2].trigger('click')
    await settle()
    expect(isOpen()).toBe(false)
    expect(model.value).toBe(0)
    expect(tabs.get('input[aria-label="第二项"]').isVisible()).toBe(true)
    await tabs.get('.wd-tabs__map-btn').trigger('click')
    await settle()
    expect(isOpen()).toBe(true)
    await tabs.get('.wd-tabs__mask').trigger('click')
    await settle()
    expect(isOpen()).toBe(false)
    expect(tabs.emitted('click')).toEqual([[{ index: 2, name: 0 }]])
    expect(tabs.emitted('change')).toEqual([[{ index: 2, name: 0 }]])
    expect(tabs.emitted('update:modelValue')).toEqual([[0]])
  })

  it('靠近吸顶容器底部展开地图时，导航位置仍以标题栏高度计算', async () => {
    vi.useFakeTimers()
    let boxHeight = 680
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: 390, windowHeight: 720, windowTop: 0 }),
      createSelectorQuery() {
        let rect: ((value: unknown) => void) | undefined
        let selector = ''
        const query = {
          in: () => query,
          select(value: string) {
            selector = value
            return query
          },
          boundingClientRect(callback: (value: unknown) => void) {
            rect = callback
            return query
          },
          exec() {
            const boundsByNode = {
              '#tabs-box': { top: -500, height: boxHeight },
              '#tabs-map': { top: 60, height: 220 },
              '#tabs-header': { top: 16, height: 264 },
              '#tabs-sticky-target': { top: 16, height: 1 }
            }
            const bounds = Object.entries(boundsByNode).find(([node]) => selector.startsWith(node))?.[1] ?? { top: 16, height: 44 }
            rect?.({ ...bounds, bottom: bounds.top + bounds.height, width: 390, left: 0, right: 390 })
          }
        }
        return query
      }
    })
    const { tabs } = mountTabs([first, second, third], { sticky: true, offsetTop: 16, mapNum: 2 })
    await settle()
    const header = tabs.get<HTMLElement>('.wd-tabs__header').element
    expect(header.style.position).toBe('fixed')
    expect(header.style.top).toBe('16px')
    await tabs.get('.wd-tabs__map-btn').trigger('click')
    await settle()
    expect(tabs.get('.wd-tabs__map-title').text()).toBe('全部')
    expect(header.style.position).toBe('fixed')
    expect(header.style.top).toBe('16px')
    expect((tabs.element as HTMLElement).style.minHeight).toBe('264px')

    boxHeight = 550
    await vi.advanceTimersByTimeAsync(50)
    expect(header.style.position).toBe('fixed')
    expect(header.style.top).toBe('6px')
    await tabs.get('.wd-tabs__map-btn').trigger('click')
    await settle()
    expect(header.style.position).toBe('fixed')
    expect(header.style.top).toBe('6px')
    expect((tabs.element as HTMLElement).style.minHeight).toBe('')

    boxHeight = 500
    await vi.advanceTimersByTimeAsync(50)
    expect(header.style.position).toBe('absolute')
    expect(header.style.top).toBe('456px')
  })
})

describe('Tabs 内容区手势与面板复用', () => {
  it.each([false, true])('内层标题栏拖动保留原生滚动，不触发祖先切页（内层 swipeable=%s）', async (swipeable) => {
    const outer = mount(WdTabs, {
      props: { swipeable: true },
      global: { stubs: { 'scroll-view': { template: '<div><slot /></div>' } } },
      slots: {
        default: () => [
          h(WdTab, { title: '外一' }, () => [
            h('text', { class: 'outer-content' }, '外层内容'),
            h(WdTabs, { swipeable }, () => [h(WdTab, { title: '内一' }), h(WdTab, { title: '内二' })])
          ]),
          h(WdTab, { title: '外二' })
        ]
      }
    })
    await settle()
    const inner = outer.getComponent(WdTab).getComponent(WdTabs)
    const title = inner.get('.wd-tabs__nav-item').element
    expect(title.textContent).toBe('内一')
    const moves: boolean[] = []
    outer.element.addEventListener('touchmove', (event: Event) => moves.push(event.defaultPrevented))
    await swipe(title, -80)
    await swipe(title, 0, -80)
    expect(moves).toEqual([false, false])
    for (const tabs of [outer, inner]) {
      expect(tabs.emitted('change')).toBeUndefined()
      expect(tabs.emitted('update:modelValue')).toBeUndefined()
      expect(tabs.emitted('click')).toBeUndefined()
    }
    await swipe(outer.get('.outer-content').element, -80)
    expect(outer.emitted('change')).toEqual([[{ index: 1, name: 1 }]])
  })

  it('默认不响应手势；横移 49px 不切，50px 双向可切，到达首尾不越界', async () => {
    const { tabs, model, props } = mountTabs([first, second])
    await settle()
    const firstField = tabs.get('input[aria-label="第一项"]').element
    await swipe(firstField, -80)
    expect(model.value).toBe('first')
    props.value.swipeable = true
    await settle()
    await swipe(firstField, 60)
    await swipe(firstField, -49)
    expect(model.value).toBe('first')
    expect(tabs.emitted('change')).toBeUndefined()
    await swipe(firstField, -50)
    expect(model.value).toBe(0)
    const secondField = tabs.get('input[aria-label="第二项"]').element
    await swipe(secondField, -60)
    expect(model.value).toBe(0)
    await swipe(secondField, 50)
    expect(model.value).toBe('first')
    expect(tabs.emitted('change')).toEqual([[{ index: 1, name: 0 }], [{ index: 0, name: 'first' }]])
    expect(tabs.emitted('update:modelValue')).toEqual([[0], ['first']])
    expect(tabs.emitted('click')).toBeUndefined()
    expect(tabs.emitted('disabled')).toBeUndefined()
  })

  it('纵向主导及对角等距不切页，横滑遇到禁用相邻项不跳过也不派发标题事件', async () => {
    const { tabs, model, items } = mountTabs([first, second, third], { swipeable: true })
    await settle()
    const field = tabs.get('input').element
    await swipe(field, -55, 80)
    await swipe(field, -60, 60)
    expect(model.value).toBe('first')
    items.value[1].disabled = true
    await settle()
    await swipe(field, -80)
    expect(model.value).toBe('first')
    expect(tabs.emitted('change')).toBeUndefined()
    expect(tabs.emitted('update:modelValue')).toBeUndefined()
    expect(tabs.emitted('click')).toBeUndefined()
    expect(tabs.emitted('disabled')).toBeUndefined()
    items.value[1].disabled = false
    await settle()
    await swipe(field, -80)
    expect(model.value).toBe(0)
  })

  it('animated 按 duration 移出前一面板，仅 Web 管理焦点属性；时长为零直接显示目标', async () => {
    vi.useFakeTimers()
    const { tabs, model, props } = mountTabs([first, second], { animated: true, duration: 180 })
    await settle()
    const [previous, current] = tabs.findAllComponents(WdTab)
    const previousStyle = (previous.element as HTMLElement).style
    const currentStyle = (current.element as HTMLElement).style
    model.value = 0
    await settle()
    const isWeb = process.env.WOT_X_TEST_PLATFORM === 'h5'
    const previousBody = previous.get('.wd-tab__body')
    const currentBody = current.get('.wd-tab__body')
    expect(previousBody.attributes('aria-hidden')).toBe(isWeb ? 'true' : undefined)
    expect(currentBody.attributes('aria-hidden')).toBeUndefined()
    expect(previousBody.element.hasAttribute('inert')).toBe(isWeb)
    expect(currentBody.element.hasAttribute('inert')).toBe(false)
    expect(previousStyle.transform).toBe('translateX(-100%)')
    expect(currentStyle.transform).toBe('translateX(0%)')
    expect(previousStyle.transitionDuration).toBe('180ms')
    expect(currentStyle.transitionDuration).toBe('180ms')
    await vi.advanceTimersByTimeAsync(179)
    expect(previous.get('input').isVisible()).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(previous.get('input').isVisible()).toBe(false)
    expect(current.get('input').isVisible()).toBe(true)
    expect(previousBody.attributes('aria-hidden')).toBeUndefined()
    expect(previousBody.element.hasAttribute('inert')).toBe(false)

    props.value.duration = 0
    model.value = 'first'
    await settle()
    expect(previous.get('input').isVisible()).toBe(true)
    expect(current.get('input').isVisible()).toBe(false)
    expect(previousStyle.transitionDuration).toBe('0ms')
  })

  it('animated 保留调用方的 transform 和 transition-duration 覆盖', async () => {
    vi.useFakeTimers()
    const { tabs, model } = mountTabs([first, { ...second, customStyle: 'transform:scale(0.9);transition-duration:90ms' }], {
      animated: true,
      duration: 180
    })
    await settle()
    model.value = 0
    await settle()
    const [previous, current] = tabs.findAllComponents(WdTab)
    const previousStyle = (previous.element as HTMLElement).style
    const currentStyle = (current.element as HTMLElement).style
    expect(currentStyle.transform).toBe('scale(0.9)')
    expect(currentStyle.transitionDuration).toBe('90ms')
    expect(previousStyle.transform).toBe('translateX(-100%)')
    expect(previousStyle.transitionDuration).toBe('180ms')
  })

  it.each([false, true])('保留调用方对活动面板的 inert 和 aria-hidden（animated=%s）', async (animated) => {
    const locked = ref(true)
    const host = mount(
      defineComponent({
        setup: () => () =>
          h(WdTabs, { animated }, () => [
            h(WdTab, { title: '第一项', inert: locked.value ? '' : undefined, 'aria-hidden': locked.value ? 'true' : undefined }),
            h(WdTab, { title: '第二项' })
          ])
      }),
      { attachTo: document.body, global: { stubs: { 'scroll-view': { template: '<div><slot /></div>' } } } }
    )
    await settle()
    const panel = host.findAllComponents(WdTab)[0]
    expect(panel.attributes('aria-hidden')).toBe('true')
    expect(panel.element.hasAttribute('inert')).toBe(true)
    locked.value = false
    await settle()
    expect(panel.attributes('aria-hidden')).toBeUndefined()
    expect(panel.element.hasAttribute('inert')).toBe(false)
  })

  it('animated 保留非活动面板参与过渡，懒加载只在首次访问创建，来回切换复用同一表单', async () => {
    const { tabs, model, props } = mountTabs([first, second, { ...third, lazy: false }], { animated: true, duration: 180 })
    await settle()
    const panels = tabs.findAllComponents(WdTab)
    const field = panels[0].get('input')
    await field.setValue('未保存的草稿')
    expect(panels[1].find('input').exists()).toBe(false)
    expect(panels[2].get('input').isVisible()).toBe(false)
    await tabs.findAll('.wd-tabs__nav-item')[1].trigger('click')
    await settle()
    expect(model.value).toBe(0)
    const secondField = panels[1].get('input')
    await secondField.setValue('第二页草稿')
    expect(panels[0].get<HTMLElement>('.wd-tab__body').element.style.display).not.toBe('none')
    expect(panels[0].get('input').element).toBe(field.element)
    await tabs.get('.wd-tabs__nav-item').trigger('click')
    await settle()
    expect(panels[0].get('input').element).toBe(field.element)
    expect(field.element.value).toBe('未保存的草稿')
    props.value.animated = false
    await settle()
    expect(secondField.isVisible()).toBe(false)
    expect(field.isVisible()).toBe(true)
    await tabs.findAll('.wd-tabs__nav-item')[1].trigger('click')
    await settle()
    expect(panels[1].get('input').element).toBe(secondField.element)
    expect(secondField.isVisible()).toBe(true)
    expect(secondField.element.value).toBe('第二页草稿')
  })
})

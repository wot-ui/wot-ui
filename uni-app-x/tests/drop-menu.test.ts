import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdDropMenu from '../uni_modules/wot-ui-x/components/wd-drop-menu/wd-drop-menu.vue'
import WdDropMenuItem from '../uni_modules/wot-ui-x/components/wd-drop-menu-item/wd-drop-menu-item.vue'
import type { DropMenuItemBeforeToggle, DropMenuItemChange } from '../uni_modules/wot-ui-x/components/wd-drop-menu-item/types'
import type { DropMenuProps } from '../uni_modules/wot-ui-x/components/wd-drop-menu/types'
import { createAnimationClock } from './animation-clock'

enableAutoUnmount(afterEach)

const menuRect = { top: 100, bottom: 148, width: 390, height: 48 }
let currentMenuRect = { ...menuRect }
let currentContentHeight = 200
let measureFails = false
let animationClock: ReturnType<typeof createAnimationClock>

const ScrollView = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const globalOptions = { components: { 'scroll-view': ScrollView } }

beforeEach(() => {
  vi.useFakeTimers()
  animationClock = createAnimationClock()
  currentMenuRect = { ...menuRect }
  currentContentHeight = 200
  measureFails = false
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let selector = ''
      let scoped = false
      let callback: ((rect: unknown) => void) | undefined
      const query = {
        in(scope: object) {
          scoped = Boolean(scope)
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect(value: (rect: unknown) => void) {
          callback = value
          return query
        },
        exec() {
          if (!callback) return
          if (measureFails || !scoped) {
            callback(null)
            return
          }
          callback(selector.includes('-content') ? { width: 390, height: currentContentHeight } : currentMenuRect)
        }
      }
      return query
    },
    getWindowInfo: () => ({ windowHeight: 800 })
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function finish(ms = 200) {
  await animationClock.advance(ms)
  await settle(4)
}

interface ItemConfig {
  key: string
  title?: string
  options?: Record<string, any>[]
  modelValue?: string | number
  disabled?: boolean
  beforeToggle?: DropMenuItemBeforeToggle
  rootPortal?: boolean
  popupHeight?: string
}

function fixture(configs: ItemConfig[], props: Partial<DropMenuProps> = {}) {
  const values = ref(configs.map((config) => config.modelValue))
  const changes: DropMenuItemChange[] = []
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(
            WdDropMenu,
            { ...props },
            {
              default: () =>
                configs.map((config, index) =>
                  h(WdDropMenuItem, {
                    key: config.key,
                    title: config.title,
                    options: config.options ?? [],
                    disabled: config.disabled,
                    beforeToggle: config.beforeToggle,
                    rootPortal: config.rootPortal,
                    popupHeight: config.popupHeight,
                    modelValue: values.value[index],
                    'onUpdate:modelValue': (value: string | number) => {
                      values.value[index] = value
                    },
                    onChange: (event: DropMenuItemChange) => changes.push(event)
                  })
                )
            }
          )
      }
    }),
    { global: globalOptions, attachTo: document.body }
  )
  return { wrapper, values, changes }
}

function itemAt(wrapper: ReturnType<typeof mount>, index: number) {
  return wrapper.findAllComponents(WdDropMenuItem)[index]
}

function titles(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-drop-menu__option-title-text').map((node) => node.text())
}

async function openByTitle(wrapper: ReturnType<typeof mount>, index: number) {
  await wrapper.findAll('.wd-drop-menu__option')[index].trigger('click')
  await settle()
}

function overlay(wrapper: ReturnType<typeof mount>) {
  return wrapper.findComponent({ name: 'wd-overlay' })
}

function portalZIndexes(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-root-portal').map((node) => (node.element as HTMLElement).style.zIndex)
}

describe('DropMenu 标题与值契约', () => {
  it('非空 title 优先，否则按 valueKey 严格匹配；0 与空字符串都可展示', async () => {
    const { wrapper } = fixture([
      {
        key: 'first',
        options: [
          { label: '空字符串', value: '' },
          { label: '零', value: 0 },
          { label: '一', value: 1 }
        ],
        modelValue: 0
      },
      {
        key: 'second',
        title: '自定义标题',
        options: [{ label: '不会用到', value: 0 }],
        modelValue: 0
      }
    ])
    await settle()
    expect(titles(wrapper)).toEqual(['零', '自定义标题'])

    const { wrapper: empty } = fixture([
      {
        key: 'empty',
        options: [
          { label: '空字符串', value: '' },
          { label: '零', value: 0 }
        ],
        modelValue: ''
      }
    ])
    await settle()
    expect(titles(empty)).toEqual(['空字符串'])
  })

  it('无匹配值时明确空态并报错，不渲染 undefined 对象', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { wrapper } = fixture([{ key: 'none', options: [{ label: '一', value: 1 }], modelValue: 9 }])
    await settle()
    expect(titles(wrapper)).toEqual([''])
    expect(error.mock.calls.some((call) => String(call[0]).includes('no value is matched'))).toBe(true)
  })
})

describe('DropMenu 展开、定位与遮罩', () => {
  it('down 方向按菜单 bottom 定位，遮罩与面板为 body 的直接兄弟层级', async () => {
    const { wrapper } = fixture([{ key: 'a', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }])
    await settle()
    await openByTitle(wrapper, 0)

    expect(itemAt(wrapper, 0).vm.getShowPop()).toBe(true)
    const popup = wrapper.find('.wd-drop-item__popup')
    expect(popup.exists()).toBe(true)
    const panelLayer = popup.element.closest('.wd-root-portal') as HTMLElement
    expect(panelLayer.style.top).toBe('148px')
    expect(panelLayer.style.bottom).toBe('auto')
    expect(panelLayer.style.zIndex).toBe('13')

    const overlayLayer = wrapper.find('.wd-overlay').element.closest('.wd-root-portal') as HTMLElement
    expect(overlayLayer.style.top).toBe('148px')
    expect(overlayLayer.style.bottom).toBe('0px')
    expect(overlayLayer.style.zIndex).toBe('12')
    expect(overlayLayer.parentElement).toBe(panelLayer.parentElement)
  })

  it('up 方向按窗口高度减菜单 top 定位，遮罩不盖标题', async () => {
    const { wrapper } = fixture([{ key: 'a', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }], { direction: 'up' })
    await settle()
    await openByTitle(wrapper, 0)

    const popup = wrapper.find('.wd-drop-item__popup')
    const panelLayer = popup.element.closest('.wd-root-portal') as HTMLElement
    expect(panelLayer.style.bottom).toBe('700px')
    expect(panelLayer.style.top).toBe('auto')
    const overlayLayer = wrapper.find('.wd-overlay').element.closest('.wd-root-portal') as HTMLElement
    expect(overlayLayer.style.top).toBe('0px')
    expect(overlayLayer.style.bottom).toBe('700px')
  })

  it('自定义 zIndex 同时作用于遮罩和面板，面板高一层', async () => {
    const { wrapper } = fixture([{ key: 'a', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }], { zIndex: 30 })
    await settle()
    await openByTitle(wrapper, 0)
    const layers = portalZIndexes(wrapper)
    expect(layers).toContain('30')
    expect(layers).toContain('31')
  })

  it('点击遮罩关闭；closeOnClickModal=false 时保持展开', async () => {
    const first = fixture([{ key: 'a', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }])
    await settle()
    await openByTitle(first.wrapper, 0)
    await first.wrapper.find('.wd-overlay').trigger('click')
    await settle()
    expect(itemAt(first.wrapper, 0).vm.getShowPop()).toBe(false)

    const second = fixture([{ key: 'b', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }], {
      closeOnClickModal: false
    })
    await settle()
    await openByTitle(second.wrapper, 0)
    await second.wrapper.find('.wd-overlay').trigger('click')
    await settle()
    expect(itemAt(second.wrapper, 0).vm.getShowPop()).toBe(true)
  })

  it('modal=false 不渲染遮罩，面板仍可展开', async () => {
    const { wrapper } = fixture([{ key: 'a', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }], { modal: false })
    await settle()
    await openByTitle(wrapper, 0)
    expect(overlay(wrapper).exists()).toBe(false)
    expect(wrapper.find('.wd-drop-item__popup').exists()).toBe(true)
  })

  it('测量失败时取消展开并报错，不沿用旧 offset', async () => {
    measureFails = true
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { wrapper } = fixture([{ key: 'a', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }])
    await settle()
    await openByTitle(wrapper, 0)
    await finish(0)
    expect(itemAt(wrapper, 0).vm.getShowPop()).toBe(false)
    expect(wrapper.find('.wd-drop-item__popup').exists()).toBe(false)
    expect(error.mock.calls.some((call) => String(call[0]).includes('无法测量菜单位置'))).toBe(true)
  })

  it('快速切项重新测量：不同菜单位置产生新的 offset', async () => {
    const { wrapper } = fixture(
      [
        { key: 'a', title: 'A', options: [{ label: 'A', value: 0 }], modelValue: 0 },
        { key: 'b', title: 'B', options: [{ label: 'B', value: 0 }], modelValue: 0 }
      ],
      { closeOnClickModal: false }
    )
    await settle()
    await openByTitle(wrapper, 0)
    expect(itemAt(wrapper, 0).vm.getShowPop()).toBe(true)

    // 旧面板须已开始呈现，才能验证离场期间的定位快照；首帧前取消另行覆盖。
    await finish(100)
    expect(itemAt(wrapper, 0).emitted('opened')).toBeUndefined()
    if (process.env.WOT_X_TEST_PLATFORM === 'app') {
      const transform = wrapper.get<HTMLElement>('.wd-drop-item__transition').element.style.transform
      const offset = Number(transform.match(/translateY\(([-\d.]+)%\)/)?.[1])
      expect(offset).toBeGreaterThan(-100)
      expect(offset).toBeLessThan(0)
    }
    currentMenuRect = { top: 260, bottom: 308, width: 390, height: 48 }
    await openByTitle(wrapper, 1)
    expect(itemAt(wrapper, 0).vm.getShowPop()).toBe(false)
    expect(itemAt(wrapper, 1).vm.getShowPop()).toBe(true)
    const tops = wrapper.findAll('.wd-drop-item__popup').map((popup) => (popup.element.closest('.wd-root-portal') as HTMLElement).style.top)
    // 旧面板在离场动画期间保留自己的展开快照，不跟随父级 offset 跳到新菜单位置。
    expect(tops).toContain('148px')
    expect(tops).toContain('308px')
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'app')('首帧前切项取消不可见面板，新面板仍按新位置进入', async () => {
    const { wrapper } = fixture([
      { key: 'a', title: 'A', options: [{ label: 'A', value: 0 }], modelValue: 0 },
      { key: 'b', title: 'B', options: [{ label: 'B', value: 0 }], modelValue: 0 }
    ])
    await settle()
    await openByTitle(wrapper, 0)
    const first = itemAt(wrapper, 0)
    expect(wrapper.get<HTMLElement>('.wd-drop-item__transition').element.style.transform).toBe('translateY(-100%)')
    currentMenuRect = { top: 260, bottom: 308, width: 390, height: 48 }
    await openByTitle(wrapper, 1)
    expect(first.vm.getShowPop()).toBe(false)
    expect(first.emitted('closed')).toHaveLength(1)
    expect(first.emitted('opened')).toBeUndefined()
    const tops = wrapper.findAll('.wd-drop-item__popup').map((popup) => (popup.element.closest('.wd-root-portal') as HTMLElement).style.top)
    expect(tops).toEqual(['308px'])
    await finish(200)
    expect(first.emitted('opened')).toBeUndefined()
    expect(first.emitted('closed')).toHaveLength(1)
    expect(itemAt(wrapper, 1).emitted('opened')).toHaveLength(1)
  })
})

describe('DropMenu 生命周期与互斥', () => {
  it('open/opened/close/closed 由进入退出动画产生，方法调用不伪造', async () => {
    const { wrapper } = fixture([{ key: 'a', title: '菜单', options: [{ label: '一', value: 1 }], modelValue: 1 }])
    await settle()
    const item = itemAt(wrapper, 0)
    expect(item.emitted('open')).toBeUndefined()

    await openByTitle(wrapper, 0)
    expect(item.emitted('open')).toHaveLength(1)
    expect(item.emitted('opened')).toBeUndefined()

    await finish(199)
    expect(item.emitted('opened')).toBeUndefined()
    await finish(1)
    expect(item.emitted('opened')).toHaveLength(1)

    item.vm.close()
    await settle()
    expect(item.emitted('close')).toHaveLength(1)
    expect(item.emitted('closed')).toBeUndefined()

    await finish(199)
    expect(item.emitted('closed')).toBeUndefined()
    await finish(1)
    expect(item.emitted('closed')).toHaveLength(1)
    expect(item.vm.getShowPop()).toBe(false)
  })

  it('同页多菜单互斥：打开 B 会先关闭 A', async () => {
    const valueA = ref<string | number>(0)
    const valueB = ref<string | number>(0)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h('view', {}, [
              h(
                WdDropMenu,
                {},
                {
                  default: () =>
                    h(WdDropMenuItem, {
                      key: 'a',
                      title: 'A',
                      options: [{ label: 'A', value: 0 }],
                      modelValue: valueA.value,
                      'onUpdate:modelValue': (value: string | number) => (valueA.value = value)
                    })
                }
              ),
              h(
                WdDropMenu,
                {},
                {
                  default: () =>
                    h(WdDropMenuItem, {
                      key: 'b',
                      title: 'B',
                      options: [{ label: 'B', value: 0 }],
                      modelValue: valueB.value,
                      'onUpdate:modelValue': (value: string | number) => (valueB.value = value)
                    })
                }
              )
            ])
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    const items = wrapper.findAllComponents(WdDropMenuItem)
    await wrapper.findAll('.wd-drop-menu__option')[0].trigger('click')
    await settle()
    expect(items[0].vm.getShowPop()).toBe(true)

    await wrapper.findAll('.wd-drop-menu__option')[1].trigger('click')
    await settle()
    expect(items[0].vm.getShowPop()).toBe(false)
    expect(items[1].vm.getShowPop()).toBe(true)
  })

  it('其他菜单关闭钩子拒绝时放弃打开新菜单，保持原展开项', async () => {
    const valueA = ref<string | number>(0)
    const valueB = ref<string | number>(0)
    const rejectClose: DropMenuItemBeforeToggle = ({ status }) => (status ? true : false)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h('view', {}, [
              h(
                WdDropMenu,
                {},
                {
                  default: () =>
                    h(WdDropMenuItem, {
                      key: 'a',
                      title: 'A',
                      options: [{ label: 'A', value: 0 }],
                      modelValue: valueA.value,
                      beforeToggle: rejectClose,
                      'onUpdate:modelValue': (value: string | number) => (valueA.value = value)
                    })
                }
              ),
              h(
                WdDropMenu,
                {},
                {
                  default: () =>
                    h(WdDropMenuItem, {
                      key: 'b',
                      title: 'B',
                      options: [{ label: 'B', value: 0 }],
                      modelValue: valueB.value,
                      'onUpdate:modelValue': (value: string | number) => (valueB.value = value)
                    })
                }
              )
            ])
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    const items = wrapper.findAllComponents(WdDropMenuItem)
    await wrapper.findAll('.wd-drop-menu__option')[0].trigger('click')
    await settle()
    await wrapper.findAll('.wd-drop-menu__option')[1].trigger('click')
    await settle()
    expect(items[0].vm.getShowPop()).toBe(true)
    expect(items[1].vm.getShowPop()).toBe(false)
  })

  it('页面隔离：新页面的菜单不会关闭上一页面仍存在的菜单', async () => {
    const pageOne = { route: 'pages/one' }
    const pageTwo = { route: 'pages/two' }
    const pages = [pageOne]
    vi.stubGlobal('getCurrentPages', () => pages)
    const valueA = ref<string | number>(0)
    const first = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdDropMenu,
              {},
              {
                default: () =>
                  h(WdDropMenuItem, {
                    key: 'a',
                    title: 'A',
                    options: [{ label: 'A', value: 0 }],
                    modelValue: valueA.value,
                    'onUpdate:modelValue': (value: string | number) => (valueA.value = value)
                  })
              }
            )
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    await first.find('.wd-drop-menu__option').trigger('click')
    await settle()
    const firstItem = first.findComponent(WdDropMenuItem)
    expect(firstItem.vm.getShowPop()).toBe(true)

    pages[0] = pageTwo
    const valueB = ref<string | number>(0)
    const second = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdDropMenu,
              {},
              {
                default: () =>
                  h(WdDropMenuItem, {
                    key: 'b',
                    title: 'B',
                    options: [{ label: 'B', value: 0 }],
                    modelValue: valueB.value,
                    'onUpdate:modelValue': (value: string | number) => (valueB.value = value)
                  })
              }
            )
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    await second.find('.wd-drop-menu__option').trigger('click')
    await settle()
    expect(firstItem.vm.getShowPop()).toBe(true)
    expect(second.findComponent(WdDropMenuItem).vm.getShowPop()).toBe(true)
  })
})

it('快速点击两项时异步打开不能绕过页内互斥', async () => {
  let resolve!: (value: boolean) => void
  const pending = new Promise<boolean>((done) => {
    resolve = done
  })
  const { wrapper } = fixture([
    { key: 'a', title: 'A', beforeToggle: ({ status }) => (status ? pending : true) },
    { key: 'b', title: 'B' }
  ])
  await settle()
  await wrapper.findAll('.wd-drop-menu__option')[0].trigger('click')
  await settle()
  await wrapper.findAll('.wd-drop-menu__option')[1].trigger('click')
  resolve(true)
  await settle(60)
  expect(itemAt(wrapper, 0).vm.getShowPop()).toBe(false)
  expect(itemAt(wrapper, 1).vm.getShowPop()).toBe(true)
})

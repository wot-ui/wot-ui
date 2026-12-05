import { mockPageRoot } from './helpers/page-root'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 微信 teleport 编译为原生 root-portal，不进入 to 指定的 DOM 宿主。
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin') return vue
  return { ...vue, Teleport: 'root-portal-stub' }
})
const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCurtain from '../uni_modules/wot-ui-x/components/wd-curtain/wd-curtain.vue'
import CurtainPage from '../pages/curtain/index.uvue'
import { createAnimationClock } from './animation-clock'
import {
  CURTAIN_DEMO_ENTRY_COUNT,
  CURTAIN_DEMO_GROUPS,
  CURTAIN_DEMO_INSTANCES,
  CURTAIN_DEMO_LINK,
  CURTAIN_IMAGE_SRC,
  CURTAIN_IMAGE_SRC_LANDSCAPE
} from '../pages/curtain/demo-state'

/** 页面级 Demo 契约；jsdom 不能替代 HBuilderX / 微信小程序里的真实渲染与命中测试。 */

enableAutoUnmount(afterEach)
// 机器负载高时单测会超过默认 5s；这里是逻辑等待而不是断言变化。
vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 })

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const pageGlobal = { components: { 'scroll-view': scrollViewStub } }

let navigateTo: ReturnType<typeof vi.fn>
let animationClock: ReturnType<typeof createAnimationClock>

mockPageRoot()
beforeEach(() => {
  vi.useFakeTimers()
  animationClock = createAnimationClock()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  navigateTo = vi.fn()
  vi.stubGlobal('uni', {
    navigateTo,
    createSelectorQuery() {
      let scope: { $el: Element }, selector: string, callback: (rect: unknown) => void
      const query = {
        in(value: typeof scope) {
          scope = value
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect(value: typeof callback) {
          callback = value
          return query
        },
        exec() {
          const measure = () => {
            const root = scope.$el
            const el = root instanceof Element ? (root.matches(selector) ? root : root.querySelector(selector)) : null
            callback(el ? { width: 390, height: 800 } : null)
          }
          if (isWeixin) nextTick(measure)
          else measure()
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

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function finish(ms = 320) {
  await animationClock.advance(ms)
  await settle()
}

function mountPage() {
  return mount(CurtainPage, { global: pageGlobal, attachTo: document.body })
}

function buttonByText(wrapper: ReturnType<typeof mountPage>, text: string) {
  // wd-button 的可视 text 与原生 button 都会渲染文案，按 text prop 精确匹配。
  const button = wrapper.findAllComponents(WdButton).find((item) => item.props('text') === text)
  if (!button) throw new Error(`未找到按钮：${text}`)
  return button
}

async function click(wrapper: ReturnType<typeof mountPage>, text: string) {
  await buttonByText(wrapper, text).get('.wd-button__native').trigger('click')
  await settle()
}

function curtains(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAllComponents(WdCurtain)
}

function dispatchLoad(curtain: ReturnType<typeof curtains>[number], detail: unknown) {
  curtain.get('.wd-curtain__image').element.dispatchEvent(new CustomEvent('load', { detail }))
}

describe('Curtain Demo 旧页对齐', () => {
  it('保留四个旧分组顺序与九个入口文案', async () => {
    const wrapper = mountPage()
    await settle()
    const titles = wrapper.findAll('.demo-group__title').map((item) => item.text())
    expect(titles.slice(0, 4)).toEqual(['组件类型', '组件样式', '组件状态', '特殊样式'])
    expect(titles[4]).toBe('uni-app x 扩展与验证')

    const labels = wrapper.findAllComponents(WdButton).map((item) => item.props('text'))
    expect(labels.slice(0, 9)).toEqual(['关闭按钮在内部', '左上', '顶部', '右上', '左下', '底部', '右下', '点击遮罩关闭', '自定义关闭按钮'])
    expect(CURTAIN_DEMO_ENTRY_COUNT).toBe(9)
    expect(CURTAIN_DEMO_GROUPS.map((group) => group.title)).toEqual(['组件类型', '组件样式', '组件状态', '特殊样式'])
  })

  it('九个实例的关闭位置、宽度、图片与初始值都与旧页一致', async () => {
    const wrapper = mountPage()
    await settle()
    const all = curtains(wrapper)
    expect(all.length).toBe(17)
    const legacy = all.slice(0, 9)

    expect(legacy.map((item) => item.props('closePosition'))).toEqual([
      'inset',
      'top-left',
      'top',
      'top-right',
      'bottom-left',
      'bottom',
      'bottom-right',
      'bottom-right',
      'inset'
    ])
    expect(legacy.every((item) => item.props('modelValue') === false)).toBe(true)
    expect(legacy.every((item) => item.props('width') === 280)).toBe(true)
    expect(legacy.every((item) => item.props('src') === CURTAIN_IMAGE_SRC)).toBe(true)
    expect(CURTAIN_DEMO_INSTANCES).toHaveLength(9)
    expect(legacy.slice(0, 8).every((item) => item.props('to') === CURTAIN_DEMO_LINK)).toBe(true)
    expect(legacy[8].props('to')).toBeUndefined()
    expect(legacy[7].props('closeOnClickModal')).toBe(true)
    expect(legacy.slice(0, 7).every((item) => item.props('closeOnClickModal') === false)).toBe(true)
    expect(CURTAIN_DEMO_LINK).toBe('/pages/index/index')
    expect(CURTAIN_IMAGE_SRC).toBe('/static/demo/curtain/black-mao-1.png')
  })

  it('点击按钮打开对应实例，遮罩关闭只影响第八个', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '左上')
    expect(curtains(wrapper)[1].props('modelValue')).toBe(true)
    expect(curtains(wrapper)[0].props('modelValue')).toBe(false)

    await click(wrapper, '点击遮罩关闭')
    await settle()
    await finish()
    const eighth = curtains(wrapper)[7]
    expect(eighth.props('modelValue')).toBe(true)
    await eighth.get('.wd-overlay').trigger('click')
    await settle()
    expect(eighth.emitted('close')).toEqual([[]])
    expect(eighth.props('modelValue')).toBe(false)
  })

  it('第九个实例使用 close 插槽且可真实关闭', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '自定义关闭按钮')
    await settle()
    const ninth = curtains(wrapper)[8]
    expect(ninth.props('modelValue')).toBe(true)
    // 默认图标被插槽替换。
    expect(ninth.find('.wd-curtain__close').exists()).toBe(false)
    const custom = ninth.get('.page-curtain__close')
    expect(custom.text()).toBe('关闭')
    await custom.trigger('click')
    await settle()
    expect(ninth.props('modelValue')).toBe(false)
  })

  it('图片点击按旧顺序跳转 / 派发 click / 关闭，诊断实例不跳转', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '关闭按钮在内部')
    await settle()
    await finish()
    const first = curtains(wrapper)[0]
    await first.get('.wd-curtain__image').trigger('click')
    await settle()
    expect(navigateTo).toHaveBeenCalledWith({ url: '/pages/index/index' })

    navigateTo.mockClear()
    await click(wrapper, '打开（默认 closeOnClick）')
    await settle()
    await finish()
    const clickClose = curtains(wrapper)[10]
    expect(clickClose.props('modelValue')).toBe(true)
    await clickClose.get('.wd-curtain__image').trigger('click')
    await settle()
    expect(navigateTo).not.toHaveBeenCalled()
    const status = wrapper.text()
    expect(status).toContain('最近顺序：click → close')
    await finish()
    expect(wrapper.text()).toContain('click → close → closed')
  })

  it('closeOnClick=false 诊断实例保持打开', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '打开（closeOnClick=false）')
    await settle()
    await finish()
    const clickThrough = curtains(wrapper)[9]
    await clickThrough.get('.wd-curtain__image').trigger('click')
    await settle()
    expect(clickThrough.props('modelValue')).toBe(true)
    expect(wrapper.text()).toContain('最近顺序：click')
  })
})

describe('Curtain Demo 诊断项', () => {
  it('宽度、换图与无效地址诊断只更新自己的实例', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '打开尺寸幕帘')
    await settle()
    await finish()
    const sizeCurtain = curtains(wrapper)[11]
    expect(sizeCurtain.props('width')).toBe(280)
    dispatchLoad(sizeCurtain, { width: 1279, height: 1706 })
    await settle()
    expect(Number.parseFloat((sizeCurtain.get('.wd-curtain__image').element as HTMLElement).style.height)).toBeCloseTo(280 / (1279 / 1706), 2)

    await click(wrapper, '宽度 360')
    await settle()
    expect(sizeCurtain.props('width')).toBe(360)
    expect(Number.parseFloat((sizeCurtain.get('.wd-curtain__image').element as HTMLElement).style.height)).toBeCloseTo(360 / (1279 / 1706), 2)

    await click(wrapper, '换横图')
    await settle()
    expect(sizeCurtain.props('src')).toBe(CURTAIN_IMAGE_SRC_LANDSCAPE)
    dispatchLoad(sizeCurtain, { width: 316, height: 236 })
    await settle()
    expect(Number.parseFloat((sizeCurtain.get('.wd-curtain__image').element as HTMLElement).style.height)).toBeCloseTo(360 / (316 / 236), 2)

    await click(wrapper, '无效地址')
    await settle()
    await sizeCurtain.get('.wd-curtain__image').trigger('error')
    await settle()
    expect(wrapper.text()).toContain('error 1')
    expect(sizeCurtain.props('src')).toBe('/static/demo/curtain/not-found.png')
  })

  it('value 别名可打开与关闭，且不派发 update:value', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '用 value 打开')
    await settle()
    await finish()
    const legacy = curtains(wrapper)[12]
    expect(legacy.props('value')).toBe(true)
    expect(legacy.props('modelValue')).toBe(false)
    // 内部值由 value watch 打开，content 真实渲染。
    expect(legacy.find('.wd-curtain__content').exists()).toBe(true)
    expect(legacy.emitted('update:value')).toBeUndefined()

    await click(wrapper, '用 value 关闭')
    await settle()
    await finish()
    expect(legacy.props('value')).toBe(false)
    expect(wrapper.text()).toContain('update:modelValue 2')
  })

  it('同时传 value/modelValue 时挂载取 OR，重挂载后仍按 value 打开', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '重挂载（value=true / modelValue=false）')
    await settle()
    await finish()
    expect(wrapper.text()).toContain('value=true / modelValue=false')
    expect(wrapper.text()).toContain('afterenter 1')
  })

  it('hideWhenClose=false 关闭后保留内容节点，重开复用同一图片节点', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '显示（保留内容）')
    await settle()
    await finish()
    const keep = curtains(wrapper)[14]
    const firstImage = keep.get('.wd-curtain__image').element
    await click(wrapper, '隐藏')
    await settle()
    await finish()
    expect(keep.props('modelValue')).toBe(false)
    expect(keep.get('.wd-curtain__image').element.isSameNode(firstImage)).toBe(true)

    await click(wrapper, '显示（保留内容）')
    await settle()
    await finish()
    expect(keep.get('.wd-curtain__image').element.isSameNode(firstImage)).toBe(true)
    expect(wrapper.text()).toContain('afterleave 1')
  })

  it('局部主题在 rootPortal 外移后仍然生效', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '打开外移幕帘')
    await settle()
    await finish()
    const host = wrapper.element
    const target = isWeixin ? wrapper.get('root-portal-stub').element : host
    const image = target.querySelector('.wd-curtain__image') as HTMLElement | null
    expect(image).not.toBeNull()
    expect(image!.style.borderRadius).toBe('24px')
  })

  it('模拟页面隐藏/恢复后滚动锁与幕帘状态保持，卸载重挂载会重建图片节点', async () => {
    const wrapper = mountPage()
    await settle()
    await click(wrapper, '模拟页面隐藏')
    await settle()
    expect(wrapper.text()).toContain('页面 隐藏')
    await click(wrapper, '模拟页面恢复')
    await settle()
    expect(wrapper.text()).toContain('页面 可见')

    await click(wrapper, '重挂载并打开')
    await settle()
    await finish()
    const mountCurtain = curtains(wrapper)[16]
    expect(mountCurtain.props('modelValue')).toBe(true)
    const firstImage = mountCurtain.get('.wd-curtain__image').element

    await click(wrapper, '卸载幕帘')
    await settle()
    await finish()
    expect(curtains(wrapper)).toHaveLength(16)

    await click(wrapper, '重挂载并打开')
    await settle()
    await finish()
    const remounted = curtains(wrapper)[16]
    expect(remounted.props('modelValue')).toBe(true)
    expect(remounted.get('.wd-curtain__image').element.isSameNode(firstImage)).toBe(false)
  })
})

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import WatermarkPage from '../pages/watermark/index.uvue'
import {
  WATERMARK_CHECKBOX_LABELS,
  WATERMARK_IMAGE_URL,
  WATERMARK_MULTI_LINE_CONTENT,
  WATERMARK_RADIO_LABELS,
  WATERMARK_SWITCH_TITLES,
  createWatermarkDemo
} from '../pages/watermark/demo-state'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdCheckboxGroup from '../uni_modules/wot-ui-x/components/wd-checkbox-group/wd-checkbox-group.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import WdSwitch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import WdWatermark from '../uni_modules/wot-ui-x/components/wd-watermark/wd-watermark.vue'
import { createWatermarkRuntime, type WatermarkRuntime } from './watermark-fixtures/fake-canvas'

/**
 * Watermark Demo 契约：分组顺序、旧页初值/文案、全局文字/图片与 grid/staggered 切换，
 * 以及“水印层不接收事件、底下控件仍存在”的静态契约。
 * 真实点击穿透、滚动与原生 Canvas 视觉由 Codex 三端验收，jsdom 不替代。
 */
enableAutoUnmount(afterEach)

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

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdButton,
    WdCell,
    WdCellGroup,
    WdCheckbox,
    WdCheckboxGroup,
    WdRadio,
    WdRadioGroup,
    WdSwitch,
    WdWatermark,
    'scroll-view': scrollViewStub
  }
}

let runtime: WatermarkRuntime

beforeEach(() => {
  vi.useFakeTimers()
  runtime = createWatermarkRuntime()
  runtime.install()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
  await vi.advanceTimersByTimeAsync(0)
}

async function mountPage() {
  const wrapper = mount(WatermarkPage, { global: pageGlobal })
  await flush()
  return wrapper
}

/** jsdom 会把内联 style 规范化为 `pointer-events: none;`，断言前去掉空白。 */
function compactStyle(style: string) {
  return style.replace(/\s+/g, '')
}

interface DemoVm {
  switchVal1: boolean
  toggleGlobalWatermark: () => void
  toggleGlobalType: () => void
  toggleGlobalLayout: () => void
}

/** script setup 的顶层绑定只在测试运行时可访问，类型上需要显式收窄。 */
function demoVm(wrapper: ReturnType<typeof mount>): DemoVm {
  return wrapper.vm as unknown as DemoVm
}

function localWatermarks(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdWatermark).filter((item) => item.props('fullScreen') === false)
}

function globalWatermarks(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdWatermark).filter((item) => item.props('fullScreen') !== false)
}

describe('Demo 初值与旧页一致', () => {
  it('七个 Switch、七个 Checkbox、七个 Radio 的初值', () => {
    const demo = createWatermarkDemo()
    expect([
      demo.switchVal1.value,
      demo.switchVal2.value,
      demo.switchVal3.value,
      demo.switchVal4.value,
      demo.switchVal5.value,
      demo.switchVal6.value,
      demo.switchVal7.value
    ]).toEqual([true, false, true, false, true, false, true])
    expect(demo.checkVal.value).toEqual(['1', '2'])
    expect(demo.radioVal.value).toBe('1')
    expect(demo.showGlobalWatermark.value).toBe(false)
    expect(demo.globalType.value).toBe('text')
    expect(demo.globalLayout.value).toBe('grid')
  })

  it('切换函数严格往返', () => {
    const demo = createWatermarkDemo()
    demo.toggleGlobalWatermark()
    expect(demo.showGlobalWatermark.value).toBe(true)
    demo.toggleGlobalWatermark()
    expect(demo.showGlobalWatermark.value).toBe(false)

    demo.toggleGlobalType()
    expect(demo.globalType.value).toBe('image')
    demo.toggleGlobalType()
    expect(demo.globalType.value).toBe('text')

    demo.toggleGlobalLayout()
    expect(demo.globalLayout.value).toBe('staggered')
    demo.toggleGlobalLayout()
    expect(demo.globalLayout.value).toBe('grid')
  })

  it('文案、选项与旧页/中英文案一致', () => {
    expect(WATERMARK_SWITCH_TITLES).toEqual(['消息通知', '声音提醒', '震动反馈', '深色模式', '自动更新', '定位服务', '省电模式'])
    expect(WATERMARK_CHECKBOX_LABELS).toEqual(['查看权限', '编辑权限', '删除权限', '导出数据', '分享链接', '邀请成员', '管理设置'])
    expect(WATERMARK_RADIO_LABELS).toEqual(['简体中文', '繁体中文', 'English', '日本語', 'Français', 'Deutsch', 'Español'])
    expect(WATERMARK_MULTI_LINE_CONTENT).toBe('多行文字水印测试自动换行效果展示，这是一段很长的文本')
    expect(WATERMARK_IMAGE_URL).toBe('https://wot-ui.cn/logo.svg')
  })
})

describe('Demo 页面结构与交互', () => {
  it('分组顺序与旧页一致，正式示例在前、平台差异在后', async () => {
    const wrapper = await mountPage()
    const titles = wrapper.findAll('.demo-group__title').map((item) => item.text())
    expect(titles).toEqual(['组件类型', '特殊样式', 'uni-app x 扩展与验证'])
  })

  it('三组局部水印的 props 与旧页一致', async () => {
    const wrapper = await mountPage()
    const locals = localWatermarks(wrapper)
    expect(locals).toHaveLength(3)
    expect(locals[0].props('content')).toBe('wot-ui')
    expect(locals[0].props('width')).toBe(100)
    expect(locals[1].props('image')).toBe(WATERMARK_IMAGE_URL)
    expect(locals[1].props('imageWidth')).toBe(38)
    expect(locals[1].props('imageHeight')).toBe(38)
    expect(locals[2].props('content')).toBe(WATERMARK_MULTI_LINE_CONTENT)
    expect(locals[2].props('width')).toBe(150)
    expect(locals[2].props('height')).toBe(150)
  })

  it('七个 Switch、七个 Checkbox、七个 Radio 均存在且默认可用', async () => {
    const wrapper = await mountPage()
    expect(wrapper.findAllComponents(WdSwitch)).toHaveLength(7)
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(7)
    expect(wrapper.findAllComponents(WdRadio)).toHaveLength(7)
    for (const item of wrapper.findAllComponents(WdSwitch)) expect(item.props('disabled')).toBeFalsy()
    for (const item of wrapper.findAllComponents(WdCheckbox)) expect(item.props('disabled')).toBeNull()
    for (const item of wrapper.findAllComponents(WdRadio)) expect(item.props('disabled')).toBeFalsy()
  })

  it('局部水印层不接收事件，控件位于其后', async () => {
    const wrapper = await mountPage()
    const wrap = wrapper.find('.page-watermark__wrap')
    expect(wrap.exists()).toBe(true)
    const first = wrap.element.children[0] as HTMLElement
    const second = wrap.element.children[1] as HTMLElement
    expect(first.classList.contains('wd-watermark')).toBe(true)
    expect(second.classList.contains('wd-cell-group')).toBe(true)
    expect(compactStyle(first.getAttribute('style') || '')).toContain('pointer-events:none')
  })

  it('Switch 的 v-model 更新页面状态', async () => {
    const wrapper = await mountPage()
    const firstSwitch = wrapper.findComponent(WdSwitch)
    expect(demoVm(wrapper).switchVal1).toBe(true)
    firstSwitch.vm.$emit('update:modelValue', false)
    await nextTick()
    expect(demoVm(wrapper).switchVal1).toBe(false)
  })

  it('全局水印默认关闭，按钮文案与旧页一致', async () => {
    const wrapper = await mountPage()
    expect(globalWatermarks(wrapper)).toHaveLength(0)
    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons).toHaveLength(1)
    expect(buttons[0].text()).toBe('开启全局水印')
  })

  it('开启全局水印后默认文字/grid，并保留三个操作按钮', async () => {
    const wrapper = await mountPage()
    demoVm(wrapper).toggleGlobalWatermark()
    await flush()

    const globals = globalWatermarks(wrapper)
    expect(globals).toHaveLength(1)
    expect(globals[0].props('content')).toBe('wot-ui')
    expect(globals[0].props('width')).toBe(130)
    expect(globals[0].props('height')).toBe(140)
    expect(globals[0].props('layout')).toBe('grid')

    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons.map((item) => item.text())).toEqual(['关闭全局水印', '切换为图片', '错位布局'])
  })

  it('全局水印在文字/图片与 grid/staggered 间切换', async () => {
    const wrapper = await mountPage()
    demoVm(wrapper).toggleGlobalWatermark()
    await flush()

    demoVm(wrapper).toggleGlobalType()
    await flush()
    let globals = globalWatermarks(wrapper)
    expect(globals[0].props('image')).toBe(WATERMARK_IMAGE_URL)
    expect(globals[0].props('imageWidth')).toBe(38)
    expect(globals[0].props('imageHeight')).toBe(38)
    expect(wrapper.findAllComponents(WdButton).map((item) => item.text())).toEqual(['关闭全局水印', '切换为文字', '错位布局'])

    demoVm(wrapper).toggleGlobalLayout()
    await flush()
    globals = globalWatermarks(wrapper)
    expect(globals[0].props('layout')).toBe('staggered')
    expect(wrapper.findAllComponents(WdButton).map((item) => item.text())).toEqual(['关闭全局水印', '切换为文字', '网格布局'])

    demoVm(wrapper).toggleGlobalWatermark()
    await flush()
    expect(globalWatermarks(wrapper)).toHaveLength(0)
  })

  it('全局水印与滚动容器是页面根节点的直接兄弟', async () => {
    const wrapper = await mountPage()
    expect(wrapper.element.children[0].classList.contains('scroll-view-stub')).toBe(true)

    demoVm(wrapper).toggleGlobalWatermark()
    await flush()
    expect(wrapper.element.children[0].classList.contains('wd-watermark')).toBe(true)
    expect(wrapper.element.children[1].classList.contains('scroll-view-stub')).toBe(true)
  })

  it('页面明确声明不提供防篡改或内容保护', async () => {
    const wrapper = await mountPage()
    const notes = wrapper.findAll('.page-watermark__extension-text').map((item) => item.text())
    expect(notes.join('')).toContain('不提供内容保护或防篡改能力')
  })
})

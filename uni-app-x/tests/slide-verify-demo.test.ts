import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SlideVerifyPage from '../pages/slide-verify/index.uvue'
import WdSlideVerify from '../uni_modules/wot-ui-x/components/wd-slide-verify/wd-slide-verify.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import {
  SLIDE_VERIFY_DEMO_SUCCESS_TEXT,
  SLIDE_VERIFY_DEMO_TEXT,
  SLIDE_VERIFY_DEMO_TOLERANCE,
  SLIDE_VERIFY_FEEDBACK,
  SLIDE_VERIFY_SLOT_ICON_TEXT,
  SLIDE_VERIFY_SLOT_SUCCESS_ICON_TEXT,
  SLIDE_VERIFY_SLOT_SUCCESS_TEXT,
  SLIDE_VERIFY_SLOT_TEXT,
  createSlideVerifyFeedback,
  resolveSlideVerifyDemoColors
} from '../pages/slide-verify/demo-state'

/**
 * SlideVerify Demo 契约：旧页分组/顺序/参数/四插槽与反馈文案。
 * jsdom 只能证明模板与状态映射，真实拖动、回弹、重置与三端布局由 Codex 三端验收。
 */

vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => {},
  onHide: () => {}
}))

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub }
}

const expectedGroups = ['组件类型', '组件状态', '组件样式', '特殊样式']
const expectedItems = ['基本用法', '禁用状态', '自定义文案', '自定义颜色', '自定义图标', '自定义容错范围', '重置方法', '插槽用法']

let wrapper: ReturnType<typeof mount> | null = null

async function flush(times = 8) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

async function mountPage() {
  wrapper = mount(SlideVerifyPage, { global: pageGlobal })
  await flush()
  return wrapper
}

beforeEach(() => {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      const query = {
        in() {
          return query
        },
        select() {
          return { boundingClientRect: () => query }
        },
        exec(callback: (rects: unknown) => void) {
          callback([{ left: 0, top: 0, width: 300, height: 40 }])
        }
      }
      return query
    }
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('SlideVerify Demo 与旧 uni-app/src/subPages/slideVerify/Index.vue 对齐', () => {
  it('保持旧分组、示例标题与顺序', async () => {
    const page = await mountPage()
    expect(page.findAll('.demo-group__title').map((node) => node.text())).toEqual(expectedGroups)
    expect(page.findAll('.demo-group-item__title').map((node) => node.text())).toEqual(expectedItems)
  })

  it('八个示例按旧页顺序渲染，deep 宽度 margin 改为显式块级容器', async () => {
    const page = await mountPage()
    expect(page.findAllComponents(WdSlideVerify)).toHaveLength(8)
    expect(page.findAll('.page-slide-verify__block')).toHaveLength(8)
    expect(page.find('.scroll-view-stub').exists()).toBe(true)
    expect(page.find('.page-slide-verify__reset').exists()).toBe(true)
  })

  it('基础、禁用、文案、容错范围与旧参数一致', async () => {
    const page = await mountPage()
    const items = page.findAllComponents(WdSlideVerify)
    expect(items[0].props('disabled')).toBe(false)
    expect(items[0].props('tolerance')).toBe(10)
    expect(items[1].props('disabled')).toBe(true)
    expect(items[2].props('text')).toBe(SLIDE_VERIFY_DEMO_TEXT)
    expect(items[2].props('successText')).toBe(SLIDE_VERIFY_DEMO_SUCCESS_TEXT)
    expect(items[5].props('tolerance')).toBe(SLIDE_VERIFY_DEMO_TOLERANCE)
    expect(items[4].props('icon')).toBe('arrow-right')
    expect(items[4].props('successIcon')).toBe('thumb-up-fill')
  })

  it('自定义颜色取主题解析后的具体值，不使用 var 字符串，暗色跟随主题', async () => {
    const page = await mountPage()
    const light = resolveTheme('light')
    const dark = resolveTheme('dark')
    const lightColors = resolveSlideVerifyDemoColors(light)
    const darkColors = resolveSlideVerifyDemoColors(dark)
    const colorItem = page.findAllComponents(WdSlideVerify)[3]
    expect(colorItem.props('backgroundColor')).toBe(light['primary-1'])
    expect(colorItem.props('activeBackgroundColor')).toBe(light['primary-5'])
    expect(String(colorItem.props('backgroundColor'))).not.toContain('var(')
    expect(String(colorItem.props('activeBackgroundColor'))).not.toContain('var(')
    expect(lightColors.background).toBe(light['primary-1'])
    expect(lightColors.activeBackground).toBe(light['primary-5'])
    expect(darkColors.background).toBe(dark['primary-1'])
    expect(darkColors.activeBackground).toBe(dark['primary-5'])
    expect(darkColors.background).not.toBe(lightColors.background)
  })

  it('四个插槽保留旧文案，成功态图标插槽在验证成功后出现', async () => {
    const page = await mountPage()
    const slotItem = page.findAllComponents(WdSlideVerify)[7]
    expect(slotItem.find('.page-slide-verify__slot-text').exists()).toBe(true)
    expect(slotItem.text()).toContain(SLIDE_VERIFY_SLOT_TEXT)
    expect(slotItem.text()).not.toContain(SLIDE_VERIFY_SLOT_SUCCESS_TEXT)
    expect(slotItem.text()).toContain(SLIDE_VERIFY_SLOT_ICON_TEXT)
    expect(slotItem.text()).not.toContain(SLIDE_VERIFY_SLOT_SUCCESS_ICON_TEXT)

    const dragButton = slotItem.find('.wd-slide-verify__button')
    await dragButton.trigger('touchstart', { touches: [{ clientX: 0, clientY: 12, identifier: 0 }] })
    await dragButton.trigger('touchmove', { touches: [{ clientX: 260, clientY: 12, identifier: 0 }] })
    await dragButton.trigger('touchend', { touches: [], changedTouches: [{ clientX: 260, clientY: 12, identifier: 0 }] })
    await nextTick()
    expect(slotItem.text()).toContain(SLIDE_VERIFY_SLOT_SUCCESS_TEXT)
    expect(slotItem.text()).toContain(SLIDE_VERIFY_SLOT_SUCCESS_ICON_TEXT)
  })

  it('重置按钮文案与旧页一致', async () => {
    const page = await mountPage()
    const resetButton = page.find('.page-slide-verify__reset .wd-button')
    expect(resetButton.exists()).toBe(true)
    expect(resetButton.text()).toContain('重置')
  })
})

describe('SlideVerify Demo 反馈文案', () => {
  it('成功/失败/重置复用旧中文 locale 文案', () => {
    const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() } as unknown as Parameters<typeof createSlideVerifyFeedback>[0]
    const feedback = createSlideVerifyFeedback(toast)
    feedback.handleSuccess()
    feedback.handleFail()
    feedback.showResetToast()
    expect(toast.success).toHaveBeenCalledWith(SLIDE_VERIFY_FEEDBACK.success)
    expect(toast.error).toHaveBeenCalledWith(SLIDE_VERIFY_FEEDBACK.fail)
    expect(toast.info).toHaveBeenCalledWith(SLIDE_VERIFY_FEEDBACK.reset)
    expect(SLIDE_VERIFY_FEEDBACK).toEqual({ success: '验证成功', fail: '验证失败，请重试', reset: '已重置' })
  })
})

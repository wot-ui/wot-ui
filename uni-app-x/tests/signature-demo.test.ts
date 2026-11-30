import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SignatureLandscape from '../components/signature-landscape/signature-landscape.vue'
import SignaturePage from '../pages/signature/index.uvue'
import LandscapePage from '../pages/signature/landscape.uvue'
import WdSignature from '../uni_modules/wot-ui-x/components/wd-signature/wd-signature.vue'
import { createHarness, fireTouch, flush, type Harness } from './signature-fixtures/signature-harness'

/**
 * Signature 两页 Demo 契约：旧页分组/文案/初值、自定义操作区、Popup、导出诊断、
 * 横屏舞台几何与触点反变换参数。jsdom 只能证明模板与状态映射；
 * 真实横屏旋转、原生 Canvas 触点与导出图片由 Codex 三端验收。
 */
enableAutoUnmount(afterEach)

type PageResizeEvent = { size: { windowWidth: number; windowHeight: number } }
const pageHooks = vi.hoisted(() => ({
  show: [] as (() => void)[],
  hide: [] as (() => void)[],
  unload: [] as (() => void)[],
  ready: [] as (() => void)[],
  resize: [] as ((event: PageResizeEvent) => void)[]
}))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback),
  onReady: (callback: () => void) => pageHooks.ready.push(callback),
  onResize: (callback: (event: PageResizeEvent) => void) => pageHooks.resize.push(callback)
}))

const PopupStub = defineComponent({
  name: 'wd-popup',
  props: {
    modelValue: { type: Boolean, default: false },
    position: { type: String, default: '' },
    closable: { type: Boolean, default: false },
    round: { type: Boolean, default: false },
    customStyle: { type: String, default: '' }
  },
  emits: ['update:modelValue', 'after-enter', 'before-leave'],
  setup(props, { slots }) {
    return () => (props.modelValue ? h('div', { class: 'popup-stub' }, slots.default?.()) : null)
  }
})

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

const pageGlobal = {
  components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub },
  stubs: { 'wd-popup': PopupStub }
}

let harness: Harness

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(1000)
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  pageHooks.ready.length = 0
  pageHooks.resize.length = 0
  harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 }, platform: 'web' })
  vi.stubGlobal('uni', harness.uni)
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function mountPage(component: unknown) {
  const wrapper = mount(component as never, { global: pageGlobal })
  await flush()
  return wrapper
}

function signatureWrappers(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdSignature)
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAll('.wd-button').find((item) => item.text().includes(text))
  if (!button) throw new Error(`找不到按钮：${text}`)
  return button
}

async function clickByText(wrapper: ReturnType<typeof mount>, text: string) {
  await buttonByText(wrapper, text).find('button').trigger('click')
  await flush()
}

function canvasOf(componentWrapper: ReturnType<typeof mount>) {
  return componentWrapper.find('canvas').element
}

function drawOn(componentWrapper: ReturnType<typeof mount>, from: [number, number], to: [number, number], time = 1000) {
  const element = canvasOf(componentWrapper)
  vi.setSystemTime(time)
  fireTouch(element, 'touchstart', [from])
  vi.setSystemTime(time + 16)
  fireTouch(element, 'touchmove', [to])
  fireTouch(element, 'touchend', [to])
}

describe('Signature 首页：旧页分组、文案与示例参数', () => {
  it('五个分组与旧页条目顺序一致（诊断组在最后）', async () => {
    const wrapper = await mountPage(SignaturePage)
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual([
      '组件类型',
      '组件变体',
      '组件样式',
      '特殊样式',
      'uni-app x 扩展与验证'
    ])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基础用法',
      '历史记录',
      '笔锋模式-基础',
      '笔锋模式-自定义',
      '笔锋模式 + 历史记录',
      '自定义按钮',
      '自定义画笔',
      '弹窗中使用',
      '横屏签名',
      '导出格式、质量与倍率',
      '禁用、事件与卸载重开',
      '多实例隔离'
    ])
  })

  it('基础用法与历史记录沿用旧页参数与提示文案', async () => {
    const wrapper = await mountPage(SignaturePage)
    const signatures = signatureWrappers(wrapper)
    expect(signatures[0].props('exportScale')).toBe(2)
    expect(signatures[0].props('backgroundColor')).toBe('#ffffff')
    expect(signatures[1].props('enableHistory')).toBe(true)
    expect(signatures[1].props('backgroundColor')).toBe('#f5f5f5')

    const texts = wrapper.findAll('.page-signature__tip-text').map((item) => item.text())
    expect(texts).toContain('快速书写产生细线条，慢速书写产生粗线条')
    expect(texts).toContain('结合历史记录，支持笔锋效果的撤销与恢复')

    const pressureSignatures = signatures.filter((item) => item.props('pressure') === true)
    expect(pressureSignatures.length).toBeGreaterThanOrEqual(3)
    expect(pressureSignatures.some((item) => item.props('height') === 300)).toBe(true)
    expect(pressureSignatures.some((item) => item.props('minWidth') === 1 && item.props('maxWidth') === 6)).toBe(true)
  })

  it('自定义操作区沿用旧页文案、初始禁用与 step=3', async () => {
    const wrapper = await mountPage(SignaturePage)
    const custom = signatureWrappers(wrapper).find((item) => item.props('step') === 3)
    expect(custom).toBeTruthy()
    expect(custom!.props('disabled')).toBe(true)
    expect(custom!.findAll('.wd-button').map((item) => item.text())).toEqual(['开始签名'])

    await clickByText(custom!, '开始签名')
    expect(custom!.props('disabled')).toBe(false)
    expect(custom!.findAll('.wd-button').map((item) => item.text())).toEqual(['撤回', '恢复', '清除', '确定'])

    drawOn(custom!, [0, 0], [30, 30], 1000)
    await flush()
    const labels = custom!.findAll('.wd-button')
    expect(labels[0].find('button').attributes('disabled')).toBeUndefined()

    await clickByText(custom!, '撤回')
    await flush()
    const afterRevoke = custom!.findAll('.wd-button')
    // 已撤销的笔迹存在时，恢复按钮可用；点击后撤回重新可用。
    expect(afterRevoke[1].find('button').attributes('disabled')).toBeUndefined()
    await clickByText(custom!, '恢复')
    await flush()
    expect(custom!.findAll('.wd-button')[0].find('button').attributes('disabled')).toBeUndefined()
  })

  it('自定义画笔沿用旧页颜色/宽度', async () => {
    const wrapper = await mountPage(SignaturePage)
    const customPen = signatureWrappers(wrapper).find((item) => item.props('penColor') === '#0083ff')
    expect(customPen).toBeTruthy()
    expect(customPen!.props('lineWidth')).toBe(4)
  })

  it('Popup：打开后挂载签名板，after-enter 调 init，确认后关闭并预览', async () => {
    const wrapper = await mountPage(SignaturePage)
    expect(wrapper.find('.popup-stub').exists()).toBe(false)

    const signatureCount = signatureWrappers(wrapper).length
    await clickByText(wrapper, '打开签名板')
    expect(wrapper.find('.popup-stub').exists()).toBe(true)
    const usesPageScroll = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
    expect(signatureWrappers(wrapper).length).toBe(signatureCount + (usesPageScroll ? 0 : 1))
    const popup = wrapper.findComponent(PopupStub)
    popup.vm.$emit('after-enter')
    await flush()

    const popupSignature = wrapper.find('.popup-stub').findComponent(WdSignature)
    expect(popupSignature.props('height')).toBe(300)
    expect(popupSignature.props('enableHistory')).toBe(true)
    expect(popupSignature.props('pressure')).toBe(true)

    drawOn(popupSignature, [0, 0], [20, 20], 2000)
    await flush()
    await clickByText(popupSignature, '确认')
    await flush(20)

    expect(popup.props('modelValue')).toBe(false)
    popup.vm.$emit('before-leave')
    await flush()
    // 关闭后的晚到入场事件不能重新创建隐藏画布。
    popup.vm.$emit('after-enter')
    await flush()
    expect(signatureWrappers(wrapper)).toHaveLength(signatureCount)
    expect((harness.uni.previewImage as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThanOrEqual(1)
  })

  it('横屏签名入口跳转注册页', async () => {
    const wrapper = await mountPage(SignaturePage)
    await clickByText(wrapper, '使用横屏签名')
    expect(harness.uni.navigateTo).toHaveBeenCalledWith({ url: '/pages/signature/landscape' })
  })

  it('导出诊断按钮真实切换 fileType/quality/exportScale 并显示结果', async () => {
    const wrapper = await mountPage(SignaturePage)
    const diagnostic = signatureWrappers(wrapper).find(
      (item) =>
        item.props('backgroundColor') === '#ffffff' &&
        item.props('fileType') === 'png' &&
        item.props('exportScale') === 1 &&
        item.props('height') === undefined
    )
    expect(diagnostic).toBeTruthy()
    expect(diagnostic!.props('quality')).toBe(1)
    expect(diagnostic!.props('exportScale')).toBe(1)

    await clickByText(wrapper, 'PNG')
    await clickByText(wrapper, '质量 1')
    await clickByText(wrapper, '倍率 1')
    expect(diagnostic!.props('fileType')).toBe('jpg')
    expect(diagnostic!.props('quality')).toBe(0.5)
    expect(diagnostic!.props('exportScale')).toBe(2)

    const confirmButton = diagnostic!.findAll('.wd-button')[1]
    await confirmButton.find('button').trigger('click')
    await flush(20)
    expect(wrapper.text()).toContain('success=true')
    // 倍率已切到 2：上报尺寸是逻辑尺寸 × exportScale。
    expect(wrapper.text()).toContain('600×300')
  })

  it('事件计数、禁用与卸载重开诊断可用', async () => {
    const wrapper = await mountPage(SignaturePage)
    const board = signatureWrappers(wrapper).find((item) => item.props('height') === 180)
    expect(board).toBeTruthy()

    drawOn(board!, [0, 0], [20, 20], 1000)
    await flush()
    expect(wrapper.text()).toContain('start 1 / signing 1 / end 1')

    await clickByText(wrapper, '禁用签名')
    drawOn(board!, [0, 30], [20, 50], 2000)
    await flush()
    expect(wrapper.text()).toContain('start 1 / signing 1 / end 1')

    const before = signatureWrappers(wrapper).length
    await clickByText(wrapper, '卸载实例')
    expect(signatureWrappers(wrapper).length).toBe(before - 1)
    await clickByText(wrapper, '重新挂载')
    expect(signatureWrappers(wrapper).length).toBe(before)

    await clickByText(wrapper, '清零事件计数')
    expect(wrapper.text()).toContain('start 0 / signing 0 / end 0')
  })

  it('多实例隔离：两个画布使用不同上下文', async () => {
    const wrapper = await mountPage(SignaturePage)
    const signatures = signatureWrappers(wrapper)
    const multi = signatures.slice(signatures.length - 2)
    drawOn(multi[0], [0, 0], [20, 20], 3000)
    await flush()
    const ids = multi.map((item) => item.find('canvas').attributes('id'))
    expect(ids[0]).not.toBe(ids[1])
  })

  it('页面对 Popup 滚动锁负责：真实 Popup 打开时锁定、关闭后释放', async () => {
    const wrapper = mount(SignaturePage, {
      global: { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }
    })
    await flush()
    const usesPageScroll = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
    const scrollState = () =>
      usesPageScroll ? wrapper.find('page-meta').attributes('page-style') : wrapper.find('.scroll-view-stub').attributes('data-direction')
    expect(scrollState()).toBe(usesPageScroll ? 'overflow:visible;' : 'vertical')

    await clickByText(wrapper, '打开签名板')
    await flush(12)
    expect(scrollState()).toBe(usesPageScroll ? 'overflow:hidden;' : 'none')

    const popup = wrapper.findComponent({ name: 'wd-popup' })
    popup.vm.$emit('update:modelValue', false)
    // 遮罩在离场动画完成前仍持有锁；推进动画时间后再断言释放。
    await vi.advanceTimersByTimeAsync(400)
    await flush(12)
    expect(scrollState()).toBe(usesPageScroll ? 'overflow:visible;' : 'vertical')

    pageHooks.show[0]?.()
    pageHooks.hide[0]?.()
  })
})

describe('横屏签名页', () => {
  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')('微信原生横屏使用渲染视口，并在过渡完成后更新画布', async () => {
    harness.uni.getWindowInfo = () => ({
      windowWidth: 390,
      windowHeight: 753,
      safeAreaInsets: { top: 47, bottom: 34, left: 0, right: 0 }
    })
    const createSelectorQuery = harness.uni.createSelectorQuery as () => object
    let viewportHeight = 346
    const viewportQuery = {
      boundingClientRect: () => viewportQuery,
      exec: (callback: (rects: unknown[]) => void) => callback([{ width: 844, height: viewportHeight }])
    }
    harness.uni.createSelectorQuery = () => Object.assign(createSelectorQuery(), { selectViewport: () => viewportQuery })
    const wrapper = await mountPage(LandscapePage)
    expect(signatureWrappers(wrapper)).toHaveLength(0)

    pageHooks.ready[0]()
    await flush()
    const stage = wrapper.find('.page-signature-landscape__stage')
    const signature = signatureWrappers(wrapper)[0]
    expect(stage.attributes('style')).toContain('left: 47px')
    expect(stage.attributes('style')).not.toContain('transform:')
    expect(signature.props('touchRotation')).toBeUndefined()
    expect(signature.props('width')).toBe(732)
    expect(signature.props('height')).toBe(157)

    viewportHeight = 390
    await vi.advanceTimersByTimeAsync(400)
    await flush()
    expect(signature.props('height')).toBe(201)
  })

  const isIosTest = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-ios'

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'app-harmony' && !isIosTest)('鸿蒙和 iPhone 用页面尺寸事件替换初始竖屏尺寸', async () => {
    harness.uni.getDeviceInfo = () => ({ deviceType: 'phone' })
    const wrapper = await mountPage(LandscapePage)
    pageHooks.ready[0]()
    await flush()
    expect(signatureWrappers(wrapper)).toHaveLength(0)

    pageHooks.resize[0]({ size: { windowWidth: 809, windowHeight: 366 } })
    await flush()
    const signature = signatureWrappers(wrapper)[0]
    expect(signature.props('width')).toBe(791)
    expect(signature.props('height')).toBe(258)
    expect(signature.props('touchRotation')).toBeUndefined()
  })

  it.skipIf(!isIosTest)('iPad 继续按窗口方向布局，不等待原生横屏事件', async () => {
    harness.uni.getDeviceInfo = () => ({ deviceType: 'pad' })
    const wrapper = await mountPage(LandscapePage)
    pageHooks.ready[0]()
    await flush()
    expect(signatureWrappers(wrapper)[0].props('touchRotation')).toMatchObject({ angle: -90 })
  })

  it('收到原生横屏窗口后按横屏安全区布局，并停止转换触点', async () => {
    const wrapper = await mountPage(SignatureLandscape)
    const signature = signatureWrappers(wrapper)[0]
    expect(signature.props('touchRotation')).toMatchObject({ angle: -90 })

    harness.uni.getWindowInfo = () => ({
      windowWidth: 852,
      windowHeight: 393,
      pixelRatio: 3,
      safeAreaInsets: { left: 59, right: 24, top: 0, bottom: 21 }
    })
    harness.state.resizeHandlers.forEach((handler) => handler())
    await flush()

    const style = wrapper.find('.page-signature-landscape__stage').attributes('style')
    expect(style).toContain('left: 59px')
    expect(style).toContain('width: 769px')
    expect(style).toContain('height: 372px')
    expect(style).not.toContain('transform:')
    expect(signature.props('touchRotation')).toBeUndefined()
    expect(signature.props('width')).toBe(751)
    expect(signature.props('height')).toBe(264)
  })

  it('旋转后的画布及操作区避开安全区，并同步调整触点中心', async () => {
    harness.uni.getWindowInfo = () => ({ windowWidth: 393, windowHeight: 852, pixelRatio: 3, safeAreaInsets: { top: 59, bottom: 34 } })
    const wrapper = await mountPage(SignatureLandscape)
    const signature = signatureWrappers(wrapper)[0]
    expect(signature.props('width')).toBe(711)
    expect(signature.props('touchRotation')).toMatchObject({ pivotX: 196.5, pivotY: 438.5, originX: 330.5 })
    // 旋转后舞台上下界为 59 和 818，按钮不会落入状态栏或底部手势区。
    expect(wrapper.find('.page-signature-landscape__stage').attributes('style')).toContain('top: 242px')
  })

  it('按窗口生成横屏舞台并旋转 -90°，画布尺寸与旧页一致（宽减 48、高减 48 的等效换算）', async () => {
    const wrapper = await mountPage(SignatureLandscape)
    const stage = wrapper.find('.page-signature-landscape__stage')
    expect(stage.exists()).toBe(true)
    const style = stage.attributes('style')
    expect(style).toContain('width: 812px')
    expect(style).toContain('height: 375px')
    expect(style).toContain('rotate(-90deg)')
    expect(style).toContain('transform-origin: center')

    const signature = signatureWrappers(wrapper)[0]
    expect(signature.props('width')).toBe(764)
    expect(signature.props('height')).toBe(267)
    expect(signature.props('enableHistory')).toBe(true)
    expect(signature.props('pressure')).toBe(true)
    expect(signature.props('backgroundColor')).toBe('#f5f5f5')

    expect(signature.find('canvas').attributes('style')).toContain('width: 764px')
    expect(signature.find('canvas').attributes('style')).toContain('height: 267px')

    // 舞台中心即旋转不动点；origin 是舞台中心在画布本地坐标系中的位置（含 48/52 偏移与 1px 边框）。
    expect(signature.props('touchRotation')).toEqual({
      angle: -90,
      pivotX: 187.5,
      pivotY: 406,
      originX: 357,
      originY: 134.5
    })
  })

  it('横屏触点按实际 pivot/origin 反算为画布本地坐标', async () => {
    const wrapper = await mountPage(SignatureLandscape)
    const signature = signatureWrappers(wrapper)[0]
    const element = canvasOf(signature)

    // 笔锋模式至少需要 3 个点才会成形；这里按旋转公式换算出屏幕点：本地 (100,50)/(110,50)/(120,50)。
    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[103, 663]])
    vi.setSystemTime(1016)
    fireTouch(element, 'touchmove', [[103, 653]])
    vi.setSystemTime(1032)
    fireTouch(element, 'touchmove', [[103, 643]])
    fireTouch(element, 'touchend', [[103, 643]])
    await flush()

    const context = harness.state.contexts[harness.state.contexts.length - 1]
    const curve = context.ops.find((op) => op.type === 'quadraticCurveTo') as unknown as { cpx: number; cpy: number; x: number; y: number }
    expect(curve).toBeTruthy()
    expect(curve.cpx).toBeCloseTo(110)
    expect(curve.cpy).toBeCloseTo(50)
    expect(curve.x).toBeCloseTo(112.3)
    expect(curve.y).toBeCloseTo(50)
    const start = context.ops.find((op) => op.type === 'moveTo') as unknown as { x: number; y: number }
    expect(start.x).toBeCloseTo(107.7)
    expect(start.y).toBeCloseTo(50)
  })

  it('工具条提供返回与状态；返回失败时回到签名首页', async () => {
    const wrapper = await mountPage(SignatureLandscape)
    expect(wrapper.text()).toContain('横屏签名')
    expect(wrapper.text()).toContain('返回')

    const navigateBack = harness.uni.navigateBack as ReturnType<typeof vi.fn>
    navigateBack.mockImplementationOnce((options: { fail?: () => void }) => options.fail?.())
    await clickByText(wrapper, '返回')
    expect(navigateBack).toHaveBeenCalledWith(expect.objectContaining({ delta: 1 }))
    expect(harness.uni.redirectTo).toHaveBeenCalledWith({ url: '/pages/signature/index' })
  })

  it('完成导出后更新状态并预览；清除更新状态', async () => {
    const wrapper = await mountPage(SignatureLandscape)
    const signature = signatureWrappers(wrapper)[0]
    drawOn(signature, [103, 663], [103, 643], 1000)
    await flush()

    await clickByText(signature, '完成')
    await flush(20)
    expect(wrapper.text()).toContain('已导出 764×267')
    expect((harness.uni.previewImage as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)

    await clickByText(signature, '清除')
    expect(wrapper.text()).toContain('已清除')
  })

  it('画布卸载时退订窗口监听', async () => {
    const wrapper = await mountPage(SignatureLandscape)
    // 页面与内部签名板各自订阅窗口变化，卸载后都必须退订。
    expect(harness.state.resizeHandlers).toHaveLength(2)
    wrapper.unmount()
    expect(harness.state.resizeHandlers).toHaveLength(0)
  })
})

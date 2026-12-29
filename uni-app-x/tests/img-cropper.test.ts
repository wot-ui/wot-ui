import type { CapturedExportRequest } from './img-cropper-fixtures/harness'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import WdImgCropper from '../uni_modules/wot-ui-x/components/wd-img-cropper/wd-img-cropper.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import type { ImgCropperErrorPayload, ImgCropperResult } from '../uni_modules/wot-ui-x/components/wd-img-cropper/types'
import {
  createCoordinateSource,
  createHarness,
  createJpegBytes,
  decodePngDataUrl,
  expectedSourcePixel,
  flush,
  fireTouch,
  fromBase64,
  readPixel,
  registerSource,
  encodePng,
  toBase64,
  type Harness,
  type HarnessOptions
} from './img-cropper-fixtures/harness'

/**
 * wd-img-cropper 组件契约：初始布局、手势/旋转/重置、确认与失败、格式与尺寸、
 * 迟到回调与卸载清理、App/微信导出路径。
 *
 * 像素断言来自夹具的真实光栅化 + PNG 编解码，仍不代表 Vapor/原生 Canvas/真机；
 * 三端真实手势、编码质量与文件可打开性由 Codex 验收。
 */
enableAutoUnmount(afterEach)

const SRC = 'test://coordinate-240x160'
const NATURAL = { width: 240, height: 160 }
const WINDOW = { width: 200, height: 300 }
const isAndroidTest = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'

let harness: Harness

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  registerSource(SRC, createCoordinateSource(NATURAL.width, NATURAL.height))
  registerSource('test://coordinate-120x60', createCoordinateSource(120, 60))
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function mountCropper(props: Record<string, unknown> = {}, options: HarnessOptions = {}) {
  harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'web', ...options })
  vi.stubGlobal('uni', harness.uni)
  const wrapper = mount(WdImgCropper, { props: { modelValue: true, imgSrc: SRC, ...props } as never, attachTo: document.body })
  await flush()
  return wrapper
}

it('层级保持 Number 转换与各层独立回退，空字符串和空白仍为 0', async () => {
  harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'web' })
  vi.stubGlobal('uni', harness.uni)
  const themeVars = ref({ imgCropperZIndex: '1', imgCropperCutZIndex: '9', imgCropperImgZIndex: '2', imgCropperFooterZIndex: '10' })
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(WdConfigProvider, { themeVars: themeVars.value }, () => h(WdImgCropper, { modelValue: true, imgSrc: SRC }))
    }),
    { attachTo: document.body }
  )
  const cases = [
    ['12', ['12', '12', '12', '12']],
    ['0', ['0', '0', '0', '0']],
    ['', ['0', '0', '0', '0']],
    ['  ', ['0', '0', '0', '0']],
    ['-2', ['-2', '-2', '-2', '-2']],
    ['1.5', ['1.5', '1.5', '1.5', '1.5']],
    ['0x10', ['16', '16', '16', '16']],
    ['12px', ['1', '9', '2', '10']],
    ['Infinity', ['1', '9', '2', '10']],
    ['invalid', ['1', '9', '2', '10']]
  ] as const
  for (const [input, expected] of cases) {
    themeVars.value = { imgCropperZIndex: input, imgCropperCutZIndex: input, imgCropperImgZIndex: input, imgCropperFooterZIndex: input }
    await flush()
    const selectors = ['.wd-img-cropper', '.wd-img-cropper__cut', '.wd-img-cropper__img', '.wd-img-cropper__footer']
    for (const [index, selector] of selectors.entries()) {
      expect((wrapper.get(selector).element as HTMLElement).style.zIndex, `${input}/${selector}`).toBe(expected[index])
    }
    // 画布未声明内联层级；四层主题覆盖不改变这一点。
    expect((wrapper.get('.wd-img-cropper__canvas').element as HTMLElement).style.zIndex).toBe('')
  }
})

function numberFrom(style: string, pattern: RegExp): number {
  const matched = style.match(pattern)
  return matched ? Number(matched[1]) : Number.NaN
}

interface VisibleImageState {
  width: number
  height: number
  translateX: number
  translateY: number
  scale: number
  angle: number
  transition: number
  left: number
  top: number
}

function readImageState(wrapper: ReturnType<typeof mount>): VisibleImageState {
  const style = wrapper.find('.wd-img-cropper__img').attributes('style') || ''
  const width = numberFrom(style, /width:\s*(-?[\d.]+)px/)
  const height = numberFrom(style, /height:\s*(-?[\d.]+)px/)
  const translateX = numberFrom(style, /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/)
  const translateY = numberFrom(style, /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/)
  const scale = numberFrom(style, /scale\((-?[\d.]+)\)/)
  const angle = numberFrom(style, /rotate\((-?[\d.]+)deg\)/)
  const transition = numberFrom(style, /transition-duration:\s*(-?[\d.]+)ms/)
  const translateMatched = style.match(/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/)
  const tx = translateMatched ? Number(translateMatched[1]) : translateX
  const ty = translateMatched ? Number(translateMatched[2]) : translateY
  return {
    width,
    height,
    translateX: tx,
    translateY: ty,
    scale,
    angle,
    transition,
    // 可见图中心 = 图片左上角 translate + 半个盒子；旧版 imgLeft/imgTop 即中心点。
    left: tx + width / 2,
    top: ty + height / 2
  }
}

interface CutState {
  width: number
  height: number
  left: number
  top: number
}

function readCut(wrapper: ReturnType<typeof mount>): CutState {
  const bodyStyle = wrapper.find('.wd-img-cropper__cut-body').attributes('style') || ''
  const width = numberFrom(bodyStyle, /width:\s*(-?[\d.]+)px/)
  const height = numberFrom(bodyStyle, /height:\s*(-?[\d.]+)px/)
  const topOverlay = wrapper.findAll('.wd-img-cropper__cut > .wd-img-cropper__overlay')[0]
  const leftOverlay = wrapper.findAll('.wd-img-cropper__cut-middle > .wd-img-cropper__overlay')[0]
  const top = topOverlay ? numberFrom(topOverlay.attributes('style') || '', /height:\s*(-?[\d.]+)px/) : Number.NaN
  const left = leftOverlay ? numberFrom(leftOverlay.attributes('style') || '', /width:\s*(-?[\d.]+)px/) : Number.NaN
  return { width, height, left, top }
}

async function clickConfirm(wrapper: ReturnType<typeof mount>) {
  const button = wrapper.find('.wd-img-cropper__footer .wd-button__native')
  await button.trigger('click')
  await flush()
}

async function clickCancel(wrapper: ReturnType<typeof mount>) {
  await wrapper.find('.wd-img-cropper__cancel').trigger('click')
  await flush()
}

function confirmResults(wrapper: ReturnType<typeof mount>): ImgCropperResult[] {
  return (wrapper.emitted('confirm') ?? []).map((args) => args[0] as ImgCropperResult)
}

function errorPayloads(wrapper: ReturnType<typeof mount>): ImgCropperErrorPayload[] {
  return (wrapper.emitted('error') ?? []).map((args) => args[0] as ImgCropperErrorPayload)
}

function imageElement(wrapper: ReturnType<typeof mount>): Element {
  return wrapper.find('.wd-img-cropper__img').element
}

/** 导出 PNG 后按真实像素反推：R/G 应编码源图坐标。 */
function assertExportContent(wrapper: ReturnType<typeof mount>, result: ImgCropperResult) {
  const dataUrl = result.tempFilePath.startsWith('data:')
    ? result.tempFilePath
    : `data:image/png;base64,${harness.state.files.files.get(result.tempFilePath) as string}`
  const decoded = decodePngDataUrl(dataUrl)
  const visible = readImageState(wrapper)
  const cut = readCut(wrapper)
  const samples: [number, number][] = [
    [0.2, 0.2],
    [0.2, 0.8],
    [0.8, 0.2],
    [0.8, 0.8],
    [0.5, 0.5]
  ]
  for (const [ratioX, ratioY] of samples) {
    const capture = { x: Math.floor(decoded.width * ratioX), y: Math.floor(decoded.height * ratioY) }
    const expected = expectedSourcePixel({
      capture,
      canvasSize: { width: decoded.width, height: decoded.height },
      cut,
      box: { width: visible.width, height: visible.height },
      scale: visible.scale,
      angle: visible.angle,
      left: visible.left,
      top: visible.top,
      source: NATURAL
    })
    const pixel = readPixel(decoded, capture.x, capture.y)
    const expectedR = Math.round((255 * expected.x) / Math.max(1, NATURAL.width - 1))
    const expectedG = Math.round((255 * expected.y) / Math.max(1, NATURAL.height - 1))
    // 最近邻采样允许落到相邻源像素。
    expect(Math.abs(pixel[0] - expectedR)).toBeLessThanOrEqual(8)
    expect(Math.abs(pixel[1] - expectedG)).toBeLessThanOrEqual(8)
    expect(pixel[2]).toBe(64)
    expect(pixel[3]).toBe(255)
  }
  return decoded
}

describe('渲染与基础 API', () => {
  it('modelValue 控制显示，默认文案为取消/完成，根节点带自定义类与样式', async () => {
    const wrapper = await mountCropper({ modelValue: false, customClass: 'my-cropper', customStyle: 'background:red;' })
    expect(wrapper.find('.wd-img-cropper').exists()).toBe(false)

    await wrapper.setProps({ modelValue: true })
    await flush()
    const root = wrapper.find('.wd-img-cropper')
    expect(root.exists()).toBe(true)
    expect(root.classes()).toContain('my-cropper')
    expect(root.attributes('style')).toContain('background: red;')
    expect(root.attributes('style')).toContain('z-index: 1;')
    expect(root.attributes('style')).toContain(`width: ${WINDOW.width}px;`)
    expect(root.attributes('style')).toContain(`height: ${WINDOW.height}px;`)
    expect(wrapper.find('.wd-img-cropper__cancel-text').text()).toBe('取消')
    expect(wrapper.find('.wd-img-cropper__footer .wd-button__text').text()).toBe('完成')
    expect(wrapper.find('canvas').exists()).toBe(true)
  })

  it('自定义按钮文案；空串回退默认值（旧版 || 语义）', async () => {
    const wrapper = await mountCropper({ cancelButtonText: '返回', confirmButtonText: '确定' })
    expect(wrapper.find('.wd-img-cropper__cancel-text').text()).toBe('返回')
    expect(wrapper.find('.wd-img-cropper__footer .wd-button__text').text()).toBe('确定')

    await wrapper.setProps({ cancelButtonText: '', confirmButtonText: '' })
    await flush()
    expect(wrapper.find('.wd-img-cropper__cancel-text').text()).toBe('取消')
    expect(wrapper.find('.wd-img-cropper__footer .wd-button__text').text()).toBe('完成')
  })

  it('多实例使用不同的 canvas id，互不共享上下文', async () => {
    harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const first = mount(WdImgCropper, { props: { modelValue: true, imgSrc: SRC } as never, attachTo: document.body })
    const second = mount(WdImgCropper, { props: { modelValue: true, imgSrc: SRC } as never, attachTo: document.body })
    await flush()
    const ids = harness.state.acquireCalls.map((call) => call.id)
    expect(ids.length).toBe(2)
    expect(new Set(ids).size).toBe(2)
    expect(first.find('canvas').attributes('id')).not.toBe(second.find('canvas').attributes('id'))

    await first.find('.wd-img-cropper__footer .wd-button__native').trigger('click')
    await flush()
    expect(first.emitted('confirm')).toHaveLength(1)
    expect(second.emitted('confirm')).toBeFalsy()
  })

  it('默认 1:1 裁剪框：200×300 视口得到 160×160，left 20/top 47.5', async () => {
    const wrapper = await mountCropper()
    const cut = readCut(wrapper)
    expect(cut.width).toBeCloseTo(160)
    expect(cut.height).toBeCloseTo(160)
    expect(cut.left).toBeCloseTo(20)
    expect(cut.top).toBeCloseTo(47.5)
  })

  it('3:2 裁剪框保持比例，导出画布 CSS 尺寸按 DPR 预除', async () => {
    const wrapper = await mountCropper({ aspectRatio: '3:2' }, { pixelRatio: 2 })
    const cut = readCut(wrapper)
    expect(cut.width / cut.height).toBeCloseTo(1.5)
    const canvasStyle = wrapper.find('canvas').attributes('style') || ''
    const cssWidth = numberFrom(canvasStyle, /width:\s*(-?[\d.]+)px/)
    const cssHeight = numberFrom(canvasStyle, /height:\s*(-?[\d.]+)px/)
    expect(cssWidth * 2).toBeCloseTo(Math.round(cut.width * 2))
    expect(cssHeight * 2).toBeCloseTo(Math.round(cut.height * 2))
  })

  it('禁用旋转时不渲染旋转按钮，setRotate 也不生效', async () => {
    const wrapper = await mountCropper({ disabledRotate: true })
    expect(wrapper.find('.wd-img-cropper__rotate').exists()).toBe(false)
    const before = readImageState(wrapper)
    ;(wrapper.vm as unknown as { setRotate: (angle: number) => void }).setRotate(90)
    await flush()
    expect(readImageState(wrapper).angle).toBe(before.angle)
  })
})

describe('初始尺寸与单位', () => {
  it('不设尺寸时按裁剪框锁边，初始缩放为 1', async () => {
    const wrapper = await mountCropper()
    const state = readImageState(wrapper)
    expect(state.width).toBeCloseTo(240)
    expect(state.height).toBeCloseTo(160)
    expect(state.scale).toBe(1)
    expect(state.left).toBeCloseTo(100)
    expect(state.top).toBeCloseTo(127.5)
  })

  it('imgWidth 支持 number / 300 / 300px / 50%', async () => {
    const cases: [Record<string, unknown>, number][] = [
      [{ imgWidth: 300 }, 300],
      [{ imgWidth: '300' }, 300],
      [{ imgWidth: '300px' }, 300],
      [{ imgWidth: '50%' }, 100]
    ]
    for (const [props, expectedWidth] of cases) {
      const wrapper = await mountCropper(props)
      expect(readImageState(wrapper).width).toBeCloseTo(expectedWidth)
      await wrapper.setProps({ modelValue: false })
    }
  })

  it('imgHeight 按高度与原始比例推宽度', async () => {
    const wrapper = await mountCropper({ imgHeight: '50%' })
    const state = readImageState(wrapper)
    expect(state.height).toBeCloseTo(150)
    expect(state.width).toBeCloseTo(225)
  })

  it('非法 imgWidth/imgHeight 不产生 NaN，回退锁边', async () => {
    const wrapper = await mountCropper({ imgWidth: 'abc', imgHeight: 'oops' })
    const state = readImageState(wrapper)
    expect(Number.isFinite(state.width)).toBe(true)
    expect(Number.isFinite(state.height)).toBe(true)
    expect(state.width).toBeCloseTo(240)
    expect(state.height).toBeCloseTo(160)
  })
})

describe('手势', () => {
  it('单指拖动被夹在覆盖区间内', async () => {
    const wrapper = await mountCropper()
    const element = imageElement(wrapper)
    const initial = readImageState(wrapper)
    fireTouch(element, 'touchstart', [[initial.left, initial.top]])
    fireTouch(element, 'touchmove', [[initial.left + 500, initial.top]])
    await flush()
    fireTouch(element, 'touchend', [])
    await flush()
    const moved = readImageState(wrapper)
    // 图片盒子 240 宽、裁剪框 160：中心最大为 cut.left + 120 = 140。
    expect(moved.left).toBeCloseTo(140)
    // 高度方向没有移动
    expect(moved.top).toBeCloseTo(initial.top)
  })

  it('双指缩放按手势起始距离计算，并受 maxScale / 覆盖下限约束', async () => {
    const wrapper = await mountCropper()
    const element = imageElement(wrapper)
    const center = readImageState(wrapper)
    fireTouch(element, 'touchstart', [
      [center.left - 20, center.top],
      [center.left + 20, center.top]
    ])
    fireTouch(element, 'touchmove', [
      [center.left - 40, center.top],
      [center.left + 40, center.top]
    ])
    await flush()
    expect(readImageState(wrapper).scale).toBeCloseTo(2)

    fireTouch(element, 'touchmove', [
      [center.left - 100, center.top],
      [center.left + 100, center.top]
    ])
    await flush()
    expect(readImageState(wrapper).scale).toBe(3)

    fireTouch(element, 'touchmove', [
      [center.left - 10, center.top],
      [center.left + 10, center.top]
    ])
    await flush()
    expect(readImageState(wrapper).scale).toBe(1)
    fireTouch(element, 'touchend', [])
  })

  it('双指抬起到单指时重新锚定，不产生位置跳变', async () => {
    const wrapper = await mountCropper()
    const element = imageElement(wrapper)
    const center = readImageState(wrapper)
    fireTouch(element, 'touchstart', [
      [center.left - 20, center.top],
      [center.left + 20, center.top]
    ])
    fireTouch(element, 'touchend', [[center.left, center.top]])
    await flush()
    const afterLift = readImageState(wrapper)
    fireTouch(element, 'touchmove', [[center.left + 10, center.top]])
    await flush()
    const moved = readImageState(wrapper)
    expect(moved.left - afterLift.left).toBeCloseTo(10)
  })

  it('touchcancel 结束手势并取消遮罩高亮', async () => {
    const wrapper = await mountCropper()
    const element = imageElement(wrapper)
    const overlay = wrapper.findAll('.wd-img-cropper__cut-middle > .wd-img-cropper__overlay')[0]
    expect(overlay.attributes('style')).toContain('rgba(0, 0, 0, 0.85)')
    fireTouch(element, 'touchstart', [[100, 127.5]])
    await flush()
    expect(overlay.attributes('style')).toContain('transparent')
    fireTouch(element, 'touchcancel', [])
    await flush()
    expect(overlay.attributes('style')).toContain('rgba(0, 0, 0, 0.85)')
  })
})

describe('旋转与重置', () => {
  it('旋转按钮逆时针 90 度；setRotate 非整直角按最近 90 度取整', async () => {
    const wrapper = await mountCropper()
    await wrapper.find('.wd-img-cropper__rotate').trigger('click')
    await flush()
    expect(readImageState(wrapper).angle).toBe(-90)
    ;(wrapper.vm as unknown as { setRotate: (angle: number) => void }).setRotate(100)
    await flush()
    expect(readImageState(wrapper).angle).toBe(90)
    ;(wrapper.vm as unknown as { setRotate: (angle: number) => void }).setRotate(225)
    await flush()
    expect(readImageState(wrapper).angle).toBe(270)
  })

  it('setRotate(0) 与非法角度不改变状态（旧版 !angle 提前返回）', async () => {
    const wrapper = await mountCropper()
    const api = wrapper.vm as unknown as { setRotate: (angle: number) => void }
    api.setRotate(90)
    await flush()
    api.setRotate(0)
    await flush()
    expect(readImageState(wrapper).angle).toBe(90)
    api.setRotate(Number.NaN)
    await flush()
    expect(readImageState(wrapper).angle).toBe(90)
  })

  it('旋转后按互换后的尺寸重新覆盖裁剪框', async () => {
    const wrapper = await mountCropper()
    const api = wrapper.vm as unknown as { setRotate: (angle: number) => void }
    api.setRotate(90)
    await flush()
    const state = readImageState(wrapper)
    // 旋转后轴对齐盒子 160×240，覆盖 160×160 只需 scale 1。
    expect(state.scale).toBe(1)
    expect(state.angle).toBe(90)
  })

  it('resetImg 恢复缩放、角度与位置', async () => {
    const wrapper = await mountCropper()
    const element = imageElement(wrapper)
    const initial = readImageState(wrapper)
    fireTouch(element, 'touchstart', [[initial.left, initial.top]])
    fireTouch(element, 'touchmove', [[initial.left + 60, initial.top + 30]])
    fireTouch(element, 'touchend', [])
    ;(wrapper.vm as unknown as { setRotate: (angle: number) => void }).setRotate(90)
    await flush()
    ;(wrapper.vm as unknown as { resetImg: () => void }).resetImg()
    await flush()
    const reset = readImageState(wrapper)
    expect(reset.scale).toBe(1)
    expect(reset.angle).toBe(0)
    expect(reset.left).toBeCloseTo(100)
    expect(reset.top).toBeCloseTo(127.5)
  })

  it('revertIsAnimation 同时接受 boolean 与 { value }，300ms 后自动关闭', async () => {
    const wrapper = await mountCropper()
    const api = wrapper.vm as unknown as { revertIsAnimation: (value: boolean | { value: boolean }) => void }
    api.revertIsAnimation({ value: true })
    await flush()
    expect(readImageState(wrapper).transition).toBe(300)
    vi.advanceTimersByTime(300)
    await flush()
    expect(readImageState(wrapper).transition).toBe(0)

    api.revertIsAnimation(true)
    await flush()
    expect(readImageState(wrapper).transition).toBe(300)
    api.revertIsAnimation(false)
    await flush()
    expect(readImageState(wrapper).transition).toBe(0)
  })
})

describe('加载事件', () => {
  it('图片 load 触发 imgloaded，并回传平台事件', async () => {
    const wrapper = await mountCropper()
    const element = imageElement(wrapper)
    const event = new Event('load', { bubbles: true })
    Object.assign(event, { detail: { width: NATURAL.width, height: NATURAL.height } })
    element.dispatchEvent(event)
    await flush()
    expect(wrapper.emitted('imgloaded')).toBeTruthy()
    expect((wrapper.emitted('imgloaded') as unknown[][])[0][0]).toMatchObject({ detail: { width: NATURAL.width, height: NATURAL.height } })
  })

  it('图片 error 触发 imgloaderror；getImageInfo 失败也触发一次 {src}', async () => {
    const wrapper = await mountCropper({}, { getImageInfo: 'fail' })
    expect(wrapper.emitted('imgloaderror')).toBeTruthy()
    const first = (wrapper.emitted('imgloaderror') as unknown[][])[0][0]
    expect(first).toMatchObject({ src: SRC })

    await wrapper.find('.wd-img-cropper__img').trigger('error', { detail: { errMsg: 'decode failed' } })
    expect((wrapper.emitted('imgloaderror') as unknown[][]).length).toBe(2)
  })

  it('快速换图时旧图的迟到尺寸不会覆盖新图', async () => {
    harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = mount(WdImgCropper, { props: { modelValue: true, imgSrc: SRC } as never, attachTo: document.body })
    // 首张图的 getImageInfo 仍在微任务队列里时立刻换图。
    await wrapper.setProps({ imgSrc: 'test://coordinate-120x60' })
    await flush()
    const state = readImageState(wrapper)
    // 120×60 比例 2:1，锁边后盒子 160 高、320 宽；旧图 240×160 只会得到 240 宽。
    expect(state.width).toBeCloseTo(320)
    expect(state.height).toBeCloseTo(160)
    expect(wrapper.emitted('imgloaderror')).toBeFalsy()
  })
})

describe('确认裁剪与导出', () => {
  it('Web：confirm 上报真实 PNG 尺寸，随后关闭；可见图与导出图像素一致', async () => {
    const wrapper = await mountCropper()
    const cut = readCut(wrapper)
    await clickConfirm(wrapper)

    const results = confirmResults(wrapper)
    expect(results).toHaveLength(1)
    expect(results[0].tempFilePath.startsWith('data:image/png;base64,')).toBe(true)
    expect(results[0].width).toBe(Math.round(cut.width * 2))
    expect(results[0].height).toBe(Math.round(cut.height * 2))
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(wrapper.emitted('error')).toBeFalsy()
    assertExportContent(wrapper, results[0])
  })

  it('优先用 getImageInfo 返回的本地路径加载 canvas 图片（网络图缓存路径场景）', async () => {
    const cachedPath = 'test://cached-local'
    registerSource(cachedPath, createCoordinateSource(NATURAL.width, NATURAL.height))
    const wrapper = await mountCropper({}, { imageInfoPath: cachedPath })
    await clickConfirm(wrapper)
    const result = confirmResults(wrapper)[0]
    expect(harness.state.contexts[0].ops.some((op) => op.type === 'drawImage' && op.src === cachedPath)).toBe(true)
    assertExportContent(wrapper, result)
  })

  it('旋转 90 度后导出内容随之旋转，且 confirm 尺寸不变', async () => {
    const wrapper = await mountCropper()
    const cut = readCut(wrapper)
    const before = await (async () => {
      await clickConfirm(wrapper)
      return confirmResults(wrapper)[0]
    })()
    ;(wrapper.vm as unknown as { setRotate: (angle: number) => void }).setRotate(90)
    await flush()
    await clickConfirm(wrapper)
    const rotated = confirmResults(wrapper).at(-1) as ImgCropperResult
    expect(rotated.width).toBe(before.width)
    expect(rotated.height).toBe(before.height)
    assertExportContent(wrapper, rotated)

    // 与未旋转导出在相同像素位置的颜色不同（证明内容真的旋转了）。
    const plain = decodePngDataUrl(before.tempFilePath)
    const turned = decodePngDataUrl(rotated.tempFilePath)
    const plainCorner = readPixel(plain, Math.floor(plain.width * 0.2), Math.floor(plain.height * 0.2))
    const turnedCorner = readPixel(turned, Math.floor(turned.width * 0.2), Math.floor(turned.height * 0.2))
    expect(plainCorner).not.toEqual(turnedCorner)
    expect(cut.width).toBeCloseTo(160)
  })

  it('连续两次确认不会累计旋转（save/restore 生效）', async () => {
    const wrapper = await mountCropper()
    ;(wrapper.vm as unknown as { setRotate: (angle: number) => void }).setRotate(90)
    await flush()
    await clickConfirm(wrapper)
    const first = confirmResults(wrapper)[0]
    // 测试只监听 props，不自动把 update:modelValue 写回；组件仍保持打开状态。
    await clickConfirm(wrapper)
    const second = confirmResults(wrapper)[1]
    expect(second.tempFilePath).toBe(first.tempFilePath)
  })

  it('导出进行中重复点击确认被忽略（微信临时文件挂起）', async () => {
    const pending: { current?: CapturedExportRequest } = {}
    const wrapper = await mountCropper(
      {},
      {
        platform: 'mp-weixin',
        canvasToTempFilePath: 'hang'
      }
    )
    harness.uni.canvasToTempFilePath = (request: CapturedExportRequest) => {
      pending.current = request
    }
    await clickConfirm(wrapper)
    await clickConfirm(wrapper)
    expect(harness.state.toTempFileCalls.length + (pending.current ? 1 : 0)).toBe(1)

    const request = pending.current
    if (!request) throw new Error('Expected captured export request')
    const width = Number(request.destWidth)
    const height = Number(request.destHeight)
    const path = '/tmp/hung.png'
    harness.state.files.files.set(path, Buffer.from('not-a-png').toString('base64'))
    request.success?.({ tempFilePath: path })
    await flush()
    // 临时文件不是有效 PNG：失败关闭，不产生 confirm。
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('file-invalid')
    expect(width).toBe(320)
    expect(height).toBe(320)
  })

  it('取消按钮依次触发 cancel 与 update:modelValue，不触发 confirm', async () => {
    const wrapper = await mountCropper()
    await clickCancel(wrapper)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(wrapper.emitted('confirm')).toBeFalsy()
    expect(harness.state.contexts).toHaveLength(1)
  })

  it('fileType=jpg 时请求 image/jpeg 并透传 quality；PNG 忽略质量但仍按 PNG 编码', async () => {
    const wrapper = await mountCropper({ fileType: 'jpeg', quality: 0.7 })
    await clickConfirm(wrapper)
    const result = confirmResults(wrapper)[0]
    expect(result.tempFilePath.startsWith('data:image/jpeg;base64,')).toBe(true)
    const element = harness.state.elements[0]
    expect(element.calls.at(-1)).toMatchObject({ type: 'image/jpeg', quality: 0.7 })
  })

  it('请求 JPEG 但平台只返回 PNG 时明确失败，不产生 confirm', async () => {
    const wrapper = await mountCropper({ fileType: 'jpg' }, { toDataUrlMode: 'png-always' })
    await clickConfirm(wrapper)
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('format-mismatch')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('toDataURL 返回空/抛错时关闭并上报 error', async () => {
    const empty = await mountCropper({}, { toDataUrlMode: 'empty' })
    await clickConfirm(empty)
    expect(errorPayloads(empty).at(-1)?.code).toBe('empty-image')
    expect(confirmResults(empty)).toHaveLength(0)
    await empty.setProps({ modelValue: false })

    const throwing = await mountCropper({}, { toDataUrlMode: 'throw' })
    await clickConfirm(throwing)
    expect(errorPayloads(throwing).at(-1)?.code).toBe('invalid-image')
    expect(confirmResults(throwing)).toHaveLength(0)
  })

  it('图片尺寸未就绪时确认立即失败并关闭，不导出错图', async () => {
    const wrapper = await mountCropper({}, { getImageInfo: 'hang' })
    await clickConfirm(wrapper)
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('image-not-ready')
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('Canvas 节点获取失败时不挂起：error 后关闭', async () => {
    const wrapper = await mountCropper({}, { acquire: 'fail' })
    await clickConfirm(wrapper)
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('canvas-unavailable')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(confirmResults(wrapper)).toHaveLength(0)
  })

  it('Canvas 上下文超时后重试一次并明确失败，不永久等待', async () => {
    const wrapper = await mountCropper({}, { acquire: 'hang' })
    await wrapper.find('.wd-img-cropper__footer .wd-button__native').trigger('click')
    await vi.advanceTimersByTime(1000)
    await flush()
    await vi.advanceTimersByTime(1000)
    await flush()
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('canvas-unavailable')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('导出图片加载超时会失败关闭，不会永远卡住', async () => {
    const wrapper = await mountCropper({}, { imageLoad: 'hang' })
    await wrapper.find('.wd-img-cropper__footer .wd-button__native').trigger('click')
    await flush()
    await vi.advanceTimersByTime(10000)
    await flush()
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('image-load-failed')
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('微信临时文件导出超时会失败关闭', async () => {
    const wrapper = await mountCropper({}, { platform: 'mp-weixin', canvasToTempFilePath: 'hang' })
    await wrapper.find('.wd-img-cropper__footer .wd-button__native').trigger('click')
    await flush()
    await vi.advanceTimersByTime(10000)
    await flush()
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('temp-file-failed')
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('getImageInfo 超时会触发 imgloaderror，不留下 pending 布局', async () => {
    const wrapper = await mountCropper({}, { getImageInfo: 'hang' })
    await vi.advanceTimersByTime(10000)
    await flush()
    expect(wrapper.emitted('imgloaderror')).toBeTruthy()
    expect((wrapper.emitted('imgloaderror') as unknown[][])[0][0]).toMatchObject({ src: SRC })
  })

  it('没有 imgSrc 时确认不导出也不关闭（旧版 draw 提前返回）', async () => {
    const wrapper = await mountCropper({ imgSrc: '' })
    await clickConfirm(wrapper)
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(wrapper.emitted('error')).toBeFalsy()
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('导出中途换图：晚到结果不 confirm，并清理本次临时文件', async () => {
    const pending: { current?: CapturedExportRequest } = {}
    harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'mp-weixin' })
    harness.uni.canvasToTempFilePath = (request: CapturedExportRequest) => {
      pending.current = request
    }
    vi.stubGlobal('uni', harness.uni)
    const wrapper = mount(WdImgCropper, { props: { modelValue: true, imgSrc: SRC } as never, attachTo: document.body })
    await flush()
    await wrapper.find('.wd-img-cropper__footer .wd-button__native').trigger('click')
    await flush()
    await wrapper.setProps({ imgSrc: 'test://coordinate-120x60' })
    await flush()

    const request = pending.current
    if (!request) throw new Error('Expected captured export request')
    const path = '/tmp/changed.png'
    const width = Number(request.destWidth) || 10
    const height = Number(request.destHeight) || 10
    harness.state.files.files.set(path, toBase64(encodePng(width, height, new Uint8ClampedArray(width * height * 4).fill(255))))
    request.success?.({ tempFilePath: path })
    await flush()
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(harness.state.files.files.has(path)).toBe(false)
    expect(harness.state.files.calls.some((call) => call === `unlink:${path}`)).toBe(true)
  })

  it('导出期间外部关闭：晚到的成功不再 emit confirm', async () => {
    const pending: { current?: CapturedExportRequest } = {}
    const wrapper = await mountCropper({}, { platform: 'mp-weixin', canvasToTempFilePath: 'hang' })
    harness.uni.canvasToTempFilePath = (request: CapturedExportRequest) => {
      pending.current = request
    }
    await clickConfirm(wrapper)
    await wrapper.setProps({ modelValue: false })
    await flush()
    const request = pending.current
    if (!request) throw new Error('Expected captured export request')
    const path = '/tmp/late.png'
    harness.state.files.files.set(path, Buffer.from('x').toString('base64'))
    request.success?.({ tempFilePath: path })
    await flush()
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(wrapper.find('.wd-img-cropper').exists()).toBe(false)
  })
})

describe('事件次序', () => {
  it('确认时先 confirm 后 update:modelValue(false)，真实父级关闭后卸载裁剪层', async () => {
    harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const order: string[] = []
    const Host = defineComponent({
      setup() {
        const show = ref(true)
        return () =>
          h(WdImgCropper, {
            modelValue: show.value,
            imgSrc: SRC,
            'onUpdate:modelValue': (value: boolean) => {
              order.push(`update:${value}`)
              show.value = value
            },
            onConfirm: () => order.push('confirm'),
            onCancel: () => order.push('cancel')
          })
      }
    })
    const wrapper = mount(Host, { attachTo: document.body })
    await flush()
    await wrapper.find('.wd-img-cropper__footer .wd-button__native').trigger('click')
    await flush()
    expect(order).toEqual(['confirm', 'update:false'])
    expect(wrapper.find('.wd-img-cropper').exists()).toBe(false)
  })

  it('取消时先 cancel 后 update:modelValue(false)', async () => {
    harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const order: string[] = []
    const Host = defineComponent({
      setup() {
        const show = ref(true)
        return () =>
          h(WdImgCropper, {
            modelValue: show.value,
            imgSrc: SRC,
            'onUpdate:modelValue': (value: boolean) => {
              order.push(`update:${value}`)
              show.value = value
            },
            onConfirm: () => order.push('confirm'),
            onCancel: () => order.push('cancel')
          })
      }
    })
    const wrapper = mount(Host, { attachTo: document.body })
    await flush()
    await wrapper.find('.wd-img-cropper__cancel').trigger('click')
    await flush()
    expect(order).toEqual(['cancel', 'update:false'])
    expect(wrapper.find('.wd-img-cropper').exists()).toBe(false)
  })
})

describe('App / 微信导出路径', () => {
  it('App：按 DPR 布局位图导出 320×320 文件，回读校验，文件保留且 confirm 上报真实尺寸', async () => {
    const wrapper = await mountCropper({}, { platform: 'app-ios', pixelRatio: 3, bitmapMode: 'layout' })
    const cut = readCut(wrapper)
    await clickConfirm(wrapper)
    const result = confirmResults(wrapper)[0]
    expect(result).toBeTruthy()
    expect(result.width).toBe(Math.round(cut.width * 2))
    expect(result.height).toBe(Math.round(cut.height * 2))
    expect(result.tempFilePath.startsWith('/cache/wot-img-cropper-')).toBe(true)
    expect(harness.state.files.files.has(result.tempFilePath)).toBe(true)
    expect(harness.state.files.calls.some((call) => call.startsWith('unlink:'))).toBe(false)
    const bytes = fromBase64(harness.state.files.files.get(result.tempFilePath) as string)
    expect(bytes[0]).toBe(137)
    expect(harness.state.contexts[0].canvas.width).toBe(320)
  })

  it.skipIf(!isAndroidTest)(
    'Android：fileType=jpg 铺白底导出 PNG 后经 compressImage 转码为真实 JPEG，confirm 上报真实尺寸并清理中间 PNG',
    async () => {
      const wrapper = await mountCropper(
        { fileType: 'jpg', quality: 0.85 },
        { platform: 'app-android', pixelRatio: 3, bitmapMode: 'layout', toDataUrlMode: 'png-always' }
      )
      const cut = readCut(wrapper)
      const expectedWidth = Math.round(cut.width * 2)
      const expectedHeight = Math.round(cut.height * 2)
      const output = '/cache/uni-media/android-crop.jpg'
      const compress = vi.fn(
        (request: {
          src: string
          quality?: number
          compressedWidth?: number
          compressedHeight?: number
          success?: (result: { tempFilePath: string }) => void
        }) => {
          const sourceBase64 = harness.state.files.files.get(request.src)
          expect(sourceBase64).toBeTruthy()
          const sourceBytes = fromBase64(sourceBase64 as string)
          expect(sourceBytes[0]).toBe(137)
          harness.state.files.files.set(
            output,
            toBase64(createJpegBytes(request.compressedWidth ?? expectedWidth, request.compressedHeight ?? expectedHeight))
          )
          request.success?.({ tempFilePath: output })
        }
      )
      harness.uni.compressImage = compress

      await clickConfirm(wrapper)
      const result = confirmResults(wrapper)[0]
      expect(errorPayloads(wrapper)).toEqual([])
      expect(result).toEqual({ tempFilePath: output, width: expectedWidth, height: expectedHeight })
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])

      const context = harness.state.contexts[0]
      const fillIndex = context.ops.findIndex((op) => op.type === 'fillRect')
      const drawIndex = context.ops.findIndex((op) => op.type === 'drawImage')
      expect(fillIndex).toBeGreaterThanOrEqual(0)
      expect(context.ops[fillIndex]).toMatchObject({ fillStyle: '#FFFFFF' })
      expect(fillIndex).toBeLessThan(drawIndex)
      expect(harness.state.elements[0].calls.at(-1)).toMatchObject({ type: 'image/png', quality: 0.85 })
      expect(compress).toHaveBeenCalledWith(
        expect.objectContaining({ quality: 85, compressedWidth: expectedWidth, compressedHeight: expectedHeight })
      )
      expect([...harness.state.files.files.keys()]).toEqual([output])
      const outputBytes = fromBase64(harness.state.files.files.get(output) as string)
      expect(outputBytes[0]).toBe(0xff)
      expect(outputBytes[1]).toBe(0xd8)
    }
  )

  it.skipIf(!isAndroidTest)('Android：fileType=jpg 转码返回 PNG 或失败时触发 error，不触发 confirm 且清理临时文件', async () => {
    const mismatchWrapper = await mountCropper({ fileType: 'jpg', quality: 0.8 }, { platform: 'app-android', toDataUrlMode: 'png-always' })
    harness.uni.compressImage = (request: { src: string; success?: (result: { tempFilePath: string }) => void }) => {
      const output = '/cache/uni-media/fake.jpg'
      harness.state.files.files.set(output, harness.state.files.files.get(request.src) ?? '')
      request.success?.({ tempFilePath: output })
    }
    await clickConfirm(mismatchWrapper)
    expect(confirmResults(mismatchWrapper)).toHaveLength(0)
    expect(errorPayloads(mismatchWrapper).at(-1)?.code).toBe('format-mismatch')
    expect(mismatchWrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(harness.state.files.files.size).toBe(0)

    const failWrapper = await mountCropper({ fileType: 'jpg', quality: 0.8 }, { platform: 'app-android', toDataUrlMode: 'png-always' })
    harness.uni.compressImage = (request: { fail?: (error: { errMsg: string }) => void }) => {
      request.fail?.({ errMsg: 'android compress failed' })
    }
    await clickConfirm(failWrapper)
    expect(confirmResults(failWrapper)).toHaveLength(0)
    expect(errorPayloads(failWrapper).at(-1)?.code).toBe('temp-file-failed')
    expect(failWrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
    expect(harness.state.files.files.size).toBe(0)
  })

  it.skipIf(!isAndroidTest)('Android：fileType=jpg 转码期间忽略并发点击，中途换图不触发 confirm 且清理两个临时文件', async () => {
    let pending: { compressedWidth?: number; compressedHeight?: number; success?: (result: { tempFilePath: string }) => void } | undefined
    const wrapper = await mountCropper({ fileType: 'jpg', quality: 0.8 }, { platform: 'app-android', toDataUrlMode: 'png-always' })
    const compress = vi.fn(
      (request: { compressedWidth?: number; compressedHeight?: number; success?: (result: { tempFilePath: string }) => void }) => {
        pending = request
      }
    )
    harness.uni.compressImage = compress

    await clickConfirm(wrapper)
    await clickConfirm(wrapper)
    expect(compress).toHaveBeenCalledTimes(1)
    expect(pending).toBeTruthy()

    await wrapper.setProps({ imgSrc: 'test://coordinate-120x60' })
    await flush()
    const output = '/cache/uni-media/stale.jpg'
    harness.state.files.files.set(output, toBase64(createJpegBytes(pending?.compressedWidth ?? 320, pending?.compressedHeight ?? 320)))
    pending?.success?.({ tempFilePath: output })
    await flush()

    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(errorPayloads(wrapper)).toEqual([])
    expect(harness.state.files.files.size).toBe(0)
  })

  it.skipIf(isAndroidTest)('非 Android 平台（如 app-ios）fileType=jpg 遇到仅返回 PNG 的画布仍报 format-mismatch，不调用 compressImage', async () => {
    const wrapper = await mountCropper({ fileType: 'jpg', quality: 0.85 }, { platform: 'app-ios', toDataUrlMode: 'png-always' })
    const compress = vi.fn()
    harness.uni.compressImage = compress

    await clickConfirm(wrapper)
    expect(confirmResults(wrapper)).toHaveLength(0)
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('format-mismatch')
    expect(compress).not.toHaveBeenCalled()
  })

  it('微信：canvasToTempFilePath 收到 fileType/quality/dest 尺寸，临时 PNG 内容正确', async () => {
    const wrapper = await mountCropper({ fileType: 'png', quality: 1 }, { platform: 'mp-weixin' })
    const cut = readCut(wrapper)
    await clickConfirm(wrapper)
    const result = confirmResults(wrapper)[0]
    const call = harness.state.toTempFileCalls[0]
    expect(call).toMatchObject({ fileType: 'png', quality: 1, destWidth: Math.round(cut.width * 2), destHeight: Math.round(cut.height * 2) })
    expect(result.tempFilePath.endsWith('.png')).toBe(true)
    const base64 = harness.state.files.files.get(result.tempFilePath) as string
    const decoded = decodePngDataUrl(`data:image/png;base64,${base64}`)
    expect(decoded.width).toBe(result.width)
    expect(decoded.height).toBe(result.height)
    assertExportContent(wrapper, result)
  })

  it('exportScale 变化时重建离屏画布，并按新倍率导出', async () => {
    const wrapper = await mountCropper({ exportScale: 1 })
    const before = harness.state.contexts.length
    await wrapper.setProps({ exportScale: 2 })
    await flush()
    expect(harness.state.contexts.length).toBeGreaterThan(before)
    const cut = readCut(wrapper)
    await clickConfirm(wrapper)
    const result = confirmResults(wrapper)[0]
    expect(result.width).toBe(Math.round(cut.width * 2))
    expect(result.height).toBe(Math.round(cut.height * 2))
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'mp-alipay')('支付宝裁剪器重开后等待新节点 ready，导出 PNG 原图区域和指定质量的 JPEG', async () => {
    const wrapper = await mountCropper({ fileType: 'png', quality: 0.8 }, { platform: 'mp-alipay' })
    const source = createCoordinateSource(NATURAL.width, NATURAL.height)
    const rgba = new Uint8Array(NATURAL.width * NATURAL.height * 4)
    for (let y = 0; y < NATURAL.height; y++) {
      for (let x = 0; x < NATURAL.width; x++) rgba.set(source.sample(x, y), 4 * (y * NATURAL.width + x))
    }
    const original = toBase64(encodePng(NATURAL.width, NATURAL.height, rgba))
    harness.state.files.files.set(SRC, original)
    registerSource(`data:image/png;base64,${original}`, source)
    for (const fileType of ['png', 'jpg']) {
      if (fileType === 'jpg') {
        await wrapper.setProps({ modelValue: false })
        await wrapper.setProps({ modelValue: true, fileType })
        await flush()
      }
      const count = harness.state.contexts.length
      await clickConfirm(wrapper)
      expect(harness.state.contexts).toHaveLength(count)
      vi.stubGlobal('my', {
        createSelectorQuery: () => ({
          select() {
            return this
          },
          fields() {
            return this
          },
          exec(done: (result: unknown[]) => void) {
            const canvas = harness.state.contexts.at(-1)!.canvas
            const exportFile = harness.uni.canvasToTempFilePath as (args: Record<string, unknown>) => void
            done([{ node: { toTempFilePath: (args: Record<string, unknown>) => exportFile({ ...args, canvas }) } }])
          }
        })
      })
      await wrapper.get('canvas').trigger('ready')
      await flush(40)
      const result = confirmResults(wrapper).at(-1)!
      expect(result.tempFilePath.endsWith(fileType)).toBe(true)
      expect(harness.state.toTempFileCalls.at(-1)).toMatchObject({ fileType, quality: 0.8, destWidth: result.width, destHeight: result.height })
      if (fileType === 'png') assertExportContent(wrapper, result)
    }
    expect(confirmResults(wrapper)).toHaveLength(2)
    expect(errorPayloads(wrapper)).toEqual([])
  })

  it('不支持的平台明确失败并关闭', async () => {
    const wrapper = await mountCropper({}, { platform: 'mp-unknown' })
    await clickConfirm(wrapper)
    expect(errorPayloads(wrapper).at(-1)?.code).toBe('unsupported')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })
})

describe('生命周期与清理', () => {
  it('同一打开会话重建画布后，旧上下文迟到不会覆盖新上下文', async () => {
    const wrapper = await mountCropper({ exportScale: 1 }, { acquire: 'hang' })
    const oldRequest = harness.state.pendingAcquire
    expect(oldRequest).toBeTruthy()
    await wrapper.setProps({ exportScale: 2 })
    await flush()
    expect(harness.state.pendingAcquire).not.toBe(oldRequest)
    harness.resolvePendingAcquire()
    await flush()
    harness.state.pendingAcquire = oldRequest
    harness.resolvePendingAcquire()
    await flush()
    await clickConfirm(wrapper)
    expect(confirmResults(wrapper)).toHaveLength(1)
    expect(harness.state.contexts[0].ops.some((op) => op.type === 'drawImage')).toBe(true)
    expect(harness.state.contexts[1].ops.some((op) => op.type === 'drawImage')).toBe(false)
  })

  it('外部关闭后重开会重新获取上下文并重新应用图片布局', async () => {
    const wrapper = await mountCropper()
    const firstContexts = harness.state.contexts.length
    await wrapper.setProps({ modelValue: false })
    await flush()
    expect(wrapper.find('.wd-img-cropper').exists()).toBe(false)
    await wrapper.setProps({ modelValue: true })
    await flush()
    expect(harness.state.contexts.length).toBeGreaterThan(firstContexts)
    expect(readImageState(wrapper).width).toBeCloseTo(240)
  })

  it('卸载时正在进行的导出不会在之后 emit confirm', async () => {
    const pending: { current?: CapturedExportRequest } = {}
    harness = createHarness({ windowWidth: WINDOW.width, windowHeight: WINDOW.height, pixelRatio: 1, platform: 'mp-weixin' })
    harness.uni.canvasToTempFilePath = (request: CapturedExportRequest) => {
      pending.current = request
    }
    vi.stubGlobal('uni', harness.uni)
    const wrapper = mount(WdImgCropper, { props: { modelValue: true, imgSrc: SRC } as never, attachTo: document.body })
    await flush()
    await wrapper.find('.wd-img-cropper__footer .wd-button__native').trigger('click')
    await flush()
    wrapper.unmount()
    const request = pending.current
    if (!request) throw new Error('Expected captured export request')
    const path = '/tmp/unmounted.png'
    const width = Number(request?.destWidth) || 10
    const height = Number(request?.destHeight) || 10
    harness.state.files.files.set(path, toBase64(encodePng(width, height, new Uint8ClampedArray(width * height * 4).fill(255))))
    request.success?.({ tempFilePath: path })
    await flush()
    expect(wrapper.emitted('confirm')).toBeFalsy()
  })

  it('卸载后释放画布，不再响应挂起的手势或定时器', async () => {
    const wrapper = await mountCropper()
    ;(wrapper.vm as unknown as { revertIsAnimation: (value: boolean) => void }).revertIsAnimation(true)
    await flush()
    const context = harness.state.contexts[0]
    wrapper.unmount()
    vi.advanceTimersByTime(1000)
    expect(context.canvas).toBeTruthy()
    expect(document.querySelector('.wd-img-cropper')).toBeNull()
  })
})

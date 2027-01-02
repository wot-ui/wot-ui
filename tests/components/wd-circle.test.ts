import { createCanvasContextMock } from '../mocks/canvas-context'
import { mount } from '@vue/test-utils'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { type StrokeLinecapType } from '@/uni_modules/wot-ui/components/wd-circle/types'
import WdCircle from '@/uni_modules/wot-ui/components/wd-circle/wd-circle.vue'
describe('WdCircle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    if (process.env.UNI_PLATFORM === 'mp-weixin') {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasContextMock() as unknown as CanvasRenderingContext2D)
    }
  })

  afterEach(() => {
    if (process.env.UNI_PLATFORM === 'mp-weixin') vi.mocked(HTMLCanvasElement.prototype.getContext).mockRestore()
    vi.useRealTimers()
  })

  // 测试基本渲染
  test('基本渲染', async () => {
    const wrapper = mount(WdCircle, {
      slots: {
        default: '' // 空插槽内容
      }
    })

    await nextTick()

    expect(wrapper.classes()).toContain('wd-circle')
    const canvas = wrapper.get('canvas')
    if (process.env.UNI_PLATFORM === 'mp-weixin') {
      expect(canvas.element.getContext).toHaveBeenCalledWith('2d')
      expect(canvas.element.width).toBe(120 * uni.getWindowInfo().pixelRatio)
    }
    // 当没有 text 属性但有插槽时，.wd-circle__text 元素应该存在
    expect(wrapper.find('.wd-circle__text').exists()).toBe(true)
    // 但内容应该为空
    expect(wrapper.find('.wd-circle__text').text()).toBe('')
  })

  // 测试进度值
  test('不同进度值', async () => {
    const rate = 75

    const wrapper = mount(WdCircle, {
      props: { modelValue: rate }
    })

    await nextTick()

    expect(wrapper.props('modelValue')).toBe(rate)
  })

  // 测试自定义颜色
  test('自定义颜色', async () => {
    const color = '#ff0000'

    const wrapper = mount(WdCircle, {
      props: { color }
    })

    await nextTick()

    expect(wrapper.props('color')).toBe(color)
  })

  // 测试大小设置
  test('自定义大小', async () => {
    const size = 200

    const wrapper = mount(WdCircle, {
      props: { size }
    })

    await nextTick()

    // 验证 canvas 样式
    const canvas = wrapper.find('canvas')
    expect(canvas.attributes('style')).toContain(`width: ${size}px`)
    expect(canvas.attributes('style')).toContain(`height: ${size}px`)
  })

  // 测试线条宽度
  test('自定义线条宽度', async () => {
    const strokeWidth = 8

    const wrapper = mount(WdCircle, {
      props: { strokeWidth }
    })

    await nextTick()

    expect(wrapper.props('strokeWidth')).toBe(strokeWidth)
  })

  // 测试文本内容
  test('文本内容', async () => {
    const text = '75%'

    const wrapper = mount(WdCircle, {
      props: { text }
    })

    await nextTick()

    expect(wrapper.find('.wd-circle__text').exists()).toBe(true)
    expect(wrapper.find('.wd-circle__text').text()).toBe(text)
  })

  // 测试默认插槽内容
  test('默认插槽内容', async () => {
    const content = '75%'

    const wrapper = mount(WdCircle, {
      slots: {
        default: content
      }
    })

    await nextTick()

    expect(wrapper.find('.wd-circle__text').exists()).toBe(true)
    expect(wrapper.find('.wd-circle__text').text()).toBe(content)
  })

  // 测试渐变色
  test('渐变色', async () => {
    const gradientColors = {
      '0%': '#3be6cb',
      '100%': '#3b7eeb'
    }

    const wrapper = mount(WdCircle, {
      props: {
        color: gradientColors
      }
    })

    await nextTick()

    expect(wrapper.props('color')).toEqual(gradientColors)
  })

  // 测试顺时针/逆时针方向
  test('顺时针/逆时针方向', async () => {
    const wrapper = mount(WdCircle, {
      props: { clockwise: false }
    })

    await nextTick()

    expect(wrapper.props('clockwise')).toBe(false)
  })

  // 测试线条端点形状
  test('不同线条端点形状', async () => {
    const linecaps: StrokeLinecapType[] = ['butt', 'round', 'square']

    for (const linecap of linecaps) {
      const wrapper = mount(WdCircle, {
        props: { strokeLinecap: linecap }
      })

      await nextTick()

      expect(wrapper.props('strokeLinecap')).toBe(linecap)
    }
  })

  // 测试轨道颜色
  test('自定义轨道颜色', async () => {
    const layerColor = '#eeeeee'

    const wrapper = mount(WdCircle, {
      props: { layerColor }
    })

    await nextTick()

    expect(wrapper.props('layerColor')).toBe(layerColor)
  })

  // 测试填充颜色
  test('填充颜色', async () => {
    const fill = '#f5f5f5'

    const wrapper = mount(WdCircle, {
      props: { fill }
    })

    await nextTick()

    expect(wrapper.props('fill')).toBe(fill)
  })

  // 测试动画速度
  test('自定义动画速度', async () => {
    const speed = 100

    const wrapper = mount(WdCircle, {
      props: { speed }
    })

    await nextTick()

    expect(wrapper.props('speed')).toBe(speed)
  })

  // 测试自定义类名
  test('自定义类名', async () => {
    const customClass = 'custom-circle'

    const wrapper = mount(WdCircle, {
      props: { customClass }
    })

    await nextTick()

    expect(wrapper.classes()).toContain(customClass)
  })

  // 测试自定义样式
  test('自定义样式', async () => {
    const customStyle = 'margin: 20px;'

    const wrapper = mount(WdCircle, {
      props: { customStyle }
    })

    await nextTick()

    // customStyle 被合并到 rootStyle 中（格式：color:...;margin:20px;）
    // 验证 prop 被正确传递
    expect(wrapper.props('customStyle')).toBe(customStyle)
  })

  // 测试进度值变化
  test('进度值变化', async () => {
    const wrapper = mount(WdCircle, {
      props: { modelValue: 0 }
    })

    await nextTick()

    // 更新进度值
    await wrapper.setProps({ modelValue: 50 })

    // 验证重新渲染
    expect(wrapper.props('modelValue')).toBe(50)
  })

  // 测试大小变化
  test('大小变化', async () => {
    const wrapper = mount(WdCircle, {
      props: { size: 100 }
    })

    await nextTick()

    // 更新大小
    await wrapper.setProps({ size: 150 })

    // 等待定时器
    vi.advanceTimersByTime(50)

    // 验证样式更新
    const canvas = wrapper.find('canvas')
    expect(canvas.attributes('style')).toContain('width: 150px')
    expect(canvas.attributes('style')).toContain('height: 150px')
  })

  // 测试颜色变化
  test('颜色变化', async () => {
    const wrapper = mount(WdCircle, {
      props: { color: '#ff0000' }
    })

    await nextTick()

    // 更新颜色
    await wrapper.setProps({ color: '#00ff00' })

    // 验证颜色更新
    expect(wrapper.props('color')).toBe('#00ff00')
  })

  // 测试动画渲染
  test('带速度的动画渲染', async () => {
    const wrapper = mount(WdCircle, {
      props: {
        modelValue: 0,
        speed: 100
      }
    })

    await nextTick()

    // 更新进度值
    await wrapper.setProps({ modelValue: 50 })

    // 等待动画完成
    vi.advanceTimersByTime(1000)

    // 验证进度值
    expect(wrapper.props('modelValue')).toBe(50)
  })

  // 测试无动画渲染
  test('速度为0时无动画渲染', async () => {
    const wrapper = mount(WdCircle, {
      props: {
        modelValue: 0,
        speed: 0
      }
    })

    await nextTick()

    // 更新进度值
    await wrapper.setProps({ modelValue: 50 })

    // 验证进度值
    expect(wrapper.props('modelValue')).toBe(50)
  })
})

interface WechatDrawSnapshot {
  clearArgs: number[] | undefined
  arcArgs: number[] | undefined
  width: number
  height: number
  scaleX: number
  scaleY: number
}

function trackWechatCanvasState() {
  let width = 300
  let height = 150
  let scaleX = 1
  let scaleY = 1
  let resets = 0
  const draws: WechatDrawSnapshot[] = []
  const attached = new WeakSet<HTMLCanvasElement>()

  const base = createCanvasContextMock()
  const context = {
    ...base,
    setLineCap: vi.fn(),
    clearRect: vi.fn((...args: number[]) => {
      draws.push({
        clearArgs: args,
        arcArgs: undefined,
        width,
        height,
        scaleX,
        scaleY
      })
    }),
    arc: vi.fn((...args: number[]) => {
      const current = draws.at(-1)
      if (current) {
        current.arcArgs = args
        current.width = width
        current.height = height
        current.scaleX = scaleX
        current.scaleY = scaleY
      }
    }),
    scale: vi.fn((x: number, y: number) => {
      scaleX *= x
      scaleY *= y
    })
  }

  function attachCanvas(el: HTMLCanvasElement) {
    if (attached.has(el)) return
    attached.add(el)
    Object.defineProperty(el, 'width', {
      configurable: true,
      get: () => width,
      set: (value: number) => {
        width = Math.max(0, Math.trunc(Number(value) || 0))
        resets += 1
        scaleX = 1
        scaleY = 1
      }
    })
    Object.defineProperty(el, 'height', {
      configurable: true,
      get: () => height,
      set: (value: number) => {
        height = Math.max(0, Math.trunc(Number(value) || 0))
        resets += 1
        scaleX = 1
        scaleY = 1
      }
    })
  }

  vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(function (this: HTMLCanvasElement) {
    attachCanvas(this)
    return context as unknown as CanvasRenderingContext2D
  })

  return {
    context,
    draws,
    attachCanvas,
    get width() {
      return width
    },
    get height() {
      return height
    },
    get scaleX() {
      return scaleX
    },
    get scaleY() {
      return scaleY
    },
    get resets() {
      return resets
    }
  }
}

async function flushMicrotasks(times = 6) {
  for (let i = 0; i < times; i++) {
    await nextTick()
    await Promise.resolve()
  }
}

describe.runIf(process.env.UNI_PLATFORM === 'mp-weixin')('WeChat canvas 缓存与尺寸/DPR 边界', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasContextMock() as unknown as CanvasRenderingContext2D)
  })

  afterEach(() => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockRestore()
    vi.useRealTimers()
  })

  test('缓存 ctx 后连续 size 变化同步 backing store 并恢复单次 scale', async () => {
    const state = trackWechatCanvasState()
    const wrapper = mount(WdCircle, { props: { modelValue: 50, size: 120 } })
    await flushMicrotasks()

    const canvas = wrapper.get('canvas').element
    expect(canvas.width).toBe(240)
    expect(canvas.height).toBe(240)
    expect(state.draws.at(-1)).toMatchObject({ width: 240, height: 240, scaleX: 2, scaleY: 2, clearArgs: [0, 0, 120, 120] })
    expect(state.context.scale).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ size: 160 })
    await vi.advanceTimersByTimeAsync(30)
    await wrapper.setProps({ size: 200 })

    await vi.advanceTimersByTimeAsync(50)
    await flushMicrotasks()
    expect(wrapper.get('canvas').attributes('style')).toContain('width: 200px')
    expect(wrapper.get('canvas').attributes('style')).toContain('height: 200px')
    expect(canvas.width).toBe(400)
    expect(canvas.height).toBe(400)
    expect(state.draws.at(-1)).toMatchObject({ width: 400, height: 400, scaleX: 2, scaleY: 2, clearArgs: [0, 0, 200, 200] })
    expect(state.draws.at(-1)?.arcArgs?.[0]).toBe(100)
    expect(state.draws.at(-1)?.arcArgs?.[1]).toBe(100)
    expect(state.context.scale).toHaveBeenCalledTimes(2)

    // 同尺寸重绘不重设位图也不重复 scale
    const resetsBeforeSameSize = state.resets
    await wrapper.setProps({ color: '#ff0000' })
    await flushMicrotasks()
    expect(canvas.width).toBe(400)
    expect(state.resets).toBe(resetsBeforeSameSize)
    expect(state.context.scale).toHaveBeenCalledTimes(2)
    expect(state.draws.at(-1)).toMatchObject({ scaleX: 2, scaleY: 2 })

    // 缩小尺寸同样同步位图并维持单次 DPR scale
    await wrapper.setProps({ size: 80 })
    await vi.advanceTimersByTimeAsync(50)
    await flushMicrotasks()
    expect(canvas.width).toBe(160)
    expect(canvas.height).toBe(160)
    expect(state.draws.at(-1)).toMatchObject({ width: 160, height: 160, scaleX: 2, scaleY: 2, clearArgs: [0, 0, 80, 80] })
    expect(state.context.scale).toHaveBeenCalledTimes(3)

    wrapper.unmount()
  })

  test('DPR 变化（含同像素总数）、小数 size*dpr 四舍五入与非法 DPR 回退 1', async () => {
    const baseWindowInfo = uni.getWindowInfo()
    const windowInfoMock = vi.mocked(uni.getWindowInfo)
    const prevWindowInfoImpl = windowInfoMock.getMockImplementation()
    windowInfoMock.mockReturnValue({ ...baseWindowInfo, pixelRatio: 2 })
    try {
      const state = trackWechatCanvasState()
      const wrapper = mount(WdCircle, { props: { modelValue: 50, size: 120 } })
      await flushMicrotasks()

      const canvas = wrapper.get('canvas').element
      expect(canvas.width).toBe(240)
      expect(canvas.height).toBe(240)
      expect(state.draws.at(-1)).toMatchObject({ scaleX: 2, scaleY: 2 })

      // 120*2 = 240 -> 80*3 = 240：像素总数不变但 DPR 改变，无 setTransform 下也必须重置位图后再 scale(3, 3)
      windowInfoMock.mockReturnValue({ ...baseWindowInfo, pixelRatio: 3 })
      await wrapper.setProps({ size: 80 })
      await vi.advanceTimersByTimeAsync(50)
      await flushMicrotasks()
      expect(canvas.width).toBe(240)
      expect(canvas.height).toBe(240)
      expect(state.draws.at(-1)).toMatchObject({ scaleX: 3, scaleY: 3 })

      // 小数像素：101 * 1.5 = 151.5 -> 152，后续同尺寸重绘不应因截断差异反复重置
      windowInfoMock.mockReturnValue({ ...baseWindowInfo, pixelRatio: 1.5 })
      await wrapper.setProps({ size: 101 })
      await vi.advanceTimersByTimeAsync(50)
      await flushMicrotasks()
      expect(canvas.width).toBe(152)
      expect(canvas.height).toBe(152)
      expect(state.draws.at(-1)).toMatchObject({ scaleX: 1.5, scaleY: 1.5 })

      const resetsAfterFractional = state.resets
      const scaleCallsAfterFractional = state.context.scale.mock.calls.length
      await wrapper.setProps({ color: '#00aa00' })
      await flushMicrotasks()
      expect(state.resets).toBe(resetsAfterFractional)
      expect(state.context.scale).toHaveBeenCalledTimes(scaleCallsAfterFractional)
      wrapper.unmount()

      // 非法 DPR (0 / NaN) 回退为 1
      for (const invalidRatio of [0, Number.NaN]) {
        windowInfoMock.mockReturnValue({ ...baseWindowInfo, pixelRatio: invalidRatio })
        const invalidState = trackWechatCanvasState()
        const invalidWrapper = mount(WdCircle, { props: { modelValue: 25, size: 120 } })
        await flushMicrotasks()
        expect(invalidWrapper.get('canvas').element.width).toBe(120)
        expect(invalidState.draws.at(-1)).toMatchObject({ scaleX: 1, scaleY: 1 })
        invalidWrapper.unmount()
      }
    } finally {
      if (prevWindowInfoImpl) {
        windowInfoMock.mockImplementation(prevWindowInfoImpl)
      } else {
        windowInfoMock.mockReturnValue(baseWindowInfo)
      }
    }
  })

  test('高速动画每帧只查询窗口 DPR，不重复查询设备及应用信息', async () => {
    const state = trackWechatCanvasState()
    const wrapper = mount(WdCircle, { props: { modelValue: 0, size: 120, speed: 1000 } })
    await flushMicrotasks()
    vi.mocked(uni.getDeviceInfo).mockClear()
    vi.mocked(uni.getAppBaseInfo).mockClear()
    vi.mocked(uni.getWindowInfo).mockClear()
    const beforeDraws = state.draws.length
    await wrapper.setProps({ modelValue: 10 })
    await vi.advanceTimersByTimeAsync(10)
    await flushMicrotasks()
    const draws = state.draws.length - beforeDraws
    expect(draws).toBe(10)
    expect(uni.getWindowInfo).toHaveBeenCalledTimes(draws)
    expect(uni.getDeviceInfo).not.toHaveBeenCalled()
    expect(uni.getAppBaseInfo).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  test('窗口信息 API 不可用时使用旧系统信息中的 DPR，恢复后继续实时同步', async () => {
    const state = trackWechatCanvasState()
    const wrapper = mount(WdCircle, { props: { modelValue: 50, size: 120 } })
    await flushMicrotasks()
    const legacyInfo = uni.getSystemInfoSync()
    vi.mocked(uni.getWindowInfo).mockImplementationOnce(() => {
      throw new Error('getWindowInfo unavailable')
    })
    vi.mocked(uni.getSystemInfoSync).mockReturnValueOnce({ ...legacyInfo, pixelRatio: 3 })
    await wrapper.setProps({ size: 80 })
    await vi.advanceTimersByTimeAsync(50)
    await flushMicrotasks()
    expect(state.draws.at(-1)).toMatchObject({ width: 240, height: 240, scaleX: 3, scaleY: 3 })
    await wrapper.setProps({ color: '#123456' })
    await flushMicrotasks()
    expect(state.draws.at(-1)).toMatchObject({ width: 160, height: 160, scaleX: 2, scaleY: 2 })
    wrapper.unmount()
  })

  test('动画中尺寸变更同步 backing store、延迟重绘不重复 reset', async () => {
    const state = trackWechatCanvasState()
    const wrapper = mount(WdCircle, { props: { modelValue: 0, size: 120, speed: 50 } })
    await flushMicrotasks()

    const canvas = wrapper.get('canvas').element
    expect(canvas.width).toBe(240)
    expect(state.draws.at(-1)).toMatchObject({ scaleX: 2, scaleY: 2 })

    await wrapper.setProps({ modelValue: 50 })
    await vi.advanceTimersByTimeAsync(20)
    await flushMicrotasks()
    expect(canvas.width).toBe(240)
    expect(state.context.scale).toHaveBeenCalledTimes(1)

    // t = 20ms 修改 size -> 尺寸重绘将在 t = 70ms 到期；动画下一帧将在 t = 40ms 先触发
    await wrapper.setProps({ size: 180 })
    await vi.advanceTimersByTimeAsync(20)
    await flushMicrotasks()
    expect(canvas.width).toBe(360)
    expect(canvas.height).toBe(360)
    expect(state.draws.at(-1)).toMatchObject({ width: 360, height: 360, scaleX: 2, scaleY: 2, clearArgs: [0, 0, 180, 180] })
    const resetsAfterTick = state.resets
    const scaleCallsAfterTick = state.context.scale.mock.calls.length

    // t = 70ms 延迟尺寸重绘到期时，位图和 DPR 已同步，不再重复 reset 或 scale
    await vi.advanceTimersByTimeAsync(30)
    await flushMicrotasks()
    expect(state.resets).toBe(resetsAfterTick)
    expect(state.context.scale).toHaveBeenCalledTimes(scaleCallsAfterTick)

    wrapper.unmount()
  })
})

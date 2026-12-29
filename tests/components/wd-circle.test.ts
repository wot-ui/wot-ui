import { createCanvasContextMock } from '../mocks/canvas-context'
import { mount } from '@vue/test-utils'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { type StrokeLinecapType } from '@/uni_modules/wot-ui/components/wd-circle/types'
import WdCircle from '@/uni_modules/wot-ui/components/wd-circle/wd-circle.vue'

const isWechat = process.env.UNI_PLATFORM === 'mp-weixin'

function trackCanvas() {
  const context = { ...createCanvasContextMock(), setLineCap: vi.fn() }
  if (isWechat) {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(context as unknown as CanvasRenderingContext2D)
  } else {
    vi.mocked(uni.createCanvasContext).mockReturnValueOnce(context as unknown as UniApp.CanvasContext)
  }
  return context
}

function delayCanvasQuery() {
  const query = {
    in: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    node: vi.fn().mockReturnThis(),
    exec: vi.fn()
  }
  vi.mocked(uni.createSelectorQuery).mockReturnValueOnce(query as unknown as UniApp.SelectorQuery)
  return (node: HTMLCanvasElement) => query.node.mock.calls[0][0]({ node })
}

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

  test.each([{ layerColor: '#112233' }, { fill: '#abcdef' }, { strokeWidth: 6 }, { strokeLinecap: 'butt' as const }, { clockwise: false }])(
    '进度不变时单独更新 %o 重绘画布',
    async (change) => {
      const context = trackCanvas()
      const wrapper = mount(WdCircle, { props: { modelValue: 25 } })
      await nextTick()
      const stroke = vi.spyOn(context, 'setStrokeStyle')
      const fill = vi.spyOn(context, 'setFillStyle')
      const cap = vi.spyOn(context, 'setLineCap')
      context.clearRect.mockClear()

      await wrapper.setProps(change)
      await nextTick()
      expect(context.clearRect).toHaveBeenCalledTimes(1)
      if ('layerColor' in change) expect(stroke).toHaveBeenCalledWith(change.layerColor)
      if ('fill' in change) expect(fill).toHaveBeenCalledWith(change.fill)
      if ('strokeWidth' in change) expect(context.arc.mock.calls.at(-1)?.[2]).toBe(58.5)
      if ('strokeLinecap' in change) expect(cap).toHaveBeenCalledWith(change.strokeLinecap)
      if ('clockwise' in change) expect(context.arc.mock.calls.at(-1)?.[5]).toBe(true)
      wrapper.unmount()
    }
  )

  test.each([0, 1001])('动画期间仅将 speed 改为 %i 时直接画到目标并停止计时', async (speed) => {
    const context = trackCanvas()
    const wrapper = mount(WdCircle)
    await wrapper.setProps({ modelValue: 75 })
    await vi.advanceTimersByTimeAsync(20)
    expect(context.arc.mock.calls.at(-1)?.[4]).toBeCloseTo(-Math.PI / 2 + Math.PI / 50)
    await wrapper.setProps({ speed })
    await nextTick()
    expect(context.arc.mock.calls.at(-1)?.[4]).toBeCloseTo(Math.PI)
    expect(vi.getTimerCount()).toBe(0)
    wrapper.unmount()
  })

  test('无动画更新进度后重绘保留最新进度', async () => {
    const context = trackCanvas()
    const wrapper = mount(WdCircle, { props: { modelValue: 25, speed: 0 } })
    await nextTick()
    await wrapper.setProps({ modelValue: 75 })
    await wrapper.setProps({ color: '#123456' })
    await nextTick()
    expect(context.arc.mock.calls.at(-1)?.[4]).toBeCloseTo(Math.PI)
    wrapper.unmount()
  })

  test('卸载取消动画及尺寸变化的延时重绘', async () => {
    const context = trackCanvas()
    const wrapper = mount(WdCircle)
    await wrapper.setProps({ modelValue: 75, size: 160 })
    await vi.advanceTimersByTimeAsync(20)
    expect(context.arc.mock.calls.at(-1)?.[4]).toBeCloseTo(-Math.PI / 2 + Math.PI / 50)
    context.clearRect.mockClear()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(100)
    expect(context.clearRect).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  test('卸载后已取得的上下文不再绘制', async () => {
    const context = trackCanvas()
    const wrapper = mount(WdCircle)
    context.clearRect.mockClear()
    wrapper.unmount()
    await nextTick()
    expect(context.clearRect).not.toHaveBeenCalled()
  })

  test.runIf(isWechat)('重建后忽略旧实例晚到的微信节点', async () => {
    const resolveOld = delayCanvasQuery()
    const old = mount(WdCircle)
    const canvas = old.get('canvas').element
    old.unmount()
    const context = trackCanvas()
    const current = mount(WdCircle, { props: { modelValue: 25 } })
    await nextTick()
    expect(context.clearRect).toHaveBeenCalledTimes(1)
    resolveOld(canvas)
    await nextTick()
    expect(context.clearRect).toHaveBeenCalledTimes(1)
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledTimes(1)
    current.unmount()
  })

  test.runIf(isWechat)('首次微信查询未返回时连续更新可绘制，晚到的旧查询不覆盖新进度', async () => {
    const context = trackCanvas()
    const resolveOld = delayCanvasQuery()
    const wrapper = mount(WdCircle, { props: { modelValue: 25 } })
    await wrapper.setProps({ modelValue: 50, speed: 0 })
    await wrapper.setProps({ modelValue: 75 })
    await nextTick()
    expect(context.arc.mock.calls.at(-1)?.[4]).toBeCloseTo(Math.PI)
    context.clearRect.mockClear()
    resolveOld(wrapper.get('canvas').element)
    await nextTick()
    expect(context.scale).toHaveBeenCalledTimes(1)
    expect(context.clearRect).not.toHaveBeenCalled()
    expect(context.arc.mock.calls.at(-1)?.[4]).toBeCloseTo(Math.PI)
    wrapper.unmount()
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

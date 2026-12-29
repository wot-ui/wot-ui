import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import WdCircle from '../uni_modules/wot-ui-x/components/wd-circle/wd-circle.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import {
  CIRCLE_DEFAULT_COLOR,
  drawCircle,
  normalizeCircleProgress,
  normalizeGradientStops,
  type Circle2DContext,
  type CircleGradientLike
} from '../uni_modules/wot-ui-x/components/wd-circle/draw'

/**
 * wd-circle 的逻辑契约测试。
 *
 * Canvas 用记录指令的桩替代：只能证明几何、渐变、DPR、动画与竞态逻辑，
 * 不等于 Vapor / 原生 Canvas 通过；像素、连续动画与滚动表现由 Codex 三端验收。
 */
enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

class FakeGradient implements CircleGradientLike {
  readonly args: number[]
  readonly stops: { offset: number; color: string }[] = []

  constructor(args: number[]) {
    this.args = args
  }

  addColorStop(offset: number, color: string) {
    this.stops.push({ offset, color })
  }
}

class FakeCanvasElement {
  width = 0
  height = 0
}

interface StrokeRecord {
  lineWidth: number
  lineCap: string
  strokeStyle: unknown
}

class FakeContext implements Circle2DContext {
  readonly canvas = new FakeCanvasElement()
  fillStyle: string | CircleGradientLike = ''
  strokeStyle: string | CircleGradientLike = ''
  lineWidth = 1
  lineCap = 'butt' as 'butt' | 'round' | 'square'
  readonly arcs: [number, number, number, number, number, boolean][] = []
  readonly strokes: StrokeRecord[] = []
  readonly fills: { fillStyle: unknown; lineWidth: number }[] = []
  readonly clears: [number, number, number, number][] = []
  readonly gradients: FakeGradient[] = []
  readonly transforms: number[][] = []
  readonly scales: [number, number][] = []

  beginPath() {}

  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, anticlockwise: boolean) {
    this.arcs.push([x, y, radius, startAngle, endAngle, anticlockwise])
  }

  stroke() {
    this.strokes.push({ lineWidth: this.lineWidth, lineCap: this.lineCap, strokeStyle: this.strokeStyle })
  }

  fill() {
    this.fills.push({ fillStyle: this.fillStyle, lineWidth: this.lineWidth })
  }

  clearRect(x: number, y: number, width: number, height: number) {
    this.clears.push([x, y, width, height])
  }

  createLinearGradient(x0: number, y0: number, x1: number, y1: number): CircleGradientLike {
    const gradient = new FakeGradient([x0, y0, x1, y1])
    this.gradients.push(gradient)
    return gradient
  }

  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) {
    this.transforms.push([a, b, c, d, e, f])
  }

  scale(x: number, y: number) {
    this.scales.push([x, y])
  }
}

type AcquireBehavior = 'success' | 'fail' | 'hang'

const behavior = {
  acquire: 'success' as AcquireBehavior,
  context: 'success' as 'success' | 'null',
  pixelRatio: 1
}

let acquireCalls: { id: string; component: unknown }[] = []
let contexts: FakeContext[] = []
let pendingAcquire: { success?: (context: unknown) => void; fail?: (error: { errMsg: string }) => void } | null = null
let pendingWrapper: { getContext: () => FakeContext | null } | null = null
let resizeHandlers: (() => void)[] = []
let offResizeHandlers: (() => void)[] = []

const uniMock = {
  getWindowInfo: () => ({ pixelRatio: behavior.pixelRatio }),
  getDeviceInfo: () => ({ devicePixelRatio: behavior.pixelRatio }),
  getSystemInfoSync: () => ({ pixelRatio: behavior.pixelRatio }),
  createCanvasContextAsync(options: {
    id: string
    component?: unknown
    success?: (context: unknown) => void
    fail?: (error: { errMsg: string }) => void
  }) {
    acquireCalls.push({ id: options.id, component: options.component })
    if (behavior.acquire === 'hang') {
      // 上下文延迟到 success 时才真正创建：被取消的后到回调不应产生任何绘制记录。
      const holder: { context: FakeContext | null } = { context: null }
      pendingWrapper = {
        getContext: () => {
          if (!holder.context) {
            holder.context = new FakeContext()
            contexts.push(holder.context)
          }
          return holder.context
        }
      }
      pendingAcquire = options
      return
    }
    if (behavior.acquire === 'fail') {
      options.fail?.({ errMsg: 'canvas id invalid.' })
      return
    }
    const context = behavior.context === 'null' ? null : new FakeContext()
    if (context) contexts.push(context)
    const wrapper = { getContext: () => context }
    options.success?.(wrapper)
  },
  onWindowResize: (handler: () => void) => {
    resizeHandlers.push(handler)
  },
  offWindowResize: (handler: () => void) => {
    offResizeHandlers.push(handler)
    resizeHandlers = resizeHandlers.filter((item) => item !== handler)
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  behavior.acquire = 'success'
  behavior.context = 'success'
  behavior.pixelRatio = 1
  acquireCalls = []
  contexts = []
  pendingAcquire = null
  pendingWrapper = null
  resizeHandlers = []
  offResizeHandlers = []
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  vi.stubGlobal('uni', uniMock)
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 6) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

async function mountCircle(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdCircle, { props: props as never })
  await flush()
  return wrapper
}

function lastContext() {
  return contexts[contexts.length - 1]
}

function lastArcAngle(context: FakeContext) {
  const arcs = context.arcs
  return arcs[arcs.length - 1][4]
}

function lastProgressStroke(context: FakeContext) {
  const strokes = context.strokes
  return strokes[strokes.length - 1]
}

function baseDrawOptions(overrides: Record<string, unknown> = {}) {
  return {
    size: 120,
    strokeWidth: 18,
    color: '#1C64FD',
    layerColor: '#F2F3F5',
    fill: '',
    strokeLinecap: 'round' as const,
    clockwise: true,
    progress: 25,
    ...overrides
  }
}

describe('进度归一化与非有限输入', () => {
  it('钳制到 0–100，非有限输入按 0 处理', () => {
    expect(normalizeCircleProgress(0)).toBe(0)
    expect(normalizeCircleProgress(100)).toBe(100)
    expect(normalizeCircleProgress(150)).toBe(100)
    expect(normalizeCircleProgress(-20)).toBe(0)
    expect(normalizeCircleProgress(Number.NaN)).toBe(0)
    expect(normalizeCircleProgress(Number.POSITIVE_INFINITY)).toBe(0)
    expect(normalizeCircleProgress(Number.NEGATIVE_INFINITY)).toBe(0)
  })
})

describe('drawCircle 几何与指令', () => {
  it('清空整块画布，轨道按旧几何绘制（未 fill 时线宽减半、半径内缩）', () => {
    const context = new FakeContext()
    drawCircle(context, baseDrawOptions({ progress: 25 }))

    expect(context.clears).toEqual([[0, 0, 120, 120]])
    expect(context.arcs[0]).toEqual([60, 60, 55.5, 0, Math.PI * 2, false])
    expect(context.strokes[0]).toMatchObject({ lineWidth: 9, lineCap: 'round', strokeStyle: '#F2F3F5' })
    expect(context.strokes).toHaveLength(2)
    expect(context.fills).toHaveLength(0)
  })

  it('顺时针从 12 点开始，25% 结束于 0 弧度', () => {
    const context = new FakeContext()
    drawCircle(context, baseDrawOptions({ progress: 25, color: '#F14646' }))

    expect(context.arcs[1][0]).toBe(60)
    expect(context.arcs[1][1]).toBe(60)
    expect(context.arcs[1][2]).toBe(55.5)
    expect(context.arcs[1][3]).toBeCloseTo(-Math.PI / 2)
    expect(context.arcs[1][4]).toBeCloseTo(0)
    expect(context.arcs[1][5]).toBe(false)
    expect(context.strokes[1]).toMatchObject({ lineWidth: 9, strokeStyle: '#F14646' })
  })

  it('逆时针保持旧公式 end = 3π - (BEGIN + span) 并传 anticlockwise=true', () => {
    const context = new FakeContext()
    drawCircle(context, baseDrawOptions({ progress: 50, clockwise: false }))

    expect(context.arcs[0][5]).toBe(true)
    expect(context.arcs[1][3]).toBeCloseTo(-Math.PI / 2)
    expect(context.arcs[1][4]).toBeCloseTo(3 * Math.PI - (-Math.PI / 2 + Math.PI))
    expect(context.arcs[1][5]).toBe(true)
  })

  it('100% 满圈，0% 只画 12 点方向的圆点', () => {
    const full = new FakeContext()
    drawCircle(full, baseDrawOptions({ progress: 100 }))
    expect(full.arcs[1][4]).toBeCloseTo((3 * Math.PI) / 2)

    const zero = new FakeContext()
    drawCircle(zero, baseDrawOptions({ progress: 0, color: '#F14646' }))
    expect(zero.arcs).toHaveLength(2)
    expect(zero.arcs[1]).toEqual([60, 4.5, 4.5, 0, Math.PI * 2, false])
    expect(zero.fills).toHaveLength(1)
    expect(zero.fills[0].fillStyle).toBe('#F14646')
    expect(zero.strokes).toHaveLength(1)
  })

  it('超过 100 绘制满圈，负数与非有限值绘制圆点', () => {
    const over = new FakeContext()
    drawCircle(over, baseDrawOptions({ progress: 150 }))
    expect(over.arcs[1][4]).toBeCloseTo((3 * Math.PI) / 2)

    for (const value of [-20, Number.NaN, Number.POSITIVE_INFINITY]) {
      const context = new FakeContext()
      drawCircle(context, baseDrawOptions({ progress: value }))
      expect(context.arcs).toHaveLength(2)
      expect(context.fills).toHaveLength(1)
    }
  })

  it('fill 使用完整线宽并填充轨道路径', () => {
    const context = new FakeContext()
    drawCircle(context, baseDrawOptions({ fill: '#FFF7E8' }))

    expect(context.strokes[0]).toMatchObject({ lineWidth: 18, strokeStyle: '#F2F3F5' })
    expect(context.arcs[0][2]).toBe(51)
    expect(context.fills[0]).toMatchObject({ fillStyle: '#FFF7E8', lineWidth: 18 })
  })

  it('strokeWidth=6 时线宽 3、半径 58.5；端点值原样传给 lineCap', () => {
    const context = new FakeContext()
    drawCircle(context, baseDrawOptions({ strokeWidth: 6, strokeLinecap: 'butt' }))
    expect(context.strokes[0]).toMatchObject({ lineWidth: 3, lineCap: 'butt' })
    expect(context.arcs[0][2]).toBe(58.5)

    const square = new FakeContext()
    drawCircle(square, baseDrawOptions({ strokeLinecap: 'square' }))
    expect(square.strokes[0].lineCap).toBe('square')
  })

  it('非法 strokeWidth / size / linecap 有明确兜底，不把负半径传给 arc', () => {
    const invalid = new FakeContext()
    drawCircle(invalid, baseDrawOptions({ strokeWidth: Number.NaN, strokeLinecap: 'x' as never }))
    expect(invalid.strokes[0]).toMatchObject({ lineWidth: 9, lineCap: 'round' })

    const huge = new FakeContext()
    drawCircle(huge, baseDrawOptions({ strokeWidth: 400 }))
    expect(huge.arcs[0][2]).toBe(0)

    const zero = new FakeContext()
    drawCircle(zero, baseDrawOptions({ size: 0 }))
    expect(zero.clears).toHaveLength(0)
    expect(zero.arcs).toHaveLength(0)

    const nullColor = new FakeContext()
    drawCircle(nullColor, baseDrawOptions({ color: null as never }))
    expect(nullColor.strokes[1].strokeStyle).toBe(CIRCLE_DEFAULT_COLOR)
  })
})

describe('渐变停止点', () => {
  it('按数值升序，兼容 0/100 与 0%/50% 键', () => {
    expect(normalizeGradientStops({ '100': '#FFFFFF', '0': '#F14646' })).toEqual([
      { offset: 0, color: '#F14646' },
      { offset: 1, color: '#FFFFFF' }
    ])
    expect(normalizeGradientStops({ '50%': '#00FF00', '0%': '#000000', '100%': '#FFFFFF' })).toEqual([
      { offset: 0, color: '#000000' },
      { offset: 0.5, color: '#00FF00' },
      { offset: 1, color: '#FFFFFF' }
    ])
  })

  it('非数字键、空颜色被跳过，越界偏移钳制到 0–1', () => {
    expect(normalizeGradientStops({ abc: '#000000', '0': '', '-20': '#111111', '150': '#222222' })).toEqual([
      { offset: 0, color: '#111111' },
      { offset: 1, color: '#222222' }
    ])
  })

  it('从右到左创建线性渐变并写入排序后的 stop；无有效 stop 时回落默认纯色', () => {
    const context = new FakeContext()
    drawCircle(context, baseDrawOptions({ color: { '100': '#FFFFFF', '0': '#F14646' } }))

    expect(context.gradients).toHaveLength(1)
    expect(context.gradients[0].args).toEqual([120, 0, 0, 0])
    expect(context.gradients[0].stops).toEqual([
      { offset: 0, color: '#F14646' },
      { offset: 1, color: '#FFFFFF' }
    ])
    expect(context.strokes[1].strokeStyle).toBe(context.gradients[0])

    const fallback = new FakeContext()
    drawCircle(fallback, baseDrawOptions({ color: {} }))
    expect(fallback.strokes[1].strokeStyle).toBe(CIRCLE_DEFAULT_COLOR)
  })

  it('0% 圆点也使用渐变画笔', () => {
    const context = new FakeContext()
    drawCircle(context, baseDrawOptions({ progress: 0, color: { '0': '#F14646', '100': '#FFFFFF' } }))
    expect(context.fills[0].fillStyle).toBe(context.gradients[0])
    expect(context.gradients[0].stops).toEqual([
      { offset: 0, color: '#F14646' },
      { offset: 1, color: '#FFFFFF' }
    ])
  })
})

describe('组件渲染、身份与 DPR', () => {
  it('每个实例使用唯一 id/无 canvas-id，并按 size 输出显式尺寸样式', async () => {
    const first = await mountCircle()
    const second = await mountCircle()

    const firstCanvas = first.find('canvas')
    const secondCanvas = second.find('canvas')
    expect(firstCanvas.attributes('canvas-id')).toBeUndefined()
    expect(firstCanvas.attributes('id')).toBeTruthy()
    expect(firstCanvas.attributes('id')).not.toBe(secondCanvas.attributes('id'))
    expect(firstCanvas.attributes('style')).toContain('width: 120px')
    expect(firstCanvas.attributes('style')).toContain('height: 120px')
    expect(acquireCalls[0].id).toBe(firstCanvas.attributes('id'))
  })

  it('按 DPR 设置位图尺寸并只 scale 一次，重绘不会重复 scale', async () => {
    behavior.pixelRatio = 2
    const wrapper = await mountCircle({ modelValue: 40 })

    const context = lastContext()
    expect(context.canvas.width).toBe(240)
    expect(context.canvas.height).toBe(240)
    expect(context.scales).toEqual([[2, 2]])
    expect(context.transforms).toHaveLength(1)

    await wrapper.setProps({ color: '#F14646' })
    await flush()
    expect(context.scales).toEqual([
      [2, 2],
      [2, 2]
    ])
    expect(context.transforms).toHaveLength(2)
    expect(context.canvas.width).toBe(240)
    expect(lastProgressStroke(context).strokeStyle).toBe('#F14646')
  })

  it('size 变化后按新尺寸重设位图，仍只 scale 一次', async () => {
    behavior.pixelRatio = 2
    const wrapper = await mountCircle({ modelValue: 40, size: 120 })
    const context = lastContext()

    await wrapper.setProps({ size: 160 })
    await flush()

    expect(wrapper.find('canvas').attributes('style')).toContain('width: 160px')
    expect(context.canvas.width).toBe(320)
    expect(context.scales).toEqual([
      [2, 2],
      [2, 2]
    ])
    expect(context.clears[context.clears.length - 1]).toEqual([0, 0, 160, 160])
  })

  it('窗口变化后按新 DPR 重设位图并重绘；卸载时取消订阅', async () => {
    const wrapper = await mountCircle({ modelValue: 40 })
    const context = lastContext()
    expect(resizeHandlers).toHaveLength(1)

    behavior.pixelRatio = 3
    resizeHandlers[0]()
    await flush()

    expect(context.canvas.width).toBe(360)
    expect(context.scales[context.scales.length - 1]).toEqual([3, 3])

    wrapper.unmount()
    expect(offResizeHandlers).toHaveLength(1)
    expect(resizeHandlers).toHaveLength(0)
  })

  it('非法 size 不创建上下文，size 变为合法后重试并绘制', async () => {
    const wrapper = await mountCircle({ modelValue: 40, size: 0 })
    expect(acquireCalls).toHaveLength(0)
    expect(wrapper.find('canvas').attributes('style')).toContain('width: 0px')

    await wrapper.setProps({ size: 120 })
    await flush()
    expect(acquireCalls).toHaveLength(1)
    expect(lastContext().clears).toHaveLength(1)
  })

  it('重复 @ready 不会创建第二个上下文', async () => {
    const wrapper = await mountCircle({ modelValue: 40 })
    expect(acquireCalls).toHaveLength(1)

    await wrapper.find('canvas').trigger('ready')
    await wrapper.find('canvas').trigger('ready')
    await flush()
    expect(acquireCalls).toHaveLength(1)
    expect(contexts).toHaveLength(1)
  })

  it('初次渲染直接落在初始值，不做补间', async () => {
    const wrapper = await mountCircle({ modelValue: 80, speed: 50 })
    const context = lastContext()
    expect(context.clears).toHaveLength(1)
    expect(lastArcAngle(context)).toBeCloseTo(-Math.PI / 2 + Math.PI * 2 * 0.8)
    expect(vi.getTimerCount()).toBe(0)
    wrapper.unmount()
  })
})

describe('动画速度、终止与快速反向', () => {
  it('speed=50 每 20ms 走 1，最终精确落在目标值', async () => {
    const wrapper = await mountCircle({ modelValue: 0, speed: 50 })
    const context = lastContext()
    expect(context.clears).toHaveLength(1)

    await wrapper.setProps({ modelValue: 5 })
    await flush()
    expect(vi.getTimerCount()).toBe(1)

    vi.advanceTimersByTime(20)
    await flush()
    expect(lastArcAngle(context)).toBeCloseTo(-Math.PI / 2 + (Math.PI * 2 * 1) / 100)

    vi.advanceTimersByTime(200)
    await flush()
    expect(lastArcAngle(context)).toBeCloseTo(-Math.PI / 2 + (Math.PI * 2 * 5) / 100)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('speed=0 与 speed>1000 直接绘制目标值，不排补间', async () => {
    for (const speed of [0, -10, 1200]) {
      const wrapper = await mountCircle({ modelValue: 20, speed })
      const context = lastContext()
      await wrapper.setProps({ modelValue: 80 })
      await flush()
      expect(vi.getTimerCount()).toBe(0)
      expect(lastArcAngle(context)).toBeCloseTo(-Math.PI / 2 + Math.PI * 2 * 0.8)
      wrapper.unmount()
    }
  })

  it('动画中快速反向立即折返并收敛到新目标，之后不再计时', async () => {
    const wrapper = await mountCircle({ modelValue: 0, speed: 50 })
    const context = lastContext()

    await wrapper.setProps({ modelValue: 100 })
    await flush()
    vi.advanceTimersByTime(400)
    await flush()
    const mid = lastArcAngle(context)
    expect(mid).toBeGreaterThan(-Math.PI / 2)
    expect(mid).toBeLessThan((3 * Math.PI) / 2)

    await wrapper.setProps({ modelValue: 0 })
    await flush()
    vi.advanceTimersByTime(5000)
    await flush()

    expect(context.fills[context.fills.length - 1].fillStyle).toBe('#1C64FD')
    expect(context.arcs[context.arcs.length - 1][0]).toBe(60)
    expect(context.arcs[context.arcs.length - 1][1]).toBe(4.5)
    expect(vi.getTimerCount()).toBe(0)

    const draws = context.clears.length
    vi.advanceTimersByTime(2000)
    await flush()
    expect(context.clears).toHaveLength(draws)
  })

  it('连续修改目标值只保留一条补间，最终落在最后目标', async () => {
    const wrapper = await mountCircle({ modelValue: 0, speed: 50 })
    const context = lastContext()

    await wrapper.setProps({ modelValue: 100 })
    await flush()
    vi.advanceTimersByTime(100)
    await flush()
    await wrapper.setProps({ modelValue: 20 })
    await flush()
    vi.advanceTimersByTime(100)
    await flush()
    await wrapper.setProps({ modelValue: 60 })
    await flush()
    vi.advanceTimersByTime(5000)
    await flush()

    expect(lastArcAngle(context)).toBeCloseTo(-Math.PI / 2 + Math.PI * 2 * 0.6)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('非有限 modelValue 落到 0；NaN 不会传给 arc', async () => {
    const wrapper = await mountCircle({ modelValue: 50, speed: 0 })
    const context = lastContext()

    await wrapper.setProps({ modelValue: Number.NaN })
    await flush()

    expect(context.arcs.every((arc) => Number.isFinite(arc[3]) && Number.isFinite(arc[4]))).toBe(true)
    expect(context.arcs[context.arcs.length - 1][1]).toBe(4.5)
  })

  it('卸载后停止补间且不再绘制', async () => {
    const wrapper = await mountCircle({ modelValue: 0, speed: 50 })
    const context = lastContext()

    await wrapper.setProps({ modelValue: 100 })
    await flush()
    vi.advanceTimersByTime(100)
    await flush()
    const draws = context.clears.length

    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(5000)
    await flush()
    expect(context.clears).toHaveLength(draws)
  })

  it('隐藏时不做补间，显示后直接恢复到最新目标', async () => {
    const wrapper = await mountCircle({ modelValue: 20, speed: 50 })
    const context = lastContext()
    expect(pageHooks.hide).toHaveLength(1)
    expect(pageHooks.show).toHaveLength(1)

    pageHooks.hide[0]()
    const drawsWhileVisible = context.clears.length
    await wrapper.setProps({ modelValue: 90 })
    await flush()
    expect(context.clears).toHaveLength(drawsWhileVisible)
    expect(vi.getTimerCount()).toBe(0)

    pageHooks.show[0]()
    await flush()
    expect(context.clears).toHaveLength(drawsWhileVisible + 1)
    expect(lastArcAngle(context)).toBeCloseTo(-Math.PI / 2 + Math.PI * 2 * 0.9)
  })
})

describe('动态绘制属性与文本优先级', () => {
  it('layerColor / fill / strokeWidth / cap / direction 变化后直接重绘最新状态', async () => {
    const wrapper = await mountCircle({ modelValue: 30 })
    const context = lastContext()
    const initialDraws = context.clears.length

    await wrapper.setProps({ layerColor: '#000000' })
    await flush()
    expect(context.clears.length).toBe(initialDraws + 1)
    const lastStrokes = context.strokes.slice(-2)
    expect(lastStrokes[0].strokeStyle).toBe('#000000')
    expect(lastStrokes[1].strokeStyle).toBe('#1C64FD')

    await wrapper.setProps({ fill: '#ABCDEF' })
    await flush()
    expect(context.fills[context.fills.length - 1].fillStyle).toBe('#ABCDEF')
    expect(context.fills[context.fills.length - 1].lineWidth).toBe(18)

    await wrapper.setProps({ fill: '', strokeWidth: 6 })
    await flush()
    expect(context.strokes[context.strokes.length - 2].lineWidth).toBe(3)

    await wrapper.setProps({ strokeLinecap: 'butt' })
    await flush()
    expect(context.strokes[context.strokes.length - 2].lineCap).toBe('butt')

    await wrapper.setProps({ clockwise: false })
    await flush()
    expect(context.arcs[context.arcs.length - 1][5]).toBe(true)
  })

  it('color 对象切换与深层修改都按最新渐变重绘', async () => {
    const wrapper = await mountCircle({ modelValue: 40, color: { '0': '#F14646', '100': '#FFFFFF' } })
    const context = lastContext()
    expect(context.gradients[0].stops).toEqual([
      { offset: 0, color: '#F14646' },
      { offset: 1, color: '#FFFFFF' }
    ])

    await wrapper.setProps({ color: { '0': '#000000', '100': '#00FF00' } })
    await flush()
    expect(context.gradients[context.gradients.length - 1].stops).toEqual([
      { offset: 0, color: '#000000' },
      { offset: 1, color: '#00FF00' }
    ])
  })

  it('text 非空优先于默认插槽；text 为空时渲染插槽', async () => {
    const textWrapper = await mountCircle({ text: '75%' })
    expect(textWrapper.find('text.wd-circle__text').text()).toBe('75%')

    const slotWrapper = await mountCircle({ text: '' })
    expect(slotWrapper.find('.wd-circle__content').text()).toBe('')

    const both = mount(WdCircle, {
      props: { text: '50%' },
      slots: { default: '<text class="slot-content">slot-50%</text>' }
    })
    await flush()
    expect(both.find('.slot-content').exists()).toBe(false)
    expect(both.find('text.wd-circle__text').text()).toBe('50%')
  })

  it('字符串颜色写入根节点 color，渐变回落 text-main；customClass/customStyle 合并', async () => {
    const solid = await mountCircle({ color: '#F14646', customClass: 'page-circle__circle', customStyle: 'margin-left:24px;' })
    expect((solid.element as HTMLElement).style.color).toBe('rgb(241, 70, 70)')
    expect(solid.classes()).toContain('wd-circle')
    expect(solid.classes()).toContain('page-circle__circle')
    expect(solid.attributes('style')).toContain('margin-left: 24px')

    const gradient = await mountCircle({ color: { '0': '#F14646', '100': '#FFFFFF' } })
    expect((gradient.element as HTMLElement).style.color).toBe('rgb(29, 31, 41)')
  })

  it('不新增 v-model 回写或进度事件（旧组件没有 emit）', async () => {
    const wrapper = await mountCircle({ modelValue: 10 })
    await wrapper.setProps({ modelValue: 60 })
    await flush()
    expect(wrapper.emitted()).toEqual({})
  })
})

describe('初始化失败、超时与迟到绘制', () => {
  it('节点失败时结束等待，后续属性变化可重试并成功绘制', async () => {
    behavior.acquire = 'fail'
    const wrapper = await mountCircle({ modelValue: 30 })
    expect(acquireCalls).toHaveLength(1)
    expect(contexts).toHaveLength(0)

    behavior.acquire = 'success'
    await wrapper.setProps({ color: '#F14646' })
    await flush()

    expect(acquireCalls).toHaveLength(2)
    expect(contexts).toHaveLength(1)
    expect(contexts[0].clears).toHaveLength(1)
  })

  it('上下文为 null 时明确失败，不抛到渲染流程', async () => {
    behavior.context = 'null'
    const wrapper = await mountCircle({ modelValue: 30 })
    expect(contexts).toHaveLength(0)

    behavior.context = 'success'
    await wrapper.setProps({ size: 160 })
    await flush()
    expect(contexts).toHaveLength(1)
    expect(contexts[0].clears).toHaveLength(1)
  })

  it('无回调时 1s 超时结束，不死等；之后可重试', async () => {
    behavior.acquire = 'hang'
    const wrapper = await mountCircle({ modelValue: 30 })
    expect(acquireCalls).toHaveLength(1)
    expect(pendingAcquire).not.toBeNull()

    vi.advanceTimersByTime(1000)
    await flush()

    behavior.acquire = 'success'
    await wrapper.setProps({ color: '#000000' })
    await flush()
    expect(acquireCalls).toHaveLength(2)
    expect(contexts).toHaveLength(1)
  })

  it('初始化完成前连续改 props 只创建一次上下文，并按最新状态绘制', async () => {
    behavior.acquire = 'hang'
    const wrapper = await mountCircle({ modelValue: 10, speed: 0 })
    expect(acquireCalls).toHaveLength(1)

    await wrapper.setProps({ modelValue: 70 })
    await flush()
    await wrapper.setProps({ modelValue: 70, color: '#000000' })
    await flush()
    expect(acquireCalls).toHaveLength(1)

    pendingAcquire?.success?.(pendingWrapper)
    await flush()

    expect(contexts).toHaveLength(1)
    expect(contexts[0].clears).toHaveLength(1)
    expect(lastArcAngle(contexts[0])).toBeCloseTo(-Math.PI / 2 + Math.PI * 2 * 0.7)
    expect(lastProgressStroke(contexts[0]).strokeStyle).toBe('#000000')
  })

  it('卸载后晚到的上下文立即失效，不产生迟到绘制', async () => {
    behavior.acquire = 'hang'
    const wrapper = await mountCircle({ modelValue: 10 })
    wrapper.unmount()

    pendingAcquire?.success?.(pendingWrapper)
    await flush()

    expect(contexts).toHaveLength(0)
    expect(acquireCalls).toHaveLength(1)
  })
})

describe('Circle 验收回归', () => {
  it('隐藏期间样式变化及晚到上下文均不绘制，恢复后绘制最新值', async () => {
    behavior.acquire = 'hang'
    const wrapper = await mountCircle({ modelValue: 20, speed: 0 })
    pageHooks.hide.forEach((callback) => callback())
    await wrapper.setProps({ modelValue: 70, color: '#123456' })
    pendingAcquire?.success?.(pendingWrapper)
    await flush()
    expect(contexts[0].clears).toHaveLength(0)
    pageHooks.show.forEach((callback) => callback())
    await flush()
    expect(contexts[0].clears).toHaveLength(1)
    expect(lastArcAngle(contexts[0])).toBeCloseTo(-Math.PI / 2 + Math.PI * 2 * 0.7)
  })

  it('动画期间 speed 变成零立即落到目标并清除计时器', async () => {
    const wrapper = await mountCircle({ modelValue: 0, speed: 50 })
    await wrapper.setProps({ modelValue: 100 })
    vi.advanceTimersByTime(40)
    await wrapper.setProps({ speed: 0 })
    await flush()
    expect(lastArcAngle(contexts[0])).toBeCloseTo(-Math.PI / 2 + Math.PI * 2)
    const count = contexts[0].clears.length
    vi.advanceTimersByTime(500)
    expect(contexts[0].clears).toHaveLength(count)
  })
})

it('上下文没有重置变换 API 时按比例缩放，重复绘制不累乘 DPR', async () => {
  behavior.pixelRatio = 2
  const wrapper = await mountCircle({ modelValue: 40 })
  const context = lastContext()
  Object.defineProperty(context, 'setTransform', { value: undefined })
  await wrapper.setProps({ color: '#123456' })
  await flush()
  await wrapper.setProps({ color: '#654321' })
  await flush()
  expect(context.scales.slice(-2)).toEqual([
    [1, 1],
    [1, 1]
  ])
})

it('currentColor 默认文字色跟随 customStyle 的显式颜色', async () => {
  const wrapper = await mountCircle({ text: '40%', color: '#123456', customStyle: 'color:#abcdef' })
  expect(wrapper.get('.wd-circle__text').attributes('style')).toContain('color: rgb(171, 205, 239)')
})

describe('中心文字样式 textSize / textColor', () => {
  const isAppPlatform = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')

  it('未传 textSize / textColor 时保留既有 color / customStyle / ConfigProvider 优先级', async () => {
    const plain = await mountCircle({ text: '40%', color: '#123456' })
    expect(plain.get('.wd-circle__text').attributes('style')).toContain('color: rgb(18, 52, 86)')
    expect(plain.get('.wd-circle__text').attributes('style')).toContain('font-size: 20px')
    expect(plain.get('.wd-circle__text').attributes('style')).toContain('line-height: 28px')

    const gradient = await mountCircle({ text: '40%', color: { '0': '#F14646', '100': '#FFFFFF' } })
    expect(gradient.get('.wd-circle__text').attributes('style')).toContain('color: rgb(29, 31, 41)')

    const provider = mount(WdConfigProvider, {
      props: {
        themeVars: {
          circleTextColor: '#223344',
          circleTextFontSize: '22px',
          circleTextLineHeight: '44px'
        }
      },
      slots: {
        default: () => h(WdCircle, { text: '40%', color: '#123456', customStyle: 'color:#abcdef' })
      }
    })
    await flush()
    const textStyle = provider.get('.wd-circle__text').attributes('style') || ''
    expect(textStyle).toContain('color: rgb(34, 51, 68)')
    expect(textStyle).toContain('font-size: 22px')
    expect(textStyle).toContain('line-height: 44px')
  })

  it('显式 textColor / textSize 覆盖 ConfigProvider / customStyle / color，且保留 line-height 与分端单位边界', async () => {
    const textSize = ref<string | number>(16)
    const provider = mount(WdConfigProvider, {
      props: {
        themeVars: {
          circleTextColor: '#223344',
          circleTextFontSize: '22px',
          circleTextLineHeight: '44px'
        }
      },
      slots: {
        default: () =>
          h(WdCircle, {
            text: '60%',
            color: { '0': '#F14646', '100': '#FFFFFF' },
            customStyle: 'color:#abcdef',
            textColor: '#ff4d4f',
            textSize: textSize.value
          })
      }
    })
    await flush()
    const textEl = provider.get('.wd-circle__text')
    expect(textEl.attributes('style')).toContain('color: rgb(255, 77, 79)')
    expect(textEl.attributes('style')).toContain('font-size: 16px')
    expect(textEl.attributes('style')).toContain('line-height: 44px')

    textSize.value = '18'
    await flush()
    expect(textEl.attributes('style')).toContain('font-size: 18px')

    // jsdom 会丢弃 rpx 声明，捕获 Vue 写入 style.cssText 的原始样式字符串以核对 rpx 保留
    const cssTextSpy = vi.spyOn(CSSStyleDeclaration.prototype, 'cssText', 'set')
    textSize.value = '32rpx'
    await flush()
    expect(cssTextSpy.mock.calls.some(([css]) => css.includes('font-size:32rpx'))).toBe(true)
    cssTextSpy.mockRestore()

    if (isAppPlatform) {
      // 官方 uni-app x 文档：App 原生端 font-size 仅支持 px 与 rpx，不支持 em/rem/%/vw/vh/vmin/vmax/upx。
      // 在 vitest 预处理环境（未启用 VUE3_VAPOR CSS 准入）下，拒绝不支持单位后回退至主题具体值 22px。
      const appUnsupported = ['1.5em', '1.2rem', '50%', '4vw', '4vh', '4vmin', '4vmax', '32upx']
      for (const unitValue of appUnsupported) {
        textSize.value = unitValue
        await flush()
        expect(textEl.attributes('style')).toContain('font-size: 22px')
      }
    } else {
      textSize.value = '1.5em'
      await flush()
      expect(textEl.attributes('style')).toContain('font-size: 1.5em')

      textSize.value = '1.2rem'
      await flush()
      expect(textEl.attributes('style')).toContain('font-size: 1.2rem')

      textSize.value = '50%'
      await flush()
      expect(textEl.attributes('style')).toContain('font-size: 50%')
    }

    textSize.value = 36
    await flush()
    expect(textEl.attributes('style')).toContain('font-size: 36px')
    expect(textEl.attributes('style')).toContain('line-height: 44px')
  })

  it('非法或空值回退既有规则，动态清空后恢复原优先级', async () => {
    const wrapper = await mountCircle({ text: '60%', color: '#123456', customStyle: 'color:#abcdef', textColor: '   ', textSize: '' })
    const textEl = wrapper.get('.wd-circle__text')
    expect(textEl.attributes('style')).toContain('color: rgb(171, 205, 239)')
    expect(textEl.attributes('style')).toContain('font-size: 20px')

    const invalidSizes: Array<string | number> = [
      0,
      -12,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      '',
      '   ',
      '0',
      '0px',
      '-10px',
      '16.',
      'abc',
      '16foo',
      '16 px'
    ]
    for (const invalid of invalidSizes) {
      await wrapper.setProps({ textSize: invalid })
      await flush()
      expect(textEl.attributes('style')).toContain('font-size: 20px')
    }

    await wrapper.setProps({ textColor: '#ff4d4f', textSize: 24 })
    await flush()
    expect(textEl.attributes('style')).toContain('color: rgb(255, 77, 79)')
    expect(textEl.attributes('style')).toContain('font-size: 24px')

    await wrapper.setProps({ textColor: '', textSize: '' })
    await flush()
    expect(textEl.attributes('style')).toContain('color: rgb(171, 205, 239)')
    expect(textEl.attributes('style')).toContain('font-size: 20px')
  })

  it('默认插槽渲染分支的 contentStyle 不受 textSize / textColor 影响', async () => {
    const baseline = mount(WdCircle, {
      props: { text: '', color: '#123456' },
      slots: { default: '<text class="slot-node">42%</text>' }
    })
    await flush()
    const baseStyle = baseline.get('.wd-circle__content').attributes('style')

    const withTextProps = mount(WdCircle, {
      props: { text: '', color: '#123456', textColor: '#ff4d4f', textSize: 32 },
      slots: { default: '<text class="slot-node">42%</text>' }
    })
    await flush()
    expect(withTextProps.get('.wd-circle__content').attributes('style')).toBe(baseStyle)
    expect(withTextProps.get('.slot-node').text()).toBe('42%')
  })

  it('更新 textSize / textColor 不触发 Canvas 重绘', async () => {
    const wrapper = await mountCircle({ modelValue: 40, text: '40%' })
    const context = lastContext()
    const clears = context.clears.length

    await wrapper.setProps({ textColor: '#ff4d4f', textSize: 22 })
    await flush()
    expect(context.clears.length).toBe(clears)
  })
})

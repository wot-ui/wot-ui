import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdCircle from '../uni_modules/wot-ui-x/components/wd-circle/wd-circle.vue'
import { acquireCircleCanvas, readCirclePixelRatio, type CircleSurfaceContext } from '../uni_modules/wot-ui-x/components/wd-circle/canvas'
import {
  CIRCLE_DEFAULT_COLOR,
  CIRCLE_DEFAULT_LAYER_COLOR,
  drawCircle,
  resolveCirclePaint,
  type CircleDrawOptions
} from '../uni_modules/wot-ui-x/components/wd-circle/draw'

vi.mock('@dcloudio/uni-app', () => ({ onShow: () => {}, onHide: () => {} }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function context(): CircleSurfaceContext {
  return {
    canvas: { width: 0, height: 0 },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    lineCap: 'round',
    beginPath: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    clearRect: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    scale: vi.fn()
  }
}
interface CanvasCallbacks {
  success: (value: { getContext: () => CircleSurfaceContext | null }) => void
  fail: (value?: { errMsg?: string }) => void
}
function stubCanvas(ctx: CircleSurfaceContext, extra: Record<string, unknown> = {}) {
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ pixelRatio: 2 }),
    createCanvasContextAsync: ({ success }: CanvasCallbacks) => success({ getContext: () => ctx }),
    ...extra
  })
}
async function settle() {
  for (let i = 0; i < 10; i++) await nextTick()
}

describe('Circle Canvas 能力与错误契约', () => {
  it('DPR 按窗口/设备/系统逐级读取，异常或非法值回退 1', () => {
    const cases: [Record<string, unknown>, number][] = [
      [
        {
          getWindowInfo: () => {
            throw new Error('窗口失败')
          },
          getDeviceInfo: () => ({ devicePixelRatio: 3 })
        },
        3
      ],
      [
        {
          getDeviceInfo: () => {
            throw new Error('设备失败')
          },
          getSystemInfoSync: () => ({ pixelRatio: 2 })
        },
        2
      ],
      [{}, 1],
      [{ getWindowInfo: () => ({ pixelRatio: NaN }) }, 1],
      [{ getWindowInfo: () => ({ pixelRatio: -1 }) }, 1]
    ]
    for (const [api, expected] of cases) {
      vi.stubGlobal('uni', api)
      expect(readCirclePixelRatio()).toBe(expected)
    }
  })

  it('创建 API 缺失或同步抛错时返回明确 canvas-unavailable 错误', async () => {
    for (const api of [
      {},
      {
        createCanvasContextAsync: () => {
          throw new Error('创建失败')
        }
      }
    ]) {
      vi.stubGlobal('uni', api)
      await expect(acquireCircleCanvas({ id: 'canvas' })).rejects.toMatchObject({ code: 'canvas-unavailable' })
    }
  })

  it('无效 CanvasContext、缺少元素和 getContext 抛错都明确拒绝', async () => {
    const broken = context()
    Object.defineProperty(broken, 'canvas', { value: undefined })
    for (const value of [
      {},
      { getContext: () => null },
      { getContext: () => broken },
      {
        getContext: () => {
          throw new Error('2D 错误')
        }
      }
    ]) {
      vi.stubGlobal('uni', { createCanvasContextAsync: (options: { success: (value: unknown) => void }) => options.success(value) })
      await expect(acquireCircleCanvas({ id: 'canvas' })).rejects.toMatchObject({ code: 'context-unavailable' })
    }
  })

  it('宿主 fail 未提供消息时仍返回可定位错误，重复 success 不会覆盖失败', async () => {
    const ctx = context()
    vi.stubGlobal('uni', {
      createCanvasContextAsync: (options: CanvasCallbacks) => {
        options.fail()
        options.success({ getContext: () => ctx })
      }
    })
    await expect(acquireCircleCanvas({ id: 'missing-node' })).rejects.toMatchObject({
      code: 'context-unavailable',
      message: 'Canvas 节点未就绪：missing-node'
    })
    expect(ctx.scale).not.toHaveBeenCalled()
  })

  it('初始化取消拒绝迟到上下文；超时后成功回调不再读取 2D', async () => {
    vi.useFakeTimers()
    const getContext = vi.fn(() => context())
    let callbacks!: CanvasCallbacks
    vi.stubGlobal('uni', {
      createCanvasContextAsync: (value: CanvasCallbacks) => {
        callbacks = value
      }
    })
    const cancelled = acquireCircleCanvas({ id: 'cancelled', isCancelled: () => true })
    const rejected = expect(cancelled).rejects.toMatchObject({ code: 'disposed' })
    callbacks.success({ getContext })
    await rejected
    const late = acquireCircleCanvas({ id: 'late', timeout: 20 })
    const timedOut = expect(late).rejects.toMatchObject({ code: 'timeout' })
    await vi.advanceTimersByTimeAsync(20)
    await timedOut
    callbacks.success({ getContext })
    expect(getContext).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resetTransform 回退重置变换；非法 DPR 保留上次值，非法尺寸与销毁后拒绝绘制', async () => {
    const ctx = context()
    ctx.resetTransform = vi.fn()
    stubCanvas(ctx)
    const canvas = await acquireCircleCanvas({ id: 'canvas' })
    expect(canvas.dpr).toBe(2)
    expect(canvas.prepare(10, 3)).toBe(30)
    expect(canvas.dpr).toBe(3)
    canvas.prepare(10, NaN)
    expect(ctx.resetTransform).toHaveBeenCalledTimes(2)
    expect(ctx.scale).toHaveBeenLastCalledWith(3, 3)
    expect(() => canvas.prepare(0)).toThrow('Canvas 尺寸必须是正数')
    canvas.dispose()
    expect(canvas.disposed).toBe(true)
    expect(() => canvas.prepare(10)).toThrow('Canvas 已销毁')
  })

  it('无变换重置 API 且位图尺寸只读时，重复 prepare 通过比例缩放避免 DPR 叠加', async () => {
    const ctx = context()
    Object.defineProperties(ctx.canvas, { width: { value: 20, writable: false }, height: { value: 20, writable: false } })
    stubCanvas(ctx)
    const canvas = await acquireCircleCanvas({ id: 'readonly' })
    expect(canvas.prepare(10, 2)).toBe(20)
    expect(canvas.prepare(10, 2)).toBe(20)
    expect(canvas.prepare(10, 3)).toBe(20)
    expect(vi.mocked(ctx.scale).mock.calls).toEqual([
      [2, 2],
      [1, 1],
      [1.5, 1.5]
    ])
    canvas.dispose()
  })

  it('创建后被取消的 surface 不再允许 prepare', async () => {
    const ctx = context()
    stubCanvas(ctx)
    let cancelled = false
    const canvas = await acquireCircleCanvas({ id: 'canvas', isCancelled: () => cancelled })
    cancelled = true
    expect(() => canvas.prepare(10)).toThrow('Canvas 已销毁')
    expect(ctx.scale).not.toHaveBeenCalled()
    canvas.dispose()
  })

  it('空颜色与运行时非法 fill/layerColor 使用默认画笔，不沿用旧样式', () => {
    const ctx = context()
    expect(resolveCirclePaint(ctx, '', 100)).toBe(CIRCLE_DEFAULT_COLOR)
    drawCircle(ctx, {
      size: 100,
      strokeWidth: 8,
      color: '',
      layerColor: null,
      fill: null,
      strokeLinecap: 'round',
      clockwise: true,
      progress: 0
    } as unknown as CircleDrawOptions)
    expect(ctx.strokeStyle).toBe(CIRCLE_DEFAULT_LAYER_COLOR)
    expect(ctx.fillStyle).toBe(CIRCLE_DEFAULT_COLOR)
    expect(ctx.lineWidth).toBe(4)
  })
})

describe('Circle 组件异常恢复', () => {
  it('绘制抛错记录告警，后续属性变化仍能重绘成功', async () => {
    const ctx = context()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.mocked(ctx.clearRect).mockImplementationOnce(() => {
      throw new Error('绘制失败')
    })
    stubCanvas(ctx)
    const wrapper = mount(WdCircle, { props: { modelValue: 25, speed: 0 } })
    await settle()
    expect(warn).toHaveBeenCalledWith('[wot-ui-x/circle] Canvas 绘制失败', expect.any(Error))
    const before = vi.mocked(ctx.arc).mock.calls.length
    await wrapper.setProps({ modelValue: 50 })
    await settle()
    expect(vi.mocked(ctx.arc).mock.calls.length).toBeGreaterThan(before)
    expect(ctx.arc).toHaveBeenLastCalledWith(60, 60, 55.5, -Math.PI / 2, Math.PI / 2, false)
  })

  it('resize 订阅抛错不阻止初始化，取消订阅抛错不阻止卸载', async () => {
    const ctx = context()
    stubCanvas(ctx, {
      onWindowResize: () => {
        throw new Error('订阅失败')
      }
    })
    const first = mount(WdCircle)
    await settle()
    expect(ctx.clearRect).toHaveBeenCalled()
    expect(() => first.unmount()).not.toThrow()
    const offWindowResize = vi.fn(() => {
      throw new Error('取消失败')
    })
    stubCanvas(ctx, { onWindowResize: vi.fn(), offWindowResize })
    const second = mount(WdCircle)
    await settle()
    expect(() => second.unmount()).not.toThrow()
    expect(offWindowResize).toHaveBeenCalledTimes(1)
  })
})

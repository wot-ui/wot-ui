import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createWatermarkResizeObserver,
  readWatermarkRect,
  readWatermarkWindowSize,
  resolveWatermarkObserverTarget
} from '../uni_modules/wot-ui-x/components/wd-watermark/measure'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
describe('Watermark 尺寸与观察器边界', () => {
  it('无 uni/查询能力、无效 query 或查询异常都结束等待', async () => {
    for (const api of [
      undefined,
      {},
      { createSelectorQuery: () => null },
      { createSelectorQuery: () => ({}) },
      {
        createSelectorQuery: () => {
          throw new Error('查询失败')
        }
      }
    ]) {
      vi.stubGlobal('uni', api)
      await expect(readWatermarkRect({}, 'root')).resolves.toBeNull()
    }
  })
  it('拒绝空数组/非法矩形；无回调超时且迟到尺寸不能改写结果', async () => {
    vi.useFakeTimers()
    let callback: (rects: unknown) => void = () => {}
    const query = {
      in: () => query,
      select: () => query,
      boundingClientRect: () => query,
      exec: (done: typeof callback) => {
        callback = done
      }
    }
    vi.stubGlobal('uni', { createSelectorQuery: () => query })
    for (const rects of [null, [], [null], [{ width: NaN, height: 20 }], [{ width: 10, height: 0 }]]) {
      const promise = readWatermarkRect({}, 'root')
      callback(rects)
      await expect(promise).resolves.toBeNull()
    }
    const pending = readWatermarkRect({}, 'root', 10)
    await vi.advanceTimersByTimeAsync(10)
    callback([{ width: 100, height: 50 }])
    await expect(pending).resolves.toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('窗口失败保持 null，旧系统信息和 screen 尺寸可回退', () => {
    for (const api of [
      undefined,
      {},
      {
        getWindowInfo: () => {
          throw new Error('关闭')
        }
      }
    ]) {
      vi.stubGlobal('uni', api)
      expect(readWatermarkWindowSize()).toBeNull()
    }
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowWidth: 0 }), getSystemInfoSync: () => ({ screenWidth: 320, screenHeight: 640 }) })
    expect(readWatermarkWindowSize()).toEqual({ width: 320, height: 640 })
  })
  it('模板 ref 优先真实 $el，原生元素原样返回，原始值无效', () => {
    const element = document.createElement('div')
    expect(resolveWatermarkObserverTarget({ $el: element })).toBe(element)
    expect(resolveWatermarkObserverTarget(element)).toBe(element)
    expect(resolveWatermarkObserverTarget(null)).toBeNull()
    expect(resolveWatermarkObserverTarget('id')).toBeNull()
  })
  it.each(['uni', 'web'] as const)('%s 观察器通知与 disconnect 正确连接', (mode) => {
    const target = document.createElement('div')
    const notify = vi.fn(),
      observe = vi.fn(),
      disconnect = vi.fn()
    let callback: () => void = () => {}
    class Observer {
      constructor(done: () => void) {
        callback = done
      }
      observe = observe
      disconnect = disconnect
    }
    vi.stubGlobal('UniResizeObserver', mode === 'uni' ? Observer : undefined)
    vi.stubGlobal('ResizeObserver', Observer)
    const handle = createWatermarkResizeObserver(target, notify)!
    expect(handle.mode).toBe(mode)
    expect(observe).toHaveBeenCalledWith(target)
    callback()
    expect(notify).toHaveBeenCalledTimes(1)
    handle.disconnect()
    expect(disconnect).toHaveBeenCalledTimes(1)
  })
  it('缺少观察器、observe/断开抛错时安全退化，不留下失败订阅', () => {
    vi.stubGlobal('UniResizeObserver', undefined)
    vi.stubGlobal('ResizeObserver', undefined)
    expect(createWatermarkResizeObserver({}, vi.fn())).toBeNull()
    expect(createWatermarkResizeObserver(null, vi.fn())).toBeNull()
    const disconnect = vi.fn(() => {
      throw new Error('断开失败')
    })
    class Broken {
      observe() {
        throw new Error('不可观察')
      }
      disconnect = disconnect
    }
    vi.stubGlobal('UniResizeObserver', Broken)
    expect(createWatermarkResizeObserver({}, vi.fn())).toBeNull()
    expect(disconnect).toHaveBeenCalledTimes(1)
  })
})

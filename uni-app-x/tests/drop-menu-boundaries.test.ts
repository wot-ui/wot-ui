import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createRectReader,
  readElementRect,
  readFixedInset,
  readMenuBox,
  readWindowHeight,
  resolveMeasuredRect,
  resolveMenuBox,
  type MeasuredRect
} from '../uni_modules/wot-ui-x/components/wd-drop-menu/measure'
import { closeOtherMenus, registerMenuCloser, runMenuOperation } from '../uni_modules/wot-ui-x/components/wd-drop-menu/group'

const rect = { top: 100, bottom: 148, width: 390, height: 48 }
const cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('DropMenu 测量边界', () => {
  it('拒绝缺失/非有限/反向矩形；缺省 bottom 从 top + height 计算', () => {
    for (const value of [null, undefined, { ...rect, top: NaN }, { ...rect, width: 0 }, { ...rect, height: -1 }, { ...rect, bottom: 99 }]) {
      expect(resolveMeasuredRect(value)).toBeNull()
    }
    expect(resolveMeasuredRect({ top: 100, width: 390, height: 48 })).toEqual(rect)
    expect(resolveMenuBox(null, 800, 'down')).toBeNull()
    expect(resolveMenuBox(rect, 0, 'up')).toBeNull()
    expect(resolveMenuBox(rect, 0, 'down')).toEqual({ offset: 148, available: null })
    expect(resolveMenuBox(rect, 120, 'down')).toEqual({ offset: 148, available: 0 })
    expect(resolveMenuBox({ ...rect, top: -10 }, 800, 'up')).toEqual({ offset: 810, available: 0 })
  })

  it('窗口高度 API 缺失/抛错返回 0，旧 API 与 screenHeight 可回退', () => {
    for (const api of [
      undefined,
      {},
      {
        getWindowInfo: () => {
          throw new Error('不可用')
        }
      },
      { getWindowInfo: () => ({ windowHeight: -1 }) }
    ]) {
      vi.stubGlobal('uni', api)
      expect(readWindowHeight()).toBe(0)
    }
    vi.stubGlobal('uni', { getSystemInfoSync: () => ({ screenHeight: 700 }) })
    expect(readWindowHeight()).toBe(700)
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowHeight: NaN, screenHeight: 720 }) })
    expect(readWindowHeight()).toBe(720)
  })

  it('查询能力缺失、无效 query 或宿主抛错时只回报失败', () => {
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
      const done = vi.fn()
      readElementRect('menu', done)
      expect(done).toHaveBeenCalledTimes(1)
      expect(done).toHaveBeenCalledWith(null)
    }
  })

  it('readMenuBox 使用指定 id 的真实矩形和当前窗口换算向上空间', () => {
    interface Query {
      select: (selector: string) => Query
      boundingClientRect: (done: (value: typeof rect) => void) => Query
      exec: () => void
    }
    const select = vi.fn((): Query => query)
    let callback: (value: typeof rect) => void = () => {}
    const query: Query = {
      select,
      boundingClientRect: (done: typeof callback) => {
        callback = done
        return query
      },
      exec: () => callback(rect)
    }
    vi.stubGlobal('uni', { createSelectorQuery: () => query, getWindowInfo: () => ({ windowHeight: 800 }) })
    const done = vi.fn()
    readMenuBox('unique-menu', 'up', done)
    expect(select).toHaveBeenCalledWith('#unique-menu')
    expect(done).toHaveBeenCalledTimes(1)
    expect(done).toHaveBeenCalledWith({ offset: 700, available: 100 })
  })

  it('取消/替换/销毁测量让旧 Promise 结束，迟到结果不能污染下一次', async () => {
    vi.useFakeTimers()
    const callbacks: ((value: MeasuredRect | null) => void)[] = []
    const reader = createRectReader((done) => callbacks.push(done), 20)
    const first = reader.measure()
    const second = reader.measure()
    await expect(first).resolves.toBeNull()
    callbacks[0](rect)
    callbacks[1](rect)
    await expect(second).resolves.toEqual(rect)
    const third = reader.measure()
    reader.cancel()
    reader.cancel()
    callbacks[2](rect)
    await expect(third).resolves.toBeNull()
    const last = reader.measure()
    reader.dispose()
    reader.dispose()
    reader.cancel()
    callbacks[3](rect)
    await expect(last).resolves.toBeNull()
    await expect(reader.measure()).resolves.toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('测量抛错或超时都结束等待，后续请求仍可成功', async () => {
    vi.useFakeTimers()
    const throwing = createRectReader(() => {
      throw new Error('宿主错误')
    })
    await expect(throwing.measure()).resolves.toBeNull()
    throwing.dispose()
    let callback: (value: MeasuredRect | null) => void = () => {}
    const reader = createRectReader((done) => {
      callback = done
    }, 20)
    const pending = reader.measure()
    await vi.advanceTimersByTimeAsync(20)
    await expect(pending).resolves.toBeNull()
    callback(rect)
    const retry = reader.measure()
    callback(rect)
    await expect(retry).resolves.toEqual(rect)
    reader.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('fixed 坐标偏移区分上下方向，非法偏移和 API 错误回退 0', () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowTop: 24, windowBottom: 12 }) })
    const isWeb = process.env.WOT_X_TEST_PLATFORM === 'h5'
    expect(readFixedInset('down')).toBe(isWeb ? 24 : 0)
    expect(readFixedInset('up')).toBe(isWeb ? 12 : 0)
    for (const api of [
      {},
      { getWindowInfo: () => ({ windowTop: Infinity }) },
      {
        getWindowInfo: () => {
          throw new Error('窗口关闭')
        }
      }
    ]) {
      vi.stubGlobal('uni', api)
      expect(readFixedInset('down')).toBe(0)
    }
  })
})

describe('DropMenu 关闭决议与事务', () => {
  it('关闭句柄抛错按拒绝处理，阻止继续关闭后续成员；注销后可恢复', async () => {
    vi.stubGlobal('getCurrentPages', () => {
      throw new Error('页面已关闭')
    })
    const remove = registerMenuCloser(async () => {
      throw new Error('拒绝关闭')
    })
    cleanups.push(remove)
    const next = vi.fn(async () => true)
    cleanups.push(registerMenuCloser(next))
    expect(await closeOtherMenus()).toBe(false)
    expect(next).not.toHaveBeenCalled()
    remove()
    expect(await closeOtherMenus()).toBe(true)
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('同页失败事务不阻塞已排队的下一次展开', async () => {
    vi.stubGlobal('getCurrentPages', () => [])
    const order: string[] = []
    let reject!: (reason: Error) => void
    const blocked = new Promise<void>((_, fail) => {
      reject = fail
    })
    const first = runMenuOperation(async () => {
      order.push('first')
      await blocked
    })
    const rejected = expect(first).rejects.toThrow('拒绝')
    const second = runMenuOperation(async () => {
      order.push('second')
    })
    await Promise.resolve()
    await Promise.resolve()
    expect(order).toEqual(['first'])
    reject(new Error('拒绝'))
    await rejected
    await second
    expect(order).toEqual(['first', 'second'])
  })
})

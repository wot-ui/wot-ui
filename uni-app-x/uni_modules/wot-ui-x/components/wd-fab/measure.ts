import type { FabTriggerSize, FabWindow } from './geometry'
import { FAB_MEASURE_TIMEOUT } from './local-tokens'

interface SelectorQuery {
  in: (scope: unknown) => SelectorQuery
  select: (selector: string) => SelectorQuery
  boundingClientRect: () => SelectorQuery
  exec: (callback: (rects: (FabRect | null)[] | null) => void) => void
}

interface FabRect {
  width?: number
  height?: number
}

interface FabWindowInfo {
  windowWidth?: number
  windowHeight?: number
  screenWidth?: number
  screenHeight?: number
  windowTop?: number
}

interface FabUniApi {
  createSelectorQuery?: () => SelectorQuery
  getWindowInfo?: () => FabWindowInfo | undefined
  getSystemInfoSync?: () => FabWindowInfo | undefined
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: FabUniApi

function toFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function toNonNegative(value: unknown): number {
  const number = toFiniteNumber(value)
  return number !== undefined && number > 0 ? number : 0
}

/**
 * 只接受宽高均为正数的真实矩形；0 宽/0 高通常代表隐藏、未挂载或空内容，
 * 不能当作测量成功，否则会把 fallback 误记成真实尺寸。
 */
export function resolveFabTriggerSize(rects: unknown): FabTriggerSize | null {
  if (!Array.isArray(rects) || rects.length === 0) return null
  const rect = rects[0] as FabRect | null | undefined
  if (!rect) return null
  const width = toFiniteNumber(rect.width)
  const height = toFiniteNumber(rect.height)
  if (width === undefined || height === undefined || width <= 0 || height <= 0) return null
  return { width, height }
}

/** 公开实例限定查询，只命中本组件自己的 trigger id。 */
export function readFabTriggerSize(scope: unknown, id: string, done: (size: FabTriggerSize | null) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery()
    if (!query || typeof query.in !== 'function') {
      done(null)
      return
    }
    const scoped = query.in(scope)
    scoped.select(`#${id}`).boundingClientRect()
    scoped.exec((rects) => done(resolveFabTriggerSize(rects)))
  } catch {
    done(null)
  }
}

/**
 * 读取窗口尺寸。优先 `getWindowInfo`，缺失时退回 `getSystemInfoSync`。
 * `includeTop` 仅由当前平台决定：H5 的 fixed 坐标需要窗口顶部偏移，原生端通常为 0。
 */
export function readFabWindow(includeTop: boolean): FabWindow {
  let raw: FabWindowInfo | undefined
  try {
    if (typeof uni === 'undefined') return { width: 0, height: 0, top: 0 }
    raw =
      typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : undefined
  } catch {
    return { width: 0, height: 0, top: 0 }
  }
  if (!raw || typeof raw !== 'object') return { width: 0, height: 0, top: 0 }
  return {
    width: toNonNegative(raw.windowWidth) || toNonNegative(raw.screenWidth),
    height: toNonNegative(raw.windowHeight) || toNonNegative(raw.screenHeight),
    top: includeTop ? toNonNegative(raw.windowTop) : 0
  }
}

/** 监听窗口尺寸变化；能力缺失时返回空清理函数，不影响初始定位。 */
export function subscribeFabWindowResize(handler: () => void): () => void {
  let subscribed = false
  try {
    if (typeof uni === 'undefined' || typeof uni.onWindowResize !== 'function') return () => {}
    uni.onWindowResize(handler)
    subscribed = true
  } catch {
    subscribed = false
  }
  return () => {
    if (!subscribed) return
    subscribed = false
    try {
      if (typeof uni.offWindowResize === 'function') uni.offWindowResize(handler)
    } catch {
      // 取消订阅失败不阻断卸载清理。
    }
  }
}

export interface FabMeasurement {
  /** 发起一次测量；新请求取消旧请求，超时/卸载/迟到结果都不会提交。 */
  measure: () => Promise<FabTriggerSize | null>
  /** 卸载保护：之后任何回调都返回 null。 */
  dispose: () => void
}

/**
 * 测量请求代次控制器。
 * 旧版 `getRect` 失败会静默回退 56；这里把失败显式返回 null，由组件区分
 * “使用兜底值”与“真实测量成功”，并决定是否有限重试。
 */
export function createFabMeasurement(read: (done: (size: FabTriggerSize | null) => void) => void, timeout = FAB_MEASURE_TIMEOUT): FabMeasurement {
  let cancel: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<FabTriggerSize | null> {
    if (disposed) return Promise.resolve(null)
    cancel?.()
    cancel = undefined
    const ticket = ++generation
    return new Promise((resolve) => {
      let settled = false
      const timer = setTimeout(() => finish(null), timeout)
      const abort = () => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        cancel = undefined
        resolve(null)
      }
      cancel = abort
      function finish(size: FabTriggerSize | null) {
        if (settled || disposed || ticket !== generation) return
        settled = true
        clearTimeout(timer)
        cancel = undefined
        resolve(size)
      }
      try {
        read(finish)
      } catch {
        finish(null)
      }
    })
  }

  function dispose() {
    if (disposed) return
    disposed = true
    generation++
    cancel?.()
    cancel = undefined
  }

  return { measure, dispose }
}

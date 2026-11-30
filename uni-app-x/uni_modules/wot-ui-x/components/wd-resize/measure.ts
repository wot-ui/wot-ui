import { RESIZE_MEASURE_RETRIES, RESIZE_MEASURE_TIMEOUT, RESIZE_RETRY_DELAY } from './local-tokens'
import type { ResizeRect } from './types'

interface ResizeQueryNode {
  boundingClientRect: () => ResizeQuery
}

interface ResizeQuery {
  in: (scope: unknown) => ResizeQuery
  select: (selector: string) => ResizeQueryNode
  exec: (callback: (rects: unknown) => void) => void
}

interface ResizeQueryHost {
  createSelectorQuery?: () => ResizeQuery
}

declare const uni: ResizeQueryHost

function toFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/**
 * 把原始测量结果规范成六字段矩形。
 *
 * 只接受真实存在的数字：字段缺失、`null`、`NaN`、`Infinity` 都返回 null，
 * 不能把“没有测到”当成 0。宽度或高度为 0 是合法尺寸（例如内容收缩到 0、页面隐藏），
 * 会原样保留；负尺寸视为无效。
 *
 * right/bottom 缺失时按 left+width、top+height 补齐，仍保持 border box 口径；
 * 不会从 contentRect 的 content box 反推 padding/border，也不会把 contentRect
 * 当作 viewport 坐标。旧版 `boundingClientRect` 的 width/height 本身包含 padding 与 border。
 */
export function normalizeResizeRect(raw: unknown): ResizeRect | null {
  if (!raw || typeof raw !== 'object') return null
  const source = raw as Record<string, unknown>
  const top = toFiniteNumber(source.top)
  const left = toFiniteNumber(source.left)
  const width = toFiniteNumber(source.width)
  const height = toFiniteNumber(source.height)
  if (top === undefined || left === undefined || width === undefined || height === undefined) return null
  if (width < 0 || height < 0) return null
  const right = toFiniteNumber(source.right) ?? left + width
  const bottom = toFiniteNumber(source.bottom) ?? top + height
  return { top, bottom, left, right, height, width }
}

export interface ResizeEmission {
  /** 是否应派发 resize 事件。 */
  emit: boolean
  /** 本次测量得到的矩形；位置单独变化时也要用它更新内部坐标。 */
  rect: ResizeRect
}

/**
 * 尺寸变化判定：
 * - 第一次有效测量通知一次；
 * - 之后仅宽或高变化时通知，宽高同时变化仍只通知一次；
 * - 仅位置变化不通知，但内部 latest 矩形必须更新，后续尺寸事件使用当时的坐标。
 */
export function resolveResizeEmission(previous: ResizeRect | null, next: ResizeRect): ResizeEmission {
  if (!previous) return { emit: true, rect: next }
  const sizeChanged = previous.width !== next.width || previous.height !== next.height
  return { emit: sizeChanged, rect: next }
}

/**
 * 使用公开 `createSelectorQuery` 读取当前实例容器节点的 border box 矩形。
 * 查询不可用、同步异常、返回空值或结构不完整时都回调 null，由测量控制器走失败/重试路径。
 */
export function readResizeRect(scope: unknown, id: string, done: (rect: ResizeRect | null) => void) {
  let finished = false
  const finish = (value: ResizeRect | null) => {
    if (finished) return
    finished = true
    done(value)
  }
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      finish(null)
      return
    }
    const query = uni.createSelectorQuery()
    if (!query || typeof query.in !== 'function') {
      finish(null)
      return
    }
    query.in(scope).select(`#${id}`).boundingClientRect()
    query.exec((rects) => {
      if (!Array.isArray(rects) || rects.length === 0) {
        finish(null)
        return
      }
      finish(normalizeResizeRect(rects[0]))
    })
  } catch {
    finish(null)
  }
}

export type ResizeFailureReason = 'query-failed' | 'invalid-rect'

export interface ResizeMonitorOptions {
  /** 发起一次公开查询；回调原始 rect，由控制器统一校验。 */
  read: (done: (raw: unknown) => void) => void
  /** 每次成功测量都回调（包含尺寸未变化），用于同步 root 占位与微信传感器。 */
  onMeasure: (rect: ResizeRect) => void
  /** 达到重试上限仍失败时回调；不会用 0 冒充失败。 */
  onFailure?: (reason: ResizeFailureReason, attempts: number) => void
  /** 单次查询超时。 */
  timeout?: number
  /** 失败/首次零尺寸的额外重试次数。 */
  retries?: number
  /** 重试间隔。 */
  retryDelay?: number
}

export interface ResizeMonitor {
  /** 合并并发请求：测量中的重复调用只排队一次，迟到的旧回调由版本号丢弃。 */
  request: () => Promise<ResizeRect | null>
  /** 页面隐藏或暂不观测时取消在途请求、重试与超时。 */
  cancel: () => void
  /** 卸载：取消全部计时器并使后续回调失效。 */
  dispose: () => void
  /** 最近一次成功测量的矩形；没有成功测量时为 null（不是 0）。 */
  lastRect: () => ResizeRect | null
}

/**
 * 测量请求控制器。
 *
 * - 同一时刻只有一个查询在途；测量期间的新请求合并成一次后续测量。
 * - 版本号丢弃 cancel/dispose 之后迟到的查询回调，避免并发回写。
 * - 首次测量允许对“查询失败”和“0×0”做有界重试；成功后不再对零尺寸重试，
 *   因为 0 是合法尺寸，重试只用于布局尚未就绪的首次测量。
 * - 任意一次失败都有上限，不会退化成永久轮询。
 */
export function createResizeMonitor(options: ResizeMonitorOptions): ResizeMonitor {
  const timeout = options.timeout ?? RESIZE_MEASURE_TIMEOUT
  const maxAttempts = 1 + Math.max(0, options.retries ?? RESIZE_MEASURE_RETRIES)
  const retryDelay = options.retryDelay ?? RESIZE_RETRY_DELAY

  let disposed = false
  let inFlight = false
  let queued = false
  let generation = 0
  let currentTicket = 0
  let attempts = 0
  let measured = false
  let lastRect: ResizeRect | null = null
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let cancelAttempt: (() => void) | undefined
  let resolveCurrent: ((value: ResizeRect | null) => void) | undefined
  let currentPromise: Promise<ResizeRect | null> = Promise.resolve(null)

  function clearRetry() {
    if (retryTimer === undefined) return
    clearTimeout(retryTimer)
    retryTimer = undefined
  }

  function clearCurrentAttempt() {
    cancelAttempt?.()
    cancelAttempt = undefined
  }

  function settle(value: ResizeRect | null) {
    inFlight = false
    const resolve = resolveCurrent
    resolveCurrent = undefined
    resolve?.(value)
    if (queued && !disposed) {
      queued = false
      void request()
    }
  }

  function finishFailed(reason: ResizeFailureReason) {
    options.onFailure?.(reason, attempts)
    settle(null)
  }

  function commit(raw: unknown) {
    const rect = normalizeResizeRect(raw)
    if (!rect) {
      finishFailed('invalid-rect')
      return
    }
    measured = true
    lastRect = rect
    try {
      options.onMeasure(rect)
    } finally {
      // 用户 resize 回调抛错也不能让控制器停在 inFlight，否则后续测量永远被合并。
      settle(rect)
    }
  }

  function handleResult(ticket: number, raw: unknown, timedOut: boolean) {
    // cancel/dispose 之后到达的回调直接丢弃；不能 settle 当前已经重新发起的新请求。
    if (disposed || ticket !== currentTicket) return
    const rect = timedOut ? null : normalizeResizeRect(raw)
    // 首次布局未就绪（隐藏、未挂载、查询失败）可能有界重试；0 本身是合法尺寸，
    // 首次成功后不再因 0 重试。
    const initialZero = !measured && rect !== null && rect.width === 0 && rect.height === 0
    const needsRetry = (!rect || initialZero) && attempts < maxAttempts
    if (needsRetry) {
      clearRetry()
      retryTimer = setTimeout(() => {
        retryTimer = undefined
        if (disposed || ticket !== currentTicket) return
        measureOnce(ticket)
      }, retryDelay)
      return
    }
    if (!rect) {
      finishFailed(timedOut || raw === null || raw === undefined ? 'query-failed' : 'invalid-rect')
      return
    }
    commit(rect)
  }

  function measureOnce(ticket: number) {
    attempts++
    let attemptSettled = false
    // 每个 attempt 只清理自己的超时；cancel 后旧回调晚到时不能清掉新请求的计时器。
    const timer = setTimeout(() => {
      if (attemptSettled) return
      attemptSettled = true
      if (cancelAttempt === cancel) cancelAttempt = undefined
      handleResult(ticket, null, true)
    }, timeout)
    const cancel = () => clearTimeout(timer)
    cancelAttempt = cancel
    const done = (raw: unknown) => {
      if (attemptSettled) return
      attemptSettled = true
      if (cancelAttempt === cancel) cancelAttempt = undefined
      clearTimeout(timer)
      handleResult(ticket, raw, false)
    }
    try {
      options.read(done)
    } catch {
      done(null)
    }
  }

  function request(): Promise<ResizeRect | null> {
    if (disposed) return Promise.resolve(null)
    if (inFlight) {
      queued = true
      return currentPromise
    }
    inFlight = true
    queued = false
    attempts = 0
    const ticket = ++generation
    currentTicket = ticket
    currentPromise = new Promise((resolve) => {
      resolveCurrent = resolve
    })
    measureOnce(ticket)
    return currentPromise
  }

  function cancel() {
    if (disposed) return
    generation++
    currentTicket = generation
    clearRetry()
    clearCurrentAttempt()
    queued = false
    if (inFlight) settle(null)
  }

  function dispose() {
    if (disposed) return
    cancel()
    disposed = true
    lastRect = null
  }

  return {
    request,
    cancel,
    dispose,
    lastRect: () => lastRect
  }
}

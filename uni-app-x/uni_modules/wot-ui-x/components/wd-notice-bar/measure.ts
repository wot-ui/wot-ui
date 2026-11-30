/**
 * NoticeBar 只测量自身渲染的滚动容器与内容节点，不依赖公共测量器或其他组件的私有 helper。
 * 本文件只包含矩形校验、滚动计划与请求生命周期，不访问 DOM 或 Vue 内部字段。
 */

/** 单次 boundingClientRect 结果；只保留计算滚动所需的字段。 */
export interface NoticeBarRect {
  left: number
  top: number
  width: number
  height: number
}

export interface NoticeBarRects {
  wrap: NoticeBarRect | null
  content: NoticeBarRect | null
}

/** 一次有效测量的结果；竖向行高由 contentHeight 与条目数推导。 */
export interface NoticeBarMetrics {
  wrapWidth: number
  contentWidth: number
  contentHeight: number
}

export type NoticeBarRectReader = (done: (rects: NoticeBarRects | null) => void) => void
export type NoticeBarStepPhase = 'start' | 'loop'

/** 一次可执行的位移计划；duration/delay 单位为秒，translate 单位为 px。 */
export interface NoticeBarStep {
  axis: 'x' | 'y'
  translate: number
  duration: number
  delay: number
}

export interface NoticeBarPlanInput {
  direction: 'horizontal' | 'vertical'
  scrollable: boolean
  speed: number
  delay: number
  textCount: number
  index: number
  metrics: NoticeBarMetrics
}

export interface NoticeBarMeasureController {
  /** 发起一次测量；新请求取消旧请求，返回有效指标或 null。 */
  measure: () => Promise<NoticeBarMetrics | null>
  /** 取消在途请求，之后到达的回调不再提交。 */
  cancel: () => void
  /** 卸载保护：取消请求并使后续 measure 直接返回 null。 */
  dispose: () => void
}

function isFiniteNumber(value: number): boolean {
  return Number.isFinite(value)
}

/** 隐藏、未布局或异常坐标一律视为无效，不产生 0 尺寸滚动。 */
export function isValidNoticeBarRect(rect: NoticeBarRect | null | undefined): rect is NoticeBarRect {
  return (
    !!rect &&
    isFiniteNumber(rect.left) &&
    isFiniteNumber(rect.top) &&
    isFiniteNumber(rect.width) &&
    isFiniteNumber(rect.height) &&
    rect.width > 0 &&
    rect.height > 0
  )
}

/** 同时要求容器和内容有效；旧实现只在缺少宽高时提前返回，这里补齐 NaN 与零尺寸分支。 */
export function resolveNoticeBarMetrics(rects: NoticeBarRects | null | undefined): NoticeBarMetrics | null {
  if (!rects || !isValidNoticeBarRect(rects.wrap) || !isValidNoticeBarRect(rects.content)) return null
  return {
    wrapWidth: rects.wrap.width,
    contentWidth: rects.content.width,
    contentHeight: rects.content.height
  }
}

/** 负数、NaN、Infinity 的延迟按 0 处理，避免输出 `NaNs`。 */
export function normalizeNoticeBarDelay(delay: number): number {
  return isFiniteNumber(delay) && delay > 0 ? delay : 0
}

/**
 * 计算一次滚动：
 * - 横向首次为 `-contentWidth`，循环为 `(wrapWidth + contentWidth) / speed`；
 * - 竖向每次前进一行，行高为 `contentHeight / (条目数 + 1)`；
 * - speed 非正、无内容、不可滚动或单条竖向时返回 null，保持静止。
 */
export function resolveNoticeBarStep(input: NoticeBarPlanInput, phase: NoticeBarStepPhase): NoticeBarStep | null {
  if (!isFiniteNumber(input.speed) || input.speed <= 0) return null
  const delay = normalizeNoticeBarDelay(input.delay)
  if (input.direction === 'horizontal') {
    if (!input.scrollable || input.textCount <= 0 || input.metrics.contentWidth <= 0) return null
    const horizontalDuration =
      phase === 'loop' ? (input.metrics.wrapWidth + input.metrics.contentWidth) / input.speed : input.metrics.contentWidth / input.speed
    if (!isFiniteNumber(horizontalDuration) || horizontalDuration <= 0) return null
    return { axis: 'x', translate: -input.metrics.contentWidth, duration: horizontalDuration, delay }
  }
  if (input.textCount <= 1) return null
  const verticalRowHeight = input.metrics.contentHeight / (input.textCount + 1)
  if (!isFiniteNumber(verticalRowHeight) || verticalRowHeight <= 0) return null
  const verticalDuration = verticalRowHeight / input.speed
  if (!isFiniteNumber(verticalDuration) || verticalDuration <= 0) return null
  return { axis: 'y', translate: -verticalRowHeight * (input.index + 1), duration: verticalDuration, delay }
}

/** 竖向一轮结束后的索引：越过末尾时回到首条并瞬时回到顶部。 */
export function resolveVerticalAdvance(verticalIndex: number, textCount: number): { index: number; jump: boolean } {
  const next = verticalIndex + 1
  return next >= textCount ? { index: 0, jump: true } : { index: next, jump: false }
}

interface TransitionEndLike {
  target?: { id?: string } | null
  currentTarget?: { id?: string } | null
  propertyName?: string
}

/**
 * transitionend 只接受内容节点自身的 transform/all 结束事件。
 * 子节点冒泡、重复事件与非 transform 属性由调用方的单次结束保护再过滤一层。
 */
export function isContentTransitionEnd(event: unknown, contentId: string): boolean {
  if (!event || typeof event !== 'object') return false
  const source = event as TransitionEndLike
  const target = source.target
  const current = source.currentTarget
  // 小程序可为同一节点提供不同描述对象，优先按公开 id 判断事件来源。
  if (current && target && current !== target && (!target.id || !current.id || target.id !== current.id)) return false
  if (target && target.id && target.id !== contentId) return false
  if (current && current.id && current.id !== contentId) return false
  const property = source.propertyName
  if (typeof property === 'string' && property !== '' && property !== 'all' && property !== 'transform') return false
  return true
}

interface NoticeBarQueryNode {
  boundingClientRect: () => NoticeBarQuery
}
interface NoticeBarQuery {
  in: (scope: unknown) => NoticeBarQuery
  select: (selector: string) => NoticeBarQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface NoticeBarQueryHost {
  createSelectorQuery?: () => NoticeBarQuery
}
declare const uni: NoticeBarQueryHost

function toRect(value: unknown): NoticeBarRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  return {
    left: Number(source.left),
    top: Number(source.top),
    width: Number(source.width),
    height: Number(source.height)
  }
}

/**
 * 使用公开 createSelectorQuery 查询本组件两个内部节点。
 * 查询不可用、同步异常或返回数量不足时都回调 null，由控制器走失败路径。
 */
export function readNoticeBarRects(scope: unknown, wrapId: string, contentId: string, done: (rects: NoticeBarRects | null) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(scope)
    query.select('#' + wrapId).boundingClientRect()
    query.select('#' + contentId).boundingClientRect()
    query.exec((rects) => {
      if (!Array.isArray(rects) || rects.length < 2) {
        done(null)
        return
      }
      done({ wrap: toRect(rects[0]), content: toRect(rects[1]) })
    })
  } catch {
    done(null)
  }
}

/**
 * 请求 generation 控制器：新请求、cancel 和 dispose 都会让旧回调失效。
 * 超时按失败结束，避免布局未就绪时永远等待。
 */
export function createNoticeBarMeasure(read: NoticeBarRectReader, timeout = 500): NoticeBarMeasureController {
  let cancelRequest: (() => void) | undefined
  let disposed = false
  let generation = 0

  function measure(): Promise<NoticeBarMetrics | null> {
    cancelRequest?.()
    cancelRequest = undefined
    if (disposed) return Promise.resolve(null)
    generation++
    const ticket = generation
    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), timeout)
      const abort = () => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolve(null)
      }
      cancelRequest = abort
      function finish(rects: NoticeBarRects | null) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancelRequest = undefined
        resolve(resolveNoticeBarMetrics(rects))
      }
      try {
        read(finish)
      } catch {
        finish(null)
      }
    })
  }

  function cancel() {
    if (disposed) return
    cancelRequest?.()
    cancelRequest = undefined
    generation++
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancelRequest?.()
    cancelRequest = undefined
    generation++
  }

  return { measure, cancel, dispose }
}

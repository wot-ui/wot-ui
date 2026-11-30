/**
 * wd-rich-text 的公开测量适配器。
 *
 * 只使用 `uni.createSelectorQuery()`、`boundingClientRect`、`selectViewport().scrollOffset()`
 * 与 `uni.pageScrollTo()`：
 * - 每个渲染节点在自己的组件作用域查询自己生成的 id，父组件不跨自定义组件边界查内部节点；
 * - 查询超时返回明确错误，不伪造 0 矩形；
 * - 内容 id 不会拼进选择器，只使用组件生成的稳定 id。
 */
import type { RichTextAnchorRect } from './types'

/** 单次查询超时；超时后 Promise 以错误结束，不永久挂起。 */
export const RICH_TEXT_QUERY_TIMEOUT = 500

interface RichTextQueryNode {
  boundingClientRect: (callback?: (rect: unknown) => void) => RichTextQueryNode
  scrollOffset: (callback?: (offset: unknown) => void) => RichTextQueryNode
  exec: (callback?: (result: unknown) => void) => void
}

interface RichTextSelectorQuery {
  in?: (scope: unknown) => RichTextSelectorQuery
  select: (selector: string) => RichTextQueryNode
  selectViewport: () => RichTextQueryNode
  exec: (callback?: (result: unknown) => void) => void
}

interface RichTextUniApi {
  createSelectorQuery?: () => RichTextSelectorQuery
  pageScrollTo?: (options: {
    scrollTop?: number
    selector?: string
    duration?: number
    success?: () => void
    fail?: (error: unknown) => void
  }) => unknown
}

declare const uni: RichTextUniApi

function toFinite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** 解析节点矩形：宽高必须是有限正值，否则视为尚未布局。 */
export function parseAnchorRect(raw: unknown): RichTextAnchorRect | null {
  if (!raw || typeof raw !== 'object') return null
  const source = raw as Record<string, unknown>
  const top = toFinite(source.top)
  const left = toFinite(source.left)
  const width = toFinite(source.width)
  const height = toFinite(source.height)
  if (top === null || left === null || width === null || height === null) return null
  if (!width && !height) return null
  return { top, left, width, height }
}

/** 在节点所属组件内查询生成的 id；超时、隐藏或未渲染都以错误结束。 */
export function measureAnchorRect(domId: string, scope: unknown, timeout = RICH_TEXT_QUERY_TIMEOUT): Promise<RichTextAnchorRect> {
  return new Promise((resolve, reject) => {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      reject(new Error('Anchor query is unavailable'))
      return
    }
    let finished = false
    const finish = (error: Error | null, rect?: RichTextAnchorRect) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(rect as RichTextAnchorRect)
    }
    const timer = setTimeout(() => finish(new Error('Anchor measurement timed out')), timeout)
    try {
      const base = uni.createSelectorQuery()
      if (!base) {
        finish(new Error('Anchor query is unavailable'))
        return
      }
      const selected = scope != null && typeof base.in === 'function' ? base.in(scope) : base
      selected
        .select(`#${domId}`)
        .boundingClientRect((rect) => {
          const parsed = parseAnchorRect(rect)
          if (!parsed) finish(new Error('Anchor is not visible or has not been rendered'))
          else finish(null, parsed)
        })
        .exec()
    } catch (error) {
      finish(error instanceof Error ? error : new Error(String(error)))
    }
  })
}

/** 读取页面滚动量；容器滚动不属于本组件的公开契约。 */
export function readPageScrollTop(timeout = RICH_TEXT_QUERY_TIMEOUT, scope?: unknown): Promise<number> {
  // App Vapor 5.33 的 selectViewport 查询不回调；使用公开页面根元素的滚动量。
  // 仅接受 PAGE，避免将 Web 普通 DOM 或嵌套 scroll-view 的值误当页面滚动。
  const root = (scope as { $root?: { $el?: { tagName?: string; scrollTop?: number } } } | undefined)?.$root?.$el
  if (root?.tagName === 'PAGE') {
    const scrollTop = toFinite(root.scrollTop)
    if (scrollTop !== null) return Promise.resolve(scrollTop)
  }
  return new Promise((resolve, reject) => {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      reject(new Error('Page scroll position is unavailable'))
      return
    }
    let finished = false
    const finish = (error: Error | null, value?: number) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(value as number)
    }
    const timer = setTimeout(() => finish(new Error('Page scroll measurement timed out')), timeout)
    try {
      const base = uni.createSelectorQuery()
      // 异步调用时没有活跃组件实例，App 必须显式关联所属页面。
      const query = scope != null && typeof base.in === 'function' ? base.in(scope) : base
      query
        .selectViewport()
        .scrollOffset((offset) => {
          const scrollTop = offset && typeof offset === 'object' ? toFinite((offset as Record<string, unknown>).scrollTop) : null
          if (scrollTop === null) finish(new Error('Page scroll position is unavailable'))
          else finish(null, scrollTop)
        })
        .exec()
    } catch (error) {
      finish(error instanceof Error ? error : new Error(String(error)))
    }
  })
}

/** 发送页面滚动指令；平台未回调时以超时结束，调用方按“未完成”处理。 */
export function scrollPageTo(scrollTop: number, duration: number, timeout = Math.max(800, duration + 400)): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof uni === 'undefined' || typeof uni.pageScrollTo !== 'function') {
      reject(new Error('Page scrolling is unavailable'))
      return
    }
    let finished = false
    const finish = (error: Error | null) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve()
    }
    const timer = setTimeout(() => finish(new Error('Page scroll timed out')), timeout)
    try {
      uni.pageScrollTo({
        scrollTop: Math.max(0, scrollTop),
        duration,
        success: () => finish(null),
        fail: () => finish(new Error('Page scroll was rejected'))
      })
    } catch (error) {
      finish(error instanceof Error ? error : new Error(String(error)))
    }
  })
}

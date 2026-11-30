import { isValidAnchorRect, isValidIndexBarRect, type IndexBarRectLike } from './geometry'
import type { IndexAnchorMeasure } from './types'

/**
 * IndexBar 局部测量适配器。
 *
 * 只使用公开 createSelectorQuery；父级测量自身容器/内容/侧栏，Anchor 在自身
 * 作用域测量自己的 id，从而不假定微信能跨插槽查询子组件内部节点。
 * 每次请求有超时和代次；cancel/dispose 会结算 promise 并清除计时器，
 * 晚到回调不能写回新状态。
 */

export interface IndexBarMeasureRect extends IndexBarRectLike {
  left?: number
}

export interface IndexBarLayout {
  viewport: IndexBarMeasureRect
  contentHeight: number
}

export interface IndexBarSidebarMetrics {
  top: number
  itemHeight: number
}

interface IndexBarQueryNode {
  boundingClientRect: () => IndexBarQuery
}

export interface IndexBarQuery {
  in?: (scope: unknown) => IndexBarQuery
  select: (selector: string) => IndexBarQueryNode
  selectAll: (selector: string) => IndexBarQueryNode
  exec: (done: (result: unknown) => void) => void
}

declare const uni: { createSelectorQuery?: () => IndexBarQuery } | undefined

function toRect(value: unknown): IndexBarMeasureRect | null {
  if (!value || typeof value !== 'object') return null
  const rect = value as Record<string, unknown>
  const top = rect.top
  const height = rect.height
  const width = rect.width
  const left = rect.left
  if (typeof top !== 'number' || !Number.isFinite(top)) return null
  if (typeof height !== 'number' || !Number.isFinite(height)) return null
  return {
    top,
    height,
    width: typeof width === 'number' && Number.isFinite(width) ? width : undefined,
    left: typeof left === 'number' && Number.isFinite(left) ? left : undefined
  }
}

export function resolveIndexBarLayout(viewport: unknown, content: unknown): IndexBarLayout | null {
  const view = toRect(viewport)
  const body = toRect(content)
  if (!isValidIndexBarRect(view)) return null
  if (!body || !Number.isFinite(body.height) || body.height < 0) return null
  return { viewport: view, contentHeight: body.height }
}

export function resolveIndexBarSidebar(sidebar: unknown, items: unknown): IndexBarSidebarMetrics | null {
  const bar = toRect(sidebar)
  if (!bar || !Number.isFinite(bar.top)) return null
  if (!Array.isArray(items) || items.length === 0) return null
  const first = items[0]
  if (!first || typeof first !== 'object') return null
  const height = (first as Record<string, unknown>).height
  if (typeof height !== 'number' || !Number.isFinite(height) || height <= 0) return null
  return { top: bar.top, itemHeight: height }
}

export function resolveIndexAnchorMeasure(rect: unknown): IndexAnchorMeasure | null {
  const value = toRect(rect)
  if (!isValidAnchorRect(value)) return null
  return { top: value.top, height: value.height, width: value.width ?? 0 }
}

function createQuery(scope: unknown): IndexBarQuery | null {
  try {
    const host = typeof uni === 'undefined' ? undefined : uni
    const factory = host?.createSelectorQuery
    if (typeof factory !== 'function') return null
    const query = factory.call(host)
    return scope && typeof query.in === 'function' ? query.in(scope) : query
  } catch {
    return null
  }
}

export interface IndexBarMeasureController {
  layout: (barId: string, contentId: string) => Promise<IndexBarLayout | null>
  sidebar: () => Promise<IndexBarSidebarMetrics | null>
  anchor: (id: string) => Promise<IndexAnchorMeasure | null>
  /** 取消所有在途请求；之后的回调不再解析为有效结果。 */
  cancel: () => void
  /** 卸载保护：取消在途请求，之后的请求直接返回 null。 */
  dispose: () => void
}

export function createIndexBarMeasureController(scope: unknown, timeout = 500): IndexBarMeasureController {
  const cancellations = new Set<() => void>()
  let disposed = false

  function cancel() {
    for (const abort of [...cancellations]) abort()
  }

  function request<T>(run: (finish: (value: T | null) => void) => void): Promise<T | null> {
    if (disposed) return Promise.resolve(null)
    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), timeout)
      const abort = () => finish(null)
      cancellations.add(abort)
      function finish(value: T | null) {
        if (finished) return
        finished = true
        clearTimeout(timer)
        cancellations.delete(abort)
        resolve(value)
      }
      try {
        run(finish)
      } catch {
        finish(null)
      }
    })
  }

  function selectQuery(selector: string, all: boolean, query: IndexBarQuery) {
    const node = all ? query.selectAll(selector) : query.select(selector)
    node.boundingClientRect()
  }

  return {
    layout(barId, contentId) {
      return request<IndexBarLayout>((finish) => {
        const query = createQuery(scope)
        if (!query) return finish(null)
        selectQuery('#' + barId, false, query)
        selectQuery('#' + contentId, false, query)
        query.exec((result) => {
          if (!Array.isArray(result) || result.length < 2) return finish(null)
          finish(resolveIndexBarLayout(result[0], result[1]))
        })
      })
    },
    sidebar() {
      return request<IndexBarSidebarMetrics>((finish) => {
        const query = createQuery(scope)
        if (!query) return finish(null)
        selectQuery('.wd-index-bar__sidebar', false, query)
        selectQuery('.wd-index-bar__index', true, query)
        query.exec((result) => {
          if (!Array.isArray(result) || result.length < 2) return finish(null)
          finish(resolveIndexBarSidebar(result[0], result[1]))
        })
      })
    },
    anchor(id) {
      return request<IndexAnchorMeasure>((finish) => {
        const query = createQuery(scope)
        if (!query) return finish(null)
        selectQuery('#' + id, false, query)
        query.exec((result) => {
          const rect = Array.isArray(result) ? result[0] : result
          finish(resolveIndexAnchorMeasure(rect))
        })
      })
    },
    cancel,
    dispose() {
      if (disposed) return
      disposed = true
      cancel()
    }
  }
}

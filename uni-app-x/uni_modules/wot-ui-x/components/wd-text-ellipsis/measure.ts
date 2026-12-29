/**
 * TextEllipsis 的平台测量适配。
 *
 * 只使用公开 API：`uni.createSelectorQuery().in(scope)` 批量读取本组件节点矩形，不访问 DOM、VNode 或实例私有字段；
 * App / Web 的尺寸变化由 `wd-resize` 的公开 observer 适配通知，小程序在宽度未知时用 `uni.createIntersectionObserver`
 * 等待节点可见；所有平台额外监听 `uni.onWindowResize`。查询失败返回 null，由调用方保持未测量状态。
 *
 * uni-app x 编译器与 H5 摇树发行包仅对直接书写的 `uni.xxx` 调用执行按需注入，
 * 因此这里不把 `uni` 赋给中间变量再调用。
 */

/** 节点矩形中参与计算的字段。 */
export interface TextEllipsisRect {
  width: number
  height: number
}

/** 一次批量查询中的单个节点；all 为 true 时按顺序返回全部匹配节点。 */
export interface TextEllipsisQueryItem {
  selector: string
  all?: boolean
}

export type TextEllipsisQueryResult = TextEllipsisRect | TextEllipsisRect[] | null

interface TextEllipsisQueryNode {
  boundingClientRect: () => TextEllipsisQuery
}

interface TextEllipsisQuery {
  in?: (scope: unknown) => TextEllipsisQuery
  select: (selector: string) => TextEllipsisQueryNode
  selectAll: (selector: string) => TextEllipsisQueryNode
  exec: (done: (result: unknown) => void) => void
}

interface TextEllipsisIntersectionResult {
  intersectionRatio?: number
}

interface TextEllipsisIntersectionObserver {
  relativeToViewport: (margins?: Record<string, number>) => TextEllipsisIntersectionObserver
  observe: (selector: string, callback: (result: TextEllipsisIntersectionResult) => void) => void
  disconnect: () => void
}

interface TextEllipsisHost {
  createSelectorQuery?: () => TextEllipsisQuery
  createIntersectionObserver?: (scope: unknown, options?: Record<string, unknown>) => TextEllipsisIntersectionObserver
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: TextEllipsisHost

let nextId = 0

/** 每个实例使用独立的节点 id，作为模板 ref 不可用时尺寸 observer 的公开回退目标；不进入公共 API。 */
export function createTextEllipsisId(): string {
  return `wd-text-ellipsis-${++nextId}`
}

/** 当前运行时是否提供 selector query。 */
export function isSelectorQueryAvailable(): boolean {
  return typeof uni !== 'undefined' && typeof uni.createSelectorQuery === 'function'
}

function toRect(value: unknown): TextEllipsisRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  const width = Number(source.width)
  const height = Number(source.height)
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null
  return { width, height }
}

function parseResult(raw: unknown, items: TextEllipsisQueryItem[]): TextEllipsisQueryResult[] | null {
  if (!Array.isArray(raw) || raw.length < items.length) return null
  return items.map((item, index) => {
    const value = raw[index]
    if (!item.all) return toRect(value)
    if (!Array.isArray(value)) return null
    const rects: TextEllipsisRect[] = []
    for (const entry of value) {
      const rect = toRect(entry)
      if (!rect) return null
      rects.push(rect)
    }
    return rects
  })
}

/**
 * 在组件作用域内批量读取节点矩形，所有节点共用一次 exec。
 * @param scope 组件实例 proxy
 * @param items 待查询节点
 * @returns 与 items 顺序一致的结果；查询不可用、同步抛错或结构不符时返回 null
 */
export function queryTextEllipsisRects(scope: unknown, items: TextEllipsisQueryItem[]): Promise<TextEllipsisQueryResult[] | null> {
  return new Promise((resolve) => {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      resolve(null)
      return
    }
    try {
      let query = uni.createSelectorQuery()
      if (scope !== undefined && scope !== null && typeof query.in === 'function') query = query.in(scope)
      for (const item of items) {
        const node = item.all ? query.selectAll(item.selector) : query.select(item.selector)
        node.boundingClientRect()
      }
      query.exec((result) => resolve(parseResult(result, items)))
    } catch {
      resolve(null)
    }
  })
}

/**
 * 监听窗口尺寸变化。
 * @param handler 回调
 * @returns 取消监听函数
 */
export function listenWindowResize(handler: () => void): () => void {
  if (typeof uni === 'undefined' || typeof uni.onWindowResize !== 'function') return () => {}
  uni.onWindowResize(handler)
  return () => {
    if (typeof uni !== 'undefined' && typeof uni.offWindowResize === 'function') uni.offWindowResize(handler)
  }
}

/**
 * 宽度未知时等待节点进入视口；首次可见后自动断开。
 * @param scope 组件实例 proxy
 * @param selector 被观察节点选择器
 * @param onVisible 可见回调
 * @returns 断开函数；平台不支持时返回 null
 */
export function observeVisibility(scope: unknown, selector: string, onVisible: () => void): (() => void) | null {
  if (typeof uni === 'undefined' || typeof uni.createIntersectionObserver !== 'function') return null
  let observer: TextEllipsisIntersectionObserver | null = null
  const disconnect = () => {
    const current = observer
    observer = null
    try {
      if (current) current.disconnect()
    } catch {
      // 断开失败不影响卸载。
    }
  }
  try {
    observer = uni.createIntersectionObserver(scope, { thresholds: [0] })
    observer.relativeToViewport().observe(selector, (result) => {
      if (!observer || !(Number(result ? result.intersectionRatio : 0) > 0)) return
      disconnect()
      onVisible()
    })
  } catch {
    disconnect()
    return null
  }
  return disconnect
}

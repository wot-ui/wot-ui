/**
 * TextEllipsis 的平台测量适配。
 *
 * 只使用公开 API：`uni.createSelectorQuery` 批量读取本组件作用域内的节点矩形，
 * H5 使用 `ResizeObserver` 观察容器宽度，其他平台在宽度未知时使用 `uni.createIntersectionObserver`
 * 等待节点可见，所有平台额外监听 `uni.onWindowResize`。查询失败返回 null，由调用方保持未测量状态。
 *
 * H5 发行包开启摇树后，全局 `uni` 只是空对象，编译器仅为直接书写的 `uni.xxx` 注入实现，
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

interface QueryNode {
  boundingClientRect: (callback?: (result: unknown) => void) => SelectorQuery
}

interface SelectorQuery {
  in?: (scope: unknown) => SelectorQuery
  select: (selector: string) => QueryNode
  selectAll: (selector: string) => QueryNode
  exec: (callback?: (result: unknown) => void) => void
}

interface IntersectionResult {
  intersectionRatio?: number
}

interface IntersectionObserver {
  relativeToViewport: (margins?: Record<string, number>) => IntersectionObserver
  observe: (selector: string, callback: (result: IntersectionResult) => void) => void
  disconnect: () => void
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
 * @returns 与 items 顺序一致的结果；查询不可用或结构不符时返回 null
 */
export function queryTextEllipsisRects(scope: unknown, items: TextEllipsisQueryItem[]): Promise<TextEllipsisQueryResult[] | null> {
  return new Promise((resolve) => {
    if (!isSelectorQueryAvailable()) {
      resolve(null)
      return
    }
    try {
      const base = uni.createSelectorQuery() as unknown as SelectorQuery
      const query = scope && typeof base.in === 'function' ? base.in(scope) : base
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
  let observer: IntersectionObserver | null = null
  const disconnect = () => {
    const current = observer
    observer = null
    try {
      current?.disconnect()
    } catch {
      // 断开失败不影响卸载。
    }
  }
  try {
    observer = uni.createIntersectionObserver(scope as any, { thresholds: [0] }) as unknown as IntersectionObserver
    observer.relativeToViewport().observe(selector, (result) => {
      if (!observer || !(Number(result?.intersectionRatio) > 0)) return
      disconnect()
      onVisible()
    })
  } catch {
    disconnect()
    return null
  }
  return disconnect
}

interface ResizeObserverLike {
  observe: (target: Element) => void
  disconnect: () => void
}

type ResizeObserverConstructorLike = new (callback: (entries: Array<{ contentRect?: { width?: number } }>) => void) => ResizeObserverLike

/**
 * 解析模板 ref 对应的 DOM 节点（仅 H5）。
 * @param value 模板 ref
 */
export function resolveDomElement(value: unknown): Element | null {
  if (typeof Element === 'undefined' || !value) return null
  if (value instanceof Element) return value
  const element = (value as { $el?: unknown }).$el
  return element instanceof Element ? element : null
}

/**
 * 使用浏览器 ResizeObserver 观察容器宽度变化（仅 H5）。
 * 通知推迟到下一帧并合并同帧多次变化：在回调内同步重新测量会在同一帧再次改变被观察节点的高度，
 * 浏览器会报告 “ResizeObserver loop completed with undelivered notifications”。
 * @param target DOM 节点
 * @param onWidth 宽度变化回调
 * @returns 断开函数；不支持时返回 null
 */
export function observeElementWidth(target: Element | null, onWidth: (width: number) => void): (() => void) | null {
  const Observer = typeof ResizeObserver === 'undefined' ? undefined : (ResizeObserver as unknown as ResizeObserverConstructorLike)
  if (!target || !Observer) return null
  const canDefer = typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function'
  let frame: number | null = null
  let latestWidth = 0
  try {
    const observer = new Observer((entries) => {
      const width = Number(entries[0]?.contentRect?.width)
      if (!Number.isFinite(width)) return
      if (!canDefer) {
        onWidth(width)
        return
      }
      latestWidth = width
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        onWidth(latestWidth)
      })
    })
    observer.observe(target)
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      observer.disconnect()
    }
  } catch {
    return null
  }
}

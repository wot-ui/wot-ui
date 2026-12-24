interface WaterfallQueryNode {
  boundingClientRect: (callback?: (result: unknown) => void) => WaterfallQuery
}

interface WaterfallQuery {
  in?: (scope: unknown) => WaterfallQuery
  select: (selector: string) => WaterfallQueryNode
  selectAll: (selector: string) => WaterfallQueryNode
  exec: (callback?: (result: unknown) => void) => void
}

interface WaterfallQueryHost {
  createSelectorQuery?: () => WaterfallQuery
}

declare const uni: WaterfallQueryHost | undefined

export interface WaterfallMeasureController {
  /** 测量指定选择器的各列实时渲染高度（px），失败或超时返回 null */
  measureColumns: (columnCount: number, selector?: string) => Promise<number[] | null>
  /** 测量瀑布流根节点容器宽度（px），失败或超时返回 null */
  measureContainerWidth: () => Promise<number | null>
  /** 仅取消当前在途列高测量请求（保留有效容器宽度查询） */
  cancelColumns: () => void
  /** 仅取消当前在途容器宽度测量请求 */
  cancelWidth: () => void
  /** 取消当前所有在途测量请求 */
  cancel: () => void
  /** 卸载销毁，阻止后续回调生效 */
  dispose: () => void
}

function parseHeights(raw: unknown, columnCount: number): number[] | null {
  const list = Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw
  if (!Array.isArray(list) || list.length < columnCount) {
    return null
  }
  const heights: number[] = []
  for (let i = 0; i < columnCount; i++) {
    const rect = list[i] as Record<string, unknown> | null | undefined
    const height = rect && typeof rect === 'object' ? rect.height : undefined
    if (typeof height !== 'number' || !Number.isFinite(height) || height < 0) {
      return null
    }
    heights.push(height)
  }
  return heights
}

function parseWidth(raw: unknown): number | null {
  const target = Array.isArray(raw) ? raw[0] : raw
  if (!target || typeof target !== 'object') {
    return null
  }
  const width = (target as Record<string, unknown>).width
  if (typeof width !== 'number' || !Number.isFinite(width) || width <= 0) {
    return null
  }
  return width
}

/**
 * 创建列高与容器宽度测量适配器（仅通过公开 uni.createSelectorQuery 测量组件自身节点）
 * @param {unknown} scope 组件实例 proxy
 * @param {number} timeout 单次测量超时时间（ms）
 * @returns {WaterfallMeasureController} 测量控制器
 */
export function createWaterfallMeasureController(scope: unknown, timeout = 300): WaterfallMeasureController {
  const columnCancellations = new Set<() => void>()
  const widthCancellations = new Set<() => void>()
  let disposed = false

  function cancelBucket(bucket: Set<() => void>) {
    for (const abort of [...bucket]) {
      abort()
    }
  }

  function cancelColumns() {
    cancelBucket(columnCancellations)
  }

  function cancelWidth() {
    cancelBucket(widthCancellations)
  }

  function cancel() {
    cancelColumns()
    cancelWidth()
  }

  function runQuery<T>(bucket: Set<() => void>, executor: (query: WaterfallQuery, finish: (value: T | null) => void) => void): Promise<T | null> {
    if (disposed) {
      return Promise.resolve(null)
    }

    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), timeout)
      const abort = () => finish(null)
      bucket.add(abort)

      function finish(value: T | null) {
        if (finished) return
        finished = true
        clearTimeout(timer)
        bucket.delete(abort)
        resolve(value)
      }

      try {
        if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
          finish(null)
          return
        }
        const rawQuery = uni.createSelectorQuery()
        const query = scope && typeof rawQuery.in === 'function' ? rawQuery.in(scope) : rawQuery
        executor(query, finish)
      } catch {
        finish(null)
      }
    })
  }

  function measureColumns(columnCount: number, selector = '.wd-waterfall__column--active'): Promise<number[] | null> {
    if (columnCount <= 0) {
      return Promise.resolve(null)
    }
    return runQuery<number[]>(columnCancellations, (query, finish) => {
      query.selectAll(selector).boundingClientRect()
      query.exec((result) => {
        finish(parseHeights(result, columnCount))
      })
    })
  }

  function measureContainerWidth(): Promise<number | null> {
    return runQuery<number>(widthCancellations, (query, finish) => {
      // 查询组件内部 100% 宽度的子分段节点，确保跨端 query.in(scope).select() 均可命中
      query.select('.wd-waterfall__section').boundingClientRect()
      query.exec((result) => {
        finish(parseWidth(result))
      })
    })
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancel()
  }

  return {
    measureColumns,
    measureContainerWidth,
    cancelColumns,
    cancelWidth,
    cancel,
    dispose
  }
}

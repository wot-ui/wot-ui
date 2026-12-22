import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { RowCellMeasure, ResolvedColumn } from './layout'
import type { SortDirection, SpanMethodResult, TableColumnData } from './types'
import { createChildCollection } from '../../common/child-collection'
import type { ChildDescriptor } from '../../common/child-collection'
import type { ChildrenContext } from '../../composables/use-children'
import type { TableOrderReader } from './order'
import type { createFixedScrollSync } from './fixed-scroll'

/** 列注册项：只提交读取函数与自身测量函数，不暴露组件实例。 */
export interface TableColumnEntry extends ChildDescriptor {
  read: () => TableColumnData
  measure?: () => Promise<RowCellMeasure[]>
}

/** 表格通过 provide 暴露给列组件的显式上下文。 */
export interface TableContext {
  /** 顺序查询状态；pending 时列只渲染稳定锚点，不渲染单元格。 */
  orderState: Ref<'pending' | 'ready' | 'failed'>
  /** 已排序的列布局；包含索引列。 */
  columns: Ref<ResolvedColumn[]>
  /** 稳定 id 到布局的索引。 */
  columnById: ComputedRef<Map<string, ResolvedColumn>>
  /** 当前数据，列直接按绝对行号读取，不复制。 */
  data: ComputedRef<Record<string, any>[]>
  /** 是否为虚拟滚动。 */
  virtual: ComputedRef<boolean>
  /** 已解析的虚拟行高。 */
  rowHeight: ComputedRef<number>
  /** 当前可见行范围（含 buffer）；非虚拟模式覆盖全部行。 */
  visibleRange: ComputedRef<{ start: number; end: number }>
  /** 微信虚拟滚动的循环缓冲区容量；其他平台为 0。 */
  virtualSlotCount: ComputedRef<number>
  /** 表格边框开关。 */
  border: ComputedRef<boolean>
  /** 斑马纹开关。 */
  stripe: ComputedRef<boolean>
  /** 两行省略开关。 */
  ellipsis: ComputedRef<boolean>
  /** 每行顶部偏移；非虚拟模式由内容测高更新。 */
  rowTops: ComputedRef<number[]>
  /** 每行高度。 */
  rowHeights: ComputedRef<number[]>
  /** 表体总高度。 */
  bodyHeight: ComputedRef<number>
  /** 横向滚动偏移，固定列据此抵消。 */
  scrollLeft: Ref<number>
  /** 最大可横向滚动距离（contentWidth - viewportWidth），用于右侧固定列补偿与右边界阴影。 */
  maxScrollLeft: ComputedRef<number>
  /** 仅在零/非零边界更新的左侧阴影状态。 */
  hasHorizontalOffset: Ref<boolean>
  /** 仅在到达/离开右边界更新的右侧阴影状态。 */
  hasRightHorizontalOffset: Ref<boolean>
  /** App 直接同步固定列元素，避免滚动逐帧进入 Vue 更新队列。 */
  fixedScroll: ReturnType<typeof createFixedScrollSync>
  /** 读取当前单元格合并结果，参数为绝对行列下标。 */
  getSpan: (rowIndex: number, columnIndex: number) => SpanMethodResult
  /** 读取列排序方向。 */
  getSortDirection: (id: string) => SortDirection
  setSortDirection: (id: string, direction: SortDirection) => void
  /** 行点击转发。 */
  rowClick: (rowIndex: number) => void
}

export const tableKey = Symbol('wot-table-x') as InjectionKey<ChildrenContext<TableContext, TableColumnEntry>>

/** 为每个列实例生成稳定身份；排序/重排时只比较 id，不读取数值大小。 */
let columnSequence = 0
export function createTableColumnId() {
  return 'wot-table-column-x-' + ++columnSequence
}

let tableSequence = 0
export function createTableId() {
  return 'wot-table-x-' + ++tableSequence
}

/** 列顺序读取失败时记录原因，不使用注册顺序冒充实际元素顺序。 */
export interface TableOrderFailure {
  code: 'order-unavailable'
  message: string
}

/**
 * 表格局部注册表。查询失败/超时/卸载都返回 null；由表格决定是否显式回退，
 * 这里不缓存旧顺序。
 */
export function createTableRegistry(readOrder: TableOrderReader, fail: (error: TableOrderFailure) => void) {
  const collection = createChildCollection<TableColumnEntry>()
  let disposed = false
  let revision = 0
  let cancel: (() => void) | undefined
  function invalidate() {
    revision++
    cancel?.()
    cancel = undefined
  }
  const unsubscribe = collection.subscribe(invalidate)
  function refresh(): Promise<TableColumnData[] | null> {
    invalidate()
    if (disposed) return Promise.resolve(null)
    const current = revision
    const snapshot = collection.snapshot()
    const entries = new Map(snapshot.map((entry) => [entry.id, entry]))
    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), 500)
      const abort = () => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolve(null)
      }
      cancel = abort
      function finish(ids: string[] | null) {
        if (finished || disposed || current !== revision) return
        finished = true
        clearTimeout(timer)
        cancel = undefined
        const own = ids?.filter((id) => entries.has(id))
        if (!own || own.length !== snapshot.length || new Set(own).size !== snapshot.length) {
          fail({
            code: 'order-unavailable',
            message: 'Table 无法确认完整列顺序。预期 ' + snapshot.map((entry) => entry.id).join(',') + '；查询 ' + (ids?.join(',') ?? 'null')
          })
          resolve(null)
          return
        }
        resolve(own.map((id) => entries.get(id)!.read()))
      }
      try {
        readOrder(finish)
      } catch {
        finish(null)
      }
    })
  }
  function dispose() {
    disposed = true
    invalidate()
    unsubscribe()
    collection.dispose()
  }
  return { collection, refresh, dispose }
}

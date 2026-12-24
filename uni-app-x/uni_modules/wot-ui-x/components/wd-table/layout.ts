import type {
  SortDirection,
  SpanMethodResult,
  TableColumnAlign,
  TableColumnData,
  TableColumnFixed,
  TableColumnFixedPosition,
  TableHeaderColumn
} from './types'

export interface InvalidWidth {
  index: number
  value: unknown
}

export interface ColumnWidthResult {
  widths: number[]
  contentWidth: number
  invalid: InvalidWidth[]
}

export interface VirtualWindow {
  start: number
  end: number
  slotCount: number
}

export interface RowCellMeasure {
  row: number
  rowspan: number
  height: number
}

export interface ResolvedColumn extends TableHeaderColumn {
  /** 稳定 id 查找用；与 index 相同。 */
  id: string
}

export interface ResolvedTableColumns {
  columns: ResolvedColumn[]
  contentWidth: number
  invalid: InvalidWidth[]
}

/** 只接受有限数字；其余值返回 null，由调用方明确回退并告警。 */
function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '' && !/px$|rpx$|%$/.test(value.trim())) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function rpxToPx(value: number, windowWidth: number) {
  const base = Number.isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 375
  return (value * base) / 750
}

/**
 * 解析单个列宽为像素。支持 number、无单位数字、px、rpx、百分比，以及
 * `calc(百分比 ± 若干 px/rpx)`（旧 Demo 的 calc(100% - 220px)）。
 * 不支持 auto/vw/vh/em 等无可靠基准的写法，返回 null 由调用方告警并回退。
 */
export function resolveColumnWidth(value: string | number | undefined | null, viewportWidth: number, windowWidth: number): number | null {
  const base =
    Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : Number.isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 375
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null
  if (typeof value !== 'string') return null
  const input = value.trim()
  if (!input) return null
  const direct = finiteNumber(input)
  if (direct !== null) return direct >= 0 ? direct : null
  let match = /^(\d+(?:\.\d+)?)px$/.exec(input)
  if (match) return Number(match[1])
  match = /^(\d+(?:\.\d+)?)rpx$/.exec(input)
  if (match) return rpxToPx(Number(match[1]), windowWidth)
  match = /^(\d+(?:\.\d+)?)%$/.exec(input)
  if (match) return (base * Number(match[1])) / 100
  if (!/^calc\(/i.test(input) || !/\)$/.test(input)) return null
  const expression = input.slice(5, -1).trim()
  let total = 0
  let percentCount = 0
  let consumed = 0
  const token = /([+-]?)\s*(\d+(?:\.\d+)?)(%|px|rpx)?/g
  let term: RegExpExecArray | null
  while ((term = token.exec(expression))) {
    if (term.index !== consumed) return null
    consumed = token.lastIndex
    const sign = term[1] === '-' ? -1 : 1
    const amount = Number(term[2]) * sign
    const unit = term[3] || 'px'
    if (!Number.isFinite(amount)) return null
    if (unit === '%') {
      percentCount++
      if (percentCount > 1) return null
      total += (base * amount) / 100
    } else if (unit === 'rpx') {
      total += rpxToPx(amount, windowWidth)
    } else {
      total += amount
    }
    while (expression[consumed] === ' ') consumed++
    if (consumed < expression.length && !/[+-]/.test(expression[consumed])) return null
  }
  if (percentCount === 0 || consumed !== expression.replace(/\s+$/, '').length) return null
  return total >= 0 ? total : null
}

/** 解析整表宽度集合；无法解析的列记录 index/value，不静默当作 100px。 */
export function resolveColumnWidths(values: Array<string | number>, viewportWidth: number, windowWidth: number): ColumnWidthResult {
  const widths: number[] = []
  const invalid: InvalidWidth[] = []
  values.forEach((value, index) => {
    const resolved = resolveColumnWidth(value, viewportWidth, windowWidth)
    if (resolved === null) {
      invalid.push({ index, value })
      widths.push(100)
    } else {
      widths.push(resolved)
    }
  })
  return { widths, contentWidth: widths.reduce((sum, width) => sum + width, 0), invalid }
}

/** 解析 height / rowHeight 等长度；百分比等无基准时返回 null。 */
export function resolveLength(value: string | number | undefined | null, percentBase: number, windowWidth: number): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null
  if (typeof value !== 'string') return null
  const input = value.trim()
  if (!input) return null
  const direct = finiteNumber(input)
  if (direct !== null) return direct >= 0 ? direct : null
  let match = /^(\d+(?:\.\d+)?)px$/.exec(input)
  if (match) return Number(match[1])
  match = /^(\d+(?:\.\d+)?)rpx$/.exec(input)
  if (match) return rpxToPx(Number(match[1]), windowWidth)
  match = /^(\d+(?:\.\d+)?)%$/.exec(input)
  if (match) return percentBase > 0 ? (percentBase * Number(match[1])) / 100 : null
  return null
}

/** 行高必须为有限正数；数字字符串和 px 字符串均可用，非法值回退 44。 */
export function resolveRowHeight(value: string | number | undefined | null): number {
  const parsed = resolveLength(value, 0, 375)
  return parsed !== null && parsed > 0 ? parsed : 44
}

/** buffer 小数向下取整、负数归零、非有限按 5，并限制在总行数内。 */
export function resolveBuffer(value: string | number | undefined | null, total: number): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN
  if (!Number.isFinite(parsed)) return 5
  return Math.max(0, Math.min(Math.floor(parsed), Math.max(0, total)))
}

/**
 * 虚拟窗口。绝对行号只依赖 scrollTop/rowHeight，窗口平移时不重算行位置。
 * 末项使用 ceil 后仍夹在 total-1，避免生成超出数据的行。
 */
export function resolveVirtualWindow(input: {
  total: number
  scrollTop: number
  viewportHeight: number
  rowHeight: string | number
  buffer: string | number
}): VirtualWindow {
  const total = Math.max(0, Math.floor(Number(input.total) || 0))
  if (total === 0) return { start: 0, end: -1, slotCount: 0 }
  const rowHeight = resolveRowHeight(input.rowHeight)
  const buffer = resolveBuffer(input.buffer, total)
  const viewport = Number.isFinite(input.viewportHeight) && input.viewportHeight > 0 ? input.viewportHeight : 400
  const scrollTop = Number.isFinite(input.scrollTop) ? Math.max(0, input.scrollTop) : 0
  const start = Math.min(total - 1, Math.max(0, Math.floor(scrollTop / rowHeight) - buffer))
  const end = Math.min(total - 1, Math.max(start, Math.ceil((scrollTop + viewport) / rowHeight) + buffer))
  const slotCount = Math.min(total, Math.ceil(viewport / rowHeight) + buffer * 2 + 2)
  return { start, end, slotCount: Math.max(0, slotCount) }
}

/** 合并结果标准化：void 为 1/1，0 保留为隐藏，负数/非有限回退 1。 */
export function normalizeSpanResult(result: SpanMethodResult | void): SpanMethodResult {
  if (!result) return { rowspan: 1, colspan: 1 }
  const normalize = (value: number) => {
    if (value === 0) return 0
    if (!Number.isFinite(value) || value < 0) return 1
    return Math.max(1, Math.floor(value))
  }
  return { rowspan: normalize(result.rowspan), colspan: normalize(result.colspan) }
}

/** 合并不得越过表格边界；0 保持 0 供调用方隐藏。 */
export function clampSpan(span: SpanMethodResult, rowIndex: number, columnIndex: number, rowCount: number, columnCount: number): SpanMethodResult {
  if (span.rowspan === 0 || span.colspan === 0) return { rowspan: 0, colspan: 0 }
  return {
    rowspan: Math.max(1, Math.min(span.rowspan, Math.max(1, rowCount - rowIndex))),
    colspan: Math.max(1, Math.min(span.colspan, Math.max(1, columnCount - columnIndex)))
  }
}

/** 累计偏移；返回长度与输入一致，第一个为 0。 */
export function cumulativeOffsets(values: number[]): number[] {
  const offsets: number[] = []
  let total = 0
  for (const value of values) {
    offsets.push(total)
    total += value
  }
  return offsets
}

/** 单元格横向跨度：从 start 列开始 colspan 列的像素宽度和。 */
export function spanWidth(widths: number[], start: number, colspan: number): number {
  let total = 0
  for (let index = start; index < Math.min(widths.length, start + colspan); index++) total += widths[index]
  return total
}

/** 单元格纵向跨度：从 start 行开始 rowspan 行的像素高度和。 */
export function spanHeight(heights: number[], start: number, rowspan: number): number {
  let total = 0
  for (let index = start; index < Math.min(heights.length, start + rowspan); index++) total += heights[index]
  return total
}

/**
 * 非虚拟模式的内容测高：高为内容实际高度，跨行单元格的不足高度均摊到覆盖行。
 * 行高永远不小于 base；结果取整，避免小数像素在原生端累积。
 */
export function resolveRowHeights(cells: RowCellMeasure[], rowCount: number, base: number): number[] {
  const count = Math.max(0, Math.floor(rowCount))
  const minimum = Number.isFinite(base) && base > 0 ? base : 44
  const heights = new Array<number>(count).fill(minimum)
  if (count === 0) return heights
  /** 测量回调可能晚于数据缩短；越界行直接忽略，不能把旧行高度写到最后一行。 */
  const normalize = (cell: RowCellMeasure) => {
    const row = Math.floor(cell.row)
    if (!Number.isFinite(row) || row < 0 || row >= count) return null
    return {
      row,
      span: Math.max(1, Math.min(Math.floor(cell.rowspan || 1), count - row)),
      measured: Number.isFinite(cell.height) ? Math.ceil(cell.height) : 0
    }
  }
  for (const cell of cells) {
    const normalized = normalize(cell)
    if (!normalized || normalized.span > 1) continue
    heights[normalized.row] = Math.max(heights[normalized.row], normalized.measured, minimum)
  }
  const spanning = cells
    .map(normalize)
    .filter((cell): cell is { row: number; span: number; measured: number } => !!cell && cell.span > 1)
    .sort((left, right) => left.span - right.span || left.row - right.row)
  for (const cell of spanning) {
    const measured = cell.measured
    let current = 0
    for (let index = cell.row; index < cell.row + cell.span; index++) current += heights[index]
    if (measured <= current) continue
    const deficit = Math.ceil((measured - current) / cell.span)
    for (let index = cell.row; index < cell.row + cell.span; index++) heights[index] += deficit
  }
  return heights
}

/** 将列 fixed 配置归一化为 'left' | 'right' | false；true 等同于 'left'。 */
export function resolveFixedPosition(fixed: TableColumnFixed | undefined): TableColumnFixedPosition {
  if (fixed === true || fixed === 'left') return 'left'
  if (fixed === 'right') return 'right'
  return false
}

/**
 * 计算固定列在给定横向滚动偏移与最大可滚距离下的水平补偿位移（px）。
 * 左侧固定列正向抵消 scrollLeft；右侧固定列在内容溢出时负向拉回可视区右侧。
 */
export function resolveFixedTransform(fixedPosition: TableColumnFixedPosition, scrollLeft: number, maxScrollLeft: number): number {
  if (fixedPosition === 'left') return scrollLeft
  if (fixedPosition === 'right') return maxScrollLeft > 0 ? Math.min(0, scrollLeft - maxScrollLeft) : 0
  return 0
}

/** 解析列布局；固定列以稳定 id 判定边界，重复 prop 不会互相误判。 */
export function resolveTableColumns(
  data: TableColumnData[],
  viewportWidth: number,
  windowWidth: number,
  sortDirections: Record<string, SortDirection>
): ResolvedTableColumns {
  const result = resolveColumnWidths(
    data.map((column) => column.width),
    viewportWidth,
    windowWidth
  )
  const contentWidth = result.contentWidth
  let left = 0
  const columns = data.map((column, index) => {
    const pixelWidth = result.widths[index]
    const fixedPosition = resolveFixedPosition(column.fixed)
    const resolved: ResolvedColumn = {
      ...column,
      index,
      pixelWidth,
      left,
      right: Math.max(0, contentWidth - (left + pixelWidth)),
      fixedPosition,
      sortDirection: sortDirections[column.id] || 0,
      isLast: index === data.length - 1,
      isLastFixed: false,
      isFirstFixedRight: false
    }
    left += pixelWidth
    return resolved
  })
  const lastFixedLeft = [...columns].reverse().find((column) => column.fixedPosition === 'left')
  const firstFixedRight = columns.find((column) => column.fixedPosition === 'right')
  for (const column of columns) {
    column.isLastFixed = !!lastFixedLeft && column.id === lastFixedLeft.id
    column.isFirstFixedRight = !!firstFixedRight && column.id === firstFixedRight.id
  }
  return { columns, contentWidth: left, invalid: result.invalid }
}

/** 对齐值只认三个合法值；其他值按旧样式默认左对齐。 */
export function resolveAlign(value: string | undefined): TableColumnAlign {
  return value === 'center' || value === 'right' ? value : 'left'
}

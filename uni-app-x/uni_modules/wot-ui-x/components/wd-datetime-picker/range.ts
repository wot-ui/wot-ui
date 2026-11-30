import { getColumnTypes } from '../wd-datetime-picker-view/util'
import type { DateTimeType, DatetimePickerViewColumn, DatetimePickerViewColumnType } from '../wd-datetime-picker-view/types'

/**
 * 判断某一列的新值是否越过另一侧的边界。
 *
 * 规则与旧版一致：只有「当前列之前的每一列都等于边界」时才比较当前列；
 * 开始侧越界指 `value > boundary`，结束侧越界指 `value < boundary`。
 * 当前列不属于该类型的列顺序时返回 false（不凭空拦截）。
 */
export function isOutOfBoundary(
  isStart: boolean,
  columnTypes: DatetimePickerViewColumnType[],
  columnType: DatetimePickerViewColumnType | undefined,
  value: number,
  currentArray: number[],
  boundary: number[]
): boolean {
  if (columnType === undefined) return false
  const columnIndex = columnTypes.indexOf(columnType)
  if (columnIndex === -1) return false

  const isPreColumnsBoundary = columnTypes.slice(0, columnIndex).every((column, index) => currentArray[index] === boundary[index])
  if (!isPreColumnsBoundary) return false

  const boundaryValue = boundary[columnIndex]
  return isStart ? value > boundaryValue : value < boundaryValue
}

/**
 * 区间滚轮变化后是否需要回退到另一侧的值。
 *
 * 旧版遍历 view 抛出的原始列，任意一列越界即整体回退；这里保持同样的整体回退语义，
 * 不做逐列夹紧，避免出现「开始时间被改到结束时间之后」的中间态。
 */
export function needsBoundaryAdjust(
  isStart: boolean,
  type: DateTimeType,
  useSecond: boolean,
  columns: DatetimePickerViewColumn[],
  currentArray: number[],
  boundaryArray: number[]
): boolean {
  const columnTypes = getColumnTypes(type, useSecond)
  return columns.some((column, index) => isOutOfBoundary(isStart, columnTypes, column.type, currentArray[index], currentArray, boundaryArray))
}

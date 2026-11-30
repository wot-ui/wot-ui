import { getColumnTypes, getPickerValue, padZero } from '../wd-datetime-picker-view/util'
import type { DateTimeType, DatetimePickerViewFormatter } from '../wd-datetime-picker-view/types'
import type { DatetimePickerDisplayFormatTabLabel, DatetimePickerValue } from './types'

/** 展示/默认值计算所需的 props 切片。 */
export interface DatetimeDisplayOptions {
  /** 选择类型。 */
  type: DateTimeType
  /** 是否启用秒。 */
  useSecond: boolean
  /** 选项值 key。 */
  valueKey: string
  /** 选项文本 key。 */
  labelKey: string
  /** 最小日期。 */
  minDate: number
  /** 最大日期。 */
  maxDate: number
  /** formatter。 */
  formatter?: DatetimePickerViewFormatter
  /** 区间标签格式化。 */
  displayFormatTabLabel?: DatetimePickerDisplayFormatTabLabel
}

/** time 类型的边界展示：旧版固定取 `HH:mm`，即使启用秒也不含秒。 */
export function formatHourMinute(value: number): string {
  const date = new Date(value)
  return `${padZero(date.getHours())}:${padZero(date.getMinutes())}`
}

/**
 * 计算某一侧的默认内部值。
 *
 * 区间模式下缺项回退到 min/max 边界（结束侧取 max）；非区间直接使用传入值，
 * 空值交给 view 的 `correctValue` 处理，避免在这里提前编造时间。
 */
export function getDefaultInnerValue(
  options: Pick<DatetimeDisplayOptions, 'type' | 'minDate' | 'maxDate'>,
  value: DatetimePickerValue | undefined,
  isRegion: boolean,
  isEnd: boolean
): string | number {
  if (isRegion) {
    const target = Array.isArray(value) ? value[isEnd ? 1 : 0] : ''
    const maxValue = options.type === 'time' ? formatHourMinute(options.maxDate) : options.maxDate
    const minValue = options.type === 'time' ? formatHourMinute(options.minDate) : options.minDate
    return target === '' || target === undefined || target === null ? (isEnd ? maxValue : minValue) : target
  }
  return value === undefined || value === null ? '' : (value as string | number)
}

/** 把内部值拆成 `{ label, value }` 选中项；label 走 formatter 与补零。 */
export function getPickerSelectedItems(value: string | number, options: DatetimeDisplayOptions): Record<string, any>[] {
  if (value === '' || value === undefined || value === null) return []
  const selected = getPickerValue(value, options.type, options.useSecond)
  const columnTypes = getColumnTypes(options.type, options.useSecond)
  return selected.map((item, index) => ({
    [options.labelKey]: options.formatter ? options.formatter(columnTypes[index], padZero(item)) : padZero(item),
    [options.valueKey]: item
  }))
}

/**
 * 旧版展示格式化：按类型拼接 label，区间标签优先走 `displayFormatTabLabel`。
 *
 * `items` 为空时返回空字符串；未覆盖的类型返回空字符串，不返回 undefined。
 */
export function defaultDisplayFormat(items: Record<string, any>[], options: DatetimeDisplayOptions, tabLabel = false): string {
  if (items.length === 0) return ''
  if (tabLabel && options.displayFormatTabLabel) {
    return options.displayFormatTabLabel(items)
  }

  // 选项可能少于类型需要的列数（例如 time 区间默认值只有 HH:mm，秒在子组件纠正后才回填）；
  // 缺列时按空串拼接，避免渲染期读取 undefined.label 直接抛错。
  const label = (index: number) => (items[index] ? String(items[index][options.labelKey]) : '')

  switch (options.type) {
    case 'year':
      return label(0)
    case 'date':
      return `${label(0)}-${label(1)}-${label(2)}`
    case 'year-month':
      return `${label(0)}-${label(1)}`
    case 'time':
      return options.useSecond ? `${label(0)}:${label(1)}:${label(2)}` : `${label(0)}:${label(1)}`
    case 'datetime':
      return options.useSecond
        ? `${label(0)}-${label(1)}-${label(2)} ${label(3)}:${label(4)}:${label(5)}`
        : `${label(0)}-${label(1)}-${label(2)} ${label(3)}:${label(4)}`
    default:
      return ''
  }
}

/** 值是否相等：数组按项比较，标量按严格相等；用于跳过外部值的无效重复刷新。 */
export function isSameDatetimeValue(left: DatetimePickerValue | undefined, right: DatetimePickerValue | undefined): boolean {
  if (left === right) return true
  if (!Array.isArray(left) || !Array.isArray(right)) return false
  if (left.length !== right.length) return false
  return left.every((item, index) => item === right[index])
}

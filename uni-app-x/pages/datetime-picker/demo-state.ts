import { ref, type Ref } from 'vue'
import type { DatetimePickerDisplayFormatTabLabel, DatetimePickerValue } from '../../uni_modules/wot-ui-x/components/wd-datetime-picker/types'
import type { DatetimePickerViewFilter, DatetimePickerViewFormatter } from '../../uni_modules/wot-ui-x/components/wd-datetime-picker-view/types'

/** 旧 Demo 固定 2 秒的确定前校验等待。 */
export const DATETIME_BEFORE_CONFIRM_DELAY = 2000

/** 两位补零；旧 Demo 用 dayjs，这里改为本地时间格式化，避免引入依赖。 */
export function pad2(value: number | string): string {
  return String(value).length < 2 ? `0${value}` : String(value)
}

/** `YYYY-MM-DD`，本地时区。 */
export function formatDateOnly(value: number | string): string {
  const date = new Date(value)
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** `HH:mm` / `HH:mm:ss`，本地时区。 */
export function formatClock(value: number | string, useSecond = false): string {
  const date = new Date(value)
  const base = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  return useSecond ? `${base}:${pad2(date.getSeconds())}` : base
}

/**
 * 旧 Demo 的 `formatDate(value, type, useSecond)`，逐类型保留输出格式。
 *
 * 本地时间语义：不使用 `toISOString`，避免 UTC 偏移改变日期。
 */
export function formatDatetimeDemoValue(value: string | number, type: string, useSecond = false): string {
  if (!value) return ''
  switch (type) {
    case 'date':
      return formatDateOnly(value)
    case 'year-month':
      return `${new Date(value).getFullYear()}-${pad2(new Date(value).getMonth() + 1)}`
    case 'year':
      return String(new Date(value).getFullYear())
    case 'datetime':
      return `${formatDateOnly(value)} ${formatClock(value, useSecond)}`
    case 'time':
      return String(value)
    default:
      return ''
  }
}

/** 旧 Demo 的区间展示：`YYYY-MM-DD HH:mm:ss - YYYY-MM-DD HH:mm:ss`。 */
export function formatDatetimeRange(value: Array<string | number>): string {
  if (!Array.isArray(value)) return ''
  const [start, end] = value
  if (!start && !end) return ''
  const format = (item: string | number) => `${formatDateOnly(item)} ${formatClock(item, true)}`
  return `${start ? format(start) : ''} - ${end ? format(end) : ''}`
}

/** 旧 Demo 的“展示格式”示例：`YYYY年MM月DD日 HH:mm`。 */
export function formatDatetimeDisplay(value: string | number): string {
  if (!value) return ''
  const date = new Date(value)
  return `${date.getFullYear()}年${pad2(date.getMonth() + 1)}月${pad2(date.getDate())}日 ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/**
 * 旧 Demo 的 formatter：按列类型拼接中文单位。
 *
 * 旧版没有 `second` 分支与默认分支，启用秒时文案会变成空串；示例未组合到该场景，
 * 这里补上默认回退，避免 formatter 静默返回空字符串。
 */
export const datetimeFormatter: DatetimePickerViewFormatter = (type, value) => {
  switch (type) {
    case 'year':
      return `${value}年`
    case 'month':
      return `${value}月`
    case 'date':
      return `${value}日`
    case 'hour':
      return `${value}时`
    case 'minute':
      return `${value}分`
    case 'second':
      return `${value}秒`
    default:
      return `${value}`
  }
}

/** 旧 Demo 的过滤示例：分钟列只保留 5 的倍数。 */
export const datetimeMinuteFilter: DatetimePickerViewFilter = ({ type, values }) => {
  if (type === 'minute') {
    return values.filter((value) => value % 5 === 0)
  }
  return values
}

/** 旧 Demo 的区间标签格式化：`{年}年{月}月{日}日 {时}:{分}`。 */
export const datetimeDisplayFormatTabLabel: DatetimePickerDisplayFormatTabLabel = (items) =>
  `${items[0].label}年${items[1].label}月${items[2].label}日 ${items[3].label}:${items[4].label}`

/**
 * 旧 Demo 的确定前校验判定：大于今天的时间不通过。
 *
 * 区间数组经 `Number([a, b])` 得到 NaN，与旧版 `(value as number) > Date.now()` 的布尔结果一致。
 */
export function isDatetimeBeforeConfirmRejected(value: DatetimePickerValue): boolean {
  return Number(value) > Date.now()
}

export interface DatetimePickerDemoState {
  show1: Ref<boolean>
  show2: Ref<boolean>
  show3: Ref<boolean>
  show4: Ref<boolean>
  show5: Ref<boolean>
  show6: Ref<boolean>
  show7: Ref<boolean>
  show8: Ref<boolean>
  show14: Ref<boolean>
  show15: Ref<boolean>
  show16: Ref<boolean>
  show17: Ref<boolean>
  show18: Ref<boolean>
  show19: Ref<boolean>
  /** 旧 Demo 声明为 `ref<string>`，实际确认后会写入时间戳；这里如实标为 string | number。 */
  value1: Ref<string | number>
  value2: Ref<number>
  value3: Ref<number>
  value4: Ref<string>
  value5: Ref<number>
  value6: Ref<number>
  value7: Ref<number>
  value8: Ref<number>
  value14: Ref<Array<string | number>>
  value15: Ref<Array<string | number>>
  value16: Ref<number>
  value17: Ref<number>
  value18: Ref<number>
  value19: Ref<string>
  minDate: Ref<number>
  maxDate: Ref<number>
}

/** 旧 `src/subPages/datetimePicker/Index.vue` 的十四个示例初值。 */
export function createDatetimePickerDemo(): DatetimePickerDemoState {
  const now = new Date()
  return {
    show1: ref(false),
    show2: ref(false),
    show3: ref(false),
    show4: ref(false),
    show5: ref(false),
    show6: ref(false),
    show7: ref(false),
    show8: ref(false),
    show14: ref(false),
    show15: ref(false),
    show16: ref(false),
    show17: ref(false),
    show18: ref(false),
    show19: ref(false),
    value1: ref<string | number>(''),
    value2: ref<number>(Date.now()),
    value3: ref<number>(Date.now()),
    value4: ref<string>('09:20'),
    value5: ref<number>(Date.now()),
    value6: ref<number>(Date.now()),
    value7: ref<number>(Date.now()),
    value8: ref<number>(Date.now()),
    value14: ref<Array<string | number>>(['', '']),
    value15: ref<Array<string | number>>(['', Date.now()]),
    value16: ref<number>(Date.now()),
    value17: ref<number>(Date.now()),
    value18: ref<number>(Date.now()),
    value19: ref<string>('09:20:26'),
    // 旧 Demo：minDate 取当下、maxDate 取一年后的同月同日。
    minDate: ref<number>(Date.now()),
    maxDate: ref<number>(new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()).getTime())
  }
}

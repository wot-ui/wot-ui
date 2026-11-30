import type {
  DateTimeType,
  DatetimePickerViewColumn,
  DatetimePickerViewColumnFormatter,
  DatetimePickerViewColumnType,
  DatetimePickerViewFilter,
  DatetimePickerViewFormatter,
  DatetimePickerViewOption
} from './types'

/**
 * 日期计算的纯函数集合。
 *
 * 旧版把这段逻辑内联在 `wd-datetime-picker-view.vue` 里，只有一个 `getPickerValue` 放在
 * `util.ts`。迁移时把「入参与 props 无关」的日期计算全部抽到这里，便于用固定日期做闰年、
 * 月末、0 时间戳等边界测试；组件只负责把 props 打包成 `DatetimeValueOptions` 后调用。
 */
export interface DatetimeValueOptions {
  /** 选择类型。 */
  type: DateTimeType
  /** 最小日期时间戳。 */
  minDate: number
  /** 最大日期时间戳。 */
  maxDate: number
  /** 最小小时。 */
  minHour: number
  /** 最大小时。 */
  maxHour: number
  /** 最小分钟。 */
  minMinute: number
  /** 最大分钟。 */
  maxMinute: number
  /** 最小秒。 */
  minSecond: number
  /** 最大秒。 */
  maxSecond: number
  /** 是否启用秒。 */
  useSecond: boolean
}

/** 一列的范围，闭区间。 */
export interface DatetimeColumnRange {
  /** 列类型。 */
  type: DatetimePickerViewColumnType
  /** `[最小值, 最大值]`。 */
  range: number[]
}

/** 数值是否已定义（0 与空字符串都算已定义）。 */
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== undefined && value !== null
}

/** 左补零，默认补到两位；与旧库 `padZero` 一致。 */
export function padZero(value: number | string, length = 2): string {
  let text = String(value)
  while (text.length < length) text = `0${text}`
  return text
}

/** 夹紧到闭区间；与旧库 `range` 一致。 */
export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** 判断时间戳/日期是否合法；旧库用 `Number.isNaN(date)`，字符串不会被判为 NaN。 */
export function isValidDate(value: string | number | Date): boolean {
  return value !== '' && isDefined(value) && Number.isFinite(Number(value)) && !Number.isNaN(new Date(Number(value)).getTime())
}

/** 生成 n 个元素并填充；n 为负时返回空数组。 */
export function times(n: number, iteratee: (index: number) => number): number[] {
  let index = -1
  const length = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
  const result: number[] = Array(length)
  while (++index < length) {
    result[index] = iteratee(index)
  }
  return result
}

/** 某年某月有多少天；使用本地时间构造，闰年由 Date 决定。 */
export function getMonthEndDay(year: number, month: number): number {
  return 32 - new Date(year, month - 1, 32).getDate()
}

/**
 * 根据传入的值和类型，获取当前的选项数组，便于传给 PickerView。
 *
 * 与旧 `util.ts` 的同名函数一致：time 类型按字符串拆分，其余类型按本地时间取年月日时分秒。
 */
export function getPickerValue(value: string | number, type: DateTimeType, useSecond = false): number[] {
  const values: number[] = []
  const date = new Date(value)
  if (type === 'time') {
    const pair = String(value).split(':')
    values.push(parseInt(pair[0]), parseInt(pair[1]))
    if (useSecond) {
      values.push(parseInt(pair[2] || '0'))
    }
  } else {
    values.push(date.getFullYear())
    if (type !== 'year') values.push(date.getMonth() + 1)
    if (type === 'date') {
      values.push(date.getDate())
    } else if (type === 'datetime') {
      values.push(date.getDate(), date.getHours(), date.getMinutes())
      if (useSecond) {
        values.push(date.getSeconds())
      }
    }
  }
  return values
}

/** 各类型的列顺序；区间联动与展示格式化共用同一张表。 */
export function getColumnTypes(type: DateTimeType, useSecond: boolean): DatetimePickerViewColumnType[] {
  switch (type) {
    case 'datetime':
      return useSecond ? ['year', 'month', 'date', 'hour', 'minute', 'second'] : ['year', 'month', 'date', 'hour', 'minute']
    case 'year-month':
      return ['year', 'month']
    case 'year':
      return ['year']
    case 'date':
      return ['year', 'month', 'date']
    case 'time':
      return useSecond ? ['hour', 'minute', 'second'] : ['hour', 'minute']
  }
}

/** 边界六元组。 */
export interface DatetimeBoundary {
  /** 年。 */
  year: number
  /** 月，1 起。 */
  month: number
  /** 日。 */
  date: number
  /** 时。 */
  hour: number
  /** 分。 */
  minute: number
  /** 秒。 */
  second: number
}

/**
 * 根据时间戳计算某一侧的边界。
 *
 * 与旧实现完全同构：先给该侧的默认极值，再在「年 → 月 → 日 → 时 → 分」逐级命中边界时收紧。
 */
export function getBoundary(kind: 'min' | 'max', innerValue: number, boundaryDate: number): DatetimeBoundary {
  const value = new Date(innerValue)
  const boundary = new Date(boundaryDate)
  const year = boundary.getFullYear()
  let month = 1
  let date = 1
  let hour = 0
  let minute = 0
  let second = 0

  if (kind === 'max') {
    month = 12
    date = getMonthEndDay(value.getFullYear(), value.getMonth() + 1)
    hour = 23
    minute = 59
    second = 59
  }

  if (value.getFullYear() === year) {
    month = boundary.getMonth() + 1
    if (value.getMonth() + 1 === month) {
      date = boundary.getDate()
      if (value.getDate() === date) {
        hour = boundary.getHours()
        if (value.getHours() === hour) {
          minute = boundary.getMinutes()
          if (value.getMinutes() === minute) {
            second = boundary.getSeconds()
          }
        }
      }
    }
  }
  return { year, month, date, hour, minute, second }
}

/**
 * 修正时间入参，判定是否为规范时间类型。
 *
 * - date 类型：非法入参回退 `minDate`，再夹紧到 `[minDate, maxDate]`；
 * - time 类型：无入参回退 `minHour` 起的整点，再按时/分/秒分别夹紧并补零。
 *
 * 日期一律走本地时间，不用 UTC 解析字符串，避免时区偏移。
 */
export function correctValue(value: string | number | Date, options: DatetimeValueOptions): string | number {
  const isDateType = options.type !== 'time'
  let target: string | number | Date = value
  if (isDateType && !isValidDate(target)) {
    target = options.minDate
  } else if (!isDateType && !target) {
    target = options.useSecond ? `${padZero(options.minHour)}:00:00` : `${padZero(options.minHour)}:00`
  }

  if (!isDateType) {
    const pair = String(target).split(':')
    let hour = pair[0]
    let minute = pair[1]
    let second = pair[2] === undefined ? '00' : pair[2]
    hour = padZero(clampNumber(Number.isFinite(Number(hour)) ? Number(hour) : options.minHour, options.minHour, options.maxHour))
    minute = padZero(clampNumber(Number.isFinite(Number(minute)) ? Number(minute) : options.minMinute, options.minMinute, options.maxMinute))
    if (options.useSecond) {
      second = padZero(clampNumber(Number.isFinite(Number(second)) ? Number(second) : options.minSecond, options.minSecond, options.maxSecond))
      return `${hour}:${minute}:${second}`
    }
    return `${hour}:${minute}`
  }

  return Math.min(Math.max(Number(target), options.minDate), options.maxDate)
}

/**
 * 根据内部值生成各列的取值范围。
 *
 * time 类型只受 minHour/minMinute/minSecond 约束；日期类型先用 `getBoundary` 求上下界，
 * 再按类型裁剪列数（date 去时分、year-month 去日时分、year 只留年）。
 */
export function getRanges(options: DatetimeValueOptions, innerValue: number): DatetimeColumnRange[] {
  if (options.type === 'time') {
    const result: DatetimeColumnRange[] = [
      { type: 'hour', range: [options.minHour, options.maxHour] },
      { type: 'minute', range: [options.minMinute, options.maxMinute] }
    ]
    if (options.useSecond) {
      result.push({ type: 'second', range: [options.minSecond, options.maxSecond] })
    }
    return result
  }

  const max = getBoundary('max', innerValue, options.maxDate)
  const min = getBoundary('min', innerValue, options.minDate)

  const result: DatetimeColumnRange[] = [
    { type: 'year', range: [min.year, max.year] },
    { type: 'month', range: [min.month, max.month] },
    { type: 'date', range: [min.date, max.date] },
    { type: 'hour', range: [min.hour, max.hour] },
    { type: 'minute', range: [min.minute, max.minute] }
  ]

  if (options.type === 'datetime' && options.useSecond) {
    result.push({ type: 'second', range: [min.second, max.second] })
  }

  if (options.type === 'date') result.splice(3, 2)
  if (options.type === 'year-month') result.splice(2, 3)
  if (options.type === 'year') result.splice(1, 4)
  return result
}

/** 按范围与 filter 生成原始列数据；filter 返回的数组不复制、不校验，与旧版一致。 */
export function getOriginColumns(ranges: DatetimeColumnRange[], filter?: DatetimePickerViewFilter): DatetimePickerViewColumn[] {
  return ranges.map(({ type, range }) => {
    let values = times(range[1] - range[0] + 1, (index: number) => range[0] + index)
    if (filter) values = filter({ type, values })
    return { type, values }
  })
}

/**
 * 把原始列转为 PickerView 需要的选项数组，再交给 columnFormatter。
 *
 * 选项始终带 `value`/`label`（filter、columnFormatter、区间禁用标记都按这两个键读写）；
 * 当 `valueKey`/`labelKey` 不是默认值时**额外**写入自定义键，让 PickerView 的渲染与取值
 * 也能命中。旧版只传 key 不写自定义字段，自定义 key 下滚轮会读不到值，这里补齐。
 */
export function formatOriginColumns(
  columns: DatetimePickerViewColumn[],
  formatter?: DatetimePickerViewFormatter,
  columnFormatter?: DatetimePickerViewColumnFormatter,
  valueKey = 'value',
  labelKey = 'label'
): DatetimePickerViewOption[][] {
  const formatted: DatetimePickerViewOption[][] = columns.map((column) =>
    column.values.map((value) => {
      const label = formatter ? formatter(column.type, padZero(value)) : padZero(value)
      const option: DatetimePickerViewOption = { value, label }
      if (valueKey !== 'value' || labelKey !== 'label') {
        const extra = option as unknown as Record<string, unknown>
        if (valueKey !== 'value') extra[valueKey] = value
        if (labelKey !== 'label') extra[labelKey] = label
      }
      return option
    })
  )
  const result = columnFormatter ? columnFormatter(formatted) : formatted
  return result.map((column) => column.map((option) => ({ ...option, [valueKey]: option.value, [labelKey]: option.label })))
}

/**
 * 根据当前选中值反推内部值。
 *
 * time 类型直接拼字符串；日期类型先按「日不超过当月天数」纠正，再用本地时间构造，
 * 最后走一次 `correctValue` 夹紧上下界。
 */
export function updateInnerValue(values: Array<string | number>, options: DatetimeValueOptions): string | number {
  const { type, useSecond } = options

  if (type === 'time') {
    if (useSecond) {
      return `${padZero(values[0])}:${padZero(values[1])}:${padZero(values[2])}`
    }
    return `${padZero(values[0])}:${padZero(values[1])}`
  }

  const year = values[0] && parseInt(String(values[0]))
  const month = type === 'year' ? 1 : values[1] && parseInt(String(values[1]))
  const maxDate = getMonthEndDay(Number(year), Number(month))

  let date: string | number = 1
  if (type !== 'year-month' && type !== 'year') {
    const day = values[2] && parseInt(String(values[2]))
    date = Number(day) > maxDate ? maxDate : day
  }

  let hour = 0
  let minute = 0
  let second = 0
  if (type === 'datetime') {
    hour = Number(values[3]) && parseInt(String(values[3]))
    minute = Number(values[4]) && parseInt(String(values[4]))
    if (useSecond) {
      second = Number(values[5]) && parseInt(String(values[5]))
    }
  }

  const value = new Date(Number(year), Number(month) - 1, Number(date), Number(hour), Number(minute), Number(second)).getTime()
  return correctValue(value, options)
}

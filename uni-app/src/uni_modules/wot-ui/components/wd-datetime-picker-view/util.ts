import { isDef, padZero, range } from '../../common/util'
import type { DateTimeType, DatetimePickerViewProps } from './types'

type PickerBounds = Pick<
  DatetimePickerViewProps,
  'type' | 'minDate' | 'maxDate' | 'minHour' | 'maxHour' | 'minMinute' | 'maxMinute' | 'useSecond' | 'minSecond' | 'maxSecond'
>

/** 滚轮初始化和弹窗确认共用原有的日期、时间边界规则。 */
export function normalizePickerValue(value: string | number | Date, props: PickerBounds): string | number {
  if (props.type !== 'time') {
    // 沿用滚轮的数值转换方式，时间戳 0 在可选范围内时应保留。
    const timestamp = isDef(value) && !Number.isNaN(value) ? Number(value) : props.minDate
    return range(timestamp, props.minDate, props.maxDate)
  }

  const [hour, minute, second = '00'] = (value ? String(value) : `${props.minHour}:00`).split(':')
  const hh = padZero(range(Number(hour), props.minHour, props.maxHour))
  const mm = padZero(range(Number(minute), props.minMinute, props.maxMinute))
  if (!props.useSecond) return `${hh}:${mm}`

  const ss = padZero(range(Number(second), props.minSecond, props.maxSecond))
  return `${hh}:${mm}:${ss}`
}

/**
 * @description 根据传入的值和类型，获取当前的选项数组，便于传入 pickerView
 * @param value
 * @param type picker类型
 * @param useSecond 是否使用秒，仅在 time 和 datetime 类型下生效
 */
export function getPickerValue(value: string | number, type: DateTimeType, useSecond: boolean = false) {
  const values: number[] = []
  const date = new Date(value)
  if (type === 'time') {
    const pair = String(value).split(':')
    values.push(parseInt(pair[0]), parseInt(pair[1]))
    if (useSecond && pair[2]) {
      values.push(parseInt(pair[2]))
    }
  } else {
    values.push(date.getFullYear(), date.getMonth() + 1)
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

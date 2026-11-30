import { ref, type Ref } from 'vue'
import type { DatetimePickerViewFilter, DatetimePickerViewFormatter } from '../../uni_modules/wot-ui-x/components/wd-datetime-picker-view/types'

/** 旧 Demo 的 formatter：年月日时分加中文单位，其余类型原样返回。 */
export const datetimeViewFormatter: DatetimePickerViewFormatter = (type, value) => {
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
    default:
      return `${value}`
  }
}

/** 旧 Demo 的过滤示例：分钟列只保留 5 的倍数。 */
export const datetimeViewMinuteFilter: DatetimePickerViewFilter = (options) => {
  if (options.type === 'minute') {
    return options.values.filter((value) => value % 5 === 0)
  }
  return options.values
}

export interface DatetimePickerViewDemoState {
  /** 旧 Demo 声明为 `ref<string>`，挂载后会被纠正为时间戳；这里如实标为 string | number。 */
  value1: Ref<string | number>
  value2: Ref<number>
  value3: Ref<number>
  value4: Ref<string>
  value5: Ref<number>
  value6: Ref<number>
  /** 旧 Demo 声明为 `ref<string>`，挂载后会被纠正为时间戳。 */
  value7: Ref<string | number>
  value8: Ref<number>
  value9: Ref<string>
}

/** 旧 `src/subPages/datetimePickerView/Index.vue` 的九个示例初值。 */
export function createDatetimePickerViewDemo(): DatetimePickerViewDemoState {
  return {
    value1: ref<string | number>(''),
    value2: ref<number>(Date.now()),
    value3: ref<number>(Date.now()),
    value4: ref<string>('11:12'),
    value5: ref<number>(Date.now()),
    value6: ref<number>(Date.now()),
    value7: ref<string | number>(''),
    value8: ref<number>(Date.now()),
    value9: ref<string>('11:12:13')
  }
}

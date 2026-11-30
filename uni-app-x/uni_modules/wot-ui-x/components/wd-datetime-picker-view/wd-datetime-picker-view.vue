<template>
  <wd-picker-view
    ref="pickerViewRef"
    :custom-class="props.customClass"
    :custom-style="props.customStyle"
    :immediate-change="props.immediateChange"
    v-model="pickerValue"
    :columns="columns"
    :item-height="props.itemHeight"
    :visible-item-count="props.visibleItemCount"
    :value-key="props.valueKey"
    :label-key="props.labelKey"
    @change="onChange"
    @pickstart="onPickStart"
    @pickend="onPickEnd"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import WdPickerView from '../wd-picker-view/wd-picker-view.vue'
import type { PickerValue, PickerViewChangePayload, PickerViewExpose } from '../wd-picker-view/types'
import { datetimePickerViewProps, type DatetimePickerViewChangePayload, type DatetimePickerViewColumn, type DatetimePickerViewExpose } from './types'
import {
  correctValue as correctDatetimeValue,
  formatOriginColumns,
  getOriginColumns as buildOriginColumns,
  getPickerValue,
  getRanges,
  updateInnerValue,
  type DatetimeValueOptions
} from './util'

defineOptions({ name: 'wd-datetime-picker-view', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(datetimePickerViewProps)
const emit = defineEmits<{
  change: [payload: DatetimePickerViewChangePayload]
  pickstart: []
  pickend: []
  'update:modelValue': [value: string | number]
}>()

/** 底层 PickerView 的公开实例；不读组件私有字段。 */
const pickerViewRef = ref<PickerViewExpose | null>(null)
/** 内部值：日期类型为时间戳，time 类型为字符串；初始化前为 null。 */
const innerValue = ref<string | number | null>(null)
/** 传给 PickerView 的选中值。 */
const pickerValue = ref<PickerValue[]>([])

/** props → 纯函数入参；每次读取都新建，保证动态 props 立即生效。 */
function valueOptions(): DatetimeValueOptions {
  return {
    type: props.type,
    minDate: Math.max(props.minDate, props.boundaryMinDate ?? props.minDate),
    maxDate: Math.max(
      Math.max(props.minDate, props.boundaryMinDate ?? props.minDate),
      Math.min(props.maxDate, props.boundaryMaxDate ?? props.maxDate)
    ),
    minHour: props.minHour,
    maxHour: props.maxHour,
    minMinute: props.minMinute,
    maxMinute: props.maxMinute,
    minSecond: props.minSecond,
    maxSecond: props.maxSecond,
    useSecond: props.useSecond
  }
}

/**
 * 原始列（未格式化、未禁用）。
 *
 * 计算及 change 载荷均使用纠偏后的内部值，确保年月联动与列范围一致。
 */
function getOriginColumns(): DatetimePickerViewColumn[] {
  // 旧版直接 `new Date(innerValue as number)`：未初始化时等价于 0（1970-01-01 本地时间）。
  const inner = typeof innerValue.value === 'number' ? innerValue.value : 0
  return buildOriginColumns(getRanges(valueOptions(), inner), props.filter)
}

/** 格式化后的列；filter → formatter → columnFormatter 依次生效。 */
const columns = computed(() => formatOriginColumns(getOriginColumns(), props.formatter, props.columnFormatter, props.valueKey, props.labelKey))

/** 校验类型；非法时提示一次允许值，不阻断渲染。 */
const allowedTypes = ['date', 'year-month', 'time', 'datetime', 'year']

watch(
  () => props.type,
  (type) => {
    if (allowedTypes.indexOf(type) === -1) {
      console.error(`type must be one of ${allowedTypes}`)
    }
  },
  { deep: true, immediate: true }
)

/**
 * 外部 modelValue 变化：先修正，再刷新列与内部值。
 *
 * 旧版同时用 immediate watch 与 onBeforeMount 初始化，两次都会 emit，属于重复事件；
 * 这里只保留一次初始化。
 */
watch(
  () => [props.modelValue, valueOptions(), props.filter, props.formatter, props.columnFormatter, props.valueKey, props.labelKey],
  () => updateColumnValue(correctValue(props.modelValue)),
  { deep: true, immediate: true }
)

/**
 * PickerView 的选中值变化。
 *
 * 先同步 `pickerValue`（与旧版 `v-model` 的行为一致），再由选中值反推内部值并刷新列。
 */
function onChange(payload: PickerViewChangePayload) {
  pickerValue.value = payload.selectedValues.slice()
  const result = updateInnerValue(payload.selectedValues, valueOptions())
  updateColumnValue(result)
}

/**
 * 写入内部值并同步 PickerView。
 *
 * 只有外部值确实变化才 emit，避免初始化/纠偏时重复推送；`change` 载荷里带原始列。
 */
function updateColumnValue(value: string | number) {
  const previous = innerValue.value
  // 先纠正边界，再逐级修正被 filter/disabled 移除的选项；月份变动会重新计算天数。
  innerValue.value = correctValue(value)
  let values = getPickerValue(innerValue.value, props.type, props.useSecond)
  for (let pass = 0; pass <= values.length; pass++) {
    const available = columns.value
    if (available.some((column) => !column.some((option) => !option.disabled))) {
      pickerValue.value = values
      return
    }
    const selected = available.map((column, index) => {
      const enabled = column.filter((option) => !option.disabled)
      return enabled.reduce((best, option) => (Math.abs(option.value - values[index]) < Math.abs(best.value - values[index]) ? option : best)).value
    })
    if (selected.every((value, index) => value === values[index])) break
    const corrected = updateInnerValue(selected, valueOptions())
    if (corrected === innerValue.value) break
    innerValue.value = corrected
    values = getPickerValue(corrected, props.type, props.useSecond)
  }
  pickerValue.value = getPickerValue(innerValue.value, props.type, props.useSecond)
  if (props.modelValue !== innerValue.value && previous !== innerValue.value) {
    emit('update:modelValue', innerValue.value)
    emit('change', { value: innerValue.value, columns: getOriginColumns() })
  }
}

function correctValue(value: string | number): string | number {
  return correctDatetimeValue(value, valueOptions())
}

function onPickStart() {
  emit('pickstart')
}

function onPickEnd() {
  emit('pickend')
}

/** 旧版语义：底层未就绪返回 undefined，单值也包成数组。 */
function getSelectedOptions(): Record<string, any> | Record<string, any>[] | undefined {
  const selected = pickerViewRef.value ? pickerViewRef.value.getSelectedOptions() : undefined
  if (selected === undefined || selected === null) return undefined
  return Array.isArray(selected) ? selected : [selected]
}

defineExpose<DatetimePickerViewExpose>({
  getSelectedOptions,
  correctValue,
  getOriginColumns
})
</script>

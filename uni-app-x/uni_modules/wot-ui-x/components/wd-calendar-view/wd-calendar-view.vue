<script setup lang="ts">
import { computed, ref } from 'vue'
import MonthPanel from './month-panel/month-panel.vue'
import YearPanel from './year-panel/year-panel.vue'
import type { MonthPanelExpose } from './month-panel/types'
import type { YearPanelExpose } from './year-panel/types'
import { getDefaultTime } from './utils'
import { calendarViewProps, type CalendarFormatValue, type CalendarViewExpose } from './types'

defineOptions({ name: 'wd-calendar-view', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(calendarViewProps)
const emit = defineEmits<{
  change: [payload: { value: CalendarFormatValue }]
  'update:modelValue': [value: CalendarFormatValue]
  pickstart: []
  pickend: []
}>()

const monthPanelRef = ref<MonthPanelExpose | null>(null)
const yearPanelRef = ref<YearPanelExpose | null>(null)

/** `month` / `monthrange` 走年面板，其余走月面板，与旧实现一致。 */
const isMonthType = computed(() => props.type.indexOf('month') > -1)

/** 默认时间转换为二维数组；字符串会同时用于开始与结束。 */
const formatDefaultTime = computed(() => getDefaultTime(props.defaultTime))

function scrollIntoView() {
  const panel = isMonthType.value ? yearPanelRef.value : monthPanelRef.value
  if (panel) panel.scrollIntoView()
}

function handleChange(payload: { value: CalendarFormatValue }) {
  emit('update:modelValue', payload.value)
  emit('change', { value: payload.value })
}

function handlePickStart() {
  emit('pickstart')
}

function handlePickEnd() {
  emit('pickend')
}

defineExpose<CalendarViewExpose>({ scrollIntoView })
</script>

<template>
  <view :class="['wd-calendar-view', props.customClass]" :style="props.customStyle">
    <year-panel
      v-if="isMonthType"
      ref="yearPanelRef"
      :type="props.type"
      :value="props.modelValue"
      :min-date="props.minDate"
      :max-date="props.maxDate"
      :formatter="props.formatter"
      :max-range="props.maxRange"
      :range-prompt="props.rangePrompt"
      :allow-same-day="props.allowSameDay"
      :show-panel-title="props.showPanelTitle"
      :default-time="formatDefaultTime"
      :panel-height="props.panelHeight"
      :switch-mode="props.switchMode"
      @change="handleChange"
    />
    <month-panel
      v-else
      ref="monthPanelRef"
      :type="props.type"
      :value="props.modelValue"
      :min-date="props.minDate"
      :max-date="props.maxDate"
      :first-day-of-week="props.firstDayOfWeek"
      :formatter="props.formatter"
      :max-range="props.maxRange"
      :range-prompt="props.rangePrompt"
      :allow-same-day="props.allowSameDay"
      :show-panel-title="props.showPanelTitle"
      :default-time="formatDefaultTime"
      :panel-height="props.panelHeight"
      :item-height="props.timeItemHeight"
      :visible-item-count="props.timeVisibleItemCount"
      :immediate-change="props.immediateChange"
      :time-filter="props.timeFilter"
      :hide-second="props.hideSecond"
      :switch-mode="props.switchMode"
      @change="handleChange"
      @pickstart="handlePickStart"
      @pickend="handlePickEnd"
    />
  </view>
</template>

<style lang="scss">
@use './index.scss';
</style>

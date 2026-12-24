<template>
  <view class="scroll-fixture">
    <text class="scroll-fixture__text" id="scenario">{{ scenario.label }}</text>
    <text class="scroll-fixture__text" id="expected">目标：{{ expected }}</text>
    <text class="scroll-fixture__text" id="model">model：{{ modelText }}</text>
    <text class="scroll-fixture__text" id="events">updates:{{ updates }};changes:{{ changes }}</text>
    <view class="scroll-fixture__actions">
      <button class="scroll-fixture__button" id="next-case" @click="nextCase">下一用例</button>
      <button class="scroll-fixture__button" id="locate" @click="locate">重新定位</button>
    </view>
    <view class="scroll-fixture__actions">
      <button class="scroll-fixture__button" id="range" @click="changeRange">动态范围</button>
      <button class="scroll-fixture__button" id="visibility" @click="toggleVisible">隐藏/显示</button>
    </view>
    <view v-show="visible">
      <wd-calendar-view
        v-if="mounted"
        ref="calendar"
        :model-value="modelValue"
        :type="scenario.type || 'date'"
        :min-date="minDate"
        :max-date="maxDate"
        :switch-mode="scenario.switchMode || 'none'"
        :panel-height="316"
        @update:model-value="updates++"
        @change="changes++"
      />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import WdCalendarView from '@/uni_modules/wot-ui/components/wd-calendar-view/wd-calendar-view.vue'
import type { CalendarType, CalendarViewExpose } from '@/uni_modules/wot-ui/components/wd-calendar-view/types'

type ScrollCase = {
  label: string
  value: number | (number | null)[] | null | undefined
  target: number
  type?: CalendarType
  switchMode?: 'none' | 'month' | 'year-month'
}

const now = new Date()
const today = now.getTime()
const dateAt = (offset: number, day = 1) => new Date(now.getFullYear(), now.getMonth() + offset, day).getTime()
const fullMin = dateAt(-6)
const fullMax = dateAt(7, 0)
const before = dateAt(-7)
const after = dateAt(8)
const earlier = dateAt(-2, 15)
const cases: ScrollCase[] = [
  { label: '低于范围：回今天', value: before, target: today },
  { label: '高于范围：回今天', value: after, target: today },
  { label: '最小边界：保留', value: fullMin, target: fullMin },
  { label: '最大边界：保留', value: fullMax, target: fullMax },
  { label: 'undefined：回今天', value: undefined, target: today },
  { label: 'null：回今天', value: null, target: today },
  { label: 'NaN：回今天', value: NaN, target: today },
  { label: 'Infinity：回今天', value: Infinity, target: today },
  { label: '-Infinity：回今天', value: -Infinity, target: today },
  { label: '空数组：回今天', value: [], type: 'daterange', target: today },
  { label: '无序多选：最早合法项', value: [today, earlier], type: 'dates', target: earlier },
  { label: '不完整范围：忽略 null', value: [null, today], type: 'daterange', target: today },
  { label: '混合非法项：忽略', value: [NaN, Infinity, null, earlier], type: 'dates', target: earlier },
  { label: '最早项越界：回今天', value: [after, before], type: 'daterange', target: today },
  { label: '周选择：回今天', value: before, type: 'week', target: today },
  { label: '周范围：回今天', value: [after, before], type: 'weekrange', target: today },
  { label: '日期时间：回今天', value: before, type: 'datetime', target: today },
  { label: '日期时间范围：回今天', value: [after, before], type: 'datetimerange', target: today },
  { label: '按月模式：回今天', value: before, switchMode: 'month', target: today },
  { label: '按年月模式：回今天', value: after, switchMode: 'year-month', target: today }
]

const caseIndex = ref(0)
const scenario = computed(() => cases[caseIndex.value])
const modelValue = computed(() => scenario.value.value as number | number[] | null)
const minDate = ref(fullMin)
const maxDate = ref(fullMax)
const visible = ref(true)
const mounted = ref(true)
const updates = ref(0)
const changes = ref(0)
const calendar = ref<CalendarViewExpose | null>(null)
const rangeStep = ref(0)

function formatValue(value: ScrollCase['value']): string {
  if (Array.isArray(value)) return `[${value.map(formatValue).join(',')}]`
  return String(value)
}

function dateText(value: number): string {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

const modelText = computed(() => formatValue(scenario.value.value))
const expected = computed(() => dateText(rangeStep.value === 1 ? minDate.value : rangeStep.value === 2 ? maxDate.value : scenario.value.target))

async function nextCase() {
  mounted.value = false
  await nextTick()
  caseIndex.value = (caseIndex.value + 1) % cases.length
  minDate.value = fullMin
  maxDate.value = fullMax
  rangeStep.value = 0
  updates.value = 0
  changes.value = 0
  visible.value = true
  mounted.value = true
}

async function locate() {
  await nextTick()
  calendar.value?.scrollIntoView()
}

async function changeRange() {
  caseIndex.value = 0
  rangeStep.value = (rangeStep.value + 1) % 3
  minDate.value = rangeStep.value === 1 ? dateAt(2) : fullMin
  maxDate.value = rangeStep.value === 2 ? dateAt(-2) : fullMax
  await locate()
}

async function toggleVisible() {
  visible.value = !visible.value
  if (visible.value) await locate()
}
</script>

<style>
.scroll-fixture {
  display: flex;
  flex-direction: column;
  padding: 12px;
}
.scroll-fixture__text {
  color: #222222;
  font-size: 14px;
  line-height: 22px;
}
.scroll-fixture__actions {
  display: flex;
  flex-direction: row;
}
.scroll-fixture__button {
  width: 140px;
  height: 36px;
  margin: 4px;
  color: #222222;
  font-size: 14px;
  line-height: 36px;
}
</style>

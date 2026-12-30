<script setup lang="ts">
import { computed } from 'vue'
import { styleToString } from '../../../common/props'
import { usePanelContext } from '../use-panel-tokens'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../../composables/use-web-theme-scope'
import { resolveWebCalendarViewTheme } from '../../../styles/generated/theme-web-calendar-view.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../../composables/use-global-config'
// #endif
import type { ComponentCssToken } from '../../../styles/theme'
import { componentBackground, componentStyleToken } from '../../../styles/theme-value'
import { useCalendarViewTheme } from '../use-role-lookup'
import { buildYearMonths } from '../calendar-data'
import {
  compareMonth,
  formatDate,
  formatYearTitle,
  getDateByDefaultTime,
  getItemClass,
  getMonthByOffset,
  getMonthOffset,
  hasDateValue,
  isRange
} from '../utils'
import { yearProps, type YearMonthView } from './types'
import type { CalendarFormatValue } from '../types'
import type { CalendarDayItem, CalendarDayType } from '../types'
import { useTranslate } from '../../../composables/use-translate'

const { translate } = useTranslate('calendar-view')

defineOptions({ name: 'wd-year', styleIsolation: 'isolated' })

const props = defineProps(yearProps)
const emit = defineEmits<{
  change: [payload: { value: CalendarFormatValue }]
  'range-limit': [message: string]
}>()

const { token } = usePanelContext()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCalendarViewTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCalendarViewTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const { roleFallback } = useCalendarViewTheme()
// 选择器必须与 index.scss 的实际落点逐字一致；未启用 CSS 的落点继续输出当前主题的具体值。
const YEAR_TITLE = '.wd-calendar-view__year-title'
const MONTH_TEXT = '.wd-calendar-view__month-text'
const YEAR_INFO_TOP = '.wd-calendar-view__year-info--top'
const YEAR_INFO_BOTTOM = '.wd-calendar-view__year-info--bottom'
/** 惰性读取主题快照，避免为已由 CSS 接管的属性建立无关依赖。 */
const fallback = (selector: string, name: ComponentCssToken, consumer: string, property: string) => roleFallback(name, consumer, property, selector)

const titleStyle = computed(() =>
  styleToString({
    padding: token.value.panelTitlePadding,
    margin: token.value.panelTitleMargin,
    'box-sizing': 'border-box'
  })
)

const titleTextStyle = computed(() =>
  styleToString({
    width: '100%',
    'line-height': token.value.panelTitleLineHeight,
    'text-align': 'center',
    ...fallback(YEAR_TITLE, 'calendar-view-panel-title-color', 'calendar-view.title', 'color'),
    ...fallback(YEAR_TITLE, 'calendar-view-panel-title-font-size', 'calendar-view.title', 'font-size'),
    ...fallback(YEAR_TITLE, 'calendar-view-panel-title-font-weight', 'calendar-view.title', 'font-weight')
  })
)

const monthsStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'flex-wrap': 'wrap',
    padding: token.value.itemPadding,
    'box-sizing': 'border-box'
  })
)

const startHalfStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0',
    bottom: '0',
    left: '50%',
    width: '50%',
    'background-color': componentBackground(themeTokens.value, 'calendar-view-range-bg'),
    'z-index': '1'
  })
)

const endHalfStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0',
    bottom: '0',
    left: '0',
    width: '50%',
    'background-color': componentBackground(themeTokens.value, 'calendar-view-range-bg'),
    'z-index': '1'
  })
)

const containerBaseStyle = computed<Record<string, string>>(() => ({
  position: 'relative',
  display: 'flex',
  'flex-direction': 'column',
  'align-items': 'center',
  'justify-content': 'center',
  margin: '0 auto',
  width: componentStyleToken(themeTokens.value, 'calendar-view-month-width', 'calendar-view.month-container'),
  height: token.value.monthHeight,
  'box-sizing': 'border-box',
  'z-index': '2'
}))

const infoBaseStyle = computed<Record<string, string>>(() => ({
  position: 'absolute',
  left: '0',
  right: '0'
}))

const yearTitle = computed(() => formatYearTitle(props.date))

const baseMonths = computed(() => buildYearMonths(props.date))
const monthLayouts = computed(() =>
  baseMonths.value.map((item) => ({
    position: 'relative',
    width: '25%',
    height: token.value.monthHeight,
    'margin-bottom': item.month >= 8 ? '0px' : token.value.itemMarginBottom,
    'box-sizing': 'border-box'
  }))
)
const topInfoStyle = computed(() =>
  styleToString({
    ...infoBaseStyle.value,
    ...fallback(YEAR_INFO_TOP, 'calendar-view-info-position', 'calendar-view.day-info', 'top')
  })
)
const bottomInfoStyle = computed(() =>
  styleToString({
    ...infoBaseStyle.value,
    ...fallback(YEAR_INFO_BOTTOM, 'calendar-view-info-position', 'calendar-view.day-info', 'bottom')
  })
)

const months = computed<YearMonthView[]>(() => {
  const list: YearMonthView[] = []

  if (isRange(props.type) && props.value !== null && !Array.isArray(props.value)) {
    console.error('[wot-ui-x] error(wd-calendar-view): value should be array when type is range')
    return list
  }

  for (const { date: timestamp, month } of baseMonths.value) {
    let type: CalendarDayType = getMonthType(timestamp)
    if (!type && compareMonth(timestamp, Date.now()) === 0) type = 'current'
    list.push(createMonthView(timestamp, month, type))
  }
  return list
})

function createMonthView(timestamp: number, month: number, type: CalendarDayType): YearMonthView {
  const item = getFormatterDate(timestamp, month, type)
  const monthType = item.type || ''
  const selectedLike = ['selected', 'start', 'end', 'same'].indexOf(monthType) > -1
  const middle = monthType === 'middle'
  const infoColor = selectedLike
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-selected', 'calendar-view.month-info')
    : middle
    ? componentStyleToken(themeTokens.value, 'calendar-view-range-color', 'calendar-view.month-info')
    : monthType === 'current'
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-active', 'calendar-view.month-info')
    : componentStyleToken(themeTokens.value, 'calendar-view-day-color', 'calendar-view.month-info')
  // 月份文字与信息行的状态色按各自节点取值。
  const textColor = item.disabled
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-disabled', 'calendar-view.month-text')
    : selectedLike
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-selected', 'calendar-view.month-text')
    : middle
    ? componentStyleToken(themeTokens.value, 'calendar-view-range-color', 'calendar-view.month-text')
    : monthType === 'current'
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-active', 'calendar-view.month-text')
    : componentStyleToken(themeTokens.value, 'calendar-view-day-color', 'calendar-view.month-text')
  const withoutEnd = isRange(props.type) && Array.isArray(props.value) && !hasDateValue(props.value[1])
  const classes: string[] = []
  if (item.disabled) classes.push('is-disabled')
  if (item.isLastRow) classes.push('is-last-row')
  classes.push(getItemClass(monthType, props.value, props.type))
  if (item.customClass) classes.push(item.customClass)

  const cellStyle = {
    ...monthLayouts.value[month],
    'margin-bottom': item.isLastRow ? '0px' : token.value.itemMarginBottom,
    'background-color': middle ? componentBackground(themeTokens.value, 'calendar-view-range-bg') : 'transparent'
  }

  const containerStyle: Record<string, string> = { ...containerBaseStyle.value }
  containerStyle['background-color'] = selectedLike
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-active', 'calendar-view.month-container')
    : 'transparent'
  containerStyle['border-radius'] = selectedLike ? resolveRadius(monthType) : '0px'

  const textStyle = styleToString({
    width: '100%',
    color: textColor,
    'font-size': token.value.dayFontSize,
    'line-height': token.value.monthHeight,
    ...fallback(MONTH_TEXT, 'calendar-view-month-font-weight', 'calendar-view.month-text', 'font-weight'),
    'text-align': 'center'
  })

  return {
    ...item,
    type: monthType,
    classes: classes.join(' '),
    showStartHalf: monthType === 'start' && !withoutEnd,
    showEndHalf: monthType === 'end',
    cellStyle: styleToString(cellStyle),
    containerStyle: styleToString(containerStyle),
    textStyle,
    topStyle: topInfoStyle.value,
    bottomStyle: bottomInfoStyle.value,
    infoTextStyle: styleToString({
      width: '100%',
      'font-size': token.value.infoFontSize,
      'line-height': token.value.infoLineHeight,
      color: infoColor,
      'text-align': 'center'
    })
  }
}

function resolveRadius(type: CalendarDayType): string {
  const radius = componentStyleToken(themeTokens.value, 'calendar-view-border-radius-active', 'calendar-view.month-container')
  if (type === 'start') return `${radius} 0px 0px ${radius}`
  if (type === 'end') return `0px ${radius} ${radius} 0px`
  return radius
}

function getMonthType(timestamp: number): CalendarDayType {
  if (props.type === 'monthrange' && Array.isArray(props.value)) {
    const [startDate, endDate] = props.value
    if (hasDateValue(startDate) && compareMonth(timestamp, startDate) === 0) {
      if (hasDateValue(endDate) && compareMonth(startDate, endDate) === 0) return 'same'
      return 'start'
    }
    if (hasDateValue(endDate) && compareMonth(timestamp, endDate) === 0) return 'end'
    if (hasDateValue(startDate) && hasDateValue(endDate) && compareMonth(timestamp, startDate) === 1 && compareMonth(timestamp, endDate) === -1) {
      return 'middle'
    }
    return ''
  }
  return hasDateValue(props.value as number) && compareMonth(timestamp, props.value as number) === 0 ? 'selected' : ''
}

function getDate(timestamp: number): number {
  const defaultTime = props.defaultTime && props.defaultTime.length > 0 ? props.defaultTime[0] : undefined
  const result = defaultTime && defaultTime.length > 0 ? getDateByDefaultTime(timestamp, defaultTime) : timestamp
  if (result < props.minDate) return props.minDate
  if (result > props.maxDate) return props.maxDate
  return result
}

function handleDateClick(index: number) {
  const item = months.value[index]
  if (!item || item.disabled) return

  if (props.type === 'monthrange') handleMonthRangeChange(item)
  else handleMonthChange(item)
}

function handleMonthChange(item: YearMonthView) {
  if (item.type !== 'selected') emit('change', { value: getDate(item.date) })
}

function handleMonthRangeChange(item: YearMonthView) {
  const [startDate, endDate] = Array.isArray(props.value) ? props.value : []
  const compare = hasDateValue(startDate) ? compareMonth(item.date, startDate) : -1
  let value: (number | null)[] = []

  // 禁止选择同一个月；只拦“起始月、且没有结束月”的重新点击。
  if (!props.allowSameDay && compare === 0 && !hasDateValue(endDate)) return

  if (hasDateValue(startDate) && !hasDateValue(endDate) && compare > -1) {
    if (props.maxRange && getMonthOffset(item.date, startDate) > props.maxRange) {
      const maxEndDate = getMonthByOffset(startDate, props.maxRange - 1)
      value = [startDate, getDate(maxEndDate)]
      emit('range-limit', props.rangePrompt || translate('rangePromptMonth', props.maxRange))
    } else {
      value = [startDate, getDate(item.date)]
    }
  } else {
    value = [getDate(item.date), null]
  }

  emit('change', { value })
}

function getFormatterDate(timestamp: number, month: number, type?: CalendarDayType): CalendarDayItem {
  let item: CalendarDayItem = {
    date: timestamp,
    text: month + 1,
    topInfo: '',
    bottomInfo: '',
    type,
    disabled: compareMonth(timestamp, props.minDate) === -1 || compareMonth(timestamp, props.maxDate) === 1,
    isLastRow: month >= 8
  }

  if (props.formatter) {
    if (typeof props.formatter === 'function') {
      const formatted = props.formatter(item)
      if (formatted) item = formatted
    } else {
      console.error('[wot-ui-x] error(wd-calendar-view): the formatter prop of wd-calendar-view should be a function')
    }
  }

  return item
}

/** 年面板内的月份文案，旧 `calendarView.month` = `M月`。 */
function getMonthLabel(timestamp: number): string {
  return formatDate(timestamp, translate('month'))
}
</script>

<template>
  <view class="wd-year">
    <view v-if="props.showTitle" class="wd-year__title" :style="titleStyle">
      <text class="wd-year__title-text wd-calendar-view__year-title" :style="titleTextStyle">{{ yearTitle }}</text>
    </view>
    <view class="wd-year__months" :style="monthsStyle">
      <view
        v-for="(item, index) in months"
        :key="item.date"
        :class="['wd-year__month', item.classes]"
        :style="item.cellStyle"
        @click="handleDateClick(index)"
      >
        <view v-if="item.showStartHalf" class="wd-year__month-half wd-year__month-half--start" :style="startHalfStyle" />
        <view v-if="item.showEndHalf" class="wd-year__month-half wd-year__month-half--end" :style="endHalfStyle" />
        <view class="wd-year__month-container" :style="item.containerStyle">
          <view v-if="item.topInfo" class="wd-year__month-top wd-calendar-view__year-info wd-calendar-view__year-info--top" :style="item.topStyle">
            <text class="wd-year__month-top-text" :style="item.infoTextStyle">{{ item.topInfo }}</text>
          </view>
          <text class="wd-year__month-text wd-calendar-view__month-text" :style="item.textStyle">{{ getMonthLabel(item.date) }}</text>
          <view
            v-if="item.bottomInfo"
            class="wd-year__month-bottom wd-calendar-view__year-info wd-calendar-view__year-info--bottom"
            :style="item.bottomStyle"
          >
            <text class="wd-year__month-bottom-text" :style="item.infoTextStyle">{{ item.bottomInfo }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss">
@use './index.scss';
</style>

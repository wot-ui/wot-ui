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
import { buildMonthDays, localDayKey, useSelectedDays } from '../calendar-data'
import {
  compareDate,
  formatMonthTitle,
  getDateByDefaultTime,
  getDayByOffset,
  getDayOffset,
  getItemClass,
  getMonthEndDay,
  getNextDay,
  getPrevDay,
  getWeekRange,
  hasDateValue,
  isRange
} from '../utils'
import { monthProps, type MonthChangePayload, type MonthDayView } from './types'
import type { CalendarDayItem, CalendarDayType } from '../types'
import { useTranslate } from '../../../composables/use-translate'

const { translate } = useTranslate('calendar-view')

defineOptions({ name: 'wd-month', styleIsolation: 'isolated' })

const props = defineProps(monthProps)
const emit = defineEmits<{
  change: [payload: MonthChangePayload]
  'range-limit': [message: string]
}>()

const { token, metrics } = usePanelContext()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCalendarViewTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCalendarViewTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const { roleFallback } = useCalendarViewTheme()
const selectedDays = useSelectedDays(() => (props.type === 'dates' ? props.value : null))
// 选择器必须与 index.scss 的实际落点逐字一致；未启用 CSS 的落点继续输出当前主题的具体值。
const MONTH_TITLE = '.wd-calendar-view__month-title'
const INFO_TOP = '.wd-calendar-view__info--top'
const INFO_BOTTOM = '.wd-calendar-view__info--bottom'
/** 惰性读取主题快照，避免为已由 CSS 接管的属性建立无关依赖。 */
const fallback = (selector: string, name: ComponentCssToken, consumer: string, property: string) => roleFallback(name, consumer, property, selector)

/** 微信将同月共用的具体令牌只传一次，避免每个日期格重复携带长样式。 */
const sharedStyle = computed(() => {
  let style = ''
  // #ifdef MP-WEIXIN
  style = styleToString({
    '--wd-calendar-day-height': token.value.dayHeight,
    '--wd-calendar-day-font-size': token.value.dayFontSize,
    '--wd-calendar-day-font-weight': token.value.dayFontWeight,
    '--wd-calendar-info-font-size': token.value.infoFontSize,
    '--wd-calendar-info-line-height': token.value.infoLineHeight
  })
  // #endif
  return style
})

/** 当月 1 日相对周起始天的空位数。 */
const offset = computed(() => {
  const firstDayOfWeek = props.firstDayOfWeek >= 7 ? props.firstDayOfWeek % 7 : props.firstDayOfWeek
  return (7 + new Date(props.date).getDay() - firstDayOfWeek) % 7
})

/** 标题块样式：尺寸与滚动定位共用同一组令牌。 */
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
    ...fallback(MONTH_TITLE, 'calendar-view-panel-title-color', 'calendar-view.title', 'color'),
    ...fallback(MONTH_TITLE, 'calendar-view-panel-title-font-size', 'calendar-view.title', 'font-size'),
    ...fallback(MONTH_TITLE, 'calendar-view-panel-title-font-weight', 'calendar-view.title', 'font-weight')
  })
)

const daysStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'column',
    padding: token.value.itemPadding,
    'box-sizing': 'border-box'
  })
)

/** 固定七列坐标，避免原生百分比宽度舍入后把第七列挤到下一行。 */
const gridStyle = computed(() => {
  const rows = Math.ceil((offset.value + baseDays.value.length) / 7)
  return styleToString({ position: 'relative', width: '100%', height: `${rows * metrics.value.dayHeight + (rows - 1) * metrics.value.rowGap}px` })
})

/** 范围起点右侧背景；旧实现用 `::after`，原生改为真实节点。 */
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

/** 范围终点左侧背景。 */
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
  // #ifndef MP-WEIXIN
  position: 'absolute',
  top: '0',
  right: '0',
  bottom: '0',
  left: '0',
  display: 'flex',
  'flex-direction': 'column',
  'align-items': 'center',
  'justify-content': 'center',
  'box-sizing': 'border-box',
  'z-index': '2'
  // #endif
}))

const infoBaseStyle = computed<Record<string, string>>(() => ({
  position: 'absolute',
  left: '0',
  right: '0'
}))

const monthTitle = computed(() => formatMonthTitle(props.date))

/** 与选择状态无关的日期和坐标，只保留当前月份的一份缓存。 */
const baseDays = computed(() => buildMonthDays(props.date, offset.value))
const dayLayouts = computed(() =>
  baseDays.value.map((item) => ({
    position: 'absolute',
    left: `${(item.column * 100) / 7}%`,
    top: `${item.row * (metrics.value.dayHeight + metrics.value.rowGap)}px`,
    // #ifndef MP-WEIXIN
    width: `${100 / 7}%`,
    height: token.value.dayHeight,
    'box-sizing': 'border-box',
    // #endif
    'margin-bottom': item.isLastRow ? '0px' : token.value.itemMarginBottom
  }))
)
const dayCellStyles = computed(() => dayLayouts.value.map((style) => styleToString(style)))
const topInfoStyle = computed(() =>
  styleToString({
    ...infoBaseStyle.value,
    ...fallback(INFO_TOP, 'calendar-view-info-position', 'calendar-view.day-info', 'top')
  })
)
const bottomInfoStyle = computed(() =>
  styleToString({
    ...infoBaseStyle.value,
    ...fallback(INFO_BOTTOM, 'calendar-view-info-position', 'calendar-view.day-info', 'bottom')
  })
)

/** 渲染数据；formatter 在状态与禁用计算之后执行，与旧实现顺序一致。 */
const days = computed<MonthDayView[]>(() => {
  const weekValue =
    (props.type === 'week' && hasDateValue(props.value as number)) ||
    (props.type === 'weekrange' && Array.isArray(props.value) && props.value.length > 0)
  const currentValue = weekValue ? getWeekValue() : props.value
  const list: MonthDayView[] = []

  for (const base of baseDays.value) {
    const { date: timestamp, day } = base
    let type: CalendarDayType = getDayType(timestamp, currentValue)
    if (!type && compareDate(timestamp, Date.now()) === 0) type = 'current'
    list.push(createDayView(timestamp, day, type))
  }

  return list
})

function createDayView(timestamp: number, day: number, type: CalendarDayType): MonthDayView {
  const item = getFormatterDate(timestamp, day, type, baseDays.value[day - 1].isLastRow)
  const dayType = item.type || ''
  const selectedLike = ['selected', 'multiple-selected', 'multiple-middle', 'start', 'end', 'same'].indexOf(dayType) > -1
  const middle = dayType === 'middle'
  const infoColor = selectedLike
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-selected', 'calendar-view.day-info')
    : middle
    ? componentStyleToken(themeTokens.value, 'calendar-view-range-color', 'calendar-view.day-info')
    : dayType === 'current'
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-active', 'calendar-view.day-info')
    : componentStyleToken(themeTokens.value, 'calendar-view-day-color', 'calendar-view.day-info')
  // 日期文字的状态色与信息行同源但节点不同，按文字节点单独取值。
  const textColor = item.disabled
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-disabled', 'calendar-view.day-text')
    : selectedLike
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-selected', 'calendar-view.day-text')
    : middle
    ? componentStyleToken(themeTokens.value, 'calendar-view-range-color', 'calendar-view.day-text')
    : dayType === 'current'
    ? componentStyleToken(themeTokens.value, 'calendar-view-color-active', 'calendar-view.day-text')
    : componentStyleToken(themeTokens.value, 'calendar-view-day-color', 'calendar-view.day-text')
  const withoutEnd = isRange(props.type) && Array.isArray(props.value) && !hasDateValue(props.value[1])
  const classes: string[] = []
  if (item.disabled) classes.push('is-disabled')
  if (item.isLastRow) classes.push('is-last-row')
  classes.push(getItemClass(dayType, props.value, props.type))
  if (item.customClass) classes.push(item.customClass)

  // formatter 未改变末行布局时也复用样式；覆盖末行标记仍按回调结果计算。
  const cellStyle =
    !!item.isLastRow !== baseDays.value[day - 1].isLastRow
      ? styleToString({ ...dayLayouts.value[day - 1], 'margin-bottom': item.isLastRow ? '0px' : token.value.itemMarginBottom })
      : dayCellStyles.value[day - 1]

  const containerStyle: Record<string, string> = { ...containerBaseStyle.value }
  // 普通日期的透明背景与零圆角在微信样式表中声明，不逐格重复传输。
  let writeContainerStyle = true
  // #ifdef MP-WEIXIN
  writeContainerStyle = selectedLike || middle
  // #endif
  if (writeContainerStyle) {
    containerStyle['background-color'] = selectedLike
      ? componentStyleToken(themeTokens.value, 'calendar-view-color-active', 'calendar-view.day-container')
      : middle
      ? componentBackground(themeTokens.value, 'calendar-view-range-bg')
      : 'transparent'
    containerStyle['border-radius'] = selectedLike || middle ? resolveRadius(dayType) : '0px'
  }

  const textStyle = styleToString({
    // #ifndef MP-WEIXIN
    'font-size': token.value.dayFontSize,
    'line-height': token.value.dayHeight,
    'font-weight': token.value.dayFontWeight,
    'text-align': 'center',
    // #endif
    color: textColor
  })

  return {
    ...item,
    type: dayType,
    classes: classes.join(' '),
    showStartHalf: dayType === 'start' && !withoutEnd,
    showEndHalf: dayType === 'end',
    cellStyle,
    containerStyle: styleToString(containerStyle),
    textStyle,
    topStyle: topInfoStyle.value,
    bottomStyle: bottomInfoStyle.value,
    infoTextStyle: styleToString({
      // #ifndef MP-WEIXIN
      width: '100%',
      'font-size': token.value.infoFontSize,
      'line-height': token.value.infoLineHeight,
      'text-align': 'center',
      // #endif
      color: infoColor
    })
  }
}

function resolveRadius(type: CalendarDayType): string {
  const radius = componentStyleToken(themeTokens.value, 'calendar-view-border-radius-active', 'calendar-view.day-container')
  if (type === 'start') return `${radius} 0px 0px ${radius}`
  if (type === 'end') return `0px ${radius} ${radius} 0px`
  return radius
}

function getDayType(timestamp: number, value: number | (number | null)[] | null): CalendarDayType {
  switch (props.type) {
    case 'dates':
      return getDatesType(timestamp)
    case 'daterange':
    case 'datetimerange':
      return getDatetimeType(timestamp, value)
    case 'week':
    case 'weekrange':
      return getWeektimeType(timestamp, value)
    default:
      return getDateType(timestamp)
  }
}

function getDateType(timestamp: number): CalendarDayType {
  return hasDateValue(props.value as number) && compareDate(timestamp, props.value as number) === 0 ? 'selected' : ''
}

function getDatesType(timestamp: number): CalendarDayType {
  const value = props.value
  if (!Array.isArray(value)) return ''

  const isSelected = (day: number) => selectedDays.value.has(localDayKey(day))
  if (!isSelected(timestamp)) return ''

  const prevSelected = isSelected(getPrevDay(timestamp))
  const nextSelected = isSelected(getNextDay(timestamp))
  if (prevSelected && nextSelected) return 'multiple-middle'
  if (prevSelected) return 'end'
  if (nextSelected) return 'start'
  return 'multiple-selected'
}

function getDatetimeType(timestamp: number, value: number | (number | null)[] | null): CalendarDayType {
  const [startDate, endDate] = Array.isArray(value) ? value : []
  if (hasDateValue(startDate) && compareDate(timestamp, startDate) === 0) {
    if (props.allowSameDay && hasDateValue(endDate) && compareDate(startDate, endDate) === 0) return 'same'
    return 'start'
  }
  if (hasDateValue(endDate) && compareDate(timestamp, endDate) === 0) return 'end'
  if (hasDateValue(startDate) && hasDateValue(endDate) && compareDate(timestamp, startDate) === 1 && compareDate(timestamp, endDate) === -1) {
    return 'middle'
  }
  return ''
}

function getWeektimeType(timestamp: number, value: number | (number | null)[] | null): CalendarDayType {
  const [startDate, endDate] = Array.isArray(value) ? value : []
  if (hasDateValue(startDate) && compareDate(timestamp, startDate) === 0) return 'start'
  if (hasDateValue(endDate) && compareDate(timestamp, endDate) === 0) return 'end'
  if (hasDateValue(startDate) && hasDateValue(endDate) && compareDate(timestamp, startDate) === 1 && compareDate(timestamp, endDate) === -1) {
    return 'middle'
  }
  return ''
}

function getWeekValue(): number | (number | null)[] {
  if (props.type === 'week') {
    return getWeekRange(props.value as number, props.firstDayOfWeek)
  }

  const [startDate, endDate] = Array.isArray(props.value) ? props.value : []
  if (!hasDateValue(startDate)) return []
  const startWeekRange = getWeekRange(startDate, props.firstDayOfWeek)
  if (!hasDateValue(endDate)) return startWeekRange
  const endWeekRange = getWeekRange(endDate, props.firstDayOfWeek)
  return [startWeekRange[0], endWeekRange[1]]
}

function isLastRow(timestamp: number): boolean {
  const value = new Date(timestamp)
  const currentDay = value.getDate()
  const daysInMonth = getMonthEndDay(value.getFullYear(), value.getMonth() + 1)
  const totalRows = Math.ceil((offset.value + daysInMonth) / 7)
  return Math.ceil((offset.value + currentDay) / 7) === totalRows
}

function handleDateClick(index: number) {
  const item = days.value[index]
  if (!item) return
  switch (props.type) {
    case 'dates':
      handleDatesChange(item)
      break
    case 'daterange':
    case 'datetimerange':
      handleDateRangeChange(item)
      break
    case 'week':
      handleWeekChange(item)
      break
    case 'weekrange':
      handleWeekRangeChange(item)
      break
    default:
      handleDateChange(item)
  }
}

/** 应用默认时分秒并限制在可选区间内。 */
function getDate(date: number, isEnd = false): number {
  let result = date
  const defaultTime = props.defaultTime && props.defaultTime.length > 0 ? (isEnd ? props.defaultTime[1] : props.defaultTime[0]) : undefined
  if (defaultTime && defaultTime.length > 0) {
    result = getDateByDefaultTime(date, defaultTime)
  }
  if (result < props.minDate) return props.minDate
  if (result > props.maxDate) return props.maxDate
  return result
}

function handleDateChange(item: MonthDayView) {
  if (item.disabled || item.type === 'selected') return
  emit('change', { value: getDate(item.date), type: 'start' })
}

function handleDatesChange(item: MonthDayView) {
  if (item.disabled) return
  const currentValue = Array.isArray(props.value) ? props.value.slice() : []
  const index = currentValue.findIndex((value) => hasDateValue(value) && compareDate(value, item.date) === 0)
  const value = index === -1 ? [...currentValue, getDate(item.date)] : currentValue.filter((_, itemIndex) => itemIndex !== index)
  emit('change', { value })
}

function handleDateRangeChange(item: MonthDayView) {
  if (item.disabled) return

  const [startDate, endDate] = Array.isArray(props.value) ? props.value : []
  const compare = compareDate(item.date, startDate)
  let value: (number | null)[] = []
  let type: 'start' | 'end' | '' = ''

  // 禁止选择同个日期；只拦“起始日、且没有结束日”的重新点击。
  if (!props.allowSameDay && compare === 0 && (props.type === 'daterange' || props.type === 'datetimerange') && !hasDateValue(endDate)) return

  if (hasDateValue(startDate) && !hasDateValue(endDate) && compare > -1) {
    if (props.maxRange && getDayOffset(item.date, startDate) > props.maxRange) {
      const maxEndDate = getDayByOffset(startDate, props.maxRange - 1)
      value = [startDate, getDate(maxEndDate, true)]
      emit('range-limit', props.rangePrompt || translate('rangePrompt', props.maxRange))
    } else {
      value = [startDate, getDate(item.date, true)]
    }
  } else if (props.type === 'datetimerange' && hasDateValue(startDate) && hasDateValue(endDate)) {
    // 时间范围已选满时，重新点击起止日期用于继续调整时间。
    if (compare === 0) {
      type = 'start'
      value = (props.value as number[]).slice()
    } else if (compareDate(item.date, endDate) === 0) {
      type = 'end'
      value = (props.value as number[]).slice()
    } else {
      value = [getDate(item.date), null]
    }
  } else {
    value = [getDate(item.date), null]
  }

  emit('change', { value, type: type || (hasDateValue(value[1]) ? 'end' : 'start') })
}

function handleWeekChange(item: MonthDayView) {
  const [weekStart] = getWeekRange(item.date, props.firstDayOfWeek)
  // 周的第一天如果是禁用状态，则不可选中。
  if (getFormatterDate(weekStart, new Date(weekStart).getDate()).disabled) return
  emit('change', { value: getDayByOffset(getDate(weekStart), 1) })
}

function handleWeekRangeChange(item: MonthDayView) {
  const [weekStartDate] = getWeekRange(item.date, props.firstDayOfWeek)
  if (getFormatterDate(weekStartDate, new Date(weekStartDate).getDate()).disabled) return

  const [startDate, endDate] = Array.isArray(props.value) ? props.value : []
  const [startWeekStartDate] = hasDateValue(startDate) ? getWeekRange(startDate, props.firstDayOfWeek) : []
  const startWeekStart = hasDateValue(startWeekStartDate) ? startWeekStartDate : weekStartDate
  const compare = compareDate(weekStartDate, startWeekStart)
  let value: (number | null)[] = []

  if (hasDateValue(startDate) && !hasDateValue(endDate) && compare > -1) {
    if (!props.allowSameDay && compare === 0) return
    value = [getDayByOffset(getDate(startWeekStart), 1), getDayByOffset(getDate(weekStartDate), 1)]
  } else {
    value = [getDayByOffset(getDate(weekStartDate), 1), null]
  }

  emit('change', { value })
}

function getFormatterDate(timestamp: number, day: string | number, type?: CalendarDayType, lastRow?: boolean): CalendarDayItem {
  let item: CalendarDayItem = {
    date: timestamp,
    text: day,
    topInfo: '',
    bottomInfo: '',
    type,
    disabled: compareDate(timestamp, props.minDate) === -1 || compareDate(timestamp, props.maxDate) === 1,
    isLastRow: lastRow ?? isLastRow(timestamp)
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
</script>

<template>
  <view class="wd-month" :style="sharedStyle">
    <view v-if="props.showTitle" class="wd-month__title" :style="titleStyle">
      <text class="wd-month__title-text wd-calendar-view__month-title" :style="titleTextStyle">{{ monthTitle }}</text>
    </view>
    <view class="wd-month__days" :style="daysStyle">
      <view class="wd-month__grid" :style="gridStyle">
        <view
          v-for="(item, index) in days"
          :key="item.date"
          :class="['wd-month__day', item.classes]"
          :style="item.cellStyle"
          @click="handleDateClick(index)"
        >
          <view v-if="item.showStartHalf" class="wd-month__day-half wd-month__day-half--start" :style="startHalfStyle" />
          <view v-if="item.showEndHalf" class="wd-month__day-half wd-month__day-half--end" :style="endHalfStyle" />
          <view class="wd-month__day-container" :style="item.containerStyle">
            <view v-if="item.topInfo" class="wd-month__day-top wd-calendar-view__info wd-calendar-view__info--top" :style="item.topStyle">
              <text class="wd-month__day-top-text" :style="item.infoTextStyle">{{ item.topInfo }}</text>
            </view>
            <text class="wd-month__day-text" :style="item.textStyle">{{ item.text }}</text>
            <view v-if="item.bottomInfo" class="wd-month__day-bottom wd-calendar-view__info wd-calendar-view__info--bottom" :style="item.bottomStyle">
              <text class="wd-month__day-bottom-text" :style="item.infoTextStyle">{{ item.bottomInfo }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss">
@use './index.scss';
</style>

<script setup lang="ts">
// #ifdef MP-WEIXIN
import { getCurrentInstance } from 'vue'
// #endif
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
import { componentStyleToken } from '../../../styles/theme-value'
import { useCalendarViewTheme } from '../use-role-lookup'
import { useCalendarWindow } from '../calendar-window'
import { useCalendarScrollCover } from '../calendar-scroll-cover'
import WdIcon from '../../wd-icon/wd-icon.vue'
import WdDatetimePickerView from '../../wd-datetime-picker-view/wd-datetime-picker-view.vue'
import type { DatetimeNumeric, DatetimePickerViewColumnType } from '../../wd-datetime-picker-view/types'
import WdToast from '../../wd-toast/wd-toast.vue'
import { useToast } from '../../wd-toast'
import { compareMonth, formatMonthTitle, getMonthEndDay, getMonths, getWeekLabel, hasDateValue, isSameValue, padZero } from '../utils'
import { isValidDateRange, resolveScrollDate } from '../scroll-date'
import Month from '../month/month.vue'
import { useSelectedDays } from '../calendar-data'
import { monthPanelProps, type MonthInfo, type MonthPanelDateChange, type MonthPanelExpose, type MonthPanelTimeType } from './types'
import type { CalendarFormatValue } from '../types'
import { useTranslate } from '../../../composables/use-translate'

const { translate } = useTranslate('calendar-view')

defineOptions({ name: 'wd-month-panel', styleIsolation: 'isolated' })

const props = defineProps(monthPanelProps)
const emit = defineEmits<{
  change: [payload: { value: CalendarFormatValue }]
  pickstart: []
  pickend: []
}>()

const toast = useToast()
const { token, metrics } = usePanelContext(true)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCalendarViewTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCalendarViewTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const { roleFallback } = useCalendarViewTheme()
/** 上/下页控制图标：尺寸与状态色最终落在 wd-icon 的根尺寸与字形上。 */
const controlIconSize = computed(() => componentStyleToken(themeTokens.value, 'calendar-view-control-icon-size', 'calendar-view.control-icon'))
const controlIconColor = computed(() => componentStyleToken(themeTokens.value, 'calendar-view-control-icon-color', 'calendar-view.control-icon'))
const controlDisabledColor = computed(() =>
  componentStyleToken(themeTokens.value, 'calendar-view-control-color-disabled', 'calendar-view.control-icon')
)
// 选择器必须与 index.scss 的实际落点逐字一致；未启用 CSS 的落点继续输出当前主题的具体值。
const PANEL_TITLE = '.wd-calendar-view__panel-title'
const WEEK_TEXT = '.wd-calendar-view__week-text'
const CONTROLS = '.wd-calendar-view__controls'
const TIME = '.wd-calendar-view__time'
const TIME_PICKER = '.wd-calendar-view__time-picker'
/** 惰性读取主题快照，避免为已由 CSS 接管的属性建立无关依赖。 */
const fallback = (selector: string, name: ComponentCssToken, consumer: string, property: string) => roleFallback(name, consumer, property, selector)
/** 单值间距按独边属性落地，与样式表的四方向消费保持一致。 */
const paddingSides = (selector: string, name: ComponentCssToken, consumer: string) => ({
  ...fallback(selector, name, consumer, 'padding-top'),
  ...fallback(selector, name, consumer, 'padding-right'),
  ...fallback(selector, name, consumer, 'padding-bottom'),
  ...fallback(selector, name, consumer, 'padding-left')
})
useSelectedDays(() => (props.type === 'dates' ? props.value : null), true)

/** 下发给滚动容器的位置；实际位置另由 scroll 事件记录。 */
const scrollTop = ref(0)
/** 当前显示的月份索引（滚动模式的标题）。 */
const scrollIndex = ref(0)
/** 时间选择器当前值 `HH:mm(:ss)`。 */
const timeValue = ref('')
/** 当前编辑的时间侧。 */
const timeType = ref<MonthPanelTimeType>('')
/** 内部保存最近一次发出的值，避免监听器重复回写。 */
const innerValue = ref<MonthPanelDateChange['value']>(null)
/** 当前显示月份（switchMode !== 'none'）。 */
const currentDisplayMonth = ref({ year: new Date().getFullYear(), month: new Date().getMonth() })

let disposed = false
let scrollVersion = 0
let actualScrollTop = 0
// #ifdef APP-ANDROID
/** Android 隐藏容器的零高度回报不代表用户滚动到范围顶部。 */
let nativeLayoutCollapsed = false
// #endif
// #ifdef MP-WEIXIN
const instance = getCurrentInstance()
// #endif

const timeTypeVisible = computed(() => timeType.value !== '')

/** 当前显示月份首日时间戳。 */
const currentMonthDate = computed(() => new Date(currentDisplayMonth.value.year, currentDisplayMonth.value.month, 1).getTime())

const controlsTitle = computed(() => formatMonthTitle(currentMonthDate.value))

/** 滚动模式标题：越界时回退第一个月，避免空数组取值。 */
const title = computed(() => {
  const list = months.value
  if (!list.length) return ''
  return formatMonthTitle(list[Math.min(scrollIndex.value, list.length - 1)].date)
})

function getMonthStart(year: number, month: number): number {
  return new Date(year, month, 1).getTime()
}

const isPrevMonthDisabled = computed(() => {
  const { year, month } = currentDisplayMonth.value
  const minDate = new Date(props.minDate)
  return getMonthStart(year, month - 1) < getMonthStart(minDate.getFullYear(), minDate.getMonth())
})

const isNextMonthDisabled = computed(() => {
  const { year, month } = currentDisplayMonth.value
  const maxDate = new Date(props.maxDate)
  return getMonthStart(year, month + 1) > getMonthStart(maxDate.getFullYear(), maxDate.getMonth())
})

const isPrevYearDisabled = computed(() => {
  const { year, month } = currentDisplayMonth.value
  const minDate = new Date(props.minDate)
  if (year - 1 < minDate.getFullYear()) return true
  return year - 1 === minDate.getFullYear() && month < minDate.getMonth()
})

const isNextYearDisabled = computed(() => {
  const { year, month } = currentDisplayMonth.value
  const maxDate = new Date(props.maxDate)
  if (year + 1 > maxDate.getFullYear()) return true
  return year + 1 === maxDate.getFullYear() && month > maxDate.getMonth()
})

/** 月份首日相对周起始天的偏移；>=7 的取值先归一化，避免负余数。 */
function monthOffset(month: number): number {
  const firstDayOfWeek = props.firstDayOfWeek >= 7 ? props.firstDayOfWeek % 7 : props.firstDayOfWeek
  return (7 + new Date(month).getDay() - firstDayOfWeek) % 7
}

/** 每个月的滚动高度：行高 + 行间距 + 非首月标题。 */
const months = computed<MonthInfo[]>(() => {
  if (!isValidDateRange(props.minDate, props.maxDate)) return []
  const { dayHeight, rowGap, titleHeight, bodyPadding } = metrics.value
  return getMonths(props.minDate, props.maxDate).map((month, index) => {
    const value = new Date(month)
    const totalDay = getMonthEndDay(value.getFullYear(), value.getMonth() + 1)
    const rows = Math.ceil((monthOffset(month) + totalDay) / 7)
    return {
      height: bodyPadding + rows * dayHeight + (rows - 1) * rowGap + (index === 0 ? 0 : titleHeight),
      date: month
    }
  })
})

/** 渲染的月份：滚动模式全部，固定模式仅当前月。 */
const allDisplayMonths = computed<MonthInfo[]>(() => {
  if (!isValidDateRange(props.minDate, props.maxDate)) return []
  if (props.switchMode === 'none') return months.value
  const { dayHeight, rowGap } = metrics.value
  const totalDay = getMonthEndDay(currentDisplayMonth.value.year, currentDisplayMonth.value.month + 1)
  const rows = Math.ceil((monthOffset(currentMonthDate.value) + totalDay) / 7)
  return [{ height: metrics.value.bodyPadding + rows * dayHeight + (rows - 1) * rowGap, date: currentMonthDate.value }]
})

const weekLabel = computed(() => (index: number) => getWeekLabel(index - 1))

/** 周标题列样式。 */
const weeksStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    padding: componentStyleToken(themeTokens.value, 'calendar-view-weeks-padding', 'calendar-view.weeks'),
    'box-sizing': 'border-box'
  })
)

const weekStyle = computed(() => styleToString({ flex: '1', 'text-align': 'center' }))

const weekTextStyle = computed(() =>
  styleToString({
    'text-align': 'center',
    ...fallback(WEEK_TEXT, 'calendar-view-week-color', 'calendar-view.week-text', 'color'),
    ...fallback(WEEK_TEXT, 'calendar-view-week-font-size', 'calendar-view.week-text', 'font-size'),
    ...fallback(WEEK_TEXT, 'calendar-view-week-line-height', 'calendar-view.week-text', 'line-height')
  })
)

const controlsStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'space-between',
    'box-sizing': 'border-box',
    ...paddingSides(CONTROLS, 'calendar-view-controls-padding', 'calendar-view.controls')
  })
)

const controlStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center'
  })
)

const controlsTitleStyle = computed(() =>
  styleToString({
    'line-height': token.value.panelTitleLineHeight,
    ...fallback(PANEL_TITLE, 'calendar-view-panel-title-color', 'calendar-view.title', 'color'),
    ...fallback(PANEL_TITLE, 'calendar-view-panel-title-font-size', 'calendar-view.title', 'font-size'),
    ...fallback(PANEL_TITLE, 'calendar-view-panel-title-font-weight', 'calendar-view.title', 'font-weight')
  })
)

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
    ...fallback(PANEL_TITLE, 'calendar-view-panel-title-color', 'calendar-view.title', 'color'),
    ...fallback(PANEL_TITLE, 'calendar-view-panel-title-font-size', 'calendar-view.title', 'font-size'),
    ...fallback(PANEL_TITLE, 'calendar-view-panel-title-font-weight', 'calendar-view.title', 'font-weight')
  })
)

const iconGapStyle = computed(() =>
  styleToString({ 'margin-right': componentStyleToken(themeTokens.value, 'calendar-view-control-icon-spacing', 'calendar-view.control-icon') })
)

const viewportHeight = computed(() => Math.max(0, timeTypeVisible.value ? props.panelHeight - 120 : props.panelHeight))

const containerStyle = computed(() =>
  styleToString({
    height: `${viewportHeight.value}px`,
    'box-sizing': 'border-box'
  })
)

const windowGeometry = computed(() => ({
  firstDayOfWeek: props.firstDayOfWeek,
  titleHeight: props.switchMode === 'none' ? metrics.value.titleHeight : 0,
  bodyPaddingTop: metrics.value.bodyPaddingTop,
  rowStride: metrics.value.dayHeight + metrics.value.rowGap
}))
const windowEnabled = computed(
  () => props.switchMode === 'none' && !props.formatter && windowGeometry.value.rowStride > 0 && metrics.value.titleHeight >= 0
)
let nativeWindow = false
// #ifdef APP
nativeWindow = true
// #endif
const calendarWindow = useCalendarWindow(
  allDisplayMonths,
  windowEnabled,
  viewportHeight,
  windowGeometry,
  (top) => {
    scrollIndex.value = calendarWindow.update(top)
    void applyScrollTop(top)
  },
  nativeWindow
)
const scrollCover = useCalendarScrollCover()
const viewportRef = scrollCover.viewport
const coverSource = scrollCover.source
const coverReady = scrollCover.ready
const viewportStyle = computed(() => `position:relative;width:100%;height:${viewportHeight.value}px;overflow:hidden;`)
watch([allDisplayMonths, viewportHeight, windowGeometry, windowEnabled], scrollCover.cancel)
const displayMonths = calendarWindow.renderedItems
const transitioning = calendarWindow.transitioning
const contentStyle = computed(() =>
  styleToString({
    width: '100%',
    ...(transitioning.value ? { position: 'relative', height: `${calendarWindow.totalHeight.value}px`, 'flex-shrink': '0' } : {})
  })
)
const topSpaceStyle = computed(() => styleToString({ height: `${transitioning.value ? 0 : calendarWindow.topSpace.value}px`, 'flex-shrink': '0' }))
const bottomSpaceStyle = computed(() =>
  styleToString({ height: `${transitioning.value ? 0 : calendarWindow.bottomSpace.value}px`, 'flex-shrink': '0' })
)
const itemStyle = (top: number, height: number) =>
  transitioning.value ? `position:absolute;left:0;top:${top}px;width:100%;height:${height}px;` : 'width:100%;'

const timeStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    ...fallback(TIME, 'calendar-view-time-box-shadow', 'calendar-view.time-box', 'box-shadow')
  })
)

const timeLabelStyle = computed(() =>
  styleToString({
    position: 'relative',
    flex: '1',
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'center',
    ...fallback(TIME_PICKER, 'calendar-view-time-picker-font-size', 'calendar-view.time-picker', 'font-size'),
    ...fallback(TIME_PICKER, 'calendar-view-time-picker-color', 'calendar-view.time-picker', 'color')
  })
)

const timeLabelTextStyle = computed(() =>
  styleToString({
    position: 'relative',
    'z-index': '1',
    'text-align': 'center',
    ...fallback(TIME_PICKER, 'calendar-view-time-picker-font-size', 'calendar-view.time-picker', 'font-size'),
    ...fallback(TIME_PICKER, 'calendar-view-time-picker-color', 'calendar-view.time-picker', 'color')
  })
)

const timePickerStyle = computed(() => styleToString({ flex: '3' }))

watch(
  () => props.type,
  (value) => {
    // 离开时间类型时收起时间滚轮，避免旧实现把 datetime 的时间面板留在 week/month 上。
    if (value.indexOf('time') === -1) {
      timeType.value = ''
      timeValue.value = ''
    }
    if (
      (value === 'datetime' && hasDateValue(props.value as number)) ||
      (value === 'datetimerange' && Array.isArray(props.value) && hasDateValue(props.value[0]))
    ) {
      setTime(props.value, 'start')
    }
  },
  { deep: true, immediate: true }
)

watch(
  () => props.switchMode,
  (value) => {
    // 运行中从平铺切到按月/按年浏览时，定位到当前选中值，而不是停留在组件初次挂载的月份。
    if (value !== 'none') initCurrentDisplayMonth()
    void scrollIntoView()
  }
)

watch(
  () => props.value,
  (value) => {
    if (isSameValue(value, innerValue.value)) return
    if (
      (props.type === 'datetime' && hasDateValue(value as number)) ||
      (props.type === 'datetimerange' && Array.isArray(value) && hasDateValue(value[0]))
    ) {
      setTime(value, 'start')
    }
  },
  { deep: true, immediate: true }
)

onMounted(() => {
  if (props.switchMode !== 'none') initCurrentDisplayMonth()
  scrollIntoView()
})

onBeforeUnmount(() => {
  disposed = true
  scrollVersion++
})

/** 初始化固定模式下展示的月份：选中值 → 今天 → 限制到可选区间。 */
function initCurrentDisplayMonth() {
  const activeDate = resolveScrollDate(props.value, props.minDate, props.maxDate)
  if (activeDate === null) return
  const value = new Date(activeDate)
  currentDisplayMonth.value = { year: value.getFullYear(), month: value.getMonth() }
}

/** 按实际渲染的月份计算目标位置，固定模式不累计未渲染月份的高度。 */
function resolveScrollPosition(): { top: number; index: number } {
  const { dayHeight, rowGap, titleHeight } = metrics.value
  const activeDate = resolveScrollDate(props.value, props.minDate, props.maxDate)
  if (activeDate === null) return { top: 0, index: 0 }
  // 固定模式滚动前先对齐展示月份，重开弹层时回到选中值而不是上次浏览位置。
  if (props.switchMode !== 'none') {
    const value = new Date(activeDate)
    currentDisplayMonth.value = { year: value.getFullYear(), month: value.getMonth() }
  }

  let top = 0
  let activeMonthIndex = -1
  const list = allDisplayMonths.value
  if (!list.length) return { top: 0, index: 0 }
  for (let index = 0; index < list.length; index++) {
    if (compareMonth(list[index].date, activeDate) === 0) {
      activeMonthIndex = index
      const value = new Date(activeDate)
      const row = Math.floor((monthOffset(list[index].date) + value.getDate() - 1) / 7)
      top += metrics.value.bodyPaddingTop + row * dayHeight + row * rowGap
      break
    }
    top += list[index].height
  }

  if (activeMonthIndex > 0) top += titleHeight
  return { top, index: Math.max(0, activeMonthIndex) }
}

/** 使当前日期或选中日期滚动到可视区域。 */
async function scrollIntoView() {
  const version = ++scrollVersion
  await nextTick()
  if (disposed || version !== scrollVersion) return
  // #ifdef MP-WEIXIN
  // 隐藏弹层中的初始滚动可能被原生容器忽略；以实际偏移校准后再定位。
  if (typeof uni !== 'undefined' && uni.createSelectorQuery && instance?.proxy) {
    const offset = await new Promise<number | null>((resolve) => {
      uni
        .createSelectorQuery()
        .in(instance.proxy!)
        .select('.wd-month-panel__container')
        .fields({ scrollOffset: true }, () => undefined)
        .exec((result) => {
          const value = result[0]?.scrollTop
          resolve(typeof value === 'number' ? value : null)
        })
    })
    if (disposed || version !== scrollVersion) return
    if (offset !== null) actualScrollTop = offset
  }
  // #endif
  const position = resolveScrollPosition()
  scrollIndex.value = position.index
  await applyScrollTop(position.top)
}

/** 同一目标重复定位时先同步实际位置，避免用负值回顶产生可见闪动。 */
async function applyScrollTop(top: number) {
  const version = ++scrollVersion
  scrollCover.cancel()
  // #ifdef APP-ANDROID
  if (nativeWindow && nativeLayoutCollapsed) {
    nativeLayoutCollapsed = false
    calendarWindow.cancelTransition()
    calendarWindow.update(top)
    scrollTop.value = top
    return
  }
  // #endif
  if (scrollTop.value === top && actualScrollTop !== top) {
    // 原生容器忽略相同指令时，先同步已观测的实际位置，再重新提交目标。
    scrollTop.value = actualScrollTop
    await nextTick()
    if (disposed || version !== scrollVersion) return
  }
  // 大视口用一张有界截图保护旧画面，普通视口直接保留两端月份。
  if (calendarWindow.needsCover(top, actualScrollTop)) {
    await scrollCover.capture(top)
    if (disposed || version !== scrollVersion) return
  }
  if (calendarWindow.prepare(top, actualScrollTop)) {
    await nextTick()
    if (disposed || version !== scrollVersion) return
  }
  calendarWindow.update(top)
  if (!nativeWindow) actualScrollTop = top
  scrollTop.value = top
}

/** 时间列文案：优先调用外部 timeFormatter，否则使用静态中文单位。 */
function internalTimeFormatter(type: DatetimePickerViewColumnType, value: DatetimeNumeric): string {
  if (props.timeFormatter) return props.timeFormatter(type, value)
  if (type === 'hour') return translate('hour', value)
  if (type === 'minute') return translate('minute', value)
  if (type === 'second') return translate('second', value)
  return `${value}`
}

/** 读取某一侧的 `HH:mm(:ss)`。 */
function getTimeValue(date: number | (number | null)[] | null, type: MonthPanelTimeType): string {
  let target: number | null = null
  if (props.type === 'datetime') {
    target = hasDateValue(date as number) ? (date as number) : null
  } else if (Array.isArray(date)) {
    const value = type === 'start' ? date[0] : date[1]
    target = hasDateValue(value) ? value : null
  }
  const value = new Date(target === null ? Date.now() : target)
  const hour = padZero(value.getHours())
  const minute = padZero(value.getMinutes())
  const second = padZero(value.getSeconds())
  return props.hideSecond ? `${hour}:${minute}` : `${hour}:${minute}:${second}`
}

function setTime(value: number | (number | null)[] | null, type?: MonthPanelTimeType) {
  // 旧实现会在“已选满 + 点击开始日”时翻转成结束侧，导致点开始日却改结束时间；
  // 这里按点击侧展示，与 `type` 载荷及注释里的“重新修改开始/结束时间”一致。
  timeType.value = type || ''
  timeValue.value = getTimeValue(value, type || '')
}

function handleDateChange(payload: MonthPanelDateChange) {
  const value = payload.value
  if (!isSameValue(value, props.value)) {
    innerValue.value = value
    emit('change', { value })
  }
  if (props.type.indexOf('time') > -1) setTime(value, payload.type)
}

function handleTimeChange(payload: { value: string | number }) {
  const current = props.value
  if (current === null || current === undefined) return
  const [hour, minute, second] = `${payload.value}`.split(':').map(Number)
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return

  if (props.type === 'datetime' && hasDateValue(current as number)) {
    const value = new Date(current as number)
    value.setHours(hour, minute, props.hideSecond ? 0 : second || 0, 0)
    emit('change', { value: value.getTime() })
  } else if (Array.isArray(current) && props.type === 'datetimerange') {
    const target = timeType.value === 'start' ? current[0] : current[1]
    if (!hasDateValue(target)) return
    const value = new Date(target)
    value.setHours(hour, minute, props.hideSecond ? 0 : second || 0, 0)
    const timestamp = value.getTime()
    if (timestamp === target) return

    const finalValue: (number | null)[] = [current[0], current[1]]
    if (timeType.value === 'start') finalValue[0] = timestamp
    else finalValue[1] = timestamp
    innerValue.value = finalValue
    emit('change', { value: finalValue })
  }
}

function handlePickStart() {
  emit('pickstart')
}

function handlePickEnd() {
  emit('pickend')
}

/** 超限提示由面板统一展示，避免每个月实例各挂一个 toast。 */
function handleRangeLimit(message: string) {
  toast.warning(message)
}

const monthScroll = (event: { detail?: { scrollTop?: number; scrollHeight?: number } }) => {
  const top = Math.max(0, Number(event?.detail?.scrollTop) || 0)
  actualScrollTop = top
  // 原生像素取整会使内容末尾与元数据相差少量 px，以实际滚动范围确认到达。
  const height = event.detail?.scrollHeight
  // #ifdef APP-ANDROID
  if (nativeWindow && top === 0 && height === 0) {
    nativeLayoutCollapsed = true
    scrollTop.value = 0
    scrollCover.cancel()
    calendarWindow.cancelTransition()
    return
  }
  // #endif
  const maximum = typeof height === 'number' && height >= viewportHeight.value ? height - viewportHeight.value : undefined
  scrollCover.observe(top, maximum)
  const index = calendarWindow.observe(top, maximum)
  if (props.switchMode === 'none') scrollIndex.value = index
}

/** 用户手势接管后不再保留上一次程序定位的过渡窗口。 */
function handleScrollTouchStart() {
  scrollCover.cancel()
  scrollVersion++
  calendarWindow.update(actualScrollTop)
  calendarWindow.cancelTransition()
}

function changeMonth(delta: number) {
  const { year, month } = currentDisplayMonth.value
  const value = new Date(year, month + delta, 1)
  currentDisplayMonth.value = { year: value.getFullYear(), month: value.getMonth() }
}

/** 控制栏按钮：禁用时不做任何事，避免模板里出现空处理函数。 */
function onPrevYear() {
  if (isPrevYearDisabled.value) return
  changeYear(-1)
}

function onPrevMonth() {
  if (isPrevMonthDisabled.value) return
  changeMonth(-1)
}

function onNextMonth() {
  if (isNextMonthDisabled.value) return
  changeMonth(1)
}

function onNextYear() {
  if (isNextYearDisabled.value) return
  changeYear(1)
}

function changeYear(delta: number) {
  const { year, month } = currentDisplayMonth.value
  const value = new Date(year + delta, month, 1)
  currentDisplayMonth.value = { year: value.getFullYear(), month: value.getMonth() }
}

// 首帧就使用选中月份和目标位置，避免挂载后先显示最早月份再跳转。
const initialPosition = resolveScrollPosition()
scrollTop.value = initialPosition.top
actualScrollTop = initialPosition.top
scrollIndex.value = initialPosition.index
calendarWindow.update(initialPosition.top)

defineExpose<MonthPanelExpose>({ scrollIntoView })
</script>

<template>
  <view class="wd-month-panel">
    <view v-if="props.switchMode !== 'none'" class="wd-month-panel__controls wd-calendar-view__controls" :style="controlsStyle">
      <view class="wd-month-panel__control" :style="controlStyle">
        <wd-icon
          v-if="props.switchMode === 'year-month'"
          name="double-left"
          :size="controlIconSize"
          :color="isPrevYearDisabled ? controlDisabledColor : controlIconColor"
          :custom-style="iconGapStyle"
          @click="onPrevYear"
        />
        <wd-icon name="left" :size="controlIconSize" :color="isPrevMonthDisabled ? controlDisabledColor : controlIconColor" @click="onPrevMonth" />
      </view>
      <text class="wd-month-panel__controls-title wd-calendar-view__panel-title" :style="controlsTitleStyle">{{ controlsTitle }}</text>
      <view class="wd-month-panel__control" :style="controlStyle">
        <wd-icon
          name="right"
          :size="controlIconSize"
          :color="isNextMonthDisabled ? controlDisabledColor : controlIconColor"
          :custom-style="props.switchMode === 'year-month' ? iconGapStyle : ''"
          @click="onNextMonth"
        />
        <wd-icon
          v-if="props.switchMode === 'year-month'"
          name="double-right"
          :size="controlIconSize"
          :color="isNextYearDisabled ? controlDisabledColor : controlIconColor"
          @click="onNextYear"
        />
      </view>
    </view>

    <view class="wd-month-panel__weeks" :style="weeksStyle">
      <view v-for="item in 7" :key="item" class="wd-month-panel__week" :style="weekStyle">
        <text class="wd-month-panel__week-text wd-calendar-view__week-text" :style="weekTextStyle">{{ weekLabel(item + props.firstDayOfWeek) }}</text>
      </view>
    </view>

    <view v-if="props.showPanelTitle && props.switchMode === 'none'" class="wd-month-panel__title" :style="titleStyle">
      <text class="wd-month-panel__title-text wd-calendar-view__panel-title" :style="titleTextStyle">{{ title }}</text>
    </view>

    <view ref="viewportRef" class="wd-month-panel__viewport" :style="viewportStyle">
      <scroll-view
        class="wd-month-panel__container"
        :style="[containerStyle, coverReady ? 'opacity:0;' : '']"
        direction="vertical"
        :scroll-top="scrollTop"
        @scroll="monthScroll"
        @touchstart="handleScrollTouchStart"
      >
        <view class="wd-month-panel__content" :style="contentStyle">
          <view class="wd-month-panel__spacer" :style="topSpaceStyle" />
          <view v-for="item in displayMonths" :key="item.date" class="wd-month-panel__month" :style="itemStyle(item.top, item.height)">
            <month
              :type="props.type"
              :date="item.date"
              :value="props.value"
              :min-date="props.minDate"
              :max-date="props.maxDate"
              :first-day-of-week="props.firstDayOfWeek"
              :formatter="props.formatter"
              :max-range="props.maxRange"
              :range-prompt="props.rangePrompt"
              :allow-same-day="props.allowSameDay"
              :default-time="props.defaultTime"
              :show-title="props.switchMode === 'none' && item.index !== 0"
              @change="handleDateChange"
              @range-limit="handleRangeLimit"
            />
          </view>
          <view class="wd-month-panel__spacer" :style="bottomSpaceStyle" />
        </view>
      </scroll-view>
      <image
        v-if="coverSource"
        class="wd-calendar-scroll-cover"
        :src="coverSource"
        mode="scaleToFill"
        style="position: absolute; left: 0; top: 0; width: 100%; height: 100%"
        @load="scrollCover.loaded"
        @error="scrollCover.cancel"
        @touchstart.stop="handleScrollTouchStart"
      />
    </view>

    <view v-if="timeTypeVisible" class="wd-month-panel__time wd-calendar-view__time" :style="timeStyle">
      <view v-if="props.type === 'datetimerange'" class="wd-month-panel__time-label wd-calendar-view__time-picker" :style="timeLabelStyle">
        <text class="wd-month-panel__time-text wd-calendar-view__time-picker" :style="timeLabelTextStyle">
          {{ timeType === 'start' ? translate('startTime') : translate('endTime') }}
        </text>
      </view>
      <view class="wd-month-panel__time-picker" :style="timePickerStyle">
        <wd-datetime-picker-view
          v-model="timeValue"
          type="time"
          :item-height="props.itemHeight"
          :visible-item-count="props.visibleItemCount"
          :immediate-change="props.immediateChange"
          :filter="props.timeFilter"
          :formatter="internalTimeFormatter"
          :use-second="!props.hideSecond"
          @change="handleTimeChange"
          @pickstart="handlePickStart"
          @pickend="handlePickEnd"
        />
      </view>
    </view>

    <wd-toast />
  </view>
</template>

<style lang="scss">
@use './index.scss';
</style>

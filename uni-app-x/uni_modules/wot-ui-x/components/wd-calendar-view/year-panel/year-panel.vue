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
import WdToast from '../../wd-toast/wd-toast.vue'
import { useToast } from '../../wd-toast'
import { compareYear, formatYearTitle, getYears, hasDateValue } from '../utils'
import Year from '../year/year.vue'
import { yearPanelProps, type YearInfo, type YearPanelExpose } from './types'
import type { CalendarFormatValue } from '../types'

defineOptions({ name: 'wd-year-panel', styleIsolation: 'isolated' })

const props = defineProps(yearPanelProps)
const emit = defineEmits<{
  change: [payload: { value: CalendarFormatValue }]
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
const PANEL_TITLE = '.wd-calendar-view__year-panel-title'
const CONTROLS = '.wd-calendar-view__year-panel-controls'
/** 惰性读取主题快照，避免为已由 CSS 接管的属性建立无关依赖。 */
const fallback = (selector: string, name: ComponentCssToken, consumer: string, property: string) => roleFallback(name, consumer, property, selector)
/** 单值间距按独边属性落地，与样式表的四方向消费保持一致。 */
const paddingSides = (selector: string, name: ComponentCssToken, consumer: string) => ({
  ...fallback(selector, name, consumer, 'padding-top'),
  ...fallback(selector, name, consumer, 'padding-right'),
  ...fallback(selector, name, consumer, 'padding-bottom'),
  ...fallback(selector, name, consumer, 'padding-left')
})

const scrollTop = ref(0)
const scrollIndex = ref(0)
/** 当前显示年份（switchMode !== 'none'）。 */
const currentDisplayYear = ref(new Date().getFullYear())

let disposed = false
let scrollVersion = 0
let actualScrollTop = 0
// #ifdef MP-WEIXIN
const instance = getCurrentInstance()
// #endif

const currentYearDate = computed(() => new Date(currentDisplayYear.value, 0, 1).getTime())

const controlsTitle = computed(() => formatYearTitle(currentYearDate.value))

const title = computed(() => {
  const list = years.value
  if (!list.length) return formatYearTitle(props.minDate)
  return formatYearTitle(list[Math.min(scrollIndex.value, list.length - 1)].date)
})

/** 一年 12 个月、每行 4 个，固定 3 行。 */
const yearBodyHeight = computed(() => {
  const { monthHeight, rowGap, bodyPadding } = metrics.value
  return bodyPadding + 3 * monthHeight + 2 * rowGap
})

const years = computed<YearInfo[]>(() => {
  const { titleHeight } = metrics.value
  return getYears(props.minDate, props.maxDate).map((year, index) => ({
    date: year,
    height: yearBodyHeight.value + (index === 0 ? 0 : titleHeight)
  }))
})

/** 渲染的年份：滚动模式全部，固定模式仅当前年。 */
const allDisplayYears = computed<YearInfo[]>(() => {
  if (props.minDate > props.maxDate) return []
  if (props.switchMode === 'none') return years.value
  return [{ date: currentYearDate.value, height: yearBodyHeight.value }]
})

const isPrevYearDisabled = computed(() => currentDisplayYear.value <= new Date(props.minDate).getFullYear())
const isNextYearDisabled = computed(() => currentDisplayYear.value >= new Date(props.maxDate).getFullYear())

const scrollHeight = computed(() => Math.max(0, props.panelHeight + (props.showPanelTitle ? 26 : 16)))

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

const controlStyle = computed(() => styleToString({ display: 'flex', 'flex-direction': 'row', 'align-items': 'center' }))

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

const containerStyle = computed(() => styleToString({ height: `${scrollHeight.value}px`, 'box-sizing': 'border-box' }))

const windowGeometry = computed(() => ({
  titleHeight: props.switchMode === 'none' ? metrics.value.titleHeight : 0,
  bodyPaddingTop: metrics.value.bodyPaddingTop,
  rowStride: metrics.value.monthHeight + metrics.value.rowGap
}))
const windowEnabled = computed(
  () => props.switchMode === 'none' && !props.formatter && windowGeometry.value.rowStride > 0 && metrics.value.titleHeight >= 0
)
let nativeWindow = false
// #ifdef APP
nativeWindow = true
// #endif
const calendarWindow = useCalendarWindow(
  allDisplayYears,
  windowEnabled,
  scrollHeight,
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
const viewportStyle = computed(() => `position:relative;width:100%;height:${scrollHeight.value}px;overflow:hidden;`)
watch([allDisplayYears, scrollHeight, windowGeometry, windowEnabled], scrollCover.cancel)
const displayYears = calendarWindow.renderedItems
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

watch(
  () => props.switchMode,
  (value) => {
    // 运行中切到按年浏览时定位到当前选中值的年份。
    if (value !== 'none') initCurrentDisplayYear()
    void scrollIntoView()
  }
)

onMounted(() => {
  if (props.switchMode !== 'none') initCurrentDisplayYear()
  scrollIntoView()
})

onBeforeUnmount(() => {
  disposed = true
  scrollVersion++
})

/** 选中值首个合法时间戳；`null` 不算值。 */
function resolveActiveDate(): number | null {
  const value = props.value
  if (Array.isArray(value)) {
    const first = value.find((item) => hasDateValue(item))
    return hasDateValue(first) ? first : null
  }
  return hasDateValue(value as number) ? (value as number) : null
}

/** 限制在可选区间内。 */
function clampToRange(date: number): number {
  if (date < props.minDate) return props.minDate
  if (date > props.maxDate) return props.maxDate
  return date
}

function initCurrentDisplayYear() {
  const active = clampToRange(resolveActiveDate() ?? Date.now())
  currentDisplayYear.value = new Date(active).getFullYear()
}

function resolveScrollPosition(): { top: number; index: number } {
  const activeDate = clampToRange(resolveActiveDate() ?? Date.now())
  // 固定模式滚动前先对齐展示年份。
  if (props.switchMode !== 'none') currentDisplayYear.value = new Date(activeDate).getFullYear()

  let top = 0
  let activeYearIndex = 0
  const list = allDisplayYears.value
  if (!list.length) return { top: 0, index: 0 }
  for (let index = 0; index < list.length; index++) {
    if (compareYear(list[index].date, activeDate) === 0) {
      activeYearIndex = index
      break
    }
    top += list[index].height
  }

  return { top: top > 0 ? top + metrics.value.titleHeight : 0, index: activeYearIndex }
}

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
        .select('.wd-year-panel__container')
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

/** 用户手势接管后不再保留上一次程序定位的过渡窗口。 */
function handleScrollTouchStart() {
  scrollCover.cancel()
  scrollVersion++
  calendarWindow.update(actualScrollTop)
  calendarWindow.cancelTransition()
}

/** 控制栏按钮：禁用时不做任何事。 */
function onPrevYear() {
  if (isPrevYearDisabled.value) return
  changeYear(-1)
}

function onNextYear() {
  if (isNextYearDisabled.value) return
  changeYear(1)
}

function changeYear(delta: number) {
  currentDisplayYear.value += delta
}

const yearScroll = (event: { detail?: { scrollTop?: number; scrollHeight?: number } }) => {
  const top = Math.max(0, Number(event?.detail?.scrollTop) || 0)
  actualScrollTop = top
  // 原生像素取整会使内容末尾与元数据相差少量 px，以实际滚动范围确认到达。
  const height = event.detail?.scrollHeight
  const maximum = typeof height === 'number' && height >= scrollHeight.value ? height - scrollHeight.value : undefined
  scrollCover.observe(top, maximum)
  const index = calendarWindow.observe(top, maximum)
  if (props.switchMode === 'none') scrollIndex.value = index
}

function handleRangeLimit(message: string) {
  toast.warning(message)
}

function handleDateChange(payload: { value: CalendarFormatValue }) {
  emit('change', { value: payload.value })
}

// 首帧直接呈现选中年份，挂载后的定位请求可以复用同一目标。
const initialPosition = resolveScrollPosition()
scrollTop.value = initialPosition.top
actualScrollTop = initialPosition.top
scrollIndex.value = initialPosition.index
calendarWindow.update(initialPosition.top)

defineExpose<YearPanelExpose>({ scrollIntoView })
</script>

<template>
  <view class="wd-year-panel">
    <view v-if="props.switchMode !== 'none'" class="wd-year-panel__controls wd-calendar-view__year-panel-controls" :style="controlsStyle">
      <view class="wd-year-panel__control" :style="controlStyle">
        <wd-icon name="left" :size="controlIconSize" :color="isPrevYearDisabled ? controlDisabledColor : controlIconColor" @click="onPrevYear" />
      </view>
      <text class="wd-year-panel__controls-title wd-calendar-view__year-panel-title" :style="controlsTitleStyle">{{ controlsTitle }}</text>
      <view class="wd-year-panel__control" :style="controlStyle">
        <wd-icon name="right" :size="controlIconSize" :color="isNextYearDisabled ? controlDisabledColor : controlIconColor" @click="onNextYear" />
      </view>
    </view>

    <view v-if="props.showPanelTitle && props.switchMode === 'none'" class="wd-year-panel__title" :style="titleStyle">
      <text class="wd-year-panel__title-text wd-calendar-view__year-panel-title" :style="titleTextStyle">{{ title }}</text>
    </view>

    <view ref="viewportRef" class="wd-year-panel__viewport" :style="viewportStyle">
      <scroll-view
        class="wd-year-panel__container"
        :style="[containerStyle, coverReady ? 'opacity:0;' : '']"
        direction="vertical"
        :scroll-top="scrollTop"
        @scroll="yearScroll"
        @touchstart="handleScrollTouchStart"
      >
        <view class="wd-year-panel__content" :style="contentStyle">
          <view class="wd-year-panel__spacer" :style="topSpaceStyle" />
          <view v-for="item in displayYears" :key="item.date" class="wd-year-panel__year" :style="itemStyle(item.top, item.height)">
            <year
              :type="props.type"
              :date="item.date"
              :value="props.value"
              :min-date="props.minDate"
              :max-date="props.maxDate"
              :max-range="props.maxRange"
              :formatter="props.formatter"
              :range-prompt="props.rangePrompt"
              :allow-same-day="props.allowSameDay"
              :default-time="props.defaultTime"
              :show-title="props.switchMode === 'none' && item.index !== 0"
              @change="handleDateChange"
              @range-limit="handleRangeLimit"
            />
          </view>
          <view class="wd-year-panel__spacer" :style="bottomSpaceStyle" />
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

    <wd-toast />
  </view>
</template>

<style lang="scss">
@use './index.scss';
</style>

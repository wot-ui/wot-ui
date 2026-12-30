<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCalendarTheme } from '../../styles/generated/theme-web-calendar.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { calendarTheme } from './theme.generated'
import WdActionSheet from '../wd-action-sheet/wd-action-sheet.vue'
import WdButton from '../wd-button/wd-button.vue'
import WdCalendarView from '../wd-calendar-view/wd-calendar-view.vue'
import WdTab from '../wd-tab/wd-tab.vue'
import WdTabs from '../wd-tabs/wd-tabs.vue'
import WdTag from '../wd-tag/wd-tag.vue'
import type { CalendarViewExpose } from '../wd-calendar-view/types'
import type { TabsExpose } from '../wd-tabs/types'
import type { CalendarFormatValue, CalendarType } from '../wd-calendar-view/types'
import { isRange, isSameValue } from '../wd-calendar-view/utils'
import { calendarProps, type CalendarExpose } from './types'
import { formatRangeValue, tabIndexForType, typeForTabIndex } from './format'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('calendar')

defineOptions({ name: 'wd-calendar', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(calendarProps)
const emit = defineEmits<{
  cancel: []
  change: [payload: { value: CalendarFormatValue }]
  'update:modelValue': [value: CalendarFormatValue]
  confirm: [payload: { value: CalendarFormatValue; type: CalendarType }]
  open: []
  'update:visible': [value: boolean]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCalendarTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCalendarTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(calendarTheme, themeTokens)
const roleBySignature = new Map(
  Object.entries(calendarTheme).map(([role, definition]) => [
    [definition.token, definition.consumer, definition.property, definition.selector].join('|'),
    role as keyof typeof calendarTheme
  ])
)
const roleFor = (name: string, consumer: string, property: string, selector: string) =>
  roleBySignature.get([name, consumer, property, selector].join('|'))

function themeStyleClass(tokensValue: unknown, name: string, consumer: string, property: string, selector: string) {
  void tokensValue
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.class(role).value : ''
}
function themeStyleFallback(tokensValue: unknown, name: string, consumer: string, property: string, selector: string, fallback?: string) {
  void tokensValue
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.style(role, fallback ? { fallback } : undefined).value : {}
}
function isThemeStyleEnabled(name: string, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.enabled(role).value : false
}

/** 弹层显隐（真实状态）；对外只通过 update:visible 通知。 */
const pickerShow = ref(false)
/** 草稿值；确认前的修改只作用于这里。 */
const calendarValue = ref<CalendarFormatValue>(null)
/** 打开时的快照；取消后恢复。 */
const lastCalendarValue = ref<CalendarFormatValue>(null)
const currentTab = ref(0)
const lastTab = ref(0)
const currentType = ref<CalendarType>('date')
const lastCurrentType = ref<CalendarType | null>(null)
const inited = ref(false)
const isConfirming = ref(false)
const activeShortcutIndex = ref(-1)
const calendarViewRef = ref<CalendarViewExpose | null>(null)
const calendarTabsRef = ref<TabsExpose | null>(null)

let disposed = false
let confirming = false
/** 打开/关闭/类型切换会推进，用于丢弃迟到的 beforeConfirm / 快捷项结果。 */
let sessionRevision = 0
let openRevision = 0
let closedOpenRevision = -1
let scrollRevision = 0

function cloneValue(value: CalendarFormatValue | undefined): CalendarFormatValue {
  // 外部可能把未选择写成 undefined；统一成 null，避免与 0 或空数组比较时出现第三种空态。
  if (value === undefined) return null
  return Array.isArray(value) ? value.slice() : value
}

function isThenable(value: unknown): boolean {
  return typeof (value as { then?: unknown } | null)?.then === 'function'
}

/** 范围类型才渲染回显区。 */
const rangeVisible = computed(() => isRange(currentType.value))

/** 当前草稿的两侧值；非数组视为未选。 */
const rangeValues = computed<[number | null, number | null]>(() => {
  const value = calendarValue.value
  if (!Array.isArray(value)) return [null, null]
  return [value[0] ?? null, value[1] ?? null]
})

const rangePlaceholder = computed<[boolean, boolean]>(() => [rangeValues.value[0] === null, rangeValues.value[1] === null])

/** 范围回显：优先 innerDisplayFormat，其次按类型格式。 */
const rangeLabel = computed<[string, string]>(() => {
  const format = props.innerDisplayFormat
  const build = (index: 0 | 1): string => {
    const value = rangeValues.value[index]
    const rangeType = index === 0 ? 'start' : 'end'
    if (typeof format === 'function') return `${format(value, rangeType, currentType.value)}`
    return formatRangeValue(value, rangeType, currentType.value)
  }
  return [build(0), build(1)]
})

/** 确认按钮是否置灰：范围要选满，多选至少一项。 */
function getConfirmBtnStatus(value: CalendarFormatValue, type: CalendarType): boolean {
  if (value === null || value === undefined) return true
  if (type.indexOf('range') > -1) {
    return !Array.isArray(value) || value.length < 2 || value[0] === null || value[0] === undefined || value[1] === null || value[1] === undefined
  }
  if (type === 'dates') return !Array.isArray(value) || value.length === 0
  return false
}

const confirmBtnDisabled = computed(() => getConfirmBtnStatus(calendarValue.value, currentType.value))

/** action-sheet 根节点的背景由子组件 custom-style 承载，这里保持具体主题色。 */
const actionSheetStyle = computed(() => styleToString({ 'background-color': componentBackground(themeTokens.value, 'calendar-bg') }))

const tabsClass = computed(() => [
  'wd-calendar__tabs',
  themeStyleClass(themeTokens.value, 'calendar-tabs-width', 'calendar.tabs', 'width', '.wd-calendar__tabs--width'),
  themeStyleClass(themeTokens.value, 'calendar-tabs-padding', 'calendar.tabs', 'padding', '.wd-calendar__tabs--padding'),
  themeStyleClass(themeTokens.value, 'calendar-bg', 'calendar.tabs', 'background-color', '.wd-calendar__tabs--bg')
])

/** 背景令牌的 CSS 落点启用后不再内联；未启用时沿用旧的 componentBackground 取值。 */
const tabsStyle = computed(() => {
  const background = themeStyleFallback(themeTokens.value, 'calendar-bg', 'calendar.tabs', 'background-color', '.wd-calendar__tabs--bg')
  if (!isThemeStyleEnabled('calendar-bg', 'calendar.tabs', 'background-color', '.wd-calendar__tabs--bg'))
    background['background-color'] = componentBackground(themeTokens.value, 'calendar-bg')
  return styleToString({
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-tabs-width',
      'calendar.tabs',
      'width',
      '.wd-calendar__tabs--width',
      themeTokens.value['calendar-tabs-width']
    ),
    'box-sizing': 'border-box',
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-tabs-padding',
      'calendar.tabs',
      'padding',
      '.wd-calendar__tabs--padding',
      themeTokens.value['calendar-tabs-padding']
    ),
    ...background
  })
})

const shortcutsClass = computed(() => [
  'wd-calendar__shortcuts',
  themeStyleClass(themeTokens.value, 'calendar-shortcuts-padding', 'calendar.shortcuts', 'padding', '.wd-calendar__shortcuts--padding')
])

const shortcutsStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'flex-wrap': 'wrap',
    'align-items': 'center',
    'justify-content': 'center',
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-shortcuts-padding',
      'calendar.shortcuts',
      'padding',
      '.wd-calendar__shortcuts--padding',
      themeTokens.value['calendar-shortcuts-padding']
    ),
    'box-sizing': 'border-box'
  })
)

const rangeClass = computed(() => [
  'wd-calendar__range',
  themeStyleClass(themeTokens.value, 'calendar-range-padding', 'calendar.range', 'padding', '.wd-calendar__range--padding'),
  themeStyleClass(themeTokens.value, 'calendar-range-font-size', 'calendar.range', 'font-size', '.wd-calendar__range--font-size')
])

const rangeStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-padding',
      'calendar.range',
      'padding',
      '.wd-calendar__range--padding',
      themeTokens.value['calendar-range-padding']
    ),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-font-size',
      'calendar.range',
      'font-size',
      '.wd-calendar__range--font-size',
      themeTokens.value['calendar-range-font-size']
    ),
    'box-sizing': 'border-box'
  })
)

const separatorClass = computed(() => [
  'wd-calendar__range-separator',
  themeStyleClass(themeTokens.value, 'calendar-range-separator-width', 'calendar.range-separator', 'width', '.wd-calendar__range-separator--width'),
  themeStyleClass(
    themeTokens.value,
    'calendar-range-separator-height',
    'calendar.range-separator',
    'height',
    '.wd-calendar__range-separator--height'
  ),
  themeStyleClass(
    themeTokens.value,
    'calendar-range-separator-margin',
    'calendar.range-separator',
    'margin',
    '.wd-calendar__range-separator--margin'
  ),
  themeStyleClass(
    themeTokens.value,
    'calendar-range-separator-color',
    'calendar.range-separator',
    'background-color',
    '.wd-calendar__range-separator--bg'
  )
])

const separatorStyle = computed(() =>
  styleToString({
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-separator-width',
      'calendar.range-separator',
      'width',
      '.wd-calendar__range-separator--width',
      themeTokens.value['calendar-range-separator-width']
    ),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-separator-height',
      'calendar.range-separator',
      'height',
      '.wd-calendar__range-separator--height',
      themeTokens.value['calendar-range-separator-height']
    ),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-separator-margin',
      'calendar.range-separator',
      'margin',
      '.wd-calendar__range-separator--margin',
      themeTokens.value['calendar-range-separator-margin']
    ),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-separator-color',
      'calendar.range-separator',
      'background-color',
      '.wd-calendar__range-separator--bg',
      themeTokens.value['calendar-range-separator-color']
    ),
    'flex-shrink': '0'
  })
)

const confirmClass = computed(() => [
  'wd-calendar__confirm',
  themeStyleClass(themeTokens.value, 'calendar-confirm-padding', 'calendar.confirm', 'padding', '.wd-calendar__confirm--padding'),
  themeStyleClass(
    themeTokens.value,
    'calendar-confirm-border-color',
    'calendar.confirm',
    'border-top-color',
    '.wd-calendar__confirm--border-top-color'
  )
])

/** 上边线拆成三个长写：颜色走令牌，宽度与线型保持具体值。 */
const confirmStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'border-top-width': '1px',
    'border-top-style': 'solid',
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-confirm-padding',
      'calendar.confirm',
      'padding',
      '.wd-calendar__confirm--padding',
      themeTokens.value['calendar-confirm-padding']
    ),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-confirm-border-color',
      'calendar.confirm',
      'border-top-color',
      '.wd-calendar__confirm--border-top-color',
      themeTokens.value['calendar-confirm-border-color']
    ),
    'box-sizing': 'border-box'
  })
)

const confirmWrapperStyle = computed(() => styleToString({ flex: '1' }))

/** 最后一个快捷项固定零间距，不写令牌修饰类。 */
function tagClass(index: number): string {
  if (index === props.shortcuts.length - 1) return ''
  return themeStyleClass(themeTokens.value, 'calendar-tag-spacing-right', 'calendar.tag', 'margin-right', '.wd-calendar__tag--margin-right')
}

function tagWrapperStyle(index: number): string {
  return styleToString(
    index === props.shortcuts.length - 1
      ? { 'margin-right': '0px' }
      : themeStyleFallback(
          themeTokens.value,
          'calendar-tag-spacing-right',
          'calendar.tag',
          'margin-right',
          '.wd-calendar__tag--margin-right',
          themeTokens.value['calendar-tag-spacing-right']
        )
  )
}

function rangeItemClass(index: 0 | 1): string[] {
  const placeholder = rangePlaceholder.value[index]
  return [
    'wd-calendar__range-item',
    placeholder ? 'is-placeholder' : '',
    themeStyleClass(themeTokens.value, 'calendar-range-item-padding', 'calendar.range-item', 'padding', '.wd-calendar__range-item--padding'),
    placeholder
      ? themeStyleClass(
          themeTokens.value,
          'calendar-range-item-line-color-placeholder',
          'calendar.range-item-placeholder',
          'border-bottom-color',
          '.wd-calendar__range-item--border-bottom-color-placeholder'
        )
      : themeStyleClass(
          themeTokens.value,
          'calendar-range-item-line-color',
          'calendar.range-item',
          'border-bottom-color',
          '.wd-calendar__range-item--border-bottom-color'
        )
  ]
}

/** 下划线拆成三个长写：颜色走令牌，宽度与线型保持具体值。 */
function rangeItemStyle(index: 0 | 1): string {
  const placeholder = rangePlaceholder.value[index]
  return styleToString({
    flex: '1',
    'box-sizing': 'border-box',
    'border-bottom-width': '1px',
    'border-bottom-style': 'solid',
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-item-padding',
      'calendar.range-item',
      'padding',
      '.wd-calendar__range-item--padding',
      themeTokens.value['calendar-range-item-padding']
    ),
    ...(placeholder
      ? themeStyleFallback(
          themeTokens.value,
          'calendar-range-item-line-color-placeholder',
          'calendar.range-item-placeholder',
          'border-bottom-color',
          '.wd-calendar__range-item--border-bottom-color-placeholder',
          themeTokens.value['calendar-range-item-line-color-placeholder']
        )
      : themeStyleFallback(
          themeTokens.value,
          'calendar-range-item-line-color',
          'calendar.range-item',
          'border-bottom-color',
          '.wd-calendar__range-item--border-bottom-color',
          themeTokens.value['calendar-range-item-line-color']
        ))
  })
}

function rangeTextClass(index: 0 | 1): string[] {
  const placeholder = rangePlaceholder.value[index]
  return [
    'wd-calendar__range-text',
    placeholder
      ? themeStyleClass(
          themeTokens.value,
          'calendar-range-item-color-placeholder',
          'calendar.range-text-placeholder',
          'color',
          '.wd-calendar__range-text--color-placeholder'
        )
      : themeStyleClass(themeTokens.value, 'calendar-range-item-color', 'calendar.range-text', 'color', '.wd-calendar__range-text--color'),
    themeStyleClass(themeTokens.value, 'calendar-range-item-font-size', 'calendar.range-text', 'font-size', '.wd-calendar__range-text--font-size'),
    themeStyleClass(
      themeTokens.value,
      'calendar-range-item-font-weight',
      'calendar.range-text',
      'font-weight',
      '.wd-calendar__range-text--font-weight'
    ),
    themeStyleClass(
      themeTokens.value,
      'calendar-range-item-line-height',
      'calendar.range-text',
      'line-height',
      '.wd-calendar__range-text--line-height'
    )
  ]
}

function rangeTextStyle(index: 0 | 1): string {
  const placeholder = rangePlaceholder.value[index]
  const style: Record<string, string> = {
    width: '100%',
    'text-align': 'center',
    ...(placeholder
      ? themeStyleFallback(
          themeTokens.value,
          'calendar-range-item-color-placeholder',
          'calendar.range-text-placeholder',
          'color',
          '.wd-calendar__range-text--color-placeholder',
          themeTokens.value['calendar-range-item-color-placeholder']
        )
      : themeStyleFallback(
          themeTokens.value,
          'calendar-range-item-color',
          'calendar.range-text',
          'color',
          '.wd-calendar__range-text--color',
          themeTokens.value['calendar-range-item-color']
        )),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-item-font-size',
      'calendar.range-text',
      'font-size',
      '.wd-calendar__range-text--font-size',
      themeTokens.value['calendar-range-item-font-size']
    ),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-item-font-weight',
      'calendar.range-text',
      'font-weight',
      '.wd-calendar__range-text--font-weight',
      themeTokens.value['calendar-range-item-font-weight']
    ),
    ...themeStyleFallback(
      themeTokens.value,
      'calendar-range-item-line-height',
      'calendar.range-text',
      'line-height',
      '.wd-calendar__range-text--line-height',
      themeTokens.value['calendar-range-item-line-height']
    )
  }
  if (props.ellipsis) {
    style.overflow = 'hidden'
    style['white-space'] = 'nowrap'
    style['text-overflow'] = 'ellipsis'
  }
  return styleToString(style)
}

watch(
  () => props.modelValue,
  (value, oldValue) => {
    if (isSameValue(value, oldValue)) return
    calendarValue.value = cloneValue(value)
  },
  { immediate: true }
)

watch(
  () => props.type,
  (value) => {
    if (props.showTypeSwitch) currentTab.value = tabIndexForType(value)
    currentType.value = value
    invalidateConfirm()
  },
  { deep: true, immediate: true }
)

watch(pickerShow, (value) => {
  emit('update:visible', value)
  if (value) {
    inited.value = true
    lastCalendarValue.value = cloneValue(calendarValue.value)
    lastTab.value = currentTab.value
    lastCurrentType.value = currentType.value
    isConfirming.value = false
    invalidateConfirm()
    openRevision++
    scheduleScroll()
    emit('open')
  } else {
    closedOpenRevision = openRevision
    invalidateConfirm()
    if (!isConfirming.value) emit('cancel')
  }
})

watch(
  () => props.visible,
  (value) => {
    pickerShow.value = value
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  disposed = true
  invalidateConfirm()
  scrollRevision++
})

/** 让迟到的异步校验/快捷项结果失效。 */
function invalidateConfirm() {
  sessionRevision++
  confirming = false
}

/** 等弹层内容渲染后再让面板滚动到选中日期。 */
async function scheduleScroll() {
  const revision = ++scrollRevision
  await nextTick()
  await nextTick()
  if (disposed || revision !== scrollRevision || !pickerShow.value) return
  calendarViewRef.value?.scrollIntoView()
}

/** 打开完成：重新测量类型切换指示线并补一次滚动定位。 */
function handleOpened() {
  calendarTabsRef.value?.updateLineStyle(false)
  scheduleScroll()
}

/** 关闭动画完成：确认则只清标记，取消则恢复打开前的快照。 */
function handleClosed() {
  // 关闭未完成就重新打开时，旧的 after-leave 不得覆盖新会话。
  if (closedOpenRevision !== openRevision) return
  if (isConfirming.value) {
    isConfirming.value = false
    return
  }
  calendarValue.value = cloneValue(lastCalendarValue.value)
  currentTab.value = lastTab.value
  currentType.value = lastCurrentType.value || 'date'
  confirming = false
}

function handleTypeChange(payload: { index: number }) {
  currentTab.value = payload.index
  currentType.value = typeForTabIndex(props.type, payload.index)
  invalidateConfirm()
}

function handleChange(payload: { value: CalendarFormatValue }) {
  // 弹层已关闭时忽略滚轮/纠偏的迟到 change，避免确认或取消后草稿被再次改写。
  if (!pickerShow.value) return
  calendarValue.value = cloneValue(payload.value)
  activeShortcutIndex.value = -1
  emit('change', { value: payload.value })
  if (!props.showConfirm && !confirmBtnDisabled.value) handleConfirm()
}

function handleShortcutClick(index: number) {
  activeShortcutIndex.value = index
  const handler = props.onShortcutsClick
  if (typeof handler !== 'function') {
    if (!props.showConfirm) handleConfirm()
    return
  }

  let result: CalendarFormatValue | Promise<CalendarFormatValue>
  try {
    result = handler({ item: props.shortcuts[index], index })
  } catch (error) {
    console.error('[wot-ui-x] wd-calendar onShortcutsClick error', error)
    return
  }

  if (isThenable(result)) {
    const revision = sessionRevision
    Promise.resolve(result as Promise<CalendarFormatValue>).then(
      (value) => {
        if (disposed || revision !== sessionRevision) return
        applyShortcutValue(value)
      },
      (error) => {
        console.error('[wot-ui-x] wd-calendar onShortcutsClick rejected', error)
      }
    )
    return
  }
  applyShortcutValue(result as CalendarFormatValue)
}

/** 快捷项结果写入草稿；`show-confirm=false` 时按旧行为继续自动确认。 */
function applyShortcutValue(value: CalendarFormatValue) {
  calendarValue.value = cloneValue(value ?? null)
  if (!props.showConfirm && !confirmBtnDisabled.value) handleConfirm()
}

/**
 * 确定：先走 beforeConfirm。
 *
 * 返回 false、同步抛错、Promise reject 都保持弹层打开；弹层关闭/重开或切换类型会丢弃迟到结果。
 */
function handleConfirm() {
  if (confirming) return
  const value = cloneValue(calendarValue.value)
  const revision = sessionRevision
  const hook = props.beforeConfirm

  if (typeof hook !== 'function') {
    commitConfirm(value)
    return
  }

  let result: boolean | Promise<boolean>
  try {
    result = hook(value)
  } catch (error) {
    console.error('[wot-ui-x] wd-calendar beforeConfirm error', error)
    return
  }

  if (isThenable(result)) {
    confirming = true
    Promise.resolve(result as Promise<boolean>).then(
      (allowed) => {
        if (revision !== sessionRevision || disposed) return
        confirming = false
        if (allowed) commitConfirm(value)
      },
      (error) => {
        if (revision === sessionRevision) confirming = false
        console.error('[wot-ui-x] wd-calendar beforeConfirm rejected', error)
      }
    )
    return
  }

  if (result) commitConfirm(value)
}

function commitConfirm(value: CalendarFormatValue) {
  isConfirming.value = true
  lastCurrentType.value = currentType.value
  pickerShow.value = false
  emit('update:modelValue', value)
  emit('confirm', { value, type: currentType.value })
}

/** 对外暴露：打开弹层。 */
function open() {
  pickerShow.value = true
}

/** 对外暴露：关闭弹层。 */
function close() {
  pickerShow.value = false
}

defineExpose<CalendarExpose>({ close, open })
</script>

<template>
  <view :class="['wd-calendar', props.customClass]" :style="props.customStyle">
    <wd-action-sheet
      v-model="pickerShow"
      :duration="props.duration"
      :close-on-click-modal="props.closeOnClickModal"
      :safe-area-inset-bottom="props.safeAreaInsetBottom"
      :z-index="props.zIndex"
      :root-portal="props.rootPortal"
      :title="props.title || translate('title')"
      :custom-style="actionSheetStyle"
      @close="close"
      @after-enter="handleOpened"
      @after-leave="handleClosed"
    >
      <view class="wd-calendar__header">
        <view v-if="props.showTypeSwitch" :class="tabsClass" :style="tabsStyle">
          <!-- tab name 用索引而不是文案：数字索引与 currentTab 严格相等，避免 Tabs 初始化时把数字规范化成名称并误发 change。 -->
          <wd-tabs ref="calendarTabsRef" :model-value="currentTab" :custom-style="actionSheetStyle" @change="handleTypeChange">
            <wd-tab :title="translate('day')" :name="0" />
            <wd-tab :title="translate('week')" :name="1" />
            <wd-tab :title="translate('month')" :name="2" />
          </wd-tabs>
        </view>
        <view v-if="props.shortcuts.length > 0" :class="shortcutsClass" :style="shortcutsStyle">
          <view v-for="(item, index) in props.shortcuts" :key="index" :class="['wd-calendar__tag', tagClass(index)]" :style="tagWrapperStyle(index)">
            <wd-tag
              :type="activeShortcutIndex === index ? 'primary' : 'default'"
              :variant="activeShortcutIndex === index ? 'dark' : 'light'"
              @click="handleShortcutClick(index)"
            >
              {{ item.text }}
            </wd-tag>
          </view>
        </view>
      </view>

      <view v-if="inited" :class="['wd-calendar__view', rangeVisible ? 'is-range' : '', props.showConfirm ? 'is-show-confirm' : '']">
        <view v-if="rangeVisible" :class="rangeClass" :style="rangeStyle">
          <view :class="rangeItemClass(0)" :style="rangeItemStyle(0)">
            <text :class="rangeTextClass(0)" :style="rangeTextStyle(0)">{{ rangeLabel[0] }}</text>
          </view>
          <view :class="separatorClass" :style="separatorStyle" />
          <view :class="rangeItemClass(1)" :style="rangeItemStyle(1)">
            <text :class="rangeTextClass(1)" :style="rangeTextStyle(1)">{{ rangeLabel[1] }}</text>
          </view>
        </view>
        <wd-calendar-view
          ref="calendarViewRef"
          v-model="calendarValue"
          :custom-class="props.customViewClass"
          :type="currentType"
          :min-date="props.minDate"
          :max-date="props.maxDate"
          :first-day-of-week="props.firstDayOfWeek"
          :formatter="props.formatter"
          :panel-height="props.panelHeight"
          :max-range="props.maxRange"
          :range-prompt="props.rangePrompt"
          :allow-same-day="props.allowSameDay"
          :default-time="props.defaultTime"
          :time-filter="props.timeFilter"
          :hide-second="props.hideSecond"
          :show-panel-title="props.showPanelTitle"
          :immediate-change="props.immediateChange"
          :switch-mode="props.switchMode"
          @change="handleChange"
        />
      </view>

      <view v-if="props.showConfirm" :class="confirmClass" :style="confirmStyle">
        <slot name="confirm-left"></slot>
        <view class="wd-calendar__confirm-btn-wrapper" :style="confirmWrapperStyle">
          <wd-button size="large" block :disabled="confirmBtnDisabled" @click="handleConfirm">
            {{ props.confirmText || translate('confirm') }}
          </wd-button>
        </view>
        <slot name="confirm-right"></slot>
      </view>
    </wd-action-sheet>
  </view>
</template>

<style lang="scss">
@use './index.scss';
</style>

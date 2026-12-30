<template>
  <view :class="['wd-datetime-picker', props.customClass]" :style="props.customStyle">
    <wd-popup
      v-model="popupShow"
      position="bottom"
      :hide-when-close="true"
      :close-on-click-modal="props.closeOnClickModal"
      :z-index="props.zIndex"
      :root-portal="props.rootPortal"
      custom-class="wd-datetime-picker__popup"
      :custom-style="popupStyle"
      @close="onPopupClose"
    >
      <view class="wd-datetime-picker__wraper" :style="wrapperStyle">
        <!-- 标题栏：取消 / 标题 / 完成；标题区域吞掉 touchmove，避免拖动滚轮时带动页面。 -->
        <view class="wd-datetime-picker__title" :style="titleStyle" @touchmove="noop">
          <view class="wd-datetime-picker__action wd-datetime-picker__action--cancel" @click="onCancel">
            <text class="wd-datetime-picker__action-text" :style="actionTextStyle">{{ cancelText }}</text>
          </view>
          <view v-if="props.title" class="wd-datetime-picker__title-main">
            <text class="wd-datetime-picker__title-text" :style="titleTextStyle">{{ props.title }}</text>
          </view>
          <view class="wd-datetime-picker__action wd-datetime-picker__action--confirm" @click="onConfirm">
            <text class="wd-datetime-picker__action-text" :style="actionTextStyle">{{ confirmText }}</text>
          </view>
        </view>

        <!-- 区间模式：开始/结束切换，标签优先使用 displayFormatTabLabel -->
        <view v-if="region" class="wd-datetime-picker__range" :style="rangeStyle">
          <view
            :class="[
              'wd-datetime-picker__range-item',
              showStart ? 'wd-datetime-picker__range-item--active' : 'wd-datetime-picker__range-item--placeholder'
            ]"
            :style="showStart ? rangeItemActiveStyle : rangeItemStyle"
            @click="onTabChange('start')"
          >
            <text
              :class="[
                'wd-datetime-picker__range-text',
                showStart ? 'wd-datetime-picker__range-text--active' : 'wd-datetime-picker__range-text--placeholder'
              ]"
              :style="showStart ? rangeTextActiveStyle : rangeTextStyle"
            >
              {{ showTabLabel[0] || startText }}
            </text>
          </view>
          <view class="wd-datetime-picker__range-separator" :style="separatorStyle" />
          <view
            :class="[
              'wd-datetime-picker__range-item',
              !showStart ? 'wd-datetime-picker__range-item--active' : 'wd-datetime-picker__range-item--placeholder'
            ]"
            :style="!showStart ? rangeItemActiveStyle : rangeItemStyle"
            @click="onTabChange('end')"
          >
            <text
              :class="[
                'wd-datetime-picker__range-text',
                !showStart ? 'wd-datetime-picker__range-text--active' : 'wd-datetime-picker__range-text--placeholder'
              ]"
              :style="!showStart ? rangeTextActiveStyle : rangeTextStyle"
            >
              {{ showTabLabel[1] || endText }}
            </text>
          </view>
        </view>

        <!-- 两侧始终挂载，切换标签不会丢草稿；非区间模式不挂载无意义的结束侧。
             显隐用 display 而不是卸载，原生 picker-view 重建会丢失滚轮位置。 -->
        <view class="wd-datetime-picker__panel" :style="showStart ? panelShowStyle : panelHideStyle">
          <wd-datetime-picker-view
            v-model="innerValue"
            :custom-class="props.customViewClass"
            :type="props.type"
            :item-height="props.itemHeight"
            :visible-item-count="props.visibleItemCount"
            :value-key="props.valueKey"
            :label-key="props.labelKey"
            :formatter="props.formatter"
            :filter="props.filter"
            :column-formatter="region ? startColumnFormatter : undefined"
            :max-hour="props.maxHour"
            :min-hour="props.minHour"
            :max-date="props.maxDate"
            :min-date="props.minDate"
            :max-minute="props.maxMinute"
            :min-minute="props.minMinute"
            :use-second="props.useSecond"
            :min-second="props.minSecond"
            :max-second="props.maxSecond"
            :immediate-change="props.immediateChange"
            @change="onStartChange"
            @pickstart="onPickStart"
            @pickend="onPickEnd"
          />
        </view>
        <view v-if="region" class="wd-datetime-picker__panel" :style="showStart ? panelHideStyle : panelShowStyle">
          <wd-datetime-picker-view
            v-model="endInnerValue"
            :custom-class="props.customViewClass"
            :type="props.type"
            :item-height="props.itemHeight"
            :visible-item-count="props.visibleItemCount"
            :value-key="props.valueKey"
            :label-key="props.labelKey"
            :formatter="props.formatter"
            :filter="props.filter"
            :column-formatter="endColumnFormatter"
            :max-hour="props.maxHour"
            :min-hour="props.minHour"
            :max-date="props.maxDate"
            :min-date="props.minDate"
            :max-minute="props.maxMinute"
            :min-minute="props.minMinute"
            :use-second="props.useSecond"
            :min-second="props.minSecond"
            :max-second="props.maxSecond"
            :immediate-change="props.immediateChange"
            @change="onEndChange"
            @pickstart="onPickStart"
            @pickend="onPickEnd"
          />
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onHide } from '@dcloudio/uni-app'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebDatetimePickerTheme } from '../../styles/generated/theme-web-datetime-picker.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { datetimePickerTheme } from './theme.generated'
import { getColumnTypes, getPickerValue, padZero } from '../wd-datetime-picker-view/util'
import type { DatetimePickerViewColumnFormatter, DatetimePickerViewOption } from '../wd-datetime-picker-view/types'
import WdDatetimePickerView from '../wd-datetime-picker-view/wd-datetime-picker-view.vue'
import WdPopup from '../wd-popup/wd-popup.vue'
import { readPickerBottomInset, subscribePickerResize } from '../wd-picker/safe-area'
import { runDatetimeBeforeConfirm } from './before-confirm'
import { defaultDisplayFormat, getDefaultInnerValue, getPickerSelectedItems, isSameDatetimeValue, type DatetimeDisplayOptions } from './display'
import { isOutOfBoundary, needsBoundaryAdjust } from './range'
import {
  datetimePickerProps,
  type DatetimePickerEmits,
  type DatetimePickerExpose,
  type DatetimePickerValue,
  type DatetimePickerViewChangeEvent
} from './types'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('datetime-picker')

defineOptions({ name: 'wd-datetime-picker', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(datetimePickerProps)
const emit = defineEmits<DatetimePickerEmits>()

let themeConfigContext:
  | ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebDatetimePickerTheme>>>
  | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebDatetimePickerTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(datetimePickerTheme, themeTokens)

/** 弹窗显隐（真实状态）；对外只通过 update:visible 通知。 */
const popupShow = ref(false)
/** 区间模式当前编辑的是否为开始侧。 */
const showStart = ref(true)
/** 开始侧/单值草稿。 */
const innerValue = ref<string | number>('')
/** 结束侧草稿；非区间模式不使用。 */
const endInnerValue = ref<string | number>('')
const isPicking = ref(false)
const pendingConfirm = ref(false)
const bottomInset = ref(0)

let popupSessionOpen = false
let confirming = false
let confirmToken = 0
/** 打开/关闭/取消/卸载会推进，用于让旧的 beforeConfirm Promise 失效。 */
let sessionRevision = 0
let disposed = false
let stopResize: (() => void) | undefined

/** 区间模式由 modelValue 类型派生；旧版用一次性 ref，array → 标量切换后不会复位。 */
const region = computed(() => Array.isArray(props.modelValue))

/** 旧版 locale：datetimePicker.cancel / datetimePicker.confirm / start / end。 */
const cancelText = computed(() => props.cancelButtonText || translate('cancel'))
const confirmText = computed(() => props.confirmButtonText || translate('confirm'))
const startText = computed(() => translate('start'))
const endText = computed(() => translate('end'))

function displayOptions(): DatetimeDisplayOptions {
  return {
    type: props.type,
    useSecond: props.useSecond,
    valueKey: props.valueKey,
    labelKey: props.labelKey,
    minDate: props.minDate,
    maxDate: props.maxDate,
    formatter: props.formatter,
    displayFormatTabLabel: props.displayFormatTabLabel
  }
}

/** 区间标签：两侧都按当前草稿实时计算，未选值时回退旧文案“开始时间/结束时间”。 */
const showTabLabel = computed(() => {
  if (!region.value) return [] as string[]
  const items = getPickerSelectedItems(innerValue.value, displayOptions())
  const endItems = getPickerSelectedItems(endInnerValue.value, displayOptions())
  return [defaultDisplayFormat(items, displayOptions(), true), defaultDisplayFormat(endItems, displayOptions(), true)]
})

watch(
  () => props.modelValue,
  (value, oldValue) => {
    if (isSameDatetimeValue(value, oldValue)) return
    cancelPendingConfirm()
    resetInnerValue()
  },
  { deep: true, immediate: true }
)

watch(
  () => props.visible,
  (value) => {
    if (value) showPopup()
    else hide()
  }
)

/** update:visible 由状态 watch 发出，不假定与 confirm 同步。 */
watch(popupShow, (value) => {
  emit('update:visible', value)
})

onMounted(() => {
  bottomInset.value = readPickerBottomInset()
  stopResize = subscribePickerResize(() => {
    bottomInset.value = readPickerBottomInset()
  })
  if (props.visible) showPopup()
})

onHide(() => {
  cancelPendingConfirm()
  isPicking.value = false
})

onBeforeUnmount(() => {
  disposed = true
  cancelPendingConfirm()
  stopResize?.()
  stopResize = undefined
})

const popupStyle = computed(() =>
  styleToString({
    'border-radius': themeTokens.value['datetime-picker-popup-radius'],
    'background-color': themeTokens.value['popup-bg'],
    overflow: 'hidden'
  })
)

const wrapperStyle = computed(() =>
  styleToString({
    'padding-bottom': `${props.safeAreaInsetBottom ? bottomInset.value : 0}px`,
    'background-color': themeTokens.value['popup-bg']
  })
)

/** 与 Sass 同一落点：启用 CSS 时由类与单层变量接管，否则继续内联当前主题的具体值。 */
const titleStyle = computed(() =>
  styleToString({
    ...theme.style('title-height').value,
    ...theme.style('title-padding').value,
    // 面板底色来自共享弹窗令牌，不属本组件，继续内联。
    'background-color': themeTokens.value['popup-bg']
  })
)

const actionTextStyle = computed(() =>
  styleToString({
    ...theme.style('action-font-size').value,
    ...theme.style('action-line-height').value,
    ...theme.style('action-color').value
  })
)

const titleTextStyle = computed(() =>
  styleToString({
    ...theme.style('title-color').value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-line-height').value,
    ...theme.style('title-font-weight').value
  })
)

const rangeStyle = computed(() =>
  styleToString({
    ...theme.style('range-padding').value,
    ...theme.style('range-font-size').value
  })
)

/** 下边框宽度与线型固定在结构与类上，颜色按生效/占位两种状态各自内联回退。主题切换需重算。 */
const rangeItemBaseStyle = computed(() => ({
  'border-bottom-width': '1px',
  'border-bottom-style': 'solid',
  ...theme.style('range-item-padding').value
}))

const rangeItemStyle = computed(() =>
  styleToString({
    ...rangeItemBaseStyle.value,
    ...theme.style('range-item-line-placeholder-color').value
  })
)

const rangeItemActiveStyle = computed(() =>
  styleToString({
    ...rangeItemBaseStyle.value,
    ...theme.style('range-item-line-color').value
  })
)

const rangeTextBaseStyle = computed(() => ({
  ...theme.style('range-item-font-size').value,
  ...theme.style('range-item-font-weight').value,
  ...theme.style('range-item-line-height').value
}))

const rangeTextStyle = computed(() =>
  styleToString({
    ...theme.style('range-item-placeholder-color').value,
    ...rangeTextBaseStyle.value
  })
)

const rangeTextActiveStyle = computed(() =>
  styleToString({
    ...theme.style('range-item-color').value,
    ...rangeTextBaseStyle.value
  })
)

const separatorStyle = computed(() =>
  styleToString({
    ...theme.style('range-separator-width').value,
    ...theme.style('range-separator-height').value,
    ...theme.style('range-separator-margin').value,
    ...theme.style('range-separator-color').value
  })
)

const panelShowStyle = styleToString({ display: 'flex', 'flex-direction': 'column' })
const panelHideStyle = styleToString({ display: 'none' })

/** 按 modelValue 类型重置草稿：区间两侧分别回退 min/max，非区间直接使用原值。 */
function resetInnerValue() {
  const value = props.modelValue
  if (Array.isArray(value)) {
    innerValue.value = getDefaultInnerValue(displayOptions(), value, true, false)
    endInnerValue.value = getDefaultInnerValue(displayOptions(), value, true, true)
  } else {
    innerValue.value = getDefaultInnerValue(displayOptions(), value, false, false)
  }
}

/** 对外暴露：打开弹窗。 */
function open() {
  showPopup()
}

/** 对外暴露：关闭弹窗；等同点击取消。 */
function close() {
  onCancel()
}

/** 打开：发 open，重置草稿，再显示弹层；旧的校验流程立即失效。 */
function showPopup() {
  if (disposed) return
  if (popupShow.value) return
  cancelPendingConfirm()
  emit('open')
  resetInnerValue()
  popupSessionOpen = true
  popupShow.value = true
  showStart.value = true
  bottomInset.value = readPickerBottomInset()
}

/** 外部 visible=false：仅隐藏，不发 cancel。 */
function hide() {
  popupSessionOpen = false
  cancelPendingConfirm()
  isPicking.value = false
  if (popupShow.value) popupShow.value = false
}

/** 取消：关闭并发 cancel；旧版即使已关闭也会再发一次，这里保持一致。 */
function onCancel() {
  popupSessionOpen = false
  cancelPendingConfirm()
  isPicking.value = false
  if (popupShow.value) popupShow.value = false
  emit('cancel')
}

/** Popup 自己（遮罩/关闭图标）关闭时补发 cancel；Picker 主动关闭不会触发该事件。 */
function onPopupClose() {
  if (!popupSessionOpen) return
  onCancel()
}

function noop() {}

/** 区间标签切换；toggle 载荷是切换后的当前侧草稿值。 */
function onTabChange(tab: 'start' | 'end') {
  const nextStart = tab === 'start'
  if (showStart.value === nextStart) return
  showStart.value = nextStart
  emit('toggle', nextStart ? innerValue.value : endInnerValue.value)
}

/** 渲染某一侧的列并写入禁用标记；边界取另一侧当前草稿。 */
function customColumnFormatter(columns: DatetimePickerViewOption[][], side: 'start' | 'end'): DatetimePickerViewOption[][] {
  const isStart = side === 'start'
  const columnTypes = getColumnTypes(props.type, props.useSecond)
  const currentValue = getPickerValue(isStart ? innerValue.value : endInnerValue.value, props.type, props.useSecond)
  const boundary = getPickerValue(isStart ? endInnerValue.value : innerValue.value, props.type, props.useSecond)
  return columns.map((column, index) =>
    column.map((option) => ({
      ...option,
      disabled: isOutOfBoundary(isStart, columnTypes, columnTypes[index], option.value, currentValue, boundary)
    }))
  )
}

const startColumnFormatter: DatetimePickerViewColumnFormatter = (columns) => customColumnFormatter(columns, 'start')
const endColumnFormatter: DatetimePickerViewColumnFormatter = (columns) => customColumnFormatter(columns, 'end')

/**
 * 开始侧/单值变化。
 *
 * - 非区间：同步草稿后立即发 change；
 * - 区间：若越过结束侧边界则整体回退到结束侧，并在下一 tick 发完整区间。
 *
 * 与旧版一致，区间 change 放在 nextTick，让 view 自身的纠偏先落地。
 */
function onStartChange(payload: DatetimePickerViewChangeEvent) {
  if (confirming) cancelPendingConfirm()
  if (region.value) {
    const currentArray = getPickerValue(payload.value, props.type, props.useSecond)
    const boundaryArray = getPickerValue(endInnerValue.value, props.type, props.useSecond)
    const adjust = needsBoundaryAdjust(true, props.type, props.useSecond, payload.columns, currentArray, boundaryArray)
    innerValue.value = adjust ? endInnerValue.value : payload.value
    nextTick(() => {
      if (disposed) return
      emit('change', { value: [innerValue.value, endInnerValue.value] })
    })
  } else {
    innerValue.value = payload.value
    emit('change', { value: innerValue.value })
  }
  startPendingConfirm()
}

/** 结束侧变化：越过开始侧边界时整体回退到开始侧。 */
function onEndChange(payload: DatetimePickerViewChangeEvent) {
  if (confirming) cancelPendingConfirm()
  if (!region.value) {
    // 非区间模式不挂载结束侧；保留防御分支，避免伪 change 污染外部模型。
    endInnerValue.value = payload.value
    return
  }
  const currentArray = getPickerValue(payload.value, props.type, props.useSecond)
  const boundaryArray = getPickerValue(innerValue.value, props.type, props.useSecond)
  const adjust = needsBoundaryAdjust(false, props.type, props.useSecond, payload.columns, currentArray, boundaryArray)
  endInnerValue.value = adjust ? innerValue.value : payload.value
  const start = innerValue.value
  const end = endInnerValue.value
  nextTick(() => {
    if (disposed) return
    emit('change', { value: [start, end] })
  })
  startPendingConfirm()
}

function currentValue(): DatetimePickerValue {
  return region.value ? [innerValue.value, endInnerValue.value] : innerValue.value
}

/**
 * 点击确认。
 *
 * 滚动中先记账，等 pickend 与 view 的纠偏落地后再校验；校验与提交共用同一个值快照。
 * 等待期间合并重复确认，草稿、外部模型或会话变化会废弃旧校验结果。
 */
function onConfirm() {
  if (!popupShow.value) return
  if (isPicking.value) {
    pendingConfirm.value = true
    return
  }
  pendingConfirm.value = false
  const session = sessionRevision
  nextTick(() => {
    if (disposed || !popupShow.value || session !== sessionRevision) return
    startConfirm()
  })
}

function startConfirm() {
  if (confirming || !popupShow.value) return
  confirming = true
  const snapshot = currentValue()
  const session = sessionRevision
  const token = ++confirmToken
  // 传给钩子的是副本：旧版校验后重新读取内部值，钩子改写入参不会影响提交。
  const result = runDatetimeBeforeConfirm(props.beforeConfirm, Array.isArray(snapshot) ? snapshot.slice() : snapshot)
  if (result.type === 'pass') {
    commitConfirm(snapshot, session, token)
    return
  }
  if (result.type === 'block') {
    confirming = false
    return
  }
  result.promise.then((allowed) => {
    if (session === sessionRevision && token === confirmToken) confirming = false
    if (!allowed) return
    commitConfirm(snapshot, session, token)
  })
}

function commitConfirm(value: DatetimePickerValue, session: number, token: number) {
  if (disposed || !popupShow.value || session !== sessionRevision || token !== confirmToken) return
  popupSessionOpen = false
  popupShow.value = false
  emit('update:modelValue', value)
  emit('confirm', { value })
}

function cancelPendingConfirm() {
  confirming = false
  confirmToken++
  sessionRevision++
  pendingConfirm.value = false
}

/** 滚动中确认的延迟提交入口；等 view 的 change 纠偏后再校验。 */
function startPendingConfirm() {
  if (!pendingConfirm.value || isPicking.value) return
  nextTick(() => {
    if (disposed || !pendingConfirm.value || isPicking.value || !popupShow.value) return
    pendingConfirm.value = false
    startConfirm()
  })
}

function onPickStart() {
  if (confirming) cancelPendingConfirm()
  isPicking.value = true
}

function onPickEnd() {
  isPicking.value = false
  if (!pendingConfirm.value) return
  // pickend 可能早于原生 change；等两拍让 view 的 nextTick 纠偏先落地。
  nextTick(() => {
    nextTick(() => {
      if (disposed || !pendingConfirm.value || isPicking.value || !popupShow.value) return
      pendingConfirm.value = false
      startConfirm()
    })
  })
}

defineExpose<DatetimePickerExpose>({ open, close })
</script>

<style lang="scss">
@use './index.scss';
</style>

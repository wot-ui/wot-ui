<template>
  <view :class="['wd-picker', props.customClass]" :style="props.customStyle">
    <wd-popup
      v-model="popupShow"
      position="bottom"
      :hide-when-close="true"
      :close-on-click-modal="props.closeOnClickModal"
      :z-index="props.zIndex"
      :root-portal="props.rootPortal"
      :custom-style="popupStyle"
      @close="onPopupClose"
    >
      <view :class="wraperClass" :style="wrapperStyle">
        <view :class="toolbarClass" :style="toolbarStyle">
          <view :class="cancelActionClass" :style="actionStyle" @click="onCancel">
            <text :class="cancelTextClass" :style="cancelTextStyle">{{ cancelText }}</text>
          </view>
          <view v-if="props.title" class="wd-picker__title">
            <text :class="titleTextClass" :style="titleStyle">{{ props.title }}</text>
          </view>
          <view :class="confirmActionClass" :style="actionStyle" @click="onConfirm">
            <text :class="confirmTextClass" :style="confirmTextStyle">{{ confirmText }}</text>
          </view>
        </view>
        <wd-picker-view
          ref="pickerViewRef"
          :custom-class="props.customViewClass"
          v-model="pickerValue"
          :columns="displayColumns"
          :item-height="props.itemHeight"
          :visible-item-count="props.visibleItemCount"
          :value-key="props.valueKey"
          :label-key="props.labelKey"
          :cascade="props.cascade"
          :children-key="props.childrenKey"
          :immediate-change="props.immediateChange"
          @change="handlePickerViewChange"
          @pickstart="onPickStart"
          @pickend="onPickEnd"
        />
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebPickerTheme } from '../../styles/generated/theme-web-picker.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { pickerTheme } from './theme.generated'
import WdPopup from '../wd-popup/wd-popup.vue'
import WdPickerView from '../wd-picker-view/wd-picker-view.vue'
import type { PickerColumns, PickerOption, PickerValue, PickerViewChangePayload, PickerViewExpose } from '../wd-picker-view/types'
import { runPickerBeforeConfirm } from './before-confirm'
import { clonePickerColumns } from './columns'
import { readPickerBottomInset, subscribePickerResize } from './safe-area'
import { pickerProps, type PickerConfirmPayload, type PickerExpose } from './types'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('picker')

defineOptions({ name: 'wd-picker', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(pickerProps)
const emit = defineEmits<{
  confirm: [payload: PickerConfirmPayload]
  open: []
  cancel: []
  'update:modelValue': [value: PickerValue[]]
  'update:visible': [value: boolean]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebPickerTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebPickerTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(pickerTheme, themeTokens)

/** 弹出层显隐（真实状态）；对外只通过 update:visible 通知。 */
const popupShow = ref(false)
/** 草稿值：滚轮只改这里，确认才提交。 */
const pickerValue = ref<PickerValue[]>([])
const pickerSelectedOptions = ref<PickerOption[]>([])
const displayColumns = ref<PickerColumns>([])
const pickerViewRef = ref<PickerViewExpose | null>(null)
const bottomInset = ref(0)

const isPicking = ref(false)
const pendingConfirm = ref(false)
let confirmToken = 0
/** 打开/关闭/卸载会推进，用于让旧的 beforeConfirm Promise 失效。 */
let sessionRevision = 0
let disposed = false

const cancelText = computed(() => props.cancelButtonText || translate('cancel'))
const confirmText = computed(() => props.confirmButtonText || translate('done'))

watch(
  () => props.modelValue,
  (value) => {
    pickerValue.value = Array.isArray(value) ? value.slice() : []
  },
  { deep: true, immediate: true }
)

watch(
  () => props.columns,
  (value) => {
    displayColumns.value = clonePickerColumns(value)
    if (!Array.isArray(value) || value.length === 0) pickerValue.value = []
  },
  { deep: true, immediate: true }
)

watch(
  () => props.visible,
  (value) => {
    if (value) open()
    else hide()
  }
)

/** update:visible 由状态 watch 发出，不假定与 confirm 同步。 */
watch(popupShow, (value) => {
  emit('update:visible', value)
})

let stopResize: (() => void) | undefined

onMounted(() => {
  bottomInset.value = readPickerBottomInset()
  stopResize = subscribePickerResize(() => {
    bottomInset.value = readPickerBottomInset()
  })
  if (props.visible) open()
})

onBeforeUnmount(() => {
  disposed = true
  cancelPendingConfirm()
  stopResize?.()
  stopResize = undefined
})

const popupStyle = computed(() =>
  styleToString({
    'border-radius': `${themeTokens.value['picker-radius']} ${themeTokens.value['picker-radius']} 0px 0px`,
    'background-color': componentBackground(themeTokens.value, 'picker-bg'),
    overflow: 'hidden'
  })
)

const wrapperStyle = computed(() => {
  const background = theme.style('bg').value
  if (!theme.enabled('bg').value) background['background-color'] = componentBackground(themeTokens.value, 'picker-bg')
  return styleToString({
    'padding-bottom': `${props.safeAreaInsetBottom ? bottomInset.value : 0}px`,
    ...background
  })
})

/** 顶部工具栏与两侧按钮同取工具栏高度，文字行高与工具栏等高实现垂直居中。 */
const toolbarStyle = computed(() => styleToString(theme.style('toolbar-height').value))

const actionStyle = computed(() =>
  styleToString({
    ...theme.style('action-height').value,
    'padding-left': '15px',
    'padding-right': '15px'
  })
)

const cancelTextStyle = computed(() =>
  styleToString({
    ...theme.style('cancel-color').value,
    ...theme.style('cancel-font-size').value,
    ...theme.style('cancel-line-height').value
  })
)

const confirmTextStyle = computed(() =>
  styleToString({
    ...theme.style('confirm-color').value,
    ...theme.style('confirm-font-size').value,
    ...theme.style('confirm-line-height').value
  })
)

const titleStyle = computed(() =>
  styleToString({
    ...theme.style('title-color').value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-font-weight').value,
    ...theme.style('title-line-height').value
  })
)

/** 修饰类与内联值共用同一准入判定：已验收平台交给 SCSS 变量，其余平台保留具体值。 */
const wraperClass = computed(() => ['wd-picker__wraper', theme.class('bg').value])

const toolbarClass = computed(() => ['wd-picker__toolbar', theme.class('toolbar-height').value])

const cancelActionClass = computed(() => ['wd-picker__action', 'wd-picker__action--cancel', theme.class('action-height').value])

const confirmActionClass = computed(() => ['wd-picker__action', 'wd-picker__action--confirm', theme.class('action-height').value])

const cancelTextClass = computed(() => [
  'wd-picker__action-text',
  theme.class('cancel-color').value,
  theme.class('cancel-font-size').value,
  theme.class('cancel-line-height').value
])

const confirmTextClass = computed(() => [
  'wd-picker__action-text',
  theme.class('confirm-color').value,
  theme.class('confirm-font-size').value,
  theme.class('confirm-line-height').value
])

const titleTextClass = computed(() => [
  'wd-picker__title-text',
  theme.class('title-color').value,
  theme.class('title-font-size').value,
  theme.class('title-font-weight').value,
  theme.class('title-line-height').value
])

/** 打开：发 open，并从 props 重置草稿与列；旧的校验流程立即失效。 */
function open() {
  if (disposed) return
  cancelPendingConfirm()
  emit('open')
  popupShow.value = true
  pickerValue.value = Array.isArray(props.modelValue) ? props.modelValue.slice() : []
  pickerSelectedOptions.value = []
  displayColumns.value = clonePickerColumns(props.columns)
  isPicking.value = false
  bottomInset.value = readPickerBottomInset()
}

/** 外部 visible=false：仅隐藏，不发 cancel。 */
function hide() {
  cancelPendingConfirm()
  isPicking.value = false
  if (popupShow.value) popupShow.value = false
}

/** close() 暴露方法走取消语义。 */
function close() {
  onCancel()
}

function onCancel() {
  cancelPendingConfirm()
  isPicking.value = false
  if (popupShow.value) popupShow.value = false
  emit('cancel')
}

/** Popup 自己（遮罩）关闭时补发 cancel；Picker 主动关闭不会触发该事件。 */
function onPopupClose() {
  if (!popupShow.value) return
  onCancel()
}

function cancelPendingConfirm() {
  confirmToken++
  sessionRevision++
  pendingConfirm.value = false
}

function readSnapshot(): PickerConfirmPayload {
  const view = pickerViewRef.value
  const value = (view ? view.getSelectedValues() : pickerValue.value).slice()
  const selectedItems = (view ? view.getSelectedOptions() : pickerSelectedOptions.value).slice()
  return { value, selectedItems }
}

/**
 * 开始校验并提交。
 *
 * 校验与提交使用同一个值快照；并发确认以后一次为准；关闭/重开/卸载后旧 Promise 不再提交。
 */
function startConfirm() {
  if (!popupShow.value) return
  const snapshot = readSnapshot()
  const session = sessionRevision
  const token = ++confirmToken
  const result = runPickerBeforeConfirm(props.beforeConfirm, snapshot.value.slice())
  if (result.type === 'pass') {
    commitConfirm(snapshot, session, token)
    return
  }
  if (result.type === 'block') return
  result.promise.then((allowed) => {
    if (!allowed) return
    commitConfirm(snapshot, session, token)
  })
}

function commitConfirm(snapshot: PickerConfirmPayload, session: number, token: number) {
  if (disposed || !popupShow.value || session !== sessionRevision || token !== confirmToken) return
  popupShow.value = false
  emit('update:modelValue', snapshot.value)
  emit('confirm', snapshot)
}

function onConfirm() {
  if (!popupShow.value) return
  // 滚动中先记账，等 pickend 与 change 纠偏落地后再校验
  if (isPicking.value) {
    pendingConfirm.value = true
    return
  }
  pendingConfirm.value = false
  const session = sessionRevision
  // 让同一 tick 内可能已排队的子组件纠偏先落地，避免读到纠偏前的原生下标。
  nextTick(() => {
    if (disposed || !popupShow.value || session !== sessionRevision) return
    startConfirm()
  })
}

function onPickStart() {
  isPicking.value = true
}

function onPickEnd() {
  isPicking.value = false
  if (!pendingConfirm.value) return
  // pickend 可能早于原生 change；等两拍让子组件的 nextTick 纠偏先落地。
  nextTick(() => {
    nextTick(() => {
      if (disposed || !pendingConfirm.value || isPicking.value) return
      pendingConfirm.value = false
      startConfirm()
    })
  })
}

function handlePickerViewChange(payload: PickerViewChangePayload) {
  pickerValue.value = payload.selectedValues.slice()
  pickerSelectedOptions.value = payload.selectedOptions.slice()
  if (!pendingConfirm.value || isPicking.value) return
  // change 在纠偏之后发出：若 pickend 先到，这里以最终快照完成延迟确认。
  nextTick(() => {
    if (disposed || !pendingConfirm.value || isPicking.value || !popupShow.value) return
    pendingConfirm.value = false
    startConfirm()
  })
}

defineExpose<PickerExpose>({ close, open })
</script>

<style lang="scss">
@use './index.scss';
</style>

<template>
  <view
    :class="['wd-color-picker', effectiveDisabled ? 'is-disabled' : '', props.readonly ? 'is-readonly' : '', props.customClass]"
    :style="rootStyle"
  >
    <template v-if="props.popup">
      <view v-if="$slots.default" class="wd-color-picker__trigger" @click="handleTriggerClick">
        <slot :value="committedValue" :open="open" :disabled="effectiveDisabled" :readonly="props.readonly" />
      </view>

      <wd-popup
        v-model="popupShow"
        position="bottom"
        round
        :close-on-click-modal="props.closeOnClickModal"
        :z-index="props.zIndex"
        :root-portal="props.rootPortal"
        :custom-style="popupStyle"
        @close="handlePopupClose"
        @after-enter="handlePopupAfterEnter"
      >
        <view class="wd-color-picker__popup-wraper" :style="popupWraperStyle">
          <view class="wd-color-picker__toolbar" :style="toolbarStyle" @touchmove.stop.prevent="noop">
            <view class="wd-color-picker__action wd-color-picker__action--cancel" @click="handleCancel">
              <text :style="cancelTextStyle">{{ cancelText }}</text>
            </view>
            <view class="wd-color-picker__toolbar-title">
              <text class="wd-color-picker__toolbar-title-text" :style="toolbarTitleStyle">{{ popupTitle }}</text>
            </view>
            <view class="wd-color-picker__action wd-color-picker__action--confirm" @click="handleConfirm">
              <text :style="confirmTextStyle">{{ confirmText }}</text>
            </view>
          </view>

          <color-panel
            ref="panelRef"
            :color="color"
            :output-value="outputValue"
            :current-format="currentFormat"
            :format-options="formatOptions"
            :title="props.title"
            :hide-title="true"
            :mode="currentMode"
            :presets="props.presets"
            :preset-shape="props.presetShape"
            :show-presets="props.showPresets"
            :show-custom="props.showCustom"
            :show-alpha="props.showAlpha"
            :show-preview="props.showPreview"
            :show-input="props.showInput"
            :show-copy="props.showCopy"
            :show-format-switch="props.showFormatSwitch"
            :disabled="effectiveDisabled"
            :readonly="props.readonly"
            @update-color="handlePanelUpdateColor"
            @select-format="handleFormatSelect"
            @copy="handleCopy"
          />
        </view>
      </wd-popup>
    </template>

    <color-panel
      v-else
      ref="panelRef"
      :color="color"
      :output-value="outputValue"
      :current-format="currentFormat"
      :format-options="formatOptions"
      :title="props.title"
      :mode="currentMode"
      :presets="props.presets"
      :preset-shape="props.presetShape"
      :show-presets="props.showPresets"
      :show-custom="props.showCustom"
      :show-alpha="props.showAlpha"
      :show-preview="props.showPreview"
      :show-input="props.showInput"
      :show-copy="props.showCopy"
      :show-format-switch="props.showFormatSwitch"
      :disabled="effectiveDisabled"
      :readonly="props.readonly"
      @update-color="handlePanelUpdateColor"
      @select-format="handleFormatSelect"
      @copy="handleCopy"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { useTranslate } from '../../composables/use-translate'
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { formItemValidateKey } from '../wd-form-item/types'
import WdPopup from '../wd-popup/wd-popup.vue'
import ColorPanel from './color-panel.vue'
import { colorToHsv, formatColor, hsvToCssRgba, isSameColor, resolveActiveFormat, resolveFormatOptions } from './color'
import { defaultFallbackHsv } from './constants'
import { readColorPickerBottomInset, subscribeColorPickerResize } from './safe-area'
import { colorPickerProps, type ColorPickerExpose, type ColorPickerFormat, type ColorPickerHsv, type ColorPickerMode } from './types'

defineOptions({
  name: 'wd-color-picker',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(colorPickerProps)
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:format': [value: ColorPickerFormat]
  'update:visible': [value: boolean]
  change: [value: string]
  customChange: [value: string]
  copy: [value: string]
  open: []
  confirm: [value: string]
  cancel: []
}>()

const { tokens } = useGlobalConfig()
const effectiveDisabled = useFormDisabled(props)
const formItemValidate = inject(formItemValidateKey, null)
const { translate } = useTranslate('colorPicker')

const panelRef = ref<{ updateRect: () => Promise<void> } | null>(null)
const color = ref<ColorPickerHsv>(colorToHsv(props.modelValue, defaultFallbackHsv))
const activeFormat = ref<ColorPickerFormat>(props.format)
const popupShow = ref<boolean>(false)
const bottomInset = ref<number>(0)

let sessionRevision = 0
let confirming = false
let closingInternally = false
let disposed = false
let pendingSelfModelValue: string | null = null
let pendingSelfModelToken = 0
let stopResize: (() => void) | undefined

const currentMode = computed<ColorPickerMode>(() => (props.mode === 'basic' ? 'basic' : 'advanced'))
const formatOptions = computed<ColorPickerFormat[]>(() => resolveFormatOptions(props.formats, props.showAlpha))
const currentFormat = computed<ColorPickerFormat>(() => resolveActiveFormat(activeFormat.value, formatOptions.value))
const outputValue = computed(() => formatColor(color.value, currentFormat.value, props.showAlpha))

const committedFormat = computed<ColorPickerFormat>(() => resolveActiveFormat(props.popup ? props.format : activeFormat.value, formatOptions.value))

const committedValue = computed(() => {
  const committedHsv = colorToHsv(props.modelValue, color.value, color.value.h)
  return formatColor(committedHsv, committedFormat.value, props.showAlpha)
})

const cancelText = computed(() => props.cancelButtonText || translate('cancel'))
const confirmText = computed(() => props.confirmButtonText || translate('confirm'))
const popupTitle = computed(() => props.title || translate('title'))

const rootStyle = computed(() => {
  const base = effectiveDisabled.value ? styleToString({ opacity: tokens.value['opacity-disabled'] }) : ''
  return `${base}${props.customStyle}`
})

const popupStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['filled-oppo'],
    overflow: 'hidden'
  })
)

const popupWraperStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['filled-oppo'],
    'padding-bottom': `${props.safeAreaInsetBottom ? bottomInset.value : 0}px`
  })
)

const toolbarStyle = computed(() =>
  styleToString({
    'border-bottom-color': tokens.value['border-light']
  })
)

const cancelTextStyle = computed(() =>
  styleToString({
    color: tokens.value['text-secondary'],
    'font-size': tokens.value['typography-body-size-main'],
    'line-height': tokens.value['typography-body-line-height-size-main']
  })
)

const confirmTextStyle = computed(() =>
  styleToString({
    color: tokens.value['primary-6'],
    'font-size': tokens.value['typography-body-size-main'],
    'font-weight': tokens.value['font-weight-medium'],
    'line-height': tokens.value['typography-body-line-height-size-main']
  })
)

const toolbarTitleStyle = computed(() =>
  styleToString({
    color: tokens.value['text-main'],
    'font-size': tokens.value['typography-title-size-main'],
    'font-weight': tokens.value['font-weight-medium'],
    'line-height': tokens.value['typography-title-line-height-size-main']
  })
)

watch(
  () => props.modelValue,
  (value) => {
    if (pendingSelfModelValue !== null && value === pendingSelfModelValue) {
      clearPendingSelfModelValue()
      return
    }
    clearPendingSelfModelValue()
    // 父组件在异步 beforeConfirm 期间写入了新值，使旧确认失效以保护父级写入
    invalidateConfirmTicket()
    if (!isSameColor(value, hsvToCssRgba(color.value, props.showAlpha), !props.showAlpha)) {
      color.value = colorToHsv(value, color.value, color.value.h)
    }
  }
)

watch(
  () => props.showAlpha,
  () => {
    clearPendingSelfModelValue()
    invalidateConfirmTicket()
  },
  { flush: 'sync' }
)

watch(
  [effectiveDisabled, () => props.readonly],
  ([disabledVal, readonlyVal]) => {
    if (confirming && (disabledVal || readonlyVal)) {
      handleCancel()
    }
  },
  { flush: 'sync' }
)

watch(
  () => props.format,
  (value) => {
    if (value === activeFormat.value) return
    activeFormat.value = value
  },
  { flush: 'sync' }
)

watch(
  currentFormat,
  (next, prev) => {
    if (next !== prev) {
      invalidateConfirmTicket()
    }
  },
  { flush: 'sync' }
)

watch(
  () => props.visible,
  (val) => {
    if (!props.popup) return
    if (val) {
      openPopup()
    } else if (popupShow.value) {
      closePopupSilently()
    }
  }
)

watch(popupShow, (val) => {
  if (props.popup) {
    emit('update:visible', val)
  }
})

onMounted(() => {
  bottomInset.value = readColorPickerBottomInset()
  stopResize = subscribeColorPickerResize(() => {
    bottomInset.value = readColorPickerBottomInset()
  })
  if (props.popup && props.visible) {
    openPopup()
  }
})

onBeforeUnmount(() => {
  disposed = true
  sessionRevision += 1
  clearPendingSelfModelValue()
  stopResize?.()
  stopResize = undefined
})

function noop() {}

function clearPendingSelfModelValue() {
  pendingSelfModelToken += 1
  pendingSelfModelValue = null
}

function invalidateConfirmTicket() {
  if (!confirming) return
  sessionRevision += 1
  confirming = false
}

function emitModelValue(value: string) {
  const token = ++pendingSelfModelToken
  pendingSelfModelValue = value !== props.modelValue ? value : null
  emit('update:modelValue', value)
  if (pendingSelfModelValue !== null) {
    nextTick(() => {
      if (pendingSelfModelToken === token) {
        pendingSelfModelValue = null
      }
    })
  }
}

function resetDraftFromModel() {
  clearPendingSelfModelValue()
  color.value = colorToHsv(props.modelValue, defaultFallbackHsv, color.value.h)
  activeFormat.value = props.format
}

function triggerFormValidate() {
  if (!props.validateEvent) return
  void formItemValidate?.validateByTrigger('change')
}

function openPopup() {
  if (!props.popup || effectiveDisabled.value) return
  if (popupShow.value) return
  sessionRevision += 1
  confirming = false
  resetDraftFromModel()
  popupShow.value = true
  emit('open')
  nextTick(() => {
    void panelRef.value?.updateRect()
  })
}

function closePopupSilently() {
  sessionRevision += 1
  confirming = false
  closingInternally = true
  popupShow.value = false
  resetDraftFromModel()
  nextTick(() => {
    closingInternally = false
  })
}

function open() {
  openPopup()
}

function close() {
  if (!props.popup || !popupShow.value) return
  handleCancel()
}

function handleTriggerClick() {
  if (effectiveDisabled.value) return
  openPopup()
}

function handlePopupAfterEnter() {
  void panelRef.value?.updateRect()
}

function handlePopupClose() {
  if (closingInternally) return
  sessionRevision += 1
  confirming = false
  resetDraftFromModel()
  emit('cancel')
}

function handleCancel() {
  if (!popupShow.value) return
  sessionRevision += 1
  confirming = false
  closingInternally = true
  popupShow.value = false
  resetDraftFromModel()
  emit('cancel')
  nextTick(() => {
    closingInternally = false
  })
}

async function handleConfirm() {
  if (!popupShow.value || confirming) return
  if (effectiveDisabled.value || props.readonly) {
    handleCancel()
    return
  }

  const nextFormat = currentFormat.value
  const nextValue = outputValue.value
  const ticket = ++sessionRevision

  if (typeof props.beforeConfirm === 'function') {
    confirming = true
    try {
      const allowed = await props.beforeConfirm(nextValue)
      if (disposed || ticket !== sessionRevision) return
      confirming = false
      if (!allowed) return
    } catch {
      if (disposed || ticket !== sessionRevision) return
      confirming = false
      return
    }
  }

  if (effectiveDisabled.value || props.readonly) {
    handleCancel()
    return
  }

  closingInternally = true
  popupShow.value = false
  if (nextFormat !== props.format) {
    emit('update:format', nextFormat)
  }
  emitModelValue(nextValue)
  emit('change', nextValue)
  emit('confirm', nextValue)
  triggerFormValidate()
  nextTick(() => {
    closingInternally = false
  })
}

function handlePanelUpdateColor(payload: { color: ColorPickerHsv; custom: boolean }) {
  if (effectiveDisabled.value || props.readonly) return
  const prevValue = outputValue.value
  const colorChanged =
    payload.color.h !== color.value.h || payload.color.s !== color.value.s || payload.color.v !== color.value.v || payload.color.a !== color.value.a
  color.value = payload.color
  const nextValue = formatColor(payload.color, currentFormat.value, props.showAlpha)

  if (props.popup) {
    if (colorChanged || nextValue !== prevValue) {
      invalidateConfirmTicket()
    }
    return
  }

  if (nextValue !== prevValue) {
    emitModelValue(nextValue)
    emit('change', nextValue)
    if (payload.custom) emit('customChange', nextValue)
    triggerFormValidate()
  }
}

function handleFormatSelect(format: ColorPickerFormat) {
  if (effectiveDisabled.value || props.readonly || currentFormat.value === format) return
  activeFormat.value = format
  if (props.popup) {
    invalidateConfirmTicket()
    return
  }
  emit('update:format', format)
  const nextValue = formatColor(color.value, format, props.showAlpha)
  emitModelValue(nextValue)
  emit('change', nextValue)
  emit('customChange', nextValue)
  triggerFormValidate()
}

function handleCopy(value: string) {
  emit('copy', value)
}

async function updateRect() {
  await panelRef.value?.updateRect()
}

defineExpose<ColorPickerExpose>({
  updateRect,
  open,
  close
})
</script>

<style lang="scss">
@use './index.scss';
</style>

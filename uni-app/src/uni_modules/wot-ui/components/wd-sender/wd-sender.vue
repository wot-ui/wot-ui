<template>
  <view :class="rootClass" :style="rootStyle">
    <view :class="composerClass" role="group" :aria-label="placeholder || '输入消息'">
      <button
        v-if="showAttachment"
        class="wd-sender__action wd-sender__action--attachment"
        data-sender-action="attachment"
        :disabled="actionsBlocked"
        :aria-label="attachmentLabel"
        @mousedown="handleActionMouseDown"
        @click="handleAttachmentClick"
      >
        <slot name="attachment" :disabled="disabled" :loading="loading" :readonly="isReadonly">
          <wd-icon name="plus" custom-class="wd-sender__action-icon" aria-hidden="true" />
        </slot>
      </button>

      <scroll-view ref="inputAreaRef" class="wd-sender__input" :style="inputAreaStyle" scroll-y :scroll-top="scrollTop">
        <wd-textarea
          :model-value="textareaValue"
          :placeholder="placeholder"
          :disabled="disabled"
          :readonly="isReadonly"
          compact
          auto-height
          :confirm-type="confirmType"
          :adjust-position="false"
          :show-confirm-bar="false"
          :hold-keyboard="true"
          custom-class="wd-sender__textarea"
          custom-textarea-class="wd-sender__textarea-inner"
          @input="handleTextareaInput"
          @linechange="handleLineChange"
          @confirm="handleTextareaConfirm"
          @focus="handleTextareaFocus"
          @blur="handleTextareaBlur"
          @keyboardheightchange="handleTextareaKeyboardHeightChange"
        />
      </scroll-view>

      <button
        v-if="showVoice"
        class="wd-sender__action wd-sender__action--voice"
        data-sender-action="voice"
        :disabled="actionsBlocked"
        :aria-label="voiceLabel"
        @mousedown="handleActionMouseDown"
        @click="handleVoiceClick"
      >
        <wd-icon name="voice" custom-class="wd-sender__action-icon" aria-hidden="true" />
      </button>

      <button
        class="wd-sender__primary"
        :class="primaryStateClass"
        data-sender-action="primary"
        :disabled="primaryDisabled"
        :aria-label="primaryLabel"
        @mousedown="handleActionMouseDown"
        @click="handlePrimaryClick"
      >
        <wd-icon :name="primaryIconName" custom-class="wd-sender__primary-icon" aria-hidden="true" />
      </button>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-sender',
  options: {
    addGlobalClass: true,
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import wdTextarea from '../wd-textarea/wd-textarea.vue'
import {
  computeAiKeyboardBottomInset,
  createAiGenerationGuard,
  normalizeAiAttachmentCapabilities,
  type AiTargetPlatform
} from '../../common/ai-contract'
import { senderProps, type SenderAttachmentEvent, type SenderStopEvent, type SenderSubmitEvent, type SenderVoiceEvent } from './types'
import {
  canSenderStop,
  canSenderSubmit,
  isSenderImeComposing,
  normalizeSenderMaxHeight,
  normalizeSenderValue,
  readSenderDetailValue,
  resolveSenderEnterAction,
  resolveSenderH5KeyboardHeight,
  resolveSenderKeyboardHeight
} from './engine'

const props = defineProps(senderProps)
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'input', value: string): void
  (e: 'submit', payload: SenderSubmitEvent): void
  (e: 'stop', payload: SenderStopEvent): void
  (e: 'attachment', payload: SenderAttachmentEvent): void
  (e: 'voice', payload: SenderVoiceEvent): void
  (e: 'focus', detail: unknown): void
  (e: 'blur', detail: unknown): void
  (e: 'keyboardheightchange', detail: unknown): void
}>()

const attachmentLabel = '添加附件'
const voiceLabel = '语音输入'
const focused = ref(false)
const keyboardHeight = ref(0)
const scrollTop = ref(0)
let confirmType: 'send' | undefined
// #ifndef H5
confirmType = 'send'
// #endif

const controlledValue = computed(() => normalizeSenderValue(props.modelValue))
const textareaValue = ref(controlledValue.value)
const inputGuard = createAiGenerationGuard()
const isReadonly = computed(() => props.readonly || props.readOnly)
const actionsBlocked = computed(() => props.disabled || isReadonly.value)
const submitAllowed = computed(() => canSenderSubmit(controlledValue.value, props.disabled, isReadonly.value, props.loading))
const stopAllowed = computed(() => canSenderStop(props.disabled, isReadonly.value, props.loading))
const primaryDisabled = computed(() => (props.loading ? !stopAllowed.value : !submitAllowed.value))
const primaryLabel = computed(() => (props.loading ? '停止生成' : '发送消息'))
const primaryIconName = computed(() => (props.loading ? 'stop' : 'arrow-up'))
const primaryStateClass = computed(() =>
  props.loading ? 'wd-sender__primary--stop' : submitAllowed.value ? 'wd-sender__primary--active' : 'wd-sender__primary--disabled'
)
const bottomInset = computed(() => computeAiKeyboardBottomInset(keyboardHeight.value, props.safeAreaBottom))
const rootClass = computed(() =>
  ['wd-sender', props.disabled ? 'is-disabled' : '', isReadonly.value ? 'is-readonly' : '', props.loading ? 'is-loading' : '', props.customClass]
    .filter(Boolean)
    .join(' ')
)
const composerClass = computed(() => (focused.value ? 'wd-sender__composer wd-sender__composer--focused' : 'wd-sender__composer'))
const rootStyle = computed(() => `padding-bottom:${bottomInset.value.totalBottomInset}px;${props.customStyle}`)
const inputAreaStyle = computed(() => `max-height:${normalizeSenderMaxHeight(props.maxHeight)};`)

watch(actionsBlocked, (blocked) => {
  if (blocked) resetFocus()
})

watch(controlledValue, (value) => {
  inputGuard.invalidate()
  textareaValue.value = value
  if (!value) scrollTop.value = 0
})

onBeforeUnmount(() => inputGuard.invalidate())

function resolveSenderTargetPlatform(): AiTargetPlatform {
  let platform: AiTargetPlatform = 'mp-alipay'
  // #ifdef H5
  platform = 'h5'
  // #endif
  // #ifdef MP-WEIXIN
  platform = 'mp-weixin'
  // #endif
  // #ifdef MP-ALIPAY
  platform = 'mp-alipay'
  // #endif
  // #ifdef APP-PLUS
  platform = 'app-android'
  // #endif
  // #ifdef APP-ANDROID
  platform = 'app-android'
  // #endif
  // #ifdef APP-IOS
  platform = 'app-ios'
  // #endif
  // #ifdef APP-HARMONY
  platform = 'app-harmony'
  // #endif
  return platform
}

function handleTextareaInput(detail: unknown) {
  if (actionsBlocked.value) return
  const value = readSenderDetailValue(detail, controlledValue.value)
  const generation = inputGuard.next()
  textareaValue.value = value
  emit('update:modelValue', value)
  emit('input', value)
  nextTick(() => {
    if (inputGuard.isCurrent(generation)) textareaValue.value = controlledValue.value
  })
}

function handleLineChange(detail: { height?: number }) {
  if (focused.value && detail?.height && Number.isFinite(detail.height)) scrollTop.value = Math.max(0, detail.height)
}

function handleTextareaConfirm(detail: unknown) {
  // #ifndef H5
  if (isSenderImeComposing(detail) || readSenderDetailValue(detail, controlledValue.value) !== controlledValue.value) return
  if (submitAllowed.value) emit('submit', { value: controlledValue.value })
  // #endif
}

function handleTextareaFocus(detail: unknown) {
  if (actionsBlocked.value) return
  focused.value = true
  emit('focus', detail)
}

function resetFocus() {
  focused.value = false
  keyboardHeight.value = 0
  // #ifdef H5
  composing = false
  // #endif
}

function handleTextareaBlur(detail: unknown) {
  resetFocus()
  emit('blur', detail)
}

function handleTextareaKeyboardHeightChange(detail: unknown) {
  // #ifdef H5
  viewportGuard.invalidate()
  // #endif
  if (focused.value) keyboardHeight.value = resolveSenderKeyboardHeight(detail)
  emit('keyboardheightchange', detail)
}

function handlePrimaryClick() {
  // #ifdef H5
  if (composing && !props.loading) return
  // #endif
  if (stopAllowed.value) emit('stop', { value: controlledValue.value })
  else if (submitAllowed.value) emit('submit', { value: controlledValue.value })
}

function handleAttachmentClick() {
  if (actionsBlocked.value) return
  emit('attachment', { capabilities: normalizeAiAttachmentCapabilities(resolveSenderTargetPlatform()) })
}

function handleVoiceClick() {
  if (actionsBlocked.value) return
  emit('voice', { intent: 'voice' })
}

function handleActionMouseDown(event: Event) {
  // #ifdef H5
  if (event && typeof event.preventDefault === 'function') event.preventDefault()
  // #endif
}

// #ifdef H5
const inputAreaRef = ref<HTMLElement | { $el: HTMLElement } | null>(null)
const viewportGuard = createAiGenerationGuard()
let inputElement: HTMLElement | null = null
let composing = false

function handleComposition(event: Event) {
  composing = event.type === 'compositionstart'
}

function handleKeydown(event: KeyboardEvent) {
  if (composing) return
  const action = resolveSenderEnterAction(event, controlledValue.value, props.disabled, isReadonly.value, props.loading)
  if (action === 'pass') return
  event.preventDefault()
  if (action === 'submit') emit('submit', { value: controlledValue.value })
}

onMounted(() => {
  const target = inputAreaRef.value
  inputElement = target && '$el' in target ? target.$el : target
  inputElement?.addEventListener('keydown', handleKeydown, true)
  inputElement?.addEventListener('compositionstart', handleComposition, true)
  inputElement?.addEventListener('compositionend', handleComposition, true)
})

onBeforeUnmount(() => {
  inputElement?.removeEventListener('keydown', handleKeydown, true)
  inputElement?.removeEventListener('compositionstart', handleComposition, true)
  inputElement?.removeEventListener('compositionend', handleComposition, true)
})

watch(focused, (active, previous, onCleanup) => {
  if (!active || typeof window === 'undefined') return
  const viewport = window.visualViewport
  if (!viewport?.addEventListener || !viewport.removeEventListener) return
  function sync() {
    const generation = viewportGuard.next()
    nextTick(() => {
      if (!viewportGuard.isCurrent(generation) || !focused.value || !viewport) return
      const layoutHeight = window.innerHeight || document.documentElement.clientHeight
      keyboardHeight.value = resolveSenderH5KeyboardHeight(layoutHeight, viewport.height, viewport.offsetTop)
    })
  }
  viewport.addEventListener('resize', sync)
  viewport.addEventListener('scroll', sync)
  window.addEventListener('resize', sync)
  sync()
  onCleanup(() => {
    viewportGuard.invalidate()
    viewport.removeEventListener('resize', sync)
    viewport.removeEventListener('scroll', sync)
    window.removeEventListener('resize', sync)
  })
})
// #endif
</script>

<style lang="scss">
@use './index.scss';
</style>

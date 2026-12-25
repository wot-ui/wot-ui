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
        <slot name="attachment" :disabled="effectiveDisabled" :loading="loading" :readonly="isReadonly">
          <wd-icon name="plus" custom-class="wd-sender__action-icon" aria-hidden="true" />
        </slot>
      </button>

      <scroll-view ref="inputAreaRef" class="wd-sender__input" :style="inputAreaStyle" scroll-y :scroll-top="scrollTop">
        <wd-textarea
          :model-value="textareaValue"
          :placeholder="textareaPlaceholder"
          :disabled="effectiveDisabled"
          :readonly="isReadonly"
          compact
          auto-height
          :confirm-type="confirmType"
          :adjust-position="false"
          :show-confirm-bar="false"
          :hold-keyboard="true"
          :ignore-composition-event="!isH5"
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
import { computed, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, watch } from 'vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import wdTextarea from '../wd-textarea/wd-textarea.vue'
import { isH5 } from '../../common/util'
import { useFormDisabled } from '../../composables/useFormDisabled'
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
const effectiveDisabled = useFormDisabled(props)
const isReadonly = computed(() => props.readonly || props.readOnly)
const actionsBlocked = computed(() => effectiveDisabled.value || isReadonly.value)
let submitting = false
// #ifdef H5
const pendingEdit = ref<{ text: string; submit: boolean; stale: boolean } | null>(null)
const composition = ref<{ placeholder: string } | null>(null)
// #endif
const textareaPlaceholder = computed(() => {
  // #ifdef H5
  if (composition.value) return composition.value.placeholder
  // #endif
  return props.placeholder
})
const submitCandidate = computed(() => {
  // #ifdef H5
  if (pendingEdit.value) return pendingEdit.value.stale ? '' : pendingEdit.value.text
  // #endif
  return controlledValue.value
})
const submitAllowed = computed(() => canSenderSubmit(submitCandidate.value, effectiveDisabled.value, isReadonly.value, props.loading))
const stopAllowed = computed(() => canSenderStop(effectiveDisabled.value, isReadonly.value, props.loading))
const primaryDisabled = computed(() => (props.loading ? !stopAllowed.value : !submitAllowed.value))
const primaryLabel = computed(() => (props.loading ? '停止生成' : '发送消息'))
const primaryIconName = computed(() => (props.loading ? 'stop' : 'arrow-up'))
const primaryStateClass = computed(() =>
  props.loading ? 'wd-sender__primary--stop' : submitAllowed.value ? 'wd-sender__primary--active' : 'wd-sender__primary--disabled'
)
const bottomInset = computed(() => computeAiKeyboardBottomInset(keyboardHeight.value, props.safeAreaBottom))
const rootClass = computed(() =>
  [
    'wd-sender',
    effectiveDisabled.value ? 'is-disabled' : '',
    isReadonly.value ? 'is-readonly' : '',
    props.loading ? 'is-loading' : '',
    props.customClass
  ]
    .filter(Boolean)
    .join(' ')
)
const composerClass = computed(() => (focused.value ? 'wd-sender__composer wd-sender__composer--focused' : 'wd-sender__composer'))
const rootStyle = computed(() => `padding-bottom:${bottomInset.value.totalBottomInset}px;${props.customStyle}`)
const inputAreaStyle = computed(() => `max-height:${normalizeSenderMaxHeight(props.maxHeight)};`)

watch(actionsBlocked, (blocked) => {
  if (!blocked) return
  // #ifdef H5
  if (pendingEdit.value) pendingEdit.value.stale = true
  // #endif
  resetFocus()
})

watch(controlledValue, (value) => {
  // #ifdef H5
  if (pendingEdit.value && value !== textareaValue.value) pendingEdit.value.stale = true
  // #endif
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
  const value = readSenderDetailValue(detail, controlledValue.value)
  let stale = false
  // #ifdef H5
  if (composition.value) return
  const edit = pendingEdit.value
  if (edit && edit.text !== value) return
  stale = !!edit?.stale
  if (edit && !edit.submit && value === controlledValue.value) pendingEdit.value = null
  // #endif
  if (actionsBlocked.value && !stale) return
  const generation = inputGuard.next()
  textareaValue.value = value
  if (!stale) {
    emit('update:modelValue', value)
    emit('input', value)
  }
  nextTick(() => {
    if (inputGuard.isCurrent(generation)) textareaValue.value = controlledValue.value
    // #ifdef H5
    if (!edit || pendingEdit.value !== edit) return
    pendingEdit.value = null
    if (!edit.stale && edit.submit && value === controlledValue.value) trySubmit()
    // #endif
  })
}

function handleLineChange(detail: { height?: number }) {
  if (focused.value && detail?.height && Number.isFinite(detail.height)) scrollTop.value = Math.max(0, detail.height)
}

function handleTextareaConfirm(detail: unknown) {
  // #ifndef H5
  if (isSenderImeComposing(detail) || readSenderDetailValue(detail, controlledValue.value) !== controlledValue.value) return
  trySubmit()
  // #endif
}

function handleTextareaFocus(detail: unknown) {
  if (actionsBlocked.value) return
  // #ifdef H5
  blurGuard.invalidate()
  // #endif
  // #ifndef H5
  keyboardHeight.value = resolveSenderKeyboardHeight(detail)
  // #endif
  focused.value = true
  emit('focus', detail)
}

function resetFocus() {
  focused.value = false
  keyboardHeight.value = 0
  // #ifdef H5
  composition.value = null
  // #endif
}

function handleTextareaBlur(detail: unknown) {
  // #ifdef H5
  const generation = pendingBlurs.shift()
  if (generation !== undefined && !blurGuard.isCurrent(generation)) return
  const field = inputElement?.querySelector('textarea')
  if (field && field.ownerDocument.activeElement === field) return
  // #endif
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

function trySubmit() {
  if (submitting || !submitAllowed.value) return
  // #ifdef H5
  if (composition.value) return
  if (pendingEdit.value) {
    pendingEdit.value.submit = true
    return
  }
  // #endif
  submitting = true
  emit('submit', { value: controlledValue.value })
  nextTick(() => {
    submitting = false
  })
}

function handlePrimaryClick() {
  if (stopAllowed.value) emit('stop', { value: controlledValue.value })
  else trySubmit()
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
const blurGuard = createAiGenerationGuard()
const pendingBlurs: number[] = []
let inputElement: HTMLElement | null = null
let fieldSnapshot: ReturnType<typeof captureControlledField> = null

watch(textareaValue, syncControlledField, { flush: 'post' })

onBeforeUpdate(() => {
  fieldSnapshot = captureControlledField()
})

onUpdated(() => {
  const snapshot = fieldSnapshot
  fieldSnapshot = null
  if (!snapshot || !canSyncControlledField(snapshot.value)) return
  const { field, value, wasFocused, start, end, direction } = snapshot
  if (field !== inputElement?.querySelector('textarea')) return
  if (field.value !== value) syncControlledField(value)
  if (!wasFocused || field.ownerDocument.activeElement !== field || field.value !== value) return
  if (field.selectionStart !== start || field.selectionEnd !== end || field.selectionDirection !== direction) {
    field.setSelectionRange(start, end, direction)
  }
})

watch(
  () => props.loading,
  (loading) => {
    if (loading && pendingEdit.value) pendingEdit.value.submit = false
  }
)

function canSyncControlledField(value: string) {
  return !composition.value && value === controlledValue.value && (!pendingEdit.value || pendingEdit.value.stale)
}

function captureControlledField() {
  const field = inputElement?.querySelector('textarea')
  if (!field || !canSyncControlledField(field.value)) return null
  return {
    field,
    value: field.value,
    wasFocused: field.ownerDocument.activeElement === field,
    start: field.selectionStart,
    end: field.selectionEnd,
    direction: field.selectionDirection
  }
}

function syncControlledField(value: string) {
  if (!canSyncControlledField(value)) return
  const field = inputElement?.querySelector('textarea')
  if (field && field.value !== value) field.value = value
}

function captureNativeEdit(event: Event) {
  if (composition.value || actionsBlocked.value || !(event.target instanceof HTMLTextAreaElement)) return
  pendingEdit.value = { text: event.target.value, submit: false, stale: false }
}

function captureCompositionOrBlur(event: Event) {
  if (!(event.target instanceof HTMLTextAreaElement)) return
  if (event.type === 'blur') pendingBlurs.push(blurGuard.next())
  if (event.type === 'compositionstart') {
    if (pendingEdit.value) pendingEdit.value.submit = false
    if (!composition.value) composition.value = { placeholder: props.placeholder }
  } else if (composition.value) {
    composition.value = null
    captureNativeEdit(event)
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (composition.value) return
  const action = resolveSenderEnterAction(event, submitCandidate.value, effectiveDisabled.value, isReadonly.value, props.loading)
  if (action === 'pass') return
  event.preventDefault()
  if (action === 'submit') trySubmit()
}

onMounted(() => {
  const target = inputAreaRef.value
  inputElement = target && '$el' in target ? target.$el : target
  inputElement?.addEventListener('input', captureNativeEdit, true)
  inputElement?.addEventListener('keydown', handleKeydown, true)
  inputElement?.addEventListener('compositionstart', captureCompositionOrBlur, true)
  inputElement?.addEventListener('compositionend', captureCompositionOrBlur, true)
  inputElement?.addEventListener('blur', captureCompositionOrBlur, true)
})

onBeforeUnmount(() => {
  fieldSnapshot = null
  pendingEdit.value = null
  blurGuard.invalidate()
  inputElement?.removeEventListener('input', captureNativeEdit, true)
  inputElement?.removeEventListener('keydown', handleKeydown, true)
  inputElement?.removeEventListener('compositionstart', captureCompositionOrBlur, true)
  inputElement?.removeEventListener('compositionend', captureCompositionOrBlur, true)
  inputElement?.removeEventListener('blur', captureCompositionOrBlur, true)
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

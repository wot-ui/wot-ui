<template>
  <view :class="rootClass" :style="rootStyle">
    <view :class="composerClass" :style="composerStyle" role="group" :aria-label="props.placeholder || '输入消息'">
      <view v-if="props.showAttachment" class="wd-sender__action-wrap" :style="hitAreaStyle">
        <view class="wd-sender__action" :style="actionStyle" aria-hidden="true">
          <slot name="attachment" :disabled="effectiveDisabled" :loading="props.loading" :readonly="isReadonly">
            <wd-icon class="wd-sender__action-icon" name="plus" :size="actionIconSize" :color="actionIconColor" />
          </slot>
        </view>
        <button
          class="wd-sender__native"
          :style="nativeStyle"
          data-sender-action="attachment"
          :disabled="actionsBlocked"
          :aria-label="attachmentLabel"
          @mousedown="handleActionMouseDown"
          @click="handleAttachmentClick"
        >
          {{ attachmentLabel }}
        </button>
      </view>

      <scroll-view ref="inputAreaRef" class="wd-sender__input" :style="inputAreaStyle" direction="vertical" :scroll-top="scrollTop">
        <wd-textarea
          :model-value="textareaValue"
          :placeholder="props.placeholder"
          :disabled="effectiveDisabled"
          :readonly="isReadonly"
          :compact="true"
          :auto-height="true"
          :confirm-type="confirmType"
          :adjust-position="false"
          :show-confirm-bar="false"
          :hold-keyboard="true"
          custom-class="wd-sender__textarea"
          @input="handleTextareaInput"
          @linechange="handleLineChange"
          @confirm="handleTextareaConfirm"
          @focus="handleTextareaFocus"
          @blur="handleTextareaBlur"
          @keyboardheightchange="handleTextareaKeyboardHeightChange"
        />
      </scroll-view>

      <view v-if="props.showVoice" class="wd-sender__action-wrap" :style="hitAreaStyle">
        <view class="wd-sender__action" :style="actionStyle" aria-hidden="true">
          <wd-icon class="wd-sender__action-icon" name="voice" :size="actionIconSize" :color="actionIconColor" />
        </view>
        <button
          class="wd-sender__native"
          :style="nativeStyle"
          data-sender-action="voice"
          :disabled="actionsBlocked"
          :aria-label="voiceLabel"
          @mousedown="handleActionMouseDown"
          @click="handleVoiceClick"
        >
          {{ voiceLabel }}
        </button>
      </view>

      <view class="wd-sender__action-wrap" :style="hitAreaStyle">
        <view :class="primaryVisualClass" :style="primaryVisualStyle" aria-hidden="true">
          <wd-icon class="wd-sender__primary-icon" :name="primaryIconName" :size="primaryIconSize" :color="primaryIconColor" />
        </view>
        <button
          class="wd-sender__native"
          :style="nativeStyle"
          data-sender-action="primary"
          :disabled="primaryDisabled"
          :aria-label="primaryLabel"
          @mousedown="handleActionMouseDown"
          @click="handlePrimaryClick"
        >
          {{ primaryLabel }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdTextarea from '../wd-textarea/wd-textarea.vue'
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import {
  computeAiKeyboardBottomInset,
  createAiGenerationGuard,
  normalizeAiAttachmentCapabilities,
  WOT_AI_DESIGN_TOKEN_MAP,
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

defineOptions({
  name: 'wd-sender',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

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

const { tokens } = useGlobalConfig()
const attachmentLabel = '添加附件'
const voiceLabel = '语音输入'
const focused = ref(false)
const keyboardHeight = ref(0)
const scrollTop = ref(0)
let confirmType: 'send' | undefined
// #ifndef WEB
confirmType = 'send'
// #endif

const controlledValue = computed(() => normalizeSenderValue(props.modelValue))
const textareaValue = ref(controlledValue.value)
const inputGuard = createAiGenerationGuard()
const effectiveDisabled = useFormDisabled(props)
const isReadonly = computed(() => props.readonly || props.readOnly)
const actionsBlocked = computed(() => effectiveDisabled.value || isReadonly.value)
let submitting = false
const submitAllowed = computed(() => canSenderSubmit(controlledValue.value, effectiveDisabled.value, isReadonly.value, props.loading))
const stopAllowed = computed(() => canSenderStop(effectiveDisabled.value, isReadonly.value, props.loading))
const primaryDisabled = computed(() => (props.loading ? !stopAllowed.value : !submitAllowed.value))
const primaryLabel = computed(() => (props.loading ? '停止生成' : '发送消息'))
const primaryIconName = computed(() => (props.loading ? 'stop' : 'arrow-up'))
const actionIconSize = computed(() => tokens.value['n-22'])
const primaryIconSize = computed(() => tokens.value['n-20'])
const actionIconColor = computed(() => tokens.value[WOT_AI_DESIGN_TOKEN_MAP.textSecondary])
const primaryIconColor = computed(() =>
  props.loading ? tokens.value[WOT_AI_DESIGN_TOKEN_MAP.surface] : submitAllowed.value ? tokens.value['base-white'] : actionIconColor.value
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
const primaryVisualClass = computed(() =>
  [
    'wd-sender__primary',
    props.loading ? 'wd-sender__primary--stop' : submitAllowed.value ? 'wd-sender__primary--active' : 'wd-sender__primary--disabled'
  ].join(' ')
)

const rootStyle = computed(
  () =>
    styleToString({
      'padding-bottom': `${bottomInset.value.totalBottomInset}px`,
      ...(effectiveDisabled.value ? { opacity: tokens.value['opacity-disabled'] } : {})
    }) + props.customStyle
)
const composerStyle = computed(() =>
  styleToString({
    'background-color': tokens.value[WOT_AI_DESIGN_TOKEN_MAP.surface],
    'border-color': focused.value ? tokens.value[WOT_AI_DESIGN_TOKEN_MAP.accent] : tokens.value[WOT_AI_DESIGN_TOKEN_MAP.border],
    'border-width': tokens.value['stroke-main'],
    padding: tokens.value['spacing-super-tight'],
    'border-radius': focused.value ? tokens.value[WOT_AI_DESIGN_TOKEN_MAP.radius2xlFallback] : tokens.value[WOT_AI_DESIGN_TOKEN_MAP.radiusXl],
    'min-height': focused.value ? tokens.value['n-88'] : tokens.value['n-44']
  })
)
const inputAreaStyle = computed(() =>
  styleToString({
    'max-height': normalizeSenderMaxHeight(props.maxHeight),
    'padding-top': tokens.value['spacing-tight'],
    'padding-bottom': tokens.value['spacing-tight']
  })
)
const hitAreaStyle = computed(() => styleToString({ width: tokens.value['n-44'], height: tokens.value['n-44'] }))
const nativeStyle = 'background-color:transparent;border-color:transparent;border-width:0px;color:transparent;'
const actionStyle = computed(() =>
  styleToString({
    width: tokens.value['n-36'],
    height: tokens.value['n-36'],
    'border-radius': tokens.value[WOT_AI_DESIGN_TOKEN_MAP.radiusFull],
    ...(isReadonly.value ? { opacity: tokens.value['opacity-disabled'] } : {})
  })
)
const primaryVisualStyle = computed(
  () =>
    actionStyle.value +
    styleToString({
      'background-color': props.loading
        ? tokens.value[WOT_AI_DESIGN_TOKEN_MAP.textMain]
        : submitAllowed.value
        ? tokens.value[WOT_AI_DESIGN_TOKEN_MAP.accent]
        : tokens.value[WOT_AI_DESIGN_TOKEN_MAP.userBubbleBg],
      ...(!actionsBlocked.value && primaryDisabled.value ? { opacity: tokens.value['opacity-disabled'] } : {})
    })
)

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
  // #ifdef WEB
  platform = 'h5'
  // #endif
  // #ifdef MP-WEIXIN
  platform = 'mp-weixin'
  // #endif
  // #ifdef MP-ALIPAY
  platform = 'mp-alipay'
  // #endif
  // #ifdef APP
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
  // #ifndef WEB
  if (isSenderImeComposing(detail) || readSenderDetailValue(detail, controlledValue.value) !== controlledValue.value) return
  trySubmit()
  // #endif
}

function handleTextareaFocus(detail: unknown) {
  if (actionsBlocked.value) return
  // #ifndef WEB
  keyboardHeight.value = resolveSenderKeyboardHeight(detail)
  // #endif
  focused.value = true
  emit('focus', detail)
}

function resetFocus() {
  focused.value = false
  keyboardHeight.value = 0
  // #ifdef WEB
  composing = false
  // #endif
}

function handleTextareaBlur(detail: unknown) {
  resetFocus()
  emit('blur', detail)
}

function handleTextareaKeyboardHeightChange(detail: unknown) {
  // #ifdef WEB
  viewportGuard.invalidate()
  // #endif
  if (focused.value) keyboardHeight.value = resolveSenderKeyboardHeight(detail)
  emit('keyboardheightchange', detail)
}

function trySubmit() {
  if (submitting || !submitAllowed.value) return
  // #ifdef WEB
  if (composing) return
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
  // #ifdef WEB
  if (event && typeof event.preventDefault === 'function') event.preventDefault()
  // #endif
}

// #ifdef WEB
const inputAreaRef = ref<HTMLElement | { $el: HTMLElement } | null>(null)
const viewportGuard = createAiGenerationGuard()
let inputElement: HTMLElement | null = null
let composing = false

function handleComposition(event: Event) {
  composing = event.type === 'compositionstart'
}

function handleKeydown(event: KeyboardEvent) {
  if (composing) return
  const action = resolveSenderEnterAction(event, controlledValue.value, effectiveDisabled.value, isReadonly.value, props.loading)
  if (action === 'pass') return
  event.preventDefault()
  if (action === 'submit') trySubmit()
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

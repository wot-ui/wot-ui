<template>
  <view :class="rootClass" :style="customStyle" :data-role="role" :data-status="status" :data-bubble-key="messageKey">
    <view v-if="$slots.avatar" :class="avatarClass">
      <slot
        name="avatar"
        :message-id="messageId"
        :message-key="messageKey"
        :role="role"
        :content="rawContent"
        :status="status"
        :selectable="interaction.selectable"
        :allow-longpress-menu="interaction.allowLongpressMenu"
      />
    </view>
    <view :key="messageKey" :class="contentClass">
      <view
        v-if="$slots.default || hasVisibleBody"
        :class="bodyClass"
        :data-bubble-key="messageKey"
        :data-bubble-version="actionVersion"
        @longpress.stop="handleLongpress"
      >
        <slot
          :message-id="messageId"
          :message-key="messageKey"
          :role="role"
          :content="rawContent"
          :status="status"
          :selectable="interaction.selectable"
          :allow-longpress-menu="interaction.allowLongpressMenu"
        >
          <text
            v-if="!$slots.default && hasContent"
            class="wd-bubble__text"
            :class="{ 'wd-bubble__text--selectable': interaction.selectable }"
            :selectable="interaction.selectable"
            :user-select="interaction.selectable"
          >
            {{ displayContent }}
          </text>
        </slot>
        <view v-if="showStatus" :class="[statusClass, $slots.default || hasContent ? 'wd-bubble__status--attached' : '']">
          <wd-loading v-if="showLoading" type="dots" :size="iconSize" inherit-color />
          <wd-icon v-else-if="status === 'error'" name="close-circle" :size="iconSize" />
          <wd-icon v-else name="stop" :size="iconSize" />
        </view>
      </view>
      <view v-if="$slots.actions || (($slots.default || hasVisibleBody) && (showCopy || showRetry))" :class="actionsClass">
        <slot
          name="actions"
          :message-id="messageId"
          :message-key="messageKey"
          :role="role"
          :content="rawContent"
          :status="status"
          :selectable="interaction.selectable"
          :allow-longpress-menu="interaction.allowLongpressMenu"
        >
          <button
            v-if="!$slots.actions && showCopy"
            ref="copyButton"
            class="wd-bubble__action wd-bubble__action--copy"
            role="button"
            tabindex="0"
            :aria-label="copyLabel"
            :data-bubble-key="messageKey"
            :data-bubble-version="actionVersion"
            hover-class="wd-bubble__action--pressed"
            @click.stop="handleAction('copy', $event)"
            @keydown="onCopyKeydown"
          >
            <wd-icon name="copy" :size="iconSize" aria-hidden="true" />
          </button>
          <button
            v-if="!$slots.actions && showRetry"
            ref="retryButton"
            class="wd-bubble__action wd-bubble__action--retry"
            role="button"
            tabindex="0"
            :aria-label="retryLabel"
            :data-bubble-key="messageKey"
            :data-bubble-version="actionVersion"
            hover-class="wd-bubble__action--pressed"
            @click.stop="handleAction('retry', $event)"
            @keydown="onRetryKeydown"
          >
            <wd-icon name="refresh" :size="iconSize" aria-hidden="true" />
          </button>
        </slot>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-bubble',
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
import { computed, onBeforeUnmount, onBeforeUpdate, ref, useSlots, watch, type Ref } from 'vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import wdLoading from '../wd-loading/wd-loading.vue'
import { createAiGenerationGuard, resolveAiBubbleInteraction, resolveAiEntityKey } from '../../common/ai-contract'
import { isH5 } from '../../common/util'
import { useCurrentLang } from '../../locale'
import { bubbleProps, type BubbleCopyPayload, type BubbleEventPayload } from './types'

const props = defineProps(bubbleProps)
const emit = defineEmits<{
  copy: [payload: BubbleCopyPayload]
  retry: [payload: BubbleEventPayload]
  longpress: [payload: BubbleEventPayload, event: unknown]
}>()

const slots = useSlots()
const lang = useCurrentLang()
const copyLabel = computed(() => (lang.value.startsWith('zh') ? '复制消息' : 'Copy message'))
const retryLabel = computed(() => (lang.value.startsWith('zh') ? '重试' : 'Retry'))
const iconSize = 'var(--wot-n-16, 16px)'
const interaction = computed(() => resolveAiBubbleInteraction(props.role, props.selectable ?? undefined))
const messageKey = computed(() => resolveAiEntityKey({ id: props.messageId }, 0))
const rawContent = computed(() => props.content ?? '')
const displayContent = computed(() => (isH5 ? rawContent.value.replace(/\\/g, '\\\\') : rawContent.value))
const hasContent = computed(() => rawContent.value.trim().length > 0)
const showLoading = computed(() => props.status === 'pending' || props.status === 'streaming')
const showStatus = computed(() => showLoading.value || props.status === 'error' || props.status === 'stopped')
const hasVisibleBody = computed(() => hasContent.value || showStatus.value)
const effectiveCopyText = computed(() => props.copyText || rawContent.value)
const showCopy = computed(() => props.copyable && !showLoading.value && effectiveCopyText.value.trim().length > 0)
const showRetry = computed(() => props.retryable && !showLoading.value)

const actionGuard = createAiGenerationGuard()
const actionVersion = ref(actionGuard.current())
let actionContext = readActionContext()

onBeforeUpdate(() => {
  const next = readActionContext()
  if (next.some((value, index) => value !== actionContext[index])) actionVersion.value = actionGuard.next()
  actionContext = next
})
onBeforeUnmount(() => actionGuard.invalidate())

type ActionButton = HTMLElement | { $el: HTMLElement } | null
const copyButton = ref<ActionButton>(null)
const retryButton = ref<ActionButton>(null)
const onCopyKeydown = useActionKeydown(copyButton, 'copy')
const onRetryKeydown = useActionKeydown(retryButton, 'retry')

const rootClass = computed(() => ['wd-bubble', `wd-bubble--${props.role}`, `wd-bubble--${props.status}`, props.customClass])
const avatarClass = computed(() => ['wd-bubble__avatar', `wd-bubble__avatar--${props.role}`])
const contentClass = computed(() => ['wd-bubble__content', `wd-bubble__content--${props.role}`])
const bodyClass = computed(() => ['wd-bubble__body', `wd-bubble__body--${props.role}`])
const statusClass = computed(() => ['wd-bubble__status', `wd-bubble__status--${props.status}`])
const actionsClass = computed(() => ['wd-bubble__actions', `wd-bubble__actions--${props.role}`])

function createPayload(): BubbleEventPayload {
  return {
    messageId: props.messageId,
    messageKey: messageKey.value,
    role: props.role,
    content: rawContent.value,
    status: props.status
  }
}

function readActionContext() {
  return [
    messageKey.value,
    props.role,
    props.status,
    rawContent.value,
    effectiveCopyText.value,
    showCopy.value,
    showRetry.value,
    interaction.value.allowLongpressMenu,
    !!slots.default,
    !!slots.actions
  ]
}

function matchesMessage(event: unknown) {
  const dataset = (event as { currentTarget?: { dataset?: { bubbleKey?: string; bubbleVersion?: string | number } } })?.currentTarget?.dataset
  return dataset?.bubbleKey === messageKey.value && String(dataset.bubbleVersion) === String(actionGuard.current())
}

function handleAction(action: 'copy' | 'retry', event: unknown) {
  if (!matchesMessage(event) || slots.actions || (!slots.default && !hasVisibleBody.value)) return
  if (action === 'copy' && showCopy.value) emit('copy', { ...createPayload(), text: effectiveCopyText.value })
  if (action === 'retry' && showRetry.value) emit('retry', createPayload())
}

function useActionKeydown(button: Ref<ActionButton>, action: 'copy' | 'retry') {
  function onKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229 || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    event.stopPropagation()
    if (!event.repeat) handleAction(action, event)
  }
  if (!isH5) return onKeydown
  watch(
    button,
    (target, _, onCleanup) => {
      if (!target) return
      const element = '$el' in target ? target.$el : target
      element.addEventListener('keydown', onKeydown)
      onCleanup(() => element.removeEventListener('keydown', onKeydown))
    },
    { flush: 'post' }
  )
}

function handleLongpress(event: unknown) {
  if (!matchesMessage(event) || !interaction.value.allowLongpressMenu || (!slots.default && !hasContent.value)) return
  emit('longpress', createPayload(), event)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

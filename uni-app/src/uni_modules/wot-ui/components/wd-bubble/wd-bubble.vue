<template>
  <view :class="rootClass" :style="customStyle" :data-role="role" :data-status="status" :data-bubble-key="messageKey">
    <view v-if="$slots.avatar" :class="avatarClass">
      <slot
        name="avatar"
        :message-id="messageId"
        :message-key="messageKey"
        :role="role"
        :content="content"
        :status="status"
        :selectable="interaction.selectable"
        :allow-longpress-menu="interaction.allowLongpressMenu"
      />
    </view>
    <view :class="contentClass">
      <view v-if="$slots.default || hasVisibleBody" :class="bodyClass" @longpress.stop="handleLongpress">
        <slot
          :message-id="messageId"
          :message-key="messageKey"
          :role="role"
          :content="content"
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
            {{ content }}
          </text>
        </slot>
        <view v-if="showStatus" :class="[statusClass, $slots.default || hasContent ? 'wd-bubble__status--attached' : '']">
          <wd-loading v-if="showLoading" type="dots" :size="16" inherit-color />
          <wd-icon v-else-if="status === 'error'" name="close-circle" :size="16" />
          <wd-icon v-else name="stop" :size="16" />
        </view>
      </view>
      <view v-if="$slots.actions || (($slots.default || hasVisibleBody) && (showCopy || showRetry))" :class="actionsClass">
        <slot
          name="actions"
          :message-id="messageId"
          :message-key="messageKey"
          :role="role"
          :content="content"
          :status="status"
          :selectable="interaction.selectable"
          :allow-longpress-menu="interaction.allowLongpressMenu"
        >
          <view
            v-if="!$slots.actions && showCopy"
            class="wd-bubble__action wd-bubble__action--copy"
            hover-class="wd-bubble__action--pressed"
            @click.stop="handleCopy"
          >
            <wd-icon name="copy" :size="16" />
          </view>
          <view
            v-if="!$slots.actions && showRetry"
            class="wd-bubble__action wd-bubble__action--retry"
            hover-class="wd-bubble__action--pressed"
            @click.stop="handleRetry"
          >
            <wd-icon name="refresh" :size="16" />
          </view>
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
import { computed } from 'vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import wdLoading from '../wd-loading/wd-loading.vue'
import { resolveAiBubbleInteraction, resolveAiEntityKey } from '../../common/ai-contract'
import { bubbleProps, type BubbleCopyPayload, type BubbleEventPayload } from './types'

const props = defineProps(bubbleProps)
const emit = defineEmits<{
  copy: [payload: BubbleCopyPayload]
  retry: [payload: BubbleEventPayload]
  longpress: [payload: BubbleEventPayload, event: unknown]
}>()

const interaction = computed(() => resolveAiBubbleInteraction(props.role, props.selectable))
const messageKey = computed(() => resolveAiEntityKey({ id: props.messageId }, 0))
const hasContent = computed(() => props.content.trim().length > 0)
const showLoading = computed(() => props.status === 'pending' || props.status === 'streaming')
const showStatus = computed(() => showLoading.value || props.status === 'error' || props.status === 'stopped')
const hasVisibleBody = computed(() => hasContent.value || showStatus.value)
const effectiveCopyText = computed(() => props.copyText || props.content)
const showCopy = computed(() => props.copyable && !showLoading.value && effectiveCopyText.value.trim().length > 0)
const showRetry = computed(() => props.retryable && !showLoading.value)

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
    content: props.content,
    status: props.status
  }
}

function handleCopy() {
  emit('copy', { ...createPayload(), text: effectiveCopyText.value })
}

function handleRetry() {
  emit('retry', createPayload())
}

function handleLongpress(event: unknown) {
  if (!interaction.value.allowLongpressMenu) return
  emit('longpress', createPayload(), event)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

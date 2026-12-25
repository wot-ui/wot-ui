<template>
  <view :class="rootClass" :style="props.customStyle" :data-role="props.role" :data-status="props.status" :data-bubble-key="messageKey">
    <view v-if="slots.avatar" :class="avatarClass" :style="avatarStyle">
      <slot
        name="avatar"
        :message-id="props.messageId"
        :message-key="messageKey"
        :role="props.role"
        :content="props.content"
        :status="props.status"
        :selectable="interaction.selectable"
        :allow-longpress-menu="interaction.allowLongpressMenu"
      />
    </view>
    <view :class="contentClass">
      <view v-if="slots.default || hasVisibleBody" :class="bodyClass" :style="bodyStyle" @longpress.stop="handleLongpress">
        <slot
          :message-id="props.messageId"
          :message-key="messageKey"
          :role="props.role"
          :content="props.content"
          :status="props.status"
          :selectable="interaction.selectable"
          :allow-longpress-menu="interaction.allowLongpressMenu"
        >
          <text
            v-if="!slots.default && hasContent"
            class="wd-bubble__text"
            :class="{ 'wd-bubble__text--selectable': interaction.selectable }"
            :style="textStyle"
            :selectable="interaction.selectable"
            :user-select="interaction.selectable"
          >
            {{ props.content }}
          </text>
        </slot>
        <view
          v-if="showStatus"
          :class="[statusClass, slots.default || hasContent ? 'wd-bubble__status--attached' : '']"
          :style="slots.default || hasContent ? gapStyle : ''"
        >
          <wd-loading v-if="showLoading" type="dots" :size="iconSize" :color="loadingColor" />
          <wd-icon v-else-if="props.status === 'error'" name="close-circle" :size="iconSize" :color="dangerColor" />
          <wd-icon v-else name="stop" :size="iconSize" :color="secondaryColor" />
        </view>
      </view>
      <view v-if="slots.actions || ((slots.default || hasVisibleBody) && (showCopy || showRetry))" :class="actionsClass" :style="gapStyle">
        <slot
          name="actions"
          :message-id="props.messageId"
          :message-key="messageKey"
          :role="props.role"
          :content="props.content"
          :status="props.status"
          :selectable="interaction.selectable"
          :allow-longpress-menu="interaction.allowLongpressMenu"
        >
          <view
            v-if="!slots.actions && showCopy"
            class="wd-bubble__action wd-bubble__action--copy"
            :style="actionStyle"
            hover-class="wd-bubble__action--pressed"
            @click.stop="handleCopy"
          >
            <wd-icon name="copy" :size="iconSize" :color="secondaryColor" />
          </view>
          <view
            v-if="!slots.actions && showRetry"
            class="wd-bubble__action wd-bubble__action--retry"
            :style="actionStyle"
            hover-class="wd-bubble__action--pressed"
            @click.stop="handleRetry"
          >
            <wd-icon name="refresh" :size="iconSize" :color="secondaryColor" />
          </view>
        </slot>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import { resolveAiBubbleInteraction, resolveAiEntityKey, WOT_AI_DESIGN_TOKEN_MAP } from '../../common/ai-contract'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { bubbleProps, type BubbleCopyPayload, type BubbleEventPayload } from './types'

defineOptions({
  name: 'wd-bubble',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(bubbleProps)
const emit = defineEmits<{
  copy: [payload: BubbleCopyPayload]
  retry: [payload: BubbleEventPayload]
  longpress: [payload: BubbleEventPayload, event: unknown]
}>()

const slots = useSlots()
const { tokens } = useGlobalConfig()

const interaction = computed(() => resolveAiBubbleInteraction(props.role, props.selectable))
const messageKey = computed(() => resolveAiEntityKey({ id: props.messageId }, 0))
const hasContent = computed(() => props.content.trim().length > 0)
const showLoading = computed(() => props.status === 'pending' || props.status === 'streaming')
const showStatus = computed(() => showLoading.value || props.status === 'error' || props.status === 'stopped')
const hasVisibleBody = computed(() => hasContent.value || showStatus.value)
const effectiveCopyText = computed(() => props.copyText || props.content)
const showCopy = computed(() => props.copyable && !showLoading.value && effectiveCopyText.value.trim().length > 0)
const showRetry = computed(() => props.retryable && !showLoading.value)

const secondaryColor = computed(() => tokens.value[WOT_AI_DESIGN_TOKEN_MAP.textSecondary])
const dangerColor = computed(() => tokens.value[WOT_AI_DESIGN_TOKEN_MAP.danger])
const loadingColor = computed(() => tokens.value[WOT_AI_DESIGN_TOKEN_MAP.accent])
const iconSize = computed(() => tokens.value['n-16'])

const rootClass = computed(() => ['wd-bubble', `wd-bubble--${props.role}`, `wd-bubble--${props.status}`, props.customClass])
const avatarClass = computed(() => ['wd-bubble__avatar', `wd-bubble__avatar--${props.role}`])
const contentClass = computed(() => ['wd-bubble__content', `wd-bubble__content--${props.role}`])
const bodyClass = computed(() => ['wd-bubble__body', `wd-bubble__body--${props.role}`])
const statusClass = computed(() => ['wd-bubble__status', `wd-bubble__status--${props.status}`])
const actionsClass = computed(() => ['wd-bubble__actions', `wd-bubble__actions--${props.role}`])

const avatarStyle = computed(() =>
  styleToString(props.role === 'user' ? { 'margin-left': tokens.value['spacing-tight'] } : { 'margin-right': tokens.value['spacing-tight'] })
)
const gapStyle = computed(() => styleToString({ 'margin-top': tokens.value['n-4'] }))
const actionStyle = computed(() =>
  styleToString({
    width: tokens.value['n-32'],
    height: tokens.value['n-32'],
    'border-radius': tokens.value[WOT_AI_DESIGN_TOKEN_MAP.radiusFull]
  })
)

const textStyle = computed(() => {
  const system = props.role === 'system'
  return styleToString({
    color: system ? secondaryColor.value : tokens.value[WOT_AI_DESIGN_TOKEN_MAP.textMain],
    'font-size': tokens.value[system ? 'typography-body-size-main' : WOT_AI_DESIGN_TOKEN_MAP.bodyFontSize],
    'line-height': tokens.value[system ? 'typography-body-line-height-size-main' : WOT_AI_DESIGN_TOKEN_MAP.bodyLineHeight],
    'text-align': system ? 'center' : 'left'
  })
})

const bodyStyle = computed(() => {
  const assistant = props.role === 'assistant'
  const system = props.role === 'system'
  const vertical = assistant ? '0px' : tokens.value[system ? 'spacing-tight' : 'padding-main']
  const horizontal = assistant ? '0px' : tokens.value[system ? 'padding-loose' : 'padding-extra-loose']
  const surface = styleToString({
    'background-color': assistant ? 'transparent' : tokens.value[WOT_AI_DESIGN_TOKEN_MAP.userBubbleBg],
    'border-radius': assistant ? '0px' : tokens.value[system ? WOT_AI_DESIGN_TOKEN_MAP.radiusMd : WOT_AI_DESIGN_TOKEN_MAP.radiusXl],
    'padding-top': vertical,
    'padding-bottom': vertical,
    'padding-left': horizontal,
    'padding-right': horizontal
  })
  return textStyle.value + surface
})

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

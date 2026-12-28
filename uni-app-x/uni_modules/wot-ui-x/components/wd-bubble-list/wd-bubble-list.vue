<template>
  <view class="wd-bubble-list" :class="props.customClass" :style="rootStyle">
    <scroll-view
      ref="viewportRef"
      :id="viewportId"
      class="wd-bubble-list__viewport"
      direction="vertical"
      :scroll-top="target"
      :scroll-with-animation="false"
      @touchmove="noteGesture"
      @scroll="handleScroll"
      @scrolltoupper="emit('reach-top')"
      @wheel="noteGesture"
    >
      <view :id="contentId" ref="contentRef">
        <view v-for="(item, index) in props.items" :key="keys[index]" class="wd-bubble-list__item" :class="itemClass">
          <slot :item="item" :index="index" :refresh-layout="refreshLayout" />
        </view>
        <slot v-if="!props.items.length" name="empty" />
      </view>
    </scroll-view>
    <view v-if="!following" class="wd-bubble-list__bottom">
      <slot name="back-to-bottom" :unread-count="unreadCount" :scroll-to-bottom="scrollToBottom">
        <wd-button size="small" round @click="scrollToBottom">{{ props.backToBottomText }}{{ unreadCount ? ` (${unreadCount})` : '' }}</wd-button>
      </slot>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { addUnit } from '../../common/props'
import WdButton from '../wd-button/wd-button.vue'
import { bubbleListProps, type BubbleListExpose, type BubbleListFollowState } from './types'
import { useBubbleList } from './use-bubble-list'

defineOptions({ name: 'wd-bubble-list', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(bubbleListProps)
const emit = defineEmits<{
  (event: 'follow-change', state: BubbleListFollowState): void
  (event: 'reach-top'): void
}>()
const rootStyle = computed(() => `height:${addUnit(props.height)};${props.customStyle}`)
const {
  viewportId,
  contentId,
  viewportRef,
  contentRef,
  keys,
  itemClass,
  following,
  unreadCount,
  target,
  noteGesture,
  handleScroll,
  refreshLayout,
  scrollToBottom
} = useBubbleList(props, (state) => emit('follow-change', state))

defineExpose<BubbleListExpose>({ refreshLayout, scrollToBottom })
</script>

<style lang="scss">
@use './index.scss';
</style>

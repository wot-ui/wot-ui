<template>
  <view
    role="list"
    :aria-disabled="props.disabled ? 'true' : undefined"
    :class="[
      'wd-sortable',
      props.disabled ? 'is-disabled' : '',
      isDragging ? 'is-dragging' : '',
      props.handle ? 'is-handle' : '',
      !props.disabled && !props.handle && !props.longpress ? 'is-immediate' : '',
      props.customClass
    ]"
    :style="rootStyle"
  >
    <view
      v-for="entry in entries"
      :key="getItemLoopKey(entry)"
      role="listitem"
      :aria-disabled="props.disabled ? 'true' : undefined"
      :tabindex="!props.disabled && !props.handle ? 0 : undefined"
      :class="[
        'wd-sortable__item',
        activeIndex === entry.index ? 'is-dragging' : '',
        props.disabled ? 'is-disabled' : '',
        !props.disabled && !props.handle && !props.longpress ? 'is-draggable' : ''
      ]"
      :style="getItemStyle(entry.index)"
      :data-sortable-key="String(entry.rawKey)"
      :data-sortable-index="entry.index"
      @touchstart="(e: any) => handleItemTouchStart(entry.index, e)"
      @touchmove="handleItemTouchMove"
      @touchend="handleItemTouchEnd"
      @touchcancel="handleItemTouchCancel"
      @mousedown="(e: any) => handleItemMouseDown(entry.index, e)"
      @keydown="(e: any) => handleItemKeyDown(entry.index, e)"
      @click="handleItemClick(entry)"
    >
      <view class="wd-sortable__content">
        <slot
          name="item"
          :item="entry.item"
          :index="entry.index"
          :visual-index="getVisualIndex(entry.index)"
          :dragging="activeIndex === entry.index"
          :disabled="props.disabled"
        >
          <text class="wd-sortable__label">{{ resolveSortableItemLabel(entry.item, entry.rawKey) }}</text>
        </slot>
      </view>

      <view
        v-if="props.handle && !props.disabled"
        role="button"
        aria-label="拖动排序"
        tabindex="0"
        class="wd-sortable__handle"
        @touchstart.stop="(e: any) => handleHandleTouchStart(entry.index, e)"
        @touchmove.stop.prevent="handleHandleTouchMove"
        @touchend.stop="handleHandleTouchEnd"
        @touchcancel.stop="handleHandleTouchCancel"
        @mousedown.stop="(e: any) => handleHandleMouseDown(entry.index, e)"
        @keydown.stop="(e: any) => handleHandleKeyDown(entry.index, e)"
        @click.stop="handleHandleClick"
      >
        <slot
          name="handle"
          :item="entry.item"
          :index="entry.index"
          :visual-index="getVisualIndex(entry.index)"
          :dragging="activeIndex === entry.index"
          :disabled="props.disabled"
        >
          <view class="wd-sortable__handle-grip">
            <view class="wd-sortable__handle-bar"></view>
            <view class="wd-sortable__handle-bar"></view>
            <view class="wd-sortable__handle-bar"></view>
          </view>
        </slot>
      </view>

      <view v-else-if="props.handle" role="button" aria-label="拖动排序" aria-disabled="true" class="wd-sortable__handle is-disabled">
        <slot
          name="handle"
          :item="entry.item"
          :index="entry.index"
          :visual-index="getVisualIndex(entry.index)"
          :dragging="false"
          :disabled="props.disabled"
        >
          <view class="wd-sortable__handle-grip">
            <view class="wd-sortable__handle-bar"></view>
            <view class="wd-sortable__handle-bar"></view>
            <view class="wd-sortable__handle-bar"></view>
          </view>
        </slot>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-sortable',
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
import { computed, type CSSProperties } from 'vue'
import { objToStyle } from '../../common/util'
import { resolveSortableItemLabel } from './engine'
import {
  sortableProps,
  type SortableCancelPayload,
  type SortableChangePayload,
  type SortableDragEndPayload,
  type SortableDragMovePayload,
  type SortableDragStartPayload,
  type SortableEntry,
  type SortableExpose,
  type SortableItem,
  type SortableItemClickPayload
} from './types'
import { useSortable } from './use-sortable'

const props = defineProps(sortableProps)

const emit = defineEmits<{
  'update:modelValue': [value: SortableItem[]]
  change: [payload: SortableChangePayload]
  'drag-start': [payload: SortableDragStartPayload]
  'drag-move': [payload: SortableDragMovePayload]
  'drag-end': [payload: SortableDragEndPayload]
  cancel: [payload: SortableCancelPayload]
  'item-click': [payload: SortableItemClickPayload]
}>()

const {
  entries,
  itemHeight,
  animationDuration,
  containerHeight,
  activeIndex,
  isDragging,
  getVisualIndex,
  getItemY,
  cancel,
  handleItemTouchStart,
  handleItemTouchMove,
  handleItemTouchEnd,
  handleItemTouchCancel,
  handleItemMouseDown,
  handleHandleTouchStart,
  handleHandleTouchMove,
  handleHandleTouchEnd,
  handleHandleTouchCancel,
  handleHandleMouseDown,
  handleHandleClick,
  handleItemClick,
  handleItemKeyDown,
  handleHandleKeyDown
} = useSortable(props, {
  updateModelValue: (value) => emit('update:modelValue', value),
  change: (payload) => emit('change', payload),
  dragStart: (payload) => emit('drag-start', payload),
  dragMove: (payload) => emit('drag-move', payload),
  dragEnd: (payload) => emit('drag-end', payload),
  cancel: (payload) => emit('cancel', payload),
  itemClick: (payload) => emit('item-click', payload)
})

const rootStyle = computed(() => {
  const style: CSSProperties = {
    height: `${containerHeight.value}px`
  }
  return `${objToStyle(style)}${props.customStyle}`
})

function getItemLoopKey(entry: SortableEntry): string | number {
  let key: string | number = entry.renderKey
  // #ifdef MP
  // 小程序端 uni-mp-vue 按数组下标 diff setData 且作用域插槽按循环下标绑定，wx:key 需与槽位下标对齐，避免重排后节点样式与插槽错位
  key = entry.index
  // #endif
  return key
}

function getItemStyle(index: number) {
  const active = activeIndex.value === index
  const y = getItemY(index)
  const duration = animationDuration.value
  const style: CSSProperties = {
    height: `${itemHeight.value}px`,
    transform: `translate3d(0, ${y}px, 0)`,
    transition: active || !isDragging.value || duration === 0 ? 'none' : `transform ${duration}ms ease`,
    zIndex: active ? props.zIndex : 1
  }
  return objToStyle(style)
}

defineExpose<SortableExpose>({
  cancel
})
</script>

<style lang="scss">
@use './index.scss';
</style>

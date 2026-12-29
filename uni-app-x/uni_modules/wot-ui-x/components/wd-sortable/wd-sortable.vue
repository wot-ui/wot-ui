<template>
  <view
    :class="['wd-sortable', props.disabled ? 'wd-sortable--disabled' : '', isDragging ? 'wd-sortable--dragging' : '', props.customClass]"
    :style="rootStyle"
  >
    <view
      v-for="entry in entries"
      :key="getItemLoopKey(entry)"
      :class="[
        'wd-sortable__item',
        activeIndex === entry.index ? 'wd-sortable__item--dragging' : '',
        props.disabled ? 'wd-sortable__item--disabled' : '',
        !props.disabled && !props.handle && !props.longpress ? 'wd-sortable__item--draggable' : ''
      ]"
      :style="getItemStyle(entry.index)"
      :data-sortable-key="String(entry.rawKey)"
      :data-sortable-index="entry.index"
      @touchstart="(e: any) => handleItemTouchStart(entry.index, e)"
      @touchmove="handleItemTouchMove"
      @touchend="handleItemTouchEnd"
      @touchcancel="handleItemTouchCancel"
      @mousedown="(e: any) => handleItemMouseDown(entry.index, e)"
      @click="handleItemClick(entry)"
    >
      <view class="wd-sortable__content">
        <!-- #ifdef MP-ALIPAY -->
        <!-- 支付宝原生 slot 的后备节点重排后仍显示旧值，默认文本直接绑定当前行。 -->
        <text v-if="!slots.item" class="wd-sortable__label" :style="labelStyle">{{ resolveSortableItemLabel(entry.item, entry.rawKey) }}</text>
        <template v-else>
          <!-- #endif -->
          <slot
            name="item"
            :item="entry.item"
            :index="entry.index"
            :visual-index="getVisualIndex(entry.index)"
            :dragging="activeIndex === entry.index"
            :disabled="props.disabled"
          >
            <text class="wd-sortable__label" :style="labelStyle">{{ resolveSortableItemLabel(entry.item, entry.rawKey) }}</text>
          </slot>
          <!-- #ifdef MP-ALIPAY -->
          <text
            v-if="typeof slots.item === 'boolean' && resolveSortableItemLabel(entry.item, entry.rawKey).length > 0"
            class="wd-sortable__label wd-sortable__fallback"
            :style="labelStyle"
          >
            {{ resolveSortableItemLabel(entry.item, entry.rawKey) }}
          </text>
        </template>
        <!-- #endif -->
      </view>

      <view
        v-if="props.handle && !props.disabled"
        :class="['wd-sortable__handle', activeIndex === entry.index ? 'wd-sortable__handle--dragging' : '']"
        :style="handleStyle"
        @touchstart.stop="(e: any) => handleHandleTouchStart(entry.index, e)"
        @touchmove.stop.prevent="handleHandleTouchMove"
        @touchend.stop="handleHandleTouchEnd"
        @touchcancel.stop="handleHandleTouchCancel"
        @mousedown.stop="(e: any) => handleHandleMouseDown(entry.index, e)"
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
            <view class="wd-sortable__handle-bar" :style="getHandleBarStyle(activeIndex === entry.index)" />
            <view class="wd-sortable__handle-bar" :style="getHandleBarStyle(activeIndex === entry.index)" />
            <view class="wd-sortable__handle-bar" :style="getHandleBarStyle(activeIndex === entry.index)" />
          </view>
        </slot>
      </view>

      <view v-else-if="props.handle" class="wd-sortable__handle wd-sortable__handle--disabled" :style="handleStyle">
        <slot
          name="handle"
          :item="entry.item"
          :index="entry.index"
          :visual-index="getVisualIndex(entry.index)"
          :dragging="false"
          :disabled="props.disabled"
        >
          <view class="wd-sortable__handle-grip">
            <view class="wd-sortable__handle-bar" :style="getHandleBarStyle(false)" />
            <view class="wd-sortable__handle-bar" :style="getHandleBarStyle(false)" />
            <view class="wd-sortable__handle-bar" :style="getHandleBarStyle(false)" />
          </view>
        </slot>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
// #ifdef MP-ALIPAY
import { useSlots } from 'vue'
// #endif
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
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

defineOptions({
  name: 'wd-sortable',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(sortableProps)
// #ifdef MP-ALIPAY
const slots = useSlots()
// #endif

const emit = defineEmits<{
  'update:modelValue': [value: SortableItem[]]
  change: [payload: SortableChangePayload]
  'drag-start': [payload: SortableDragStartPayload]
  'drag-move': [payload: SortableDragMovePayload]
  'drag-end': [payload: SortableDragEndPayload]
  cancel: [payload: SortableCancelPayload]
  'item-click': [payload: SortableItemClickPayload]
}>()

const { tokens } = useGlobalConfig()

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
  handleItemClick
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
  const style: Record<string, string> = {
    height: `${containerHeight.value}px`
  }
  if (props.disabled) {
    style.opacity = tokens.value['opacity-disabled'] || '0.4'
  }
  return styleToString(style) + props.customStyle
})

const labelStyle = computed(() =>
  styleToString({
    color: tokens.value['text-main'] || '#1D1F29FF',
    'font-size': tokens.value['typography-body-size-main'] || '14px'
  })
)

const handleStyle = computed(() =>
  styleToString({
    width: tokens.value['n-40'] || '40px'
  })
)

function getHandleBarStyle(active: boolean) {
  const color = active ? tokens.value['primary-6'] || '#1C64FDFF' : tokens.value['icon-auxiliary'] || '#868A9CFF'
  return styleToString({
    'background-color': color
  })
}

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
  const bg = tokens.value['filled-oppo'] || '#FFFFFFFF'
  const borderColor = active ? tokens.value['primary-6'] || '#1C64FDFF' : tokens.value['border-light'] || '#EFF0F3FF'
  const radius = tokens.value['radius-main'] || '4px'
  const paddingX = tokens.value['padding-extra-loose'] || '16px'
  const style: Record<string, string> = {
    height: `${itemHeight.value}px`,
    'padding-left': paddingX,
    'padding-right': paddingX,
    'background-color': bg,
    'border-color': borderColor,
    'border-radius': radius,
    transform: `translateY(${y}px)`,
    'transition-property': 'transform',
    'transition-duration': active || !isDragging.value || duration === 0 ? '0ms' : `${duration}ms`,
    'transition-timing-function': 'ease',
    'z-index': String(active ? props.zIndex : 1)
  }
  if (active) {
    style['box-shadow'] = `0px 6px 16px ${tokens.value['opac-4_15'] || '#00000026'}`
  }
  return styleToString(style)
}

defineExpose<SortableExpose>({
  cancel
})
</script>

<style lang="scss">
@use './index.scss';

/* #ifdef MP-ALIPAY */
.wd-sortable__label {
  width: 100%;
}

// 小程序插槽标记只表示是否声明。行内 v-if 为假时，编译器仍生成空的插槽容器。
.wd-sortable__fallback {
  display: none;
}

.wd-sortable__content:has(> :not(.wd-sortable__fallback):empty) > .wd-sortable__fallback {
  display: block;
}
/* #endif */
</style>

<template>
  <view :class="['wd-cell-group', border ? 'is-border' : '', customClass, insert ? 'wd-cell-group--insert' : '']" :style="rootStyle">
    <view v-if="title || value || $slots.title || $slots.value" class="wd-cell-group__title" :style="innerStyle">
      <!--左侧标题-->
      <view class="wd-cell-group__left">
        <text v-if="!$slots.title">{{ title }}</text>
        <slot v-else name="title"></slot>
      </view>
      <!--右侧标题-->
      <view class="wd-cell-group__right">
        <text v-if="!$slots.value">{{ value }}</text>
        <slot v-else name="value"></slot>
      </view>
    </view>
    <view class="wd-cell-group__body" :style="innerStyle">
      <slot></slot>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-cell-group',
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
import { useChildren } from '../../composables/useChildren'
import { CELL_GROUP_KEY, cellGroupProps } from './types'

const props = defineProps(cellGroupProps)

const rootStyle = computed(() => (props.bgColor ? `background-color:${props.bgColor};` : '') + props.customStyle)
// 标题和内容容器默认各自绘制主题背景，显式传色时只在根节点绘制一次。
const innerStyle = computed(() => (props.bgColor ? 'background: transparent;' : ''))

const { linkChildren } = useChildren(CELL_GROUP_KEY)

// 向子组件提供共享属性
linkChildren({ props })
</script>

<style lang="scss">
@use './index.scss';
</style>

<template>
  <view :class="[rootClass, props.customClass]" :style="rootStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { computed, inject, watch } from 'vue'
import { styleToString } from '../../common/props'
import { rowKey } from '../wd-row/types'
import { colProps } from './types'

// Col 必须作为 Row 的直接 flex 子项参与宽度分配，因此同样去掉小程序宿主节点。
defineOptions({ name: 'wd-col', styleIsolation: 'isolated', externalClasses: ['custom-class'], options: { virtualHost: true } })
const props = defineProps(colProps)

// 取最近 Row 的 gutter；脱离 Row 时按 0 处理，不报错也不注册成员。
const row = inject(rowKey, null)

const rootClass = 'wd-col'

const rootStyle = computed(() => {
  const gutter = row ? row.gutter.value : 0
  const style: Record<string, string> = {}

  if (gutter > 0) {
    const padding = `${gutter / 2}px`
    style['padding-left'] = padding
    style['padding-right'] = padding
    // 保留旧库让 gutter 留白透明、不铺满列背景的视觉意图。
    style['background-clip'] = 'content-box'
  }

  if (props.span > 0 && props.span < 24) {
    style['width'] = `${(props.span / 24) * 100}%`
  } else if (props.span === 24) {
    style['width'] = '100%'
  }

  if (props.offset > 0) {
    style['margin-left'] = `${(props.offset / 24) * 100}%`
  }

  // 自定义样式最后拼接，保留对内部样式的覆盖优先级。
  return `${styleToString(style)}${props.customStyle}`
})

// 与旧库一致：非 immediate watch，挂载时不告警，只在 span/offset 变化后告警。
watch([() => props.span, () => props.offset], () => {
  if (props.span < 0 || props.offset < 0) {
    console.error('[wot-ui-x] warning(wd-col): attribute span/offset must be greater than or equal to 0')
  }
})
</script>

<style lang="scss">
@use './index.scss';
</style>

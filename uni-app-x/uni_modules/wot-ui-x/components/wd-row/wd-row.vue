<template>
  <view :class="[rootClass, props.customClass]" :style="rootStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue'
import { addUnit, styleToString } from '../../common/props'
import { rowKey, rowProps, type RowAlign, type RowJustify } from './types'

// 旧版用 virtualHost 去掉小程序宿主节点，保证 Row 的实际根节点直接参与父级布局。
defineOptions({ name: 'wd-row', styleIsolation: 'isolated', externalClasses: ['custom-class'], options: { virtualHost: true } })
const props = defineProps(rowProps)

/** 主轴映射：start 不写内联样式，由类样式提供等效的 flex-start。 */
const justifyMap: Record<RowJustify, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  'space-between': 'space-between',
  'space-around': 'space-around',
  'space-evenly': 'space-evenly'
}

/** 交叉轴映射：top 不写内联样式，保留旧库未声明 align-items 时的 stretch。 */
const alignMap: Record<RowAlign, string> = {
  top: 'flex-start',
  middle: 'center',
  bottom: 'flex-end'
}

const gutter = computed(() => props.gutter)
// 只提供最近父级的 gutter，不注册子项集合，也不参与排序。
provide(rowKey, { gutter })

const rootClass = 'wd-row'

const rootStyle = computed(() => {
  const style: Record<string, string> = {}

  if (props.gutter < 0) {
    console.error('[wot-ui-x] warning(wd-row): attribute gutter must be greater than or equal to 0')
  } else if (props.gutter) {
    style['margin-left'] = addUnit(-props.gutter / 2)
    style['margin-right'] = addUnit(-props.gutter / 2)
  }

  if (props.justify && props.justify !== 'start') {
    style['justify-content'] = justifyMap[props.justify] || props.justify
  }

  if (props.align && props.align !== 'top') {
    style['align-items'] = alignMap[props.align] || props.align
  }

  // 自定义样式最后拼接，保留对内部样式的覆盖优先级。
  return `${styleToString(style)}${props.customStyle}`
})
</script>

<style lang="scss">
@use './index.scss';
</style>

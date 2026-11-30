<template>
  <view :class="[rootClass, props.customClass]" :style="rootStyle" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { gapProps } from './types'
import { addUnit, styleToString } from '../../common/props'

defineOptions({ name: 'wd-gap', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(gapProps)

const rootClass = computed(() => {
  const classes = ['wd-gap']
  if (props.safeAreaBottom) classes.push('wd-gap--safe')
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (props.bgColor !== undefined && props.bgColor !== null) {
    style['background'] = props.bgColor
  }
  if (props.height !== undefined && props.height !== null) {
    style['height'] = addUnit(props.height)
  }
  return `${styleToString(style)}${props.customStyle}`
})
</script>

<style lang="scss">
@use './index.scss';
</style>

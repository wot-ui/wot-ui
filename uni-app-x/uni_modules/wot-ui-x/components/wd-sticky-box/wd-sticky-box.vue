<template>
  <view :id="boxId" :class="['wd-sticky-box', props.customClass]" :style="props.customStyle">
    <slot />
  </view>
</template>
<script setup lang="ts">
import { getCurrentInstance, provide, onBeforeUnmount } from 'vue'
import { STICKY_BOX_KEY, stickyBoxProps } from './types'
import { createStickyId, createStickyMeasure } from './measure'
defineOptions({ name: 'wd-sticky-box', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(stickyBoxProps)
const scope = getCurrentInstance()?.proxy
const measurement = createStickyMeasure(scope)
onBeforeUnmount(measurement.dispose)
const boxId = createStickyId('sticky-box')
provide(STICKY_BOX_KEY, { read: () => measurement.read('#' + boxId) })
</script>
<style lang="scss">
@use './index.scss';
</style>

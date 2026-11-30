<script setup lang="ts">
import { useSwiperTrack } from '../../uni_modules/wot-ui-x/components/wd-swiper/track'
const props = withDefaults(
  defineProps<{
    total: number
    multiple: number
    current: number
    vertical: boolean
    loop: boolean
    width: number
    height: number
    before?: number
    after?: number
    duration?: number
    autoplay?: boolean
    interval?: number
    easing?: string
    active?: boolean
  }>(),
  { before: 0, after: 0, duration: 180, autoplay: false, interval: 5000, easing: 'default', active: true }
)
const emit = defineEmits(['change', 'animationfinish'])
const { mediaRange, laneStyle, itemStyle, touchStart, touchMove, touchEnd, touchCancel, move, read } = useSwiperTrack(props, (type, detail) =>
  emit(type, detail)
)
defineExpose({ move, read, itemStyle, getMediaRange: () => mediaRange.value })
</script>
<template>
  <view
    id="track"
    :style="`position:relative;overflow:hidden;width:${props.width}px;height:${props.height}px;`"
    @touchstart="touchStart"
    @touchmove="touchMove"
    @touchend="touchEnd"
    @touchcancel="touchCancel"
  >
    <view :style="laneStyle">
      <view v-for="index in props.total" :key="index - 1" :id="'item-' + (index - 1)" class="native-item" :style="itemStyle(index - 1)">
        <slot :index="index - 1" />
      </view>
    </view>
  </view>
</template>

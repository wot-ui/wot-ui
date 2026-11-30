<template>
  <!-- #ifdef APP-HARMONY || APP-ANDROID -->
  <view
    :id="trackId"
    ref="trackElement"
    class="wd-image-preview__native-swiper"
    style="position: relative; overflow: hidden"
    @touchstart="track.touchStart"
    @touchmove="track.touchMove"
    @touchend="track.touchEnd"
    @touchcancel="track.touchCancel"
  >
    <view class="wd-image-preview__lane" :style="'transform:' + track.laneTransform.value + ';'">
      <view v-for="(item, index) in props.images" :key="index" :style="track.itemStyle(index)">
        <image
          v-if="loadedMedia.has(mediaKeys[index])"
          class="wd-image-preview__image"
          :src="item"
          mode="aspectFit"
          @touchstart="emit('touchstart', $event)"
          @touchmove="emit('touchmove', $event)"
          @click="handleImageClick($event, index)"
          @longpress="emit('image-longpress', item)"
        />
      </view>
    </view>
  </view>
  <!-- #endif -->
  <!-- #ifndef APP-HARMONY || APP-ANDROID -->
  <swiper
    class="wd-image-preview__native-swiper"
    :current="props.current"
    :autoplay="false"
    :circular="props.loop"
    @change="emit('change', $event.detail)"
  >
    <swiper-item v-for="(item, index) in props.images" :key="index">
      <image
        v-if="loadedMedia.has(mediaKeys[index])"
        class="wd-image-preview__image"
        :src="item"
        mode="aspectFit"
        @touchstart="emit('touchstart', $event)"
        @touchmove="emit('touchmove', $event)"
        @click.stop="emit('image-click', index)"
        @longpress="emit('image-longpress', item)"
      />
    </swiper-item>
  </swiper>
  <!-- #endif -->
</template>
<script setup lang="ts">
import { computed } from 'vue'
// #ifdef APP-HARMONY || APP-ANDROID
import { ref, shallowRef, getCurrentInstance, onMounted, onBeforeUnmount } from 'vue'
import { useSwiperTrack } from '../wd-swiper/track'
import { createSwiperId } from '../wd-swiper/id'
import { createTrackResizeObserver } from '../wd-swiper/track-observer'
import { useSwiperPageLifecycle } from '../wd-swiper/page-lifecycle'
import { createResizeMonitor, readResizeRect } from '../wd-resize/measure'
import type { PublicResizeObserver } from '../wd-resize/observer'
// #endif
import { useMediaWindow } from '../../composables/use-media-window'
// 图库内容在独立组件中一同挂载，避免 Vapor 外移内容的插槽节点复用。
const props = defineProps<{ images: string[]; current: number; loop: boolean; lazyLoad?: boolean }>()
const mediaKeys = computed(() => props.images.map((src, index) => `${index}:${src}`))
const loadedMedia = useMediaWindow(
  () => mediaKeys.value,
  () => props.current,
  () => 1,
  () => props.loop,
  () => {
    // 先挂载全部图片，避免远跳开始后才创建途经图片产生局部空白。
    let enabled = false
    // #ifndef APP-ANDROID || APP-IOS
    enabled = !!props.lazyLoad
    // #endif
    return enabled
  },
  // #ifdef APP-HARMONY || APP-ANDROID
  () => track.mediaRange.value
  // #endif
)
type TouchEvent = { touches?: ArrayLike<{ clientX: number; clientY: number }> }
const emit = defineEmits<{
  change: [value: { current: number; source?: string }]
  touchstart: [event: TouchEvent]
  touchmove: [event: TouchEvent]
  'image-click': [index: number]
  'image-longpress': [image: string]
}>()

// #ifdef APP-HARMONY || APP-ANDROID
function handleImageClick(event: { stopPropagation: () => void }, index: number) {
  event.stopPropagation()
  emit('image-click', index)
}
const scope = getCurrentInstance()?.proxy ?? undefined
const trackId = `wd-image-preview-track-${createSwiperId()}`
const trackElement = ref<unknown>(null),
  // 原生测量一次提交宽高，避免同步轨道监听重复更新。
  dimensions = shallowRef({ width: 0, height: 0 }),
  visible = ref(true)
let disposed = false,
  mounted = false,
  observer: PublicResizeObserver | null = null,
  retry: ReturnType<typeof setTimeout> | undefined,
  attempts = 0
const track = useSwiperTrack(
  {
    get total() {
      return props.images.length
    },
    multiple: 1,
    // #ifdef APP-HARMONY
    relativeLayout: true,
    // #endif
    get current() {
      return props.current
    },
    vertical: false,
    get loop() {
      return props.loop
    },
    get width() {
      return dimensions.value.width
    },
    get height() {
      return dimensions.value.height
    },
    before: 0,
    after: 0,
    duration: 500,
    autoplay: false,
    interval: 5000,
    easing: 'default',
    get active() {
      return visible.value && dimensions.value.width > 0 && dimensions.value.height > 0
    }
  },
  (type, detail) => {
    if (type === 'change') emit('change', detail)
  }
)
const monitor = createResizeMonitor({
  read: (done) => readResizeRect(scope, trackId, done),
  onMeasure: (rect) => {
    if (dimensions.value.width !== rect.width || dimensions.value.height !== rect.height) {
      dimensions.value = { width: rect.width, height: rect.height }
    }
  }
})
// 页面 onShow 可能早于组件挂载；挂载后再发起首次查询。
function measure() {
  if (mounted && !disposed && visible.value) void monitor.request()
}
function observe() {
  if (!mounted || disposed || !visible.value || observer) return
  observer = createTrackResizeObserver(trackElement.value, measure, trackId)
  if (!observer && attempts++ < 5) retry = setTimeout(observe, 80)
}
onMounted(() => {
  mounted = true
  measure()
  observe()
})
useSwiperPageLifecycle(
  () => {
    visible.value = true
    measure()
    observe()
  },
  () => {
    visible.value = false
    monitor.cancel()
    observer?.disconnect()
    observer = null
    if (retry !== undefined) clearTimeout(retry)
  }
)
onBeforeUnmount(() => {
  mounted = false
  disposed = true
  monitor.dispose()
  observer?.disconnect()
  observer = null
  if (retry !== undefined) clearTimeout(retry)
})
// #endif
</script>
<style lang="scss">
@use '../../styles/bem' as *;

@include b(image-preview) {
  @include e(lane) {
    position: absolute;
    overflow: visible;
    left: 0px;
    top: 0px;
    width: 100%;
    height: 100%;
  }
  @include e(native-swiper) {
    width: 100%;
    height: 100%;
  }
  @include e(image) {
    width: 100%;
    height: 100%;
  }
}
</style>

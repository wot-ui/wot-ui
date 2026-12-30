<template>
  <wd-root-portal v-if="show && active" :root-portal="props.rootPortal" :z-index="options.zIndex" @ready="handleReady" @error="handleError">
    <wd-overlay
      :show="show"
      :z-index="options.zIndex"
      :duration="0"
      :custom-class="'wd-image-preview ' + props.customClass"
      :custom-style="rootStyle"
      @click="handleBackground"
    >
      <!-- #ifdef APP -->
      <preview-gallery
        v-if="ready"
        :images="images"
        :current="current"
        :loop="options.loop"
        :lazy-load="options.lazyLoad"
        @change="handleChange"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @image-click="handleClick"
        @image-longpress="handleLongPress"
      />
      <!-- #endif -->
      <!-- #ifndef APP -->
      <wd-swiper
        custom-style="width:100%;height:100%;"
        v-if="ready"
        :list="images"
        :current="current"
        :autoplay="false"
        :lazy-load="options.lazyLoad"
        :loop="options.loop"
        height="100%"
        :indicator="false"
        @change="handleChange"
      >
        <template #default="{ item, index, loaded }">
          <template v-if="loaded">
            <!-- #ifdef MP-WEIXIN -->
            <image
              class="wd-image-preview__image"
              :src="getImageUrl(item)"
              mode="aspectFit"
              :show-menu-by-longpress="options.showMenuByLongpress"
              @touchstart="handleTouchStart"
              @touchmove="handleTouchMove"
              @click.stop="handleClick(index)"
              @longpress="handleLongPress(getImageUrl(item))"
            />
            <!-- #endif -->
            <!-- #ifndef MP-WEIXIN -->
            <!-- #ifndef H5 -->
            <image
              class="wd-image-preview__image"
              :src="getImageUrl(item)"
              mode="aspectFit"
              @touchstart="handleTouchStart"
              @touchmove="handleTouchMove"
              @click.stop="handleClick(index)"
              @longpress="handleLongPress(getImageUrl(item))"
            />
            <!-- #endif -->
            <!-- #endif -->
            <!-- #ifdef H5 -->
            <image
              class="wd-image-preview__image"
              :src="getImageUrl(item)"
              mode="aspectFit"
              @touchstart="handleTouchStart"
              @touchmove="handleTouchMove"
              @mousedown="handleMouseDown"
              @mousemove="handleMouseMove"
              @click.stop="handleClick(index)"
              @longpress="handleLongPress(getImageUrl(item))"
            />
            <!-- #endif -->
          </template>
        </template>
      </wd-swiper>
      <!-- #endif -->
      <!-- #ifdef APP-HARMONY -->
      <view class="wd-image-preview__indicator" :style="indexStyle" @click="handleIndicatorClick">
        <slot name="indicator" :current="current" :total="images.length">
          <text v-if="options.showIndex && images.length > 1" class="wd-image-preview__index-text" :style="indexTextStyle">
            {{ current + 1 }} / {{ images.length }}
          </text>
        </slot>
      </view>
      <!-- #endif -->
      <!-- #ifndef APP-HARMONY -->
      <view class="wd-image-preview__indicator" :style="indexStyle" @click.stop>
        <slot name="indicator" :current="current" :total="images.length">
          <text v-if="options.showIndex && images.length > 1" class="wd-image-preview__index-text" :style="indexTextStyle">
            {{ current + 1 }} / {{ images.length }}
          </text>
        </slot>
      </view>
      <!-- #endif -->
      <slot name="close" :close="close">
        <!-- #ifdef APP-HARMONY -->
        <view
          v-if="options.closeable"
          :class="['wd-image-preview__close', 'wd-image-preview__close--' + options.closeIconPosition]"
          :style="closeStyle"
          @click="handleCloseClick"
        >
          <wd-icon :name="options.closeIcon" :size="token('image-preview-close-size')" :color="token('image-preview-close-color')" />
        </view>
        <!-- #endif -->
        <!-- #ifndef APP-HARMONY -->
        <view
          v-if="options.closeable"
          :class="['wd-image-preview__close', 'wd-image-preview__close--' + options.closeIconPosition]"
          :style="closeStyle"
          @click.stop="close"
        >
          <wd-icon :name="options.closeIcon" :size="token('image-preview-close-size')" :color="token('image-preview-close-color')" />
        </view>
        <!-- #endif -->
      </slot>
      <slot :current="current" :total="images.length" :images="images" :close="close" />
    </wd-overlay>
  </wd-root-portal>
</template>
<script setup lang="ts">
import { computed, inject, ref, watch, onBeforeUnmount } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdOverlay from '../wd-overlay/wd-overlay.vue'
// #ifdef APP
import PreviewGallery from './preview-gallery.vue'
// #endif
// #ifndef APP
import WdSwiper from '../wd-swiper/wd-swiper.vue'
// #endif
import WdRootPortal from '../wd-root-portal/wd-root-portal.vue'
import { imagePreviewProps, type ImagePreviewOptions, type ImagePreviewExpose } from './types'
import { getImagePreviewOptionKey, getImageUrl } from './index'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebImagePreviewTheme } from '../../styles/generated/theme-web-image-preview.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ThemeToken } from '../../styles/theme'
import { readThemeToken } from '../../styles/theme-value'
import { styleToString } from '../../common/props'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
import { useThemeRoles } from '../../styles/theme-role-core'
import { imagePreviewTheme } from './theme.generated'

defineOptions({ name: 'wd-image-preview', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(imagePreviewProps)
const emit = defineEmits<{
  open: []
  close: []
  change: [{ index: number }]
  click: [{ index: number }]
  'long-press': [{ image: string }]
  error: [error: unknown]
}>()
const injected = inject(getImagePreviewOptionKey(props.selector), ref<ImagePreviewOptions>({}))
const request = ref<ImagePreviewOptions>({})
const show = ref(false)
const ready = ref(false)
const current = ref(0)
let disposed = false
let opened = false
let touchStart: { x: number; y: number } | undefined
let gestureMoved = false
let suppressClickUntil = 0
const { active } = usePageScrollLock(() => false)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebImagePreviewTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebImagePreviewTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(imagePreviewTheme, themeTokens)
const token = (name: ThemeToken) => readThemeToken(themeTokens.value, name)
const options = computed(() => ({ ...props, ...Object.fromEntries(Object.entries(request.value).filter(([, value]) => value !== undefined)) }))
const images = computed(() => request.value.images ?? props.images)
const rootStyle = computed(
  () =>
    `display:flex;flex-direction:column;justify-content:center;align-items:center;background-color:${token('image-preview-bg')};${props.customStyle}`
)
/** 序号与关闭按钮的落点按同一 token 分别交给类；未启用 CSS 时继续内联当前主题的具体值。 */
const indexStyle = computed(() => styleToString(theme.style('index-margin').value))
const indexTextStyle = computed(() =>
  styleToString({
    ...theme.style('index-color').value,
    ...theme.style('index-font-size').value,
    ...theme.style('index-font-weight').value,
    ...theme.style('index-line-height').value
  })
)
const closeStyle = computed(() => {
  const left = options.value.closeIconPosition === 'top-left'
  return styleToString({
    ...theme.style(left ? 'close-left-top' : 'close-right-top').value,
    ...theme.style(left ? 'close-left-left' : 'close-right-right').value
  })
})
function normalize(index: number) {
  if (!images.value.length || !Number.isFinite(index)) return 0
  return Math.min(images.value.length - 1, Math.max(0, Math.trunc(index)))
}
function open(input?: ImagePreviewOptions | string[]) {
  if (disposed) return
  gestureMoved = false
  suppressClickUntil = 0
  request.value = Array.isArray(input) ? { images: input } : { ...input }
  current.value = normalize(request.value.startPosition ?? props.startPosition)
  show.value = true
}
function close() {
  if (disposed || !show.value) return
  show.value = false
  ready.value = false
  if (opened) {
    opened = false
    const callback = request.value.onClose
    const listener = props.onClose
    emit('close')
    // #ifdef MP-WEIXIN
    // 微信的函数属性与 bind 事件独立，emit 不会执行属性回调。
    listener?.()
    // #endif
    // 只按函数身份去重；同名、同源码的独立闭包仍需分别执行。
    if (callback && callback !== listener) callback()
  }
}
function handleReady() {
  if (disposed || !show.value || !active.value) return
  ready.value = true
  if (!opened) {
    opened = true
    const callback = request.value.onOpen
    const listener = props.onOpen
    emit('open')
    // #ifdef MP-WEIXIN
    // 微信的函数属性与 bind 事件独立，emit 不会执行属性回调。
    listener?.()
    // #endif
    if (callback && callback !== listener) callback()
  }
}
function handleError(error: unknown) {
  close()
  emit('error', error)
}
function setActive(index: number) {
  if (!disposed && Number.isInteger(index) && index >= 0 && index < images.value.length) current.value = index
}
function handleChange({ current: index, source }: { current: number; source?: string }) {
  if (!show.value || !ready.value) return
  // H5 鼠标拖动也会产生 touch 来源的 change，随后派生 click；避免把滑动当作关闭轻触。
  if (source === 'touch') suppressClickUntil = Date.now() + 400
  current.value = normalize(index)
  emit('change', { index: current.value })
  options.value.onChange?.(current.value)
}
function handleTouchStart(event: { touches?: ArrayLike<{ clientX: number; clientY: number }> }) {
  const touch = event.touches?.[0]
  touchStart = touch ? { x: touch.clientX, y: touch.clientY } : undefined
  gestureMoved = false
  suppressClickUntil = 0
}
function handleTouchMove(event: { touches?: ArrayLike<{ clientX: number; clientY: number }> }) {
  const touch = event.touches?.[0]
  if (touch && touchStart && Math.hypot(touch.clientX - touchStart.x, touch.clientY - touchStart.y) > 8) gestureMoved = true
}
// #ifdef H5
function handleMouseDown(event: { clientX: number; clientY: number }) {
  handleTouchStart({ touches: [event] })
}
function handleMouseMove(event: { clientX: number; clientY: number; buttons: number }) {
  if (event.buttons === 1) handleTouchMove({ touches: [event] })
}
// #endif
function ignoreGestureClick() {
  if (gestureMoved || Date.now() < suppressClickUntil) {
    gestureMoved = false
    return true
  }
  return false
}
function handleClick(index: number) {
  if (!show.value || ignoreGestureClick()) return
  emit('click', { index })
  if (options.value.closeOnClick) close()
}
// #ifdef APP-HARMONY
function handleIndicatorClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
}
function handleCloseClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
  close()
}
// #endif
function handleBackground() {
  if (!ignoreGestureClick() && options.value.closeOnClick) close()
}
function handleLongPress(image: string) {
  if (!show.value) return
  // #ifdef APP-ANDROID
  // 原生图片可能在拖动途中触发长按，沿用图库的手势位移判断。
  if (gestureMoved || Date.now() < suppressClickUntil) return
  // #endif
  emit('long-press', { image })
  options.value.onLongPress?.(image)
}
watch(
  injected,
  (value) => {
    if (value.show) open(value)
    else close()
  },
  { deep: true, immediate: true }
)
watch(
  images,
  () => {
    current.value = normalize(current.value)
  },
  { deep: true }
)
watch(active, (value) => {
  if (!value) ready.value = false
})
onBeforeUnmount(() => {
  disposed = true
  show.value = false
  ready.value = false
  request.value = {}
  // SDK 暂留实例时也释放当前请求和已经求值的展示缓存。
  void images.value
  void options.value
})
defineExpose<ImagePreviewExpose>({ open, close, setActive })
</script>
<style lang="scss">
@use './index.scss';
</style>

<template>
  <wd-root-portal v-if="show && active" :root-portal="props.rootPortal" :z-index="options.zIndex" @ready="handleReady" @error="handleError">
    <wd-overlay
      :show="show"
      :z-index="options.zIndex"
      :duration="0"
      :custom-class="'wd-video-preview ' + props.customClass"
      :custom-style="rootStyle"
      @click="close"
    >
      <view v-for="entry in entries" :key="entry.id" class="wd-video-preview__video" :style="videoStyle" @click.stop>
        <preview-player
          :key="playerRevision"
          v-if="ready && entry.url"
          :video-id="entry.id"
          :src="entry.url"
          :poster="entry.poster"
          :title="entry.title"
          @ready="handlePlayerReady"
          @loadedmetadata="handleLoadedMetadata(entry.id)"
          @fullscreenchange="handleFullscreenChange(entry.id, $event)"
          @error="handleVideoError(entry.id, $event)"
        />
      </view>
      <view :class="['wd-video-preview__close', 'wd-video-preview__close--' + options.closePosition]" :style="closeStyle" @click.stop="close">
        <wd-icon name="close" :size="token('video-preview-close-size')" :color="token('video-preview-close-color')" />
      </view>
    </wd-overlay>
  </wd-root-portal>
</template>
<script setup lang="ts">
import { computed, inject, ref, watch, onBeforeUnmount } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import PreviewPlayer from './preview-player.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdOverlay from '../wd-overlay/wd-overlay.vue'
import WdRootPortal from '../wd-root-portal/wd-root-portal.vue'
import { videoPreviewProps, type VideoPreviewOptions, type VideoPreviewExpose } from './types'
import { getVideoPreviewOptionKey } from './index'
import { createPreviewVideoId, type PreviewVideoContext } from './video-context'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebVideoPreviewTheme } from '../../styles/generated/theme-web-video-preview.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { videoPreviewTheme } from './theme.generated'
import type { ThemeToken } from '../../styles/theme'
import { readThemeToken } from '../../styles/theme-value'
import { styleToString } from '../../common/props'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'

defineOptions({ name: 'wd-video-preview', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(videoPreviewProps)
const emit = defineEmits<{ open: []; close: []; error: [error: unknown] }>()
const injected = inject(getVideoPreviewOptionKey(props.selector), ref<VideoPreviewOptions>({ url: '' }))
const request = ref<VideoPreviewOptions>({ url: '' })
const entries = ref<Array<{ id: string; url: string; poster: string; title: string }>>([])
const show = ref(false)
const ready = ref(false)
const playerRevision = ref(0)
const { active } = usePageScrollLock(() => false)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebVideoPreviewTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebVideoPreviewTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(videoPreviewTheme, themeTokens)
const token = (name: ThemeToken) => readThemeToken(themeTokens.value, name)
const options = computed(() => ({
  ...props,
  zIndex: request.value.zIndex ?? props.zIndex ?? Number(token('video-preview-z-index')),
  ...Object.fromEntries(Object.entries(request.value).filter(([, value]) => value !== undefined))
}))
const rootStyle = computed(
  () =>
    `display:flex;flex-direction:column;justify-content:center;align-items:center;background-color:${token('video-preview-bg')};${props.customStyle}`
)
/** 高度、关闭按钮位置与层级按同一 token 落到类；未启用 CSS 时继续内联当前主题的具体值。 */
const videoStyle = computed(() =>
  options.value.fullScreen ? 'height:100%;' : styleToString(theme.style('video-height', { fallback: token('video-preview-video-height') }).value)
)
const closeStyle = computed(() => {
  const left = options.value.closePosition === 'left-top'
  const topRole = left ? 'close-left-top' : 'close-right-top'
  const sideRole = left ? 'close-left-left' : 'close-right-right'
  const margin = token('video-preview-close-margin')
  return styleToString({
    ...theme.style(topRole, { fallback: margin }).value,
    ...theme.style(sideRole, { fallback: margin }).value,
    ...theme.style('close-z-index', { fallback: token('video-preview-close-z-index') }).value
  })
})
let disposed = false
let pageVisible = true
let opened = false
let context: PreviewVideoContext | undefined
let fullscreen = false
function runPlayerOperation(operation: () => void | Promise<void>) {
  try {
    // 原生模板引用的方法可返回 Promise，关闭后的异步失败也需消费。
    void Promise.resolve(operation()).catch((error) => emit('error', error))
  } catch (error) {
    emit('error', error)
  }
}
function stopVideo() {
  const previous = context
  context = undefined
  if (!previous) return
  for (const operation of [
    () => previous.pause(),
    () => previous.stop(),
    () => {
      if (fullscreen) return previous.exitFullScreen()
    }
  ]) {
    runPlayerOperation(operation)
  }
  fullscreen = false
}
function handlePlayerReady(id: string, player: PreviewVideoContext) {
  if (disposed || !pageVisible || !show.value || !active.value || entries.value[0]?.id !== id) return
  context = player
  // #ifdef APP
  if (options.value.fullScreen) {
    runPlayerOperation(() => player.requestFullScreen({ direction: 0 }))
  }
  // #endif
}
function open(video: VideoPreviewOptions) {
  if (disposed) return
  stopVideo()
  request.value = { ...video }
  entries.value = [{ id: createPreviewVideoId(), url: video.url, poster: video.poster ?? '', title: video.title ?? '' }]
  show.value = true
}
function close() {
  if (disposed || !show.value) return
  stopVideo()
  show.value = false
  ready.value = false
  entries.value = []
  if (opened) {
    opened = false
    const callback = request.value.onClose
    const listener = props.onClose
    emit('close')
    // #ifdef MP-WEIXIN
    // 微信函数属性与 bind 事件独立，emit 不会执行属性回调。
    listener?.()
    // #endif
    if (callback && callback !== listener) callback()
  }
}
function handleReady() {
  if (disposed || !show.value || !active.value) return
  ready.value = true
  if (!opened) {
    opened = true
    // 先保存本次请求；监听器可能同步 open 新请求。
    const callback = request.value.onOpen
    const listener = props.onOpen
    emit('open')
    // #ifdef MP-WEIXIN
    listener?.()
    // #endif
    if (callback && callback !== listener) callback()
  }
}
function handleError(error: unknown) {
  close()
  emit('error', error)
}
function handleVideoError(id: string, error: unknown) {
  if (show.value && entries.value[0]?.id === id) emit('error', error)
}
function handleLoadedMetadata(id: string) {
  if (!show.value || entries.value[0]?.id !== id || fullscreen || !options.value.fullScreen) return
  // #ifdef APP
  // 原生播放器异步就绪，首次挂载时的全屏请求可能早于媒体初始化。
  runPlayerOperation(() => context?.requestFullScreen({ direction: 0 }))
  // #endif
}
function handleFullscreenChange(id: string, event: { detail: { fullScreen: boolean } }) {
  if (!show.value || entries.value[0]?.id !== id) return
  const wasFullscreen = fullscreen
  fullscreen = event.detail.fullScreen
  // #ifdef APP
  if (options.value.fullScreen && wasFullscreen && !fullscreen) close()
  // #endif
  // #ifndef APP
  void wasFullscreen
  // #endif
}
watch(
  injected,
  (value) => {
    if (value.show) open(value)
    else close()
  },
  { deep: true, immediate: true }
)
watch(active, (value) => {
  if (!value) {
    stopVideo()
    ready.value = false
  }
})
onHide(() => {
  pageVisible = false
  playerRevision.value++
  stopVideo()
  ready.value = false
})
onShow(() => {
  const wasHidden = !pageVisible
  pageVisible = true
  if (wasHidden && show.value && active.value) ready.value = true
})
onBeforeUnmount(() => {
  stopVideo()
  disposed = true
  entries.value = []
})
defineExpose<VideoPreviewExpose>({ open, close })
</script>
<style lang="scss">
@use './index.scss';
</style>

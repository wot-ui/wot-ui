<template>
  <!-- #ifdef APP-PLUS -->
  <wd-root-portal>
    <view
      v-if="state.visible"
      v-show="state.show"
      :class="`wd-video-preview ${customClass}`"
      :style="`z-index: ${options.zIndex}; ${customStyle}`"
      @click="close"
    >
      <!-- #endif -->
      <!-- #ifndef APP-PLUS -->
      <wd-overlay
        :show="state.show"
        :z-index="options.zIndex"
        :lock-scroll="true"
        :custom-class="`wd-video-preview ${customClass}`"
        :custom-style="customStyle"
        @click="close"
        @enter="handleEnter"
        @after-leave="handleAfterLeave"
      >
        <!-- #endif -->

        <view :class="videoClass" @click.stop="">
          <video
            :id="videoId"
            class="wd-video-preview__video-player"
            v-if="state.visible && (previewVideo.url || keepVideoMounted)"
            :controls="true"
            :poster="previewVideo.poster"
            :title="previewVideo.title"
            play-btn-position="center"
            :enableNative="true"
            :src="previewVideo.url"
            :enable-progress-gesture="false"
            :show-fullscreen-btn="showFullscreenBtn"
            @fullscreenchange="handleFullscreenChange"
          ></video>
        </view>
        <!-- #ifndef APP-PLUS -->
        <view :class="closeClass" @click.stop="close">
          <wd-icon name="close" custom-class="wd-video-preview__close-icon" />
        </view>
        <!-- #endif -->
        <!-- #ifdef APP-PLUS -->
        <view v-if="!isFullScreen" :class="closeClass" @click.stop="close">
          <wd-icon name="close" custom-class="wd-video-preview__close-icon" />
        </view>
        <!-- #endif -->
        <!-- #ifndef APP-PLUS -->
      </wd-overlay>
      <!-- #endif -->
      <!-- #ifdef APP-PLUS -->
    </view>
  </wd-root-portal>
  <!-- #endif -->
</template>

<script lang="ts">
export default {
  name: 'wd-video-preview',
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
import wdIcon from '../wd-icon/wd-icon.vue'
import wdOverlay from '../wd-overlay/wd-overlay.vue'
import wdRootPortal from '../wd-root-portal/wd-root-portal.vue'
import { reactive, ref, inject, watch, computed, getCurrentInstance, nextTick } from 'vue'
import { videoPreviewProps, type VideoPreviewOptions, type VideoPreviewExpose } from './types'
import { defaultOptions, getVideoPreviewOptionKey } from './index'
import { getSystemInfo, isFunction, uuid } from '../../common/util'

const props = defineProps(videoPreviewProps)

const emit = defineEmits<{
  open: []
  close: []
}>()

const state = reactive({
  show: false,
  visible: false
})

// Android 原生 video 销毁后可能仍有待执行的布局回调，首次打开后复用节点。
let keepVideoMounted = false
// #ifdef APP-PLUS
keepVideoMounted = getSystemInfo().platform === 'android'
// #endif

const previewVideo = ref<VideoPreviewOptions>({ url: '', poster: '', title: '' })

// App 端原生 video 走系统全屏，需要唯一 id 创建上下文
const videoId = `wd-video-preview-${uuid()}`
const { proxy } = getCurrentInstance() as any

// 获取注入的选项
const videoPreviewOptionKey = getVideoPreviewOptionKey(props.selector)
const videoPreviewOption = inject(videoPreviewOptionKey, ref<VideoPreviewOptions>(defaultOptions))

const options = computed(() => ({
  zIndex: videoPreviewOption.value.zIndex ?? props.zIndex,
  onOpen: videoPreviewOption.value.onOpen || props.onOpen || null,
  onClose: videoPreviewOption.value.onClose || props.onClose || null
}))

const isFullScreen = computed(() => videoPreviewOption.value.fullScreen ?? previewVideo.value.fullScreen ?? props.fullScreen)
const closePosition = computed(() => videoPreviewOption.value.closePosition ?? previewVideo.value.closePosition ?? props.closePosition)
const showFullscreenBtn = computed(
  () => videoPreviewOption.value.showFullscreenBtn ?? previewVideo.value.showFullscreenBtn ?? props.showFullscreenBtn
)

const videoClass = computed(() => ['wd-video-preview__video', isFullScreen.value ? 'is-fullscreen' : ''])
const closeClass = computed(() => ['wd-video-preview__close', `is-${closePosition.value}`])

watch(videoPreviewOption, (option) => (option.show ? open(option) : close()), { deep: true, immediate: true })

// 监听 show 变化，触发事件
watch(
  () => state.show,
  (newVal, oldVal) => {
    if (newVal && !oldVal) {
      // #ifdef APP-PLUS
      // App 端不使用 overlay，直接驱动 video 渲染并进入系统全屏
      state.visible = true
      enterFullScreen()
      // #endif
      emit('open')
      if (isFunction(options.value.onOpen)) {
        options.value.onOpen()
      }
    } else if (!newVal && oldVal) {
      // #ifdef APP-PLUS
      if (keepVideoMounted) {
        const context = uni.createVideoContext(videoId, proxy)
        if ('stop' in context && isFunction(context.stop)) context.stop()
        else context.pause()
      }
      handleAfterLeave()
      // #endif
      emit('close')
      if (isFunction(options.value.onClose)) {
        options.value.onClose()
      }
    }
  }
)

// #ifndef APP-PLUS
function handleEnter() {
  state.visible = true
}
// #endif

function handleAfterLeave() {
  state.visible = keepVideoMounted
  previewVideo.value = { url: '', poster: '', title: '' }
}

// App 端全屏预览时进入原生全屏播放，规避原生 video 同层渲染遮挡自定义浮层的问题
function enterFullScreen() {
  // #ifdef APP-PLUS
  if (!isFullScreen.value) return
  nextTick(() => {
    if (!state.show || !isFullScreen.value) return
    const videoContext = uni.createVideoContext(videoId, proxy)
    videoContext && videoContext.requestFullScreen({ direction: 0 })
  })
  // #endif
}

// 监听原生全屏状态变化，全屏预览模式下退出全屏时关闭预览
function handleFullscreenChange(event: any) {
  // #ifdef APP-PLUS
  if (isFullScreen.value && event && event.detail && !event.detail.fullScreen) {
    close()
  }
  // #endif
}

function close() {
  state.show = false
}

function open(video: VideoPreviewOptions) {
  previewVideo.value = { ...video }
  state.show = true
}

defineExpose<VideoPreviewExpose>({
  open,
  close
})
</script>
<style lang="scss">
@use './index.scss';
</style>

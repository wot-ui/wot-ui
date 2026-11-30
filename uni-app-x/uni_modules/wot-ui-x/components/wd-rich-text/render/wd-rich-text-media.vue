<template>
  <!-- #ifdef APP-HARMONY -->
  <view class="wd-rich-text__media" :style="node.style" @click="stopNativeClick">
    <text v-if="failed" class="wd-rich-text__media-error" :style="errorStyle">{{ node.alt }} ×</text>
    <video
      v-else-if="node.mediaType === 'video'"
      :id="mediaDomId"
      class="wd-rich-text__video"
      :style="videoStyle"
      :src="source"
      :poster="node.poster"
      :loop="node.loop"
      :muted="node.muted"
      :controls="true"
      :autoplay="false"
      @play="handlePlay"
      @pause="handlePause"
      @ended="handleEnded"
      @timeupdate="handleTimeUpdate"
      @error="handleError"
    />
    <view v-else class="wd-rich-text__audio-control" :style="audioStyle" @click="handleNativeAudioClick">
      <text class="wd-rich-text__audio-state" :style="audioTextStyle">{{ playing ? 'Ⅱ ' : '▶ ' }}</text>
      <text class="wd-rich-text__audio-title" :style="audioTextStyle">{{ node.alt }}</text>
    </view>
  </view>
  <!-- #endif -->
  <!-- #ifndef APP-HARMONY -->
  <view class="wd-rich-text__media" :style="node.style" @click.stop>
    <text v-if="failed" class="wd-rich-text__media-error" :style="errorStyle">{{ node.alt }} ×</text>
    <video
      v-else-if="node.mediaType === 'video'"
      :id="mediaDomId"
      class="wd-rich-text__video"
      :style="videoStyle"
      :src="source"
      :poster="node.poster"
      :loop="node.loop"
      :muted="node.muted"
      :controls="true"
      :autoplay="false"
      @play="handlePlay"
      @pause="handlePause"
      @ended="handleEnded"
      @timeupdate="handleTimeUpdate"
      @error="handleError"
    />
    <view v-else class="wd-rich-text__audio-control" :style="audioStyle" @click.stop="toggleAudio">
      <text class="wd-rich-text__audio-state" :style="audioTextStyle">{{ playing ? 'Ⅱ ' : '▶ ' }}</text>
      <text class="wd-rich-text__audio-title" :style="audioTextStyle">{{ node.alt }}</text>
    </view>
  </view>
  <!-- #endif -->
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, inject, nextTick, onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import { richTextContextKey, type RichTextMediaNode } from '../types'
import { createRichTextDomId } from '../ids'

/** 公开播放器上下文的最小形状；运行时缺失的方法不调用。 */
interface VideoContextLike {
  play?: () => void
  pause?: () => void
  seek?: (seconds: number) => void
}
interface AudioErrorLike {
  errMsg?: string
}
interface InnerAudioContextLike {
  src: string
  currentTime?: number
  duration?: number
  autoplay?: boolean
  loop?: boolean
  volume?: number
  play?: () => void
  pause?: () => void
  stop?: () => void
  destroy?: () => void
  seek?: (seconds: number) => void
  onPlay?: (callback: () => void) => void
  offPlay?: (callback?: () => void) => void
  onPause?: (callback: () => void) => void
  offPause?: (callback?: () => void) => void
  onEnded?: (callback: () => void) => void
  offEnded?: (callback?: () => void) => void
  onTimeUpdate?: (callback: () => void) => void
  offTimeUpdate?: (callback: () => void) => void
  onError?: (callback: (error: AudioErrorLike) => void) => void
  offError?: (callback: (error: AudioErrorLike) => void) => void
}

declare const uni: {
  createVideoContext?: (id: string, scope?: unknown) => VideoContextLike
  createInnerAudioContext?: () => InnerAudioContextLike
}

const props = defineProps({ node: { type: Object as PropType<RichTextMediaNode>, required: true } })
const context = inject(richTextContextKey)
const instance = getCurrentInstance()
const mediaDomId = createRichTextDomId('wd-rich-text-media')
const sourceIndex = ref(0)
const source = computed(() => props.node.sources?.[sourceIndex.value] || '')
const playing = ref(false)
const failed = ref(false)
let disposed = false
let playbackRequested = false
let audio: InnerAudioContextLike | undefined
let video: VideoContextLike | undefined

const theme = computed(() => context?.theme())
const videoStyle = computed(() => (props.node.fixedHeight ? 'width:100%;height:100%;' : `width:100%;height:${theme.value?.videoHeight || '225px'};`))
const audioStyle = computed(() => `background-color:${theme.value?.imageStateBg || '#F2F3F5FF'};`)
const audioTextStyle = computed(() => `color:${theme.value?.color || '#1D1F29FF'};font-size:${theme.value?.fontSize || '14px'};`)
const errorStyle = computed(() => `color:${theme.value?.imageStateColor || '#4E5369FF'};font-size:${theme.value?.fontSize || '14px'};`)

const unregister = context?.registerMedia(mediaDomId, { id: props.node.mediaId || '', play, pause, seek })

onMounted(() => {
  if (!source.value) {
    fail('No playable source')
    return
  }
  if (props.node.mediaType === 'audio') {
    if (typeof uni === 'undefined' || typeof uni.createInnerAudioContext !== 'function') {
      fail('Audio is unavailable on this platform')
      return
    }
    const player = uni.createInnerAudioContext()
    audio = player
    player.onPlay?.(handlePlay)
    player.onPause?.(handlePause)
    player.onEnded?.(handleEnded)
    player.onTimeUpdate?.(handleAudioTimeUpdate)
    player.onError?.(handleAudioError)
    // iOS 会立即把配置同步给原生播放器，空资源时设置播放选项可能触发 MediaError。
    player.src = source.value
    player.autoplay = false
    player.loop = !!props.node.loop
    player.volume = props.node.muted ? 0 : 1
  } else if (typeof uni !== 'undefined' && typeof uni.createVideoContext === 'function') {
    // H5 Vapor 的递归子组件代理不一定携带页面标识，使用当前页面查找全局唯一 id。
    // #ifdef H5
    video = uni.createVideoContext(mediaDomId)
    // #endif
    // #ifndef H5
    video = uni.createVideoContext(mediaDomId, instance?.proxy)
    // #endif
  }
})

onBeforeUnmount(() => {
  disposed = true
  unregister?.()
  audio?.pause?.()
  audio?.offPlay?.(handlePlay)
  audio?.offPause?.(handlePause)
  audio?.offEnded?.(handleEnded)
  audio?.offTimeUpdate?.(handleAudioTimeUpdate)
  audio?.offError?.(handleAudioError)
  audio?.stop?.()
  audio?.destroy?.()
  video?.pause?.()
  audio = undefined
  video = undefined
})

/** 同步发送指令以保留用户点击上下文；实际播放由平台事件确认。 */
function play(): boolean {
  if (disposed || failed.value || (!audio && !video)) return false
  if (audio) {
    if (!audio.play) return false
    playbackRequested = true
    audio.play()
  } else {
    if (!video?.play) return false
    playbackRequested = true
    video.play()
  }
  return true
}
/** 取消续播意图并发送暂停指令，避免用户暂停后换源又恢复播放。 */
function pause(): boolean {
  playbackRequested = false
  if (disposed || failed.value || (!audio && !video)) return false
  if (audio) {
    if (!audio.pause) return false
    audio.pause()
  } else {
    if (!video?.pause) return false
    video.pause()
  }
  return true
}
/** 向仍有效的播放器发送定位指令，不主动改变播放状态。 */
function seek(seconds: number): boolean {
  if (disposed || failed.value || (!audio && !video)) return false
  if (audio) {
    if (!audio.seek) return false
    audio.seek(seconds)
  } else {
    if (!video?.seek) return false
    video.seek(seconds)
  }
  return true
}
/** 根据已收到的平台播放状态切换音频播放或暂停。 */
function toggleAudio() {
  if (playing.value) pause()
  else play()
}
/** 过滤卸载后的回调，将未知或无效进度归零后统一上报。 */
function handleTimeUpdate(payload: unknown) {
  if (disposed || failed.value) return
  const event = payload as { detail?: { currentTime?: number; duration?: number } }
  const finiteTime = (value?: number) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0)
  context?.mediaTimeUpdate({
    id: props.node.mediaId || '',
    type: props.node.mediaType || 'video',
    src: source.value,
    currentTime: finiteTime(event?.detail?.currentTime),
    duration: finiteTime(event?.detail?.duration)
  })
}
/** 按平台要求保留同一回调引用，卸载时才能准确注销进度监听。 */
function handleAudioTimeUpdate() {
  if (!audio) return
  handleTimeUpdate({ detail: { currentTime: audio.currentTime, duration: audio.duration } })
}
function handleAudioError(error: AudioErrorLike) {
  handleError({ detail: { errMsg: error?.errMsg } })
}
/** 向父组件报告有效实例的播放状态，由父组件协调媒体互斥并转发事件。 */
function notify(event: 'play' | 'pause' | 'ended') {
  if (!disposed) context?.mediaEvent(mediaDomId, event, { id: props.node.mediaId || '', type: props.node.mediaType || 'video', src: source.value })
}
function handlePlay() {
  if (disposed || failed.value) return
  playbackRequested = true
  playing.value = true
  notify('play')
}
function handlePause() {
  if (disposed || failed.value) return
  playbackRequested = false
  playing.value = false
  notify('pause')
}
function handleEnded() {
  if (disposed || failed.value) return
  playbackRequested = false
  playing.value = false
  notify('ended')
}
/** 进入最终失败状态并只上报一次错误，后续延迟回调不再改变状态。 */
function fail(message: string) {
  if (disposed || failed.value) return
  failed.value = true
  playing.value = false
  context?.mediaError({ source: props.node.mediaType || 'video', src: source.value, message })
}
/** 按 source 顺序尝试下一地址；所有来源都失败后才上报一次错误。 */
async function handleError(payload?: unknown) {
  if (disposed || failed.value) return
  const event = payload as { detail?: { errMsg?: string } } | undefined
  if (sourceIndex.value + 1 < (props.node.sources?.length || 0)) {
    const resume = playing.value || playbackRequested
    playing.value = false
    sourceIndex.value++
    if (audio) {
      audio.src = source.value
      if (resume) audio.play?.()
    }
    await nextTick()
    if (!disposed && !failed.value && video && resume && playbackRequested) video.play?.()
  } else fail(event?.detail?.errMsg || 'Media loading failed')
}
// #ifdef APP-HARMONY
function stopNativeClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
}
function handleNativeAudioClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
  toggleAudio()
}
// #endif
</script>

<style lang="scss">
@use '../index.scss';
</style>

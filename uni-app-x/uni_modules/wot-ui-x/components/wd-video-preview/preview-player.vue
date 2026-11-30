<template>
  <video
    ref="playerRef"
    :id="props.videoId"
    class="wd-video-preview__player"
    :src="props.src"
    :poster="props.poster"
    :title="props.title"
    :controls="true"
    :autoplay="false"
    :enable-progress-gesture="false"
    play-btn-position="center"
    @loadedmetadata="emit('loadedmetadata', $event)"
    @fullscreenchange="emit('fullscreenchange', $event)"
    @error="emit('error', $event)"
    @click.stop="noop"
  />
</template>
<script setup lang="ts">
import { getCurrentInstance, onMounted, onBeforeUnmount, nextTick, ref } from 'vue'
import { createPreviewVideoContext, type PreviewVideoContext } from './video-context'

const props = defineProps<{ videoId: string; src: string; poster: string; title: string }>()
const emit = defineEmits<{
  ready: [id: string, context: PreviewVideoContext]
  loadedmetadata: [event: unknown]
  fullscreenchange: [event: { detail: { fullScreen: boolean } }]
  error: [event: unknown]
}>()
const scope = getCurrentInstance()?.proxy
const playerRef = ref<unknown>(null)
let disposed = false
function noop() {}
onMounted(async () => {
  await nextTick()
  if (disposed) return
  try {
    let nativePlayer: unknown
    // #ifdef APP
    nativePlayer = playerRef.value
    // #endif
    const context = createPreviewVideoContext(props.videoId, scope, nativePlayer)
    if (!context) throw new Error('wd-video-preview: 当前运行环境无法创建视频上下文')
    emit('ready', props.videoId, context)
  } catch (error) {
    emit('error', error)
  }
})
onBeforeUnmount(() => {
  disposed = true
})
</script>
<style lang="scss">
@use '../../styles/bem' as *;

@include b(video-preview) {
  @include e(player) {
    width: 100%;
    height: 100%;
  }
}
</style>

<template>
  <view
    v-if="rendered"
    :class="['wd-transition', animationClass, props.customClass]"
    :style="rootStyle"
    @click="handleClick"
    @touchmove="handleTouchMove"
  >
    <slot />
  </view>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { transitionProps, type TransitionName } from './types'
import { nativeFrame, easeProgress } from './animation-frame'

defineOptions({ name: 'wd-transition', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(transitionProps)
const emit = defineEmits(['click', 'before-enter', 'enter', 'after-enter', 'before-leave', 'leave', 'after-leave'])
const frames: Record<TransitionName, string> = {
  fade: 'opacity:0;transform:translateX(0%);',
  'fade-up': 'opacity:0;transform:translateY(100%);',
  'fade-down': 'opacity:0;transform:translateY(-100%);',
  'fade-left': 'opacity:0;transform:translateX(-100%);',
  'fade-right': 'opacity:0;transform:translateX(100%);',
  'slide-up': 'opacity:1;transform:translateY(100%);',
  'slide-down': 'opacity:1;transform:translateY(-100%);',
  'slide-left': 'opacity:1;transform:translateX(-100%);',
  'slide-right': 'opacity:1;transform:translateX(100%);',
  'zoom-in': 'opacity:0;transform:scale(0.8);',
  'zoom-out': 'opacity:0;transform:scale(1.2);'
}
function resolveName(): TransitionName {
  if (typeof props.name === 'string' && Object.prototype.hasOwnProperty.call(frames, props.name)) return props.name
  console.warn('[wot-ui-x] Transition 仅支持单个内置动画名称，当前值按 fade 处理。')
  return 'fade'
}
const inited = ref(false)
const visible = ref(false)
const running = ref(false)
const entering = ref(false)
const name = ref<TransitionName>(resolveName())
const duration = ref(0)
const rendered = computed(() => !props.lazyRender || inited.value)
const nativeTransition = (() => {
  let enabled = false
  // #ifdef APP
  enabled = true
  // #endif
  return enabled
})()
const nativeProgress = ref(0)
// App 由单一帧进度同时驱动透明度与变换，避免原生关键帧/过渡争用终态。
const animationClass = computed(() =>
  !nativeTransition && running.value && duration.value > 0 ? `wd-transition--${name.value}-${entering.value ? 'enter' : 'leave'}` : ''
)
const rootStyle = computed(() => {
  const identity =
    name.value.endsWith('up') || name.value.endsWith('down') ? 'translateY(0%)' : name.value.startsWith('zoom') ? 'scale(1)' : 'translateX(0%)'
  const frame = entering.value ? `opacity:1;transform:${identity};` : frames[name.value]
  const animation = animationClass.value ? '' : 'animation-name:none;'
  const custom = props.customStyle && !props.customStyle.endsWith(';') ? `${props.customStyle};` : props.customStyle
  if (nativeTransition)
    return `${custom}${nativeFrame(name.value, nativeProgress.value)}animation-name:none;transition-duration:0ms;${
      !visible.value && props.destroy ? 'display:none;' : ''
    }`
  return `${custom}${frame}${animation}animation-duration:${duration.value}ms;${!visible.value && props.destroy ? 'display:none;' : ''}`
})
let mounted = false
let version = 0
let timer: ReturnType<typeof setTimeout> | undefined
let frameId: number | undefined
function cancel() {
  version++
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
  // #ifdef APP
  if (frameId !== undefined) cancelAnimationFrame(frameId)
  // #endif
  frameId = undefined
}
function getDuration(show: boolean) {
  const value = typeof props.duration === 'object' && props.duration != null ? props.duration[show ? 'enter' : 'leave'] : props.duration
  if (typeof value === 'boolean') return value ? 300 : 0
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 300
}
/** 每次显隐捕获名称和时长；取消版本使晚到的渲染任务和完成回调失效。 */
async function updateVisibility() {
  cancel()
  const current = version
  const show = props.show
  if (!show && !visible.value) return
  name.value = resolveName()
  duration.value = getDuration(show)
  if (nativeTransition && !visible.value) nativeProgress.value = 0
  entering.value = show
  running.value = true
  inited.value = true
  visible.value = true
  emit(show ? 'before-enter' : 'before-leave')
  await nextTick()
  if (!mounted || current !== version) return
  emit(show ? 'enter' : 'leave')
  const complete = () => {
    if (!mounted || current !== version) return
    frameId = undefined
    timer = undefined
    running.value = false
    visible.value = show
    emit(show ? 'after-enter' : 'after-leave')
  }
  // #ifdef APP
  if (nativeTransition) {
    const from = nativeProgress.value
    const target = show ? 1 : 0
    const milliseconds = duration.value
    if (milliseconds === 0 || from === target) {
      nativeProgress.value = target
      await nextTick()
      complete()
      return
    }
    let startedAt: number | undefined
    const step = (timestamp: number) => {
      if (!mounted || current !== version) return
      if (startedAt === undefined) startedAt = timestamp
      const elapsed = Math.max(0, timestamp - startedAt)
      const progress = Math.min(1, elapsed / milliseconds)
      nativeProgress.value = from + (target - from) * easeProgress(progress)
      if (progress < 1) frameId = requestAnimationFrame(step)
      else {
        // 终态先提交，下一帧才发完成/隐藏节点；取消时这项任务也一起失效。
        nextTick(() => {
          if (mounted && current === version) frameId = requestAnimationFrame((_timestamp: number) => complete())
        })
      }
    }
    frameId = requestAnimationFrame(step)
    return
  }
  // #endif
  // #ifndef APP
  timer = setTimeout(complete, duration.value)
  // #endif
}
watch(
  () => props.show,
  () => {
    if (mounted) updateVisibility()
  }
)
onMounted(() => {
  mounted = true
  updateVisibility()
})
onBeforeUnmount(() => {
  mounted = false
  cancel()
})
function handleClick() {
  emit('click')
}
function handleTouchMove(event: { stopPropagation: () => void; preventDefault: () => void }) {
  if (props.disableTouchMove) {
    event.stopPropagation()
    event.preventDefault()
  }
}
</script>
<style lang="scss">
@use './index.scss';
</style>

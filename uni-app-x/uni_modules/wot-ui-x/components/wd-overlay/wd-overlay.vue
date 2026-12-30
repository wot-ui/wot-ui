<template>
  <view v-if="rendered" :class="['wd-overlay', props.customClass]" :style="rootStyle" @click="handleClick" @touchmove="handleTouchMove">
    <slot />
  </view>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { overlayProps } from './types'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebOverlayTheme } from '../../styles/generated/theme-web-overlay.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
import { useThemeRoles } from '../../styles/theme-role-core'
import { overlayTheme } from './theme.generated'
import { styleToString } from '../../common/props'

defineOptions({ name: 'wd-overlay', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(overlayProps)
const emit = defineEmits(['click', 'before-enter', 'enter', 'after-enter', 'before-leave', 'leave', 'after-leave'])
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebOverlayTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebOverlayTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(overlayTheme, tokens)
const rendered = ref(false)
const phase = ref<'enter' | 'leave'>('enter')
const duration = ref(0)
let timer: ReturnType<typeof setTimeout> | undefined
let mounted = false
let version = 0
let frameId: number | undefined
const nativeShown = ref(false)
const preparing = ref(false)
const nativeTransition = (() => {
  let enabled = false
  // #ifdef APP
  enabled = true
  // #endif
  return enabled
})()
const { active } = usePageScrollLock(() => rendered.value && props.lockScroll)
/** 根节点自带 .wd-overlay；CSS 未接管时保留 --wot- 变量与当前主题兜底。 */
const overlayBackground = computed(() => {
  const style = theme.style('bg').value
  if (!style['background-color']) return ''
  const legacy = componentBackground(tokens.value, 'overlay-bg')
  return styleToString(legacy.startsWith('var(') ? { 'background-color': legacy } : style)
})
const rootStyle = computed(() => {
  const base = `${overlayBackground.value}z-index:${props.zIndex};`
  if (nativeTransition)
    return `${base}opacity:${nativeShown.value ? 1 : 0};animation-name:none;transition-property:opacity;transition-duration:${
      preparing.value ? 0 : duration.value
    }ms;transition-timing-function:ease;${props.customStyle}`
  return `${base}opacity:${phase.value === 'enter' ? 1 : 0};animation-name:wd-overlay-${phase.value};animation-duration:${duration.value}ms;${
    props.customStyle
  }`
})
function clearTimer() {
  version++
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
  // #ifdef APP
  if (frameId !== undefined) cancelAnimationFrame(frameId)
  // #endif
  frameId = undefined
}
function getDuration(entering: boolean) {
  const value = typeof props.duration === 'object' ? props.duration[entering ? 'enter' : 'leave'] : props.duration
  if (typeof value === 'boolean') return value ? 300 : 0
  return Number.isFinite(value) ? Math.max(0, value) : 300
}
async function updateVisibility() {
  clearTimer()
  const current = version
  if (!active.value) {
    rendered.value = false
    return
  }
  const entering = props.show
  if (!entering && !rendered.value) return
  phase.value = entering ? 'enter' : 'leave'
  duration.value = getDuration(entering)
  const prepare = nativeTransition && entering && !rendered.value && duration.value > 0
  if (prepare) nativeShown.value = false
  preparing.value = prepare
  emit(entering ? 'before-enter' : 'before-leave')
  rendered.value = true
  const start = async () => {
    if (!mounted || current !== version) return
    frameId = undefined
    preparing.value = false
    nativeShown.value = entering
    emit(entering ? 'enter' : 'leave')
    await nextTick()
    if (!mounted || current !== version) return
    timer = setTimeout(() => {
      if (!mounted || current !== version) return
      timer = undefined
      if (!entering) rendered.value = false
      emit(entering ? 'after-enter' : 'after-leave')
    }, duration.value)
  }
  // #ifdef APP
  if (prepare) {
    await nextTick()
    if (!mounted || current !== version) return
    frameId = requestAnimationFrame((_timestamp: number) => {
      frameId = requestAnimationFrame((_nextTimestamp: number) => {
        start()
      })
    })
    return
  }
  // #endif
  start()
}
watch(
  () => [props.show, active.value],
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
  clearTimer()
})
function handleClick() {
  if (props.show) emit('click')
}
function handleTouchMove(event: { stopPropagation: () => void; preventDefault: () => void }) {
  if (props.lockScroll) {
    event.stopPropagation()
    event.preventDefault()
  }
}
</script>
<style lang="scss">
@use './index.scss';
</style>

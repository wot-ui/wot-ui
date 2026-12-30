<template>
  <view class="wd-popup-wrapper" :style="wrapperStyle">
    <wd-overlay
      v-if="props.modal"
      :show="props.modelValue"
      :duration="props.duration"
      :lock-scroll="props.lockScroll"
      :z-index="0"
      :custom-style="`position:absolute;pointer-events:auto;${props.modalStyle}`"
      @click="handleClickModal"
    />
    <wd-transition
      :class="['wd-popup__panel', ...panelTokenClasses]"
      :show="props.modelValue"
      :name="transitionName"
      :duration="props.duration"
      :lazy-render="props.lazyRender"
      :destroy="props.hideWhenClose"
      :custom-class="props.customClass"
      :custom-style="panelStyle"
      @before-enter="handleBeforeEnter"
      @enter="emit('enter')"
      @after-enter="emit('after-enter')"
      @before-leave="emit('before-leave')"
      @leave="emit('leave')"
      @after-leave="handleAfterLeave"
    >
      <WotStyleResolver
        v-if="props.closable && resolveClose"
        :key="closeRevision"
        :class="['wd-popup__close-values', 'wd-popup__close-values--color', 'wd-popup__close-values--size']"
        :revision="closeRevision"
        :properties="['color', 'font-size']"
        @resolved="onCloseResolved"
      />
      <slot />
      <wd-icon
        v-if="props.closable"
        :class="['wd-popup__close', ...closeTokenClasses]"
        name="close"
        :size="closeSize"
        :color="closeColor"
        :custom-style="closeStyle"
        @click="close"
      />
    </wd-transition>
  </view>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
// #ifdef APP-ANDROID
import { onMounted } from 'vue'
// #endif
import { popupProps, type PopupType } from './types'
import type { TransitionName } from '../wd-transition/types'
import WdOverlay from '../wd-overlay/wd-overlay.vue'
import WdTransition from '../wd-transition/wd-transition.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { styleToString } from '../../common/props'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import WotStyleResolver from '../../styles/style-resolver.vue'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebPopupTheme } from '../../styles/generated/theme-web-popup.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { popupTheme } from './theme.generated'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
defineOptions({ name: 'wd-popup-content', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(popupProps)
const emit = defineEmits([
  'update:modelValue',
  'close',
  'click-modal',
  'before-enter',
  'enter',
  'after-enter',
  'before-leave',
  'leave',
  'after-leave'
])
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebPopupTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebPopupTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(popupTheme, themeTokens)
const visible = ref(false)
// 面板离场完成才释放；没有遮罩时也可锁定。Overlay 自身的锁独立清理。
usePageScrollLock(() => visible.value && props.lockScroll)
const animations: Record<PopupType, TransitionName> = {
  center: 'zoom-in',
  top: 'slide-down',
  right: 'slide-right',
  bottom: 'slide-up',
  left: 'slide-left'
}
const transitionName = computed(() => props.transition || animations[props.position])
// #ifdef APP-ANDROID
const wrapperMounted = ref(false)
onMounted(() => {
  wrapperMounted.value = true
})
// #endif
const wrapperStyle = computed(() => {
  const vertical = props.position === 'top' ? 'flex-start' : props.position === 'bottom' ? 'flex-end' : 'center'
  const horizontal = props.position === 'left' ? 'flex-start' : props.position === 'right' ? 'flex-end' : 'center'
  // App 的 pointer-events:none 会禁用后代；无遮罩时缩小容器命中区域，不依赖后代 auto 覆盖。
  const bounds: Record<PopupType, string> = {
    center: 'left:50%;right:auto;top:50%;bottom:auto;transform:translate(-50%,-50%);',
    top: 'bottom:auto;',
    bottom: 'top:auto;',
    left: 'right:auto;',
    right: 'left:auto;'
  }
  // App 将 fixed 节点提升到页面根层；实际定位容器必须持有层级，不能只依赖 RootPortal 祖先。
  let style = `z-index:${props.zIndex};justify-content:${vertical};align-items:${horizontal};pointer-events:${visible.value ? 'auto' : 'none'};${
    props.modal ? '' : bounds[props.position]
  }${!visible.value && props.hideWhenClose ? 'display:none;' : ''}`
  // #ifdef APP-ANDROID
  style = `position:${wrapperMounted.value ? 'fixed' : 'absolute'};${style}`
  // #endif
  return style
})
const corners: Record<PopupType, string[]> = {
  center: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  top: ['bottom-left', 'bottom-right'],
  bottom: ['top-left', 'top-right'],
  left: ['top-right', 'bottom-right'],
  right: ['top-left', 'bottom-left']
}
const allCorners = corners.center
const radiusRoles = {
  'top-left': 'radius-top-left',
  'top-right': 'radius-top-right',
  'bottom-left': 'radius-bottom-left',
  'bottom-right': 'radius-bottom-right'
} as const
const panelTokenClasses = computed(() => [
  theme.class('bg').value,
  ...(props.round ? corners[props.position].map((corner) => theme.class(radiusRoles[corner as keyof typeof radiusRoles]).value) : [])
])
const panelStyle = computed(() => {
  const position = props.position
  const size = position === 'left' || position === 'right' ? 'height:100%;' : position === 'top' || position === 'bottom' ? 'width:100%;' : ''
  const background = theme.style('bg').value
  const radius = props.round
    ? Object.assign(
        {},
        ...allCorners.map((corner) =>
          corners[position].includes(corner)
            ? theme.style(radiusRoles[corner as keyof typeof radiusRoles]).value
            : { [`border-${corner}-radius`]: '0px' }
        )
      )
    : {}
  return `position:relative;z-index:1;pointer-events:auto;box-sizing:border-box;max-width:100%;max-height:100%;${styleToString(
    background
  )}${size}${styleToString(radius)}${props.customStyle}`
})
const closeTokenClasses = computed(() => [theme.class('close-margin-top').value, theme.class('close-margin-right').value])
const closeStyle = computed(() =>
  styleToString({
    ...theme.style('close-margin-top').value,
    ...theme.style('close-margin-right').value
  })
)
const closeColorFallback = theme.use('close-color')
const closeSizeFallback = theme.use('close-font-size')
const closeRevision = computed(() => JSON.stringify([closeColorFallback.value, closeSizeFallback.value]))
const closeColorBridge = useResolvedStyleProperty('color', closeRevision, closeColorFallback, theme.enabled('close-color'))
const closeSizeBridge = useResolvedStyleProperty('font-size', closeRevision, closeSizeFallback, theme.enabled('close-font-size'))
const closeColor = closeColorBridge.value
const closeSize = closeSizeBridge.value
const resolveClose = computed(() => closeColorBridge.enabled.value || closeSizeBridge.enabled.value)
function onCloseResolved(values: Record<string, string>, revision?: string) {
  closeColorBridge.onResolved(values, revision)
  closeSizeBridge.onResolved(values, revision)
}
function handleBeforeEnter() {
  visible.value = true
  emit('before-enter')
}
function handleAfterLeave() {
  visible.value = false
  emit('after-leave')
}
function close() {
  if (!props.modelValue) return
  emit('close')
  emit('update:modelValue', false)
}
function handleClickModal() {
  if (!props.modelValue) return
  emit('click-modal')
  if (props.closeOnClickModal) close()
}
</script>
<style lang="scss">
@use './index.scss';
</style>

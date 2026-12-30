<template>
  <view v-if="active" :class="['wd-toast-root', props.customClass]" :style="rootStyle">
    <wd-overlay v-if="view.cover" :show="shown" :z-index="0" :lock-scroll="true" custom-style="background-color:transparent;pointer-events:auto;" />
    <wd-transition
      :show="shown"
      :duration="300"
      :custom-style="containerStyle"
      :lazy-render="false"
      :destroy="true"
      @after-enter="handleAfterEnter"
      @after-leave="handleAfterLeave"
    >
      <view :class="boxClass" :style="boxStyle">
        <view v-if="view.iconName === 'loading'" :class="iconClass" :style="iconBoxStyle">
          <wd-loading :type="view.loadingType" :color="effectiveLoadingColor" :size="view.loadingSize" />
        </view>
        <view v-else-if="mappedIcon" :class="iconClass" :style="iconBoxStyle">
          <wd-icon :name="mappedIcon" :size="effectiveIconSize" :color="effectiveIconColor" />
        </view>
        <view v-else-if="view.iconClass" :class="iconClass" :style="iconBoxStyle">
          <wd-icon :name="view.iconClass" :size="effectiveIconSize" :color="effectiveIconColor" />
        </view>
        <text v-if="view.msg" :class="msgClass" :style="msgStyle">{{ view.msg }}</text>
      </view>
    </wd-transition>
  </view>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { type ToastDirection, type ToastIconType, type ToastLoadingType, type ToastOptions, type ToastPositionType, toastProps } from './types'
import { injectToastChannel, toastIcon, type ToastController } from './index'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebToastTheme } from '../../styles/generated/theme-web-toast.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { toastTheme } from './theme.generated'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import WdOverlay from '../wd-overlay/wd-overlay.vue'
import WdTransition from '../wd-transition/wd-transition.vue'

defineOptions({ name: 'wd-toast', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(toastProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebToastTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebToastTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(toastTheme, tokens)
const { active } = usePageScrollLock(() => false)

/** 展示态由最近一次请求与组件 props 合并得到；离场期间保留旧值。 */
interface ToastView {
  iconName: ToastIconType | ''
  iconClass: string
  msg: string
  direction: ToastDirection
  position: ToastPositionType
  zIndex: number
  loadingType: ToastLoadingType
  loadingColor: string
  iconSize?: string | number
  iconColor?: string
  loadingSize?: string | number
  cover: boolean
}

/** 旧位移换算成根容器（整屏）的百分比：50vh-40vh、50vh-18.8vh、居中、50vh+40vh。 */
const positionTops: Record<ToastPositionType, string> = {
  top: '10%',
  'middle-top': '31.2%',
  middle: '50%',
  bottom: '90%'
}

function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null
}

function resolveCallback(option?: () => void, prop?: () => void): (() => void) | null {
  const callback = option ?? prop
  return typeof callback === 'function' ? callback : null
}

function createInitialView(): ToastView {
  return {
    iconName: props.iconName,
    iconClass: props.iconClass,
    msg: props.msg,
    direction: props.direction,
    position: props.position,
    zIndex: props.zIndex,
    loadingType: props.loadingType,
    loadingColor: props.loadingColor,
    iconSize: props.iconSize,
    iconColor: props.iconColor,
    loadingSize: props.loadingSize,
    cover: props.cover
  }
}

const channel = injectToastChannel()
const controller: ToastController | null = channel ? channel.get(props.selector) : null
const view = ref<ToastView>(createInitialView())
/** 入场/离场由 wd-transition 驱动；遮罩与内容同层，内容靠直接兄弟 z-index 高于遮罩。 */
const shown = ref(false)
const leaving = ref(false)
let activeRequestId = 0
let activeOpened: (() => void) | null = null
let activeClosed: (() => void) | null = null
let leavingRequestId = 0
let leavingClosed: (() => void) | null = null

function applyRequest(option: ToastOptions, requestId: number) {
  view.value = {
    iconName: isDefined(option.iconName) ? option.iconName : props.iconName,
    iconClass: isDefined(option.iconClass) ? option.iconClass : props.iconClass,
    msg: isDefined(option.msg) ? option.msg : props.msg,
    direction: isDefined(option.direction) ? option.direction : props.direction,
    position: isDefined(option.position) ? option.position : props.position,
    zIndex: isDefined(option.zIndex) ? option.zIndex : props.zIndex,
    loadingType: isDefined(option.loadingType) ? option.loadingType : props.loadingType,
    loadingColor: isDefined(option.loadingColor) ? option.loadingColor : props.loadingColor,
    iconSize: isDefined(option.iconSize) ? option.iconSize : props.iconSize,
    iconColor: isDefined(option.iconColor) ? option.iconColor : props.iconColor,
    loadingSize: isDefined(option.loadingSize) ? option.loadingSize : props.loadingSize,
    cover: isDefined(option.cover) ? option.cover : props.cover
  }
  activeRequestId = requestId
  activeOpened = resolveCallback(option.opened, props.opened)
  activeClosed = resolveCallback(option.closed, props.closed)
}

function startLeave() {
  shown.value = false
  leaving.value = active.value
  // 只绑定正在离场的请求；新请求会清空，避免旧动画触发新 closed。
  leavingRequestId = activeRequestId
  leavingClosed = active.value ? activeClosed : null
  activeOpened = null
  activeClosed = null
}

watch(
  () => controller?.state.value,
  (next, previous) => {
    if (!next) return
    if (next.show && next.request) {
      applyRequest(next.request.options, next.request.id)
      shown.value = true
      leaving.value = false
      leavingClosed = null
      return
    }
    if (previous?.show) startLeave()
  },
  { immediate: true }
)

watch(active, (value) => {
  if (!value) {
    leaving.value = false
    leavingClosed = null
  }
})

function handleAfterEnter() {
  if (!active.value || !shown.value) return
  // 结算进入控制器，重复消费同一通道时 opened 也只触发一次。
  controller?.settleOpened(activeRequestId, activeOpened)
  activeOpened = null
}

function handleAfterLeave() {
  if (!active.value || shown.value) return
  leaving.value = false
  controller?.settleLeft(leavingRequestId, leavingClosed)
  leavingClosed = null
}

const mappedIcon = computed(() => {
  const name = view.value.iconName
  if (name === 'success' || name === 'warning' || name === 'info' || name === 'error') return toastIcon[name]
  return ''
})
const hasIcon = computed(() => view.value.iconName === 'loading' || !!mappedIcon.value || !!view.value.iconClass)
const loadingOnly = computed(() => view.value.iconName === 'loading' && !view.value.msg)
const withIcon = computed(() => hasIcon.value && !loadingOnly.value)
const blocking = computed(() => view.value.cover && (shown.value || leaving.value))
const effectiveIconSize = computed(() => view.value.iconSize ?? tokens.value['toast-icon-size'])
const effectiveIconColor = computed(() => view.value.iconColor || tokens.value['toast-color'])
const effectiveLoadingColor = computed(() => view.value.loadingColor || '#ffffff')

const rootStyle = computed(() => `z-index:${view.value.zIndex};pointer-events:${blocking.value ? 'auto' : 'none'};`)

/** 居中使用整屏 flex，避免 App 把移到父容器边界外的内容裁切。 */
const containerStyle = computed(
  () =>
    `position:absolute;left:0;right:0;${
      view.value.position === 'middle' ? 'top:0;bottom:0;' : `top:${positionTops[view.value.position]};`
    }display:flex;flex-direction:row;justify-content:center;align-items:${
      view.value.position === 'middle' ? 'center' : 'flex-start'
    };pointer-events:none;z-index:1;`
)

const boxClass = computed(() => {
  const classes = ['wd-toast', `wd-toast--${view.value.position}`]
  if (withIcon.value) classes.push('wd-toast--with-icon')
  if (loadingOnly.value) classes.push('wd-toast--loading')
  if (view.value.direction === 'vertical') classes.push('is-vertical')
  classes.push(theme.class('bg').value)
  classes.push(theme.class('border-radius').value)
  classes.push(theme.class('color').value)
  classes.push(theme.class('font-size').value)
  classes.push(theme.class('max-width').value)
  classes.push(loadingOnly.value ? theme.class('loading-padding').value : theme.class('padding').value)
  return classes
})

/** 图标容器与文案的修饰类只在对应状态出现，样式属性由 SCSS Token 承载。 */
const iconClass = computed(() => ['wd-toast__icon', view.value.direction === 'vertical' ? theme.class('icon-margin-bottom').value : ''])

const msgClass = computed(() => [
  'wd-toast__msg',
  theme.class('msg-color').value,
  theme.class('msg-font-size').value,
  theme.class('line-height').value,
  withIcon.value && view.value.direction !== 'vertical' ? theme.class('msg-margin-left').value : ''
])

const boxStyle = computed(() => {
  const vertical = view.value.direction === 'vertical'
  const background = theme.style('bg').value
  if (!theme.enabled('bg').value) background['background-color'] = componentBackground(tokens.value, 'toast-bg')
  return (
    styleToString({
      display: 'flex',
      'flex-direction': vertical ? 'column' : 'row',
      'align-items': 'center',
      'justify-content': vertical ? 'center' : 'flex-start',
      'box-sizing': 'border-box',
      ...background,
      ...theme.style('max-width').value,
      ...(loadingOnly.value ? theme.style('loading-padding').value : theme.style('padding').value),
      ...theme.style('border-radius').value,
      ...theme.style('color').value,
      ...theme.style('font-size').value
    }) + props.customStyle
  )
})

const iconBoxStyle = computed(() =>
  styleToString({
    display: 'flex',
    'align-items': 'center',
    'justify-content': 'center',
    'flex-shrink': '0',
    ...(view.value.direction === 'vertical' ? theme.style('icon-margin-bottom').value : { 'margin-bottom': '0px' })
  })
)

const msgStyle = computed(() => {
  const horizontalIcon = withIcon.value && view.value.direction !== 'vertical'
  return styleToString({
    ...theme.style('msg-color').value,
    ...theme.style('msg-font-size').value,
    ...theme.style('line-height').value,
    'text-align': 'left',
    'word-break': 'break-all',
    'flex-shrink': '1',
    ...(horizontalIcon ? theme.style('msg-margin-left').value : { 'margin-left': '0px' })
  })
})
</script>
<style lang="scss">
@use './index.scss';
</style>

<template>
  <wd-popup
    :model-value="state.visible"
    :custom-style="popupStyle"
    :position="state.position"
    :z-index="state.zIndex"
    :modal="false"
    :lock-scroll="false"
    :root-portal="state.rootPortal"
    @update:model-value="handlePopupUpdate"
    @enter="handleOpened"
    @leave="handleClosed"
    @error="handleError"
  >
    <view :class="rootClass" :style="rootStyle" @click="handleClick">
      <slot name="prefix">
        <view v-if="iconName" :class="prefixClass" :style="prefixStyle">
          <wd-icon :name="iconName" :size="iconSize" :color="iconColor" />
        </view>
      </slot>
      <view class="wd-notify__content">
        <slot>
          <text :class="textClass" :style="textStyle">{{ state.message }}</text>
        </slot>
      </view>
      <slot v-if="state.closable" name="close">
        <view :class="closeClass" :style="closeStyle" @click="handleClose">
          <wd-icon name="close" :size="iconSize" :color="rootColor" />
        </view>
      </slot>
    </view>
  </wd-popup>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdPopup from '../wd-popup/wd-popup.vue'
import { notifyProps, type NotifyClickEvent, type NotifyPortalError, type NotifyState, type NotifyType } from './types'
import { createNotifyState } from './options'
import { closeNotifyChannel, useNotifyChannel } from './context'
import { readNotifyWindowInsets, type NotifyWindowInsets } from './window'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebNotifyTheme } from '../../styles/generated/theme-web-notify.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
import { styleToString } from '../../common/props'
import type { ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { notifyTheme } from './theme.generated'

defineOptions({ name: 'wd-notify', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(notifyProps)
const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'click', event: NotifyClickEvent): void
  (e: 'opened'): void
  (e: 'closed'): void
  (e: 'error', error: NotifyPortalError): void
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebNotifyTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebNotifyTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(notifyTheme, tokens)
const { active } = usePageScrollLock(() => false)
const token = (name: ThemeToken) => readThemeToken(tokens.value, name)

const channelRef = useNotifyChannel(props.selector)
const controlledVisible = ref(props.visible)
const insets = ref<NotifyWindowInsets>(readNotifyWindowInsets())
let componentActive = true

/** 受控模式只从 props 生成状态，不写回 readonly props；关闭请求由父级决定是否接受。 */
const controlledState = computed<NotifyState>(() =>
  createNotifyState({
    type: props.type,
    color: props.color,
    zIndex: props.zIndex,
    visible: controlledVisible.value,
    message: props.message,
    duration: props.duration,
    position: props.position,
    safeHeight: props.safeHeight,
    background: props.background,
    rootPortal: props.rootPortal,
    closable: props.closable,
    variant: props.variant
  })
)

const state = computed<NotifyState>(() => {
  const channel = channelRef.value
  return channel ? channel.state.value : controlledState.value
})

const typePalette = computed(() => {
  switch (state.value.type) {
    case 'primary':
      return { background: token('notify-primary-bg'), color: token('notify-primary-color') }
    case 'success':
      return { background: token('notify-success-bg'), color: token('notify-success-color') }
    case 'warning':
      return { background: token('notify-warning-bg'), color: token('notify-warning-color') }
    case 'danger':
      return { background: token('notify-danger-bg'), color: token('notify-danger-color') }
    default:
      // 旧版未知类型没有匹配色板，回落到基础文字色且不铺背景。
      return { background: 'transparent', color: token('notify-text-color') }
  }
})

type NotifyPalette = NotifyType | 'default'
type NotifyRole = keyof typeof notifyTheme

/** 类型色板的 role；未知类型没有背景色板，只回落到基础文字色。 */
const typeRoleNames = {
  primary: { bg: 'primary-bg', rootColor: 'primary-color', textColor: 'text-primary-color' },
  success: { bg: 'success-bg', rootColor: 'success-color', textColor: 'text-success-color' },
  warning: { bg: 'warning-bg', rootColor: 'warning-color', textColor: 'text-warning-color' },
  danger: { bg: 'danger-bg', rootColor: 'danger-color', textColor: 'text-danger-color' }
} as const

const palette = computed<NotifyPalette>(() => {
  switch (state.value.type) {
    case 'primary':
    case 'success':
    case 'warning':
    case 'danger':
      return state.value.type
    default:
      return 'default'
  }
})

interface NotifyTypeStyle {
  bg: NotifyRole | ''
  rootColor: NotifyRole
  textColor: NotifyRole
}

const typeStyle = computed<NotifyTypeStyle>(() => {
  if (palette.value === 'default')
    return {
      bg: '',
      rootColor: 'text-color',
      textColor: 'text-text-color'
    }
  const key = palette.value
  return typeRoleNames[key]
})

const floating = computed(() => state.value.variant === 'floating')

const iconName = computed(() => {
  switch (state.value.type) {
    case 'success':
      return 'check-circle-fill'
    case 'warning':
      return 'exclamation-circle-fill'
    case 'danger':
      return 'close-circle-fill'
    default:
      return 'info-circle-fill'
  }
})

const rootColor = computed(() =>
  state.value.color ? state.value.color : state.value.variant === 'floating' ? token('notify-floating-color') : typePalette.value.color
)

/** 根节点与文本节点的颜色 role：floating 覆盖类型色，未知类型回落到基础文字色。 */
const rootColorRole = computed<NotifyRole>(() => (floating.value ? 'floating-color' : typeStyle.value.rootColor))
const textColorRole = computed<NotifyRole>(() => (floating.value ? 'text-floating-color' : typeStyle.value.textColor))

/** 前缀图标仍使用类型主色，其余文字使用卡片正文色。 */
const iconColor = computed(() => (state.value.color ? state.value.color : typePalette.value.color))
const iconSize = computed(() => token('notify-icon-size'))

/** 图标间距只落在前缀与关闭按钮各自的单侧外边距上，由 SCSS Token 承载。 */
const prefixClass = computed(() => ['wd-notify__prefix', theme.class('prefix-spacing').value])
const prefixStyle = computed(() => styleToString(theme.style('prefix-spacing').value))
const closeClass = computed(() => ['wd-notify__close', theme.class('close-spacing').value])
const closeStyle = computed(() => styleToString(theme.style('close-spacing').value))

/** 文本节点的修饰类只在对应条件出现，属性值由 SCSS Token 或回退样式承载。 */
const textClass = computed(() => [
  'wd-notify__text',
  state.value.color ? '' : theme.class(textColorRole.value).value,
  theme.class('text-font-size').value,
  theme.class('text-line-height').value
])
const textStyle = computed(() =>
  styleToString({
    ...(state.value.color ? { color: state.value.color } : theme.style(textColorRole.value).value),
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value,
    'white-space': 'nowrap',
    overflow: 'hidden',
    'text-overflow': 'ellipsis'
  })
)

/** 根背景按“传入值 → floating 令牌 → 类型令牌”优先级解析，floating 令牌保留 componentBackground。 */
function rootBackgroundStyle(): Record<string, string> {
  if (state.value.background) return { 'background-color': state.value.background }
  if (floating.value) {
    const roleBackground = theme.style('floating-bg').value
    const legacyBackground = componentBackground(tokens.value, 'notify-floating-bg')
    if (!roleBackground['background-color']) return {}
    return legacyBackground.startsWith('var(') ? { 'background-color': legacyBackground } : roleBackground
  }
  const backgroundRole = typeStyle.value.bg
  if (!backgroundRole) return { 'background-color': 'transparent' }
  return theme.style(backgroundRole).value
}

const rootClass = computed(() => {
  const classes = ['wd-notify', `wd-notify--${state.value.type}`, `wd-notify--${state.value.position}`]
  if (floating.value) {
    classes.push('wd-notify--floating')
    classes.push(theme.class('floating-radius').value)
    classes.push(theme.class('floating-shadow').value)
    classes.push(theme.class('floating-margin-left').value)
    classes.push(theme.class('floating-margin-right').value)
    if (!state.value.background) classes.push(theme.class('floating-bg').value)
  } else if (!state.value.background) {
    const backgroundRole = typeStyle.value.bg
    if (backgroundRole) classes.push(theme.class(backgroundRole).value)
  }
  if (!state.value.color) classes.push(theme.class(rootColorRole.value).value)
  classes.push(theme.class('font-size').value)
  classes.push(theme.class('line-height').value)
  classes.push(theme.class('padding').value)
  if (props.customClass) classes.push(props.customClass)
  return classes.filter(Boolean).join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('padding').value,
    ...theme.style('font-size').value,
    ...theme.style('line-height').value,
    ...(state.value.color ? { color: state.value.color } : theme.style(rootColorRole.value).value),
    ...rootBackgroundStyle(),
    'box-sizing': 'border-box'
  }
  if (floating.value) {
    Object.assign(
      style,
      theme.style('floating-radius').value,
      theme.style('floating-shadow').value,
      theme.style('floating-margin-left').value,
      theme.style('floating-margin-right').value
    )
  }
  return styleToString(style) + props.customStyle
})

/** 读取令牌里的 px 数值；非 px 值回退到旧版默认间距，避免拼接出非法坐标。 */
function pxValue(value: string, fallback: number): number {
  if (!/^-?(?:\d+(?:\.\d+)?|\.\d+)px$/.test(value.trim()) && value.trim() !== '0') return fallback
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const popupStyle = computed(() => {
  const { position, safeHeight, variant } = state.value
  const floatingGap = variant === 'floating' ? pxValue(token('notify-floating-margin-vertical'), 12) : 0
  const style: Record<string, string> = {
    overflow: 'visible',
    'background-color': 'transparent',
    padding: '0px'
  }
  if (position === 'bottom') {
    style['margin-bottom'] = `${insets.value.bottom + floatingGap}px`
  } else {
    const safe = typeof safeHeight === 'number' && Number.isFinite(safeHeight) ? safeHeight : 0
    style['margin-top'] = `${insets.value.top + safe + floatingGap}px`
  }
  return styleToString(style)
})

watch(
  () => props.visible,
  (value) => {
    controlledVisible.value = value
  }
)

/** 注入模式由通道驱动显隐；事件同步给仍在监听 v-model 的父级。 */
watch(
  () => (channelRef.value ? channelRef.value.state.value.visible : null),
  (value, oldValue) => {
    if (!componentActive || value === null || oldValue === null || value === oldValue) return
    emit('update:visible', value)
  }
)

function requestClose() {
  if (!componentActive) return
  const channel = channelRef.value
  if (channel) {
    closeNotifyChannel(channel)
    return
  }
  // 受控模式等待父级更新；不改本地的 controlledVisible。
  emit('update:visible', false)
}

function handleClose() {
  requestClose()
}

function handlePopupUpdate(value: boolean) {
  if (!componentActive) return
  if (value) {
    const channel = channelRef.value
    if (channel) {
      channel.state.value = { ...channel.state.value, visible: true }
    } else {
      emit('update:visible', true)
    }
    return
  }
  requestClose()
}

function handleClick(event: NotifyClickEvent) {
  if (!componentActive) return
  const callback = state.value.onClick
  if (typeof callback === 'function') {
    callback(event)
    return
  }
  emit('click', event)
}

/** 与旧版一致：回调存在时替代对应 emit，不双发。 */
function handleOpened() {
  if (!componentActive || !active.value) return
  const callback = state.value.onOpened
  const channel = channelRef.value
  if (channel && typeof callback === 'function') {
    if (channel.openedRequest === channel.request) return
    channel.openedRequest = channel.request
  }
  if (typeof callback === 'function') {
    callback()
    return
  }
  emit('opened')
}

function handleClosed() {
  if (!componentActive || !active.value || state.value.visible) return
  const callback = state.value.onClosed
  const channel = channelRef.value
  if (channel && typeof callback === 'function') {
    if (channel.closedRequest === channel.request) return
    channel.closedRequest = channel.request
  }
  if (typeof callback === 'function') {
    callback()
    return
  }
  emit('closed')
}

function handleError(error: NotifyPortalError) {
  if (!componentActive) return
  emit('error', error)
}

onMounted(() => {
  insets.value = readNotifyWindowInsets()
})

onBeforeUnmount(() => {
  componentActive = false
})
</script>

<style lang="scss">
@use './index.scss';
</style>

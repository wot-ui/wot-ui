<template>
  <view
    :class="['wd-keyboard__key-wrapper', wrapperClass]"
    :style="wrapperStyle"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchCancel"
    @pointerdown="handlePointerDown"
    @click="handleClick"
  >
    <!-- 0×0 探针：只有真实渲染的图标/加载指示器才建立主题读取，未显示时不计算 revision。 -->
    <WotStyleResolver
      v-if="showIcon && resolveIconSize"
      :key="iconSizeRevision"
      :class="['wd-keyboard__key-icon', theme.class('key-icon-font-size').value]"
      :revision="iconSizeRevision"
      :properties="['font-size']"
      @resolved="onIconSizeResolved"
    />
    <WotStyleResolver
      v-if="props.loading && resolveLoadingColor"
      :key="loadingColorRevision"
      :class="['wd-keyboard__key-loading', theme.class('key-loading-color').value]"
      :revision="loadingColorRevision"
      :properties="['color']"
      @resolved="onLoadingColorResolved"
    />
    <view :class="['wd-keyboard__key', keyClass]" :style="keyStyle">
      <wd-loading v-if="props.loading" class="wd-keyboard__key-loading" :size="28" :color="loadingColor" />
      <wd-icon v-else-if="props.type === 'delete' && !props.text" class="wd-keyboard__key-icon" name="del" :size="iconSize" :color="iconColor" />
      <wd-icon v-else-if="props.type === 'extra' && !props.text" class="wd-keyboard__key-icon" name="keyboard" :size="iconSize" :color="iconColor" />
      <text v-else :class="['wd-keyboard__key-text', textClass]" :style="textStyle">{{ props.text }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import WdLoading from '../../wd-loading/wd-loading.vue'
import WdIcon from '../../wd-icon/wd-icon.vue'
import { keyProps, type KeyboardKeyType } from './types'
import { isKeyTouchMoved, readKeyTouchPoint, type KeyTouchPoint } from './touch'
import { styleToString } from '../../../common/props'
import type { ComponentCssToken } from '../../../styles/theme'
import { useComponentTheme } from '../../../styles/theme-role'
import { keyboardTheme } from '../theme.generated'
import WotStyleResolver from '../../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../../styles/use-resolved-style'
import { useGlobalConfig } from '../../../composables/use-global-config'

defineOptions({ name: 'wd-key', styleIsolation: 'isolated' })

const props = defineProps(keyProps)
const emit = defineEmits<{
  press: [text: string | number, type: KeyboardKeyType]
}>()

const { tokens: themeTokens } = useGlobalConfig()
const theme = useComponentTheme(keyboardTheme)

/**
 * Key 自有的触摸状态。旧版依赖 useTouch 的 direction，等幅对角移动不会取消；这里改为任意
 * 实际位移即取消。`tracking` 保证一次触摸至多产生一次 press，重复 touchend、touchcancel
 * 与卸载都只清理状态。
 */
const active = ref(false)
let tracking = false
let startPoint: KeyTouchPoint | null = null
let suppressUnknownClick = false

function markTouchHandled() {
  // #ifdef WEB
  suppressUnknownClick = true
  // #endif
}

function resetTouchState() {
  tracking = false
  active.value = false
  startPoint = null
  suppressUnknownClick = false
}

function handleTouchStart(event: TouchEvent) {
  markTouchHandled()
  if (tracking) {
    active.value = false
    tracking = false
    startPoint = null
    return
  }
  tracking = true
  active.value = true
  startPoint = readKeyTouchPoint(event)
}

function handleTouchMove(event: TouchEvent) {
  if (!tracking) return
  const current = readKeyTouchPoint(event)
  if (!current || !startPoint) return
  if (isKeyTouchMoved(startPoint, current)) {
    markTouchHandled()
    active.value = false
    tracking = false
    startPoint = null
  }
}

function handleTouchEnd() {
  if (!tracking) return
  markTouchHandled()
  const shouldPress = active.value
  tracking = false
  active.value = false
  startPoint = null
  // 只在按下后没有移动、没有取消时派发，且一次触摸只派发一次。
  if (shouldPress) emit('press', props.text, props.type)
}

function handleTouchCancel() {
  markTouchHandled()
  tracking = false
  active.value = false
  startPoint = null
}

function handlePointerDown(event: Event) {
  // #ifdef WEB
  const pointerType = (event as { pointerType?: unknown }).pointerType
  if (typeof pointerType === 'string' && pointerType !== '' && pointerType !== 'touch') {
    suppressUnknownClick = false
  }
  // #endif
}

function handleClick(event?: Event) {
  // #ifdef WEB
  const candidate = event as
    | {
        pointerType?: unknown
        detail?: unknown
        sourceCapabilities?: { firesTouchEvents?: unknown } | null
      }
    | undefined
  let source: 'touch' | 'non-touch' | 'unknown' = 'unknown'
  if (candidate) {
    if (candidate.pointerType === 'touch') {
      source = 'touch'
    } else if (typeof candidate.pointerType === 'string' && candidate.pointerType !== '') {
      source = 'non-touch'
    } else if (candidate.pointerType === '' && candidate.detail === 0) {
      source = 'non-touch'
    } else if (candidate.sourceCapabilities && typeof candidate.sourceCapabilities.firesTouchEvents === 'boolean') {
      source = candidate.sourceCapabilities.firesTouchEvents ? 'touch' : 'non-touch'
    }
  }
  if (source === 'touch') {
    suppressUnknownClick = false
    return
  }
  if (source === 'unknown') {
    if (suppressUnknownClick) {
      suppressUnknownClick = false
      return
    }
  } else {
    suppressUnknownClick = false
  }
  emit('press', props.text, props.type)
  // #endif
}

onBeforeUnmount(resetTouchState)

const isClose = computed(() => props.type === 'close')
const isDelete = computed(() => props.type === 'delete')
/** loading 分支独立于文字/图标；图标只在文案为空时出现。 */
const showIcon = computed(() => !props.loading && (props.type === 'delete' || props.type === 'extra') && !props.text)

/**
 * 文字色由 Keyboard 通过 color prop 注入（跨组件边界传具体值，与原生 placeholder-style 同理）；
 * 独立使用或未注入时回落到令牌默认值，避免依赖父级继承。
 */
const textColorToken = computed<ComponentCssToken>(() => (isClose.value ? 'keyboard-key-primary-color' : 'keyboard-color'))
const textColor = computed(() => {
  const tokens = themeTokens.value
  const textMain = tokens['text-main']
  return props.color || tokens[textColorToken.value] || (textMain === undefined || textMain === '' ? '#1D1F29FF' : textMain)
})
/** 图标与加载指示器接收具体色；CSS 已接管时由各自的探针读回，未验收平台仍是当前主题值。 */
const iconColor = computed(() => textColor.value)

const iconSizeRevision = computed(() => (showIcon.value ? JSON.stringify([themeTokens.value['keyboard-key-icon-size']]) : ''))
const {
  enabled: resolveIconSize,
  value: iconSize,
  onResolved: onIconSizeResolved
} = useResolvedStyleProperty(
  'font-size',
  iconSizeRevision,
  computed(() => themeTokens.value['keyboard-key-icon-size']),
  computed(() => theme.enabled('key-icon-font-size').value)
)

const loadingColorRevision = computed(() => (props.loading ? JSON.stringify([themeTokens.value['keyboard-key-primary-color']]) : ''))
const {
  enabled: resolveLoadingColor,
  value: loadingColor,
  onResolved: onLoadingColorResolved
} = useResolvedStyleProperty(
  'color',
  loadingColorRevision,
  computed(() => themeTokens.value['keyboard-key-primary-color']),
  computed(() => theme.enabled('key-loading-color').value)
)

/** 删除/关闭键、车牌键与普通键各自消费一套字号/行高/字重令牌。 */
const fontRoles = computed(() => {
  if (isDelete.value || isClose.value) {
    return {
      size: 'key-delete-font-size' as const,
      lineHeight: 'key-delete-line-height' as const,
      weight: 'key-delete-font-weight' as const
    }
  }
  if (props.isCar) {
    return {
      size: 'key-car-font-size' as const,
      lineHeight: 'key-car-line-height' as const,
      weight: 'key-font-weight' as const
    }
  }
  return { size: 'key-font-size' as const, lineHeight: 'key-line-height' as const, weight: 'key-font-weight' as const }
})
const textFontRoles = computed(() => {
  if (isDelete.value || isClose.value) {
    return {
      size: 'key-text-delete-font-size' as const,
      lineHeight: 'key-text-delete-line-height' as const,
      weight: 'key-text-delete-font-weight' as const
    }
  }
  if (props.isCar) {
    return {
      size: 'key-text-car-font-size' as const,
      lineHeight: 'key-text-car-line-height' as const,
      weight: 'key-text-font-weight' as const
    }
  }
  return { size: 'key-text-font-size' as const, lineHeight: 'key-text-line-height' as const, weight: 'key-text-font-weight' as const }
})
const fontStyle = computed(() => ({
  ...theme.style(textFontRoles.value.size).value,
  ...theme.style(textFontRoles.value.lineHeight).value,
  ...theme.style(textFontRoles.value.weight).value
}))

const keyFontStyle = computed(() => ({
  ...theme.style(fontRoles.value.size).value,
  ...theme.style(fontRoles.value.lineHeight).value,
  ...theme.style(fontRoles.value.weight).value
}))

const backgroundRole = computed(() =>
  isClose.value
    ? active.value
      ? ('key-primary-bg-active' as const)
      : ('key-primary-bg' as const)
    : active.value
    ? ('key-bg-active' as const)
    : ('key-bg' as const)
)

const wrapperClass = computed(() => {
  const classes = ['wd-key-wrapper', 'wd-keyboard__key-wrapper', theme.class('key-wrapper-padding').value]
  if (props.large) classes.push('wd-key-wrapper--large')
  if (props.isCar) classes.push('wd-key-wrapper--car')
  return classes
})

const keyClass = computed(() => {
  const classes = [
    'wd-key',
    'wd-keyboard__key',
    theme.class(fontRoles.value.size).value,
    theme.class(fontRoles.value.lineHeight).value,
    theme.class(fontRoles.value.weight).value,
    theme.class(backgroundRole.value).value,
    theme.class('key-radius').value
  ]
  if (props.large) classes.push('wd-key--large')
  if (isDelete.value) classes.push('wd-key--delete')
  if (isClose.value) classes.push('wd-key--close')
  if (props.isCar) classes.push('is-car')
  if (active.value) classes.push('wd-key--active')
  // large 键绝对定位填满右侧栏，高度由定位决定，不消费 key-height。
  if (!props.large) classes.push(theme.class('key-height').value)
  return classes
})

const textClass = computed(() => [
  'wd-keyboard__key-text',
  theme.class(textFontRoles.value.size).value,
  theme.class(textFontRoles.value.lineHeight).value,
  theme.class(textFontRoles.value.weight).value
])

/** 间距是 0 上/左 + 令牌右/下的派生组合：未验收平台输出该具体值，已验收时交给 SCSS 落点。 */
const wrapperStyle = computed(() => {
  const padding = themeTokens.value['keyboard-key-padding']
  const base = styleToString({
    ...theme.style('key-wrapper-padding', { fallback: `0px ${padding} ${padding} 0px` }).value,
    'box-sizing': 'border-box'
  })
  if (props.large) {
    return `${base}width:100%;flex-grow:1;flex-shrink:1;flex-basis:0%;`
  }
  const width = props.isCar ? (props.wider ? '20%' : '10%') : props.wider ? '66.6667%' : '33.3333%'
  return `${base}width:${width};flex-grow:0;flex-shrink:0;flex-basis:auto;`
})

const keyStyle = computed(() => {
  const base = styleToString({
    ...theme.style(backgroundRole.value).value,
    ...theme.style('key-radius').value,
    ...keyFontStyle.value
  })
  if (!props.large) return `${base}${styleToString(theme.style('key-height').value)}`
  // 旧版 large 按键绝对定位填满右侧栏格；right/bottom 让出一格间距，属于几何定位。
  const gap = themeTokens.value['keyboard-key-padding']
  return `${base}position:absolute;top:0;left:0;right:${gap};bottom:${gap};width:auto;height:auto;`
})

const textStyle = computed(() =>
  styleToString({
    color: textColor.value,
    ...fontStyle.value,
    'text-align': 'center'
  })
)
</script>

<style lang="scss">
@use './index.scss';
</style>

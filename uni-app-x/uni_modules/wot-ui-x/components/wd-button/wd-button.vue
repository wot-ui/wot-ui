<template>
  <view
    ref="rootElement"
    :class="['wd-button', props.block ? 'wd-button--block' : '', ...getRootTokenClasses(pressed), props.customClass]"
    :style="getRootStyle(pressed)"
    @touchstart="handleTouchStart"
    @touchend="handlePressEnd"
    @touchmove="resetPress"
    @touchcancel="resetPress"
    @mousedown="handleMouseDown"
    @mouseup="handlePressEnd"
    @mouseleave="resetPress"
  >
    <WotStyleResolver
      v-if="(props.loading || props.icon) && resolveIndicator"
      :key="indicatorRevision"
      :class="[
        'wd-button__appearance',
        tokenClass(getTextColorToken(pressed), 'wd-button__appearance'),
        tokenClass(`button-size-icon-${effectiveSize}`, 'wd-button__appearance'),
        'wd-button__appearance--loading-size'
      ]"
      :revision="indicatorRevision"
      :properties="['color', 'font-size', 'width']"
      @resolved="onIndicatorResolved"
    />
    <view class="wd-button__content">
      <!-- 前置图标/加载器：保持默认插槽在模板中唯一，兼容小程序与原生端单插槽编译约束 -->
      <view v-if="hasIndicator && !isIconEnd" :class="['wd-button__icon', iconSpacingClass]" :style="iconSpacingStyle">
        <wd-loading
          v-if="props.loading && props.loadingProps"
          class="wd-button__loading"
          v-bind="customLoadingProps"
          :size="customLoadingProps.size"
          :color="customLoadingProps.color"
        />
        <loading
          v-else-if="props.loading"
          :class="[
            'wd-button__loading-native',
            themedClass('button-loading-size', 'width', 'button.loading', 'wd-button__loading-native'),
            loadingHeightClass
          ]"
          :style="loadingStyle"
        />
        <wd-icon v-else class="wd-button__glyph" :name="props.icon" :size="iconSize" :color="indicatorColor" />
      </view>
      <text
        v-if="hasText"
        :class="[
          'wd-button__text',
          themedClass(getTextColorToken(pressed), 'color', 'button.text', 'wd-button__text'),
          themedClass(`button-font-size-${effectiveSize}`, 'font-size', 'button.text', 'wd-button__text')
        ]"
        :style="getTextStyle(pressed)"
      >
        <slot>{{ props.text }}</slot>
      </text>
      <!-- 后置图标/加载器：iconPlacement 为 end 时图标与加载态均置于文本之后 -->
      <view v-if="hasIndicator && isIconEnd" :class="['wd-button__icon', iconSpacingClass]" :style="iconSpacingStyle">
        <wd-loading
          v-if="props.loading && props.loadingProps"
          class="wd-button__loading"
          v-bind="customLoadingProps"
          :size="customLoadingProps.size"
          :color="customLoadingProps.color"
        />
        <loading
          v-else-if="props.loading"
          :class="[
            'wd-button__loading-native',
            themedClass('button-loading-size', 'width', 'button.loading', 'wd-button__loading-native'),
            loadingHeightClass
          ]"
          :style="loadingStyle"
        />
        <wd-icon v-else class="wd-button__glyph" :name="props.icon" :size="iconSize" :color="indicatorColor" />
      </view>
    </view>
    <!-- 两层必须为直接兄弟：App 的 z-index 只在同层生效。原生层仅包含直接文本。 -->
    <!-- #ifdef MP-WEIXIN -->
    <button
      :id="props.buttonId"
      :class="[
        'wd-button__native',
        themedClass(effectiveRound ? 'button-radius-full' : 'button-radius-main', 'border-radius', 'button.native', 'wd-button__native')
      ]"
      :style="nativeStyle"
      :disabled="blocked"
      :form-type="blocked ? undefined : props.formType"
      :hover-class="blocked ? 'none' : 'wd-button__native--active'"
      :hover-start-time="props.hoverStartTime"
      :hover-stay-time="props.hoverStayTime"
      :hover-stop-propagation="props.hoverStopPropagation"
      @click="handleClick"
      :open-type="blocked ? undefined : props.openType"
      :lang="props.lang"
      :session-from="props.sessionFrom"
      :send-message-title="props.sendMessageTitle"
      :send-message-path="props.sendMessagePath"
      :send-message-img="props.sendMessageImg"
      :show-message-card="props.showMessageCard"
      :app-parameter="props.appParameter"
      @getuserinfo="emit('getuserinfo', $event)"
      @contact="emit('contact', $event)"
      @getphonenumber="emit('getphonenumber', $event)"
      @getrealtimephonenumber="emit('getrealtimephonenumber', $event)"
      @error="emit('error', $event)"
      @launchapp="emit('launchapp', $event)"
      @opensetting="emit('opensetting', $event)"
      @chooseavatar="emit('chooseavatar', $event)"
      @agreeprivacyauthorization="emit('agreeprivacyauthorization', $event)"
    >
      {{ props.text }}
    </button>
    <!-- #endif -->
    <!-- #ifndef MP-WEIXIN -->
    <button
      :id="props.buttonId"
      :class="[
        'wd-button__native',
        themedClass(effectiveRound ? 'button-radius-full' : 'button-radius-main', 'border-radius', 'button.native', 'wd-button__native')
      ]"
      :style="nativeStyle"
      :disabled="blocked"
      :form-type="blocked ? undefined : props.formType"
      :hover-class="blocked ? 'none' : 'wd-button__native--active'"
      :hover-start-time="props.hoverStartTime"
      :hover-stay-time="props.hoverStayTime"
      :hover-stop-propagation="props.hoverStopPropagation"
      @click="handleClick"
      :open-type="nativeOpenType"
      @agreeprivacyauthorization="emit('agreeprivacyauthorization', $event)"
    >
      {{ props.text }}
    </button>
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
/**
 * Button 按钮
 * @description 按钮用于触发一个操作，如提交表单。
 * @property {String} customStyle 根节点自定义样式
 * @property {String} customClass 根节点外部样式类
 * @property {String} openType = [feedback|share|getUserInfo|contact|getPhoneNumber|getRealtimePhoneNumber|launchApp|openSetting|chooseAvatar|agreePrivacyAuthorization] 原生开放能力，具体可用值由目标平台决定
 * @property {String} formType = [submit|reset] 原生 form 提交或重置动作
 * @property {String} lang = [zh_CN|zh_TW|en] 微信用户信息语言
 * @property {String} sessionFrom 微信客服会话来源
 * @property {String} sendMessageTitle 微信客服消息卡片标题
 * @property {String} sendMessagePath 微信客服消息卡片路径
 * @property {String} sendMessageImg 微信客服消息卡片图片
 * @property {Boolean} showMessageCard 是否显示微信客服会话消息卡片
 * @property {String} appParameter 微信打开 App 时传递的参数
 * @property {Boolean} hoverStopPropagation 是否阻止按钮祖先出现点击态
 * @property {String} type = [primary|success|info|warning|danger] 按钮类型
 * @property {String} variant = [base|plain|dashed|soft|subtle|text] 按钮变体
 * @property {String} size = [mini|small|medium|large] 按钮尺寸
 * @property {Boolean} round 是否使用全圆角
 * @property {Boolean} disabled 是否禁用
 * @property {Boolean} loading 是否加载中，同时阻止点击事件
 * @property {String} loadingColor 加载图标颜色
 * @property {Object} loadingProps 自定义加载指示器配置
 * @property {Boolean} block 是否撑满父容器
 * @property {Boolean} hairline 是否使用 0.5px 细边框
 * @property {String} icon 前置图标名称或图片路径
 * @property {String} text 默认按钮文字；默认插槽优先
 * @property {String} buttonId 按钮节点标识
 * @property {Number} hoverStartTime 点击态出现延迟，单位 ms
 * @property {Number} hoverStayTime 点击态保留时间，单位 ms
 * @event {Function} click 点击按钮时触发
 * @event {Function} getuserinfo 用户点击该按钮时返回获取到的用户信息
 * @event {Function} contact 客服消息回调
 * @event {Function} getphonenumber 获取用户手机号回调
 * @event {Function} getrealtimephonenumber 手机号实时验证回调
 * @event {Function} error 使用开放能力发生错误时回调
 * @event {Function} launchapp 打开 App 成功回调
 * @event {Function} opensetting 打开授权设置页后回调
 * @event {Function} chooseavatar 获取用户头像回调
 * @event {Function} agreeprivacyauthorization 用户同意隐私协议回调
 */
import { computed, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import { buttonProps } from './types'
import { useGlobalConfig } from '../../composables/use-global-config'
import { styleToString } from '../../common/props'
import { componentBackground, type ComponentCssToken } from '../../styles/theme'
import { useComponentTheme } from '../../styles/theme-role'
import { buttonTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useExplicitStyle } from '../../styles/use-explicit-style'

defineOptions({
  name: 'wd-button',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class'],
  // #ifdef MP-WEIXIN
  // 让组件内的原生 button 能关联外部原生 form。
  behaviors: ['wx://form-field-button']
  // #endif
})
const props = defineProps(buttonProps)
const emit = defineEmits([
  'click',
  'getuserinfo',
  'contact',
  'getphonenumber',
  'getrealtimephonenumber',
  'error',
  'launchapp',
  'opensetting',
  'chooseavatar',
  'agreeprivacyauthorization'
])
const blocked = computed(() => props.disabled || props.loading)
// 视觉层使用解析后的主题色，不能由 hover-class 覆盖内联颜色或依赖原生文本继承。
const pressed = ref(false)
let touching = false
let startTimer: ReturnType<typeof setTimeout> | undefined
let stayTimer: ReturnType<typeof setTimeout> | undefined
let lastTouchTime = 0

function resetPress() {
  clearTimeout(startTimer)
  clearTimeout(stayTimer)
  startTimer = undefined
  stayTimer = undefined
  touching = false
  pressed.value = false
}

function handlePressStart() {
  if (blocked.value) return
  resetPress()
  touching = true
  startTimer = setTimeout(() => {
    startTimer = undefined
    pressed.value = true
    // 快速轻点也保留一次反馈，与旧版 hover 的延迟出现行为一致。
    if (!touching) handlePressEnd()
  }, Math.max(0, props.hoverStartTime))
}

function handleTouchStart(event: { touches: { length: number } }) {
  lastTouchTime = Date.now()
  if (event.touches.length > 1) {
    resetPress()
    return
  }
  handlePressStart()
}

function handlePressEnd() {
  touching = false
  if (!pressed.value) return
  clearTimeout(stayTimer)
  stayTimer = setTimeout(resetPress, Math.max(0, props.hoverStayTime))
}

function handleMouseDown(event: { button: number }) {
  // #ifdef WEB
  // 触屏浏览器随后合成的鼠标事件不应重复启动点击态。
  if (event.button === 0 && Date.now() - lastTouchTime > 500) handlePressStart()
  // #endif
}
watch(blocked, (value) => {
  if (value) resetPress()
})
onBeforeUnmount(resetPress)
// 微信参数由模板分支显式绑定，其他平台只在 App 传递隐私能力。
const nativeOpenType = computed(() => {
  // #ifdef APP
  if (!blocked.value && props.openType === 'agreePrivacyAuthorization') return props.openType
  // #endif
  return undefined
})
const slots = useSlots()
const { config, tokens } = useGlobalConfig()
const theme = useComponentTheme(buttonTheme)
const roleBySignature = new Map(
  Object.entries(buttonTheme).map(([role, definition]) => [
    [definition.token, definition.consumer, definition.property, definition.selector].join('|'),
    role as keyof typeof buttonTheme
  ])
)
const roleFor = (name: ComponentCssToken, consumer: string, property: string, selector: string) =>
  roleBySignature.get([name, consumer, property, selector].join('|'))
const effectiveType = computed(() => props.type || config.value.button.type || 'primary')
const effectiveSize = computed(() => props.size || config.value.button.size || 'medium')
const effectiveVariant = computed(() => props.variant || config.value.button.variant || 'base')
const effectiveRound = computed(() => props.round ?? config.value.button.round ?? false)
const hasText = computed(() => !!slots.default || !!props.text)
/** 是否渲染图标或加载指示器 */
const hasIndicator = computed(() => !!(props.loading || props.icon))
/** 图标及加载器是否后置显示 */
const isIconEnd = computed(() => props.iconPlacement === 'end')
const transparentBorder = computed(() => tokens.value['base-transparent'])
function getTextColorToken(active: boolean): ComponentCssToken {
  return effectiveVariant.value === 'base'
    ? effectiveType.value === 'info'
      ? 'button-info-color'
      : 'button-main-color'
    : active
    ? `button-${effectiveType.value}-color-active`
    : `button-${effectiveType.value}-color`
}
function tokenClass(name: ComponentCssToken, node = 'wd-button') {
  return node + '--' + name.slice('button-'.length)
}
function roleClass(name: ComponentCssToken, consumer: string, property: string, selector: string, explicitStyle = '') {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.class(role, { explicit: explicitStyle }).value : ''
}
function roleStyle(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.style(role).value : {}
}
function enabled(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.enabled(role).value : false
}
function themedClass(name: ComponentCssToken, property: string, consumer: string, node = 'wd-button', explicitStyle = '') {
  return roleClass(name, consumer, property, '.' + tokenClass(name, node), explicitStyle)
}
function fallback(name: ComponentCssToken, property: string, consumer: string, node = 'wd-button') {
  return roleStyle(name, consumer, property, '.' + tokenClass(name, node))
}
const indicatorColorToken = computed(() => getTextColorToken(pressed.value))
const iconSizeToken = computed<ComponentCssToken>(() => `button-size-icon-${effectiveSize.value}`)
const indicatorRevision = computed(() => {
  if (!props.loading && !props.icon) return ''
  return JSON.stringify([
    indicatorColorToken.value,
    tokens.value[indicatorColorToken.value],
    iconSizeToken.value,
    tokens.value[iconSizeToken.value],
    tokens.value['button-loading-size']
  ])
})
const indicatorColorBridge = useResolvedStyleProperty(
  'color',
  indicatorRevision,
  computed(() => tokens.value[indicatorColorToken.value]),
  computed(() =>
    enabled(indicatorColorToken.value, 'button.indicator', 'color', '.' + tokenClass(indicatorColorToken.value, 'wd-button__appearance'))
  )
)
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  indicatorRevision,
  computed(() => tokens.value[iconSizeToken.value]),
  computed(() => enabled(iconSizeToken.value, 'button.icon', 'font-size', '.' + tokenClass(iconSizeToken.value, 'wd-button__appearance')))
)
const loadingSizeBridge = useResolvedStyleProperty(
  'width',
  indicatorRevision,
  computed(() => tokens.value['button-loading-size']),
  computed(() => enabled('button-loading-size', 'button.loading', 'width', '.wd-button__appearance--loading-size'))
)
const indicatorColor = indicatorColorBridge.value
const iconSize = iconSizeBridge.value
const resolveIndicator = computed(() => indicatorColorBridge.enabled.value || iconSizeBridge.enabled.value || loadingSizeBridge.enabled.value)
function onIndicatorResolved(values: Record<string, string>, revision?: string) {
  indicatorColorBridge.onResolved(values, revision)
  iconSizeBridge.onResolved(values, revision)
  loadingSizeBridge.onResolved(values, revision)
}
function getTextStyle(active: boolean) {
  return styleToString({
    ...fallback(getTextColorToken(active), 'color', 'button.text', 'wd-button__text'),
    ...fallback(`button-font-size-${effectiveSize.value}`, 'font-size', 'button.text', 'wd-button__text')
  })
}
/** 前置图标沿用已准入的 spacing-${size} 修饰类；后置图标走具体主题值驱动左外边距，不挂载右间距类 */
const iconSpacingClass = computed(() =>
  hasText.value && !isIconEnd.value ? themedClass(`button-spacing-${effectiveSize.value}`, 'margin-right', 'button.icon', 'wd-button__icon') : ''
)
const iconSpacingStyle = computed(() => {
  if (!hasText.value) {
    return styleToString(isIconEnd.value ? { 'margin-left': '0px' } : { 'margin-right': '0px' })
  }
  if (isIconEnd.value) {
    const spacing = tokens.value[`button-spacing-${effectiveSize.value}`]
    return spacing ? styleToString({ 'margin-left': spacing }) : ''
  }
  return styleToString(fallback(`button-spacing-${effectiveSize.value}`, 'margin-right', 'button.icon', 'wd-button__icon'))
})
const loadingHeightSelector = '.wd-button__loading-native--loading-height'
const loadingHeightClass = computed(() => roleClass('button-loading-size', 'button.loading', 'height', loadingHeightSelector))
const loadingStyle = computed(() =>
  styleToString({
    ...fallback('button-loading-size', 'width', 'button.loading', 'wd-button__loading-native'),
    ...roleStyle('button-loading-size', 'button.loading', 'height', loadingHeightSelector),
    'border-color': props.loadingColor || indicatorColor.value
  })
)
// 不修改调用方配置；undefined 不抹掉按钮默认值，size=0 等显式值保留。
const customLoadingProps = computed(() => ({
  ...props.loadingProps,
  size: props.loadingProps?.size ?? loadingSizeBridge.value.value,
  color: props.loadingProps?.color ?? (props.loadingColor || indicatorColor.value)
}))
// 内联覆盖原生默认皮肤，包括 disabled 默认背景；不通过 opacity 隐藏命中层。
const nativeStyle = computed(() =>
  styleToString({
    'background-color': 'transparent',
    'border-color': 'transparent',
    'border-width': '0px',
    color: 'transparent',
    ...fallback(effectiveRound.value ? 'button-radius-full' : 'button-radius-main', 'border-radius', 'button.native', 'wd-button__native')
  })
)
function getRootTokens(active: boolean) {
  const variant = effectiveVariant.value
  const activeSuffix = active ? '-active' : ''
  const hasBorder = variant === 'plain' || variant === 'dashed' || variant === 'subtle'
  let background: ComponentCssToken = `button-${effectiveType.value}-bg${activeSuffix}`
  if (variant === 'plain' || variant === 'dashed' || variant === 'text') background = `button-${effectiveType.value}-plain-bg${activeSuffix}`
  if (variant === 'soft' || variant === 'subtle') background = `button-${effectiveType.value}-soft-bg${activeSuffix}`
  return {
    background,
    border: hasBorder ? (`button-${effectiveType.value}-plain-border${props.hairline ? '' : activeSuffix}` as ComponentCssToken) : undefined,
    radius: (effectiveRound.value ? 'button-radius-full' : 'button-radius-main') as ComponentCssToken,
    height: `button-height-${effectiveSize.value}` as ComponentCssToken,
    padding: (hasText.value ? `button-padding-${effectiveSize.value}` : `button-only-icon-padding-${effectiveSize.value}`) as ComponentCssToken
  }
}
function getRootTokenClasses(active: boolean) {
  const selected = getRootTokens(active)
  const rootClass = (name: ComponentCssToken, property: string) => themedClass(name, property, 'button.root', 'wd-button', props.customStyle)
  return [
    rootClass(selected.background, 'background-color'),
    ...(selected.border ? [rootClass(selected.border, 'border-color')] : []),
    rootClass(selected.radius, 'border-radius'),
    rootClass(selected.height, 'height'),
    rootClass(selected.padding, 'padding'),
    ...(props.disabled ? [rootClass('button-disabled', 'opacity')] : [])
  ]
}
function getRootStyle(active: boolean) {
  const selected = getRootTokens(active)
  const variant = effectiveVariant.value
  const hasBorder = selected.border !== undefined
  const rootFallback = (name: ComponentCssToken, property: string) => fallback(name, property, 'button.root')
  const background = rootFallback(selected.background, 'background-color')
  // 新 SCSS 尚未准入时保留旧 51 背景入口；候选/已验收路径不再写默认内联。
  if (
    variant === 'base' &&
    effectiveType.value === 'primary' &&
    !enabled(selected.background, 'button.root', 'background-color', '.' + tokenClass(selected.background))
  )
    background['background-color'] = componentBackground(tokens.value, selected.background)
  return (
    styleToString({
      ...background,
      // 旧版 hairline 的边框规则在 active 后覆盖，按下仍保持常态边框色。
      ...(selected.border ? rootFallback(selected.border, 'border-color') : { 'border-color': transparentBorder.value }),
      'border-style': variant === 'dashed' ? 'dashed' : 'solid',
      'border-width': hasBorder ? (props.hairline ? '0.5px' : '1px') : '0px',
      ...rootFallback(selected.radius, 'border-radius'),
      ...rootFallback(selected.height, 'height'),
      ...rootFallback(selected.padding, 'padding'),
      ...(props.disabled ? rootFallback('button-disabled', 'opacity') : {})
    }) + props.customStyle
  )
}

const rootElement = ref<unknown>(null)
useExplicitStyle(
  rootElement,
  () => props.customStyle,
  () => [getRootTokenClasses(pressed.value), getRootStyle(pressed.value), props.customClass, props.block],
  [
    'height',
    'background',
    'background-color',
    'border',
    'border-width',
    'border-style',
    'border-top',
    'border-right',
    'border-bottom',
    'border-left',
    'border-top-width',
    'border-right-width',
    'border-bottom-width',
    'border-left-width',
    'border-top-style',
    'border-right-style',
    'border-bottom-style',
    'border-left-style',
    'border-color',
    'border-top-color',
    'border-right-color',
    'border-bottom-color',
    'border-left-color',
    'border-radius',
    'border-top-left-radius',
    'border-top-right-radius',
    'border-bottom-left-radius',
    'border-bottom-right-radius',
    'padding',
    'padding-top',
    'padding-right',
    'padding-bottom',
    'padding-left',
    'opacity'
  ]
)

/** 加载中与禁用态都不向外派发点击，保留原始事件参数。 */
function handleClick(event: unknown) {
  if (!props.disabled && !props.loading) emit('click', event)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

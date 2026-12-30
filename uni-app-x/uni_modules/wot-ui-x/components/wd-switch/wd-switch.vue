<template>
  <view :class="['wd-switch', rootClass, props.customClass]" :style="rootStyle" @click="handleClick">
    <WotStyleResolver
      v-if="transitionDurationCssEnabled"
      :key="transitionDurationRevision"
      class="wd-switch__inner-duration-probe"
      :revision="transitionDurationRevision"
      :properties="['transition-duration']"
      @resolved="onTransitionDurationResolved"
    />
    <WotStyleResolver
      v-if="transitionDurationCssEnabled"
      :key="transitionDurationRevision"
      class="wd-switch__action-duration-probe"
      :revision="transitionDurationRevision"
      :properties="['transition-duration']"
      @resolved="onTransitionDurationResolved"
    />
    <!-- 内层预留操作块空间；宽高、内边距与圆角全部由逻辑层按 px 计算，不使用 em/calc/百分比 -->
    <view :id="innerId" :class="['wd-switch__inner', ...innerTokenClasses]" :style="innerStyle">
      <view v-if="innerIcon" :class="['wd-switch__inner-icon', ...iconSpacingClasses]" :style="iconSpacingStyle">
        <WotStyleResolver
          v-if="resolveInnerIcon"
          :key="iconRevision"
          :class="['wd-switch__inner-icon', innerIconColorSelector.slice(1)]"
          :revision="iconRevision"
          :properties="['color']"
          @resolved="onInnerIconResolved"
        />
        <wd-icon class="wd-switch__inner-icon-output" :name="innerIcon" :size="iconSize" :color="innerIconColor" />
      </view>
      <text v-else :class="['wd-switch__inner-text', ...innerTextClasses]" :style="innerTextStyle">{{ innerText }}</text>
    </view>
    <!-- 操作块用具体 px 的 transform 定位，动画只改位移，不依赖 deep 或百分比 left -->
    <view :class="['wd-switch__action', ...actionTokenClasses]" :style="actionStyle">
      <wd-loading v-if="props.loading" v-bind="customLoadingProps" />
      <view v-else-if="actionIcon" :class="['wd-switch__action-icon', ...actionIconClasses]">
        <WotStyleResolver
          v-if="resolveActionIcon"
          :key="iconRevision"
          :class="['wd-switch__action-icon', ACTION_ICON_COLOR_SELECTOR.slice(1)]"
          :revision="iconRevision"
          :properties="['color']"
          @resolved="onActionIconResolved"
        />
        <wd-icon class="wd-switch__action-icon-output" :name="actionIcon" :size="actionIconSize" :color="actionIconColor" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, getCurrentInstance, nextTick, onBeforeMount, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import { switchProps, type SwitchValue } from './types'
import { formatSwitchPx, parseSwitchPx, resolveSwitchSize, resolveSwitchLength } from './style-length'
import { resolveSwitchLoadingProps } from './loading-props'
import { callSwitchBeforeChange } from './interceptor'
import { createSwitchId } from './id'
import { createSwitchMeasure, readSwitchInnerRect, resolveActionOffset, resolveInnerMinWidth, type SwitchGeometry } from './measure'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSwitchTheme } from '../../styles/generated/theme-web-switch.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { switchTheme } from './theme.generated'

defineOptions({ name: 'wd-switch', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

/** 旧 `$opacity-overlay`；x 主题未生成同名键，作为局部默认值参与加载态透明度。 */
const SWITCH_LOADING_OPACITY = '0.75'

const props = defineProps(switchProps)
const effectiveDisabled = useFormDisabled(props)
const emit = defineEmits<{
  'update:modelValue': [value: SwitchValue]
  change: [payload: { value: SwitchValue }]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSwitchTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSwitchTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(switchTheme, themeTokens)

/** 主题尺寸无法换算为像素时回落到 26px。 */
const size = computed(() => resolveSwitchSize(props.size, parseSwitchPx(themeTokens.value['switch-size']) ?? 26))
const sizePx = computed(() => size.value.px)
const topBottomPadding = computed(() => resolveSwitchLength(themeTokens.value['switch-top-bottom-padding'], sizePx.value, 2))
const leftRightPadding = computed(() => resolveSwitchLength(themeTokens.value['switch-left-right-padding'], sizePx.value, 8))
const dimension = (
  name:
    | 'switch-size-inner-height'
    | 'switch-size-inner-min-width'
    | 'switch-size-action-height'
    | 'switch-size-action-width'
    | 'switch-size-icon'
    | 'switch-size-action-icon',
  fallback: number
) => resolveSwitchLength(themeTokens.value[name], sizePx.value, fallback)
const innerHeight = computed(() => dimension('switch-size-inner-height', sizePx.value + topBottomPadding.value * 2))
const innerMinWidth = computed(() => dimension('switch-size-inner-min-width', resolveInnerMinWidth(sizePx.value, topBottomPadding.value)))
const actionSize = computed(() => dimension('switch-size-action-width', sizePx.value))
const actionHeight = computed(() => dimension('switch-size-action-height', sizePx.value))
const iconSize = computed(() => formatSwitchPx(dimension('switch-size-icon', sizePx.value * 0.5)))
const actionIconSize = computed(() => formatSwitchPx(dimension('switch-size-action-icon', sizePx.value * 0.5)))

/** 状态只由 modelValue 与 activeValue 的严格相等决定，`0` / `'0'` / `false` 互不相等。 */
const isActive = computed(() => props.modelValue === props.activeValue)
/** 只有显式 square 覆盖全圆角；非法 shape 与 round 表现一致。 */
const isSquare = computed(() => props.shape === 'square')
const innerIcon = computed(() => (isActive.value ? props.activeIcon : props.inactiveIcon))
const innerText = computed(() => (isActive.value ? props.activeText : props.inactiveText))
const actionIcon = computed(() => (isActive.value ? props.activeActionIcon : props.inactiveActionIcon))

/** 普通视觉属性走生成的 role；未验收平台继续用同值内联回退。 */
function tokenClass(role: keyof typeof switchTheme) {
  return theme.class(role).value
}
function fallback(role: keyof typeof switchTheme) {
  return theme.style(role).value
}
const transitionDurationCssEnabled = computed(
  () => theme.enabled('transition-duration-inner').value && theme.enabled('transition-duration-action').value
)
const transitionDurationRevision = computed(() =>
  JSON.stringify(['switch-transition-duration', themeTokens.value['switch-transition-duration'], transitionDurationCssEnabled.value])
)
const transitionDurationBridge = useResolvedStyleProperty(
  'transition-duration',
  transitionDurationRevision,
  computed(() => themeTokens.value['switch-transition-duration']),
  transitionDurationCssEnabled
)
const transitionDuration = transitionDurationBridge.value
function onTransitionDurationResolved(values: Record<string, string>, revision?: string) {
  transitionDurationBridge.onResolved(values, revision)
}

const ACTION_ICON_COLOR_SELECTOR = '.wd-switch__action-icon--color'
const innerIconColorRole = computed<'color-active-icon' | 'color-inactive-icon'>(() => (isActive.value ? 'color-active-icon' : 'color-inactive-icon'))
const innerIconColorSelector = computed(() => switchTheme[innerIconColorRole.value].selector)
const hasIcon = computed(() => Boolean(innerIcon.value || actionIcon.value))
/** 图标没有实际显示节点时不建立主题读取版本。 */
const iconRevision = computed(() =>
  hasIcon.value
    ? JSON.stringify([
        innerIcon.value,
        innerIconColorRole.value,
        theme.use(innerIconColorRole.value).value,
        actionIcon.value,
        theme.use('color-action-icon').value
      ])
    : ''
)
const innerIconColorFallback = computed(() => readThemeToken(themeTokens.value, switchTheme[innerIconColorRole.value].token))
const innerIconColorEnabled = computed(() => theme.enabled(innerIconColorRole.value).value)
const innerIconColorBridge = useResolvedStyleProperty('color', iconRevision, innerIconColorFallback, innerIconColorEnabled)
const actionIconColorBridge = useResolvedStyleProperty('color', iconRevision, theme.use('color-action-icon'), theme.enabled('color-action-icon'))
// wd-icon 的 color 是组件内联消费：最终色由内部 CSS 探针解析后再转交。
const innerIconColor = innerIconColorBridge.value
const actionIconColor = actionIconColorBridge.value
const resolveInnerIcon = computed(() => Boolean(innerIcon.value) && innerIconColorBridge.enabled.value)
const resolveActionIcon = computed(() => Boolean(actionIcon.value) && actionIconColorBridge.enabled.value)
function onInnerIconResolved(values: Record<string, string>, revision?: string) {
  innerIconColorBridge.onResolved(values, revision)
}
function onActionIconResolved(values: Record<string, string>, revision?: string) {
  actionIconColorBridge.onResolved(values, revision)
}

const rootClass = computed(() => {
  const classes = ['wd-switch', `wd-switch--${props.shape}`]
  if (effectiveDisabled.value) classes.push('is-disabled', 'wd-switch--disabled')
  if (props.loading) classes.push('is-loading', 'wd-switch--loading')
  classes.push(isActive.value ? 'is-active' : 'is-inactive')
  return classes.join(' ')
})

/** 加载态透明度是本地常量，优先于禁用态令牌；两者互斥，避免同名声明重复。 */
const rootStyle = computed(() => {
  const style: Record<string, string> = { 'font-size': size.value.fontSize }
  if (props.loading) style.opacity = SWITCH_LOADING_OPACITY
  else if (effectiveDisabled.value) Object.assign(style, fallback('disabled'))
  return styleToString(style) + props.customStyle
})

/** 关闭态背景交给令牌；开态背景仍走旧 51 背景入口，自定义色优先。 */
const innerTokenClasses = computed(() => {
  const classes: string[] = []
  if (!isActive.value) classes.push(tokenClass('color-inactive-bg'))
  else if (!props.activeColor) classes.push(tokenClass('color-active-bg'))
  if (isSquare.value) classes.push(tokenClass('radius'))
  return classes
})

const innerStyle = computed(() => {
  const padding = topBottomPadding.value
  const reserved = actionSize.value + padding
  const start = isActive.value ? leftRightPadding.value : reserved
  const end = isActive.value ? reserved : leftRightPadding.value
  const currentColor = isActive.value ? props.activeColor : props.inactiveColor
  const background: Record<string, string> = currentColor
    ? { 'background-color': currentColor }
    : isActive.value
    ? theme.enabled('color-active-bg').value
      ? {}
      : { 'background-color': componentBackground(themeTokens.value, 'switch-color-active-bg') }
    : fallback('color-inactive-bg')
  return styleToString({
    ...background,
    // 基础态即全圆角，只有 shape=square 才改用小圆角令牌。
    ...(isSquare.value ? fallback('radius') : fallback('radius-full')),
    height: formatSwitchPx(innerHeight.value),
    'min-width': formatSwitchPx(innerMinWidth.value),
    'padding-top': formatSwitchPx(padding),
    'padding-bottom': formatSwitchPx(padding),
    'padding-left': formatSwitchPx(start),
    'padding-right': formatSwitchPx(end),
    // 尺寸和内边距须立即参与测量，避免微信首次布局测到过渡中的宽度；transition 保持字符串简写具体值。
    transition: `background-color ${transitionDuration.value} ease`
  })
})

const textColorRole = computed<'color-inner-active-text' | 'color-inner-inactive-text'>(() =>
  isActive.value ? 'color-inner-active-text' : 'color-inner-inactive-text'
)
const innerTextClasses = computed(() => [
  tokenClass('inner-font-size'),
  tokenClass(textColorRole.value),
  // 只有实际使用 spacing 的一侧挂令牌类，另一侧保持 0px。
  isActive.value ? tokenClass('spacing-text-right') : tokenClass('spacing-text-left')
])
const innerTextStyle = computed(() =>
  styleToString({
    ...fallback('inner-font-size'),
    ...fallback(textColorRole.value),
    ...(isActive.value ? { 'margin-left': '0px', ...fallback('spacing-text-right') } : { ...fallback('spacing-text-left'), 'margin-right': '0px' })
  })
)

/** 图标与文案同侧留出 spacing，避免圆形滑块压住内容。 */
const iconSpacingClasses = computed(() => [isActive.value ? tokenClass('spacing-content-icon-right') : tokenClass('spacing-content-icon-left')])
const iconSpacingStyle = computed(() =>
  styleToString(
    isActive.value
      ? { 'margin-left': '0px', ...fallback('spacing-content-icon-right') }
      : { ...fallback('spacing-content-icon-left'), 'margin-right': '0px' }
  )
)

const instance = getCurrentInstance()
const scope = instance?.proxy
const switchId = createSwitchId()
const innerId = `${switchId}-inner`

/** null 表示尚未测到或测量失败，此时用最小宽度兜底，不产生 NaN。 */
const geometry = shallowRef<SwitchGeometry | null>(null)
const animated = ref(false)

const actionTokenClasses = computed(() => {
  const classes = [tokenClass('color-action-bg')]
  if (isSquare.value) classes.push(tokenClass('radius-action'))
  return classes
})
const actionIconClasses = computed(() => [tokenClass('color-action-icon')])

const actionStyle = computed(() => {
  const padding = topBottomPadding.value
  const innerWidth = geometry.value ? geometry.value.innerWidth : innerMinWidth.value
  const offset = isActive.value ? resolveActionOffset({ innerWidth, actionSize: actionSize.value, padding }) : 0
  return styleToString({
    top: formatSwitchPx(Math.max(0, (innerHeight.value - actionHeight.value) / 2)),
    left: formatSwitchPx(padding),
    width: formatSwitchPx(actionSize.value),
    height: formatSwitchPx(actionHeight.value),
    ...fallback('color-action-bg'),
    ...(isSquare.value ? fallback('radius-action') : fallback('radius-action-full')),
    transform: `translateX(${formatSwitchPx(offset)})`,
    'transition-property': 'transform',
    // 首次放置不做动画，只在测量完成后启用时长，因此保持内联具体值。
    'transition-duration': animated.value ? transitionDuration.value : '0s',
    'transition-timing-function': 'ease'
  })
})

const customLoadingProps = computed(() => resolveSwitchLoadingProps(props.loadingProps, actionIconSize.value))

const measure = createSwitchMeasure(
  (id, done) => readSwitchInnerRect(scope, id, done),
  (value, animate) => {
    geometry.value = value
    animated.value = animate && value !== null
  },
  innerId
)

const MEASURE_RETRY_LIMIT = 2
const MEASURE_RETRY_DELAY = 50
let mounted = false
let disposed = false
let requestToken = 0
let retryTimer: ReturnType<typeof setTimeout> | undefined

function clearRetry() {
  if (retryTimer === undefined) return
  clearTimeout(retryTimer)
  retryTimer = undefined
}

/**
 * 有界重试：只在布局尚未就绪时补测，不在隐藏或失败后无限轮询。
 * animation=false 用于首次放置，避免从兜底坐标滑入。
 */
function requestMeasure(animation: boolean, retries = MEASURE_RETRY_LIMIT) {
  if (!mounted || disposed) return
  const ticket = ++requestToken
  clearRetry()
  void nextTick().then(() => {
    if (!mounted || disposed || ticket !== requestToken) return
    void measure.update(animation).then((result) => {
      if (result !== null || retries <= 0 || !mounted || disposed || ticket !== requestToken) return
      retryTimer = setTimeout(() => {
        retryTimer = undefined
        if (!mounted || disposed || ticket !== requestToken) return
        requestMeasure(animation, retries - 1)
      }, MEASURE_RETRY_DELAY)
    })
  })
}

/** 每次点击取一个代次；新请求、外部值变化与卸载都会让旧回调失效。 */
let requestTicket = 0

watch(effectiveDisabled, () => invalidateRequest(), { flush: 'sync' })

function invalidateRequest() {
  requestTicket++
}

/**
 * 点击：禁用会作废待决请求，加载只阻止新动作。受控值只在父级回写后变化。
 */
function handleClick() {
  if (disposed || effectiveDisabled.value || props.loading) return
  const startModelValue = props.modelValue
  const startActiveValue = props.activeValue
  const startInactiveValue = props.inactiveValue
  const nextValue: SwitchValue = isActive.value ? props.inactiveValue : props.activeValue
  const ticket = ++requestTicket
  callSwitchBeforeChange(props.beforeChange, [nextValue], {
    accept() {
      if (disposed || effectiveDisabled.value || ticket !== requestTicket) return
      // 等待期间外部改了受控值或档位，按新状态作废，避免提交过期目标。
      if (props.modelValue !== startModelValue || props.activeValue !== startActiveValue || props.inactiveValue !== startInactiveValue) return
      emit('update:modelValue', nextValue)
      emit('change', { value: nextValue })
    },
    reject() {
      // 拦截返回假值、reject 或同步抛错：只丢弃本次请求，不提交也不发事件。
    }
  })
}

/** 初始值既不是 activeValue 也不是 inactiveValue 时校正为非激活值并补发同样两个事件。 */
onBeforeMount(() => {
  const { modelValue, activeValue, inactiveValue } = props
  if (modelValue !== activeValue && modelValue !== inactiveValue) {
    emit('update:modelValue', inactiveValue)
    emit('change', { value: inactiveValue })
  }
})

watch(
  () => [props.modelValue, props.activeValue, props.inactiveValue],
  () => {
    invalidateRequest()
  },
  { flush: 'sync' }
)

watch(
  () => [
    props.modelValue,
    props.activeValue,
    props.inactiveValue,
    props.activeText,
    props.inactiveText,
    props.activeIcon,
    props.inactiveIcon,
    props.size,
    props.shape,
    themeTokens.value
  ],
  () => {
    animated.value = geometry.value !== null
    requestMeasure(true)
  }
)

onMounted(() => {
  mounted = true
  requestMeasure(false)
})

onBeforeUnmount(() => {
  disposed = true
  invalidateRequest()
  requestToken++
  clearRetry()
  measure.dispose()
})
</script>

<style lang="scss">
@use './index.scss';
</style>

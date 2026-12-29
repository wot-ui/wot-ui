<template>
  <view :id="rootId" :class="['wd-slide-verify', rootClass]" :style="rootStyle">
    <view v-if="!isPass" class="wd-slide-verify__text" :style="promptStyle">
      <text v-if="isDragging && props.slideText" :class="promptClasses" :style="promptTextStyle">{{ props.slideText }}</text>
      <slot v-else name="text">
        <text :class="promptClasses" :style="promptTextStyle">{{ displayText }}</text>
      </slot>
    </view>

    <!-- 滑过区域：宽度 = 当前位移 + 滑块尺寸，滑块贴住其右边缘 -->
    <view :class="['wd-slide-verify__track', trackTokenClasses]" :style="trackStyle">
      <view v-if="isPass" class="wd-slide-verify__track-text" :style="trackTextStyle">
        <slot name="success-text">
          <text :class="['wd-slide-verify__track-text-inner', successTextTokenClasses]" :style="successTextStyle">{{ displaySuccessText }}</text>
        </slot>
      </view>

      <!-- 滑块：唯一可触摸区域；成功态图标由 success-icon 插槽优先 -->
      <view
        :class="['wd-slide-verify__button', buttonTokenClasses]"
        :style="buttonStyle"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="handleTouchEnd"
        @touchcancel="handleTouchCancel"
      >
        <slot v-if="isPass" name="success-icon">
          <!-- 成功图标只有真实渲染时才建立读取：普通/成功颜色与成功尺寸经探针读回最终计算值。 -->
          <WotStyleResolver
            v-if="resolveSuccessProbe"
            :key="successIconRevision"
            :class="['wd-slide-verify__button-icon', 'wd-slide-verify__button-icon--success-color', 'wd-slide-verify__button-icon--success-size']"
            :revision="successIconRevision"
            :properties="['color', 'font-size']"
            @resolved="onSuccessProbeResolved"
          />
          <view
            v-if="successIconMode === 'class'"
            :class="['wd-slide-verify__button-icon', 'wd-slide-verify__button-icon--success', ...successIconClasses, ...successIconTokenClasses]"
            :style="successIconBoxStyle"
          />
          <wd-icon
            v-else
            :class="['wd-slide-verify__button-icon', 'wd-slide-verify__button-icon--success', ...successIconTokenClasses]"
            :name="props.successIcon"
            :size="successSizeValue"
            :color="successColorValue"
          />
        </slot>
        <slot v-else name="icon">
          <WotStyleResolver
            v-if="resolveIconProbe"
            :key="iconColorRevision"
            :class="['wd-slide-verify__button-icon', 'wd-slide-verify__button-icon--color']"
            :revision="iconColorRevision"
            :properties="['color']"
            @resolved="onIconColorResolved"
          />
          <view v-if="iconMode === 'class'" :class="['wd-slide-verify__button-icon', ...iconClasses, ...iconTokenClasses]" :style="iconBoxStyle" />
          <wd-icon
            v-else
            :class="['wd-slide-verify__button-icon', ...iconTokenClasses]"
            :name="props.icon"
            :size="iconSize"
            :color="iconColorValue"
          />
        </slot>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import WdIcon from '../wd-icon/wd-icon.vue'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { componentBackground, type ComponentCssToken } from '../../styles/theme'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { isThemeStyleEnabled, themeStyleClass } from '../../styles/theme-style'
import { slideVerifyProps, type SlideVerifyExpose, type SlideVerifyIconMode } from './types'
import { useComponentTheme } from '../../styles/theme-role'
import { slideVerifyTheme } from './theme.generated'
import { createSlideVerifyId } from './id'
import { SLIDE_VERIFY_RESET_DURATION, SLIDE_VERIFY_RESET_TRANSITION, formatSlideVerifyPx, resolveSlideVerifyPx } from './style-values'
import { createSlideVerifyMeasure, isSlideVerifyGeometryUsable, readSlideVerifyRect, type SlideVerifyGeometry } from './measure'
import { isSlideVerifyTouchReleased, readSlideVerifyTouchPoint, stopSlideVerifyTouch, type SlideVerifyTouchEvent } from './gesture'
import {
  SLIDE_VERIFY_CLASS_ICON_WARNING,
  isSlideVerifyClassIconSupported,
  resolveSlideVerifyIconClasses,
  resolveSlideVerifyIconMode,
  resolveSlideVerifyIconSize
} from './icon'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('slide-verify')

defineOptions({ name: 'wd-slide-verify', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

/** 滑块边框宽度，对应旧 pixelBorderSurround 的 $stroke-main。 */
const SLIDE_VERIFY_BUTTON_BORDER_WIDTH = '1px'

const props = defineProps(slideVerifyProps)
const emit = defineEmits<{
  success: []
  fail: []
}>()

const { tokens: themeTokens } = useGlobalConfig()
const theme = useComponentTheme(slideVerifyTheme)

/**
 * 普通视觉属性统一走令牌通道：SCSS 平坦 BEM 修饰类给出落点，未验收平台继续输出具体值内联回退，
 * 内联值与旧版等价；几何测量与原生参数仍读具体令牌。
 */
function tokenClass(name: ComponentCssToken, consumer: string, property: string, selector: string, explicitStyle = '') {
  return themeStyleClass(() => themeTokens.value, name, consumer, property, selector, explicitStyle)
}

const instance = getCurrentInstance()
const scope = instance?.proxy
const rootId = createSlideVerifyId()

/** 实测几何；null 表示尚未获得有效尺寸，此时不判定成功。 */
const geometry = ref<SlideVerifyGeometry | null>(null)
/** 当前位移（px） */
const currentPosition = ref(0)
/** 本次拖动开始时的位移 */
const startPosition = ref(0)
/** 本次拖动起始触点 X */
const touchStartX = ref(0)
/** 发起拖动的手指 identifier；null 表示平台未提供 */
const activeIdentifier = ref<number | null>(null)
/** 是否已验证成功 */
const isPass = ref(false)
/** 是否正在拖动 */
const isDragging = ref(false)
/** 是否处于回弹/复位过渡 */
const isResetting = ref(false)

let resetTimer: ReturnType<typeof setTimeout> | null = null
let warnedUnmeasured = false
let warnedClassIcon = false

const maxPosition = computed(() => geometry.value?.maxPosition ?? 0)

/** 滑块尺寸 = 实测高度；未测量时回落组件高度令牌，避免首帧出现 0 尺寸滑块。 */
const boxSize = computed(() => {
  const height = geometry.value?.height
  return height !== undefined && height > 0 ? height : resolveSlideVerifyPx(themeTokens.value['slide-verify-height'], 40)
})

const isDisabled = computed(() => props.disabled || isPass.value)

const displayText = computed(() => (typeof props.text === 'string' && props.text !== '' ? props.text : translate('text')))
const displaySuccessText = computed(() =>
  typeof props.successText === 'string' && props.successText !== '' ? props.successText : translate('successText')
)

/** 公开 backgroundColor 优先；未显式设置时由新 CSS 消费或旧背景入口提供。 */
const backgroundColorStyle = computed((): Record<string, string> => {
  if (typeof props.backgroundColor === 'string' && props.backgroundColor !== '') return { background: props.backgroundColor }
  return isThemeStyleEnabled('slide-verify-bg', 'slide-verify.root', 'background', '.wd-slide-verify--bg')
    ? {}
    : { background: componentBackground(themeTokens.value, 'slide-verify-bg') }
})
/** 公开 activeBackgroundColor 优先于主题色；未验收平台继续输出具体主题值。 */
const activeBackgroundValue = computed(() => {
  if (typeof props.activeBackgroundColor === 'string' && props.activeBackgroundColor !== '') return props.activeBackgroundColor
  return theme.style('track-bg').value.background ?? ''
})

const rootTokenClasses = computed(() => {
  const classes = [theme.class('radius', { explicit: props.customStyle }).value]
  if (!props.backgroundColor)
    classes.push(tokenClass('slide-verify-bg', 'slide-verify.root', 'background', '.wd-slide-verify--bg', props.customStyle))
  // 禁用透明度只落在 is-disabled 时的主题修饰类上，状态类保持原样。
  if (props.disabled) classes.push(theme.class('disabled-opacity', { explicit: props.customStyle }).value)
  return classes.filter(Boolean)
})

const rootClass = computed(() => [
  'wd-slide-verify',
  ...rootTokenClasses.value,
  {
    'is-disabled': props.disabled,
    'is-success': isPass.value,
    'is-dragging': isDragging.value
  },
  props.customClass
])

const rootStyle = computed(() => {
  const style: Record<string, string> = {
    // height / width 是适配键：测量与首帧几何依赖最终有效像素，保留具体值。
    height: themeTokens.value['slide-verify-height'],
    width: themeTokens.value['slide-verify-width'],
    ...backgroundColorStyle.value,
    ...theme.style('radius').value
  }
  // 旧版 .is-disabled 的 opacity 来自组件令牌；成功态不额外降透明度。
  if (props.disabled) Object.assign(style, theme.style('disabled-opacity').value)
  return styleToString(style) + props.customStyle
})

const trackTokenClasses = computed(() =>
  [
    'wd-slide-verify__track',
    // 位置为 0 时轨道必须透明，不声明该令牌落点；非零状态交给 SCSS 接管。
    currentPosition.value === 0 ? '' : theme.class('track-bg').value,
    theme.class('track-radius').value
  ].filter(Boolean)
)

const trackStyle = computed(() => {
  const style: Record<string, string> = {
    // 位移与滑块尺寸参与几何计算，继续输出具体 px。
    width: formatSlideVerifyPx(currentPosition.value + boxSize.value),
    height: formatSlideVerifyPx(boxSize.value)
  }
  // 位置为 0：不声明令牌落点，用具体 transparent 保持旧版“未拖动不露激活色”的状态覆盖。
  // 非零：显式 activeBackgroundColor 优先；否则交给 SCSS 落点，未验收平台回退当前主题具体值。
  if (currentPosition.value === 0) style.background = 'transparent'
  else {
    if (typeof props.activeBackgroundColor === 'string' && props.activeBackgroundColor !== '') style.background = props.activeBackgroundColor
    else Object.assign(style, theme.style('track-bg').value)
  }
  Object.assign(style, theme.style('track-radius').value)
  style.transition = isResetting.value ? SLIDE_VERIFY_RESET_TRANSITION : 'none'
  return styleToString(style)
})

// 拖动时在滑块较宽的一侧显示提示，沿用对应底色上的文案样式。
const isPromptOnTrack = computed(() => isDragging.value && currentPosition.value > maxPosition.value / 2)
const promptStyle = computed(() => {
  if (!isDragging.value) return ''
  return isPromptOnTrack.value
    ? styleToString({ overflow: 'hidden', 'z-index': '1', right: formatSlideVerifyPx(maxPosition.value + boxSize.value - currentPosition.value) })
    : styleToString({ overflow: 'hidden', left: formatSlideVerifyPx(currentPosition.value + boxSize.value) })
})

// 拖动提示尚无独立的 CSS 准入，使用当前主题具体值，不复用常态或已通过节点的开关。
const promptClasses = computed(() => {
  if (isDragging.value) return ['wd-slide-verify__text-inner', 'wd-slide-verify__text-inner--dragging']
  return [
    'wd-slide-verify__text-inner',
    theme.class('text-color').value,
    theme.class('text-font-size').value,
    theme.class('text-line-height').value
  ].filter(Boolean)
})

const promptTextStyle = computed(() => {
  if (isDragging.value) {
    return styleToString({
      color: theme.use(isPromptOnTrack.value ? 'success-text-color' : 'text-color').value,
      'font-size': theme.use('text-font-size').value,
      'line-height': theme.use('text-line-height').value
    })
  }
  return styleToString({
    ...theme.style('text-color').value,
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value
  })
})

const trackTextStyle = computed(() =>
  styleToString({
    width: '100%',
    height: formatSlideVerifyPx(boxSize.value)
  })
)

const successTextTokenClasses = computed(() => ['wd-slide-verify__track-text-inner', theme.class('success-text-color').value].filter(Boolean))

const successTextStyle = computed(() =>
  styleToString({
    ...theme.style('success-text-color').value,
    // 成功文案字号/行高来自基础排版键，不在本组件声明的三元组内，保留具体值。
    'font-size': themeTokens.value['typography-body-size-main'],
    'line-height': themeTokens.value['typography-body-line-height-size-main']
  })
)

const buttonTokenClasses = computed(() =>
  [
    'wd-slide-verify__button',
    theme.class('button-bg').value,
    theme.class('button-border-color').value,
    theme.class('button-shadow').value,
    // size 的 width / height 共用一个修饰类，SCSS 内同时声明两个方向。
    theme.class('button-width').value,
    theme.class('button-radius').value
  ].filter(Boolean)
)

const buttonStyle = computed(() =>
  styleToString({
    ...theme.style('button-width').value,
    ...theme.style('button-height').value,
    ...theme.style('button-bg').value,
    ...theme.style('button-radius').value,
    'border-width': SLIDE_VERIFY_BUTTON_BORDER_WIDTH,
    'border-style': 'solid',
    ...theme.style('button-border-color').value,
    ...theme.style('button-shadow').value
  })
)

/**
 * 图标普通/成功态颜色与成功态尺寸都是 wd-icon 的原生参数（color/size）：
 * 修饰类给出 SCSS 落点，同时用受控探针读回最终计算值回填 :color/:size；
 * 探针查询开关与 SCSS 落点同源（isThemeStyleEnabled）。未显示图标或插槽替换时不建探针。
 */
const iconTokenClasses = computed(() => [theme.class('button-color').value].filter(Boolean))
const successIconTokenClasses = computed(() =>
  [
    theme.class('button-success-color').value,
    // 尺寸只查询 font-size：width/height 与 size 同源派生，逐条交公共分类，不造无效查询。
    theme.class('success-size-font-size').value
  ].filter(Boolean)
)
const buttonColor = theme.use('button-color')
const buttonSuccessColor = theme.use('button-success-color')

const iconMode = computed(() => resolveSlideVerifyIconMode({ name: props.icon, cssIcon: props.cssIcon, iconPrefix: props.iconPrefix }))
const successIconMode = computed(() => resolveSlideVerifyIconMode({ name: props.successIcon, cssIcon: props.cssIcon, iconPrefix: props.iconPrefix }))
const iconClasses = computed(() => resolveSlideVerifyIconClasses({ name: props.icon, cssIcon: props.cssIcon, iconPrefix: props.iconPrefix }))
const successIconClasses = computed(() =>
  resolveSlideVerifyIconClasses({ name: props.successIcon, cssIcon: props.cssIcon, iconPrefix: props.iconPrefix })
)

const slots = useSlots()
const showIconNode = computed(() => !isPass.value && !slots.icon)
const showSuccessIconNode = computed(() => isPass.value && !slots['success-icon'])
const iconColorEnabled = computed(() => showIconNode.value && theme.enabled('button-color').value)
const successColorEnabled = computed(() => showSuccessIconNode.value && theme.enabled('button-success-color').value)
const hasExplicitSuccessSize = computed(
  () => props.successIconSize !== undefined && props.successIconSize !== null && String(props.successIconSize) !== ''
)
const baseIconSize = computed(() => resolveSlideVerifyIconSize(undefined, themeTokens.value['slide-verify-success-icon-size']))
const iconSize = computed(() => resolveSlideVerifyIconSize(props.iconSize, themeTokens.value['slide-verify-success-icon-size']))
/** 成功图标尺寸：显式 successIconSize 优先；未显式时由 --success-size 的 font-size 落点接管。 */
const successIconSizeFallback = computed(() =>
  hasExplicitSuccessSize.value
    ? resolveSlideVerifyIconSize(props.successIconSize, themeTokens.value['slide-verify-success-icon-size'])
    : baseIconSize.value
)
const successSizeEnabled = computed(() => showSuccessIconNode.value && !hasExplicitSuccessSize.value && theme.enabled('success-size-font-size').value)
const iconColorRevision = computed(() => (showIconNode.value ? JSON.stringify([buttonColor.value]) : ''))
const successIconRevision = computed(() =>
  showSuccessIconNode.value ? JSON.stringify([buttonSuccessColor.value, successIconSizeFallback.value]) : ''
)
const iconColorBridge = useResolvedStyleProperty('color', iconColorRevision, buttonColor, iconColorEnabled)
const successColorBridge = useResolvedStyleProperty('color', successIconRevision, buttonSuccessColor, successColorEnabled)
const successSizeBridge = useResolvedStyleProperty('font-size', successIconRevision, successIconSizeFallback, successSizeEnabled)
const iconColorValue = iconColorBridge.value
const successColorValue = successColorBridge.value
const successSizeValue = successSizeBridge.value
const resolveIconProbe = computed(() => iconColorBridge.enabled.value)
const resolveSuccessProbe = computed(() => successColorBridge.enabled.value || successSizeBridge.enabled.value)
function onIconColorResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
}
function onSuccessProbeResolved(values: Record<string, string>, revision?: string) {
  successColorBridge.onResolved(values, revision)
  successSizeBridge.onResolved(values, revision)
}
const iconBoxStyle = computed(() => styleToString({ width: iconSize.value, height: iconSize.value }))
/** class 模式盒子：尺寸与 :size 同源；--success-size 接管后让位给 SCSS 的 width/height。 */
const successIconBoxStyle = computed(() =>
  successSizeBridge.enabled.value ? '' : styleToString({ width: successSizeValue.value, height: successSizeValue.value })
)

/** 类图标在非 Web 平台无法命中使用者样式；每实例只提示一次，不阻塞内置图标与插槽。 */
const supportsClassIcon = isSlideVerifyClassIconSupported()
watch(
  [iconMode, successIconMode],
  () => {
    if (supportsClassIcon || warnedClassIcon) return
    if (iconMode.value !== 'class' && successIconMode.value !== 'class') return
    warnedClassIcon = true
    console.warn(SLIDE_VERIFY_CLASS_ICON_WARNING)
  },
  { immediate: true }
)

const measurement = createSlideVerifyMeasure(
  (id, done) => readSlideVerifyRect(scope, id, done),
  (value) => {
    geometry.value = value
    currentPosition.value = isPass.value ? value?.maxPosition ?? 0 : Math.min(currentPosition.value, value?.maxPosition ?? 0)
  },
  rootId
)

/**
 * 实测容器宽高。并发调用时旧 Promise 结束、只提交最新结果；
 * 超时、查询失败、卸载都会让 Promise 结束，不会悬挂。
 */
const init = async (): Promise<void> => {
  await measurement.update()
}

onMounted(() => {
  void init()
})

watch(
  () => [themeTokens.value['slide-verify-height'], themeTokens.value['slide-verify-width'], props.customStyle],
  async () => {
    await nextTick()
    void init()
  }
)

function clearResetTimer() {
  if (resetTimer === null) return
  clearTimeout(resetTimer)
  resetTimer = null
}

/** 停在 0 位并开启 300ms 过渡；重复调用会清掉上一轮计时器。 */
function startResetAnimation() {
  clearResetTimer()
  isResetting.value = true
  resetTimer = setTimeout(() => {
    resetTimer = null
    isResetting.value = false
  }, SLIDE_VERIFY_RESET_DURATION)
}

function clampPosition(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(value, maxPosition.value))
}

function updatePosition(value: number) {
  currentPosition.value = clampPosition(value)
}

function warnUnmeasured() {
  if (warnedUnmeasured) return
  warnedUnmeasured = true
  console.warn('[wd-slide-verify] 未获得有效尺寸，本次拖动不会判定成功；请在页面显示或布局变化后调用 init() 重新测量。')
}

/**
 * 结束当前手势。
 * - cancelled：触摸被系统取消、页面隐藏或中途禁用；回到起点，不发 success/fail；
 * - 正常结束：须有可滑动行程且距离终点在容差内。只有正无穷容差允许在起点通过。
 */
function finishDrag(cancelled: boolean) {
  if (!isDragging.value) return
  isDragging.value = false
  activeIdentifier.value = null

  if (cancelled) {
    updatePosition(0)
    startResetAnimation()
    return
  }

  const usable = isSlideVerifyGeometryUsable(geometry.value)
  const validPosition = currentPosition.value > 0 || props.tolerance === Number.POSITIVE_INFINITY
  const reached = usable && validPosition && Math.abs(maxPosition.value - currentPosition.value) <= props.tolerance
  if (reached) {
    clearResetTimer()
    isResetting.value = false
    updatePosition(maxPosition.value)
    isPass.value = true
    emit('success')
    return
  }

  if (!usable) warnUnmeasured()
  updatePosition(0)
  startResetAnimation()
  emit('fail')
}

function handleTouchStart(event: unknown) {
  if (isDisabled.value || isDragging.value) return
  const touchEvent = event as SlideVerifyTouchEvent | null | undefined
  const point = readSlideVerifyTouchPoint(touchEvent, null, true)
  if (!point) return
  stopSlideVerifyTouch(touchEvent)
  // 挂载时布局尚未完成会导致首次测量为 0；手势开始时补一次测量，本次仍按无效尺寸失败，
  // 恢复后的下一次拖动即可正常验证，不需要调用方手动 init。
  if (geometry.value === null) void init()
  // 回弹动画期间再次拖动：以当前状态为起点，取消上一轮过渡计时。
  clearResetTimer()
  isResetting.value = false
  startPosition.value = currentPosition.value
  touchStartX.value = point.clientX
  activeIdentifier.value = point.identifier
  isDragging.value = true
}

function handleTouchMove(event: unknown) {
  if (isDisabled.value || !isDragging.value) return
  const touchEvent = event as SlideVerifyTouchEvent | null | undefined
  const point = readSlideVerifyTouchPoint(touchEvent, activeIdentifier.value)
  // 发起手指已离开触点列表：忽略 move，等待 touchend/touchcancel 收口。
  if (!point) return
  stopSlideVerifyTouch(touchEvent)
  updatePosition(startPosition.value + (point.clientX - touchStartX.value))
}

function handleTouchEnd(event: unknown) {
  if (!isDragging.value) return
  const touchEvent = event as SlideVerifyTouchEvent | null | undefined
  // 多指场景：抬起的是另一根手指时不结束当前拖动；发起手指抬起才收口。
  if (!isSlideVerifyTouchReleased(touchEvent, activeIdentifier.value)) return
  finishDrag(false)
}

function handleTouchCancel(event: unknown) {
  if (!isDragging.value) return
  if (!isSlideVerifyTouchReleased(event as SlideVerifyTouchEvent | null | undefined, activeIdentifier.value)) return
  finishDrag(true)
}

/** 禁用属性中途切换：立即结束拖动，不判成功也不额外发 fail。 */
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) finishDrag(true)
  }
)

/**
 * 重置到初始状态：清掉未完成的回弹计时器，清成功/拖动状态，位置回到 0 并重新走 300ms 过渡。
 * 已成功实例重置后可再次拖动验证。
 */
const reset = (): void => {
  clearResetTimer()
  isDragging.value = false
  activeIdentifier.value = null
  isPass.value = false
  startPosition.value = 0
  updatePosition(0)
  startResetAnimation()
}

onHide(() => {
  // 隐藏时取消在途测量与拖动，避免迟到回调在隐藏期间提交；保留已成功状态与位置。
  measurement.cancel()
  if (isDragging.value) {
    isDragging.value = false
    activeIdentifier.value = null
    isResetting.value = false
    updatePosition(0)
  }
  clearResetTimer()
  isResetting.value = false
})

onShow(() => {
  // 页面恢复后重新实测，覆盖隐藏期间可能的 0 尺寸/布局变化。
  void init()
})

onBeforeUnmount(() => {
  measurement.dispose()
  clearResetTimer()
  isDragging.value = false
  activeIdentifier.value = null
})

defineExpose<SlideVerifyExpose>({ init, reset })
</script>

<style lang="scss">
@use './index.scss';
</style>

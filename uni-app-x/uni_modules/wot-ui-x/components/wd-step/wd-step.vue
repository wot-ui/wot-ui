<template>
  <view :id="id" class="wd-step" :class="rootClass" :style="rootStyle">
    <view class="wd-step__header" :class="headerClass" :style="headerStyle">
      <view class="wd-step__indicator" :class="indicatorClass" :style="indicatorStyle">
        <view v-if="isDot" class="wd-step__dot" :class="dotClass" :style="dotStyle" />
        <WotStyleResolver
          v-if="!isDot && props.icon && !slots.icon && customIconProbeEnabled"
          :key="customIconRevision"
          :class="['wd-step__icon-probe', customIconStateClass, customIconSizeClass]"
          :revision="customIconRevision"
          :properties="['color', 'font-size']"
          @resolved="onCustomIconResolved"
        />
        <slot v-if="!isDot && hasIcon" name="icon">
          <wd-icon v-if="props.icon" class="wd-step__custom-icon" :name="props.icon" :size="customIconSize" :color="customIconColor" />
        </slot>
        <view v-if="!isDot && !hasIcon" class="wd-step__circle" :class="circleClass" :style="circleStyle">
          <!--
            finished/error 的圆内默认图标（check/close）没有 text 节点：探针按 circle-text 落点读取最终色，
            再由 wd-icon 的 :color 承接。图标本身用独立的字面类 circle-icon 供 outputs 登记，
            不再占用 circle-text，保持 .wd-step__circle-text 只选序号文字的既有契约。
          -->
          <WotStyleResolver
            v-if="defaultIconStatus && circleIconSizeCssReady"
            :key="circleIconSizeRevision"
            :class="['wd-step__icon-probe', 'wd-step__icon-probe--circle-size']"
            :revision="circleIconSizeRevision"
            :properties="['font-size']"
            @resolved="onCircleIconSizeResolved"
          />
          <WotStyleResolver
            v-if="circleIconColorRole && circleIconCssEnabled"
            :key="circleIconRevision"
            :class="['wd-step__circle-text', circleIconModifierClass]"
            :revision="circleIconRevision"
            :properties="['color']"
            @resolved="onCircleIconResolved"
          />
          <wd-icon v-if="status === 'finished'" name="check" :size="circleIconSize" :color="circleIconColor" custom-class="wd-step__circle-icon" />
          <wd-icon v-else-if="status === 'error'" name="close" :size="circleIconSize" :color="circleIconColor" custom-class="wd-step__circle-icon" />
          <text v-else-if="numberText" class="wd-step__circle-text" :class="circleTextStatusClass" :style="circleTextStyle">{{ numberText }}</text>
        </view>
      </view>
      <view v-if="showLine" class="wd-step__line" :class="lineClass" :style="lineStyle" />
    </view>
    <view v-if="hasContent" class="wd-step__content" :class="contentClass" :style="contentStyle">
      <slot v-if="slots.title" name="title" />
      <text v-else-if="currentTitle" class="wd-step__title" :class="titleStatusClass" :style="titleStyle">{{ currentTitle }}</text>
      <slot v-if="slots.description" name="description" />
      <text v-else-if="props.description" class="wd-step__description" :style="descriptionStyle">{{ props.description }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { STEPS_KEY } from '../wd-steps/types'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebStepTheme } from '../../styles/generated/theme-web-step.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { createStepId } from './id'
import { stepProps, type StepStatus } from './types'
import { stepDefaultTitle } from './messages'
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { stepTheme } from './theme.generated'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({ name: 'wd-step', styleIsolation: 'isolated', externalClasses: ['custom-class'], options: { virtualHost: true } })
const props = defineProps(stepProps)
const slots = useSlots()
const id = createStepId()
const steps = useParent(STEPS_KEY, { id })
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebStepTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebStepTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(stepTheme, tokens)
type StepRole = keyof typeof stepTheme

const isPx = (value: string) => /^-?\d+(?:\.\d+)?px$/.test(value)

/** 普通连线起点：间距 + 指示器尺寸；px 令牌做数值相加，其他单位退回单层 calc。 */
function startOffset(spacing: string, size: string): string {
  if (isPx(spacing) && isPx(size)) return parseFloat(spacing) + parseFloat(size) + 'px'
  return `calc(${spacing} + ${size})`
}

/** 居中连线起点：间距 + 指示器尺寸的一半；与旧版 50% + spacing + size/2 一致。 */
function centerOffset(spacing: string, size: string): string {
  if (isPx(spacing) && isPx(size)) return parseFloat(spacing) + parseFloat(size) / 2 + 'px'
  return `calc(${spacing} + ${size} / 2)`
}

const indicatorSize = computed(() => tokens.value['step-indicator-size'])
const dotSize = computed(() => tokens.value['step-dot-size'])
const strokeWidth = computed(() => tokens.value['stroke-main'])
const spacingTight = computed(() => tokens.value['step-line-spacing'])

const isVertical = computed(() => !!steps && Boolean(steps.props.vertical))
const isDot = computed(() => !!steps && Boolean(steps.props.dot))
const isCenter = computed(() => !!steps && !steps.props.vertical && Boolean(steps.props.alignCenter))
const memberCount = computed(() => (steps ? steps.memberCount.value : 0))
const orderState = computed(() => (steps ? steps.orderState.value : 'ready'))

/** 位置只来自本组有效成员顺序；未就绪或不可用时为 null，不提交依赖索引的结果。 */
const index = computed<number | null>(() => {
  if (!steps || steps.orderState.value !== 'ready') return null
  const position = steps.order.value.indexOf(id)
  return position >= 0 ? position : null
})

/** 状态优先级：非空 status 显式覆盖；无父级为 wait；否则按 active 与位置的数值比较。 */
const status = computed<StepStatus | ''>(() => {
  if (props.status) return props.status
  if (!steps) return 'wait'
  if (index.value === null) return ''
  const active = Number(steps.props.active)
  if (active > index.value) return 'finished'
  if (active === index.value) return 'process'
  return 'wait'
})

const CUSTOM_ICON_COLOR: Record<StepStatus, StepRole> = {
  wait: 'icon-color',
  process: 'icon-color-active',
  finished: 'icon-color-active',
  error: 'icon-error-color'
}
const customIconColorRole = computed(() => CUSTOM_ICON_COLOR[status.value || 'wait'])
const customIconStateClass = computed(() =>
  status.value === 'error'
    ? 'wd-step__icon-probe--error'
    : status.value === 'finished' || status.value === 'process'
    ? 'wd-step__icon-probe--active'
    : 'wd-step__icon-probe--wait'
)
const customIconSizeClass = 'wd-step__icon-probe--custom-size'
const customIconColorCssEnabled = computed(() => theme.enabled(customIconColorRole.value).value)
const customIconSizeCssEnabled = computed(() => theme.enabled('icon-size').value)
const customIconProbeEnabled = computed(() => customIconColorCssEnabled.value || customIconSizeCssEnabled.value)
const customIconRevision = computed(() =>
  JSON.stringify([
    customIconColorRole.value,
    theme.use(customIconColorRole.value).value,
    customIconColorCssEnabled.value,
    theme.use('icon-size').value,
    customIconSizeCssEnabled.value
  ])
)
const customIconColorBridge = useResolvedStyleProperty(
  'color',
  customIconRevision,
  computed(() => theme.use(customIconColorRole.value).value),
  customIconColorCssEnabled
)
const customIconSizeBridge = useResolvedStyleProperty(
  'font-size',
  customIconRevision,
  computed(() => theme.use('icon-size').value),
  customIconSizeCssEnabled
)
const customIconColor = customIconColorBridge.value
const customIconSize = customIconSizeBridge.value
function onCustomIconResolved(values: Record<string, string>, revision?: string) {
  customIconColorBridge.onResolved(values, revision)
  customIconSizeBridge.onResolved(values, revision)
}

/** 默认标题不能因为缺少 title 而漏掉；未就绪时不提前提交默认文案。 */
const currentTitle = computed(() => {
  if (props.title) return props.title
  if (status.value === '') return ''
  return stepDefaultTitle(status.value)
})

/** 独立 Step 的旧 index=-1，数字显示 0；该边界保留，不宣称自动从 1 编号。 */
const numberText = computed(() => {
  if (!steps) return '0'
  if (index.value === null) return ''
  return String(index.value + 1)
})

/** 只在本组有效顺序中、且不是最后一项时显示连接线。 */
const showLine = computed(() => index.value !== null && index.value < memberCount.value - 1)

const hasIcon = computed(() => !!slots.icon || !!props.icon)
const hasContent = computed(() => !!(slots.title || currentTitle.value || slots.description || props.description))

const rootClass = computed(() => {
  const classes = ['wd-step']
  if (status.value) classes.push('wd-step--' + status.value)
  else classes.push(orderState.value === 'unavailable' ? 'is-order-unavailable' : 'is-order-pending')
  if (props.customClass) classes.push(props.customClass)
  if (isCenter.value) classes.push('is-center')
  if (isVertical.value) classes.push('is-vertical')
  return classes.join(' ')
})

/* 头部状态：纵向布局的定位与 top 令牌都落在平坦变体上，--vertical-dot 在 --vertical 之后覆盖 top。 */
const headerClass = computed(() => {
  const classes = ['wd-step__header']
  if (isDot.value) classes.push('is-dot')
  if (isVertical.value) classes.push('wd-step__header--vertical')
  if (isVertical.value && isDot.value) classes.push('wd-step__header--vertical-dot')
  return classes.join(' ')
})

const indicatorClass = computed(() => {
  const classes = ['wd-step__indicator']
  if (isVertical.value) classes.push('is-vertical')
  return classes.join(' ')
})

const dotClass = computed(() => {
  const classes = ['wd-step__dot']
  classes.push(status.value ? 'wd-step__dot--' + status.value : 'is-order-pending')
  return classes.join(' ')
})

const circleClass = computed(() => {
  const classes = ['wd-step__circle']
  classes.push(status.value ? 'wd-step__circle--' + status.value : 'is-order-pending')
  if (status.value === 'wait') classes.push(theme.class('circle-bg').value)
  return classes.join(' ')
})

/* 内容区按横/纵方向取得各自的间距令牌；居中仍是布局状态类。 */
const contentClass = computed(() => {
  const classes = ['wd-step__content', isVertical.value ? 'wd-step__content--vertical' : 'wd-step__content--horizontal']
  if (isCenter.value) classes.push('is-center')
  return classes.join(' ')
})

/* 序号文本与标题按状态挂平坦变体，颜色由对应变体的令牌规则承担。 */
const circleTextStatusClass = computed(() => (status.value ? `wd-step__circle-text--${status.value}` : ''))
const titleStatusClass = computed(() => (status.value ? `wd-step__title--${status.value}` : ''))

const lineClass = computed(() => {
  const classes = ['wd-step__line']
  /* is-active 是旧版公开过的状态标记，保持输出；--active 承载连线激活色令牌。 */
  if (status.value === 'finished') classes.push('is-active', 'wd-step__line--active')
  return classes.join(' ')
})

/** 横向宽度由 space 或有效成员数决定；注册为空或顺序未就绪时不输出 NaN/Infinity。 */
const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (steps) {
    const space = steps.props.space
    if (steps.props.vertical) {
      if (space) style['height'] = space
    } else if (space) {
      style['width'] = space
    } else if (steps.orderState.value === 'ready' && memberCount.value > 0) {
      style['width'] = 100 / memberCount.value + '%'
    }
  }
  return styleToString(style) + props.customStyle
})

const headerStyle = computed(() => {
  const style: Record<string, string> = {}
  if (isVertical.value) {
    style['height'] = '100%'
    if (isDot.value) {
      Object.assign(style, theme.style('header-vertical-dot-top').value)
    }
  } else {
    style['height'] = isDot.value ? dotSize.value : indicatorSize.value
    // 横向居中只移动指示器；连接线仍从 50% 起点开始，普通布局保持左对齐。
    if (isCenter.value) style['justify-content'] = 'center'
  }
  return styleToString(style)
})

const indicatorStyle = computed(() =>
  styleToString({
    width: isVertical.value ? indicatorSize.value : isDot.value ? dotSize.value : indicatorSize.value,
    height: isDot.value ? dotSize.value : indicatorSize.value
  })
)

const contentStyle = computed(() => {
  const style: Record<string, string> = {}
  if (isVertical.value) {
    Object.assign(style, theme.style('vertical-content-margin-left').value, theme.style('vertical-content-padding-bottom').value)
    // min-height 用于让纵向内容区至少与指示器等高，属于几何计算。
    style['min-height'] = indicatorSize.value
  } else {
    Object.assign(style, theme.style('content-margin-top').value)
  }
  return styleToString(style)
})

/*
 * 圆点/圆圈用真实节点和真实边框保留状态颜色，替代旧版伪元素描边：
 * 状态色落成平坦变体令牌；描边宽度与尺寸是几何值，留在逻辑层。
 * wait / process 的圆圈底色属于旧背景入口（step-circle-bg / step-process-bg），仍按 var() 内联。
 */
const circleStyle = computed(() => {
  const style: Record<string, string> = {
    width: indicatorSize.value,
    height: indicatorSize.value,
    ...theme.style('circle-radius').value
  }
  switch (status.value) {
    case 'finished':
      Object.assign(style, theme.style('finished-bg').value, theme.style('circle-process-border-color').value)
      style['border-width'] = strokeWidth.value
      break
    case 'process':
      style['background-color'] = componentBackground(tokens.value, 'step-process-bg')
      break
    case 'error':
      Object.assign(style, theme.style('error-bg').value)
      break
    case 'wait':
      if (!theme.enabled('circle-bg').value) style['background-color'] = componentBackground(tokens.value, 'step-circle-bg')
      break
    default:
      style['background-color'] = 'transparent'
  }
  return styleToString(style)
})

const dotStyle = computed(() => {
  const style: Record<string, string> = {
    width: dotSize.value,
    height: dotSize.value,
    ...theme.style('dot-radius').value
  }
  switch (status.value) {
    case 'finished':
      Object.assign(style, theme.style('dot-finished-bg').value, theme.style('dot-finished-border-color').value)
      style['border-width'] = strokeWidth.value
      break
    case 'process':
      Object.assign(style, theme.style('dot-process-bg').value, theme.style('dot-process-border-color').value)
      style['border-width'] = strokeWidth.value
      break
    case 'error':
      Object.assign(style, theme.style('dot-error-bg').value)
      break
    case 'wait':
      Object.assign(style, theme.style('dot-wait-bg').value)
      break
    default:
      style['background-color'] = 'transparent'
  }

  return styleToString(style)
})

/* 序号文本颜色按状态取令牌，选择器与 index.scss 的 --<状态> 变体一致。 */
const CIRCLE_TEXT_COLOR: Record<StepStatus, StepRole> = {
  wait: 'circle-text-wait-color',
  process: 'circle-text-process-color',
  finished: 'circle-text-finished-color',
  error: 'circle-text-error-color'
}

const circleTextStyle = computed(() => {
  const colorRole = status.value ? CIRCLE_TEXT_COLOR[status.value] : 'circle-text-color'
  return styleToString({
    ...theme.style(colorRole).value,
    ...theme.style('circle-text-font-size').value,
    ...theme.style('circle-text-line-height').value,
    ...theme.style('circle-text-font-weight').value
  })
})

/**
 * finished/error 的圆内默认图标（check/close）没有 text 节点，直接内联颜色无法反映已验收的 CSS 落点。
 * 这里用公共探针读取真实落点色，再把最终值交给 wd-icon 的 :color；
 * dot、自定义 icon/插槽和其它状态不创建探针，也不计算无效 revision。
 */
const defaultIconStatus = computed(() =>
  isDot.value || hasIcon.value ? '' : status.value === 'finished' || status.value === 'error' ? status.value : ''
)
const circleIconSizeCssEnabled = computed(() => !!defaultIconStatus.value && theme.enabled('circle-icon-size').value)
const circleIconSizeRevision = computed(() =>
  JSON.stringify(['circle-icon-size', theme.use('circle-icon-size').value, circleIconSizeCssEnabled.value])
)
const circleIconSizeBridge = useResolvedStyleProperty(
  'font-size',
  circleIconSizeRevision,
  computed(() => theme.use('circle-icon-size').value),
  circleIconSizeCssEnabled
)
const circleIconSizeCssReady = computed(() => circleIconSizeBridge.enabled.value)
const circleIconSize = circleIconSizeBridge.value
function onCircleIconSizeResolved(values: Record<string, string>, revision?: string) {
  circleIconSizeBridge.onResolved(values, revision)
}
const circleIconColorRole = computed<StepRole | null>(() =>
  defaultIconStatus.value === 'finished' ? 'circle-text-finished-color' : defaultIconStatus.value === 'error' ? 'circle-text-error-color' : null
)
const circleIconModifierClass = computed(() => (defaultIconStatus.value ? 'wd-step__circle-text--' + defaultIconStatus.value : ''))
const circleIconCssEnabled = computed(() => !!circleIconColorRole.value && theme.enabled(circleIconColorRole.value).value)
/** revision 同时作为读取表达式：令牌、当前值、CSS 开关或状态变化都会重读，旧回执按 revision 拒绝。 */
const circleIconRevision = computed(() => {
  const role = circleIconColorRole.value
  if (!role) return ''
  return JSON.stringify([stepTheme[role].token, theme.use(role).value, circleIconCssEnabled.value])
})
const circleIconBridge = useResolvedStyleProperty(
  'color',
  circleIconRevision,
  computed(() => (circleIconColorRole.value ? theme.use(circleIconColorRole.value).value : '')),
  circleIconCssEnabled
)
/** 探针回填优先；关闭 CSS 或尚无回执时给当前 themeVars 具体值。 */
const circleIconColor = circleIconBridge.value
function onCircleIconResolved(values: Record<string, string>, revision?: string) {
  circleIconBridge.onResolved(values, revision)
}

const lineStyle = computed(() => {
  const style: Record<string, string> = status.value === 'finished' ? theme.style('line-active-color').value : theme.style('line-color').value
  const size = isDot.value ? dotSize.value : indicatorSize.value
  if (isVertical.value) {
    style['top'] = startOffset(spacingTight.value, size)
    style['bottom'] = spacingTight.value
    style['left'] = '50%'
    style['width'] = strokeWidth.value
    style['transform'] = 'scaleX(0.5)'
  } else {
    style['top'] = '50%'
    style['height'] = strokeWidth.value
    style['right'] = isCenter.value ? `calc(-50% + ${centerOffset(spacingTight.value, size)})` : spacingTight.value
    style['left'] = isCenter.value ? `calc(50% + ${centerOffset(spacingTight.value, size)})` : startOffset(spacingTight.value, size)
  }
  return styleToString(style)
})

/* 标题颜色按状态取令牌；finished/wait 与基础态同令牌，变体规则在 SCSS 里显式声明。 */
const TITLE_COLOR: Record<StepStatus, StepRole> = {
  wait: 'title-wait-color',
  process: 'title-process-color',
  finished: 'title-finished-color',
  error: 'title-error-color'
}

const titleStyle = computed(() => {
  const colorRole = status.value ? TITLE_COLOR[status.value] : 'title-color'
  return styleToString({
    ...theme.style(colorRole).value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-line-height').value,
    ...theme.style('title-font-weight').value,
    'text-align': isCenter.value ? 'center' : 'left'
  })
})

const descriptionStyle = computed(() =>
  styleToString({
    ...theme.style('description-color').value,
    ...theme.style('description-font-size').value,
    ...theme.style('description-line-height').value,
    ...theme.style('description-font-weight').value,
    ...theme.style('description-margin-top').value,
    ...theme.style('description-padding').value,
    'text-align': isCenter.value ? 'center' : 'left'
  })
)
</script>

<style lang="scss">
@use './index.scss';
</style>

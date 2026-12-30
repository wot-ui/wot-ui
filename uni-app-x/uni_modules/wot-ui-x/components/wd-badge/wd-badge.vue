<template>
  <view class="wd-badge" :class="[rootClass, props.customClass]" :style="rootStyle">
    <slot />
    <!-- 角标是根节点的直接兄弟节点：包裹内容时绝对定位，独立使用时留在文档流内。 -->
    <view v-if="visible" class="wd-badge__content" :class="contentClass" :style="contentStyle">
      <text v-if="!props.isDot" class="wd-badge__text" :class="textClass" :style="textStyle">{{ content }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { badgeProps, type BadgeType } from './types'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebBadgeTheme } from '../../styles/generated/theme-web-badge.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { badgeTheme } from './theme.generated'

defineOptions({ name: 'wd-badge', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(badgeProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebBadgeTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebBadgeTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(badgeTheme, tokens)
type BadgeThemeRole = keyof typeof badgeTheme

const badgeTypes: BadgeType[] = ['primary', 'success', 'warning', 'danger', 'info']
// 非法类型不产生 undefined 背景，回落到 danger 色板（旧库此时类名无对应样式）。
const effectiveType = computed(() => (props.type && badgeTypes.includes(props.type) ? props.type : undefined))
// 无默认插槽时按独立徽标排版，不再套用包裹内容的绝对定位。
const standalone = computed(() => !slots.default)

/** 与旧库一致：max 只对 Number 生效，数字字符串按文本原样展示。 */
const content = computed<string | number | undefined>(() => {
  const { value, max, isDot } = props
  if (isDot) return ''
  if (value && max && typeof value === 'number' && !Number.isNaN(value) && !Number.isNaN(max)) {
    return max < value ? `${max}+` : value
  }
  return value
})
/** 0 需要 showZero 才显示，空串与 undefined 一律不显示，点状标注优先显示。 */
const visible = computed(() => !props.hidden && (!!content.value || (content.value === 0 && props.showZero) || !!props.isDot))

/** 未启用新 SCSS 落点时保留主色背景既有 CSS 能力与动态主题。 */
const legacyPrimaryBackground = computed(() => componentBackground(tokens.value, 'badge-primary-bg'))

const backgroundRole = computed<BadgeThemeRole>(() => (effectiveType.value ? (`${effectiveType.value}-bg` as BadgeThemeRole) : 'danger-bg'))
const radiusRole = computed<BadgeThemeRole>(() =>
  props.shape === 'bubble' ? 'bubble-border-radius' : props.shape === 'square' ? 'square-border-radius' : 'border-radius'
)
const colorRole = computed<BadgeThemeRole>(() => (effectiveType.value === 'info' ? 'info-color' : 'color'))

const rootStyle = computed(() => props.customStyle)
const rootClass = computed(() => {
  const classes: string[] = []
  if (standalone.value) classes.push('wd-badge--standalone')
  return classes.join(' ')
})
const contentClass = computed(() => {
  const classes: string[] = []
  // 显式 bgColor 直接落内联，不挂竞争背景类。
  if (props.bgColor === undefined || props.bgColor === null) classes.push(theme.class(backgroundRole.value).value)
  // 圆角基础值已落在 .wd-badge__content，只有方形/气泡需要额外修饰类。
  if (radiusRole.value !== 'border-radius') classes.push(theme.class(radiusRole.value).value)
  if (props.isDot) classes.push(theme.class('dot-height').value)
  if (props.border) classes.push(theme.class('border-color').value)
  if (!standalone.value) {
    classes.push('wd-badge__content--wrapped')
  }
  return classes.filter(Boolean).join(' ')
})
const contentStyle = computed(() => {
  // 基础落点：圆角与常规尺寸；dot 状态改用 --dot 的选择器。
  const style: Record<string, string> = {
    ...theme.style(radiusRole.value).value,
    top: addUnit(props.top ?? 0),
    right: addUnit(props.right ?? 0)
  }
  if (props.isDot) {
    Object.assign(style, theme.style('dot-height').value, theme.style('dot-width').value, theme.style('dot-min-width').value)
  } else {
    Object.assign(style, theme.style('height').value, theme.style('min-width').value, theme.style('padding').value)
  }
  if (props.border) Object.assign(style, theme.style('border-color').value)
  if (!standalone.value) Object.assign(style, theme.style('transform').value)
  // 显式属性最后合并，保持 bgColor 优先于主题值与类名。
  if (props.bgColor !== undefined && props.bgColor !== null) style['background-color'] = props.bgColor
  else {
    const roleBackground = theme.style(backgroundRole.value).value
    if (roleBackground['background-color']) {
      if (effectiveType.value === 'primary' && legacyPrimaryBackground.value.startsWith('var('))
        style['background-color'] = legacyPrimaryBackground.value
      else Object.assign(style, roleBackground)
    }
  }
  return styleToString(style)
})
const textClass = computed(() => theme.class(colorRole.value).value)
const textStyle = computed(() =>
  styleToString({
    ...theme.style(colorRole.value).value,
    ...theme.style('font-size').value,
    ...theme.style('line-height').value,
    ...theme.style('font-weight').value
  })
)
</script>

<style lang="scss">
@use './index.scss';
</style>

<template>
  <view :id="itemId" class="wd-sidebar-item" :class="rootClass" :style="rootStyle" @click="handleClick">
    <view class="wd-sidebar-item__content" :style="contentStyle">
      <slot name="icon" />
      <WotStyleResolver
        v-if="!slots.icon && hasIcon && iconSizeCssEnabled"
        :key="iconSizeRevision"
        class="wd-sidebar-item__icon-size-probe"
        :revision="iconSizeRevision"
        :properties="['font-size']"
        @resolved="onIconSizeResolved"
      />
      <WotStyleResolver
        v-if="!slots.icon && hasIcon && iconMarginCssEnabled"
        :key="iconMarginRevision"
        class="wd-sidebar-item__icon-margin-probe"
        :revision="iconMarginRevision"
        :properties="['margin-right']"
        @resolved="onIconMarginResolved"
      />
      <wd-icon
        v-if="!slots.icon && hasIcon"
        class="wd-sidebar-item__icon"
        :name="props.icon"
        :size="iconSize"
        :color="iconColor"
        :custom-style="iconStyle"
      />
      <!-- Badge 只负责徽标；标题文本由本组件显式传颜色/字号，不依赖 deep 或样式继承。 -->
      <wd-badge v-bind="customBadgeProps" custom-class="wd-sidebar-item__badge">
        <text class="wd-sidebar-item__label" :class="labelClass" :style="labelStyle">{{ props.label }}</text>
      </wd-badge>
    </view>
    <!-- 激活指示条是真实节点，不复制旧版伪元素。 -->
    <view v-if="isActive" class="wd-sidebar-item__indicator" :style="indicatorStyle" />
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdBadge from '../wd-badge/wd-badge.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { sidebarItemProps } from './types'
import { createSidebarItemId } from './id'
import { mergeSidebarBadgeProps } from './badge'
import { sidebarKey, type SidebarEntry, type SidebarProvide } from '../wd-sidebar/types'
import { resolveAdjacency, type SidebarAdjacency } from '../wd-sidebar/order'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSidebarItemTheme } from '../../styles/generated/theme-web-sidebar-item.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import type { ComponentCssToken, ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import type { BadgeProps } from '../wd-badge/types'
import { sidebarItemTheme } from './theme.generated'

defineOptions({
  name: 'wd-sidebar-item',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class'],
  options: { virtualHost: true }
})
const props = defineProps(sidebarItemProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSidebarItemTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSidebarItemTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(sidebarItemTheme, tokens)
const token = (name: ThemeToken) => readThemeToken(tokens.value, name)

const itemId = createSidebarItemId()
/** 只注册身份与直接读取 props 的取值函数，不传组件实例、VNode 或 $ 私有字段。 */
const sidebar = useParent<SidebarProvide, SidebarEntry>(sidebarKey, {
  id: itemId,
  get value() {
    return props.value
  },
  get label() {
    return props.label
  },
  get disabled() {
    return props.disabled
  }
})

/** 选中只按 value 严格相等；数字 0 与字符串 '0' 互不匹配。 */
const isActive = computed(() => !!sidebar && sidebar.props.modelValue === props.value)

/** 邻接圆角只在顺序就绪时提交；降级时保持基础方形，选中行为不变。 */
const adjacency = computed<SidebarAdjacency>(() => {
  if (!sidebar || sidebar.orderState.value !== 'ready') return { position: -1, prefix: false, suffix: false }
  return resolveAdjacency(sidebar.order.value, sidebar.activeIndex.value, itemId)
})

/**
 * x Icon 尚未提供 iconPrefix/cssIcon：这两个 prop 为 API 对齐保留，但只有 icon 会渲染。
 * 不扩 Icon，也不伪造 CSS 图标。
 */
const hasIcon = computed(() => !!props.icon)
/**
 * 状态色令牌：禁用优先于选中，与 SCSS 的 modifier 覆盖顺序一致。
 * 令牌名去掉 sidebar-item- 前缀就是平坦 BEM modifier 后缀。
 */
const colorToken = computed<ComponentCssToken>(() =>
  props.disabled ? 'sidebar-item-color-disabled' : isActive.value ? 'sidebar-item-color-active' : 'sidebar-item-color'
)

/** 常态色落在基类，状态色落在 modifier：两处 selector 分别与 index.scss 对应。 */
const rootColorRole = computed(() => (props.disabled ? 'color-disabled' : isActive.value ? 'color-active' : 'color'))
const labelColorRole = computed(() => (props.disabled ? 'label-color-disabled' : isActive.value ? 'label-color-active' : 'label-color'))
const backgroundRole = computed(() => (isActive.value ? 'bg-active' : 'bg'))
const rootColorClass = computed(() => theme.class(rootColorRole.value, { explicit: props.customStyle }).value)
const labelColorClass = computed(() => theme.class(labelColorRole.value).value)
const labelFontWeightClass = computed(() => (isActive.value ? theme.class('font-weight-active').value : ''))
const backgroundClass = computed(() => theme.class(backgroundRole.value, { explicit: props.customStyle }).value)

const rootClass = computed(() => {
  const classes = ['wd-sidebar-item']
  if (isActive.value) classes.push('wd-sidebar-item--active')
  if (adjacency.value.prefix) classes.push('wd-sidebar-item--prefix')
  if (adjacency.value.suffix) classes.push('wd-sidebar-item--suffix')
  if (props.disabled) classes.push('wd-sidebar-item--disabled')
  if (rootColorClass.value) classes.push(rootColorClass.value)
  if (backgroundClass.value) classes.push(backgroundClass.value)
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})

const labelClass = computed(() => ['wd-sidebar-item__label', labelColorClass.value, labelFontWeightClass.value].filter(Boolean).join(' '))

// 内边距放到内部层，避免原生 min-height 将 padding 叠加到 52px 最小高度。
const contentStyle = computed(() => styleToString(theme.style('padding').value))
const rootStyle = computed(() => {
  const roleBackground = theme.style(backgroundRole.value).value
  const legacyBackground = componentBackground(tokens.value, isActive.value ? 'sidebar-item-bg-active' : 'sidebar-item-bg')
  const background: Record<string, string> = roleBackground['background-color']
    ? legacyBackground.startsWith('var(')
      ? { 'background-color': legacyBackground }
      : roleBackground
    : {}
  const style: Record<string, string> = {
    ...theme.style('font-size').value,
    ...theme.style('line-height').value,
    ...theme.style('min-height').value,
    ...theme.style(rootColorRole.value).value,
    ...background
  }
  // 邻接圆角沿用既有 --prefix / --suffix 标识：前缀项只取右下，后缀项只取右上。
  if (adjacency.value.prefix) Object.assign(style, theme.style('prefix-radius').value)
  if (adjacency.value.suffix) Object.assign(style, theme.style('suffix-radius').value)
  return styleToString(style) + props.customStyle
})

// Icon 尺寸和内部右边距都从真实 CSS 落点读取最终值，再回填 :size 与 custom-style。
const iconSizeCssEnabled = theme.enabled('icon-size')
const iconSizeFallback = theme.use('icon-size')
const iconSizeRevision = computed(() => JSON.stringify(['sidebar-item-icon-size', iconSizeFallback.value, iconSizeCssEnabled.value]))
const iconSizeBridge = useResolvedStyleProperty('font-size', iconSizeRevision, iconSizeFallback, iconSizeCssEnabled)
const iconSize = iconSizeBridge.value
function onIconSizeResolved(values: Record<string, string>, revision?: string) {
  iconSizeBridge.onResolved(values, revision)
}
const iconColor = computed(() => readThemeToken(tokens.value, colorToken.value))
const iconMarginCssEnabled = theme.enabled('icon-margin-right')
const iconMarginFallback = theme.use('icon-margin-right')
const iconMarginRevision = computed(() => JSON.stringify(['sidebar-item-icon-margin-right', iconMarginFallback.value, iconMarginCssEnabled.value]))
const iconMarginBridge = useResolvedStyleProperty('margin-right', iconMarginRevision, iconMarginFallback, iconMarginCssEnabled)
const iconMargin = iconMarginBridge.value
const iconStyle = computed(() => styleToString({ 'margin-right': iconMargin.value }))
function onIconMarginResolved(values: Record<string, string>, revision?: string) {
  iconMarginBridge.onResolved(values, revision)
}

const labelStyle = computed(() =>
  styleToString({
    ...theme.style(labelColorRole.value).value,
    ...theme.style('label-font-size').value,
    ...theme.style('label-line-height').value,
    ...(isActive.value ? theme.style('font-weight-active').value : {})
  })
)

const indicatorStyle = computed(() =>
  styleToString({
    ...theme.style('indicator-width').value,
    ...theme.style('indicator-radius').value,
    ...theme.style('indicator-height').value,
    ...theme.style('indicator-color').value
  })
)

/** 合并结果只含显式值；badgeProps 对象不被改写，缺省 max 补 99。 */
const customBadgeProps = computed<Partial<BadgeProps>>(() =>
  mergeSidebarBadgeProps(props.badgeProps, {
    max: props.max,
    isDot: props.isDot,
    value: props.badge
  })
)

function handleClick() {
  if (props.disabled) return
  // 旧版点击当前项同样经过 beforeChange 并发出事件；这里不去重。
  sidebar?.setChange(itemId, props.value, props.label)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

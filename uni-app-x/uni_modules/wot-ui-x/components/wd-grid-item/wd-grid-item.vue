<template>
  <view
    :id="itemId"
    :class="[rootClass, props.customClass]"
    :style="rootStyle"
    @click="handleClick"
    @touchstart="handleTouchStart"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchEnd"
  >
    <view :class="['wd-grid-item__content', contentClass]" :style="contentStyle" :hover-class="hoverClass">
      <slot>
        <view v-if="hasIcon" class="wd-grid-item__wrapper">
          <wd-badge v-bind="badgeAttrs" custom-class="wd-grid-item__badge">
            <slot v-if="slots.icon" name="icon" />
            <wd-icon v-else :name="props.icon" :size="iconSize" :color="iconColor" :custom-class="iconClass" />
          </wd-badge>
        </view>
        <slot v-if="slots.text" name="text" />
        <text v-else-if="props.text" :class="['wd-grid-item__text', textClass, props.customText]" :style="textStyle">{{ props.text }}</text>
      </slot>
    </view>
    <!-- 分隔线用显式节点：避免伪元素、半像素缩放与内容盒变化，索引不可用时整体停用。 -->
    <view v-if="showTopBorder" class="wd-grid-item__border wd-grid-item__border--top" :style="borderNodeStyle('top')" />
    <view v-if="showRightBorder" class="wd-grid-item__border wd-grid-item__border--right" :style="borderNodeStyle('right')" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdBadge from '../wd-badge/wd-badge.vue'
import { gridItemProps, type LinkType } from './types'
import { createGridItemId } from '../wd-grid/id'
import { gridKey, type GridContext, type GridEntry } from '../wd-grid/types'
import { addUnit, styleToString } from '../../common/props'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebGridItemTheme } from '../../styles/generated/theme-web-grid-item.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { BadgeProps } from '../wd-badge/types'
import type { ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { gridItemTheme } from './theme.generated'

defineOptions({ name: 'wd-grid-item', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(gridItemProps)
const emit = defineEmits(['click'])
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebGridItemTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebGridItemTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(gridItemTheme, tokens)
const token = (name: ThemeToken) => readThemeToken(tokens.value, name)

// 组件令牌由生成器递归解析基础、语义与浅暗主题依赖。
const itemId = createGridItemId()
const grid = useParent<GridContext, GridEntry>(gridKey, { id: itemId })

/** 顺序可用时才有可信索引；App/Web 查询失败时 orderState 为 unavailable，索引相关布局必须停用。 */
const orderReady = computed(() => !!grid && grid.orderState.value === 'ready')
const index = computed(() => {
  if (!orderReady.value || !grid) return -1
  return grid.order.value.indexOf(itemId)
})

const memberCount = computed(() => (grid ? grid.memberCount.value : 0))
const column = computed(() => (grid ? grid.effectiveColumn.value : 0))
const gutter = computed(() => {
  const value = grid ? grid.props.gutter : undefined
  return typeof value === 'number' ? value : 0
})
const hasGutter = computed(() => gutter.value !== 0)
const square = computed(() => !!grid && grid.props.square)
const border = computed(() => !!grid && grid.props.border)
const center = computed(() => (grid ? grid.props.center : false))
const direction = computed(() => (grid ? grid.props.direction : 'vertical'))
const reverse = computed(() => !!grid && grid.props.reverse)
const clickable = computed(() => (grid ? grid.props.clickable : true))

const hasIcon = computed(() => !!props.icon || !!slots.icon)

const pressed = ref(false)
/** 默认按下反馈使用组件令牌，自定义 hoverClass 由宿主处理。 */
const hoverBackground = computed(() => componentBackground(tokens.value, 'grid-item-hover-bg'))
const normalBackground = computed(() => componentBackground(tokens.value, 'grid-item-bg'))
/**
 * 内容背景：显式 Grid.bgColor 始终内联；按下反馈优先于常态背景。
 * CSS 已接管的落点让位给 SCSS 单层消费，未启用的平台与落点保留具体值（含旧背景入口）。
 */
const backgroundStyle = computed<Record<string, string>>(() => {
  const style: Record<string, string> = {}
  const bgColor = grid ? grid.props.bgColor : ''
  if (bgColor) {
    style['background-color'] = bgColor
  } else if (pressed.value && clickable.value && !grid?.props.hoverClass) {
    if (!theme.enabled('hover-bg').value) {
      style['background-color'] = hoverBackground.value
    }
  } else if (!theme.enabled('bg').value) {
    style['background-color'] = normalBackground.value
  }
  return style
})

const rootClass = computed(() => {
  const classes = ['wd-grid-item']
  if (square.value) classes.push('is-square')
  return classes.join(' ')
})

/**
 * 根节点尺寸：有效列数决定宽度与 flex-basis；square 用百分比 padding-top 撑出正方形，
 * 有 gutter 时右/下缩进并保留外层负下边距补偿。顺序不可用时只保留按成员数计算的宽度。
 */
const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (grid) {
    const percent = `${100 / column.value}%`
    style.width = percent
    style['flex-basis'] = percent
    if (square.value) {
      style['padding-top'] = percent
      style['padding-bottom'] = '0px'
      if (hasGutter.value) style['padding-right'] = addUnit(gutter.value)
    } else if (hasGutter.value) {
      style['padding-right'] = addUnit(gutter.value)
      // 第二行及以后的间距依赖顺序；顺序不可用时不计算，避免把错误索引当成功。
      if (index.value >= column.value) style['margin-top'] = addUnit(gutter.value)
    }
  }
  return styleToString(style) + props.customStyle
})

const showRingBorder = computed(() => border.value && hasGutter.value)
/** 首行之外补上分隔线；只有顺序可用且索引可信时才输出。 */
const showTopBorder = computed(() => border.value && !hasGutter.value && index.value >= 0 && column.value > 0 && index.value >= column.value)
/** 每行右侧与最后一项不画右分隔线。 */
const showRightBorder = computed(() => {
  if (!border.value || hasGutter.value || index.value < 0 || column.value <= 0) return false
  const isRowEnd = (index.value + 1) % column.value === 0
  const isLast = index.value === memberCount.value - 1
  return !isRowEnd && !isLast
})

/** 分隔线节点：颜色与单边线宽由 SCSS 单层消费，未启用的落点仍输出具体值。 */
function borderNodeStyle(side: 'top' | 'right') {
  const style: Record<string, string> = {
    ...theme.style('border-bg').value
  }
  if (side === 'top') {
    Object.assign(style, theme.style('border-height').value, {
      width: '100%',
      top: '0px',
      left: '0px'
    })
  } else {
    Object.assign(style, theme.style('border-thickness').value, {
      height: '100%',
      top: '0px',
      right: '0px'
    })
  }
  return styleToString(style)
}

const contentDirection = computed(() => {
  const horizontal = direction.value === 'horizontal'
  if (reverse.value) return horizontal ? 'row-reverse' : 'column-reverse'
  return horizontal ? 'row' : 'column'
})

const contentClass = computed(() => {
  const classes: string[] = []
  if (square.value) classes.push('is-square')
  if (showRingBorder.value) classes.push('is-around', 'wd-grid-item__content--around')
  if (center.value) classes.push('is-center')
  if (direction.value === 'horizontal') classes.push('is-horizontal')
  if (reverse.value) classes.push('is-reverse')
  if (pressed.value && clickable.value && grid && !grid.props.hoverClass) {
    classes.push('wd-grid-item__content--hover')
  }
  return classes.join(' ')
})

/**
 * 内容区域：内边距、常态背景与环绕边框由 SCSS 单层消费，未启用的落点仍输出具体值。
 * square 用绝对定位覆盖根节点的百分比内边距，有 gutter 时右/下缩进。
 */
const contentStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('padding').value,
    ...backgroundStyle.value,
    'flex-direction': contentDirection.value,
    'align-items': center.value ? 'center' : 'stretch',
    'justify-content': 'center',
    'box-sizing': 'border-box'
  }
  if (square.value) {
    style.position = 'absolute'
    style.top = '0px'
    style.left = '0px'
    style.right = '0px'
    style.height = '100%'
    if (hasGutter.value) {
      style.right = addUnit(gutter.value)
      style.bottom = addUnit(gutter.value)
      style.height = 'auto'
    }
  }
  if (showRingBorder.value) {
    Object.assign(style, theme.style('border-width').value, theme.style('border-color').value, { 'border-style': 'solid' })
  }
  return styleToString(style)
})

/**
 * 图标与文字间距按方向/反转落在对应一侧；只在实际存在图标与文字组合时加。
 * 平坦修饰类与 SCSS 单层消费同名，未启用 CSS 的落点仍在同侧输出具体值。
 */
const textSpacing = computed(() => {
  if (!hasIcon.value) return undefined
  if (direction.value === 'horizontal') {
    return reverse.value
      ? { modifier: 'wd-grid-item__text--spacing-right', role: 'spacing-right' as const }
      : { modifier: 'wd-grid-item__text--spacing-left', role: 'spacing-left' as const }
  }
  return reverse.value
    ? { modifier: 'wd-grid-item__text--spacing-bottom', role: 'spacing-bottom' as const }
    : { modifier: 'wd-grid-item__text--spacing-top', role: 'spacing-top' as const }
})

const textClass = computed(() => {
  const classes: string[] = []
  if (props.ellipsis) classes.push('wd-grid-item__text--ellipsis')
  if (textSpacing.value) classes.push(textSpacing.value.modifier)
  return classes.join(' ')
})

/** 文字颜色、字号与行高由 SCSS 单层消费，未启用的落点仍输出具体值。 */
const textStyle = computed(() => {
  const style: Record<string, string> = {
    width: direction.value === 'horizontal' ? 'auto' : '100%',
    ...theme.style('font-size').value,
    ...theme.style('line-height').value,
    ...theme.style('text-color').value,
    'text-align': direction.value === 'horizontal' ? 'left' : 'center',
    'flex-shrink': direction.value === 'horizontal' ? '0' : '1'
  }
  if (props.ellipsis) {
    style.overflow = 'hidden'
    style['text-overflow'] = 'ellipsis'
    style['white-space'] = 'nowrap'
  }
  const spacing = textSpacing.value
  if (spacing) Object.assign(style, theme.style(spacing.role).value)
  return styleToString(style)
})

const iconSize = computed(() => {
  const size = grid ? grid.props.iconSize : undefined
  return size === undefined || size === null || size === '' ? token('grid-item-icon-size') : addUnit(size)
})
const iconColor = computed(() => props.iconColor ?? token('grid-item-icon-color'))
const iconClass = computed(() => ['wd-grid-item__icon', props.customIcon].filter(Boolean).join(' '))

/** 先拷贝 badgeProps 并过滤 undefined，再用非 undefined 的 max/isDot/value 覆盖，最后 max 缺省补 99。 */
const badgeAttrs = computed<Partial<BadgeProps>>(() => {
  const source = props.badgeProps
  const merged: Partial<BadgeProps> = source
    ? (Object.fromEntries(Object.entries(source).filter(([, value]) => value !== undefined)) as Partial<BadgeProps>)
    : {}
  if (props.max !== undefined) merged.max = props.max
  // 图标角标会超出图标盒；Web view 默认裁剪，保留调用者自定义样式的优先级。
  merged.customStyle = 'overflow: visible;' + (merged.customStyle || '')
  merged.isDot = props.isDot
  if (props.value !== undefined) merged.value = props.value
  if (merged.max === undefined) merged.max = 99
  return merged
})

const hoverClass = computed(() => {
  if (!grid || !clickable.value) return ''
  const custom = grid ? grid.props.hoverClass : undefined
  return custom || 'wd-grid-item__content--hover'
})

watch(clickable, (value) => {
  if (!value) pressed.value = false
})

function handleTouchStart() {
  if (grid && clickable.value) pressed.value = true
}
function handleTouchEnd() {
  if (pressed.value) pressed.value = false
}

/**
 * 点击契约：有父 Grid 且 clickable 为 false 时不 emit、不导航；否则先 emit 无载荷 click，再按 linkType 跳转。
 * 无父 Grid 时保留旧版可点击/可导航意图，不沿用旧版把 ref 对象当布尔判断的错误。
 */
function handleClick() {
  if (!clickable.value) return
  emit('click')
  const url = props.url
  if (!url) return
  switch (props.linkType) {
    case 'reLaunch':
      uni.reLaunch({ url })
      break
    case 'redirectTo':
      uni.redirectTo({ url })
      break
    case 'switchTab':
      uni.switchTab({ url })
      break
    case 'navigateTo':
      uni.navigateTo({ url })
      break
    default:
      console.warn(`[wd-grid-item] linkType 不支持：${String(props.linkType as LinkType)}`)
      break
  }
}
</script>

<style lang="scss">
@use './index.scss';
</style>

<template>
  <view
    :id="cellId"
    class="wd-cell"
    :class="[rootClass, props.customClass]"
    :style="rootStyle"
    @click="handleClick"
    @touchstart="handleTouchStart"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchEnd"
  >
    <!-- 分隔线用显式节点实现，避免依赖关系选择器或伪元素；首项由 CellGroup 的顺序结果排除。 -->
    <view v-if="isBorder" :class="['wd-cell__border', theme.class('border-left').value]" :style="borderStyle" />
    <WotStyleResolver
      v-if="hasBuiltInIcon && iconColorCssEnabled"
      :key="iconColorRevision"
      class="wd-cell__icon-probe"
      :revision="iconColorRevision"
      :properties="['color']"
      @resolved="onIconColorResolved"
    />
    <WotStyleResolver
      v-if="hasBuiltInIcon && iconSizeCssEnabled"
      :key="iconSizeRevision"
      class="wd-cell__icon-size-probe"
      :revision="iconSizeRevision"
      :properties="['font-size']"
      @resolved="onIconSizeResolved"
    />
    <view class="wd-cell__wrapper" :style="wrapperStyle">
      <view v-if="showLeft" class="wd-cell__left" :style="leftStyle">
        <text
          v-if="showAsteriskStart"
          :class="[
            'wd-cell__required',
            'wd-cell__required--left',
            theme.class('required-color').value,
            theme.class('required-font-size').value,
            theme.class('required-line-height').value,
            theme.class('required-left').value
          ]"
          :style="requiredStartStyle"
        >
          *
        </text>
        <slot name="prefix">
          <view
            v-if="props.prefixIcon"
            class="wd-cell__prefix"
            :class="[props.customPrefixClass, theme.class('icon-spacing-right').value]"
            :style="prefixStyle"
          >
            <wd-icon class="wd-cell__prefix-icon" :name="props.prefixIcon" :size="resolvedIconSize" :color="iconColor" />
          </view>
        </slot>
        <view v-if="showTitle" class="wd-cell__title">
          <slot v-if="props.useTitleSlot && slots.title" name="title" />
          <text v-else-if="props.title" :class="['wd-cell__title-text', props.customTitleClass, titleTextClass]" :style="titleStyle">
            {{ props.title }}
          </text>
          <slot v-if="props.useLabelSlot && slots.label" name="label" />
          <text v-else-if="props.label" :class="['wd-cell__label', props.customLabelClass, labelClass]" :style="labelStyle">{{ props.label }}</text>
        </view>
        <text
          v-if="showAsteriskEnd"
          :class="[
            'wd-cell__required',
            'wd-cell__required--right',
            theme.class('required-color').value,
            theme.class('required-font-size').value,
            theme.class('required-line-height').value,
            theme.class('required-right').value
          ]"
          :style="requiredEndStyle"
        >
          *
        </text>
      </view>
      <view :class="['wd-cell__right', rightClass]" :style="rightStyle">
        <view class="wd-cell__body">
          <view class="wd-cell__value" :class="[valueClass, props.customValueClass]" :style="valueStyle">
            <slot>
              <text class="wd-cell__value-text" :class="valueTextClass" :style="valueTextStyle">{{ displayValue }}</text>
            </slot>
          </view>
          <view v-if="props.isLink" class="wd-cell__arrow" :class="theme.class('arrow-margin-left').value" :style="arrowStyle">
            <WotStyleResolver
              v-if="arrowSizeCssEnabled"
              :key="arrowSizeRevision"
              class="wd-cell__arrow-size-probe"
              :revision="arrowSizeRevision"
              :properties="['font-size']"
              @resolved="onArrowSizeResolved"
            />
            <WotStyleResolver
              v-if="arrowColorCssEnabled"
              :key="arrowColorRevision"
              class="wd-cell__arrow-probe"
              :revision="arrowColorRevision"
              :properties="['color']"
              @resolved="onArrowColorResolved"
            />
            <wd-icon class="wd-cell__arrow-icon" :name="props.arrowDirection" :size="arrowIconSize" :color="arrowIconColor" />
          </view>
          <slot v-else name="suffix">
            <view
              v-if="props.suffixIcon"
              class="wd-cell__suffix"
              :class="[props.customSuffixClass, theme.class('suffix-margin-left').value]"
              :style="suffixStyle"
            >
              <wd-icon class="wd-cell__suffix-icon" :name="props.suffixIcon" :size="resolvedIconSize" :color="iconColor" />
            </view>
          </slot>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { cellProps, type CellLayout, type CellValueAlign } from './types'
import { createCellId } from './id'
import { addUnit, styleToString } from '../../common/props'
import { useParent } from '../../composables/use-parent'
import { cellGroupKey, type CellGroupContext, type CellGroupEntry } from '../wd-cell-group/types'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCellTheme } from '../../styles/generated/theme-web-cell.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken } from '../../styles/theme'
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { cellTheme } from './theme.generated'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({
  name: 'wd-cell',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-prefix-class', 'custom-suffix-class', 'custom-label-class', 'custom-value-class', 'custom-title-class']
})
const props = defineProps(cellProps)
const emit = defineEmits(['click'])
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCellTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCellTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(cellTheme, tokens)
const roleFromToken = (name: ComponentCssToken) => name.slice('cell-'.length) as keyof typeof cellTheme

const cellId = createCellId()
const group = useParent<CellGroupContext, CellGroupEntry>(cellGroupKey, { id: cellId })

const pressed = ref(false)
const hoverable = computed(() => props.clickable || props.isLink)

const groupIndex = computed(() => (group ? group.order.value.indexOf(cellId) : -1))
const inheritedBorder = computed(() => !!group && !!group.props.border && groupIndex.value > 0)
/** 显式 border 优先；未设置时才按分组配置和当前顺序推导，首项不画线。 */
const isBorder = computed(() => (props.border === undefined ? inheritedBorder.value : props.border))

const isCenter = computed(() => (props.center === undefined ? !!(group && group.props.center) : props.center))
const cellSize = computed(() => (props.size === undefined ? (group?.props.size as string | undefined) : props.size))
const isLarge = computed(() => cellSize.value === 'large')
const cellTitleWidth = computed(() => (props.titleWidth === undefined ? (group?.props.titleWidth as string | number | undefined) : props.titleWidth))
const cellLayout = computed<CellLayout>(() =>
  props.layout === undefined ? (group?.props.layout as CellLayout | undefined) || 'horizontal' : props.layout
)
const cellValueAlign = computed<CellValueAlign>(() =>
  props.valueAlign === undefined ? (group?.props.valueAlign as CellValueAlign | undefined) || 'right' : props.valueAlign
)

const showAsteriskStart = computed(() => props.required && !props.hideAsterisk && props.asteriskPosition === 'start')
const showAsteriskEnd = computed(() => props.required && !props.hideAsterisk && props.asteriskPosition === 'end')

const showLeft = computed(() => {
  const hasPrefix = !!slots.prefix || !!props.prefixIcon
  const hasTitle = (!!slots.title && props.useTitleSlot) || !!props.title
  const hasLabel = (!!slots.label && props.useLabelSlot) || !!props.label
  return hasPrefix || hasTitle || hasLabel
})
const hasBuiltInIcon = computed(() => (!slots.prefix && !!props.prefixIcon) || (!props.isLink && !slots.suffix && !!props.suffixIcon))
const showTitle = computed(() => (!!slots.title && props.useTitleSlot) || !!props.title || (!!slots.label && props.useLabelSlot) || !!props.label)
const showPlaceholder = computed(() =>
  Boolean(props.placeholder && (props.value === '' || props.value === undefined || props.value === null) && !slots.default)
)
const displayValue = computed(() => (showPlaceholder.value ? props.placeholder : props.value))

const validAligns: CellValueAlign[] = ['left', 'right', 'center']
const textAlign = computed(() => {
  if (cellLayout.value === 'vertical') return 'left'
  return validAligns.includes(cellValueAlign.value) ? cellValueAlign.value : ''
})

// 图标与箭头的外观经 props 传给 wd-icon；启用 CSS 时由受控探针回填最终值。
const ICON_COLOR_SELECTOR = '.wd-cell__icon-probe'
const iconColorCssEnabled = computed(() => theme.enabled('icon-color').value)
const iconColorRevision = computed(() => JSON.stringify(['cell-icon-color', tokens.value['cell-icon-color'], iconColorCssEnabled.value]))
const iconColorBridge = useResolvedStyleProperty(
  'color',
  iconColorRevision,
  computed(() => tokens.value['cell-icon-color']),
  iconColorCssEnabled
)
const iconColor = iconColorBridge.value
function onIconColorResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
}
const ARROW_COLOR_SELECTOR = '.wd-cell__arrow-probe'
const arrowColorCssEnabled = computed(() => theme.enabled('arrow-color').value)
const arrowColorRevision = computed(() => JSON.stringify(['cell-arrow-color', tokens.value['cell-arrow-color'], arrowColorCssEnabled.value]))
const arrowColorBridge = useResolvedStyleProperty(
  'color',
  arrowColorRevision,
  computed(() => tokens.value['cell-arrow-color']),
  arrowColorCssEnabled
)
const arrowIconColor = arrowColorBridge.value
function onArrowColorResolved(values: Record<string, string>, revision?: string) {
  arrowColorBridge.onResolved(values, revision)
}
const ICON_SIZE_SELECTOR = '.wd-cell__icon-size-probe'
const iconSizeCssEnabled = computed(() => props.iconSize === undefined && theme.enabled('icon-size').value)
const iconSizeRevision = computed(() => JSON.stringify(['cell-icon-size', tokens.value['cell-icon-size'], props.iconSize, iconSizeCssEnabled.value]))
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  iconSizeRevision,
  computed(() => (props.iconSize === undefined ? tokens.value['cell-icon-size'] : addUnit(props.iconSize))),
  iconSizeCssEnabled
)
const resolvedIconSize = iconSizeBridge.value
function onIconSizeResolved(values: Record<string, string>, revision?: string) {
  iconSizeBridge.onResolved(values, revision)
}
const ARROW_SIZE_SELECTOR = '.wd-cell__arrow-size-probe'
const arrowSizeCssEnabled = computed(() => theme.enabled('arrow-size').value)
const arrowSizeRevision = computed(() => JSON.stringify(['cell-arrow-size', tokens.value['cell-arrow-size'], arrowSizeCssEnabled.value]))
const arrowSizeBridge = useResolvedStyleProperty(
  'font-size',
  arrowSizeRevision,
  computed(() => tokens.value['cell-arrow-size']),
  arrowSizeCssEnabled
)
const arrowIconSize = arrowSizeBridge.value
function onArrowSizeResolved(values: Record<string, string>, revision?: string) {
  arrowSizeBridge.onResolved(values, revision)
}

const titleFontToken = computed<ComponentCssToken>(() => (isLarge.value ? 'cell-title-font-size-large' : 'cell-title-font-size'))
const titleLineHeightToken = computed<ComponentCssToken>(() => (isLarge.value ? 'cell-title-line-height-large' : 'cell-title-line-height'))
const labelFontToken = computed<ComponentCssToken>(() => (isLarge.value ? 'cell-label-font-size-large' : 'cell-label-font-size'))
const labelLineHeightToken = computed<ComponentCssToken>(() => (isLarge.value ? 'cell-label-line-height-large' : 'cell-label-line-height'))
const valueFontToken = computed<ComponentCssToken>(() => (isLarge.value ? 'cell-value-font-size-large' : 'cell-value-font-size'))
const valueLineHeightToken = computed<ComponentCssToken>(() => (isLarge.value ? 'cell-value-line-height-large' : 'cell-value-line-height'))

const rootClass = computed(() => {
  const classes: string[] = []
  if (isBorder.value) classes.push('is-border')
  if (isLarge.value) classes.push('is-large')
  if (isCenter.value) classes.push('is-center')
  if (pressed.value) classes.push('is-pressed')
  // 大号内边距需要独立平坦类，基础内边距直接落在 .wd-cell。
  if (isLarge.value) classes.push('wd-cell--padding-large')
  classes.push(pressed.value ? theme.class('bg-active').value : theme.class('bg').value)
  return classes.join(' ')
})

const backgroundStyle = computed((): Record<string, string> => {
  const role = pressed.value ? 'bg-active' : 'bg'
  const token = pressed.value ? 'cell-bg-active' : 'cell-bg'
  return theme.enabled(role).value ? {} : { 'background-color': componentBackground(tokens.value, token) }
})
const rootStyle = computed(
  () =>
    styleToString({
      ...backgroundStyle.value,
      ...(isLarge.value ? theme.style('padding-large').value : theme.style('padding').value)
    }) + props.customStyle
)

// 分割线与文本默认值都落在各自的真实节点。
const borderStyle = computed(() =>
  styleToString({
    ...theme.style('border-left').value,
    ...theme.style('border-right').value,
    ...theme.style('border-color').value
  })
)

const wrapperStyle = computed(() =>
  styleToString(
    cellLayout.value === 'vertical'
      ? { 'flex-direction': 'column', 'align-items': 'stretch', 'justify-content': 'flex-start' }
      : {
          'flex-direction': 'row',
          'align-items': isCenter.value ? 'center' : 'flex-start',
          'justify-content': 'space-between'
        }
  )
)

const leftStyle = computed(() => {
  if (cellTitleWidth.value === undefined) return ''
  const width = addUnit(cellTitleWidth.value)
  return styleToString({ width, 'min-width': width, 'max-width': width, flex: 'none' })
})

const rightClass = computed(() => (cellLayout.value === 'vertical' ? theme.class('vertical-padding-top').value : ''))
const rightStyle = computed(() => (cellLayout.value === 'vertical' ? styleToString(theme.style('vertical-padding-top').value) : ''))

// base 类始终存在；--large/--placeholder 只承担变体属性（字号/行高），
// 颜色等无条件属性必须用 base 选择器，否则 helper 键与 SCSS 落点不一致。
const TITLE_TEXT = '.wd-cell__title-text'
const LABEL = '.wd-cell__label'
const VALUE_TEXT = '.wd-cell__value-text'
const titleVariantSelection = computed(() => (isLarge.value ? TITLE_TEXT + '--large' : TITLE_TEXT))
const titleTextClass = computed(() =>
  [
    isLarge.value ? 'wd-cell__title-text--large' : '',
    theme.class('title-color').value,
    theme.class(roleFromToken(titleFontToken.value)).value,
    theme.class(roleFromToken(titleLineHeightToken.value)).value
  ]
    .filter(Boolean)
    .join(' ')
)
const labelClass = computed(() =>
  [
    isLarge.value ? 'wd-cell__label--large' : '',
    theme.class('label-margin-top').value,
    theme.class('label-color').value,
    theme.class(roleFromToken(labelFontToken.value)).value,
    theme.class(roleFromToken(labelLineHeightToken.value)).value
  ]
    .filter(Boolean)
    .join(' ')
)
const labelVariantSelection = computed(() => (isLarge.value ? LABEL + '--large' : LABEL))
const valueTextClass = computed(() =>
  [
    isLarge.value ? 'wd-cell__value-text--large' : '',
    showPlaceholder.value ? 'wd-cell__value-text--placeholder' : '',
    theme.class(showPlaceholder.value ? 'placeholder-color' : 'value-color').value,
    theme.class(roleFromToken(showPlaceholder.value ? 'cell-placeholder-font-size' : valueFontToken.value)).value,
    theme.class(roleFromToken(showPlaceholder.value ? 'cell-placeholder-line-height' : valueLineHeightToken.value)).value
  ]
    .filter(Boolean)
    .join(' ')
)
const titleStyle = computed(() =>
  styleToString({
    ...theme.style('title-color').value,
    ...theme.style(roleFromToken(titleFontToken.value)).value,
    ...theme.style(roleFromToken(titleLineHeightToken.value)).value
  })
)

const labelStyle = computed(() =>
  styleToString({
    ...theme.style('label-margin-top').value,
    ...theme.style('label-color').value,
    ...theme.style(roleFromToken(labelFontToken.value)).value,
    ...theme.style(roleFromToken(labelLineHeightToken.value)).value
  })
)

const requiredBaseStyle = computed(() =>
  styleToString({
    ...theme.style('required-color').value,
    ...theme.style('required-font-size').value,
    ...theme.style('required-line-height').value
  })
)
const requiredStartStyle = computed(() => requiredBaseStyle.value + styleToString(theme.style('required-left').value))
const requiredEndStyle = computed(() => requiredBaseStyle.value + styleToString(theme.style('required-right').value))

const prefixStyle = computed(() => styleToString(theme.style('icon-spacing-right').value))
const suffixStyle = computed(() => styleToString(theme.style('suffix-margin-left').value))
const arrowStyle = computed(() => styleToString(theme.style('arrow-margin-left').value))

const valueClass = computed(() => {
  const classes = ['wd-cell__value', `wd-cell__value--${cellValueAlign.value}`]
  if (props.ellipsis) classes.push('wd-cell__value--ellipsis')
  if (showPlaceholder.value) classes.push('wd-cell__placeholder')
  return classes.join(' ')
})

// 对齐方式来自业务 props，不是主题令牌，继续内联。
const valueStyle = computed(() => (textAlign.value ? styleToString({ 'text-align': textAlign.value }) : ''))

const valueTextStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style(showPlaceholder.value ? 'placeholder-color' : 'value-color').value,
    ...theme.style(roleFromToken(showPlaceholder.value ? 'cell-placeholder-font-size' : valueFontToken.value)).value,
    ...theme.style(roleFromToken(showPlaceholder.value ? 'cell-placeholder-line-height' : valueLineHeightToken.value)).value
  }
  // 文本不支持 margin；对齐仍写在实际 text 节点。
  if (textAlign.value) style['text-align'] = textAlign.value
  if (props.ellipsis) {
    style.overflow = 'hidden'
    style['text-overflow'] = 'ellipsis'
    style['white-space'] = 'nowrap'
  }
  return styleToString(style)
})

function handleTouchStart() {
  if (hoverable.value) pressed.value = true
}
function handleTouchEnd() {
  if (pressed.value) pressed.value = false
}

/** 仅 clickable / isLink 触发 click；仅 isLink 且 to 有值时跳转。 */
function handleClick() {
  if (props.clickable || props.isLink) emit('click')
  if (!props.to || !props.isLink) return
  if (props.replace) {
    uni.redirectTo({ url: props.to })
  } else {
    uni.navigateTo({ url: props.to })
  }
}
</script>

<style lang="scss">
@use './index.scss';
</style>

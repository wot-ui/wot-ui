<template>
  <!-- #ifdef APP-HARMONY -->
  <view :id="checkboxId" :class="['wd-checkbox', rootClass]" :style="rootStyle" @click="handleNativeClick">
    <!-- 鸿蒙用显式停止冒泡，规避当前 Vapor .stop 回调保留已卸载实例。 -->
    <!-- 只有默认图标实际渲染时才挂载主题读数探针。 -->
    <WotStyleResolver
      v-if="resolveIcon"
      :key="iconRevision"
      :class="['wd-checkbox__icon', iconTokenClasses]"
      :revision="iconRevision"
      :properties="['color', 'font-size']"
      @resolved="onIconResolved"
    />
    <view v-if="slots.default" class="wd-checkbox__label" :class="labelClasses" :style="labelStyle">
      <!-- 微信作用域插槽会生成 view 包装，不能放进 text；App 仍需 text 承载普通文案。 -->
      <!-- #ifdef MP-WEIXIN -->
      <view class="wd-checkbox__label-text" :class="labelTextClasses" :style="labelTextStyle"><slot :label-style="labelTextStyle" /></view>
      <!-- #endif -->
      <!-- #ifndef MP-WEIXIN -->
      <text class="wd-checkbox__label-text" :class="labelTextClasses" :style="labelTextStyle"><slot :label-style="labelTextStyle" /></text>
      <!-- #endif -->
    </view>

    <template v-if="isButton">
      <!-- button 形状：自定义 icon 插槽替换整个角标容器，与旧模板层级一致。 -->
      <slot name="icon" :is-checked="isChecked">
        <view v-if="isChecked" class="wd-checkbox__shape" :class="shapeClasses" :style="shapeStyle">
          <wd-icon
            class="wd-checkbox__icon"
            :class="iconNodeClasses"
            :name="iconValue"
            :size="iconSize"
            :color="iconColor"
            :custom-style="iconCustomStyle"
          />
        </view>
      </slot>
    </template>
    <view v-else class="wd-checkbox__shape" :class="shapeClasses" :style="shapeStyle">
      <slot name="icon" :is-checked="isChecked">
        <wd-icon
          class="wd-checkbox__icon"
          :class="iconNodeClasses"
          :name="iconValue"
          :size="iconSize"
          :color="iconColor"
          :custom-style="iconCustomStyle"
        />
      </slot>
    </view>
  </view>
  <!-- #endif -->
  <!-- #ifndef APP-HARMONY -->
  <view :id="checkboxId" :class="['wd-checkbox', rootClass]" :style="rootStyle" @click.stop="handleClick">
    <!-- 根节点承担整行点击；.stop 保证嵌入可点击 Cell 时一次点击只做一次操作（见 01-handoff.md 修复项）。 -->
    <WotStyleResolver
      v-if="resolveIcon"
      :key="iconRevision"
      :class="['wd-checkbox__icon', iconTokenClasses]"
      :revision="iconRevision"
      :properties="['color', 'font-size']"
      @resolved="onIconResolved"
    />
    <view v-if="slots.default" class="wd-checkbox__label" :class="labelClasses" :style="labelStyle">
      <!-- 微信作用域插槽会生成 view 包装，不能放进 text；App 仍需 text 承载普通文案。 -->
      <!-- #ifdef MP-WEIXIN -->
      <view class="wd-checkbox__label-text" :class="labelTextClasses" :style="labelTextStyle"><slot :label-style="labelTextStyle" /></view>
      <!-- #endif -->
      <!-- #ifndef MP-WEIXIN -->
      <text class="wd-checkbox__label-text" :class="labelTextClasses" :style="labelTextStyle"><slot :label-style="labelTextStyle" /></text>
      <!-- #endif -->
    </view>

    <template v-if="isButton">
      <!-- button 形状：自定义 icon 插槽替换整个角标容器，与旧模板层级一致。 -->
      <slot name="icon" :is-checked="isChecked">
        <view v-if="isChecked" class="wd-checkbox__shape" :class="shapeClasses" :style="shapeStyle">
          <wd-icon
            class="wd-checkbox__icon"
            :class="iconNodeClasses"
            :name="iconValue"
            :size="iconSize"
            :color="iconColor"
            :custom-style="iconCustomStyle"
          />
        </view>
      </slot>
    </template>
    <view v-else class="wd-checkbox__shape" :class="shapeClasses" :style="shapeStyle">
      <slot name="icon" :is-checked="isChecked">
        <wd-icon
          class="wd-checkbox__icon"
          :class="iconNodeClasses"
          :name="iconValue"
          :size="iconSize"
          :color="iconColor"
          :custom-style="iconCustomStyle"
        />
      </slot>
    </view>
  </view>
  <!-- #endif -->
</template>

<script setup lang="ts">
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, onBeforeMount, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import {
  checkboxKey,
  checkboxProps,
  type CheckboxDirection,
  type CheckboxEntry,
  type CheckboxPlacement,
  type CheckboxProvide,
  type CheckboxValue
} from './types'
import { createCheckboxId } from './id'
import { resolveCheckboxLength } from './style-length'
import { styleToString } from '../../common/props'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCheckboxTheme } from '../../styles/generated/theme-web-checkbox.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { checkboxTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({
  name: 'wd-checkbox',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-label-class']
})

const props = defineProps(checkboxProps)
const formDisabled = useFormDisabled(props)
const emit = defineEmits<{
  'update:modelValue': [value: CheckboxValue]
  change: [payload: { value: CheckboxValue }]
}>()

const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCheckboxTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCheckboxTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(checkboxTheme, themeTokens)
const roleBySignature = new Map(
  Object.entries(checkboxTheme).map(([role, definition]) => [
    [definition.token, definition.consumer, definition.property, definition.selector].join('|'),
    role as keyof typeof checkboxTheme
  ])
)
const roleFor = (name: ComponentCssToken, consumer: string, property: string, selector: string) =>
  roleBySignature.get([name, consumer, property, selector].join('|'))
/** 旧 resolver 负责把令牌里的 calc 乘法折叠成具体像素；只作未验收平台的具体值回退。 */
const concreteToken = (name: ComponentCssToken) => resolveCheckboxLength(readThemeToken(themeTokens.value, name))

/** 主题落点与未验收平台的具体值回退；全部按延迟 getter 读取当前主题。 */
function tokenClass(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.class(role).value : ''
}
function fallback(name: ComponentCssToken, consumer: string, property: string, selector: string, concrete?: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.style(role, concrete ? { fallback: concrete } : undefined).value : {}
}
function enabled(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  const role = roleFor(name, consumer, property, selector)
  return role ? theme.enabled(role).value : false
}

const checkboxId = createCheckboxId()
/** 显式提供 getter，组只读取身份与 raw disabled，不保存实例。 */
const entry: CheckboxEntry = {
  id: checkboxId,
  get name() {
    return props.name
  },
  get disabled() {
    return props.disabled === true
  }
}
const group = useParent<CheckboxProvide, CheckboxEntry>(checkboxKey, entry)

/** 组内按 name 严格身份；独立使用按 modelValue === trueValue。 */
const isChecked = computed(() => (group ? group.isSelected(props.name) : props.modelValue === props.trueValue))

const typeValue = computed(() => props.type || group?.props.type || 'circle')
const isButton = computed(() => typeValue.value === 'button')

/** 半选只影响非 button 的默认图标；button 保持“选中才出现勾角”的旧行为。 */
const iconValue = computed(() => {
  if (props.indeterminate && !isButton.value) return 'minus-circle-fill'
  switch (typeValue.value) {
    case 'circle':
      return isChecked.value ? 'check-circle-fill' : 'uncheck-circle'
    case 'square':
      return isChecked.value ? 'check-square-fill' : 'uncheck-square'
    case 'dot':
      return isChecked.value ? 'check-circle-radio-fill' : 'uncheck-circle'
    case 'button':
      return isChecked.value ? 'check' : ''
    default:
      return ''
  }
})

const checkedColorValue = computed(() => props.checkedColor || group?.props.checkedColor)
const uncheckedColorValue = computed(() => props.uncheckedColor || group?.props.uncheckedColor)

const disabledValue = computed(() => {
  if (formDisabled.value) return true
  if (props.disabled !== undefined && props.disabled !== null) return props.disabled
  if (group) {
    const { max, min, modelValue, disabled } = group.props
    if ((max && modelValue.length >= max && !isChecked.value) || (min && modelValue.length <= min && isChecked.value) || disabled) {
      return true
    }
  }
  return false
})

const readonlyValue = computed(() => (props.readonly !== undefined && props.readonly !== null ? props.readonly : group?.props.readonly || false))

const directionValue = computed<CheckboxDirection>(() =>
  props.direction !== undefined && props.direction !== null ? props.direction : group?.props.direction || 'vertical'
)

const placementValue = computed<CheckboxPlacement>(() =>
  props.placement !== undefined && props.placement !== null ? props.placement : group?.props.placement || 'left'
)

const isLast = computed(() => (group ? group.isLastChild(checkboxId) : true))

/** button 形态角标图标用固定白色；其它形态随选中态切换，属性覆盖优先于主题。 */
const iconColorOverride = computed(() => {
  if (isButton.value) return ''
  if ((isChecked.value || props.indeterminate) && checkedColorValue.value) return checkedColorValue.value
  if (!isChecked.value && uncheckedColorValue.value) return uncheckedColorValue.value
  return ''
})
const iconColorToken = computed<ComponentCssToken>(() =>
  isButton.value ? 'checkbox-button-icon-color' : isChecked.value || props.indeterminate ? 'checkbox-color-checked' : 'checkbox-unchecked-color'
)
const iconColorSelector = computed(
  () => `.wd-checkbox__icon--${isButton.value ? 'button-color' : isChecked.value || props.indeterminate ? 'checked' : 'unchecked'}`
)
const iconColorConcrete = computed(() => iconColorOverride.value || readThemeToken(themeTokens.value, iconColorToken.value))
const iconSizeToken = computed<ComponentCssToken>(() => (isButton.value ? 'checkbox-button-icon-size' : 'checkbox-icon-size'))
const iconSizeSelector = computed(() => `.wd-checkbox__icon--${isButton.value ? 'button-size' : 'size'}`)
const iconSizeConcrete = computed(() => readThemeToken(themeTokens.value, iconSizeToken.value))
/** 自定义 icon 插槽替换整个图形时不建立主题读取。 */
const hasIcon = computed(() => !slots.icon && (isButton.value ? isChecked.value : true))
const iconRevision = computed(() =>
  hasIcon.value
    ? JSON.stringify([
        iconColorToken.value,
        iconColorConcrete.value,
        iconColorSelector.value,
        iconSizeToken.value,
        iconSizeConcrete.value,
        iconSizeSelector.value
      ])
    : ''
)
const iconColorBridge = useResolvedStyleProperty(
  'color',
  iconRevision,
  iconColorConcrete,
  computed(() => !iconColorOverride.value && enabled(iconColorToken.value, 'checkbox.icon', 'color', iconColorSelector.value))
)
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  iconRevision,
  iconSizeConcrete,
  computed(() => enabled(iconSizeToken.value, 'checkbox.icon', 'font-size', iconSizeSelector.value))
)
const iconColor = iconColorBridge.value
const iconSize = iconSizeBridge.value
const iconTokenClasses = computed(() => [
  tokenClass(iconColorToken.value, 'checkbox.icon', 'color', iconColorSelector.value),
  tokenClass(iconSizeToken.value, 'checkbox.icon', 'font-size', iconSizeSelector.value)
])
const resolveIcon = computed(() => hasIcon.value && (iconColorBridge.enabled.value || iconSizeBridge.enabled.value))
function onIconResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
  iconSizeBridge.onResolved(values, revision)
}
/** 主题落点按状态选择，选择器必须对应 index.scss 中已声明的平坦 BEM 类。 */
const buttonTokenClasses = computed(() => [
  tokenClass('checkbox-button-min-width', 'checkbox.button', 'min-width', '.wd-checkbox--button-min-width'),
  tokenClass('checkbox-button-max-width', 'checkbox.button', 'max-width', '.wd-checkbox--button-max-width'),
  tokenClass('checkbox-button-margin', 'checkbox.button', 'margin', '.wd-checkbox--button-margin'),
  tokenClass('checkbox-button-border-radius', 'checkbox.button', 'border-radius', '.wd-checkbox--button-radius'),
  tokenClass('checkbox-button-border-width', 'checkbox.button', 'border-width', '.wd-checkbox--button-border-width'),
  isChecked.value
    ? tokenClass('checkbox-color-checked', 'checkbox.button', 'border-color', '.wd-checkbox--button-border-checked')
    : tokenClass('checkbox-button-bg', 'checkbox.button', 'border-color', '.wd-checkbox--button-border'),
  tokenClass('checkbox-button-font-size', 'checkbox.button', 'font-size', '.wd-checkbox--button-font-size'),
  tokenClass('checkbox-button-line-height', 'checkbox.button', 'line-height', '.wd-checkbox--button-line-height'),
  isChecked.value ? tokenClass('checkbox-color-checked', 'checkbox.button', 'color', '.wd-checkbox--button-color-checked') : '',
  isChecked.value ? tokenClass('checkbox-button-bg-checked', 'checkbox.button', 'background-color', '.wd-checkbox--button-bg-checked') : ''
])
const rootClass = computed(() => {
  const classes = ['wd-checkbox', `wd-checkbox--${placementValue.value}`]
  classes.push(isButton.value ? 'is-button' : `wd-checkbox--${directionValue.value}`)
  if (isChecked.value) classes.push('is-checked')
  if (props.indeterminate) classes.push('is-indeterminate')
  if (disabledValue.value) classes.push('is-disabled')
  if (isButton.value) classes.push(...buttonTokenClasses.value)
  else if (group && directionValue.value === 'horizontal' && !isLast.value)
    classes.push(tokenClass('checkbox-horizontal-margin', 'checkbox.member', 'margin', '.wd-checkbox--member-margin'))
  if (disabledValue.value) classes.push(tokenClass('checkbox-opacity-disabled', 'checkbox.root', 'opacity', '.wd-checkbox--disabled'))
  if (props.customClass) classes.push(props.customClass)
  return classes.filter(Boolean).join(' ')
})

/** button 形态的根节点承载尺寸、边框与文本色；非 button 只保留成员间距。 */
function buttonRootStyle(): Record<string, string> {
  const checkedBackground: Record<string, string> =
    isChecked.value && enabled('checkbox-button-bg-checked', 'checkbox.button', 'background-color', '.wd-checkbox--button-bg-checked')
      ? {}
      : {
          'background-color': isChecked.value
            ? componentBackground(themeTokens.value, 'checkbox-button-bg-checked')
            : componentBackground(themeTokens.value, 'checkbox-button-bg')
        }
  const style: Record<string, string> = {
    ...fallback(
      'checkbox-button-min-width',
      'checkbox.button',
      'min-width',
      '.wd-checkbox--button-min-width',
      concreteToken('checkbox-button-min-width')
    ),
    ...fallback(
      'checkbox-button-max-width',
      'checkbox.button',
      'max-width',
      '.wd-checkbox--button-max-width',
      concreteToken('checkbox-button-max-width')
    ),
    ...fallback('checkbox-button-margin', 'checkbox.button', 'margin', '.wd-checkbox--button-margin'),
    ...fallback('checkbox-button-border-radius', 'checkbox.button', 'border-radius', '.wd-checkbox--button-radius'),
    // 分离 border/background 长写，避免 App 原生对简写的支持差异。
    ...checkedBackground,
    ...fallback('checkbox-button-border-width', 'checkbox.button', 'border-width', '.wd-checkbox--button-border-width'),
    'border-style': 'solid',
    ...(isChecked.value
      ? fallback('checkbox-color-checked', 'checkbox.button', 'border-color', '.wd-checkbox--button-border-checked')
      : fallback('checkbox-button-bg', 'checkbox.button', 'border-color', '.wd-checkbox--button-border')),
    ...fallback('checkbox-button-font-size', 'checkbox.button', 'font-size', '.wd-checkbox--button-font-size'),
    ...fallback('checkbox-button-line-height', 'checkbox.button', 'line-height', '.wd-checkbox--button-line-height')
  }
  if (isChecked.value) Object.assign(style, fallback('checkbox-color-checked', 'checkbox.button', 'color', '.wd-checkbox--button-color-checked'))
  return style
}
/** 复刻旧版根节点 flex 规则：left=row-reverse+flex-end，right 在纵向为 space-between、横向为 flex-start。 */
const rootStyle = computed(() => {
  const style: Record<string, string> = {
    position: 'relative',
    display: 'flex',
    'flex-direction': placementValue.value === 'left' ? 'row-reverse' : 'row',
    'align-items': 'center',
    'justify-content': isButton.value
      ? 'center'
      : placementValue.value === 'left'
      ? 'flex-end'
      : directionValue.value === 'horizontal'
      ? 'flex-start'
      : 'space-between',
    overflow: 'hidden',
    'box-sizing': 'border-box'
  }
  if (isButton.value) {
    Object.assign(style, buttonRootStyle())
  } else {
    // 纵向成员独占一行；横向成员按内容宽度排版，末项不再叠加右间距。
    if (group && directionValue.value === 'vertical') style.width = '100%'
    if (directionValue.value === 'horizontal' && !isLast.value)
      Object.assign(style, fallback('checkbox-horizontal-margin', 'checkbox.member', 'margin', '.wd-checkbox--member-margin'))
  }
  if (disabledValue.value) Object.assign(style, fallback('checkbox-opacity-disabled', 'checkbox.root', 'opacity', '.wd-checkbox--disabled'))
  return styleToString(style) + props.customStyle
})

const labelClasses = computed(() => {
  const classes: string[] = []
  if (isButton.value) classes.push(tokenClass('checkbox-button-padding', 'checkbox.label-gap', 'padding', '.wd-checkbox__label--button-padding'))
  else if (placementValue.value === 'left')
    classes.push(tokenClass('checkbox-label-margin', 'checkbox.label-gap', 'margin-left', '.wd-checkbox__label--margin-left'))
  else classes.push(tokenClass('checkbox-label-margin', 'checkbox.label-gap', 'margin-right', '.wd-checkbox__label--margin-right'))
  if (props.customLabelClass) classes.push(props.customLabelClass)
  return classes
})
const labelStyle = computed(() => {
  const style: Record<string, string> = {}
  if (isButton.value) {
    Object.assign(style, fallback('checkbox-button-padding', 'checkbox.label-gap', 'padding', '.wd-checkbox__label--button-padding'))
    style.margin = 'auto'
    style['text-align'] = 'center'
    style['max-width'] = '100%'
    style.overflow = 'hidden'
  } else if (placementValue.value === 'left') {
    Object.assign(style, fallback('checkbox-label-margin', 'checkbox.label-gap', 'margin-left', '.wd-checkbox__label--margin-left'))
  } else {
    Object.assign(style, fallback('checkbox-label-margin', 'checkbox.label-gap', 'margin-right', '.wd-checkbox__label--margin-right'))
  }
  return styleToString(style)
})

/** 同时提供给默认插槽，供原生嵌套 text 显式绑定；子 text 不继承外层样式。 */
const labelTextClasses = computed(() => [
  isButton.value
    ? tokenClass('checkbox-button-font-size', 'checkbox.label', 'font-size', '.wd-checkbox__label-text--button-font-size')
    : tokenClass('checkbox-label-font-size', 'checkbox.label', 'font-size', '.wd-checkbox__label-text--font-size'),
  isButton.value
    ? tokenClass('checkbox-button-line-height', 'checkbox.label', 'line-height', '.wd-checkbox__label-text--button-line-height')
    : tokenClass('checkbox-label-line-height', 'checkbox.label', 'line-height', '.wd-checkbox__label-text--line-height'),
  tokenClass('checkbox-label-color', 'checkbox.label', 'color', '.wd-checkbox__label-text--color')
])
const labelTextStyle = computed(() => {
  const style: Record<string, string> = {
    ...(isButton.value
      ? fallback('checkbox-button-font-size', 'checkbox.label', 'font-size', '.wd-checkbox__label-text--button-font-size')
      : fallback('checkbox-label-font-size', 'checkbox.label', 'font-size', '.wd-checkbox__label-text--font-size')),
    ...(isButton.value
      ? fallback('checkbox-button-line-height', 'checkbox.label', 'line-height', '.wd-checkbox__label-text--button-line-height')
      : fallback('checkbox-label-line-height', 'checkbox.label', 'line-height', '.wd-checkbox__label-text--line-height')),
    ...fallback('checkbox-label-color', 'checkbox.label', 'color', '.wd-checkbox__label-text--color')
  }
  if (isButton.value) {
    style.overflow = 'hidden'
    style['text-overflow'] = 'ellipsis'
    style['white-space'] = 'nowrap'
  } else {
    style['word-break'] = 'break-all'
  }
  return styleToString(style)
})

const shapeClasses = computed(() => {
  const classes: string[] = []
  if (isButton.value) {
    classes.push(
      tokenClass('checkbox-button-shape-top', 'checkbox.shape', 'top', '.wd-checkbox__shape--top'),
      tokenClass('checkbox-button-shape-size', 'checkbox.shape', 'width', '.wd-checkbox__shape--size'),
      tokenClass('checkbox-button-shape-border-radius', 'checkbox.shape', 'border-radius', '.wd-checkbox__shape--radius'),
      tokenClass('checkbox-color-checked', 'checkbox.shape', 'background-color', '.wd-checkbox__shape--bg'),
      placementValue.value === 'right'
        ? tokenClass('checkbox-button-shape-right', 'checkbox.shape', 'right', '.wd-checkbox__shape--right')
        : tokenClass('checkbox-button-shape-left', 'checkbox.shape', 'left', '.wd-checkbox__shape--left')
    )
  }
  return classes
})
const shapeStyle = computed(() => {
  if (!isButton.value) return ''
  const style: Record<string, string> = {
    position: 'absolute',
    ...fallback('checkbox-button-shape-top', 'checkbox.shape', 'top', '.wd-checkbox__shape--top', concreteToken('checkbox-button-shape-top')),
    ...fallback('checkbox-button-shape-size', 'checkbox.shape', 'width', '.wd-checkbox__shape--size'),
    ...fallback('checkbox-button-shape-size', 'checkbox.shape', 'height', '.wd-checkbox__shape--size'),
    ...fallback('checkbox-button-shape-border-radius', 'checkbox.shape', 'border-radius', '.wd-checkbox__shape--radius'),
    ...fallback('checkbox-color-checked', 'checkbox.shape', 'background-color', '.wd-checkbox__shape--bg')
  }
  if (placementValue.value === 'right')
    Object.assign(
      style,
      fallback('checkbox-button-shape-right', 'checkbox.shape', 'right', '.wd-checkbox__shape--right', concreteToken('checkbox-button-shape-right'))
    )
  else
    Object.assign(
      style,
      fallback('checkbox-button-shape-left', 'checkbox.shape', 'left', '.wd-checkbox__shape--left', concreteToken('checkbox-button-shape-left'))
    )
  return styleToString(style)
})

/** 角标内的勾选图标绝对定位；位置随 placement 左右翻转。 */
function buttonIconClass(): string {
  return placementValue.value === 'right'
    ? tokenClass('checkbox-button-icon-left', 'checkbox.button-icon', 'left', '.wd-checkbox__icon--button-left')
    : tokenClass('checkbox-button-icon-right', 'checkbox.button-icon', 'right', '.wd-checkbox__icon--button-right')
}
/** 基础类写在模板的真实 wd-icon 节点上；这里只维护状态定位类。 */
const iconNodeClasses = computed(() => {
  const classes: string[] = []
  if (isButton.value)
    classes.push(
      // 顶部偏移与左右定位一样由真实节点类接管；启用时不再保留 top 内联。
      tokenClass('checkbox-button-icon-top', 'checkbox.button-icon', 'top', '.wd-checkbox__icon--button-top'),
      buttonIconClass()
    )
  return classes
})
const iconCustomStyle = computed(() => {
  if (!isButton.value) return ''
  const style: Record<string, string> = {
    position: 'absolute',
    ...fallback(
      'checkbox-button-icon-top',
      'checkbox.button-icon',
      'top',
      '.wd-checkbox__icon--button-top',
      concreteToken('checkbox-button-icon-top')
    )
  }
  if (placementValue.value === 'right')
    Object.assign(
      style,
      fallback(
        'checkbox-button-icon-left',
        'checkbox.button-icon',
        'left',
        '.wd-checkbox__icon--button-left',
        concreteToken('checkbox-button-icon-left')
      )
    )
  else
    Object.assign(
      style,
      fallback(
        'checkbox-button-icon-right',
        'checkbox.button-icon',
        'right',
        '.wd-checkbox__icon--button-right',
        concreteToken('checkbox-button-icon-right')
      )
    )
  return styleToString(style)
})

// #ifdef APP-HARMONY
function handleNativeClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
  handleClick()
}
// #endif

/** 点击：组内只由 Group 发 update/change；独立使用依次发出同样两个事件。 */
function handleClick() {
  if (disabledValue.value || readonlyValue.value) return
  if (group) {
    group.changeSelectState(props.name)
    return
  }
  const newValue = props.modelValue === props.trueValue ? props.falseValue : props.trueValue
  emit('update:modelValue', newValue)
  emit('change', { value: newValue })
}

defineExpose({ toggle: handleClick })

watch(
  () => props.name,
  () => {
    if (group) group.checkDuplicateName(checkboxId, props.name)
  }
)

watch(
  () => props.type,
  (newValue) => {
    const type = ['circle', 'square', 'button', 'dot']
    if (newValue !== undefined && newValue !== null && type.indexOf(newValue) === -1) {
      console.error(`type must be one of ${type.toString()}`)
    }
  }
)

onBeforeMount(() => {
  // eslint-disable-next-line quotes
  if ((props.modelValue as unknown) === null && !group) console.warn("checkbox's value must be set")
  // 旧版用 !name 判断，会把合法 name=0/false 误报；这里只把空字符串视为真正缺失。
  // eslint-disable-next-line quotes
  if (group && props.name === '') console.warn("checkbox's name must be set when used in checkbox-group")
})
</script>

<style lang="scss">
@use './index.scss';
</style>

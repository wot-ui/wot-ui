<template>
  <view :class="['wd-radio', rootClass, props.customClass]" :style="rootStyle" @click="handleClick">
    <!-- 只有默认图标实际渲染时才挂载主题读数探针。 -->
    <WotStyleResolver
      v-if="resolveIcon"
      :key="iconRevision"
      :class="['wd-radio__icon', iconTokenClasses]"
      :revision="iconRevision"
      :properties="['color', 'font-size']"
      @resolved="onIconResolved"
    />
    <view v-if="hasLabel" class="wd-radio__label" :class="[labelClasses, props.customLabelClass]" :style="labelWrapperStyle">
      <!-- 默认插槽按旧版语义承载文案：x 需要显式 text 与颜色字号，不能依赖 Web 继承。 -->
      <!-- 微信作用域插槽生成 view 包装，使用 view 避免 text 丢弃插槽内容。 -->
      <!-- #ifdef MP-WEIXIN -->
      <view class="wd-radio__label-text" :class="[labelTextClasses, isButton ? 'wd-radio__label-text--button' : '']" :style="labelTextStyle">
        <slot :label-style="labelTextStyle" />
      </view>
      <!-- #endif -->
      <!-- #ifndef MP-WEIXIN -->
      <text class="wd-radio__label-text" :class="[labelTextClasses, isButton ? 'wd-radio__label-text--button' : '']" :style="labelTextStyle">
        <slot :label-style="labelTextStyle" />
      </text>
      <!-- #endif -->
    </view>

    <!-- button 形态：旧版自定义图标插槽整体替换 shape 容器，这里保持同样的替换位置。 -->
    <template v-if="isButton">
      <slot name="icon" :is-checked="isChecked">
        <view v-if="isChecked" class="wd-radio__shape" :class="shapeClasses" :style="shapeStyle">
          <wd-icon
            class="wd-radio__icon"
            :class="iconNodeClasses"
            :custom-style="buttonIconStyle"
            :name="iconValue"
            :size="iconSize"
            :color="iconColor"
          />
        </view>
      </slot>
    </template>
    <view v-else class="wd-radio__shape">
      <slot name="icon" :is-checked="isChecked">
        <wd-icon class="wd-radio__icon" :class="iconNodeClasses" :name="iconValue" :size="iconSize" :color="iconColor" />
      </slot>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, inject, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { radioProps, type RadioDirection, type RadioPlacement, type RadioType } from './types'
import { radioGroupKey } from '../wd-radio-group/types'
import { resolveRadioLength } from './style-length'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebRadioTheme } from '../../styles/generated/theme-web-radio.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { radioTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({
  name: 'wd-radio',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-label-class']
})

const props = defineProps(radioProps)
const formDisabled = useFormDisabled(props)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebRadioTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebRadioTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(radioTheme, themeTokens)
/** 旧 resolver 负责把令牌里的 calc 乘法折叠成具体像素；只作未验收平台的具体值回退。 */
const concreteToken = (name: ComponentCssToken) => resolveRadioLength(readThemeToken(themeTokens.value, name))

/** 只读取最近一层 Group；无 Group 时不建立独立选择模式。 */
const radioGroup = inject(radioGroupKey, null)

const typeValue = computed<RadioType | undefined>(() => props.type || radioGroup?.props.type)
const placementValue = computed<RadioPlacement | undefined>(() => props.placement || radioGroup?.props.placement)
const directionValue = computed<RadioDirection | undefined>(() => props.direction || radioGroup?.props.direction)

/** 显式 false 也必须覆盖 Group；只有 undefined 才继承。 */
const disabledValue = computed(() => {
  if (formDisabled.value) return true
  if (props.disabled !== undefined) return props.disabled
  return radioGroup ? radioGroup.props.disabled : false
})
const readonlyValue = computed(() => {
  if (props.readonly !== undefined) return props.readonly
  return radioGroup ? radioGroup.props.readonly : false
})

/** 严格相等：`0` / `'0'` / `false` 互不相等，false 不代表“未选择”。 */
const isChecked = computed(() => (radioGroup ? props.value === radioGroup.props.modelValue : false))

const hasLabel = computed(() => !!slots.default)
const isButton = computed(() => typeValue.value === 'button')

const iconValue = computed(() => {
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

/** 选中/未选中色：先读属性覆盖（组件与 Group），否则交给主题落点。 */
const checkedColorOverride = computed(() => props.checkedColor || radioGroup?.props.checkedColor || '')
const uncheckedColorOverride = computed(() => props.uncheckedColor || radioGroup?.props.uncheckedColor || '')
const iconColorRole = computed(() =>
  isButton.value ? ('button-icon-color' as const) : isChecked.value ? ('icon-checked' as const) : ('unchecked-color' as const)
)
const iconColorOverride = computed(() => (isButton.value ? '' : isChecked.value ? checkedColorOverride.value : uncheckedColorOverride.value))
const iconColorConcrete = computed(
  () =>
    iconColorOverride.value ||
    (isButton.value
      ? concreteToken('radio-button-icon-color')
      : isChecked.value
      ? concreteToken('radio-checked-color')
      : concreteToken('radio-unchecked-color'))
)
const iconSizeRole = computed(() => (isButton.value ? ('button-icon-font-size' as const) : ('icon-font-size' as const)))
const iconSizeConcrete = computed(() => concreteToken(isButton.value ? 'radio-button-icon-size' : 'radio-icon-size'))
/** 自定义 icon 插槽替换整个图形时不建立主题读取。 */
const hasIcon = computed(() => !slots.icon && (isButton.value ? isChecked.value : true))
const iconRevision = computed(() =>
  hasIcon.value ? JSON.stringify([iconColorRole.value, iconColorConcrete.value, iconSizeRole.value, iconSizeConcrete.value]) : ''
)
const iconColorBridge = useResolvedStyleProperty(
  'color',
  iconRevision,
  iconColorConcrete,
  computed(() => !iconColorOverride.value && theme.enabled(iconColorRole.value).value)
)
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  iconRevision,
  iconSizeConcrete,
  computed(() => theme.enabled(iconSizeRole.value).value)
)
const iconColor = iconColorBridge.value
const iconSize = iconSizeBridge.value
const iconTokenClasses = computed(() => [theme.class(iconColorRole.value).value, theme.class(iconSizeRole.value).value])
const resolveIcon = computed(() => hasIcon.value && (iconColorBridge.enabled.value || iconSizeBridge.enabled.value))
function onIconResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
  iconSizeBridge.onResolved(values, revision)
}

/** button 形态的装饰圆只由真实 view 绘制，不依赖伪元素或 deep。 */
const shapeClasses = computed(() => {
  const classes: string[] = []
  if (isButton.value) {
    classes.push(
      theme.class('button-shape-top').value,
      theme.class('button-shape-width').value,
      theme.class('button-shape-border-radius').value,
      theme.class('shape-bg').value,
      placementValue.value === 'right' ? theme.class('button-shape-right').value : theme.class('button-shape-left').value
    )
  }
  return classes
})
const shapeStyle = computed(() => {
  if (!isButton.value) return ''
  const style: Record<string, string> = {
    position: 'absolute',
    ...theme.style('button-shape-top', { fallback: concreteToken('radio-button-shape-top') }).value,
    ...theme.style('button-shape-width').value,
    ...theme.style('button-shape-height').value,
    ...theme.style('button-shape-border-radius').value,
    ...theme.style('shape-bg').value
  }
  if (placementValue.value === 'right') {
    Object.assign(style, theme.style('button-shape-right', { fallback: concreteToken('radio-button-shape-right') }).value)
  } else {
    Object.assign(style, theme.style('button-shape-left', { fallback: concreteToken('radio-button-shape-left') }).value)
  }
  return styleToString(style)
})

/** 角标内的勾选图标绝对定位在装饰圆内；位置随 placement 左右翻转。 */
function buttonIconClass(): string {
  return placementValue.value === 'right' ? theme.class('button-icon-left').value : theme.class('button-icon-right').value
}
/** 基础类写在模板的真实 wd-icon 节点上；这里只维护状态定位类。 */
const iconNodeClasses = computed(() => {
  const classes: string[] = []
  if (isButton.value)
    classes.push(
      // 顶部偏移与左右定位一样由真实节点类接管；启用时不再保留 top 内联。
      theme.class('button-icon-top').value,
      buttonIconClass()
    )
  return classes
})
const buttonIconStyle = computed(() => {
  if (!isButton.value) return ''
  const style: Record<string, string> = {
    position: 'absolute',
    ...theme.style('button-icon-top', { fallback: concreteToken('radio-button-icon-top') }).value
  }
  if (placementValue.value === 'right') {
    Object.assign(style, theme.style('button-icon-left', { fallback: concreteToken('radio-button-icon-left') }).value)
  } else {
    Object.assign(style, theme.style('button-icon-right', { fallback: concreteToken('radio-button-icon-right') }).value)
  }
  return styleToString(style)
})

const labelClasses = computed(() => {
  const classes: string[] = []
  if (isButton.value) classes.push(theme.class('button-padding').value)
  else if (placementValue.value === 'left') {
    classes.push(theme.class('label-margin-left').value)
  } else if (placementValue.value === 'right') {
    classes.push(theme.class('label-margin-right').value)
  }
  return classes
})
const labelWrapperStyle = computed(() => {
  if (isButton.value) {
    return styleToString({
      ...theme.style('button-padding').value,
      margin: 'auto',
      'box-sizing': 'border-box',
      'max-width': '100%'
    })
  }
  if (placementValue.value === 'left') return styleToString(theme.style('label-margin-left').value)
  if (placementValue.value === 'right') return styleToString(theme.style('label-margin-right').value)
  return ''
})

/** 旧版 `.wd-radio__label` 在普通与 button 形态都使用同一组文案令牌，这里保持不变。 */
const labelTextClasses = computed(() => [
  theme.class('label-font-size').value,
  theme.class('label-line-height').value,
  theme.class('label-color').value
])
const labelTextStyle = computed(() =>
  styleToString({
    ...theme.style('label-font-size').value,
    ...theme.style('label-line-height').value,
    ...theme.style('label-color').value
  })
)

const rootClass = computed(() => {
  const classes = ['wd-radio']
  if (isButton.value) {
    classes.push('is-button')
  } else if (directionValue.value) {
    classes.push(`wd-radio--${directionValue.value}`)
  }
  if (placementValue.value) classes.push(`wd-radio--${placementValue.value}`)
  if (!hasLabel.value) classes.push('wd-radio--no-label')
  if (isChecked.value) classes.push('is-checked')
  if (disabledValue.value) classes.push('is-disabled')
  classes.push(...radioTokenClasses.value)
  return classes.filter(Boolean).join(' ')
})

const radioTokenClasses = computed(() => {
  const classes: string[] = []
  if (isButton.value) {
    classes.push(
      theme.class('button-min-width').value,
      theme.class('button-max-width').value,
      theme.class('button-margin').value,
      theme.class('button-border-width').value,
      isChecked.value ? theme.class('button-border-checked').value : theme.class('button-border-color').value,
      theme.class('button-border-radius').value,
      theme.class('button-font-size').value,
      isChecked.value ? theme.class('button-bg-checked').value : ''
    )
  } else if (directionValue.value === 'horizontal') {
    classes.push(theme.class('horizontal-margin').value)
  }
  if (disabledValue.value) classes.push(theme.class('disabled').value)
  return classes
})
const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (disabledValue.value) Object.assign(style, theme.style('disabled').value)
  if (!isButton.value && directionValue.value === 'horizontal') {
    // 旧版用 :not(:last-child) 省略末项间距；原生不使用关系选择器，末项保留同一间距。
    Object.assign(style, theme.style('horizontal-margin').value)
  }
  if (isButton.value) {
    const checkedBackground: Record<string, string> =
      isChecked.value && theme.enabled('button-bg-checked').value
        ? {}
        : {
            'background-color': isChecked.value
              ? componentBackground(themeTokens.value, 'radio-button-checked-bg')
              : componentBackground(themeTokens.value, 'radio-button-bg')
          }
    Object.assign(style, {
      ...theme.style('button-min-width').value,
      ...theme.style('button-max-width').value,
      ...theme.style('button-margin').value,
      ...theme.style('button-border-width').value,
      'border-style': 'solid',
      ...(isChecked.value ? theme.style('button-border-checked').value : theme.style('button-border-color').value),
      ...theme.style('button-border-radius').value,
      ...checkedBackground,
      ...theme.style('button-font-size').value
    })
  }
  return styleToString(style) + props.customStyle
})

const radioTypes: RadioType[] = ['circle', 'square', 'dot', 'button']

/** 只校验子项自己的 type；合法 circle 不能误报。 */
watch(
  () => props.type,
  (value) => {
    if (!value || radioTypes.indexOf(value) === -1) console.error(`type must be one of ${radioTypes.toString()}`)
  }
)

/**
 * 点击只通知最近 Group；无 Group、禁用或只读都不产生更新。
 * 同值点击不去重：allowUncheck=false 时仍先发 update:modelValue 再发 change。
 */
function handleClick() {
  const group = radioGroup
  if (!group) return
  if (disabledValue.value || readonlyValue.value) return
  const value = props.value
  if (value === undefined || value === null) return
  if (group.props.allowUncheck && isChecked.value) {
    group.updateValue(null)
  } else {
    group.updateValue(value)
  }
}
</script>

<style lang="scss">
@use './index.scss';
</style>

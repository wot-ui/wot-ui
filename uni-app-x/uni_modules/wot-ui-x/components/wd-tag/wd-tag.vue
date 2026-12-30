<template>
  <view class="wd-tag" :class="[rootClass, props.customClass]" :style="rootStyle" @click="handleClick">
    <WotStyleResolver
      v-if="hasBuiltInIcon && iconSizeCssReady"
      :key="iconSizeRevision"
      :class="['wd-tag__icon-probe', `wd-tag__icon-probe--${effectiveSize}`]"
      :revision="iconSizeRevision"
      :properties="['font-size']"
      @resolved="onIconSizeResolved"
    />
    <!-- 原生 input 必须是叶子节点：动态输入态只渲染输入框本身，不复用展示态节点。 -->
    <input
      v-if="showInput"
      class="wd-tag__input"
      :class="inputClass"
      :style="inputStyle"
      :value="dynamicValue"
      :focus="true"
      type="text"
      :placeholder="translate('placeholder')"
      :placeholder-style="placeholderStyle"
      @input="handleInput"
      @blur="handleBlur"
      @confirm="handleConfirm"
    />
    <!-- 添加入口与关闭按钮都阻止冒泡，避免把内部操作冒泡成根 click。 -->
    <view v-else-if="props.dynamic" class="wd-tag__add" @click.stop="handleAdd">
      <slot name="add">
        <view :class="['wd-tag__add-icon', iconSpacingClass('add-icon-spacing')]" :style="iconSpacingStyle('add-icon-spacing')">
          <wd-icon class="wd-tag__add-icon" name="plus" :size="iconSize" :color="textColor" />
        </view>
        <text class="wd-tag__text" :class="textClass" :style="textStyle">{{ translate('add') }}</text>
      </slot>
    </view>
    <template v-else>
      <view v-if="showIcon" :class="['wd-tag__icon', iconSpacingClass('icon-spacing')]" :style="iconSpacingStyle('icon-spacing')">
        <slot name="icon">
          <wd-icon class="wd-tag__icon" :name="props.icon" :size="iconSize" :color="textColor" />
        </slot>
      </view>
      <text v-if="slots.default" class="wd-tag__text" :class="textClass" :style="textStyle"><slot /></text>
      <view v-if="props.closable" class="wd-tag__close" :style="closeStyle" @click.stop="handleClose">
        <wd-icon class="wd-tag__close" name="close" :size="iconSize" :color="textColor" />
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { tagProps, type TagSize, type TagType, type TagVariant } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTagTheme } from '../../styles/generated/theme-web-tag.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken, ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { tagTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('tag')

defineOptions({ name: 'wd-tag', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(tagProps)
const emit = defineEmits(['click', 'close', 'confirm'])
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTagTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTagTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { config, tokens } = themeConfigContext
const theme = useThemeRoles(tagTheme, tokens)
type TagRole = keyof typeof tagTheme
const roleFromToken = (name: ComponentCssToken) => name.slice('tag-'.length) as TagRole

const dynamicValue = ref('')
const dynamicInput = ref(false)

const tagSizes: TagSize[] = ['small', 'medium', 'large', 'extra-large', 'default']
const tagVariants: TagVariant[] = ['light', 'dark', 'plain', 'dashed', 'text']
const tagTypes: TagType[] = ['default', 'primary', 'success', 'warning', 'danger', 'volcano', 'lightblue', 'cyan', 'pink', 'purple']

const token = (name: string) => readThemeToken(tokens.value, name as ThemeToken)

// 显式 props 优先于 Provider；Provider 未提供时回落到根级默认值。
const effectiveSize = computed(() => {
  const size = props.size || config.value.tag.size || 'default'
  // 非法值不产生 undefined 令牌样式，按默认尺寸渲染（旧库此时只有无名 class）。
  return tagSizes.includes(size) ? size : 'default'
})
const effectiveVariant = computed(() => {
  const variant = props.variant || config.value.tag.variant || 'dark'
  return tagVariants.includes(variant) ? variant : 'dark'
})
const effectiveType = computed(() => (tagTypes.includes(props.type) ? props.type : 'default'))
const effectiveRound = computed(() => (props.round === undefined ? config.value.tag.round ?? false : props.round))
// 旧库 default 类型复用 info 色板，不额外生成 default-* 令牌。
const typeKey = computed(() => (effectiveType.value === 'default' ? 'info' : effectiveType.value))
const showInput = computed(() => props.dynamic && dynamicInput.value)
const showIcon = computed(() => !!props.icon || !!slots.icon)
const hasBuiltInIcon = computed(() => props.dynamic || (!!props.icon && !slots.icon) || props.closable)
const transparentVariant = computed(() => ['plain', 'dashed', 'text'].includes(effectiveVariant.value))
const hasBorder = computed(() => effectiveVariant.value === 'plain' || effectiveVariant.value === 'dashed')

const typeColorToken = computed<ComponentCssToken>(() => `tag-${typeKey.value}-color` as ComponentCssToken)
const textColorToken = computed<ComponentCssToken>(() => (effectiveVariant.value === 'dark' ? 'tag-color' : typeColorToken.value))
/** 用于图标与 placeholder 的最终文字色，仍是具体值。 */
const textColor = computed(() => props.color || readThemeToken(tokens.value, textColorToken.value))
/** 镂空/虚线只把 bgColor 用作边框色，纯文本变体保留类型色。 */
const borderColorToken = computed<ComponentCssToken | undefined>(() => (props.bgColor ? undefined : typeColorToken.value))
const paddingToken = computed<ComponentCssToken>(
  () => `tag-${effectiveSize.value}-${effectiveRound.value ? 'round-' : ''}padding` as ComponentCssToken
)
const radiusToken = computed<ComponentCssToken>(
  () => (props.mark ? 'tag-mark-radius' : effectiveRound.value ? 'tag-round-radius' : 'tag-radius') as ComponentCssToken
)
const backgroundToken = computed<ComponentCssToken | undefined>(() => {
  // 透明变体、显式 bgColor 与主色背景（旧背景入口）都不使用新落点。
  if (transparentVariant.value || props.bgColor) return undefined
  return `tag-${typeKey.value}-${effectiveVariant.value === 'light' ? 'light-' : ''}bg` as ComponentCssToken
})
const paddingRole = computed(() => roleFromToken(paddingToken.value))
const radiusRole = computed(() => roleFromToken(radiusToken.value))
const borderColorRole = computed(() => `${typeKey.value}-border-color` as TagRole)
const textColorRole = computed(() => (effectiveVariant.value === 'dark' ? ('color' as const) : (`${typeKey.value}-text-color` as TagRole)))
const backgroundRole = computed(() => (backgroundToken.value ? roleFromToken(backgroundToken.value) : undefined))
const textFontSizeRole = computed(() => `${effectiveSize.value}-font-size` as TagRole)
const textLineHeightRole = computed(() => `${effectiveSize.value}-line-height` as TagRole)
const inputFontSizeRole = computed(() => `input-${effectiveSize.value}-font-size` as TagRole)
const inputHeightRole = computed(() => `input-${effectiveSize.value}-height` as TagRole)
const inputLineHeightRole = computed(() => `input-${effectiveSize.value}-line-height` as TagRole)

const rootClass = computed(() => {
  const classes = [`is-${effectiveType.value}`, `is-${effectiveVariant.value}`, `is-${effectiveSize.value}`]
  if (effectiveRound.value) classes.push('is-round')
  if (props.mark) classes.push('is-mark')
  // 透明变体与边框形态由 SCSS 修饰类承担，与语义 class 互不覆盖。
  if (effectiveVariant.value === 'plain') classes.push('wd-tag--plain')
  if (effectiveVariant.value === 'dashed') classes.push('wd-tag--dashed')
  if (effectiveVariant.value === 'text') classes.push('wd-tag--text')
  classes.push(theme.class(paddingRole.value).value)
  classes.push(theme.class(radiusRole.value).value)
  if (hasBorder.value && borderColorToken.value) classes.push(theme.class(borderColorRole.value).value)
  if (backgroundRole.value) classes.push(theme.class(backgroundRole.value).value)
  return classes.filter(Boolean).join(' ')
})
const rootStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style(paddingRole.value).value,
    ...theme.style(radiusRole.value).value
  }
  if (hasBorder.value) {
    if (borderColorToken.value) Object.assign(style, theme.style(borderColorRole.value).value)
    // 镂空/虚线的显式 bgColor 只作为边框色。
    else if (props.bgColor) style['border-color'] = props.bgColor
  }
  // 透明变体的背景由 SCSS 修饰类固定；bgColor 在该形态只影响边框色。
  if (!transparentVariant.value) {
    if (props.bgColor) style['background-color'] = props.bgColor
    else if (effectiveType.value === 'primary' && backgroundRole.value && !theme.enabled(backgroundRole.value).value)
      style['background-color'] = componentBackground(tokens.value, backgroundToken.value!)
    else if (backgroundRole.value) Object.assign(style, theme.style(backgroundRole.value).value)
  }
  return styleToString(style) + props.customStyle
})

const textClass = computed(() => {
  const classes = [theme.class(textFontSizeRole.value).value, theme.class(textLineHeightRole.value).value]
  // 显式 color 直接落内联，不挂竞争颜色类。
  if (!props.color) classes.push(theme.class(textColorRole.value).value)
  return classes.filter(Boolean).join(' ')
})
const textStyle = computed(() =>
  styleToString({
    ...(props.color ? { color: props.color } : theme.style(textColorRole.value).value),
    ...theme.style(textFontSizeRole.value).value,
    ...theme.style(textLineHeightRole.value).value
  })
)
const iconSizeToken = computed<ComponentCssToken>(() => `tag-${effectiveSize.value}-icon-size` as ComponentCssToken)
const iconSizeRole = computed(() => roleFromToken(iconSizeToken.value))
const iconSizeCssEnabled = computed(() => theme.enabled(iconSizeRole.value).value)
const iconSizeRevision = computed(() =>
  JSON.stringify([iconSizeRole.value, readThemeToken(tokens.value, iconSizeToken.value), iconSizeCssEnabled.value])
)
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  iconSizeRevision,
  computed(() => readThemeToken(tokens.value, iconSizeToken.value)),
  iconSizeCssEnabled
)
const iconSizeCssReady = computed(() => iconSizeBridge.enabled.value)
const iconSize = iconSizeBridge.value
function onIconSizeResolved(values: Record<string, string>, revision?: string) {
  iconSizeBridge.onResolved(values, revision)
}
const iconSpacingClass = (role: 'icon-spacing' | 'add-icon-spacing') => theme.class(role).value
const iconSpacingStyle = (role: 'icon-spacing' | 'add-icon-spacing') => styleToString(theme.style(role).value)
// 关闭热区向图标四周各扩 2px，向文字方向扩到完整间距；负外边距抵消扩张，视觉尺寸不变。
// 负值拼接与扩边属于原生几何，不能由 SCSS 单层变量表达，继续输出具体值。
const closeStyle = computed(() => {
  const expand = token('n-2')
  return styleToString({
    padding: `${expand} ${expand} ${expand} ${tokens.value['tag-icon-spacing']}`,
    margin: `-${expand} -${expand} -${expand} 0px`
  })
})
const inputClass = computed(() =>
  [
    theme.class('input-width').value,
    theme.class(inputFontSizeRole.value).value,
    theme.class(inputHeightRole.value).value,
    theme.class(inputLineHeightRole.value).value
  ]
    .filter(Boolean)
    .join(' ')
)
const inputStyle = computed(() =>
  styleToString({
    // placeholder 由原生属性接收具体色，不受 SCSS 变量影响。
    color: textColor.value,
    ...theme.style('input-width').value,
    ...theme.style(inputFontSizeRole.value).value,
    ...theme.style(inputHeightRole.value).value,
    ...theme.style(inputLineHeightRole.value).value
  })
)
const placeholderStyle = computed(() => `color:${textColor.value};`)

/** 兼容原生事件对象与契约测试的 detail 载荷。 */
function readDetailValue(event: unknown): string {
  const detail = (event as { detail?: { value?: string } }).detail
  return detail && detail.value !== undefined ? String(detail.value) : ''
}
function handleClick(event: unknown) {
  emit('click', event)
}
/** 关闭只上报，不自动删除标签，由消费者决定是否移除。 */
function handleClose(event: unknown) {
  emit('close', event)
}
function handleAdd() {
  dynamicInput.value = true
  dynamicValue.value = ''
}
function handleInput(event: unknown) {
  dynamicValue.value = readDetailValue(event)
}
function handleBlur() {
  setDynamicInput()
}
/** confirm 载荷固定为 `{ value }`，空字符串也照原样上报。 */
function handleConfirm(event: unknown) {
  setDynamicInput()
  emit('confirm', { value: readDetailValue(event) })
}
function setDynamicInput() {
  dynamicInput.value = false
}
</script>

<style lang="scss">
@use './index.scss';
</style>

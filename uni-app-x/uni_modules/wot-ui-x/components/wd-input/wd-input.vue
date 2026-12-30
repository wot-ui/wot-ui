<template>
  <view :class="['wd-input', ...rootTokenClasses, props.customClass]" :style="rootStyle" @click="emit('click', $event)">
    <WotStyleResolver
      v-if="resolvePlaceholder"
      :key="placeholderRevision"
      :class="['wd-input__placeholder', placeholderSelector.slice(1)]"
      :revision="placeholderRevision"
      :properties="['color']"
      @resolved="onPlaceholderResolved"
    />
    <WotStyleResolver
      v-if="resolveIcon"
      :key="iconRevision"
      :class="['wd-input__icon', 'wd-input__icon--color', 'wd-input__icon--font-size']"
      :revision="iconRevision"
      :properties="['color', 'font-size']"
      @resolved="onIconResolved"
    />
    <view v-if="props.prefixIcon || slots.prefix" :class="['wd-input__prefix', prefixClass]" :style="prefixStyle">
      <slot v-if="slots.prefix" name="prefix" />
      <wd-icon v-else class="wd-input__icon" :name="props.prefixIcon" :size="iconSize" :color="iconColor" @click="emit('clickprefixicon')" />
    </view>
    <!-- 原生 input 必须是叶子节点；图标、按钮及命名插槽由外层兄弟 view 承载。 -->
    <!-- #ifdef MP-WEIXIN -->
    <input
      :class="['wd-input__inner', ...inputTokenClasses, props.customInputClass]"
      :style="inputStyle"
      :value="inputValue"
      :type="props.type"
      :password="props.showPassword && !passwordVisible"
      :placeholder="props.placeholder === undefined ? translate('placeholder') : props.placeholder"
      :placeholder-style="placeholderStyle"
      :placeholder-class="props.placeholderClass"
      :disabled="effectiveDisabled || props.readonly"
      :maxlength="props.maxlength"
      :focus="focused && !effectiveDisabled && !props.readonly"
      :confirm-type="props.confirmType"
      :confirm-hold="props.confirmHold"
      :cursor="props.cursor"
      :cursor-spacing="props.cursorSpacing"
      :selection-start="props.selectionStart"
      :selection-end="props.selectionEnd"
      :adjust-position="props.adjustPosition"
      :hold-keyboard="props.holdKeyboard"
      :always-embed="props.alwaysEmbed"
      @input="handleInput"
      @focus="handleFocus"
      @blur="handleBlur"
      @confirm="emit('confirm', $event.detail)"
      @keyboardheightchange="emit('keyboardheightchange', $event.detail)"
    />
    <!-- #endif -->
    <!-- #ifndef MP-WEIXIN -->
    <input
      :class="['wd-input__inner', ...inputTokenClasses, props.customInputClass]"
      :style="inputStyle"
      :value="inputValue"
      :type="props.type"
      :password="props.showPassword && !passwordVisible"
      :placeholder="props.placeholder === undefined ? translate('placeholder') : props.placeholder"
      :placeholder-style="placeholderStyle"
      :placeholder-class="props.placeholderClass"
      :disabled="effectiveDisabled || props.readonly"
      :maxlength="props.maxlength"
      :focus="focused && !effectiveDisabled && !props.readonly"
      :confirm-type="props.confirmType"
      :confirm-hold="props.confirmHold"
      :cursor="props.cursor"
      :cursor-spacing="props.cursorSpacing"
      :selection-start="props.selectionStart"
      :selection-end="props.selectionEnd"
      :adjust-position="props.adjustPosition"
      :hold-keyboard="props.holdKeyboard"
      :ignore-composition-event="nativeIgnoreCompositionEvent"
      @input="handleInput"
      @focus="handleFocus"
      @blur="handleBlur"
      @confirm="emit('confirm', $event.detail)"
      @keyboardheightchange="emit('keyboardheightchange', $event.detail)"
    />
    <!-- #endif -->
    <view v-if="props.readonly" class="wd-input__readonly-mask" />
    <view v-if="showClear || props.showPassword || props.suffixIcon || showWordCount || slots.suffix" class="wd-input__suffix">
      <view v-if="showClear" :class="['wd-input__clear', 'wd-input__action', actionClass]" :style="actionStyle" @click="handleClear">
        <wd-icon class="wd-input__icon" name="close-circle" :size="iconSize" :color="iconColor" />
      </view>
      <view v-if="props.showPassword" :class="['wd-input__password', 'wd-input__action', actionClass]" :style="actionStyle" @click="togglePassword">
        <wd-icon class="wd-input__icon" :name="passwordVisible ? 'eye' : 'eye-invisible'" :size="iconSize" :color="iconColor" />
      </view>
      <text v-if="showWordCount" :class="['wd-input__count', ...countTokenClasses]" :style="countStyle">
        {{ currentLength }}/{{ props.maxlength }}
      </text>
      <view v-if="props.suffixIcon && !slots.suffix" :class="['wd-input__action', actionClass]" :style="actionStyle" @click="emit('clicksuffixicon')">
        <wd-icon class="wd-input__icon" :name="props.suffixIcon" :size="iconSize" :color="iconColor" />
      </view>
      <slot v-else name="suffix" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { useFormItemValidate, useInFormItem } from '../wd-form-item/use-form-item'
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, nextTick, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { inputProps } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebInputTheme } from '../../styles/generated/theme-web-input.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { inputTheme } from './theme.generated'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('input')

defineOptions({ name: 'wd-input', styleIsolation: 'isolated', externalClasses: ['custom-class', 'custom-input-class', 'placeholder-class'] })
const props = defineProps(inputProps)
const effectiveDisabled = useFormDisabled(props)
const formItem = useFormItemValidate()
const inFormItem = useInFormItem()
const isCompact = computed(() => props.compact ?? inFormItem)
const emit = defineEmits([
  'update:modelValue',
  'input',
  'focus',
  'blur',
  'clear',
  'confirm',
  'keyboardheightchange',
  'clickprefixicon',
  'clicksuffixicon',
  'click'
])
const nativeIgnoreCompositionEvent = computed(() => {
  let value: boolean | undefined
  // #ifdef WEB
  value = props.ignoreCompositionEvent
  // #endif
  return value
})
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebInputTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebInputTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(inputTheme, tokens)
type InputThemeRole = keyof typeof inputTheme
const initialValue = formatInitialValue(props.modelValue)
const inputValue = ref(initialValue.value)
const focused = ref(props.focus)
const focusing = ref(false)
const passwordVisible = ref(false)
let disposed = false
let clearVersion = 0
let clearing = false
let blurTimer: ReturnType<typeof setTimeout> | undefined
let clearTimer: ReturnType<typeof setTimeout> | undefined

// 与旧版一致：仅初始化实际发生截断时回写一次；后续外部赋值不自行截断或额外发 input。
if (initialValue.truncated) emit('update:modelValue', initialValue.value)
watch(
  () => props.modelValue,
  (value) => {
    inputValue.value = String(value ?? '')
  }
)
watch(
  () => props.focus,
  (value) => {
    focused.value = value
  }
)
watch(
  () => effectiveDisabled.value || props.readonly,
  (blocked) => {
    if (blocked) {
      focused.value = false
      focusing.value = false
      clearing = false
      clearVersion++
    }
  }
)

const showClear = computed(
  () =>
    props.clearable &&
    !effectiveDisabled.value &&
    !props.readonly &&
    inputValue.value.length > 0 &&
    (props.clearTrigger === 'always' || focusing.value)
)
const showWordCount = computed(() => props.showWordLimit && props.maxlength >= 0 && !effectiveDisabled.value && !props.readonly)
// 计数取当前实际显示的本地值；不重新调用截断，也不等待父级回写。
const currentLength = computed(() => Array.from(inputValue.value).length)
const rootTokenClasses = computed(() => (isCompact.value ? [] : [theme.class('padding').value, theme.class('bg').value]))
const rootStyle = computed(() => {
  if (isCompact.value) return 'padding:0px;background-color:transparent;' + props.customStyle
  const background = theme.style('bg').value
  // 原 51 个背景入口在新 SCSS 路径逐项验收前继续生效。
  if (!theme.enabled('bg').value) background['background-color'] = componentBackground(tokens.value, 'input-bg')
  return styleToString({ ...theme.style('padding').value, ...background }) + props.customStyle
})
const inputColorRole = computed<InputThemeRole>(() =>
  props.error ? 'inner-error-color' : effectiveDisabled.value ? 'inner-disabled-color' : 'inner-color'
)
const inputTokenClasses = computed(() => [
  theme.class('inner-height').value,
  theme.class('inner-font-size').value,
  theme.class(inputColorRole.value).value
])
const inputStyle = computed(() =>
  styleToString({
    ...theme.style('inner-height').value,
    ...theme.style('inner-font-size').value,
    ...theme.style(inputColorRole.value).value,
    'text-align': props.alignRight ? 'right' : 'left'
  })
)
// 原生 placeholder-style 接收具体色；局部变量先由内部 CSS 节点解析。
const placeholderRole = computed<InputThemeRole>(() => (effectiveDisabled.value ? 'placeholder-disabled-color' : 'inner-placeholder-color'))
const placeholderSelector = computed(() => (effectiveDisabled.value ? '.wd-input__placeholder--disabled' : '.wd-input__placeholder--normal'))
const placeholderCssEnabled = computed(() => theme.enabled(placeholderRole.value).value)
const placeholderFallback = computed(() => theme.use(placeholderRole.value).value)
const placeholderRevision = computed(() => JSON.stringify([placeholderRole.value, placeholderFallback.value, placeholderSelector.value]))
const {
  enabled: resolvePlaceholder,
  value: placeholderColor,
  onResolved: onPlaceholderResolved
} = useResolvedStyleProperty('color', placeholderRevision, placeholderFallback, placeholderCssEnabled)
const placeholderStyle = computed(() => `color:${placeholderColor.value};${props.placeholderStyle || ''}`)
const iconColorFallback = theme.use('icon-color')
const iconColorCssEnabled = theme.enabled('icon-color')
const iconSizeFallback = theme.use('icon-font-size')
const iconSizeCssEnabled = theme.enabled('icon-font-size')
const iconRevision = computed(() => JSON.stringify([iconColorFallback.value, iconSizeFallback.value]))
const iconColorBridge = useResolvedStyleProperty('color', iconRevision, iconColorFallback, iconColorCssEnabled)
const iconSizeBridge = useResolvedStyleProperty('font-size', iconRevision, iconSizeFallback, iconSizeCssEnabled)
const iconSize = iconSizeBridge.value
const iconColor = iconColorBridge.value
const resolveIcon = computed(() => iconColorBridge.enabled.value || iconSizeBridge.enabled.value)
const hasIcon = computed(() => (props.prefixIcon && !slots.prefix) || showClear.value || props.showPassword || (props.suffixIcon && !slots.suffix))
function onIconResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
  iconSizeBridge.onResolved(values, revision)
}
const prefixClass = computed(() => theme.class('prefix-margin').value)
const actionClass = computed(() => theme.class('action-margin').value)
const prefixStyle = computed(() => styleToString(theme.style('prefix-margin').value))
const actionStyle = computed(() => styleToString(theme.style('action-margin').value))
const countTokenClasses = computed(() => [
  theme.class('count-margin').value,
  theme.class('count-color').value,
  theme.class('count-font-size').value,
  theme.class('count-line-height').value
])
const countStyle = computed(() =>
  styleToString({
    ...theme.style('count-margin').value,
    ...theme.style('count-color').value,
    ...theme.style('count-font-size').value,
    ...theme.style('count-line-height').value
  })
)

/**
 * 初始化按 UTF-16 长度预算截断；预算点落在完整代理对中间时，只丢弃被切开的高代理项，
 * 不改为按码点/字素簇限长，也不清理原值里已有的非法代理项。
 * 该函数只用于初始值，外部赋值与用户输入仍保持原有语义。
 */
function formatInitialValue(value: string | number): { value: string; truncated: boolean } {
  const text = String(value ?? '')
  const maxlength = props.maxlength
  if (maxlength < 0 || text.length <= maxlength) return { value: text, truncated: false }
  let formatted = text.slice(0, maxlength)
  if (isHighSurrogate(formatted.charCodeAt(formatted.length - 1)) && isLowSurrogate(text.charCodeAt(maxlength))) {
    formatted = formatted.slice(0, -1)
  }
  return { value: formatted, truncated: true }
}
function isHighSurrogate(code: number) {
  return code >= 0xd800 && code <= 0xdbff
}
function isLowSurrogate(code: number) {
  return code >= 0xdc00 && code <= 0xdfff
}

/** 使用原生 detail.value，避免依赖 v-model 与 input 监听器的执行先后。 */
function handleInput(event: unknown) {
  const { detail } = event as { detail: { value: string; cursor?: number } }
  if (effectiveDisabled.value || props.readonly) return
  inputValue.value = detail.value
  emit('update:modelValue', inputValue.value)
  emit('input', detail)
}
function handleFocus(event: unknown) {
  const { detail } = event as { detail: { value: string; height?: number } }
  if (effectiveDisabled.value || props.readonly) return
  focusing.value = true
  focused.value = true
  emit('focus', detail)
}
function handleBlur() {
  if (clearing) return
  focused.value = false
  clearTimeout(blurTimer)
  blurTimer = setTimeout(() => {
    focusing.value = false
    emit('blur', { value: inputValue.value })
    void formItem.validateOnBlur()
  }, 150)
}
/** 清空只发一次值更新和 clear；中断或卸载后不重新抢焦点。 */
async function handleClear() {
  if (!showClear.value) return
  const version = ++clearVersion
  if (props.focusWhenClear) clearTimeout(blurTimer)
  clearTimeout(clearTimer)
  clearing = props.focusWhenClear
  if (props.focusWhenClear) focused.value = false
  inputValue.value = ''
  emit('update:modelValue', '')
  emit('clear')
  if (!props.focusWhenClear) {
    focusing.value = false
    return
  }
  await nextTick()
  if (disposed || version !== clearVersion || effectiveDisabled.value || props.readonly) return
  focused.value = true
  focusing.value = true
  clearTimer = setTimeout(() => {
    clearing = false
  }, 150)
}
function togglePassword() {
  if (!effectiveDisabled.value && !props.readonly) passwordVisible.value = !passwordVisible.value
}
onBeforeUnmount(() => {
  disposed = true
  clearVersion++
  clearTimeout(blurTimer)
  clearTimeout(clearTimer)
})
</script>

<style lang="scss">
@use './index.scss';
</style>

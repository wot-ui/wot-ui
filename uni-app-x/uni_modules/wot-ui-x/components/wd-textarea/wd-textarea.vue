<template>
  <view :class="['wd-textarea', rootClass]" :style="rootStyle">
    <WotStyleResolver
      v-if="resolvePlaceholder"
      :key="placeholderRevision"
      :class="['wd-textarea__placeholder', placeholderSelector.slice(1)]"
      :revision="placeholderRevision"
      :properties="['color']"
      @resolved="onPlaceholderResolved"
    />
    <WotStyleResolver
      v-if="resolveIcon"
      :key="iconRevision"
      :class="['wd-textarea__icon', iconTokenClasses]"
      :revision="iconRevision"
      :properties="['color', 'font-size']"
      @resolved="onIconResolved"
    />
    <view :class="['wd-textarea__body', props.customTextareaContainerClass]">
      <view v-if="props.prefixIcon" :class="['wd-textarea__prefix', prefixClass]" :style="prefixStyle">
        <wd-icon class="wd-textarea__icon" :name="props.prefixIcon" :size="iconSize" :color="iconColor" />
      </view>
      <!-- 原生 textarea 必须是叶子节点：前置图标、只读遮罩、清空按钮与字数统计都由外层兄弟 view 承载。 -->
      <!-- #ifdef MP-WEIXIN -->
      <textarea
        :class="['wd-textarea__inner', { 'wd-textarea__inner--fixed': !props.autoHeight }, ...innerTokenClasses, props.customTextareaClass]"
        :style="innerStyle"
        :value="inputValue"
        :placeholder="placeholderValue"
        :placeholder-style="placeholderStyle"
        :placeholder-class="props.placeholderClass"
        :disabled="effectiveDisabled || props.readonly"
        :maxlength="props.maxlength"
        :focus="focused"
        :auto-focus="props.autoFocus"
        :auto-height="props.autoHeight"
        :cursor-spacing="props.cursorSpacing"
        :cursor="props.cursor"
        :selection-start="props.selectionStart"
        :selection-end="props.selectionEnd"
        :adjust-position="props.adjustPosition"
        :hold-keyboard="props.holdKeyboard"
        :confirm-type="props.confirmType"
        :confirm-hold="props.confirmHold"
        :fixed="props.fixed"
        :show-confirm-bar="props.showConfirmBar"
        :disable-default-padding="props.disableDefaultPadding"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @confirm="handleConfirm"
        @linechange="handleLineChange"
        @keyboardheightchange="handleKeyboardheightchange"
      />
      <!-- #endif -->
      <!-- #ifndef MP-WEIXIN -->
      <textarea
        :class="['wd-textarea__inner', { 'wd-textarea__inner--fixed': !props.autoHeight }, ...innerTokenClasses, props.customTextareaClass]"
        :style="innerStyle"
        :value="inputValue"
        :placeholder="placeholderValue"
        :placeholder-style="placeholderStyle"
        :placeholder-class="props.placeholderClass"
        :disabled="effectiveDisabled || props.readonly"
        :maxlength="props.maxlength"
        :focus="focused"
        :auto-focus="props.autoFocus"
        :auto-height="props.autoHeight"
        :cursor="props.cursor"
        :selection-start="props.selectionStart"
        :selection-end="props.selectionEnd"
        :confirm-type="props.confirmType"
        :confirm-hold="props.confirmHold"
        :inputmode="nativeTextareaProps.inputmode"
        :adjust-position="nativeTextareaProps.adjustPosition"
        :cursor-spacing="nativeTextareaProps.cursorSpacing"
        :hold-keyboard="nativeTextareaProps.holdKeyboard"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @confirm="handleConfirm"
        @linechange="handleLineChange"
        @keyboardheightchange="handleKeyboardheightchange"
      />
      <!-- #endif -->
      <view v-if="props.readonly" class="wd-textarea__readonly-mask" />
      <view v-if="showClear" :class="['wd-textarea__clear', clearClass]" :style="clearStyle" @click="handleClear">
        <wd-icon class="wd-textarea__icon" name="close-circle" :size="iconSize" :color="iconColor" />
      </view>
    </view>
    <view v-if="showWordCount" class="wd-textarea__count">
      <text :class="['wd-textarea__count-text', ...countTextClass]" :style="countTextStyle">{{ currentLength }}/{{ props.maxlength }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useFormItemValidate, useInFormItem } from '../wd-form-item/use-form-item'
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, nextTick, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTextareaTheme } from '../../styles/generated/theme-web-textarea.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { textareaProps, type TextareaProps } from './types'
import { countTextareaCodePoints, formatTextareaValue, toTextareaText } from './textarea-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { textareaTheme } from './theme.generated'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('textarea')

defineOptions({
  name: 'wd-textarea',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-textarea-class', 'custom-textarea-container-class', 'placeholder-class']
})
const props = defineProps(textareaProps)
const effectiveDisabled = useFormDisabled(props)
const formItem = useFormItemValidate()
const inFormItem = useInFormItem()
const isCompact = computed(() => props.compact ?? inFormItem)
const emit = defineEmits(['update:modelValue', 'input', 'focus', 'blur', 'clear', 'confirm', 'linechange', 'keyboardheightchange'])
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTextareaTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTextareaTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(textareaTheme, tokens)
type TextareaThemeRole = keyof typeof textareaTheme

const initialValue = formatTextareaValue(props.modelValue, props.maxlength, props.showWordLimit)
const inputValue = ref(initialValue.value)
const focused = ref(props.focus)
const focusing = ref(false)
let disposed = false
let inputVersion = 0
let clearVersion = 0
let focusVersion = 0
let blurVersion = 0
let pendingClearVersion = 0
let suppressBlurOnce = false
let blurTimer: ReturnType<typeof setTimeout> | undefined
let blurSuppressTimer: ReturnType<typeof setTimeout> | undefined

/** 清空引起的一次性 blur 抑制窗口；超时后不再吞掉下一次真实 blur。 */
const BLUR_SUPPRESS_WINDOW = 300

/**
 * 旧版在 onBeforeMount 无条件发一次 update（包括空字符串与初始化截断后的值），
 * 因此只在初始化处发送；下面的 modelValue watch 只同步显示，不再重复 emit。
 */
onBeforeMount(() => {
  emit('update:modelValue', inputValue.value)
})

watch(
  () => props.modelValue,
  (value) => {
    // 外部赋值只同步显示，不伪造 update/input；它同时让尚未落定的清空回写失效。
    inputVersion++
    cancelPendingClear()
    inputValue.value = toTextareaText(value)
  }
)
watch(
  () => props.focus,
  (value) => {
    focusVersion++
    focused.value = value
  }
)
watch(
  () => effectiveDisabled.value || props.readonly,
  (blocked) => {
    if (!blocked) return
    focused.value = false
    focusing.value = false
    cancelPendingClear()
    resetBlurSuppression()
    blurVersion++
    clearTimeout(blurTimer)
  }
)

const placeholderValue = computed(() => (props.placeholder === undefined ? translate('placeholder') : props.placeholder))

const showClear = computed(() => {
  return (
    props.clearable &&
    !props.readonly &&
    !effectiveDisabled.value &&
    inputValue.value.length > 0 &&
    (props.clearTrigger === 'always' || focusing.value)
  )
})
const showWordCount = computed(() => Boolean(props.showWordLimit && props.maxlength > -1 && !effectiveDisabled.value && !props.readonly))
/**
 * 字数与旧版一致，基于父级绑定值格式化后的结果而不是原生草稿：
 * 父级未接收 update 时计数不会先行变化，也不会把字符串数字改成 number。
 */
const currentLength = computed(() => countTextareaCodePoints(formatTextareaValue(props.modelValue, props.maxlength, props.showWordLimit).value))

const inlineSurface = computed(() => !isCompact.value)
const rootTokenClasses = computed(() => (inlineSurface.value ? [theme.class('padding').value, theme.class('bg').value] : []))
const rootClass = computed(() => {
  const classes = ['wd-textarea', ...rootTokenClasses.value]
  if (props.customClass) classes.push(props.customClass)
  if (props.error) classes.push('is-error')
  if (effectiveDisabled.value) classes.push('is-disabled')
  if (props.autoHeight) classes.push('is-auto-height')
  if (isCompact.value) classes.push('is-compact')
  return classes.join(' ')
})
const rootStyle = computed(() => {
  // 紧凑模式不进主题通道：内边距与背景固定为零值/透明。
  if (!inlineSurface.value) return 'padding:0px;background-color:transparent;' + props.customStyle
  const background = theme.style('bg').value
  // 原 51 个背景入口在新 SCSS 路径逐项验收前继续生效。
  if (!theme.enabled('bg').value) background['background-color'] = componentBackground(tokens.value, 'textarea-bg')
  return (
    styleToString({
      ...theme.style('padding').value,
      ...background
    }) + props.customStyle
  )
})
const innerColorRole = computed<TextareaThemeRole>(() =>
  props.error ? 'inner-error-color' : effectiveDisabled.value ? 'inner-disabled-color' : 'inner-color'
)
const innerTokenClasses = computed(() => [
  theme.class('inner-min-height').value,
  theme.class('inner-line-height').value,
  theme.class('inner-font-size').value,
  // 文字色落在原生 textarea 的真实文本节点；原生 placeholder 另走具体值探针。
  theme.class(innerColorRole.value).value
])
const innerStyle = computed(() =>
  styleToString({
    ...theme.style('inner-min-height').value,
    ...theme.style('inner-line-height').value,
    ...theme.style('inner-font-size').value,
    ...theme.style(innerColorRole.value).value
  })
)
// 原生 placeholder-style 接收具体色；局部变量先由内部 CSS 节点解析。
const placeholderRole = computed<TextareaThemeRole>(() => (effectiveDisabled.value ? 'placeholder-disabled-color' : 'inner-placeholder-color'))
const placeholderSelector = computed(() => (effectiveDisabled.value ? '.wd-textarea__placeholder--disabled' : '.wd-textarea__placeholder--normal'))
const placeholderCssEnabled = computed(() => theme.enabled(placeholderRole.value).value)
const placeholderFallback = computed(() => theme.use(placeholderRole.value).value)
const placeholderRevision = computed(() => JSON.stringify([placeholderRole.value, placeholderFallback.value, placeholderSelector.value]))
const {
  enabled: resolvePlaceholder,
  value: placeholderColor,
  onResolved: onPlaceholderResolved
} = useResolvedStyleProperty('color', placeholderRevision, placeholderFallback, placeholderCssEnabled)
const placeholderStyle = computed(() => `color:${placeholderColor.value};${props.placeholderStyle || ''}`)
const hasIcon = computed(() => Boolean(props.prefixIcon || showClear.value))
const iconColorFallback = theme.use('icon-color')
const iconColorCssEnabled = theme.enabled('icon-color')
const iconSizeFallback = theme.use('icon-font-size')
const iconSizeCssEnabled = theme.enabled('icon-font-size')
// 图标没有实际显示节点时不建立主题读取版本。
const iconRevision = computed(() => (hasIcon.value ? JSON.stringify([iconColorFallback.value, iconSizeFallback.value]) : ''))
const iconColorBridge = useResolvedStyleProperty('color', iconRevision, iconColorFallback, iconColorCssEnabled)
const iconSizeBridge = useResolvedStyleProperty('font-size', iconRevision, iconSizeFallback, iconSizeCssEnabled)
const iconColor = iconColorBridge.value
const iconSize = iconSizeBridge.value
const iconTokenClasses = [theme.class('icon-color').value, theme.class('icon-font-size').value]
const resolveIcon = computed(() => hasIcon.value && (iconColorBridge.enabled.value || iconSizeBridge.enabled.value))
function onIconResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
  iconSizeBridge.onResolved(values, revision)
}
const prefixClass = computed(() => theme.class('prefix-margin').value)
const clearClass = computed(() => theme.class('clear-margin').value)
const prefixStyle = computed(() => styleToString(theme.style('prefix-margin').value))
const clearStyle = computed(() => styleToString(theme.style('clear-margin').value))
const countTextClass = computed(() => [
  theme.class('count-color').value,
  theme.class('count-font-size').value,
  theme.class('count-line-height').value
])
const countTextStyle = computed(() =>
  styleToString({
    ...theme.style('count-color').value,
    ...theme.style('count-font-size').value,
    ...theme.style('count-line-height').value
  })
)
/**
 * 原生属性按当前官方 textarea 属性表分端绑定，不做全端泛化：
 * - inputmode 当前仅 Web 声明；fixed / show-confirm-bar / disable-default-padding 仅微信小程序；
 * - cursor-spacing 与 hold-keyboard 在 Web / HarmonyOS（Vapor）未声明；adjust-position 在 Web 未声明。
 * 微信和支付宝编译器要求原生属性逐项绑定，由平台条件决定传入的值。
 */
const nativeTextareaProps = computed(() => {
  const attrs: Partial<Pick<TextareaProps, 'inputmode' | 'adjustPosition' | 'cursorSpacing' | 'holdKeyboard'>> = {}
  // #ifdef WEB
  attrs.inputmode = props.inputmode
  // #endif
  // #ifndef WEB
  attrs.adjustPosition = props.adjustPosition
  // #endif
  // #ifndef WEB
  // #ifndef APP-HARMONY
  attrs.cursorSpacing = props.cursorSpacing
  attrs.holdKeyboard = props.holdKeyboard
  // #endif
  // #endif
  return attrs
})

/**
 * 外部赋值、禁用/只读变化或卸载时，让仍在等待的异步清空失效。
 * 已落定的清空不再撤销，避免父级回写自身清空值时破坏随后的 blur 抑制窗口。
 */
function cancelPendingClear() {
  if (!pendingClearVersion) return
  pendingClearVersion = 0
  clearVersion++
}

function resetBlurSuppression() {
  suppressBlurOnce = false
  clearTimeout(blurSuppressTimer)
}

/** 使用原生 detail.value，避免依赖 v-model 与 input 监听器的执行先后；先 update 再 input。 */
function handleInput(event: unknown) {
  const detail = (event as { detail?: { value?: unknown } } | undefined)?.detail
  if (!detail) return
  if (effectiveDisabled.value || props.readonly) return
  cancelPendingClear()
  const version = ++inputVersion
  const rawValue = toTextareaText(detail.value)
  const formatted = formatTextareaValue(rawValue, props.maxlength, props.showWordLimit).value
  // 即使截断结果等于上一帧，也先提交原生草稿，再写回修正值，保证触发 value 更新。
  inputValue.value = rawValue
  if (rawValue !== formatted) {
    nextTick(() => {
      if (!disposed && version === inputVersion) inputValue.value = formatted
    })
  }
  emit('update:modelValue', formatted)
  emit('input', detail)
}

function handleFocus(event: unknown) {
  if (effectiveDisabled.value || props.readonly) return
  blurVersion++
  clearTimeout(blurTimer)
  focusing.value = true
  emit('focus', (event as { detail?: unknown } | undefined)?.detail)
}

/**
 * 旧版延迟 150ms 再发 blur。清空引起的那一次 blur 在到达时直接吞掉，
 * 不再依赖“清空后 flag 一直为真直到有 blur 到来”的旧实现，避免下一次真实 blur 被永久吞掉。
 */
function handleBlur(event: unknown) {
  if (suppressBlurOnce) {
    resetBlurSuppression()
    return
  }
  const detail = (event as { detail?: { cursor?: unknown } } | undefined)?.detail
  const cursor = typeof detail?.cursor === 'number' ? detail.cursor : null
  const version = ++blurVersion
  clearTimeout(blurTimer)
  blurTimer = setTimeout(() => {
    if (disposed || version !== blurVersion) return
    focusing.value = false
    emit('blur', { value: inputValue.value, cursor })
    void formItem.validateOnBlur()
  }, 150)
}

/**
 * 清空：先清本地值，再在异步焦点恢复完成后 emit update('') 与 clear（保持旧版顺序）。
 * 局部代次用于防止卸载、禁用/只读、外部模型更新或下一次清空被旧回调覆盖。
 */
async function handleClear() {
  if (!showClear.value) return
  inputVersion++
  const version = ++clearVersion
  const focusVersionAtStart = focusVersion
  clearTimeout(blurTimer)
  blurVersion++
  resetBlurSuppression()
  focusing.value = false
  inputValue.value = ''
  pendingClearVersion = version
  if (props.focusWhenClear) {
    suppressBlurOnce = true
    blurSuppressTimer = setTimeout(() => {
      suppressBlurOnce = false
    }, BLUR_SUPPRESS_WINDOW)
  }
  if (!props.focusWhenClear) {
    finishClear()
    return
  }
  focused.value = false
  await nextTick()
  if (!isClearActive(version, focusVersionAtStart)) {
    cancelPendingClear()
    return
  }
  focused.value = true
  focusing.value = true
  finishClear()
}

function isClearActive(version: number, focusVersionAtStart: number) {
  return (
    !disposed &&
    version === clearVersion &&
    focusVersionAtStart === focusVersion &&
    !effectiveDisabled.value &&
    !props.readonly &&
    pendingClearVersion === version
  )
}

function finishClear() {
  pendingClearVersion = 0
  emit('update:modelValue', '')
  emit('clear')
}

function handleConfirm(event: unknown) {
  emit('confirm', (event as { detail?: unknown } | undefined)?.detail)
}
function handleLineChange(event: unknown) {
  emit('linechange', (event as { detail?: unknown } | undefined)?.detail)
}
function handleKeyboardheightchange(event: unknown) {
  emit('keyboardheightchange', (event as { detail?: unknown } | undefined)?.detail)
}

onBeforeUnmount(() => {
  disposed = true
  clearVersion++
  blurVersion++
  clearTimeout(blurTimer)
  resetBlurSuppression()
})
</script>

<style lang="scss">
@use './index.scss';
</style>

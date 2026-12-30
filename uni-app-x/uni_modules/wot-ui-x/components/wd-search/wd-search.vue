<template>
  <view :class="['wd-search', rootClass]" :style="rootStyle">
    <!-- #ifdef WEB -->
    <WotStyleResolver v-if="observeBlockMargin" :properties="[blockMarginProperty]" @resolved="onBlockMarginResolved" />
    <!-- #endif -->
    <WotStyleResolver
      v-if="resolveSearchIcon"
      :key="searchIconRevision"
      :class="['wd-search__search-icon', ...searchIconTokenClasses]"
      :revision="searchIconRevision"
      :properties="['color', 'font-size']"
      @resolved="onSearchIconResolved"
    />
    <WotStyleResolver
      v-if="resolveClearIcon"
      :key="clearIconRevision"
      :class="['wd-search__clear-icon', ...clearIconTokenClasses]"
      :revision="clearIconRevision"
      :properties="['color', 'font-size']"
      @resolved="onClearIconResolved"
    />
    <view :class="['wd-search__block', ...blockTokenClasses]" :style="blockStyle" @click="handleClick">
      <slot name="prefix" />
      <view :class="['wd-search__field', fieldClass]" :style="fieldStyle">
        <view v-if="!props.placeholderLeft" :style="coverStyle" :class="['wd-search__cover', ...coverTokenClasses]" @click="requestFocus">
          <view :class="['wd-search__cover-icon', coverIconClass]" :style="coverIconStyle">
            <wd-icon name="search-line" :size="iconSize" :color="iconColor" custom-class="wd-search__search-icon" />
          </view>
          <text :class="['wd-search__cover-text', coverTextClassValue]" :style="coverTextStyle">{{ placeholderText }}</text>
        </view>
        <view v-if="props.placeholderLeft || showInput || inputValue" :class="['wd-search__left-icon', leftIconClass]" :style="leftIconStyle">
          <wd-icon name="search-line" :size="iconSize" :color="iconColor" custom-class="wd-search__search-left-icon" />
        </view>
        <!-- 原生 input 必须是叶子节点；prefix / 图标 / 清空按钮 / input-suffix 都在外层同层兄弟中。 -->
        <input
          v-if="props.placeholderLeft || showInput || inputValue"
          :class="['wd-search__input', ...inputTokenClasses, props.customInputClass]"
          :style="inputStyle"
          :value="inputValue"
          :type="props.type"
          :placeholder="placeholderText"
          :placeholder-style="nativePlaceholderStyle"
          :placeholder-class="placeholderClassValue"
          confirm-type="search"
          :maxlength="props.maxlength"
          :disabled="props.disabled"
          :focus="focused && !props.disabled"
          @input="handleInput"
          @focus="handleFocus"
          @blur="handleBlur"
          @confirm="handleConfirm"
        />
        <view v-if="showClear" :class="['wd-search__clear', clearClass]" :style="clearStyle" @click.stop="handleClear">
          <wd-icon name="close-circle-fill" :size="clearIconSize" :color="clearIconColor" custom-class="wd-search__clear-icon" />
        </view>
        <slot name="input-suffix" />
      </view>
    </view>
    <slot v-if="!props.hideCancel" name="suffix">
      <view class="wd-search__cancel" @click="handleCancel">
        <text :class="['wd-search__cancel-text', ...cancelTextTokenClasses]" :style="cancelTextStyle">{{ cancelText }}</text>
      </view>
    </slot>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { getStyleValue, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSearchTheme } from '../../styles/generated/theme-web-search.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { searchTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { searchProps } from './types'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('search')

defineOptions({
  name: 'wd-search',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-input-class', 'placeholder-class']
})
const props = defineProps(searchProps)
const emit = defineEmits(['update:modelValue', 'change', 'clear', 'search', 'focus', 'blur', 'cancel', 'click'])

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSearchTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSearchTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { config, tokens, customStyle: providerCustomStyle } = themeConfigContext
const theme = useThemeRoles(searchTheme, tokens)

/** 旧版使用 pause(100) 隐藏 cover，再用 pause()（约 33ms）完成聚焦。 */
const COVER_DELAY = 100
const LEGACY_PAUSE = 33
const BLUR_DELAY = 150
/** 清空引起的一次性 blur 抑制窗口；超时后不再吞掉下一次真实 blur。 */
const BLUR_SUPPRESS_WINDOW = 300

const inputValue = ref<string>(toSearchText(props.modelValue))
const showInput = ref<boolean>(Boolean(inputValue.value))
const showPlaceHolder = ref<boolean>(true)
const focused = ref<boolean>(false)

let disposed = false
let coverRequestPending = false
let focusVersion = 0
let clearVersion = 0
let pendingClearVersion = 0
let blurVersion = 0
let suppressBlurOnce = false
let coverTimer: ReturnType<typeof setTimeout> | undefined
let focusTimer: ReturnType<typeof setTimeout> | undefined
let clearTimer: ReturnType<typeof setTimeout> | undefined
let clearFocusTimer: ReturnType<typeof setTimeout> | undefined
let blurTimer: ReturnType<typeof setTimeout> | undefined
let suppressTimer: ReturnType<typeof setTimeout> | undefined

/** 外部赋值只同步显示，不伪造 update/change；字符串 0 与空串分别处理。 */
watch(
  () => props.modelValue,
  (value) => {
    cancelPendingClear()
    cancelFocusRequest()
    inputValue.value = toSearchText(value)
    if (inputValue.value) {
      showInput.value = true
      // 清空已发事件、但恢复焦点尚未落定时，外部非空值覆盖会取消旧聚焦回调。
      clearVersion++
      clearTimeout(clearFocusTimer)
    }
  }
)

/** 旧版 focus 只有 true 触发聚焦，false 不主动 blur；本轮保留单向触发语义。 */
watch(
  () => props.focus,
  (value) => {
    if (value) requestFocus()
  }
)

/** 禁用切换取消未落定的 cover / clear 回调，避免旧回调在新状态下抢焦点。 */
watch(
  () => props.disabled,
  (value) => {
    if (!value) return
    cancelFocusRequest()
    cancelPendingClear()
    resetBlurSuppression()
    clearTimeout(blurTimer)
    clearTimeout(clearFocusTimer)
    blurVersion++
    clearVersion++
    focused.value = false
    showInput.value = false
    showPlaceHolder.value = true
  }
)

onMounted(() => {
  if (props.focus) requestFocus()
})

const placeholderText = computed(() => props.placeholder || translate('search'))
const cancelText = computed(() => props.cancelTxt || translate('cancel'))

const variant = computed(() => props.variant)
const rootTokenClasses = computed(() => {
  const classes = [theme.class('padding', { explicit: props.customStyle }).value]
  if (variant.value === 'light') {
    classes.push(theme.class('light-bg', { explicit: props.customStyle }).value)
  } else if (variant.value === 'plain') {
    classes.push(theme.class('plain-bg', { explicit: props.customStyle }).value)
  } else {
    classes.push(theme.class('bg', { explicit: props.customStyle }).value)
  }
  return classes
})

const rootClass = computed(() => {
  const classes = ['wd-search', ...rootTokenClasses.value]
  if (props.variant === 'light') classes.push('is-light')
  if (props.variant === 'plain') classes.push('is-plain')
  if (props.hideCancel) classes.push('is-without-cancel')
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = { ...theme.style('padding').value }
  if (variant.value === 'light') {
    Object.assign(style, theme.style('light-bg').value)
  } else if (variant.value === 'plain') {
    if (!theme.enabled('plain-bg').value) style['background-color'] = componentBackground(tokens.value, 'search-plain-bg')
  } else {
    Object.assign(style, theme.style('bg').value)
  }
  return styleToString(style) + props.customStyle
})

const blockMarginProperty = '--wot-search-block-margin-right'
const cssBlockMargin = theme.enabled('block-margin-right')
// 自定义属性区分大小写。仅筛选同名声明，重复值及 !important 沿用公共解析规则。
function readBlockMargin(style: string) {
  const declarations = style.split(';').filter((entry) => entry.slice(0, entry.indexOf(':')).trim() === blockMarginProperty)
  return getStyleValue(declarations.join(';'), blockMarginProperty)
}
const customBlockMargin = computed(() => readBlockMargin(props.customStyle) ?? readBlockMargin(providerCustomStyle.value))
const useDefaultMargin = computed(
  () =>
    props.hideCancel &&
    config.value.themeVars.searchBlockMarginRight === undefined &&
    config.value.themeConfig[config.value.theme].searchBlockMarginRight === undefined &&
    customBlockMargin.value === undefined
)
const inheritedMargin = ref('')
// #ifdef WEB
// Provider 发布全量默认值。只在需要区分默认值与中间容器覆盖时读取继承结果，实际尺寸仍由 CSS 计算。
const observeBlockMargin = computed(() => useDefaultMargin.value && cssBlockMargin.value)
watch(observeBlockMargin, () => {
  inheritedMargin.value = ''
})
function onBlockMarginResolved(values: Record<string, string>) {
  inheritedMargin.value = values[blockMarginProperty] || ''
}
// #endif
const hideBlockMargin = computed(
  () => useDefaultMargin.value && (!inheritedMargin.value || inheritedMargin.value === tokens.value['search-block-margin-right'])
)
const blockTokenClasses = computed(() => {
  const classes = [theme.class('block-radius').value]
  classes.push(hideBlockMargin.value ? 'wd-search__block--without-cancel' : theme.class('block-margin-right').value)
  if (variant.value === 'light') {
    classes.push(theme.class('block-light-bg').value)
  } else if (variant.value === 'plain') {
    classes.push(theme.class('block-plain-bg').value)
    classes.push(theme.class('plain-block-border-color').value)
  } else {
    classes.push(theme.class('block-bg').value)
  }
  return classes
})
const blockStyle = computed(() => {
  const style: Record<string, string> = { ...theme.style('block-radius').value }
  if (!hideBlockMargin.value) {
    Object.assign(style, theme.style('block-margin-right').value)
    // CSS 路径保留声明所在的作用域。具体值回退平台不能在子节点重放祖先的 var()。
    if (!cssBlockMargin.value && customBlockMargin.value && !/var\s*\(/i.test(customBlockMargin.value)) {
      style['margin-right'] = customBlockMargin.value
    }
  }
  if (variant.value === 'light') {
    Object.assign(style, theme.style('block-light-bg').value)
  } else if (variant.value === 'plain') {
    Object.assign(style, theme.style('block-plain-bg').value)
    // plain 的 1px 边框由真实 block 节点承载，不用伪元素或跨层覆盖；宽度/线型保留具体值。
    style['border-width'] = '1px'
    style['border-style'] = 'solid'
    Object.assign(style, theme.style('plain-block-border-color').value)
  } else {
    Object.assign(style, theme.style('block-bg').value)
  }
  return styleToString(style)
})
const fieldClass = computed(() => theme.class('field-padding').value)
const fieldStyle = computed(() => styleToString(theme.style('field-padding').value))
const coverTokenClasses = computed(() => {
  const classes = [
    theme.class('cover-height').value,
    theme.class('cover-line-height').value,
    theme.class('cover-font-size').value,
    theme.class('cover-radius').value
  ]
  if (variant.value === 'light') {
    classes.push(theme.class('light-cover-bg').value)
  } else if (variant.value === 'plain') {
    classes.push(theme.class('plain-cover-bg').value)
  } else {
    classes.push(theme.class('cover-bg').value)
  }
  return classes
})
const coverStyle = computed(() => {
  // 覆盖层显隐属于状态，保持内联具体值。
  const style: Record<string, string> = {
    display: inputValue.value === '' && showPlaceHolder.value ? 'flex' : 'none',
    ...theme.style('cover-height').value,
    ...theme.style('cover-line-height').value,
    ...theme.style('cover-font-size').value,
    ...theme.style('cover-radius').value
  }
  if (variant.value === 'light') {
    Object.assign(style, theme.style('light-cover-bg').value)
  } else if (variant.value === 'plain') {
    Object.assign(style, theme.style('plain-cover-bg').value)
  } else {
    Object.assign(style, theme.style('cover-bg').value)
  }
  return styleToString(style)
})
const coverIconClass = computed(() => theme.class('cover-icon-margin-right').value)
const coverIconStyle = computed(() => styleToString(theme.style('cover-icon-margin-right').value))
const leftIconClass = computed(() => theme.class('left-icon-margin-right').value)
const leftIconStyle = computed(() => styleToString(theme.style('left-icon-margin-right').value))
const clearClass = computed(() => theme.class('clear-icon-margin-left').value)
const clearStyle = computed(() => styleToString(theme.style('clear-icon-margin-left').value))
const inputTokenClasses = computed(() => [
  theme.class('input-height').value,
  theme.class('input-font-size').value,
  theme.class('input-line-height').value,
  theme.class('input-color').value
])
const inputStyle = computed(() =>
  styleToString({
    ...theme.style('input-height').value,
    ...theme.style('input-font-size').value,
    ...theme.style('input-line-height').value,
    ...theme.style('input-color').value
  })
)
/** 原生 placeholder 只承诺 color / font-size / font-weight；用户声明后置覆盖主题色。 */
const nativePlaceholderStyle = computed(() => `color:${tokens.value['search-placeholder-color']};${props.placeholderStyle || ''}`)
const coverTextTokenClasses = computed(() => [
  theme.class('placeholder-color').value,
  theme.class('placeholder-font-size').value,
  theme.class('placeholder-line-height').value
])
/**
 * 居中 cover 使用同样的已声明属性。旧版 placeholderStyle 只作用于原生 input，
 * 本轮把 color / font-size / font-weight 同步到 cover（可解析范围之外的声明不猜测）。
 */
const coverTextStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('placeholder-color').value,
    ...theme.style('placeholder-font-size').value,
    ...theme.style('placeholder-line-height').value
  }
  const source = props.placeholderStyle
  if (source) {
    const color = getStyleValue(source, 'color')
    const fontSize = getStyleValue(source, 'font-size')
    const fontWeight = getStyleValue(source, 'font-weight')
    if (color) style.color = color
    if (fontSize) style['font-size'] = fontSize
    if (fontWeight) style['font-weight'] = fontWeight
  }
  return styleToString(style)
})
const cancelTextTokenClasses = computed(() => [
  theme.class('cancel-font-size').value,
  theme.class('cancel-line-height').value,
  theme.class('cancel-color').value
])
const cancelTextStyle = computed(() =>
  styleToString({
    ...theme.style('cancel-font-size').value,
    ...theme.style('cancel-line-height').value,
    ...theme.style('cancel-color').value
  })
)
const showClear = computed(() => Boolean(inputValue.value) && !props.disabled)
const placeholderClassValue = computed(() => ['wd-search__placeholder-txt', props.placeholderClass].filter((item) => Boolean(item)).join(' '))
/** cover 文字节点同时带真实基类 wd-search__cover-text，主题类只落在它上面，不进原生 placeholder-class。 */
const coverTextClassValue = computed(() =>
  ['wd-search__placeholder-txt', 'wd-search__cover-text', ...coverTextTokenClasses.value, props.placeholderClass]
    .filter((item) => Boolean(item))
    .join(' ')
)
// 图标是自定义组件 props 的终点：探针读出最终 CSS 值作为具体值回填，未显示时不建立主题读取版本。
const hasSearchIcon = computed(() => !props.placeholderLeft || showInput.value || Boolean(inputValue.value))
const searchIconRevision = computed(() =>
  hasSearchIcon.value ? JSON.stringify([tokens.value['search-icon-color'], tokens.value['search-icon-size']]) : ''
)
const iconColorBridge = useResolvedStyleProperty(
  'color',
  searchIconRevision,
  computed(() => tokens.value['search-icon-color']),
  computed(() => theme.enabled('icon-color').value)
)
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  searchIconRevision,
  computed(() => tokens.value['search-icon-size']),
  computed(() => theme.enabled('search-icon-font-size').value)
)
const iconColor = iconColorBridge.value
const iconSize = iconSizeBridge.value
const searchIconTokenClasses = [
  theme.class('icon-color').value,
  theme.class('search-icon-font-size').value,
  theme.class('search-icon-width').value,
  theme.class('search-icon-height').value
]
const resolveSearchIcon = computed(() => hasSearchIcon.value && (iconColorBridge.enabled.value || iconSizeBridge.enabled.value))
function onSearchIconResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
  iconSizeBridge.onResolved(values, revision)
}
const clearIconRevision = computed(() =>
  showClear.value ? JSON.stringify([tokens.value['search-clear-icon-color'], tokens.value['search-clear-icon-size']]) : ''
)
const clearColorBridge = useResolvedStyleProperty(
  'color',
  clearIconRevision,
  computed(() => tokens.value['search-clear-icon-color']),
  computed(() => theme.enabled('clear-icon-color').value)
)
const clearSizeBridge = useResolvedStyleProperty(
  'font-size',
  clearIconRevision,
  computed(() => tokens.value['search-clear-icon-size']),
  computed(() => theme.enabled('clear-icon-font-size').value)
)
const clearIconColor = clearColorBridge.value
const clearIconSize = clearSizeBridge.value
const clearIconTokenClasses = [
  theme.class('clear-icon-color').value,
  theme.class('clear-icon-font-size').value,
  theme.class('clear-icon-width').value,
  theme.class('clear-icon-height').value
]
const resolveClearIcon = computed(() => showClear.value && (clearColorBridge.enabled.value || clearSizeBridge.enabled.value))
function onClearIconResolved(values: Record<string, string>, revision?: string) {
  clearColorBridge.onResolved(values, revision)
  clearSizeBridge.onResolved(values, revision)
}

function toSearchText(value: unknown): string {
  return value === undefined || value === null ? '' : String(value)
}

/** 连续 cover 点击只保留一份延时请求；100ms 后隐藏 cover 并挂载 input，再完成聚焦。 */
function requestFocus() {
  if (disposed || props.disabled || pendingClearVersion) return
  if (coverRequestPending) return
  const version = ++focusVersion
  coverRequestPending = true
  clearTimeout(coverTimer)
  clearTimeout(focusTimer)
  coverTimer = setTimeout(() => {
    if (!isFocusRequestActive(version)) {
      coverRequestPending = false
      return
    }
    showPlaceHolder.value = false
    showInput.value = true
    focusTimer = setTimeout(() => {
      if (!isFocusRequestActive(version)) {
        coverRequestPending = false
        return
      }
      focused.value = true
      coverRequestPending = false
    }, LEGACY_PAUSE)
  }, COVER_DELAY)
}

function isFocusRequestActive(version: number) {
  return !disposed && version === focusVersion && !props.disabled
}

function cancelFocusRequest() {
  focusVersion++
  coverRequestPending = false
  clearTimeout(coverTimer)
  clearTimeout(focusTimer)
}

/** 外部 model / 禁用 / 卸载时让仍在等待的清空失效；已落定的清空不再撤销。 */
function cancelPendingClear() {
  if (!pendingClearVersion) return
  pendingClearVersion = 0
  clearVersion++
  clearTimeout(clearTimer)
  clearTimeout(clearFocusTimer)
}

function resetBlurSuppression() {
  suppressBlurOnce = false
  clearTimeout(suppressTimer)
}

/** 输入事件保持旧顺序：先 update:modelValue(detail.value)，再 change({ value })。 */
function handleInput(event: unknown) {
  const detail = (event as { detail?: { value?: unknown } } | undefined)?.detail
  if (!detail) return
  if (props.disabled) return
  cancelPendingClear()
  const value = toSearchText(detail.value)
  inputValue.value = value
  emit('update:modelValue', value)
  emit('change', { value })
}

/** search 取 confirm 的 detail.value，而不是可能尚未同步的本地草稿。 */
function handleConfirm(event: unknown) {
  const detail = (event as { detail?: { value?: unknown } } | undefined)?.detail
  emit('search', { value: toSearchText(detail?.value) })
}

function handleFocus() {
  if (props.disabled) return
  clearTimeout(blurTimer)
  blurVersion++
  showPlaceHolder.value = false
  emit('focus', { value: inputValue.value })
}

/**
 * blur 延迟 150ms；清空引起的那一次 blur 只吞一次且有 300ms 抑制窗口，
 * 避免旧 flag 无界吞掉后续真实 blur。
 */
function handleBlur() {
  if (suppressBlurOnce) {
    resetBlurSuppression()
    return
  }
  const version = ++blurVersion
  clearTimeout(blurTimer)
  blurTimer = setTimeout(() => {
    if (disposed || version !== blurVersion) return
    showPlaceHolder.value = !inputValue.value
    showInput.value = !showPlaceHolder.value
    focused.value = false
    emit('blur', { value: inputValue.value })
  }, BLUR_DELAY)
}

/**
 * 清空保持旧版事件顺序：异步焦点处理后 change({value:''}) → update:modelValue('') → clear()。
 * 局部代次阻止卸载 / 禁用 / 外部 model 更新后的旧回调改新状态。
 */
function handleClear() {
  if (props.disabled || !inputValue.value) return
  const version = ++clearVersion
  cancelFocusRequest()
  clearTimeout(blurTimer)
  blurVersion++
  resetBlurSuppression()
  if (props.focusWhenClear) {
    suppressBlurOnce = true
    suppressTimer = setTimeout(() => {
      suppressBlurOnce = false
    }, BLUR_SUPPRESS_WINDOW)
    focused.value = false
  }
  inputValue.value = ''
  pendingClearVersion = version
  clearTimeout(clearTimer)
  clearTimeout(clearFocusTimer)
  clearTimer = setTimeout(() => {
    if (!isClearActive(version)) return
    if (props.focusWhenClear) {
      showPlaceHolder.value = false
      showInput.value = true
      clearFocusTimer = setTimeout(() => {
        if (disposed || version !== clearVersion || props.disabled) return
        focused.value = true
      }, LEGACY_PAUSE)
    } else {
      showPlaceHolder.value = true
      showInput.value = false
      focused.value = false
    }
    finishClear(version)
  }, LEGACY_PAUSE)
}

function isClearActive(version: number) {
  return !disposed && version === clearVersion && pendingClearVersion === version && !props.disabled
}

function finishClear(version: number) {
  if (version !== clearVersion || pendingClearVersion !== version) return
  pendingClearVersion = 0
  emit('change', { value: '' })
  emit('update:modelValue', '')
  emit('clear')
}

function handleCancel() {
  emit('cancel', { value: inputValue.value })
}

/** 普通点击不发 click；只有 disabled 搜索块点击才提示（旧版行为）。 */
function handleClick() {
  if (props.disabled) emit('click')
}

onBeforeUnmount(() => {
  disposed = true
  focusVersion++
  clearVersion++
  blurVersion++
  coverRequestPending = false
  clearTimeout(coverTimer)
  clearTimeout(focusTimer)
  clearTimeout(clearTimer)
  clearTimeout(clearFocusTimer)
  clearTimeout(blurTimer)
  resetBlurSuppression()
})
</script>

<style lang="scss">
@use './index.scss';
</style>

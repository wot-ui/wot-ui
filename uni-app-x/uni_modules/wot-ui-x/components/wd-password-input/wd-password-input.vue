<template>
  <view :class="['wd-password-input', props.customClass]" :style="rootStyle">
    <view :class="['wd-password-input__security', ...securityClasses]" :style="securityStyle" @touchstart="handleTouchStart">
      <view
        v-for="(_, index) in props.length"
        :key="index"
        class="wd-password-input__item"
        :class="[isBorder ? 'is-border' : '', ...itemClasses(index)]"
        :style="itemStyle(index)"
      >
        <view v-if="showCursor(index)" :class="['wd-password-input__cursor', ...cursorTokenClasses]" :style="cursorStyle" />
        <view v-else class="wd-password-input__value">
          <view :class="['wd-password-input__mask', ...maskTokenClasses]" :style="maskStyle(index)" />
          <text v-if="!props.mask && cellValue(index)" :class="['wd-password-input__text', ...textClasses]" :style="textStyle">
            {{ cellValue(index) }}
          </text>
        </view>
      </view>
    </view>
    <view v-if="showInfo" :class="['wd-password-input__info', ...infoClasses]" :style="infoStyle">
      <text :class="['wd-password-input__info-text', ...infoTextClasses]" :style="infoTextStyle">{{ displayInfo }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { passwordInputProps } from './types'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebPasswordInputTheme } from '../../styles/generated/theme-web-password-input.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken } from '../../styles/theme'
import { themeStyleClass, themeStyleFallback } from '../../styles/theme-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { passwordInputTheme } from './theme.generated'

defineOptions({ name: 'wd-password-input', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(passwordInputProps)
const emit = defineEmits<{
  focus: [event: Event]
}>()

let themeConfigContext:
  | ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebPasswordInputTheme>>>
  | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebPasswordInputTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(passwordInputTheme, themeTokens)
type PasswordThemeRole = keyof typeof passwordInputTheme
/** 旧版用真值判断：数字 0 显示分隔边框，字符串 '0' 视为有间距而不显示边框。 */
const hasGutter = computed(() => !!props.gutter)
const isBorder = computed(() => !hasGutter.value)

function cellValue(index: number): string {
  return props.modelValue[index] || ''
}

/** 满位时不显示光标；未满时在值长度位置显示。 */
function showCursor(index: number): boolean {
  return props.focused && index === props.modelValue.length
}

/** 单一留白值对应左右两侧；未启用时保留原来的两值简写。 */
const rootStyle = computed(() => {
  const left = theme.enabled('padding-left').value
  const right = theme.enabled('padding-right').value
  const padding: Record<string, string> =
    left || right
      ? {
          'padding-top': '0px',
          'padding-bottom': '0px',
          ...theme.style('padding-left').value,
          ...theme.style('padding-right').value
        }
      : { padding: `0px ${themeTokens.value['password-input-margin']}` }
  return styleToString({ width: '100%', ...padding }) + props.customStyle
})

function tokenClass(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  return themeStyleClass(() => themeTokens.value, name, consumer, property, selector)
}
function fallback(name: ComponentCssToken, consumer: string, property: string, selector: string) {
  return themeStyleFallback(() => themeTokens.value, name, consumer, property, selector)
}

const SECURITY_HEIGHT_SELECTOR = '.wd-password-input__security--height'
const securityClasses = [theme.class('height').value]
const securityStyle = computed(() => styleToString(theme.style('height').value))

// 原生不支持 :first-child / :last-child 关系选择器，首末格圆角与右分隔线仍按索引计算后落类。
const BORDER_RIGHT_NONE_CLASS = 'wd-password-input__item--border-right-none'

/** 边框宽度与颜色共用同一个落点，类名去重后只保留一个。 */
function pushClass(classes: string[], name: string) {
  if (name && !classes.includes(name)) classes.push(name)
}

function itemClasses(index: number): string[] {
  const classes: string[] = []
  pushClass(classes, tokenClass('password-input-bg', 'password-input.root', 'background-color', '.wd-password-input__item--bg'))
  if (!isBorder.value) return classes
  pushClass(classes, theme.class('border-width').value)
  pushClass(classes, theme.class('border-color').value)
  classes.push(index === props.length - 1 ? theme.class('border-right-width').value : BORDER_RIGHT_NONE_CLASS)
  if (index === 0) {
    pushClass(classes, theme.class('radius-top-left').value)
    pushClass(classes, theme.class('radius-bottom-left').value)
  }
  if (index === props.length - 1) {
    pushClass(classes, theme.class('radius-top-right').value)
    pushClass(classes, theme.class('radius-bottom-right').value)
  }
  return classes
}

function itemStyle(index: number): string {
  const style: Record<string, string> = {
    flex: '1',
    'margin-left': index !== 0 && hasGutter.value ? addUnit(props.gutter) : '0px',
    ...fallback('password-input-bg', 'password-input.root', 'background-color', '.wd-password-input__item--bg')
  }
  if (!isBorder.value) return styleToString(style)
  style['border-style'] = 'solid'
  Object.assign(
    style,
    theme.style('border-width').value,
    theme.style('border-color').value,
    index === props.length - 1 ? theme.style('border-right-width').value : { 'border-right-width': '0px' }
  )
  if (index === 0) {
    Object.assign(style, theme.style('radius-top-left').value, theme.style('radius-bottom-left').value)
  }
  if (index === props.length - 1) {
    Object.assign(style, theme.style('radius-top-right').value, theme.style('radius-bottom-right').value)
  }
  return styleToString(style)
}

const textClasses = [theme.class('text-color').value, theme.class('font-size').value, theme.class('line-height').value]
const textStyle = computed(() =>
  styleToString({
    ...theme.style('text-color').value,
    ...theme.style('font-size').value,
    ...theme.style('line-height').value
  })
)

/** 圆点边长同时写宽高，类名只保留一个。 */
const maskTokenClasses = [theme.class('dot-width').value, theme.class('dot-color').value, theme.class('dot-radius').value]

function maskStyle(index: number): string {
  return styleToString({
    ...theme.style('dot-width').value,
    ...theme.style('dot-height').value,
    ...theme.style('dot-color').value,
    ...theme.style('dot-radius').value,
    visibility: props.mask && cellValue(index) ? 'visible' : 'hidden'
  })
}

const cursorTokenClasses = [
  theme.class('cursor-width').value,
  theme.class('cursor-height').value,
  theme.class('cursor-color').value,
  theme.class('cursor-duration').value
]
const cursorStyle = computed(() =>
  styleToString({
    ...theme.style('cursor-width').value,
    ...theme.style('cursor-height').value,
    ...theme.style('cursor-color').value,
    ...theme.style('cursor-duration').value
  })
)

const showInfo = computed(() => !!(props.info || props.errorInfo))
const displayInfo = computed(() => props.errorInfo || props.info)
const infoColorRole = computed<PasswordThemeRole>(() => (props.errorInfo ? 'error-info-color' : 'info-color'))
const infoTextColorRole = computed<PasswordThemeRole>(() => (props.errorInfo ? 'error-info-text-color' : 'info-text-color'))
const infoClasses = computed(() => [
  theme.class('info-margin-top').value,
  theme.class('info-font-size').value,
  theme.class(infoColorRole.value).value
])
const infoStyle = computed(() =>
  styleToString({
    ...theme.style('info-margin-top').value,
    ...theme.style('info-font-size').value,
    ...theme.style(infoColorRole.value).value
  })
)
const infoTextClasses = computed(() => [theme.class('info-text-font-size').value, theme.class(infoTextColorRole.value).value])
const infoTextStyle = computed(() =>
  styleToString({
    ...theme.style('info-text-font-size').value,
    ...theme.style(infoTextColorRole.value).value
  })
)

/** 仅转发旧版 touchstart 对应的 focus 事件；组件本身不消费任何输入。 */
function handleTouchStart(event: Event) {
  emit('focus', event)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

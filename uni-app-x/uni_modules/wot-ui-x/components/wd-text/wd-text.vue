<template>
  <view :class="[rootClass, props.customClass]" :style="rootStyle" @click="handleClick">
    <text v-if="!slots.prefix && !slots.suffix" :class="contentClass" :style="textStyle" :max-lines="maxLines">{{ displayText }}</text>
    <text v-else :class="contentClass" :style="textStyle" :max-lines="maxLines">
      <slot name="prefix">
        <text :class="boldClass" :style="textStyle">{{ props.prefix }}</text>
      </slot>
      <text :class="boldClass" :style="textStyle">{{ formattedText }}</text>
      <slot name="suffix">
        <text :class="boldClass" :style="textStyle">{{ props.suffix }}</text>
      </slot>
    </text>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots, watch } from 'vue'
import { textProps, type TextType } from './types'
import { getStyleValue, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebBaseTheme } from '../../composables/use-web-theme-scope'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { formatTextValue } from './format-text'

defineOptions({ name: 'wd-text', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(textProps)
const emit = defineEmits(['click'])
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebBaseTheme> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebBaseTheme()
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext

const textTypes: TextType[] = ['primary', 'error', 'warning', 'success', 'default']

// 旧库在 type 非法时仅告警并保留 is-<type> 类，不改变文本内容与事件。
watch(
  () => props.type,
  (type) => {
    if (type && !textTypes.includes(type)) {
      console.error(`type must be one of ${textTypes.toString()}`)
    }
  },
  { immediate: true }
)

const rootClass = computed(() => {
  const classes = ['wd-text']
  if (props.type) classes.push(`is-${props.type}`)
  if (props.bold) classes.push('is-bold')
  if (props.lines !== undefined && props.lines !== null) classes.push(`is-lines-${props.lines}`)
  return classes.join(' ')
})

/** 非法 type 不注入颜色，保持旧库“无对应类样式、继承外部颜色”的结果。 */
function typeColor(type: TextType): string | undefined {
  switch (type) {
    case 'primary':
      return tokens.value['primary-6']
    case 'success':
      return tokens.value['success-main']
    case 'warning':
      return tokens.value['warning-main']
    case 'error':
      return tokens.value['danger-main']
    case 'default':
      return tokens.value['text-auxiliary']
    default:
      return undefined
  }
}

const typography = computed(() => {
  const style: Record<string, string> = {}
  const color = props.color || typeColor(props.type)
  if (color) style['color'] = color
  style['font-size'] = props.size || tokens.value['typography-body-size-main']
  style['line-height'] = props.lineHeight || tokens.value['typography-body-line-height-size-main']
  style['text-decoration'] = props.decoration
  style['text-decoration-line'] = props.decoration
  return style
})

// 原生 text 不继承父 view 的排版声明；customStyle 的文字覆盖同步到实际文本。
const textStyle = computed(() => {
  const style = { ...typography.value }
  for (const property of [
    'color',
    'font-size',
    'line-height',
    'font-weight',
    'font-family',
    'font-style',
    'text-decoration',
    'text-decoration-line',
    'text-align',
    'letter-spacing'
  ]) {
    const value = getStyleValue(props.customStyle, property)
    if (value !== undefined) style[property] = value
  }
  const decoration = getStyleValue(props.customStyle.replace(/(^|;)\s*text-decoration\s*:/gi, '$1text-decoration-line:'), 'text-decoration-line')
  if (decoration !== undefined) style['text-decoration-line'] = decoration
  return styleToString(style)
})
// 沿用旧库只支持整数 1–5 行的范围；-1 是原生 text 的不限制行数值。
const maxLines = computed(() => (Number.isInteger(props.lines) && props.lines! >= 1 && props.lines! <= 5 ? props.lines! : -1))
// 粗体与截断的普通视觉落在真实 text 节点；非法 type 不产生无名修饰类。
const boldClass = computed(() => (props.bold ? 'wd-text__content--bold' : ''))
const contentClass = computed(() => {
  const classes = ['wd-text__content']
  if (props.type && textTypes.includes(props.type)) classes.push(`wd-text__content--${props.type}`)
  if (boldClass.value) classes.push(boldClass.value)
  if (maxLines.value > 0) classes.push(`wd-text__content--lines-${maxLines.value}`)
  return classes.join(' ')
})
const rootStyle = computed(() => {
  const style = { ...typography.value }
  // Web/小程序的 text 有内部包装，把 clamp 放在 view 上约束完整文本内容。
  // #ifndef APP
  if (maxLines.value > 0) {
    style['display'] = '-webkit-box'
    style['-webkit-box-orient'] = 'vertical'
    style['-webkit-line-clamp'] = `${maxLines.value}`
    style['overflow'] = 'hidden'
  }
  // #endif
  return `${styleToString(style)}${props.customStyle}`
})

const formattedText = computed(() => formatTextValue(props.text, props.mode, props.format))
const displayText = computed(() => `${props.prefix || ''}${formattedText.value}${props.suffix || ''}`)

function handleClick(event: Event) {
  emit('click', event)
  if (!props.call || props.mode !== 'phone') return
  const phoneNumber = `${props.text === undefined || props.text === null ? '' : props.text}`.trim()
  if (!phoneNumber) return
  // uni.makePhoneCall 是宿主能力；Web 等不支持的环境明确告警，不伪造成功。
  if (typeof uni === 'undefined' || typeof uni.makePhoneCall !== 'function') {
    console.warn('当前平台没有 uni.makePhoneCall，未发起拨号')
    return
  }
  uni.makePhoneCall({
    phoneNumber,
    fail: (error: unknown) => {
      console.warn('拨号未完成', error)
    }
  })
}
</script>

<style lang="scss">
@use './index.scss';
</style>

<template>
  <view :class="[rootClass, props.customClass]" :style="rootStyle">
    <view v-if="!props.vertical" class="wd-divider__line wd-divider__line--before" :style="beforeStyle" />
    <view v-if="!props.vertical && hasContent" class="wd-divider__content" :style="contentStyle">
      <slot :text-style="contentStyle" />
    </view>
    <view v-if="!props.vertical && showAfterLine" class="wd-divider__line wd-divider__line--after" :style="afterStyle" />
    <view v-if="props.vertical" class="wd-divider__line wd-divider__line--vertical" :style="verticalStyle" />
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { dividerProps } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebBaseTheme } from '../../composables/use-web-theme-scope'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif

defineOptions({ name: 'wd-divider', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(dividerProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebBaseTheme> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebBaseTheme()
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext

// 旧模板用 $slots.default 决定中线；这里只判断插槽是否存在，不读取 VNode。
const hasContent = computed(() => !!slots.default)
const isLeft = computed(() => props.contentPosition === 'left')
const isRight = computed(() => props.contentPosition === 'right')
const showAfterLine = computed(() => (isLeft.value || isRight.value ? true : hasContent.value))
const lineColor = computed(() => tokens.value['border-main'])
const contentColor = computed(() => props.color || tokens.value['text-auxiliary'])
const hasSideMargins = computed(() => hasContent.value || isLeft.value || isRight.value)

const rootClass = computed(() => {
  const classes = ['wd-divider']
  if (props.vertical) {
    classes.push('wd-divider--vertical')
  } else if (isLeft.value) {
    classes.push('wd-divider--left')
  } else if (isRight.value) {
    classes.push('wd-divider--right')
  } else if (hasContent.value) {
    classes.push('wd-divider--center')
  }
  if (props.dashed) classes.push('is-dashed')
  if (props.hairline) classes.push('is-hairline')
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = { color: contentColor.value }
  return `${styleToString(style)}${props.customStyle}`
})

const contentStyle = computed(() => {
  const style: Record<string, string> = {
    color: contentColor.value,
    'font-size': tokens.value['typography-body-size-main'],
    'line-height': tokens.value['typography-body-line-height-size-main']
  }
  return styleToString(style)
})

/** 水平线用实际 view 的边框实现，替代旧库 ::before/::after。 */
function horizontalLineStyle(position: 'before' | 'after'): string {
  const style: Record<string, string> = {
    'border-color': lineColor.value,
    'border-top-width': '3px',
    'border-top-style': props.dashed ? 'dashed' : 'solid'
  }
  if (hasSideMargins.value) {
    style[position === 'before' ? 'margin-right' : 'margin-left'] = '12px'
  }
  if ((position === 'before' && isLeft.value) || (position === 'after' && isRight.value)) {
    style['flex'] = '0 0 10%'
  }
  if (props.hairline) style['transform'] = 'scaleY(0.5)'
  return styleToString(style)
}

const beforeStyle = computed(() => horizontalLineStyle('before'))
const afterStyle = computed(() => horizontalLineStyle('after'))
const verticalStyle = computed(() => {
  const style: Record<string, string> = {
    'border-color': lineColor.value,
    'border-left-width': '3px',
    'border-left-style': props.dashed ? 'dashed' : 'solid'
  }
  if (props.hairline) style['transform'] = 'scaleX(0.5)'
  return styleToString(style)
})
</script>

<style lang="scss">
@use './index.scss';
</style>

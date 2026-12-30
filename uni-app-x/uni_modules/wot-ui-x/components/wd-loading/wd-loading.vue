<template>
  <view :class="rootClass" :style="props.customStyle">
    <WotStyleResolver
      v-if="props.type === 'spinner' && spinnerDurationCssEnabled"
      :key="spinnerDurationRevision"
      class="wd-loading__spinner-duration-probe"
      :revision="spinnerDurationRevision"
      :properties="['animation-duration']"
      @resolved="onSpinnerDurationResolved"
    />
    <WotStyleResolver
      v-if="props.type === 'dots' && dotDurationCssEnabled"
      :key="dotDurationRevision"
      class="wd-loading__dot-duration-probe"
      :revision="dotDurationRevision"
      :properties="['animation-duration', 'animation-delay']"
      @resolved="onDotDurationResolved"
    />
    <WotStyleResolver
      v-if="props.type === 'wave' && waveDurationCssEnabled"
      :key="waveDurationRevision"
      class="wd-loading__wave-duration-probe"
      :revision="waveDurationRevision"
      :properties="['animation-duration']"
      @resolved="onWaveDurationResolved"
    />
    <view class="wd-loading__spinner" :class="spinnerClass" :style="spinnerStyle">
      <loading v-if="props.type === 'circular'" class="wd-loading__native" :style="nativeStyle" />
      <view v-else-if="props.type === 'spinner'" class="wd-loading__rotor" :style="rotationStyle">
        <view v-for="spoke in spokes" :key="spoke.index" class="wd-loading__spoke" :style="spoke.style">
          <view class="wd-loading__bar" :class="barClass" :style="barStyle" />
        </view>
      </view>
      <view v-else-if="props.type === 'dots'" class="wd-loading__dots">
        <view v-for="index in 3" :key="index" class="wd-loading__dot" :class="dotClass" :style="dotStyles[index - 1]" />
      </view>
      <view v-else-if="props.type === 'wave'" class="wd-loading__wave">
        <view v-for="index in 4" :key="index" class="wd-loading__wave-bar" :class="waveBarClass(index)" :style="waveStyles[index - 1]" />
      </view>
    </view>
    <text v-if="slots.default || props.text" class="wd-loading__text" :class="textClass" :style="textStyle">
      <slot>{{ props.text }}</slot>
    </text>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { loadingProps } from './types'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebLoadingTheme } from '../../styles/generated/theme-web-loading.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ComponentCssToken } from '../../styles/theme'
import { themeStyleClass, themeStyleFallback } from '../../styles/theme-style'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { loadingTheme } from './theme.generated'

defineOptions({ name: 'wd-loading', styleIsolation: 'isolated', externalClasses: ['custom-class', 'custom-spinner-class'] })
const props = defineProps(loadingProps)
const slots = useSlots()
function useLoadingThemeConfig() {
  let context: ReturnType<typeof useGlobalConfig> | ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebLoadingTheme>>>
  // #ifdef WEB || MP-WEIXIN || MP-ALIPAY
  context = useWebThemeScope(resolveWebLoadingTheme)
  // #endif
  // #ifndef WEB || MP-WEIXIN || MP-ALIPAY
  context = useGlobalConfig()
  // #endif
  return context
}
const { tokens } = useLoadingThemeConfig()
const theme = useThemeRoles(loadingTheme, tokens)
const spinnerDurationCssEnabled = computed(() => props.type === 'spinner' && theme.enabled('spinner-duration').value)
const spinnerDurationFallback = theme.use('spinner-duration')
const spinnerDurationRevision = computed(() =>
  JSON.stringify(['loading-spinner-animation-duration', spinnerDurationFallback.value, props.type, spinnerDurationCssEnabled.value])
)
const spinnerDurationBridge = useResolvedStyleProperty(
  'animation-duration',
  spinnerDurationRevision,
  spinnerDurationFallback,
  spinnerDurationCssEnabled
)
function onSpinnerDurationResolved(values: Record<string, string>, revision?: string) {
  spinnerDurationBridge.onResolved(values, revision)
}

const dotDurationCssEnabled = computed(() => props.type === 'dots' && theme.enabled('dot-duration').value && theme.enabled('dot-delay').value)
const dotDurationFallback = theme.use('dot-duration')
const dotDurationRevision = computed(() =>
  JSON.stringify(['loading-spinner-animation-duration', dotDurationFallback.value, props.type, dotDurationCssEnabled.value])
)
const dotDurationBridge = useResolvedStyleProperty('animation-duration', dotDurationRevision, dotDurationFallback, dotDurationCssEnabled)
const dotDuration = computed(() => dotDurationBridge.value.value)
function onDotDurationResolved(values: Record<string, string>, revision?: string) {
  dotDurationBridge.onResolved(values, revision)
}

const waveDurationCssEnabled = computed(() => props.type === 'wave' && theme.enabled('wave-duration').value)
const waveDurationFallback = theme.use('wave-duration')
const waveDurationRevision = computed(() =>
  JSON.stringify(['loading-wave-animation-duration', waveDurationFallback.value, props.type, waveDurationCssEnabled.value])
)
const waveDurationBridge = useResolvedStyleProperty('animation-duration', waveDurationRevision, waveDurationFallback, waveDurationCssEnabled)
function onWaveDurationResolved(values: Record<string, string>, revision?: string) {
  waveDurationBridge.onResolved(values, revision)
}
const useTokenSize = computed(() => props.size === undefined)
const size = computed(() => (props.size === undefined ? tokens.value['loading-size'] : addUnit(props.size)))
const color = computed(() => props.color || tokens.value['loading-color-main'])

const selectorOf = (node: string, modifier: string) => '.' + node + '--' + modifier
const themedClass = (token: ComponentCssToken, property: string, consumer: string, selector: string) =>
  themeStyleClass(() => tokens.value, token, consumer, property, selector)
const fallback = (token: ComponentCssToken, property: string, consumer: string, selector: string) =>
  themeStyleFallback(() => tokens.value, token, consumer, property, selector)
const hasExplicitColor = computed(() => Boolean(props.color))
const colorClass = (consumer: string, property: string, selector: string) =>
  hasExplicitColor.value ? '' : themedClass('loading-color-main', property, consumer, selector)
const colorStyle = (consumer: string, property: string, selector: string) =>
  hasExplicitColor.value ? { [property]: color.value } : fallback('loading-color-main', property, consumer, selector)
const barColorSelector = selectorOf('wd-loading__bar', 'color')
const dotColorSelector = selectorOf('wd-loading__dot', 'color')
const waveColorSelector = selectorOf('wd-loading__wave-bar', 'color')
const textColorSelector = selectorOf('wd-loading__text', 'color')

const rootClass = computed(() =>
  ['wd-loading', props.direction === 'horizontal' ? 'wd-loading--horizontal' : '', props.customClass].filter(Boolean).join(' ')
)
// 显式 direction 与尺寸仍由类与内联共同表达；类名同时是 SCSS 落点。
const spinnerClass = computed(() =>
  [props.customSpinnerClass, useTokenSize.value ? theme.class('spinner-width').value : '', theme.class('spinner-padding').value]
    .filter(Boolean)
    .join(' ')
)
const spinnerStyle = computed(() =>
  styleToString({
    ...(useTokenSize.value
      ? { ...theme.style('spinner-width').value, ...theme.style('spinner-height').value }
      : { width: size.value, height: size.value }),
    ...theme.style('spinner-padding').value
  })
)
// 原生 loading 的尺寸由 SCSS 类固定为 100%，颜色仍是具体值。
const nativeStyle = computed(() => `border-color:${color.value};`)
const rotationStyle = computed(() => `animation-duration:${spinnerDurationBridge.value.value};`)
const spokes = Array.from({ length: 12 }, (_, index) => ({
  index,
  style: `transform:rotate(${90 - (index + 1) * 30}deg);opacity:${1 - (0.75 / 12) * index};`
}))
const barClass = computed(() =>
  [
    colorClass('loading.spinner', 'background-color', barColorSelector),
    theme.class('bar-width').value,
    theme.class('bar-height').value,
    theme.class('bar-radius').value
  ]
    .filter(Boolean)
    .join(' ')
)
const barStyle = computed(() =>
  styleToString({
    ...theme.style('bar-width').value,
    ...theme.style('bar-height').value,
    ...theme.style('bar-radius').value,
    ...colorStyle('loading.spinner', 'background-color', barColorSelector)
  })
)
const dotClass = computed(() =>
  [colorClass('loading.dot', 'background-color', dotColorSelector), theme.class('dot-width').value, theme.class('dot-radius').value]
    .filter(Boolean)
    .join(' ')
)
const dotStyles = computed(() =>
  Array.from({ length: 3 }, (_, index) =>
    styleToString({
      ...theme.style('dot-width').value,
      ...theme.style('dot-height').value,
      ...theme.style('dot-radius').value,
      ...colorStyle('loading.dot', 'background-color', dotColorSelector),
      // 时长与错峰参与延迟计算，继续输出同一份具体值。
      'animation-duration': dotDuration.value,
      'animation-delay': `${(durationMs(dotDuration.value) * index) / 3}ms`
    })
  )
)
const waveBarClass = (index: number) =>
  [
    colorClass('loading.wave', 'background-color', waveColorSelector),
    theme.class('wave-width').value,
    theme.class('wave-height').value,
    theme.class('wave-radius').value,
    index === 1 ? '' : theme.class('wave-gap').value
  ]
    .filter(Boolean)
    .join(' ')
const waveStyles = computed(() =>
  Array.from({ length: 4 }, (_, index) =>
    styleToString({
      ...theme.style('wave-width').value,
      ...theme.style('wave-height').value,
      ...theme.style('wave-radius').value,
      ...colorStyle('loading.wave', 'background-color', waveColorSelector),
      ...(index === 0 ? { 'margin-left': '0px' } : theme.style('wave-gap').value),
      'animation-duration': waveDurationBridge.value.value,
      'animation-name': `wd-loading-wave-${index + 1}`
    })
  )
)
const textClass = computed(() => {
  const horizontal = props.direction === 'horizontal'
  return [
    colorClass('loading.text', 'color', textColorSelector),
    theme.class('text-font-size').value,
    theme.class('text-line-height').value,
    horizontal ? theme.class('text-spacing-left').value : theme.class('text-spacing-top').value
  ]
    .filter(Boolean)
    .join(' ')
})
const textStyle = computed(() => {
  const horizontal = props.direction === 'horizontal'
  const style: Record<string, string> = {
    ...colorStyle('loading.text', 'color', textColorSelector),
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value
  }
  // 只给未使用方向写显式 0；实际方向完全交给受开关联动的 fallback，避免 0 压住 SCSS 间距。
  if (horizontal) {
    style['margin-top'] = '0px'
    Object.assign(style, theme.style('text-spacing-left').value)
  } else {
    style['margin-left'] = '0px'
    Object.assign(style, theme.style('text-spacing-top').value)
  }
  return styleToString(style)
})

/** 将主题动画时长转换为错峰延迟，不创建 JavaScript 定时器。 */
function durationMs(value: string): number {
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

<template>
  <!-- 根节点保持旧版的多根结构：两侧按钮与指示器各自定位，避免包一层全屏容器阻断 swiper 手势。 -->
  <view v-if="props.showControls" class="wd-swiper-nav__btn wd-swiper-nav__btn--prev" :style="prevButtonStyle" @click="handleNav('prev')">
    <wd-icon name="left" :size="iconSize" :color="iconColor" />
  </view>
  <view v-if="props.showControls" class="wd-swiper-nav__btn wd-swiper-nav__btn--next" :style="nextButtonStyle" @click="handleNav('next')">
    <wd-icon name="right" :size="iconSize" :color="iconColor" />
  </view>
  <view v-if="showIndicator" :class="['wd-swiper-nav', rootClass]" :style="rootStyle">
    <!-- 点状与点条状共用同一组原生 view；尺寸、颜色、间距按方向与激活态在逻辑层求值。 -->
    <view v-for="(_, index) in visibleDots" :key="index" :class="['wd-swiper-nav__item', dotClass(index)]" :style="dotStyle(index)"></view>
    <text v-if="props.type === 'fraction'" class="wd-swiper-nav__fraction-text" :style="fractionTextStyle">
      {{ fractionText }}
    </text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { swiperNavProps } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSwiperNavTheme } from '../../styles/generated/theme-web-swiper-nav.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, componentBoxSides, componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { swiperNavTheme } from './theme.generated'

defineOptions({
  name: 'wd-swiper-nav',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(swiperNavProps)
const emit = defineEmits<{
  change: [payload: { dir: 'prev' | 'next'; source: 'nav' }]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSwiperNavTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSwiperNavTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(swiperNavTheme, themeTokens)
/** 两侧按钮图标：尺寸与颜色最终落在 wd-icon 的根尺寸与字形上。 */
const iconSize = computed(() => componentStyleToken(themeTokens.value, 'swiper-nav-btn-icon-size', 'swiper-nav.btn-icon'))
const iconColor = computed(() => componentStyleToken(themeTokens.value, 'swiper-nav-btn-color', 'swiper-nav.btn-icon'))

/** 旧版只在 total >= minShowNum 时渲染指示器；按钮显示与该门槛无关。 */
const showIndicator = computed(() => props.total >= props.minShowNum)

/** 非数字或负值按 0 处理，避免 v-for 收到 NaN 生成异常节点。 */
const visibleDots = computed(() => {
  if (props.type === 'fraction') return 0
  if (!Number.isFinite(props.total) || props.total <= 0) return 0
  return Math.floor(props.total)
})

const fractionText = computed(() => `${props.current + 1}/${props.total}`)

const rootClass = computed(() => {
  return [`wd-swiper-nav--${props.direction}`, `wd-swiper-nav--${props.type}`, `wd-swiper-nav--${props.indicatorPosition}`, props.customClass]
    .filter(Boolean)
    .join(' ')
})

/** 指示器定位沿用旧版的 8 个位置；未知值回落到 bottom，避免节点留在文档流内。 */
function resolvePositionStyle(): Record<string, string> {
  const spacing = componentStyleToken(themeTokens.value, 'swiper-nav-spacing', 'swiper-nav.root')
  switch (props.indicatorPosition) {
    case 'left':
      return { left: spacing, top: '50%', transform: 'translateY(-50%)' }
    case 'right':
      return { right: spacing, top: '50%', transform: 'translateY(-50%)' }
    case 'top-left':
      return { top: spacing, left: spacing }
    case 'top':
      return { top: spacing, left: '50%', transform: 'translateX(-50%)' }
    case 'top-right':
      return { top: spacing, right: spacing }
    case 'bottom-left':
      return { bottom: spacing, left: spacing }
    case 'bottom-right':
      return { bottom: spacing, right: spacing }
    case 'bottom':
    default:
      return { bottom: spacing, left: '50%', transform: 'translateX(-50%)' }
  }
}

const rootStyle = computed(() => {
  const style: Record<string, string> = { position: 'absolute', ...resolvePositionStyle() }
  if (props.type === 'fraction') {
    Object.assign(style, {
      ...componentBoxSides(componentStyleToken(themeTokens.value, 'swiper-nav-fraction-padding', 'swiper-nav.root'), 'padding')
    })
    Object.assign(style, theme.style('fraction-border-radius').value)
    style['background-color'] = componentBackground(themeTokens.value, 'swiper-nav-fraction-bg')
  }
  return styleToString(style) + props.customStyle
})

const fractionTextStyle = computed(() =>
  styleToString({
    ...theme.style('fraction-color').value,
    ...theme.style('fraction-font-size').value,
    ...theme.style('fraction-line-height').value
  })
)

const isActive = (index: number) => props.current === index

function dotClass(index: number) {
  return [`wd-swiper-nav__item--${props.type}`, isActive(index) ? 'is-active' : '', props.direction === 'vertical' ? 'is-vertical' : 'is-horizontal']
    .filter(Boolean)
    .join(' ')
}

/**
 * 点尺寸、间距与激活色全部输出具体值：
 * dots-bar 在水平方向拉宽，在垂直方向拉高；旧版两条规则分别对应 width / height。
 */
function dotStyle(index: number) {
  const active = isActive(index)
  const vertical = props.direction === 'vertical'
  const margin = componentStyleToken(themeTokens.value, 'swiper-nav-dot-margin', 'swiper-nav.dot')
  const style: Record<string, string> = {
    width: componentStyleToken(themeTokens.value, 'swiper-nav-dot-size', 'swiper-nav.dot'),
    height: componentStyleToken(themeTokens.value, 'swiper-nav-dot-size', 'swiper-nav.dot'),
    'background-color': active
      ? componentStyleToken(themeTokens.value, 'swiper-nav-dot-color-active', 'swiper-nav.dot')
      : componentStyleToken(themeTokens.value, 'swiper-nav-dot-color', 'swiper-nav.dot'),
    ...theme.style(props.type === 'dots-bar' ? 'dots-bar-radius' : 'dots-radius').value,
    // 方向决定四值位置，保留旧版的简写拼接；具体值与 var 都按同一简写输出。
    margin: vertical ? `${margin} 0` : `0 ${margin}`,
    transition: 'all 0.4s ease-in'
  }
  if (props.type === 'dots-bar' && active) {
    const activeSize = componentStyleToken(themeTokens.value, 'swiper-nav-dots-bar-width-active', 'swiper-nav.dot-active')
    if (vertical) style.height = activeSize
    else style.width = activeSize
  }
  return styleToString(style)
}

const buttonStyle = computed(() => ({
  ...theme.style('btn-width').value,
  ...theme.style('btn-height').value,
  ...theme.style('btn-bg').value,
  ...theme.style('btn-border-radius').value,
  top: '50%',
  transform: 'translateY(-50%)'
}))

const prevButtonStyle = computed(() =>
  styleToString({
    ...buttonStyle.value,
    ...theme.style('btn-left').value
  })
)
const nextButtonStyle = computed(() =>
  styleToString({
    ...buttonStyle.value,
    ...theme.style('btn-right').value
  })
)

/** 导航按钮只上报方向，不直接修改 current；是否接受由使用方决定。 */
function handleNav(dir: 'prev' | 'next') {
  emit('change', { dir, source: 'nav' })
}
</script>

<style lang="scss">
@use './index.scss';
</style>

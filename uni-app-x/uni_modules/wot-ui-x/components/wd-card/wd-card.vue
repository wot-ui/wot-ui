<template>
  <view class="wd-card" :class="[rootClass, props.customClass]" :style="rootStyle">
    <view v-if="slots.title || hasTitleText" :class="['wd-card__title', props.customTitleClass]" :style="titleStyle">
      <slot v-if="slots.title" name="title" />
      <text v-else class="wd-card__title-text" :style="titleTextStyle">{{ props.title }}</text>
    </view>
    <view :class="['wd-card__content', props.customContentClass]" :style="contentStyle">
      <!-- 旧库用伪元素画上边框，这里换成显式 view 节点。 -->
      <view v-if="isRectangle" class="wd-card__content-border" :style="contentBorderStyle" />
      <slot />
    </view>
    <view v-if="slots.footer" :class="['wd-card__footer', props.customFooterClass]" :style="footerStyle">
      <!-- 旧库用伪元素画顶部分割线，这里换成显式 view 节点。 -->
      <view class="wd-card__footer-border" :style="footerBorderStyle" />
      <slot name="footer" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { cardProps } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCardTheme } from '../../styles/generated/theme-web-card.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { cardTheme } from './theme.generated'

defineOptions({
  name: 'wd-card',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-title-class', 'custom-content-class', 'custom-footer-class']
})

const props = defineProps(cardProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCardTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCardTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(cardTheme, tokens)

const isRectangle = computed(() => props.type === 'rectangle')
const hasTitleText = computed(() => !!props.title)

const bgStyle = theme.style('bg')
const legacyBgStyle = computed(() => {
  const fallback = bgStyle.value
  if (!fallback['background-color']) return {}
  const legacy = componentBackground(tokens.value, 'card-bg')
  return legacy.startsWith('var(') ? { 'background-color': legacy } : fallback
})
const marginLeftStyle = theme.style('margin-horizontal-left')
const marginRightStyle = theme.style('margin-horizontal-right')
const marginBottomStyle = theme.style('margin-bottom')
const radiusStyle = theme.style('radius')
const shadowStyle = theme.style('shadow')
const transitionStyle = theme.style('transition')
const titlePaddingStyle = theme.style('title-padding')
const titleColorStyle = theme.style('title-color')
const titleFontSizeStyle = theme.style('title-font-size')
const titleLineHeightStyle = theme.style('title-line-height')
const titleFontWeightStyle = theme.style('title-font-weight')
const contentColorStyle = theme.style('content-color')
const contentFontSizeStyle = theme.style('content-font-size')
const contentLineHeightStyle = theme.style('content-line-height')
const contentPaddingStyle = theme.style('content-padding')
const contentBorderRoleStyle = theme.style('content-border-color')
const footerBorderRoleStyle = theme.style('footer-border-color')
const footerPaddingStyle = theme.style('footer-padding')

const rootClass = computed(() => (isRectangle.value ? 'wd-card--rectangle' : ''))

/** 根节点同时承载外边距和卡片表面，保持 customStyle 的覆盖语义。 */
const rootStyle = computed(
  () =>
    styleToString({
      // rectangle 的左右外边距、圆角与阴影由 .wd-card--rectangle 固定为 0/none。
      ...(isRectangle.value
        ? {}
        : {
            ...marginLeftStyle.value,
            ...marginRightStyle.value,
            ...radiusStyle.value,
            ...shadowStyle.value
          }),
      ...marginBottomStyle.value,
      ...transitionStyle.value,
      ...legacyBgStyle.value
    }) + props.customStyle
)

const titleStyle = computed(() => styleToString(titlePaddingStyle.value))
const titleTextStyle = computed(() =>
  styleToString({
    ...titleColorStyle.value,
    ...titleFontSizeStyle.value,
    ...titleLineHeightStyle.value,
    ...titleFontWeightStyle.value
  })
)
const contentStyle = computed(() =>
  styleToString({
    ...contentColorStyle.value,
    ...contentFontSizeStyle.value,
    ...contentLineHeightStyle.value,
    ...contentPaddingStyle.value
  })
)
const footerStyle = computed(() => styleToString(footerPaddingStyle.value))

/** 旧库 halfPixelBorder('top', 12px)：左右各缩进 12px、整体压到 0.5px。 */
/** 基础令牌未发布为组件变量，缩进量继续使用解析后的具体值。 */
const borderInsetStyle = (style: Record<string, string>) =>
  styleToString({
    left: tokens.value['padding-loose'],
    right: tokens.value['padding-loose'],
    ...style
  })
const contentBorderStyle = computed(() => borderInsetStyle(contentBorderRoleStyle.value))
const footerBorderStyle = computed(() => borderInsetStyle(footerBorderRoleStyle.value))
</script>

<style lang="scss">
@use './index.scss';
</style>

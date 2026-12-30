<template>
  <view :class="rootClass" :style="rootStyle" @click="handleClick">
    <!-- #ifdef MP-WEIXIN -->
    <image
      v-if="props.src && status !== 'error'"
      class="wd-img__image"
      :class="props.customImage"
      :style="imageStyle"
      :src="props.src"
      :mode="props.mode"
      :lazy-load="props.lazyLoad"
      :show-menu-by-longpress="props.showMenuByLongpress"
      @load="handleLoad"
      @error="handleError"
    />
    <!-- #endif -->
    <!-- #ifndef MP-WEIXIN -->
    <image
      v-if="props.src && status !== 'error'"
      class="wd-img__image"
      :class="props.customImage"
      :style="imageStyle"
      :src="props.src"
      :mode="props.mode"
      :lazy-load="props.lazyLoad"
      @load="handleLoad"
      @error="handleError"
    />
    <!-- #endif -->
    <view v-if="status === 'loading' && props.showLoading" class="wd-img__loading" :style="loadingStyle">
      <slot name="loading">
        <wd-icon name="image" :size="iconSize" :color="placeholderColor" custom-class="wd-img__loading-icon" />
      </slot>
    </view>
    <view v-if="status === 'error' && props.showError" class="wd-img__error" :style="errorStyle">
      <slot name="error">
        <wd-icon name="image-failloading" :size="iconSize" :color="placeholderColor" custom-class="wd-img__error-icon" />
      </slot>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { imgProps, type ImageStatus } from './types'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebImgTheme } from '../../styles/generated/theme-web-img.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { imgTheme } from './theme.generated'

defineOptions({ name: 'wd-img', styleIsolation: 'isolated', externalClasses: ['custom-class', 'custom-image'] })
const props = defineProps(imgProps)
const emit = defineEmits<{
  load: [event: unknown]
  error: [event: unknown]
  click: [event: unknown]
}>()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebImgTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebImgTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(imgTheme, tokens)

/** 显式 0 是合法尺寸，只有 null/undefined 视为未设置。 */
const isDefined = (value: unknown): value is string | number => value !== undefined && value !== null

const status = ref<ImageStatus>('loading')

// 失败时原生 image 会被卸载；src 变化后必须回到 loading，新地址才能重新挂载并触发 load/error。
watch(
  () => props.src,
  () => {
    status.value = 'loading'
  }
)

const rootClass = computed(() => {
  const classes = ['wd-img']
  if (props.round) classes.push('is-round')
  return [...classes, props.customClass].join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (isDefined(props.height)) style.height = addUnit(props.height)
  if (isDefined(props.width)) style.width = addUnit(props.width)
  // 显式 radius 覆盖 round 的圆角；两者都要求裁剪溢出内容。
  if (isDefined(props.radius)) {
    style['border-radius'] = addUnit(props.radius)
    style.overflow = 'hidden'
  } else if (props.round) {
    style['border-radius'] = componentStyleToken(tokens.value, 'img-border-radius', 'img.root')
    style.overflow = 'hidden'
  }
  return styleToString(style) + props.customStyle
})

// 未显式设置高度时保持 auto；各 mode 的原生尺寸行为仍需目标端验证。
const imageStyle = computed(() => styleToString({ width: '100%', height: isDefined(props.height) ? '100%' : 'auto' }))

/**
 * 占位颜色/字号由 `.wd-img__loading`/`.wd-img__error` 的 SCSS 单层消费承担；
 * 未启用 CSS 的落点继续输出具体值。加载底色已迁移，错误态底色仍是旧背景入口。
 */
const loadingStyle = computed(() =>
  styleToString({
    ...theme.style('loading-bg').value,
    ...theme.style('loading-color').value,
    ...theme.style('loading-font-size').value
  })
)
const errorStyle = computed(() =>
  styleToString({
    'background-color': componentBackground(tokens.value, 'img-error-bg'),
    ...theme.style('error-color').value,
    ...theme.style('error-font-size').value
  })
)
const placeholderColor = computed(() =>
  status.value === 'error'
    ? componentStyleToken(tokens.value, 'img-error-icon-color', 'img.placeholder-icon')
    : componentStyleToken(tokens.value, 'img-loading-icon-color', 'img.placeholder-icon')
)
const iconSize = computed(() =>
  status.value === 'error'
    ? componentStyleToken(tokens.value, 'img-error-icon-size', 'img.placeholder-icon')
    : componentStyleToken(tokens.value, 'img-loading-icon-size', 'img.placeholder-icon')
)

function handleLoad(event: unknown) {
  status.value = 'success'
  emit('load', event)
}

function handleError(event: unknown) {
  status.value = 'error'
  emit('error', event)
}

function handleClick(event: unknown) {
  // 只有已加载成功且允许预览时才调用系统预览；预览失败不伪造成功。
  if (props.enablePreview && props.src && status.value === 'success') {
    if (typeof uni === 'undefined' || typeof uni.previewImage !== 'function') {
      console.warn('当前平台没有 uni.previewImage，未打开图片预览')
    } else {
      uni.previewImage({ urls: [props.previewSrc || props.src] })
    }
  }
  emit('click', event)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

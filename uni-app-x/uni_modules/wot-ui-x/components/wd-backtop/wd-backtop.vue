<template>
  <view :class="['wd-backtop', props.customClass, shapeClass, backgroundClass]" :style="rootStyle" @click="handleBacktop">
    <slot>
      <view class="wd-backtop__content">
        <WotStyleResolver
          v-if="iconSizeCssEnabled"
          :key="iconSizeRevision"
          class="wd-backtop__icon-size-probe"
          :revision="iconSizeRevision"
          :properties="['font-size']"
          @resolved="onIconSizeResolved"
        />
        <wd-icon class="wd-backtop__icon" name="to-top" :size="iconSize" :color="iconColor" :custom-style="props.iconStyle" />
        <text v-if="props.text" class="wd-backtop__text" :style="textStyle">{{ props.text }}</text>
      </view>
    </slot>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { addUnit, getStyleValue, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebBacktopTheme } from '../../styles/generated/theme-web-backtop.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { backtopProps } from './types'
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { backtopTheme } from './theme.generated'

defineOptions({
  name: 'wd-backtop',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(backtopProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebBacktopTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebBacktopTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(backtopTheme, themeTokens)

/** 形状是平坦 BEM 变体：圆角令牌随 modifier 落到同一个根节点。 */
const shapeClass = computed(() => (props.shape === 'square' ? 'wd-backtop--square' : 'wd-backtop--circle'))
const backgroundClass = computed(() => theme.class('bg').value)

/** 旧版为严格大于：scrollTop === top 时不显示。 */
const show = computed(() => props.scrollTop > props.top)

/** 旧 wd-transition 默认 fade 时长；Backtop 未覆盖，仍是 300ms。 */
const BACKTOP_FADE_DURATION = 300

/**
 * 过渡状态：
 * - displayed 控制 display，离场动画结束后才隐藏，保留插槽实例；
 * - leaving 选择 fade-in / fade-out 关键帧；改用 animation 而不是 transition，
 *   因为 display:none -> flex 与 opacity 若在同一帧合并，浏览器不会启动 transition。
 */
const displayed = ref(false)
const leaving = ref(false)
let mounted = false
let version = 0
let hideTimer: ReturnType<typeof setTimeout> | undefined

/** 颜色不再依赖原生继承：customStyle 的 color 映射到 Icon，文案保持旧版显式令牌色。 */
const iconColor = computed(
  () => getStyleValue(props.iconStyle, 'color') || getStyleValue(props.customStyle, 'color') || themeTokens.value['backtop-color']
)
const explicitIconSize = computed(() => getStyleValue(props.iconStyle, 'font-size'))
const iconSizeFallback = theme.use('icon-size')
const iconSizeCssEnabled = computed(() => !explicitIconSize.value && theme.enabled('icon-size').value)
const iconSizeRevision = computed(() =>
  JSON.stringify(['backtop-icon-size', iconSizeFallback.value, explicitIconSize.value, iconSizeCssEnabled.value])
)
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  iconSizeRevision,
  computed(() => explicitIconSize.value || iconSizeFallback.value),
  iconSizeCssEnabled
)
const iconSize = iconSizeBridge.value
function onIconSizeResolved(values: Record<string, string>, revision?: string) {
  iconSizeBridge.onResolved(values, revision)
}

const textStyle = computed(() =>
  styleToString({
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value,
    ...theme.style('text-color').value
  })
)

/** 显隐、动画与定位属于逻辑层时序；普通视觉由 SCSS 消费，未验收平台仍内联具体值。 */
const rootStyle = computed(() => {
  const background: Record<string, string> = theme.enabled('bg').value ? {} : { background: componentBackground(themeTokens.value, 'backtop-bg') }
  const border: Record<string, string> = theme.enabled('border-color').value ? {} : { border: `1px solid ${theme.use('border-color').value}` }
  const radius = theme.style(props.shape === 'square' ? 'radius' : 'radius-circle').value
  return (
    styleToString({
      'z-index': String(props.zIndex),
      bottom: addUnit(props.bottom),
      right: addUnit(props.right),
      ...theme.style('width').value,
      ...theme.style('height').value,
      ...background,
      ...border,
      ...radius,
      ...theme.style('color').value,
      opacity: displayed.value ? '1' : '0',
      display: displayed.value ? 'flex' : 'none',
      'animation-name': displayed.value ? (leaving.value ? 'wd-backtop-fade-out' : 'wd-backtop-fade-in') : 'none',
      'animation-duration': `${BACKTOP_FADE_DURATION}ms`,
      'animation-timing-function': 'ease'
    }) + props.customStyle
  )
})

function clearHideTimer() {
  if (hideTimer === undefined) return
  clearTimeout(hideTimer)
  hideTimer = undefined
}

/** 快速跨阈值时用版本号作废旧帧，避免晚到的隐藏或进场覆盖当前状态。 */
function syncVisible(value: boolean) {
  const current = ++version
  clearHideTimer()

  if (value) {
    leaving.value = false
    displayed.value = true
    return
  }

  leaving.value = true
  hideTimer = setTimeout(() => {
    hideTimer = undefined
    if (!mounted || current !== version || show.value) return
    displayed.value = false
    leaving.value = false
  }, BACKTOP_FADE_DURATION)
}

watch(show, (value) => {
  if (!mounted) return
  syncVisible(value)
})

onMounted(() => {
  mounted = true
  if (!show.value) return
  leaving.value = false
  displayed.value = true
})

onBeforeUnmount(() => {
  mounted = false
  version++
  clearHideTimer()
})

/** 旧版唯一行为：每次点击调用一次 pageScrollTo，回到页面顶部。 */
function handleBacktop() {
  uni.pageScrollTo({
    scrollTop: 0,
    duration: props.duration
  })
}
</script>

<style lang="scss">
@use './index.scss';
</style>

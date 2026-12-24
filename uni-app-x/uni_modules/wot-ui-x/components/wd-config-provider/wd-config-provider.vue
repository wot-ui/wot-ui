<template>
  <view :class="['wd-config-provider', props.customClass]" :style="providerStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { configProviderProps } from './types'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { provideWebConfig } from '../../composables/use-web-config-provider'
import { useWebCssBoundary } from '../../composables/use-web-css-boundary'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { provideGlobalConfig } from '../../composables/use-global-config'
// #endif

defineOptions({ name: 'wd-config-provider', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(configProviderProps)
const input = () => ({
  theme: props.theme,
  themeConfig: props.themeConfig,
  themeVars: props.themeVars,
  button: props.button,
  tag: props.tag
})
function useProviderStyle() {
  // #ifdef WEB || MP-WEIXIN || MP-ALIPAY
  const webContext = provideWebConfig(input, () => props.customStyle)
  const webStyle = useWebCssBoundary(webContext)
  return computed(() => webStyle.value + props.customStyle)
  // #endif
  // #ifndef WEB || MP-WEIXIN || MP-ALIPAY
  const { themeStyle: styleText } = provideGlobalConfig(input, () => props.customStyle)
  return computed(() => {
    // 非 Web/试点小程序继续使用原有具体值主题树。
    return styleText.value + props.customStyle
  })
  // #endif
}
const providerStyle = useProviderStyle()
</script>

<style lang="scss">
@use './index.scss';
</style>

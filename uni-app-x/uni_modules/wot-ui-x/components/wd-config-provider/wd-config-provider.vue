<template>
  <view :class="['wd-config-provider', props.customClass]" :style="providerStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { computed, type ComputedRef } from 'vue'
import { configProviderProps } from './types'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { provideWebConfig } from '../../composables/use-web-config-provider'
import { useWebCssBoundary, useWebCssBoundaryEntries } from '../../composables/use-web-css-boundary'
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
function useProviderStyle(): ComputedRef<string | Record<string, string>> {
  let style: ComputedRef<string | Record<string, string>>
  // #ifdef WEB || MP-WEIXIN || MP-ALIPAY
  const webContext = provideWebConfig(input, () => props.customStyle)
  const webStyle = useWebCssBoundary(webContext)
  // #ifdef WEB
  const webEntries = useWebCssBoundaryEntries(webContext)
  // #endif
  style = computed<string | Record<string, string>>(() => {
    let result: string | Record<string, string> = webStyle.value + props.customStyle
    // #ifdef WEB
    // 复用声明对象避免大字符串重解析与尾部空值整块清零。
    if (!props.customStyle) result = webEntries.value
    // #endif
    return result
  })
  // #endif
  // #ifndef WEB || MP-WEIXIN || MP-ALIPAY
  const { themeStyle: styleText } = provideGlobalConfig(input, () => props.customStyle)
  style = computed<string | Record<string, string>>(() => {
    // 非 Web/试点小程序继续使用原有具体值主题树。
    return styleText.value + props.customStyle
  })
  // #endif
  return style
}
const providerStyle = useProviderStyle()
</script>

<style lang="scss">
@use './index.scss';
</style>

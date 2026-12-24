<template>
  <view :class="['wd-config-provider', props.customClass]" :style="providerStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { configProviderProps } from './types'
import { provideGlobalConfig } from '../../composables/use-global-config'

defineOptions({ name: 'wd-config-provider', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(configProviderProps)
const { componentDeclarations: declarations, themeStyle: styleText } = provideGlobalConfig(
  () => ({
    theme: props.theme,
    themeConfig: props.themeConfig,
    themeVars: props.themeVars,
    button: props.button,
    tag: props.tag
  }),
  () => props.customStyle
)
const providerStyle = computed(() => {
  // #ifdef WEB
  // 复用已解析声明，避免默认配置更新时 Web 容器重新解析整段主题样式。
  if (!props.customStyle) return Object.fromEntries(declarations.value)
  // #endif
  // 自定义样式保留原来的声明顺序及复杂 CSS 字符串语义。
  return styleText.value + props.customStyle
})
</script>

<style lang="scss">
@use './index.scss';
</style>

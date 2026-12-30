<template>
  <view :class="['wd-icon', sizeClass('wd-icon', 'width'), props.customClass]" :style="rootStyle" @click="handleClick">
    <image v-if="isImage" :class="['wd-icon__image', sizeClass('wd-icon__image', 'width')]" :src="props.name" :style="imageStyle" mode="aspectFit" />
    <text v-else :class="['wd-icon__glyph', sizeClass('wd-icon__glyph', 'font-size')]" :style="glyphStyle">{{ glyph }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { iconProps } from './types'
import { iconCodepoints } from './icons.generated'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebIconTheme } from '../../styles/generated/theme-web-icon.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { iconTheme } from './theme.generated'

defineOptions({ name: 'wd-icon', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(iconProps)
const emit = defineEmits(['click'])
function useIconThemeConfig() {
  let context: ReturnType<typeof useGlobalConfig> | ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebIconTheme>>>
  // #ifdef WEB || MP-WEIXIN || MP-ALIPAY
  context = useWebThemeScope(resolveWebIconTheme)
  // #endif
  // #ifndef WEB || MP-WEIXIN || MP-ALIPAY
  context = useGlobalConfig()
  // #endif
  return context
}
const { tokens } = useIconThemeConfig()
const theme = useThemeRoles(iconTheme, tokens)
type IconThemeRole = keyof typeof iconTheme
const isImage = computed(() => props.name.includes('/'))
const glyph = computed(() => iconCodepoints[props.name] || '')
/** 显式 size 仍走内联；留给 CSS 的只有默认令牌路径。 */
const useTokenSize = computed(() => props.size === undefined)
const size = computed(() => (props.size === undefined ? tokens.value['icon-font-size'] : addUnit(props.size)))
function sizeRole(node: string, property: 'width' | 'height' | 'font-size' | 'line-height'): IconThemeRole {
  if (node === 'wd-icon') return property === 'width' ? 'size-width' : 'size-height'
  if (node === 'wd-icon__image') return property === 'width' ? 'image-width' : 'image-height'
  return property === 'font-size' ? 'glyph-font-size' : 'glyph-line-height'
}
/** 类存在性按该节点真实消费的属性判断：根/图片是尺寸，字形是字号。 */
const sizeClass = (node: string, property: 'width' | 'font-size') => (useTokenSize.value ? theme.class(sizeRole(node, property)).value : '')
const rootStyle = computed(
  () =>
    styleToString(
      useTokenSize.value ? { ...theme.style('size-width').value, ...theme.style('size-height').value } : { width: size.value, height: size.value }
    ) + props.customStyle
)
const imageStyle = computed(() =>
  styleToString(
    useTokenSize.value ? { ...theme.style('image-width').value, ...theme.style('image-height').value } : { width: size.value, height: size.value }
  )
)
const glyphStyle = computed(() => {
  const base: Record<string, string> = useTokenSize.value
    ? { ...theme.style('glyph-font-size').value, ...theme.style('glyph-line-height').value }
    : { 'font-size': size.value, 'line-height': size.value }
  let lineHeight = base['line-height']
  // #ifdef APP
  // 原生 text 会按行高裁剪字形，使用字体自身度量，避免大尺寸图标顶部缺失。
  lineHeight = 'normal'
  // #endif
  if (lineHeight !== undefined) base['line-height'] = lineHeight
  // 语义色未发布为组件变量，继续输出具体值。
  base.color = props.color || tokens.value['icon-main']
  return styleToString(base)
})
function handleClick(event: unknown) {
  emit('click', event)
}
</script>

<style lang="scss">
@use './index.scss';
</style>

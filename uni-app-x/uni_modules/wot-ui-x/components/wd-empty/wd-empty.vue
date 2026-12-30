<template>
  <view :class="['wd-empty', props.customClass]" :style="rootStyle">
    <!-- image 插槽存在时整块替换默认图标，优先级与旧版插槽一致。 -->
    <WotStyleResolver
      v-if="!slots.image && iconColorCssEnabled"
      :key="iconColorRevision"
      class="wd-empty__icon-probe"
      :revision="iconColorRevision"
      :properties="['color']"
      @resolved="onIconColorResolved"
    />
    <WotStyleResolver
      v-if="!slots.image && iconSizeCssEnabled"
      :key="iconSizeRevision"
      class="wd-empty__icon-size-probe"
      :revision="iconSizeRevision"
      :properties="['font-size']"
      @resolved="onIconSizeResolved"
    />
    <slot name="image">
      <wd-icon class="wd-empty__icon" :name="props.icon" :size="iconSize" :color="iconColor" />
    </slot>
    <view v-if="props.tip" class="wd-empty__text" :style="textContainerStyle">
      <text class="wd-empty__text-content" :style="textStyle">{{ props.tip }}</text>
    </view>
    <!-- bottom 插槽没有内容时不产生节点；有内容时直接挂在根节点下，保持旧版的结构与间距。 -->
    <slot name="bottom" />
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { emptyProps } from './types'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebEmptyTheme } from '../../styles/generated/theme-web-empty.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { emptyTheme } from './theme.generated'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({ name: 'wd-empty', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(emptyProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebEmptyTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebEmptyTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(emptyTheme, themeTokens)

// 保留旧源码 `if (props.iconSize)` 的真值判断：数字 0 回退默认尺寸，字符串 '0' 进入 0px 处理。
// 尺寸与颜色通过 props 传给 wd-icon，仍是具体值。
const iconSizeFallback = theme.use('icon-font-size')
const iconSizeCssEnabled = computed(() => !props.iconSize && theme.enabled('icon-font-size').value)
const iconSizeRevision = computed(() => JSON.stringify(['empty-icon-size', iconSizeFallback.value, props.iconSize, iconSizeCssEnabled.value]))
const iconSizeBridge = useResolvedStyleProperty(
  'font-size',
  iconSizeRevision,
  computed(() => (props.iconSize ? addUnit(props.iconSize) : iconSizeFallback.value)),
  iconSizeCssEnabled
)
const iconSize = iconSizeBridge.value
function onIconSizeResolved(values: Record<string, string>, revision?: string) {
  iconSizeBridge.onResolved(values, revision)
}
const iconColorFallback = theme.use('icon-color')
const iconColorCssEnabled = theme.enabled('icon-color')
const iconColorRevision = computed(() => JSON.stringify(['empty-icon-color', iconColorFallback.value, iconColorCssEnabled.value]))
const iconColorBridge = useResolvedStyleProperty('color', iconColorRevision, iconColorFallback, iconColorCssEnabled)
const iconColor = iconColorBridge.value
function onIconColorResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
}
const rootStyle = computed(() => styleToString(theme.style('padding-bottom').value) + props.customStyle)
// 间距放在 view 上：文本节点在原生端不保证支持 margin，旧版该间距也作用在 view 容器。
const textContainerStyle = computed(() => styleToString(theme.style('text-margin-top').value))
const textStyle = computed(() =>
  styleToString({
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value,
    ...theme.style('text-font-weight').value,
    ...theme.style('text-color').value
  })
)
</script>

<style lang="scss">
@use './index.scss';
</style>

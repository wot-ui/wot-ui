<template>
  <wd-root-portal :root-portal="props.rootPortal" :z-index="props.zIndex + 1" :custom-style="layerStyle">
    <wd-transition
      :show="props.show"
      :name="transitionName"
      :duration="props.duration"
      custom-class="wd-drop-item__transition"
      @before-enter="emit('before-enter')"
      @after-enter="emit('after-enter')"
      @before-leave="emit('before-leave')"
      @after-leave="emit('after-leave')"
    >
      <view :class="['wd-drop-item__popup', 'wd-drop-menu-item__popup', panelClass, props.customClass]" :style="panelStyle"><slot /></view>
    </wd-transition>
  </wd-root-portal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WdRootPortal from '../wd-root-portal/wd-root-portal.vue'
import WdTransition from '../wd-transition/wd-transition.vue'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebDropMenuItemTheme } from '../../styles/generated/theme-web-drop-menu-item.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { useThemeRoles } from '../../styles/theme-role-core'
import { dropMenuItemTheme } from './theme.generated'
import type { DropDirection } from '../wd-drop-menu/types'

/**
 * DropMenu 的局部面板壳：遮罩由父级单独渲染，这里只负责面板外移、过渡和实际边界。
 * 不修改公共 Popup/RootPortal/共享宿主；rootPortal 开启时遮罩与面板分别进入同一页面宿主，
 * 分别使用 zIndex 与 zIndex+1，保持同层且面板在上。
 */
defineOptions({ name: 'wd-drop-item-panel', styleIsolation: 'isolated', options: { virtualHost: true } })

const props = defineProps({
  show: { type: Boolean, default: false },
  direction: { type: String as () => DropDirection, default: 'down' },
  offset: { type: Number, default: 0 },
  zIndex: { type: Number, default: 12 },
  duration: { type: Number, default: 0 },
  rootPortal: { type: Boolean, default: false },
  maxHeight: { type: String, default: '80%' },
  customClass: { type: String, default: '' },
  customStyle: { type: String, default: '' }
})
const emit = defineEmits<{
  'before-enter': []
  'after-enter': []
  'before-leave': []
  'after-leave': []
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebDropMenuItemTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebDropMenuItemTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(dropMenuItemTheme, themeTokens)

const transitionName = computed(() => (props.direction === 'up' ? 'slide-up' : 'slide-down'))
const layerStyle = computed(() =>
  props.direction === 'up'
    ? `position:fixed;left:0;right:0;bottom:${props.offset}px;top:auto;`
    : `position:fixed;left:0;right:0;top:${props.offset}px;bottom:auto;`
)
/** 顶部边线是普通视觉属性：验收平台由主题类承载，其余平台继续输出逻辑层组合的具体值。 */
const panelClass = theme.class('popup-border-top').value
const panelStyle = computed(() => {
  const borderTop = theme.style('popup-border-top', { fallback: themeTokens.value['drop-item-popup-border-top'] }).value
  return (
    `width:100%;box-sizing:border-box;background-color:${themeTokens.value['filled-oppo']};` +
    styleToString(borderTop) +
    `max-height:${props.maxHeight};overflow:hidden;${props.customStyle}`
  )
})
</script>

<style lang="scss">
@use './index.scss';
</style>

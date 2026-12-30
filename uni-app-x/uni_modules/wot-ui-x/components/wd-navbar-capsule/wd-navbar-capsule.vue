<template>
  <view :class="['wd-navbar-capsule', props.customClass]" :style="rootStyle">
    <!-- 旧版 ::before/::after 用真实节点替代：边框与分隔线先渲染，两个触点保持在上层，且都不接收点击。 -->
    <view class="wd-navbar-capsule__border" :style="borderStyle" />
    <view class="wd-navbar-capsule__separator" :style="separatorStyle" />
    <!-- 两个触点各占一半宽度；图标尺寸与颜色显式传给 wd-icon，不依赖父级字体继承。 -->
    <view class="wd-navbar-capsule__item" hover-class="wd-navbar-capsule__item--hover" @click="handleBack">
      <wd-icon :name="backIconName" :size="iconSize" :color="iconColor" />
    </view>
    <view class="wd-navbar-capsule__item" hover-class="wd-navbar-capsule__item--hover" @click="handleBackHome">
      <wd-icon :name="homeIconName" :size="iconSize" :color="iconColor" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { navbarCapsuleProps } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebNavbarCapsuleTheme } from '../../styles/generated/theme-web-navbar-capsule.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { navbarCapsuleTheme } from './theme.generated'

defineOptions({ name: 'wd-navbar-capsule', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(navbarCapsuleProps)
const emit = defineEmits<{
  back: []
  'back-home': []
}>()
let themeConfigContext:
  | ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebNavbarCapsuleTheme>>>
  | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebNavbarCapsuleTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(navbarCapsuleTheme, tokens)

const iconSize = computed(() => componentStyleToken(tokens.value, 'navbar-capsule-icon-size', 'navbar-capsule.icon'))
const iconColor = computed(() => componentStyleToken(tokens.value, 'navbar-capsule-icon-color', 'navbar-capsule.icon'))
/** 生成图标集已包含旧版折角返回与线框首页图标。 */
const backIconName = 'left'
const homeIconName = 'home'

const rootStyle = computed(
  () =>
    styleToString({
      'box-sizing': 'border-box',
      position: 'relative',
      display: 'flex',
      'flex-direction': 'row',
      'align-items': 'center',
      'justify-content': 'center',
      ...theme.style('width').value,
      ...theme.style('height').value,
      ...theme.style('radius').value,
      'background-color': 'transparent'
    }) + props.customStyle
)

const borderStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0px',
    left: '0px',
    right: '0px',
    bottom: '0px',
    'box-sizing': 'border-box',
    'border-style': 'solid',
    ...theme.style('border-width').value,
    ...theme.style('border-color').value,
    ...theme.style('border-radius').value,
    'pointer-events': 'none'
  })
)

/** 分隔线高度参与像素换算（中线偏移），保持具体值；其余键走消费范围。 */
const separatorStyle = computed(() => {
  const height = Number.parseFloat(tokens.value['navbar-capsule-sperator-height'])
  const offset = Number.isFinite(height) ? -height / 2 : 0
  return styleToString({
    position: 'absolute',
    top: '50%',
    left: '50%',
    'margin-top': `${offset}px`,
    ...theme.style('separator-width').value,
    ...theme.style('separator-height').value,
    ...theme.style('separator-color').value,
    'pointer-events': 'none'
  })
})

/** 只发事件，不调用导航；路由由调用方处理。 */
function handleBack() {
  emit('back')
}

function handleBackHome() {
  emit('back-home')
}
</script>

<style lang="scss">
@use './index.scss';
</style>

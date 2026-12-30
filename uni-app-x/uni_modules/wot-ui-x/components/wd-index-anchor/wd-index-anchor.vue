<template>
  <view :id="anchorId" :class="['wd-index-anchor', rootClass]" :style="rootStyle">
    <slot>
      <text class="wd-index-anchor__text" :style="textStyle">{{ props.index }}</text>
    </slot>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { indexAnchorProps } from './types'
import { indexBarInjectionKey, type AnchorIndex, type IndexAnchorMeasure } from '../wd-index-bar/types'
import { createIndexBarId } from '../wd-index-bar/id'
import { createIndexBarMeasureController } from '../wd-index-bar/measure'
import { resolveAnchorPin } from '../wd-index-bar/geometry'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebIndexAnchorTheme } from '../../styles/generated/theme-web-index-anchor.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, componentBoxSides, componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { indexAnchorTheme } from './theme.generated'
import { styleToString } from '../../common/props'

// #ifdef MP-WEIXIN
import { anchorMoveBehavior, observeAnchorMove } from './move-mp'
// #endif

defineOptions({
  // #ifdef MP-WEIXIN
  behaviors: [anchorMoveBehavior],
  // #endif
  name: 'wd-index-anchor',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class'],
  options: { virtualHost: true }
})

const props = defineProps(indexAnchorProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebIndexAnchorTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebIndexAnchorTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(indexAnchorTheme, themeTokens)
const instance = getCurrentInstance()
const parent = inject(indexBarInjectionKey, null)
const anchorId = createIndexBarId('anchor')
const measurement = createIndexBarMeasureController(instance?.proxy)

/** 旧版公开 exposed top：保持视口 top 语义，仅供参考；父级定位不再依赖它。 */
const top = ref(0)
let unregister: (() => void) | undefined
let stopMoveObserver: (() => void) | undefined

/**
 * 由父级调用，但必须在 Anchor 自身作用域读取；不跨组件查询子组件内部 id。
 * 父级不会为测量清空快照，因此这里自行扣除当前吸顶位移，返回自然视口位置。
 */
async function measureSelf(): Promise<IndexAnchorMeasure | null> {
  // 吸顶 transform 会进入 boundingClientRect；扣除本次测量开始时的位移还原自然位置。
  const pinAtStart = pinOffset.value
  const rect = await measurement.anchor(anchorId)
  if (!rect) return null
  top.value = rect.top
  if (pinAtStart !== pinOffset.value) return null
  return { top: rect.top - pinAtStart, height: rect.height, width: rect.width }
}

onMounted(() => {
  if (!parent) return
  // #ifdef MP-WEIXIN
  stopMoveObserver = observeAnchorMove(anchorId, parent.requestMeasure)
  // #endif
  unregister = parent.registerAnchor({
    id: anchorId,
    getIndex: () => props.index as AnchorIndex,
    measure: measureSelf
  })
})

onBeforeUnmount(() => {
  stopMoveObserver?.()
  unregister?.()
  unregister = undefined
  measurement.dispose()
})

const position = computed(() => (parent ? parent.anchorState.anchors.findIndex((anchor) => anchor.id === anchorId) : -1))

/**
 * 真实吸顶：不使用 position: sticky（App 目标未验证），按内容坐标计算 transform。
 * 位移受下一锚点/内容底部约束，下一组到达时旧标题会被推走，而不是覆盖新分组。
 */
const pinOffset = computed(() => {
  if (!parent || !parent.props.sticky) return 0
  const list = parent.anchorState.anchors
  const index = position.value
  if (index < 0) return 0
  const anchor = list[index]
  return resolveAnchorPin(anchor.offset, anchor.height, anchor.nextOffset, parent.anchorState.contentHeight, parent.anchorState.scrollTop)
})

const rootClass = computed(() => {
  const classes: string[] = []
  if (pinOffset.value > 0) classes.push('is-sticky')
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {
    'background-color': componentBackground(themeTokens.value, 'index-anchor-bg'),
    ...componentBoxSides(componentStyleToken(themeTokens.value, 'index-anchor-padding', 'index-anchor.root'), 'padding'),
    // 字号与颜色由 `.wd-index-anchor`/`.wd-index-anchor__text` 的单层消费承担；
    // 背景旧入口、四侧内边距内联与吸顶层级（is-sticky 非平坦修饰类）保持具体值。
    ...theme.style('root-font-size').value,
    ...theme.style('root-color').value
  }
  if (pinOffset.value > 0) {
    style.transform = `translateY(${pinOffset.value}px)`
    // 吸顶位移是像素几何，保持具体数值；层级为纯样式，走消费范围。
    style['z-index'] = componentStyleToken(themeTokens.value, 'index-anchor-z-index', 'index-anchor.root')
  }
  return styleToString(style) + props.customStyle
})

const textStyle = computed(() =>
  styleToString({
    ...theme.style('text-font-size').value,
    ...theme.style('text-color').value
  })
)

defineExpose({ top })
</script>

<style lang="scss">
@use './index.scss';
</style>

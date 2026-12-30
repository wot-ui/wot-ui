<template>
  <view :id="itemId" class="wd-collapse-item" :class="[rootClass, props.customClass]" :style="rootStyle">
    <!-- 旧版用伪元素画上边框；原生端改为显式节点，首项由页面显式 border=false 关闭。 -->
    <view v-if="props.border" class="wd-collapse-item__border" :style="borderStyle" />
    <view class="wd-collapse-item__header" :class="headerClass" :style="headerStyle" @click="handleClick">
      <slot name="title" :expanded="expanded" :disabled="props.disabled" :isFirst="isFirst">
        <text class="wd-collapse-item__title" :style="titleStyle">{{ props.title }}</text>
        <view class="wd-collapse-item__arrow" :class="arrowClass">
          <WotStyleResolver
            v-if="!slots.title && arrowSizeCssEnabled"
            :key="arrowSizeRevision"
            class="wd-collapse-item__icon-size-probe"
            :revision="arrowSizeRevision"
            :properties="['font-size']"
            @resolved="onArrowSizeResolved"
          />
          <WotStyleResolver
            v-if="!slots.title && arrowColorCssEnabled"
            :key="arrowColorRevision"
            class="wd-collapse-item__icon-probe"
            :revision="arrowColorRevision"
            :properties="['color']"
            @resolved="onArrowColorResolved"
          />
          <wd-icon class="wd-collapse-item__icon" name="down" :size="arrowSize" :color="arrowColor" />
        </view>
      </slot>
      <view v-if="showHeaderBorder" class="wd-collapse-item__header-border" :style="borderStyle" />
    </view>
    <view class="wd-collapse-item__wrapper" :style="wrapperStyle">
      <view :id="bodyId" class="wd-collapse-item__body" :class="props.customBodyClass" :style="bodyStyle">
        <slot />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { collapseItemProps, type CollapseItemExpose } from './types'
import { createCollapseItemId } from './id'
import { createCollapseHeightReader, readCollapseBodyHeight } from './measure'
import { collapseKey, type CollapseItemEntry, type CollapseProvide } from '../wd-collapse/types'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCollapseItemTheme } from '../../styles/generated/theme-web-collapse-item.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { useThemeRoles } from '../../styles/theme-role-core'
import { collapseItemTheme } from './theme.generated'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({ name: 'wd-collapse-item', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(collapseItemProps)

/** 与旧版 transition: height 0.3s ease-in-out 保持一致。 */
const HEIGHT_DURATION = 300

const itemId = createCollapseItemId()
const bodyId = `${itemId}-body`
const slots = useSlots()
const scope = getCurrentInstance()?.proxy
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCollapseItemTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCollapseItemTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(collapseItemTheme, themeTokens)

const expanded = ref(false)
/** 首次同步绑定值不播放动画，之后才启用高度过渡。 */
const animated = ref(false)
/** 展开后的固定高度；0 表示使用 auto，让内容后续变化可以自然撑开。 */
const measuredHeight = ref(0)

let alive = true
let revision = 0
let finishTimer: ReturnType<typeof setTimeout> | undefined

const reader = createCollapseHeightReader((done) => readCollapseBodyHeight(scope, bodyId, done))

/** 父级只拿到显式描述与方法，不读取实例私有 exposed 字段。 */
const entry: CollapseItemEntry = {
  id: itemId,
  getName: () => props.name,
  isDisabled: () => props.disabled,
  getExpanded: () => expanded.value
}
const collapse = useParent<CollapseProvide, CollapseItemEntry>(collapseKey, entry)

/** name 决定选中状态，与注册顺序无关；string 用于手风琴，数组用于普通模式。 */
const isSelected = computed(() => {
  const parent = collapse
  if (!parent) return false
  const value = parent.currentValue.value
  const name = props.name
  return (typeof value === 'string' && value === name) || (Array.isArray(value) && value.indexOf(name) >= 0)
})

/** 仅作为 title 插槽参数；顺序由父级的局部顺序快照给出，不把注册下标当渲染位置。 */
const isFirst = computed(() => {
  const parent = collapse
  if (!parent) return false
  return parent.order.value.indexOf(itemId) === 0
})

function clearFinish() {
  if (finishTimer === undefined) return
  clearTimeout(finishTimer)
  finishTimer = undefined
}

/** 动画时长结束后清空固定高度；被新请求替代或卸载后不再回写。 */
function scheduleFinish(token: number) {
  clearFinish()
  finishTimer = setTimeout(() => {
    finishTimer = undefined
    if (!alive || token !== revision) return
    measuredHeight.value = 0
  }, HEIGHT_DURATION)
}

/**
 * 写入显示状态。展开前先量内容高度，让 0px → 实测高度有可插值起点；收起草同样先固定
 * 当前高度，下一帧再归零。量不到高度时直接切到 auto/0px，宁可不做动画也不裁切内容。
 */
async function applyExpanded(target: boolean, useAnimation: boolean, token: number) {
  if (!alive || token !== revision) return
  if (target === expanded.value) return
  const measure = useAnimation && animated.value
  if (target) {
    const height = measure ? await reader.measure() : null
    if (!alive || token !== revision) return
    measuredHeight.value = height || 0
    expanded.value = true
    if (measuredHeight.value > 0) scheduleFinish(token)
    return
  }
  const height = measure ? await reader.measure() : null
  if (!alive || token !== revision) return
  if (!height) {
    measuredHeight.value = 0
    expanded.value = false
    return
  }
  measuredHeight.value = height
  await nextTick()
  if (!alive || token !== revision) return
  expanded.value = false
  scheduleFinish(token)
}

/**
 * 展开前钩子：返回 false、抛错或拒绝 Promise 都视为阻止。
 * 只有“用户主动展开”才执行；外部绑定更新不重复执行同一次钩子。
 */
async function runBeforeExpand(token: number): Promise<boolean> {
  const hook = props.beforeExpend
  if (typeof hook !== 'function') return true
  try {
    const allowed = await hook(props.name)
    if (!alive || token !== revision) return false
    return allowed !== false
  } catch {
    return false
  }
}

/** 按绑定值同步显示状态；外部更新与用户交互分开，不反向改写父级值。 */
function syncWithModel(useAnimation: boolean) {
  const token = ++revision
  clearFinish()
  reader.cancel()
  const target = isSelected.value
  if (target === expanded.value) {
    measuredHeight.value = 0
    return
  }
  void applyExpanded(target, useAnimation, token)
}

/** 点击只请求父级更新；显示始终由受控值或父级内部值驱动。 */
async function handleClick() {
  if (props.disabled || !collapse) return
  const token = ++revision
  const name = props.name
  const target = !isSelected.value
  if (target && !(await runBeforeExpand(token))) return
  if (!alive || token !== revision || props.disabled || props.name !== name) return
  collapse.toggle(name, target)
}

/** 公开方法：按当前绑定值重新同步；useBeforeExpand 控制是否执行展开前钩子。 */
async function updateExpand(useBeforeExpand = true) {
  const target = isSelected.value
  const token = ++revision
  if (target && target !== expanded.value && useBeforeExpand) {
    if (!(await runBeforeExpand(token))) return
  }
  await applyExpanded(target, true, token)
}

function getExpanded() {
  return expanded.value
}

watch(
  () => [collapse?.currentValue.value, props.name, props.disabled],
  () => syncWithModel(true),
  { deep: true, flush: 'sync' }
)

onMounted(() => {
  syncWithModel(false)
  nextTick(() => {
    if (alive) animated.value = true
  })
})

onBeforeUnmount(() => {
  alive = false
  revision++
  clearFinish()
  reader.dispose()
})

/* 状态类改成平坦 BEM 变体：边框与禁用都落在根节点，规则写在 index.scss。 */
const rootClass = computed(() => {
  const classes = ['wd-collapse-item']
  if (props.disabled) classes.push('wd-collapse-item--disabled')
  if (props.border) classes.push('wd-collapse-item--border')
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (props.disabled) style.opacity = themeTokens.value['opacity-disabled']
  return styleToString(style) + props.customStyle
})

const headerClass = computed(() => {
  const classes = ['wd-collapse-item__header']
  if (expanded.value) classes.push('is-expanded')
  if (isFirst.value) classes.push('wd-collapse-item__header-first')
  if (slots.title) classes.push('wd-collapse-item__header--custom')
  return classes.join(' ')
})

const arrowClass = computed(() => (expanded.value ? 'wd-collapse-item__arrow wd-collapse-item__arrow--retract' : 'wd-collapse-item__arrow'))

/** 图标尺寸与颜色都经受控探针读取最终 CSS，再回填 wd-icon 的 :size/:color。 */
const arrowSizeFallback = theme.use('arrow-font-size')
const arrowSizeCssEnabled = theme.enabled('arrow-font-size')
const arrowSizeRevision = computed(() => JSON.stringify(['collapse-item-arrow-size', arrowSizeFallback.value, arrowSizeCssEnabled.value]))
const arrowSizeBridge = useResolvedStyleProperty('font-size', arrowSizeRevision, arrowSizeFallback, arrowSizeCssEnabled)
const arrowSize = arrowSizeBridge.value
function onArrowSizeResolved(values: Record<string, string>, revision?: string) {
  arrowSizeBridge.onResolved(values, revision)
}
const arrowColorFallback = theme.use('arrow-color')
const arrowColorCssEnabled = theme.enabled('arrow-color')
const arrowColorRevision = computed(() => JSON.stringify(['collapse-item-arrow-color', arrowColorFallback.value, arrowColorCssEnabled.value]))
const arrowColorBridge = useResolvedStyleProperty('color', arrowColorRevision, arrowColorFallback, arrowColorCssEnabled)
const arrowColor = arrowColorBridge.value
function onArrowColorResolved(values: Record<string, string>, revision?: string) {
  arrowColorBridge.onResolved(values, revision)
}

/** 1px 分隔线用语义色 border-main，保持基础令牌直连。 */
const borderStyle = computed(() => styleToString({ 'background-color': themeTokens.value['border-main'] }))

const headerStyle = computed(() => styleToString(theme.style('header-padding').value))

const titleStyle = computed(() =>
  styleToString({
    ...theme.style('title-color').value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-line-height').value
  })
)

/**
 * 多值内边距在生成表里只有方向键、每键默认值仍是整串（`12px 16px`），逐方向消费会产出
 * `padding-top: 12px 16px` 这类无效声明，因此暂不迁入 SCSS，保留公共 componentBoxSides
 * 的四方向具体值（见公共缺口）；自定义 body 样式保持最后追加。
 */
const bodyStyle = computed(
  () =>
    styleToString({
      ...theme.style('body-color').value,
      ...theme.style('body-font-size').value,
      ...theme.style('body-line-height').value,
      ...theme.style('body-padding').value
    }) + props.customBodyStyle
)

const wrapperStyle = computed(() => {
  const style: Record<string, string> = {}
  if (!expanded.value) {
    style.height = '0px'
  } else if (measuredHeight.value > 0) {
    style.height = `${measuredHeight.value}px`
  }
  style['transition-duration'] = animated.value ? `${HEIGHT_DURATION}ms` : '0ms'
  return styleToString(style)
})

const showHeaderBorder = computed(() => props.border && expanded.value)

defineExpose<CollapseItemExpose>({ getExpanded, updateExpand })
</script>

<style lang="scss">
@use './index.scss';
</style>

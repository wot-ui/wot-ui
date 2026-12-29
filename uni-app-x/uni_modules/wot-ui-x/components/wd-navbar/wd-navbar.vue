<template>
  <view class="wd-navbar-root" :style="rootStyle">
    <view
      :id="barId"
      class="wd-navbar"
      :class="[props.customClass, { 'wd-navbar--fixed': props.fixed, 'wd-navbar--border': props.bordered }]"
      :style="barStyle"
    >
      <!-- 状态栏占位独立成节点：内容区高度恒为导航栏高度，左侧/右侧/胶囊与标题在同一区域对齐。 -->
      <view v-if="heights.topInset > 0" class="wd-navbar__status" :style="statusStyle" />
      <view class="wd-navbar__content" :style="contentStyle">
        <!-- capsule 插槽优先于 left；胶囊内部事件不受 leftDisabled 影响（旧模板事实）。 -->
        <view v-if="slots.capsule" :id="leftId" ref="leftRef" class="wd-navbar__capsule" :style="capsuleStyle">
          <slot name="capsule" />
          <!-- #ifdef MP-WEIXIN || MP-ALIPAY -->
          <NavbarSideSensor v-if="measureTitle && titleGeometry" :width="titleGeometry.left" @resize="scheduleTitleMeasure" />
          <!-- #endif -->
        </view>
        <view v-else-if="slots.left" :id="leftId" ref="leftRef" class="wd-navbar__left" :style="leftStyle" @click="handleClickLeft">
          <slot name="left" />
          <!-- #ifdef MP-WEIXIN || MP-ALIPAY -->
          <NavbarSideSensor v-if="measureTitle && titleGeometry" :width="titleGeometry.left" @resize="scheduleTitleMeasure" />
          <!-- #endif -->
        </view>
        <view v-else :id="leftId" ref="leftRef" class="wd-navbar__left" :style="leftStyle" @click="handleClickLeft">
          <wd-icon v-if="props.leftArrow" :name="arrowIconName" :size="arrowSize" :color="arrowColor" />
          <text v-if="props.leftText" class="wd-navbar__text" :style="textStyle">{{ props.leftText }}</text>
        </view>

        <view class="wd-navbar__title" :style="titleStyle">
          <slot name="title" />
          <text v-if="!slots.title && props.title" class="wd-navbar__title-text" :style="titleTextStyle">{{ props.title }}</text>
        </view>

        <view
          v-if="slots.right || props.rightText"
          :id="rightId"
          ref="rightRef"
          class="wd-navbar__right"
          :style="rightStyle"
          @click="handleClickRight"
        >
          <slot name="right" />
          <!-- #ifdef MP-WEIXIN || MP-ALIPAY -->
          <NavbarSideSensor v-if="slots.right && measureTitle && titleGeometry" :width="titleGeometry.right" @resize="scheduleTitleMeasure" />
          <!-- #endif -->
          <text v-if="!slots.right && props.rightText" class="wd-navbar__text" :style="rightTextStyle">{{ props.rightText }}</text>
        </view>
      </view>
      <!-- 旧版半像素下边框用真实节点替代，避免伪元素。 -->
      <view v-if="props.bordered" class="wd-navbar__border" :style="borderStyle" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, useSlots, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import { createPublicResizeObserver } from '../wd-resize/observer'
// #ifdef MP-WEIXIN || MP-ALIPAY
import NavbarSideSensor from './side-sensor.vue'
// #endif
import WdIcon from '../wd-icon/wd-icon.vue'
import { navbarProps } from './types'
import { addUnit, styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { componentBackground, componentBoxSides, componentStyleToken } from '../../styles/theme'
import { useComponentTheme } from '../../styles/theme-role'
import { navbarTheme } from './theme.generated'
import { createNavbarId } from './id'
import {
  onNavbarWindowResize,
  readNavbarCapsule,
  readNavbarWindowInfo,
  resolveNavbarCenteredTitleWidth,
  resolveNavbarHeights,
  resolveNavbarMetrics,
  resolveNavbarRightInset
} from './device-info'
import { createNavbarMeasure, readNavbarRect } from './measure'

defineOptions({ name: 'wd-navbar', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(navbarProps)
const emit = defineEmits<{
  'click-left': []
  'click-right': []
}>()
const slots = useSlots()
// 插槽可由父级条件切换；同步存在状态，避免 computed 继续使用上一次布局。
const hasTitleSlot = ref(!!slots.title)
const hasLeftSlot = ref(!!slots.left)
const hasCapsuleSlot = ref(!!slots.capsule)
const hasRightSlot = ref(!!slots.right)
onBeforeUpdate(() => {
  hasTitleSlot.value = !!slots.title
  hasLeftSlot.value = !!slots.left
  hasCapsuleSlot.value = !!slots.capsule
  hasRightSlot.value = !!slots.right
})
const instance = getCurrentInstance()
const { tokens } = useGlobalConfig()
const theme = useComponentTheme(navbarTheme)

const barId = createNavbarId()
const leftId = barId + '-left'
const rightId = barId + '-right'
/** 沿用旧版折角返回图标；与带横杆的 arrow-left 区分。 */
const arrowIconName = 'left'
const windowInfo = ref(readNavbarWindowInfo())
const capsule = ref(readNavbarCapsule(windowInfo.value))
const placeholderHeight = ref<number | null>(null)
const leftRef = ref<unknown>(null)
const rightRef = ref<unknown>(null)
const titleGeometry = ref<{ bar: number; left: number; right: number } | null>(null)
const titleMeasureFailed = ref(false)

let disposed = false
let mounted = false
let measureScheduled = false
let titleMeasureScheduled = false
let titleMeasureVersion = 0
let pageVisible = true
let unsubscribeResize: (() => void) | undefined

/** 左侧箭头：尺寸与颜色最终落在 wd-icon 的根尺寸与字形上。 */
const arrowSize = computed(() => componentStyleToken(tokens.value, 'navbar-arrow-size', 'navbar.icon'))
const arrowColor = computed(() => componentStyleToken(tokens.value, 'navbar-color', 'navbar.icon'))
const metrics = computed(() => {
  const fallback = Number.parseFloat(tokens.value['navbar-height'])
  return resolveNavbarMetrics(windowInfo.value, capsule.value, fallback)
})
const heights = computed(() => resolveNavbarHeights(metrics.value, props.safeAreaInsetTop))
const rightInset = computed(() => resolveNavbarRightInset(windowInfo.value, capsule.value))
// 只有固定到页面顶部的条形才可能和微信系统胶囊重叠；滚动内容里的普通 Navbar 不避让。
const capsuleInset = computed(() => (props.fixed ? rightInset.value : 0))
const measureTitle = computed(() => capsuleInset.value > 0 && !hasTitleSlot.value)
const hasUnknownPendingLayout = computed(
  () => hasCapsuleSlot.value || hasLeftSlot.value || hasRightSlot.value || Boolean(props.customStyle?.trim() || props.customClass?.trim())
)
// 自定义标题插槽（如搜索框）始终走弹性流式布局；未知宽度的自定义侧栏插槽或自定义容器样式/类名在测量完成前以及任意测量失败时保守退回流式避让，默认全宽纯属性导航首帧直接按整栏居中。
const useTitleFlow = computed(
  () => capsuleInset.value > 0 && (hasTitleSlot.value || titleMeasureFailed.value || (hasUnknownPendingLayout.value && !titleGeometry.value))
)
const zIndex = computed(() => (props.zIndex !== undefined && Number.isFinite(props.zIndex) ? props.zIndex : Number(tokens.value['navbar-z-index'])))

/**
 * 占位跟随实际高度：测量成功前先用主题高度撑住，避免固定层切换时内容跳动；
 * fixed 或 placeholder 任一关闭时移除高度，不保留上次测量结果。
 */
const rootStyle = computed(() => {
  const style: Record<string, string> = { width: '100%' }
  if (!props.fixed) return styleToString(style)
  // 固定层与页面内容在 Demo 中是直接兄弟；外层也参与同层排序，不跨祖先靠大 z-index 抬升。
  style.position = 'relative'
  style['z-index'] = String(zIndex.value)
  if (props.placeholder) style.height = addUnit(placeholderHeight.value === null ? heights.value.totalHeight : placeholderHeight.value)
  return styleToString(style)
})

const barStyle = computed(() => {
  const style: Record<string, string> = {
    'box-sizing': 'border-box',
    width: '100%',
    height: addUnit(heights.value.totalHeight),
    'background-color': componentBackground(tokens.value, 'navbar-bg'),
    position: props.fixed ? 'fixed' : 'relative'
  }
  if (props.fixed) {
    style.top = '0px'
    style.left = '0px'
    // 固定态层级由 `.wd-navbar--fixed` 的单层消费承担；显式 zIndex 仍以行内具体值优先。
    if (props.zIndex !== undefined && Number.isFinite(props.zIndex)) style['z-index'] = String(zIndex.value)
    else Object.assign(style, theme.style('bar-z-index').value)
  }
  return styleToString(style) + props.customStyle
})

const statusStyle = computed(() => styleToString({ width: '100%', height: addUnit(heights.value.topInset), 'flex-shrink': '0' }))

const contentStyle = computed(() => {
  const style: Record<string, string> = {
    'box-sizing': 'border-box',
    position: 'relative',
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    width: '100%',
    flex: '1'
  }
  if (useTitleFlow.value) {
    style['padding-right'] = addUnit(capsuleInset.value)
  }
  return styleToString(style)
})

const sidePaddingStyle = computed(() =>
  styleToString({ ...componentBoxSides(componentStyleToken(tokens.value, 'navbar-left-padding', 'navbar.side'), 'padding') })
)

const sideBaseStyle = computed(() => {
  const style: Record<string, string> = {
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center'
  }
  if (useTitleFlow.value) {
    style.height = '100%'
    style['flex-shrink'] = '0'
  } else {
    style.position = 'absolute'
    style.top = '0px'
    style.bottom = '0px'
    style['z-index'] = '1'
  }
  return styleToString(style)
})

const leftDisabledStyle = computed(() => styleToString({ opacity: componentStyleToken(tokens.value, 'navbar-opacity-disabled', 'navbar.side') }))
const leftPosition = computed(() => (useTitleFlow.value ? '' : 'left:0px;'))
const leftPadding = computed(() => (useTitleFlow.value && !hasLeftSlot.value && !props.leftArrow && !props.leftText ? '' : sidePaddingStyle.value))
const leftStyle = computed(() => sideBaseStyle.value + leftPosition.value + leftPadding.value + (props.leftDisabled ? leftDisabledStyle.value : ''))
const capsuleStyle = computed(() => sideBaseStyle.value + leftPosition.value + sidePaddingStyle.value)
const rightStyle = computed(
  () =>
    sideBaseStyle.value +
    (useTitleFlow.value ? '' : `right:${addUnit(capsuleInset.value)};`) +
    sidePaddingStyle.value +
    (props.rightDisabled ? leftDisabledStyle.value : '')
)

/** 将具体长度令牌解析为非负 px 数值；无法静态解析时返回 0。 */
function parseNavbarPx(value: string | undefined, windowWidth: number): number {
  if (!value) return 0
  const trimmed = value.trim()
  const match = /^(-?\d+(?:\.\d+)?)(px|rpx|upx)?$/i.exec(trimmed)
  if (!match) return 0
  const amount = Number.parseFloat(match[1])
  if (!Number.isFinite(amount) || amount <= 0) return 0
  const unit = match[2]?.toLowerCase()
  if (unit === 'rpx' || unit === 'upx') return windowWidth > 0 ? (amount * windowWidth) / 750 : 0
  return amount
}

const WIDE_ASCII_RE = /[WM@%mw&#]/
const UPPER_ASCII_RE = /[A-Z]/

/** 测量前按字符类别保守估算纯文本占位，避免宽字形（如 W/M/@）在首帧覆盖居中标题。 */
function estimateNavbarTextWidth(text: string | undefined, fontSize: number): number {
  if (!text || !(fontSize > 0)) return 0
  let units = 0
  for (const ch of text) {
    if ((ch.codePointAt(0) ?? 0) > 0xff || WIDE_ASCII_RE.test(ch)) units += 1
    else if (UPPER_ASCII_RE.test(ch)) units += 0.75
    else units += 0.65
  }
  return Math.ceil(units * fontSize)
}

/** 首帧尚未拿到节点测量结果时，仅基于主题令牌估算已知纯属性侧栏（未知宽度自定义插槽已退回流式避让）。 */
const pendingSideWidths = computed(() => {
  const width = windowInfo.value?.windowWidth ?? 0
  const sides = componentBoxSides(componentStyleToken(tokens.value, 'navbar-left-padding', 'navbar.side'), 'padding')
  const sidePadding = parseNavbarPx(sides['padding-left'], width) + parseNavbarPx(sides['padding-right'], width)
  const descFontSize = parseNavbarPx(componentStyleToken(tokens.value, 'navbar-desc-font-size', 'navbar.side'), width)

  const left =
    props.leftArrow || props.leftText
      ? sidePadding + (props.leftArrow ? parseNavbarPx(arrowSize.value, width) : 0) + estimateNavbarTextWidth(props.leftText, descFontSize)
      : 0
  const right = props.rightText ? sidePadding + estimateNavbarTextWidth(props.rightText, descFontSize) : 0

  return { left, right }
})

const titleStyle = computed(() => {
  const style: Record<string, string> = {
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    width: '60%',
    height: '100%'
  }
  if (useTitleFlow.value) {
    // 自定义标题（例如搜索框）使用两侧之间的可用宽度，随子插槽宽度变化自动重新布局。
    style.width = '0px'
    style['flex-grow'] = '1'
    style['flex-shrink'] = '1'
    style['min-width'] = '0px'
    style.overflow = 'hidden'
  } else if (measureTitle.value) {
    const width = titleGeometry.value ? titleGeometry.value.bar : windowInfo.value?.windowWidth ?? 0
    const left = titleGeometry.value ? titleGeometry.value.left : pendingSideWidths.value.left
    const right = titleGeometry.value ? titleGeometry.value.right : pendingSideWidths.value.right
    if (width > 0) {
      style['max-width'] = addUnit(resolveNavbarCenteredTitleWidth(width, left, right, capsuleInset.value))
      style.overflow = 'hidden'
    }
  }
  return styleToString(style)
})

// 描述文字的字号与颜色由 `.wd-navbar__text` 的 SCSS 单层消费承担；行高仍随实测导航高度输出具体值。
const textStyle = computed(() =>
  styleToString({
    ...theme.style('desc-font-size').value,
    ...theme.style('desc-color').value,
    'line-height': addUnit(heights.value.navBarHeight)
  })
)

const rightTextStyle = textStyle
// 标题字号/字重/颜色由 `.wd-navbar__title-text` 的 SCSS 单层消费承担。
const titleTextStyle = computed(() =>
  styleToString({
    width: '100%',
    ...theme.style('title-font-size').value,
    ...theme.style('title-font-weight').value,
    ...theme.style('title-color').value,
    'line-height': addUnit(heights.value.navBarHeight),
    'text-align': 'center',
    'white-space': 'nowrap',
    overflow: 'hidden',
    'text-overflow': 'ellipsis'
  })
)

const borderStyle = computed(() =>
  styleToString({
    position: 'absolute',
    left: '0px',
    right: '0px',
    bottom: '0px',
    height: tokens.value['stroke-main'],
    'background-color': tokens.value['border-main']
  })
)

const measure = createNavbarMeasure((done) => {
  // 只查本实例的条节点；scope 使用公开的组件代理。
  readNavbarRect(instance?.proxy, barId, done)
})

// 按实际按钮宽度收紧标题的两侧，不移动导航栏或按钮。
const measureWidth = (id: string) => createNavbarMeasure((done) => readNavbarRect(instance?.proxy, id, done), 500, id === barId ? 'width' : 'side')
const barWidthMeasure = measureWidth(barId)
const leftWidthMeasure = measureWidth(leftId)
const rightWidthMeasure = measureWidth(rightId)

function cancelTitleMeasure() {
  titleMeasureVersion++
  barWidthMeasure.cancel()
  leftWidthMeasure.cancel()
  rightWidthMeasure.cancel()
}

function scheduleTitleMeasure() {
  if (disposed || !mounted || !pageVisible || !measureTitle.value || titleMeasureScheduled) return
  titleMeasureScheduled = true
  nextTick(async () => {
    titleMeasureScheduled = false
    if (disposed || !pageVisible || !measureTitle.value) return
    const version = ++titleMeasureVersion
    const hasLeft = !!(slots.capsule || slots.left || props.leftArrow || props.leftText)
    const hasRight = !!(slots.right || props.rightText)
    const [bar, left, right] = await Promise.all([
      barWidthMeasure.measure(),
      hasLeft ? leftWidthMeasure.measure() : 0,
      hasRight ? rightWidthMeasure.measure() : 0
    ])
    if (disposed || !pageVisible || !measureTitle.value || version !== titleMeasureVersion) return
    if (bar === null || left === null || right === null) {
      titleGeometry.value = null
      titleMeasureFailed.value = true
      return
    }
    titleMeasureFailed.value = false
    const old = titleGeometry.value
    if (!old || bar !== old.bar || left !== old.left || right !== old.right) titleGeometry.value = { bar, left, right }
  })
}

function updateDeviceInfo() {
  const oldWindowWidth = windowInfo.value?.windowWidth
  windowInfo.value = readNavbarWindowInfo()
  if (oldWindowWidth !== windowInfo.value?.windowWidth) {
    titleGeometry.value = null
    titleMeasureFailed.value = false
  }
  capsule.value = readNavbarCapsule(windowInfo.value)
}

function scheduleMeasure() {
  scheduleTitleMeasure()
  if (disposed || !props.fixed || !props.placeholder || measureScheduled) return
  measureScheduled = true
  nextTick(() => {
    measureScheduled = false
    if (disposed || !props.fixed || !props.placeholder) return
    void runMeasure()
  })
}

async function runMeasure() {
  const height = await measure.measure()
  if (disposed || height === null) return
  // 测量期间属性可能已关闭；迟到结果不再写入占位。
  if (!props.fixed || !props.placeholder) return
  placeholderHeight.value = height
}

watch([capsuleInset, hasTitleSlot, hasCapsuleSlot, hasLeftSlot, hasRightSlot, () => props.customStyle, () => props.customClass], () => {
  cancelTitleMeasure()
  titleGeometry.value = null
  titleMeasureFailed.value = false
  scheduleTitleMeasure()
})

// 侧栏内部的图片加载或子组件自行更新不一定会触发 Navbar 的 onUpdated。
watch(
  [measureTitle, leftRef, rightRef],
  ([enabled, left, right], _, onCleanup) => {
    if (!enabled) return
    const leftObserver = left ? createPublicResizeObserver(left, scheduleTitleMeasure, leftId) : null
    const rightObserver = right ? createPublicResizeObserver(right, scheduleTitleMeasure, rightId) : null
    onCleanup(() => {
      leftObserver?.disconnect()
      rightObserver?.disconnect()
    })
  },
  { flush: 'post' }
)

watch([() => props.fixed, () => props.placeholder], ([fixed, placeholder]) => {
  placeholderHeight.value = null
  if (fixed && placeholder) {
    scheduleMeasure()
    return
  }
  measure.cancel()
})

// safeArea / 主题令牌 / customStyle 都可能改变实际高度，统一在下一帧重测。
watch([heights, () => props.customStyle], () => {
  if (props.fixed && props.placeholder) scheduleMeasure()
})

onMounted(() => {
  mounted = true
  updateDeviceInfo()
  scheduleMeasure()
  unsubscribeResize = onNavbarWindowResize(() => {
    updateDeviceInfo()
    scheduleMeasure()
  })
})

// 插槽尺寸、输入框等布局变化后补测；同一轮更新只排队一次。
onUpdated(() => {
  if (mounted) scheduleMeasure()
})

onShow(() => {
  pageVisible = true
  updateDeviceInfo()
  scheduleMeasure()
})

onHide(() => {
  pageVisible = false
  cancelTitleMeasure()
  measure.cancel()
})

onBeforeUnmount(() => {
  disposed = true
  measure.dispose()
  barWidthMeasure.dispose()
  leftWidthMeasure.dispose()
  rightWidthMeasure.dispose()
  unsubscribeResize?.()
  unsubscribeResize = undefined
})

/** 处理左侧点击事件；禁用时不发事件，也不处理 capsule 内部事件。 */
function handleClickLeft() {
  if (!props.leftDisabled) emit('click-left')
}

/** 处理右侧点击事件。 */
function handleClickRight() {
  if (!props.rightDisabled) emit('click-right')
}
</script>

<style lang="scss">
@use './index.scss';
</style>

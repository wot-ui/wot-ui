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
        <view v-if="slots.capsule" class="wd-navbar__capsule" :style="capsuleStyle">
          <slot name="capsule" />
        </view>
        <view v-else-if="slots.left" class="wd-navbar__left" :style="leftStyle" @click="handleClickLeft">
          <slot name="left" />
        </view>
        <view v-else class="wd-navbar__left" :style="leftStyle" @click="handleClickLeft">
          <wd-icon v-if="props.leftArrow" :name="arrowIconName" :size="arrowSize" :color="arrowColor" />
          <text v-if="props.leftText" class="wd-navbar__text" :style="textStyle">{{ props.leftText }}</text>
        </view>

        <view class="wd-navbar__title" :style="titleStyle">
          <slot name="title" />
          <text v-if="!slots.title && props.title" class="wd-navbar__title-text" :style="titleTextStyle">{{ props.title }}</text>
        </view>

        <view v-if="slots.right || props.rightText" class="wd-navbar__right" :style="rightStyle" @click="handleClickRight">
          <slot name="right" />
          <text v-if="!slots.right && props.rightText" class="wd-navbar__text" :style="rightTextStyle">{{ props.rightText }}</text>
        </view>
      </view>
      <!-- 旧版半像素下边框用真实节点替代，避免伪元素。 -->
      <view v-if="props.bordered" class="wd-navbar__border" :style="borderStyle" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useSlots, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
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
const instance = getCurrentInstance()
const { tokens } = useGlobalConfig()
const theme = useComponentTheme(navbarTheme)

const barId = createNavbarId()
/** 沿用旧版折角返回图标；与带横杆的 arrow-left 区分。 */
const arrowIconName = 'left'
const windowInfo = ref(readNavbarWindowInfo())
const capsule = ref(readNavbarCapsule(windowInfo.value))
const placeholderHeight = ref<number | null>(null)

let disposed = false
let mounted = false
let measureScheduled = false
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
  // 微信系统胶囊占用右侧区域时，标题在剩余可用宽度内居中，避让右侧按钮与胶囊。
  if (capsuleInset.value > 0) style['padding-right'] = addUnit(capsuleInset.value)
  return styleToString(style)
})

const sidePaddingStyle = computed(() =>
  styleToString({ ...componentBoxSides(componentStyleToken(tokens.value, 'navbar-left-padding', 'navbar.side'), 'padding') })
)

const sideBaseStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0px',
    bottom: '0px',
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center'
  })
)

const leftDisabledStyle = computed(() => styleToString({ opacity: componentStyleToken(tokens.value, 'navbar-opacity-disabled', 'navbar.side') }))
const leftStyle = computed(() => sideBaseStyle.value + 'left:0px;' + sidePaddingStyle.value + (props.leftDisabled ? leftDisabledStyle.value : ''))
const capsuleStyle = computed(() => sideBaseStyle.value + 'left:0px;' + sidePaddingStyle.value)
const rightStyle = computed(
  () => sideBaseStyle.value + `right:${addUnit(capsuleInset.value)};` + sidePaddingStyle.value + (props.rightDisabled ? leftDisabledStyle.value : '')
)

const titleStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    width: '60%',
    height: '100%'
  })
)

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

function updateDeviceInfo() {
  windowInfo.value = readNavbarWindowInfo()
  capsule.value = readNavbarCapsule(windowInfo.value)
}

function scheduleMeasure() {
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
  if (props.fixed && props.placeholder) scheduleMeasure()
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
  updateDeviceInfo()
  scheduleMeasure()
})

onHide(() => {
  measure.cancel()
})

onBeforeUnmount(() => {
  disposed = true
  measure.dispose()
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

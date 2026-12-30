<template>
  <view :class="['wd-resize', props.customClass]" :style="rootStyle">
    <!-- 插槽脱离文档流，root 只负责占位；容器保持内容自适应，收缩时仍能被重新测量。 -->
    <view :id="containerId" ref="containerRef" :class="['wd-resize__container', props.customContainerClass]" :style="minimumStyle">
      <slot />
      <!-- 微信和支付宝小程序使用局部滚动传感器监听插槽布局变化。 -->
      <!-- #ifdef MP-WEIXIN || MP-ALIPAY -->
      <scroll-view
        class="wd-resize__sensor wd-resize__sensor--expand-vertical"
        :style="sensorStyle"
        direction="vertical"
        :scroll-top="expandScrollTop"
        @scroll="handleExpandVerticalScroll"
      >
        <view class="wd-resize__sensor-content wd-resize__sensor-content--expand" />
      </scroll-view>
      <scroll-view
        class="wd-resize__sensor wd-resize__sensor--expand-horizontal"
        :style="sensorStyle"
        direction="horizontal"
        :scroll-left="expandScrollLeft"
        @scroll="handleExpandHorizontalScroll"
      >
        <view class="wd-resize__sensor-content wd-resize__sensor-content--expand" />
      </scroll-view>
      <scroll-view
        class="wd-resize__sensor wd-resize__sensor--shrink-vertical"
        :style="sensorStyle"
        direction="vertical"
        :scroll-top="shrinkScrollTop"
        @scroll="handleShrinkVerticalScroll"
      >
        <view class="wd-resize__sensor-content wd-resize__sensor-content--shrink" />
      </scroll-view>
      <scroll-view
        class="wd-resize__sensor wd-resize__sensor--shrink-horizontal"
        :style="sensorStyle"
        direction="horizontal"
        :scroll-left="shrinkScrollLeft"
        @scroll="handleShrinkHorizontalScroll"
      >
        <view class="wd-resize__sensor-content wd-resize__sensor-content--shrink" />
      </scroll-view>
      <!-- #endif -->
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import { resizeProps, type ResizeRect } from './types'
import { createResizeId } from './id'
import { createResizeMonitor, readResizeRect, resolveResizeEmission, type ResizeMonitor } from './measure'
import { createPublicResizeObserver, type PublicResizeObserver } from './observer'
import {
  hasResizeSensorPlan,
  isResizeSensorScrollActionable,
  resolveResizeSensorPlan,
  type ResizeSensorAxis,
  type ResizeSensorPlan,
  type ResizeScrollDetail
} from './sensor'
import { RESIZE_OBSERVER_RETRIES, RESIZE_OBSERVER_RETRY_DELAY } from './local-tokens'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebResizeTheme } from '../../styles/generated/theme-web-resize.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'

defineOptions({ name: 'wd-resize', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(resizeProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebResizeTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebResizeTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const minimumStyle = computed(() => `min-width:${tokens.value['resize-container-min-size']};min-height:${tokens.value['resize-container-min-size']};`)
const sensorStyle = computed(() => `z-index:${tokens.value['resize-wrapper-z-index']};`)
const emit = defineEmits<{
  resize: [rect: ResizeRect]
}>()

const instance = getCurrentInstance()
const scope = instance?.proxy
const containerRef = ref<unknown>(null)
const containerId = createResizeId()

/** 平台分支标记：小程序使用传感器，App / Web 使用 observer。 */
let scrollSensorsEnabled = false
// #ifdef MP-WEIXIN || MP-ALIPAY
scrollSensorsEnabled = true
// #endif

const rootWidth = ref(0)
const rootHeight = ref(0)
const hasMeasured = ref(false)

/**
 * root 只保留占位尺寸；首次测量前不写 0px，避免空内容阶段把容器可用宽度压成 0。
 * customStyle 始终拼接在最后，保留用户覆盖优先级。
 */
const rootStyle = computed(() => {
  if (!hasMeasured.value) return minimumStyle.value + props.customStyle
  const style: Record<string, string> = {
    width: `${rootWidth.value}px`,
    height: `${rootHeight.value}px`
  }
  return `${minimumStyle.value}${styleToString(style)}${props.customStyle}`
})

/** 小程序传感器滚动位置；只在测量成功后按矩形布防。 */
const expandScrollTop = ref(0)
const expandScrollLeft = ref(0)
const shrinkScrollTop = ref(0)
const shrinkScrollLeft = ref(0)

let sensorPlan: ResizeSensorPlan | null = null
let previousSensorPlan: ResizeSensorPlan | null = null

let mounted = false
let visible = true
let disposed = false
let lastRect: ResizeRect | null = null
let observer: PublicResizeObserver | null = null
let observerTimer: ReturnType<typeof setTimeout> | undefined
let observerAttempts = 0

function handleMeasure(rect: ResizeRect) {
  const emission = resolveResizeEmission(lastRect, rect)
  // 位置单独变化也要更新 latest，后续尺寸事件的坐标必须是当时有效矩形。
  lastRect = emission.rect
  hasMeasured.value = true
  rootWidth.value = rect.width
  rootHeight.value = rect.height
  armSensors(rect)
  if (!emission.emit) return
  emit('resize', {
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    right: rect.right,
    height: rect.height,
    width: rect.width
  })
}

const monitor: ResizeMonitor = createResizeMonitor({
  read: (done) => readResizeRect(scope, containerId, done),
  onMeasure: handleMeasure
})

/**
 * 首次/观察/传感器/页面恢复统一入口。
 * 测量中的重复触发交给 monitor 合并成一次后续测量，不能直接丢弃：
 * 在途查询可能捕获的是变化前布局，丢弃会漏掉这次尺寸变化。
 */
function requestMeasurement() {
  if (disposed) return
  void monitor.request()
}

function handleObserverNotify() {
  if (!mounted || disposed || !visible) return
  requestMeasurement()
}

/**
 * App 优先公开 UniResizeObserver，Web 使用公开 ResizeObserver；
 * 小程序传感器分支不创建 observer，改由局部传感器驱动。
 */
function setupObserver() {
  if (scrollSensorsEnabled || observer || !mounted || disposed || !visible) return
  const created = createPublicResizeObserver(containerRef.value, handleObserverNotify, containerId)
  if (created) {
    observer = created
    return
  }
  if (observerAttempts >= RESIZE_OBSERVER_RETRIES) return
  observerAttempts++
  observerTimer = setTimeout(() => {
    observerTimer = undefined
    setupObserver()
  }, RESIZE_OBSERVER_RETRY_DELAY)
}

/** 页面恢复时重新给 observer 创建次数一次机会，避免首次挂载时 ref 尚未就绪后一直不再尝试。 */
function retryObserverSetup() {
  if (observerTimer !== undefined) {
    clearTimeout(observerTimer)
    observerTimer = undefined
  }
  observerAttempts = 0
  setupObserver()
}

function clearObserver() {
  if (observerTimer !== undefined) {
    clearTimeout(observerTimer)
    observerTimer = undefined
  }
  observerAttempts = 0
  observer?.disconnect()
  observer = null
}

function armSensors(rect: ResizeRect) {
  if (!scrollSensorsEnabled) return
  const plan = resolveResizeSensorPlan(rect.width, rect.height)
  // 微信还会报告上次布防的位置；支付宝收缩回原尺寸时该位置也是有效变化。
  // #ifdef MP-WEIXIN
  previousSensorPlan = sensorPlan
  // #endif
  sensorPlan = plan
  expandScrollTop.value = plan.expandTop
  expandScrollLeft.value = plan.expandLeft
  shrinkScrollTop.value = plan.shrinkTop
  shrinkScrollLeft.value = plan.shrinkLeft
}

function clearSensors() {
  sensorPlan = null
  previousSensorPlan = null
}

function handleSensorScroll(axis: ResizeSensorAxis, event: unknown) {
  if (!scrollSensorsEnabled || !visible || disposed) return
  if (!hasResizeSensorPlan(sensorPlan)) return
  const source = event as { detail?: ResizeScrollDetail } | null | undefined
  const detail = source?.detail ?? (source as ResizeScrollDetail | null | undefined)
  if (!isResizeSensorScrollActionable(axis, detail, sensorPlan, previousSensorPlan)) return
  requestMeasurement()
}

function handleExpandVerticalScroll(event: unknown) {
  handleSensorScroll('expand-vertical', event)
}

function handleExpandHorizontalScroll(event: unknown) {
  handleSensorScroll('expand-horizontal', event)
}

function handleShrinkVerticalScroll(event: unknown) {
  handleSensorScroll('shrink-vertical', event)
}

function handleShrinkHorizontalScroll(event: unknown) {
  handleSensorScroll('shrink-horizontal', event)
}

onMounted(() => {
  mounted = true
  nextTick(() => {
    if (!mounted || disposed) return
    setupObserver()
    requestMeasurement()
  })
})

onShow(() => {
  if (!mounted || disposed) return
  visible = true
  retryObserverSetup()
  requestMeasurement()
})

onHide(() => {
  visible = false
  monitor.cancel()
  clearObserver()
  clearSensors()
})

onBeforeUnmount(() => {
  mounted = false
  disposed = true
  monitor.dispose()
  clearObserver()
  clearSensors()
  lastRect = null
})
</script>

<style lang="scss">
@use './index.scss';
</style>

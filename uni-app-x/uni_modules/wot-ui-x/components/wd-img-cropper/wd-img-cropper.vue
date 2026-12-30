<template>
  <view v-if="props.modelValue" :class="['wd-img-cropper', props.customClass]" :style="rootStyle">
    <!-- 离屏导出画布：App 的位图随布局尺寸生成，CSS 尺寸按 期望像素 / DPR 设置；置于舞台后方。 -->
    <canvas :id="canvasId" :key="canvasKey" class="wd-img-cropper__canvas" :style="canvasStyle" @ready="handleCanvasReady" />
    <!-- 触摸舞台：图片与裁剪框都在这一层，事件统一由这一层接收。 -->
    <view
      class="wd-img-cropper__wrapper"
      :style="wrapperStyle"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
      @touchcancel="handleTouchCancel"
    >
      <image
        v-if="props.imgSrc"
        class="wd-img-cropper__img"
        :src="props.imgSrc"
        mode="scaleToFill"
        :lazy-load="false"
        :style="imageStyle"
        @load="handleImgLoaded"
        @error="handleImgLoadError"
      />
      <!-- 展示在用户面前的裁剪框 -->
      <view class="wd-img-cropper__cut" :style="cutLayerStyle">
        <!-- 上方阴影块 -->
        <view class="wd-img-cropper__overlay" :class="overlayHighlightClass" :style="topOverlayStyle"></view>
        <view class="wd-img-cropper__cut-middle" :style="middleStyle">
          <!-- 左侧阴影块 -->
          <view class="wd-img-cropper__overlay" :class="overlayHighlightClass" :style="leftOverlayStyle"></view>
          <!-- 裁剪框 -->
          <view class="wd-img-cropper__cut-body" :style="cutBodyStyle">
            <!-- 裁剪框外边框（真实 view 代替旧版 ::before） -->
            <view class="wd-img-cropper__cut-border" :style="cutBorderStyle"></view>
            <!-- 内部网格线：1/3、2/3 共四条，代替旧版伪元素 -->
            <view class="wd-img-cropper__grid-line wd-img-cropper__grid-line--vertical" :style="gridVerticalOneStyle"></view>
            <view class="wd-img-cropper__grid-line wd-img-cropper__grid-line--vertical" :style="gridVerticalTwoStyle"></view>
            <view class="wd-img-cropper__grid-line wd-img-cropper__grid-line--horizontal" :style="gridHorizontalOneStyle"></view>
            <view class="wd-img-cropper__grid-line wd-img-cropper__grid-line--horizontal" :style="gridHorizontalTwoStyle"></view>
            <!-- 裁剪窗体四个对角 -->
            <view class="wd-img-cropper__corner" :style="cornerStyle('left-top')"></view>
            <view class="wd-img-cropper__corner" :style="cornerStyle('left-bottom')"></view>
            <view class="wd-img-cropper__corner" :style="cornerStyle('right-top')"></view>
            <view class="wd-img-cropper__corner" :style="cornerStyle('right-bottom')"></view>
          </view>
          <!-- 右侧阴影块 -->
          <view class="wd-img-cropper__overlay" :class="overlayHighlightClass" :style="rightOverlayStyle"></view>
        </view>
        <!-- 底部阴影块 -->
        <view class="wd-img-cropper__overlay" :class="overlayHighlightClass" :style="bottomOverlayStyle"></view>
      </view>
    </view>
    <!-- 下方按钮 -->
    <view class="wd-img-cropper__footer" :style="footerStyle">
      <view v-if="!props.disabledRotate" class="wd-img-cropper__rotate" @click="handleRotate">
        <wd-icon name="refresh" :size="iconSize" :color="iconColor" />
      </view>
      <view class="wd-img-cropper__footer-btn" :style="footerButtonStyle">
        <!--
          旧版取消按钮是 wd-button(type=info, variant=text) 并 deep 设置白色文字。
          x 的 wd-button 文本颜色来自内部 inline 令牌（button-info-color=$text-main），
          在黑色遮罩上不可见且 wd-button 没有 color 属性；白名单不能改 wd-button，
          因此用同尺寸的真实可点击 text 承载取消，行为仍是 cancel + update:modelValue。
        -->
        <view class="wd-img-cropper__cancel" @click="handleCancel">
          <text class="wd-img-cropper__cancel-text" :style="cancelButtonStyle">{{ cancelText }}</text>
        </view>
        <wd-button size="large" :text="confirmText" @click="handleConfirm" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
// #ifdef MP-ALIPAY
import { deliverAlipayCanvasFile, resolveAlipayCanvasImageSource } from '../../adapters/canvas-export'
import { assertImageInfo, readImageInfo } from './export'
// #endif
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdButton from '../wd-button/wd-button.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebImgCropperTheme } from '../../styles/generated/theme-web-img-cropper.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { imgCropperTheme } from './theme.generated'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
import { styleToString } from '../../common/props'
import { imgCropperProps, type ImgCropperErrorPayload, type ImgCropperExpose, type ImgCropperLoadError, type ImgCropperResult } from './types'
import {
  ANIMATION_DURATION,
  TOP_PERCENT,
  clampTransform,
  computeCutRect,
  computeImageBox,
  coverScale,
  isCompatibleRatio,
  isCutValid,
  normalizeAngle,
  resolveExportPixels,
  resolveExportTransform,
  type CutRect,
  type Size
} from './geometry'
import {
  acquireImgCropperCanvas,
  createImgCropperCanvasId,
  ImgCropperCanvasError,
  type ImgCropperCanvasImage,
  type ImgCropperCanvasSurface
} from './canvas'
import {
  createWeixinImageFile,
  deliverImageDataUrl,
  detectImageExportTarget,
  ImgCropperExportError,
  normalizeFileType,
  normalizeQuality,
  resolveExpectedImage,
  resolveMimeType,
  type ImgCropperDeliveredImage
} from './export'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('img-cropper')

defineOptions({ name: 'wd-img-cropper', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(imgCropperProps)
const emit = defineEmits<{
  imgloaded: [event: unknown]
  imgloaderror: [error: ImgCropperLoadError]
  cancel: []
  confirm: [result: ImgCropperResult]
  'update:modelValue': [value: boolean]
  /** x 专属：导出/加载失败（旧版只有成功回调，失败时静默关闭）。 */
  error: [payload: ImgCropperErrorPayload]
}>()

const instance = getCurrentInstance()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebImgCropperTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebImgCropperTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(imgCropperTheme, themeTokens)

function toZIndex(value: string, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}
const zIndex = computed(() => toZIndex(themeTokens.value['img-cropper-z-index'], 1))
const cutZIndex = computed(() => toZIndex(themeTokens.value['img-cropper-cut-z-index'], 9))
const imgZIndex = computed(() => toZIndex(themeTokens.value['img-cropper-img-z-index'], 2))
const footerZIndex = computed(() => toZIndex(themeTokens.value['img-cropper-footer-z-index'], 10))

const cancelText = computed(() => props.cancelButtonText || translate('cancel'))
const confirmText = computed(() => props.confirmButtonText || translate('confirm'))

const canvasId = ref(createImgCropperCanvasId())
// #ifdef MP-ALIPAY
let canvasReady = false
let finishReadyWait: ((ready: boolean) => void) | undefined
// #endif
/** 导出参数变化时重建离屏画布：App 的位图跟随布局尺寸，复用旧节点会保留旧位图。 */
const canvasKey = ref(0)

// #region 视口与裁剪框
interface CropperMetrics {
  windowWidth: number
  windowHeight: number
  pixelRatio: number
  safeAreaBottom: number
}

interface MetricsInfo {
  windowWidth?: number
  windowHeight?: number
  pixelRatio?: number
  safeArea?: { bottom?: number }
  safeAreaInsets?: { bottom?: number }
}

interface MetricsUniApi {
  getWindowInfo?: () => MetricsInfo | undefined
  getSystemInfoSync?: () => MetricsInfo | undefined
}

/** 读取视口、DPR 与底部安全区；缺失时回退 0/1，不让 NaN 进入布局。 */
function readMetrics(): CropperMetrics {
  const api = uni as unknown as MetricsUniApi
  const info = callSafely(() => api.getWindowInfo?.()) ?? callSafely(() => api.getSystemInfoSync?.()) ?? {}
  const windowWidth = toPositiveNumber(info.windowWidth) ?? 0
  const windowHeight = toPositiveNumber(info.windowHeight) ?? 0
  const pixelRatio = toPositiveNumber(info.pixelRatio) ?? 1
  const safeAreaBottom = readSafeAreaBottom(info, windowHeight)
  return { windowWidth, windowHeight, pixelRatio, safeAreaBottom }
}

function readSafeAreaBottom(info: MetricsInfo, windowHeight: number): number {
  const inset = info.safeAreaInsets?.bottom
  if (typeof inset === 'number' && Number.isFinite(inset) && inset >= 0) return inset
  const bottom = info.safeArea?.bottom
  if (typeof bottom === 'number' && Number.isFinite(bottom) && windowHeight > 0) {
    return Math.max(0, windowHeight - bottom)
  }
  return 0
}

function callSafely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}

function toPositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

const metrics = ref<CropperMetrics>(readMetrics())
const cut = ref<CutRect>(computeCutRect(metrics.value.windowWidth, metrics.value.windowHeight, props.aspectRatio))
// #endregion

// #region 图片变换状态
const box = ref<Size>({ width: 0, height: 0 })
const imgScale = ref<number>(1)
const imgAngle = ref<number>(0)
const imgLeft = ref<number>(metrics.value.windowWidth / 2)
const imgTop = ref<number>((metrics.value.windowHeight / 2) * TOP_PERCENT)
/** 图片自然尺寸就绪（布局可绘制）后才显示图片，避免加载瞬间按原始尺寸闪烁。 */
const layoutReady = ref<boolean>(false)
// #endregion

// #region 动画
const isAnimation = ref<boolean>(false)
let animationTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => isAnimation.value,
  (value) => {
    if (animationTimer) {
      clearTimeout(animationTimer)
      animationTimer = null
    }
    if (!value) return
    animationTimer = setTimeout(() => {
      animationTimer = null
      isAnimation.value = false
    }, ANIMATION_DURATION)
  }
)

/** 切换图片过渡动画状态；兼容 `{ value }` 形式（旧版 expose 契约）。 */
function revertIsAnimation(animation: boolean | { value: boolean }) {
  if (typeof animation === 'boolean') {
    isAnimation.value = animation
    return
  }
  if (animation && typeof animation === 'object') isAnimation.value = animation.value === true
}
// #endregion

// #region 触摸手势
const moving = ref<boolean>(false)
type GestureMode = 'none' | 'pan' | 'pinch'

interface GestureState {
  mode: GestureMode
  startX: number
  startY: number
  originLeft: number
  originTop: number
  startDistance: number
  startScale: number
}

function emptyGesture(): GestureState {
  return { mode: 'none', startX: 0, startY: 0, originLeft: 0, originTop: 0, startDistance: 0, startScale: 1 }
}

let gesture: GestureState = emptyGesture()

interface TouchPoint {
  x: number
  y: number
}

/** 只读取 client 坐标；根节点固定在 (0,0) 且铺满视口，client 坐标即舞台局部坐标。 */
function readTouchPoints(event: unknown): TouchPoint[] {
  const source = event as { touches?: ArrayLike<{ clientX?: unknown; clientY?: unknown }> } | null
  const list = source?.touches
  if (!list || typeof list.length !== 'number') return []
  const points: TouchPoint[] = []
  for (let index = 0; index < list.length; index++) {
    const clientX = Number(list[index]?.clientX)
    const clientY = Number(list[index]?.clientY)
    if (Number.isFinite(clientX) && Number.isFinite(clientY)) points.push({ x: clientX, y: clientY })
  }
  return points
}

function distanceOf(a: TouchPoint, b: TouchPoint): number {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2))
}

function beginPan(point: TouchPoint) {
  gesture = {
    mode: 'pan',
    startX: point.x,
    startY: point.y,
    originLeft: imgLeft.value,
    originTop: imgTop.value,
    startDistance: 0,
    startScale: imgScale.value
  }
}

function beginPinch(points: TouchPoint[]) {
  gesture = {
    mode: 'pinch',
    startX: 0,
    startY: 0,
    originLeft: imgLeft.value,
    originTop: imgTop.value,
    startDistance: Math.max(distanceOf(points[0], points[1]), 1),
    startScale: imgScale.value
  }
}

/** 统一夹取缩放与位置：保证图片覆盖裁剪框，且不超过 maxScale。 */
function applyTransform(scale: number, left: number, top: number) {
  if (!(box.value.width > 0 && box.value.height > 0) || !isCutValid(cut.value)) {
    imgScale.value = Number.isFinite(scale) ? scale : 1
    imgLeft.value = left
    imgTop.value = top
    return
  }
  const clamped = clampTransform({
    box: box.value,
    angle: imgAngle.value,
    scale,
    left,
    top,
    cut: cut.value,
    maxScale: props.maxScale
  })
  imgScale.value = clamped.scale
  imgLeft.value = clamped.left
  imgTop.value = clamped.top
}

function endGesture() {
  gesture = emptyGesture()
  moving.value = false
}

/** 触摸事件默认行为处理：阻止页面在裁剪层下方滚动。原生端不支持时忽略。 */
function preventTouch(event: unknown) {
  const source = event as { cancelable?: boolean; stopPropagation?: () => void; preventDefault?: () => void } | null
  try {
    source?.stopPropagation?.()
  } catch {
    // 原生端事件对象可能不支持 stopPropagation。
  }
  try {
    if (source?.cancelable !== false) source?.preventDefault?.()
  } catch {
    // iOS App 的 preventDefault 标记为不支持，保持默认行为即可。
  }
}

function handleTouchStart(event: unknown) {
  const points = readTouchPoints(event)
  moving.value = true
  if (points.length >= 2) beginPinch(points)
  else if (points.length === 1) beginPan(points[0])
  else endGesture()
}

function handleTouchMove(event: unknown) {
  preventTouch(event)
  const points = readTouchPoints(event)
  if (points.length === 0) return

  if (points.length >= 2) {
    // 从单指切到双指：以当前两指距离为起点，避免第一帧跳变。
    if (gesture.mode !== 'pinch') beginPinch(points)
    const distance = Math.max(distanceOf(points[0], points[1]), 1)
    const nextScale = gesture.startScale * (distance / gesture.startDistance)
    applyTransform(nextScale, imgLeft.value, imgTop.value)
    return
  }

  // 从双指切回单指：以抬起后剩余手指的位置重新锚定，避免位置跳变。
  if (gesture.mode !== 'pan') beginPan(points[0])
  applyTransform(imgScale.value, gesture.originLeft + (points[0].x - gesture.startX), gesture.originTop + (points[0].y - gesture.startY))
}

function handleTouchEnd(event: unknown) {
  const remaining = readTouchPoints(event)
  if (remaining.length >= 2) {
    beginPinch(remaining)
    return
  }
  if (remaining.length === 1) {
    beginPan(remaining[0])
    return
  }
  endGesture()
}

/** 旧版没有 touchcancel：这里按“结束当前手势”处理，不清除图片状态。 */
function handleTouchCancel() {
  endGesture()
}
// #endregion

// #region 样式
const rootBackground = computed(() => componentBackground(themeTokens.value, 'img-cropper-bg'))
const rootStyle = computed(() => {
  // App 动态挂载的 fixed 节点不能依赖 vw/vh 建立布局，使用同一份裁剪视口尺寸。
  const style = `width:${metrics.value.windowWidth}px;height:${metrics.value.windowHeight}px;z-index:${zIndex.value};background-color:${rootBackground.value};`
  return props.customStyle ? `${style}${props.customStyle}` : style
})
const wrapperStyle = computed(() => styleToString(theme.style('wrapper-bg').value))
/** 拖动中挂载高亮遮罩修饰类，未启用 CSS 的落点仍由内联具体值承担。 */
const overlayHighlightClass = computed(() => (moving.value ? theme.class('overlay-bg-highlight').value : ''))

function overlayStyle(extra: string): string {
  const background = styleToString({
    ...theme.style('overlay-bg').value,
    ...(moving.value ? theme.style('overlay-bg-highlight').value : {})
  })
  return `${background}transition:background ${themeTokens.value['img-cropper-overlay-transition-duration']};${extra}`
}

const topOverlayStyle = computed(() => overlayStyle(`height:${Math.max(cut.value.top, 0)}px;`))
const middleStyle = computed(() => `height:${Math.max(cut.value.height, 0)}px;`)
const leftOverlayStyle = computed(() => overlayStyle(`width:${Math.max(cut.value.left, 0)}px;height:${Math.max(cut.value.height, 0)}px;`))
const rightOverlayStyle = computed(() =>
  overlayStyle(`width:${Math.max(metrics.value.windowWidth - cut.value.left - cut.value.width, 0)}px;height:${Math.max(cut.value.height, 0)}px;`)
)
const bottomOverlayStyle = computed(() => overlayStyle(`height:${Math.max(metrics.value.windowHeight - cut.value.top - cut.value.height, 0)}px;`))
const cutLayerStyle = computed(() => `z-index:${cutZIndex.value};`)
const cutBodyStyle = computed(() => `width:${Math.max(cut.value.width, 0)}px;height:${Math.max(cut.value.height, 0)}px;`)
const cutBorderStyle = computed(
  () => `border:1px solid ${componentStyleToken(themeTokens.value, 'img-cropper-cut-border-color', 'img-cropper.cut')};`
)

function gridStyle(axis: 'vertical' | 'horizontal', offset: number): string {
  return styleToString({
    [axis === 'vertical' ? 'left' : 'top']: `${offset}px`,
    ...theme.style('gridline-color').value
  })
}

const gridVerticalOneStyle = computed(() => gridStyle('vertical', cut.value.width / 3))
const gridVerticalTwoStyle = computed(() => gridStyle('vertical', (cut.value.width * 2) / 3))
const gridHorizontalOneStyle = computed(() => gridStyle('horizontal', cut.value.height / 3))
const gridHorizontalTwoStyle = computed(() => gridStyle('horizontal', (cut.value.height * 2) / 3))

type CornerPosition = 'left-top' | 'left-bottom' | 'right-top' | 'right-bottom'

/** 四个角用单个 view 的两条边框表达 L 形；旧版用两个伪元素，原生端不支持。 */
function cornerStyle(position: CornerPosition): string {
  // 角标长度落在 .wd-img-cropper__corner；描边宽度与颜色仍是颜色片段，随位置拼成 border 简写。
  const thickness = componentStyleToken(themeTokens.value, 'img-cropper-corner-size', 'img-cropper.corner')
  const color = componentStyleToken(themeTokens.value, 'img-cropper-corner-color', 'img-cropper.corner')
  const size = styleToString({
    ...theme.style('corner-width').value,
    ...theme.style('corner-height').value
  })
  const horizontal = position.startsWith('left') ? 'left:0;' : 'right:0;'
  const vertical = position.endsWith('top') ? 'top:0;' : 'bottom:0;'
  const borders =
    position === 'left-top'
      ? `border-top:${thickness} solid ${color};border-left:${thickness} solid ${color};`
      : position === 'left-bottom'
      ? `border-bottom:${thickness} solid ${color};border-left:${thickness} solid ${color};`
      : position === 'right-top'
      ? `border-top:${thickness} solid ${color};border-right:${thickness} solid ${color};`
      : `border-bottom:${thickness} solid ${color};border-right:${thickness} solid ${color};`
  return `${size}${horizontal}${vertical}${borders}`
}

const imageStyle = computed(() => {
  if (!layoutReady.value || !(box.value.width > 0 && box.value.height > 0)) {
    return 'width:100%;height:100%;opacity:0;'
  }
  const translateX = imgLeft.value - box.value.width / 2
  const translateY = imgTop.value - box.value.height / 2
  const duration = isAnimation.value ? ANIMATION_DURATION : 0
  return (
    `width:${box.value.width}px;height:${box.value.height}px;opacity:1;z-index:${imgZIndex.value};` +
    `transform:translate(${translateX}px, ${translateY}px) scale(${imgScale.value}) rotate(${imgAngle.value}deg);` +
    `transition-duration:${duration}ms;`
  )
})

const footerStyle = computed(() => {
  const padding = themeTokens.value['img-cropper-footer-padding']
  // 底部安全区（iPhone 手势条等）增加到既有内边距上，避免按钮被系统区域遮挡。
  const bottom = `${parsePadding(padding) + metrics.value.safeAreaBottom}px`
  return `z-index:${footerZIndex.value};padding:${padding} ${padding} ${bottom} ${padding};`
})

function parsePadding(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}
const footerButtonStyle = computed(() => styleToString(theme.style('footer-btn-margin').value))
const cancelButtonStyle = computed(() =>
  styleToString({
    ...theme.style('cancel-color').value,
    ...theme.style('cancel-font-size').value
  })
)
/** 旋转图标：尺寸与颜色最终落在 wd-icon 的根尺寸与字形上。 */
const iconSize = computed(() => componentStyleToken(themeTokens.value, 'img-cropper-icon-size', 'img-cropper.icon'))
const iconColor = computed(() => componentStyleToken(themeTokens.value, 'img-cropper-icon-color', 'img-cropper.icon'))

const exportPixels = computed(() => resolveExportPixels(cut.value, props.exportScale))
/** App 位图 = CSS 尺寸 × DPR，因此 CSS 先除以 DPR；Web/微信用 prepare 再精确设定位图。 */
const canvasStyle = computed(() => {
  const pixels = exportPixels.value
  const ratio = metrics.value.pixelRatio > 0 ? metrics.value.pixelRatio : 1
  return `width:${roundCss(pixels.width / ratio)}px;height:${roundCss(pixels.height / ratio)}px;`
})

function roundCss(value: number): number {
  return Math.round(value * 1000) / 1000
}
// #endregion

// #region 加载与生命周期
/** canvas 可绘制的图片来源：优先 getImageInfo 返回的本地路径。 */
const sourcePath = ref<string>('')
let surface: ImgCropperCanvasSurface | null = null
let acquiring: Promise<ImgCropperCanvasSurface | null> | null = null
let surfaceGeneration = 0
let cachedImage: { src: string; surface: ImgCropperCanvasSurface; image: ImgCropperCanvasImage } | null = null
let lifecycle = 0
let loadToken = 0
/** 图片来源/裁剪比例版本：导出中途换图或改比例时让本次导出失效并清理未交付文件。 */
let contentVersion = 0
let destroyed = false
let exporting = false

usePageScrollLock(() => props.modelValue)

/** 关闭/重开、卸载、换图时让晚到的异步回调失效。 */
function isSessionStale(token: number): boolean {
  return destroyed || token !== lifecycle
}

function readNaturalFromEvent(event: unknown): Size | null {
  const detail = (event as { detail?: { width?: unknown; height?: unknown } } | null)?.detail
  const width = toPositiveNumber(detail?.width)
  const height = toPositiveNumber(detail?.height)
  return width && height ? { width, height } : null
}

interface ImageInfoUniApi {
  getImageInfo?: (options: {
    src: string
    success?: (result: { width?: number; height?: number; path?: string }) => void
    fail?: (error: { errMsg?: string } | undefined) => void
  }) => void
}

/** getImageInfo 的尺寸与可直接给 canvas 使用的本地路径（网络图会返回缓存文件）。 */
interface ImageInfoResult {
  size: Size
  path: string
}

const IMAGE_INFO_TIMEOUT = 10000

/** 读取原图尺寸与可绘制路径；超时、失败或缺少 API 都明确 reject。 */
function getImageInfo(src: string): Promise<ImageInfoResult> {
  return new Promise<ImageInfoResult>((resolve, reject) => {
    const api = uni as unknown as ImageInfoUniApi
    if (typeof api.getImageInfo !== 'function') {
      reject(new Error('当前平台没有 uni.getImageInfo'))
      return
    }
    let settled = false
    const timer = setTimeout(() => {
      finish(new Error('getImageInfo 超时'))
    }, IMAGE_INFO_TIMEOUT)
    const finish = (error: Error | null, info?: ImageInfoResult) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(info as ImageInfoResult)
    }
    try {
      api.getImageInfo({
        src,
        success: (result) => {
          const width = toPositiveNumber(result?.width)
          const height = toPositiveNumber(result?.height)
          const path = typeof result?.path === 'string' && result.path.length > 0 ? result.path : src
          if (width && height) finish(null, { size: { width, height }, path })
          else finish(new Error('getImageInfo 未返回有效尺寸'))
        },
        fail: (error) => finish(new Error(error?.errMsg || 'getImageInfo 失败'))
      })
    } catch (error) {
      finish(error instanceof Error ? error : new Error(String(error)))
    }
  })
}

/** 按自然尺寸计算布局盒子并回到初始位置（旧版 loadImg → computeImgSize → resetImg 的语义）。 */
function applyNaturalSize(natural: Size, token: number) {
  if (isSessionStale(token)) return
  if (!(natural.width > 0 && natural.height > 0)) return
  const nextBox = computeImageBox(natural, cut.value, props.imgWidth, props.imgHeight, metrics.value.windowWidth, metrics.value.windowHeight)
  if (!(nextBox.width > 0 && nextBox.height > 0)) return
  box.value = nextBox
  // 旧版 computeImgSize 后立即 resetImg：初始缩放为 1，盒子已按裁剪框做锁边。
  imgScale.value = 1
  imgAngle.value = 0
  imgLeft.value = metrics.value.windowWidth / 2
  imgTop.value = (metrics.value.windowHeight / 2) * TOP_PERCENT
  layoutReady.value = true
}

function resetImg() {
  const nextMetrics = readMetrics()
  metrics.value = nextMetrics
  imgScale.value = 1
  imgAngle.value = 0
  imgLeft.value = nextMetrics.windowWidth / 2
  imgTop.value = (nextMetrics.windowHeight / 2) * TOP_PERCENT
}

/**
 * 打开/换图时用 getImageInfo 提前拿到尺寸（旧版路径），同时保留 image @load 兜底：
 * 任一先到即完成布局，后到的旧请求由 loadToken 丢弃。
 */
function startImageLoad(src: string) {
  if (!src) return
  const token = ++loadToken
  void getImageInfo(src)
    .then((info) => {
      if (isSessionStale(lifecycle) || token !== loadToken || props.imgSrc !== src) return
      // 网络图在 App/微信会返回本地缓存路径；canvas createImage 优先用它，避免跨域/远程限制。
      sourcePath.value = info.path
      if (!layoutReady.value) applyNaturalSize(info.size, lifecycle)
    })
    .catch(() => {
      if (isSessionStale(lifecycle) || token !== loadToken || props.imgSrc !== src) return
      if (!layoutReady.value) emit('imgloaderror', { src })
    })
}

function handleImgLoaded(event: unknown) {
  emit('imgloaded', event)
  if (!sourcePath.value) sourcePath.value = props.imgSrc
  if (layoutReady.value) return
  const natural = readNaturalFromEvent(event)
  if (natural) applyNaturalSize(natural, lifecycle)
}

function handleImgLoadError(event: unknown) {
  layoutReady.value = false
  emit('imgloaderror', event)
}

/** 关闭会话：失效所有晚到回调、释放画布与缓存图片。 */
function closeSession() {
  lifecycle++
  loadToken++
  exporting = false
  moving.value = false
  gesture = emptyGesture()
  layoutReady.value = false
  sourcePath.value = ''
  if (animationTimer) {
    clearTimeout(animationTimer)
    animationTimer = null
  }
  isAnimation.value = false
  // #ifdef MP-ALIPAY
  canvasReady = false
  finishReadyWait?.(false)
  // #endif
  disposeSurface()
  resetImg()
}

/**
 * 打开会话：刷新视口/裁剪框，重置状态并重新拉取原图尺寸。
 * 每次打开都换 session token，快速关闭重开时旧回调不会串到新会话。
 */
function openSession() {
  if (destroyed) return
  lifecycle++
  loadToken++
  exporting = false
  moving.value = false
  gesture = emptyGesture()
  layoutReady.value = false
  box.value = { width: 0, height: 0 }
  imgScale.value = 1
  imgAngle.value = 0
  const nextMetrics = readMetrics()
  metrics.value = nextMetrics
  imgLeft.value = nextMetrics.windowWidth / 2
  imgTop.value = (nextMetrics.windowHeight / 2) * TOP_PERCENT
  cut.value = computeCutRect(nextMetrics.windowWidth, nextMetrics.windowHeight, props.aspectRatio)
  // #ifdef MP-ALIPAY
  canvasId.value = createImgCropperCanvasId()
  // #endif
  disposeSurface()
  sourcePath.value = props.imgSrc
  if (props.imgSrc) startImageLoad(props.imgSrc)
  // 旧版在打开时 initCanvas：提前取上下文，首次确认无需等待节点就绪。
  void nextTick(() => {
    if (!destroyed && props.modelValue) void ensureSurface(lifecycle)
  })
}

function disposeSurface() {
  surfaceGeneration++
  acquiring = null
  cachedImage = null
  if (surface) {
    surface.dispose()
    surface = null
  }
}

/** 重建离屏画布：释放旧上下文并让模板重新创建节点。 */
function recreateCanvas() {
  // #ifdef MP-ALIPAY
  // 2D 节点在 prepare 时可直接调整位图。保留同一已 ready 的宿主节点。
  if (detectImageExportTarget() === 'alipay-temp-file') return
  // #endif
  disposeSurface()
  canvasKey.value++
  void nextTick(() => {
    if (!destroyed && props.modelValue && props.imgSrc) void ensureSurface(lifecycle)
  })
}

/** 获取（或复用）当前会话的画布；节点未就绪时重试一次 nextTick，失败明确返回 null。 */
async function ensureSurface(token: number): Promise<ImgCropperCanvasSurface | null> {
  if (isSessionStale(token)) return null
  if (surface && !surface.disposed) return surface
  // #ifdef MP-ALIPAY
  if (!canvasReady && detectImageExportTarget() === 'alipay-temp-file') return null
  // #endif
  if (acquiring) return acquiring

  const generation = surfaceGeneration
  const stale = () => isSessionStale(token) || generation !== surfaceGeneration
  const request = (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const created = await acquireImgCropperCanvas({
          id: canvasId.value,
          component: instance?.proxy,
          timeout: 1000,
          isCancelled: stale
        })
        if (stale()) {
          created.dispose()
          return null
        }
        surface = created
        return created
      } catch {
        if (stale()) return null
        await nextTick()
      }
    }
    return null
  })()

  acquiring = request
  try {
    return await request
  } finally {
    if (acquiring === request) acquiring = null
  }
}

function handleCanvasReady() {
  if (!props.modelValue || destroyed) return
  // #ifdef MP-ALIPAY
  canvasReady = true
  finishReadyWait?.(true)
  // #endif
  void ensureSurface(lifecycle)
}

/** 导出用图片对象按“画布会话 + src”缓存；画布重建或换图后重新加载。 */
async function loadExportImage(canvas: ImgCropperCanvasSurface, token: number): Promise<ImgCropperCanvasImage> {
  const src = sourcePath.value || props.imgSrc
  if (cachedImage && cachedImage.surface === canvas && cachedImage.src === src) return Promise.resolve(cachedImage.image)
  let imageSrc = src
  // #ifdef MP-ALIPAY
  if (detectImageExportTarget() === 'alipay-temp-file') {
    imageSrc = await resolveAlipayCanvasImageSource(props.imgSrc || src)
    if (isSessionStale(token)) throw new ImgCropperCanvasError('disposed', '画布已关闭')
  }
  // #endif
  return canvas.loadImage(imageSrc).then((image) => {
    if (!isSessionStale(token) && surface === canvas) cachedImage = { src, surface: canvas, image }
    return image
  })
}

/** 把可见图上的同一变换画到导出画布；save/restore 防止多次导出累计旋转。 */
function drawCrop(canvas: ImgCropperCanvasSurface, image: ImgCropperCanvasImage, fileType: 'png' | 'jpg', expected: Size) {
  const target = cut.value
  const prepared = canvas.prepare(target.width, target.height, expected.width, expected.height)
  if (!isCompatibleRatio({ width: prepared.pixelWidth, height: prepared.pixelHeight }, expected)) {
    throw new ImgCropperExportError(
      'size-mismatch',
      `Canvas 位图比例 ${prepared.pixelWidth}x${prepared.pixelHeight} 与导出比例 ${expected.width}x${expected.height} 不一致`
    )
  }
  const context = canvas.context
  context.save()
  context.clearRect(0, 0, target.width, target.height)
  if (fileType === 'jpg') {
    // JPEG 没有透明通道：先铺白，避免平台把透明区域编码成黑色。
    context.fillStyle = '#FFFFFF'
    context.fillRect(0, 0, target.width, target.height)
  }
  const transform = resolveExportTransform({ scale: imgScale.value, left: imgLeft.value, top: imgTop.value }, box.value, imgAngle.value, target)
  context.translate(transform.centerX, transform.centerY)
  context.rotate(transform.angleRad)
  context.drawImage(image, -transform.drawWidth / 2, -transform.drawHeight / 2, transform.drawWidth, transform.drawHeight)
  context.restore()
  context.draw?.()
}

function toErrorPayload(error: unknown): ImgCropperErrorPayload {
  if (error instanceof ImgCropperCanvasError) {
    return { stage: 'export', code: error.code, message: error.message }
  }
  if (error instanceof ImgCropperExportError) {
    return { stage: 'export', code: error.code, message: error.message }
  }
  const message = error instanceof Error ? error.message : String(error)
  return { stage: 'export', code: 'export-failed', message }
}

function close() {
  emit('update:modelValue', false)
}

/**
 * 确认裁剪：旧版在 `canvasToTempFilePath` 的 complete 里关闭，失败也关闭但不触发 confirm。
 * 这里保持一致；导出进行中重复点击直接忽略，避免并发写同一画布。
 */
async function handleConfirm() {
  if (exporting || destroyed) return
  if (!props.imgSrc) return

  const token = lifecycle
  const version = contentVersion
  const cancelled = () => isSessionStale(token) || version !== contentVersion
  exporting = true
  try {
    if (!isCutValid(cut.value)) {
      throw new ImgCropperExportError('invalid-cut', '裁剪框尺寸无效，无法导出')
    }
    if (!layoutReady.value) {
      // 换图/首次加载尚未拿到原图尺寸时导出会用到旧盒子或 0 尺寸，明确失败而不是导出错图。
      throw new ImgCropperExportError('image-not-ready', '图片尺寸尚未就绪，无法导出')
    }
    const fileType = normalizeFileType(props.fileType)
    const quality = normalizeQuality(props.quality)
    const expectedImage = resolveExpectedImage(cut.value, props.exportScale, fileType)
    const expected = { width: expectedImage.width, height: expectedImage.height }

    // #ifdef MP-ALIPAY
    if (!canvasReady && detectImageExportTarget() === 'alipay-temp-file') {
      const ready = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => finishReadyWait?.(false), 1000)
        finishReadyWait = (value) => {
          clearTimeout(timer)
          finishReadyWait = undefined
          resolve(value)
        }
      })
      if (cancelled()) return
      if (!ready) throw new ImgCropperCanvasError('canvas-unavailable', '等待支付宝 Canvas ready 超时')
    }
    // #endif
    const canvas = await ensureSurface(token)
    if (cancelled()) return
    if (!canvas) throw new ImgCropperCanvasError('canvas-unavailable', 'Canvas 未就绪，无法导出')

    const image = await loadExportImage(canvas, token)
    if (cancelled()) return

    const target = detectImageExportTarget()
    let delivered: ImgCropperDeliveredImage
    if (target === 'weixin-temp-file') {
      drawCrop(canvas, image, fileType, expected)
      delivered = await createWeixinImageFile({
        canvas: canvas.element,
        canvasId: canvasId.value,
        component: instance?.proxy,
        destWidth: expected.width,
        destHeight: expected.height,
        fileType,
        quality,
        expected: expectedImage,
        isCancelled: cancelled
      })
      // #ifdef MP-ALIPAY
    } else if (target === 'alipay-temp-file') {
      drawCrop(canvas, image, fileType, expected)
      delivered = await deliverAlipayCanvasFile(
        canvas.element,
        canvasId.value,
        { destWidth: expected.width, destHeight: expected.height, fileType, quality },
        cancelled,
        (data) => assertImageInfo(readImageInfo(data), expectedImage)
      )
      // #endif
    } else if (target === 'data-url' || target === 'app-file') {
      drawCrop(canvas, image, fileType, expected)
      const element = canvas.element
      if (typeof element.toDataURL !== 'function') {
        throw new ImgCropperExportError('unsupported', '当前平台 Canvas 不支持 toDataURL')
      }
      let dataUrl = ''
      try {
        dataUrl = element.toDataURL(resolveMimeType(fileType), quality)
      } catch (cause) {
        throw new ImgCropperExportError('invalid-image', 'Canvas toDataURL 调用失败（可能是跨域图片）', cause)
      }
      if (typeof dataUrl !== 'string' || dataUrl.length === 0) {
        throw new ImgCropperExportError('empty-image', 'Canvas 导出返回空结果')
      }
      delivered = await deliverImageDataUrl(dataUrl, {
        fileType,
        expected: expectedImage,
        isCancelled: cancelled
      })
    } else {
      throw new ImgCropperExportError('unsupported', `当前平台不支持图片导出：${target}`)
    }

    if (cancelled()) return
    emit('confirm', {
      tempFilePath: delivered.value,
      width: delivered.info.width,
      height: delivered.info.height
    })
  } catch (error) {
    if (cancelled()) return
    emit('error', toErrorPayload(error))
  } finally {
    if (!isSessionStale(token)) {
      exporting = false
      close()
    }
  }
}

function handleCancel() {
  emit('cancel')
  emit('update:modelValue', false)
}

function handleRotate() {
  setRotate(imgAngle.value - 90)
}

/**
 * 旋转图片（旧版语义）：
 * - `0`、非法值或 disabledRotate 时不处理；
 * - 非 90 倍数取整到最近的 90 度（旧版 watch）；
 * - 旋转后按覆盖比例重算缩放并夹住位置。
 */
function setRotate(angle: number) {
  if (!angle || props.disabledRotate) return
  revertIsAnimation(true)
  const normalized = normalizeAngle(angle)
  imgAngle.value = normalized
  applyTransform(coverScale(box.value, normalized, cut.value), imgLeft.value, imgTop.value)
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) openSession()
    else closeSession()
  },
  { immediate: true }
)

watch(
  () => props.imgSrc,
  (src) => {
    contentVersion++
    loadToken++
    layoutReady.value = false
    cachedImage = null
    sourcePath.value = src
    if (!props.modelValue || !src) return
    startImageLoad(src)
  }
)

watch(
  () => props.aspectRatio,
  () => {
    if (!props.modelValue) return
    contentVersion++
    cut.value = computeCutRect(metrics.value.windowWidth, metrics.value.windowHeight, props.aspectRatio)
    layoutReady.value = false
    box.value = { width: 0, height: 0 }
    recreateCanvas()
    if (props.imgSrc) startImageLoad(props.imgSrc)
  }
)

/** exportScale 改变会改变期望位图；App 只读位图必须靠重建节点跟随新的 CSS 尺寸。 */
watch(
  () => props.exportScale,
  () => {
    if (props.modelValue) recreateCanvas()
  }
)

onMounted(() => {
  if (props.modelValue) void ensureSurface(lifecycle)
})

onBeforeUnmount(() => {
  destroyed = true
  // #ifdef MP-ALIPAY
  finishReadyWait?.(false)
  // #endif
  lifecycle++
  loadToken++
  exporting = false
  if (animationTimer) {
    clearTimeout(animationTimer)
    animationTimer = null
  }
  disposeSurface()
})

defineExpose<ImgCropperExpose>({
  revertIsAnimation,
  resetImg,
  setRotate
})
</script>

<style lang="scss">
@use './index.scss';
</style>

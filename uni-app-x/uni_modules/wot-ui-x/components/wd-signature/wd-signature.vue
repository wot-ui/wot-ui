<template>
  <view :class="['wd-signature', props.customClass]" :style="rootStyle">
    <view class="wd-signature__content" :style="contentStyle">
      <!-- 旧版 `canvas-id` 属于旧小程序规范；x 使用 W3C 2D canvas 的 `id` 取上下文。 -->
      <canvas
        :id="canvasId"
        :disable-scroll="props.disableScroll"
        class="wd-signature__content-canvas"
        :style="canvasStyle"
        @ready="handleCanvasReady"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="handleTouchEnd"
        @touchcancel="handleTouchCancel"
      />
    </view>
    <!-- App 位图随布局尺寸生成；独立导出画布承载 exportScale，避免改动可交互画布。 -->
    <canvas v-if="exportCanvasVisible" :id="exportCanvasId" :style="exportCanvasStyle" />
    <view class="wd-signature__footer" :style="footerStyle">
      <!-- 作用域插槽参数与旧版一致；插槽存在时整块默认操作区被替换。 -->
      <slot
        name="footer"
        :clear="clear"
        :confirm="confirmSignature"
        :currentStep="currentStep"
        :revoke="revoke"
        :restore="restore"
        :canUndo="lines.length > 0"
        :canRedo="redoLines.length > 0"
        :historyList="lines"
      >
        <view class="wd-signature__footer-items">
          <wd-button
            v-for="(action, index) in footerActions"
            :key="action.key"
            size="small"
            :variant="action.variant"
            :disabled="action.disabled"
            :text="action.text"
            :custom-style="index === 0 ? '' : buttonGapStyle"
            @click="action.run"
          />
        </view>
      </slot>
    </view>
  </view>
</template>

<script setup lang="ts">
// #ifdef MP-ALIPAY
import { deliverAlipayCanvasFile } from '../../adapters/canvas-export'
// #endif
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import WdButton from '../wd-button/wd-button.vue'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSignatureTheme } from '../../styles/generated/theme-web-signature.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { signatureTheme } from './theme.generated'
import {
  signatureProps,
  type Line,
  type Point,
  type SignatureExpose,
  type SignatureFileType,
  type SignatureResult,
  type SignatureTouchRotation
} from './types'
import {
  calculateLineWidth,
  computeSpeed,
  distanceBetween,
  drawDot,
  drawPressureSegment,
  drawStraightSegment,
  getDefaultLineWidth,
  isTransparentColor,
  normalizeColor,
  paintSignature,
  resolveCurveControls,
  type PressureOptions
} from './draw'
import { acquireSignatureCanvas, createSignatureCanvasId, readSignaturePixelRatio, type SignatureCanvas } from './canvas'
import {
  assertSignatureImage,
  createWeixinSignatureFile,
  // #ifdef APP-ANDROID
  deliverAndroidSignatureJpeg,
  // #endif
  deliverSignatureDataUrl,
  detectSignatureExportTarget,
  normalizeSignatureExportScale,
  normalizeSignatureQuality,
  parseSignatureDataUrl,
  readSignatureImageInfo,
  resolvePixelSize,
  resolveResultSize,
  resolveSignatureMimeType,
  SignatureExportError,
  type SignatureExpectedImage,
  type SignatureExportTarget
} from './export'
import { mapClientToCanvas, readCanvasLocalTouch, readTouchClient, type SignatureRect } from './touch'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('signature')

defineOptions({ name: 'wd-signature', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(signatureProps)
const emit = defineEmits<{
  start: [event: unknown]
  end: [event: unknown]
  signing: [event: unknown]
  confirm: [result: SignatureResult]
  clear: []
}>()

const instance = getCurrentInstance()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSignatureTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSignatureTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(signatureTheme, themeTokens)

const canvasId = createSignatureCanvasId()
const exportCanvasId = createSignatureCanvasId()
const exportCanvasVisible = ref(false)
const exportCanvasStyle = ref('')
const canvasStyle = computed(() => `width:${resolveWidthStyle()};height:${resolveHeightStyle()};`)
const rootStyle = computed(() => props.customStyle)
// 圆角、边框与页脚间距由 `.wd-signature__content`/`.wd-signature__footer` 的 SCSS 单层消费承担；
// 未启用 CSS 的边框需要转换组合串中的 4 位和 8 位十六进制颜色。
// 页脚相邻按钮的左边距落在 wd-button 的 custom-style 上，没有组件类落点，保持具体值。
const borderFallback = computed(() =>
  themeTokens.value['signature-border'].replace(/#([0-9a-f]{8}|[0-9a-f]{4})\b/gi, (match) => normalizeColor(match, match))
)
const contentStyle = computed(
  () =>
    `background-color:${componentBackground(themeTokens.value, 'signature-bg')};${styleToString({
      ...theme.style('radius').value,
      ...theme.style('border', { fallback: borderFallback.value }).value
    })}`
)
const footerStyle = computed(() => styleToString(theme.style('footer-margin-top').value))
/** 页脚相邻按钮的左边距（wd-button custom-style 终点）。 */
const buttonGapStyle = computed(
  () => `margin-left:${componentStyleToken(themeTokens.value, 'signature-button-margin-left', 'signature.footer-button')};`
)

const lines = ref<Line[]>([])
const redoLines = ref<Line[]>([])
const currentLine = ref<Line | null>(null)
const currentStep = ref(0)

let surface: SignatureCanvas | null = null
let destroyed = false
let mounted = false
let initializing = false
let rerunInitialize = false
let rerunForce = false
let lifecycle = 0
let initializeRequest = 0
let rect: SignatureRect | null = null
let logicalWidth = 0
let logicalHeight = 0
let dpr = 1
let drawing = false
let touchActive = false
let resizeSubscribed = false
let exportChain: Promise<void> = Promise.resolve()
let pendingStart: { event: unknown; clientX: number; clientY: number; t: number } | null = null
let pendingMove: { event: unknown; clientX: number; clientY: number; t: number } | null = null

/** 数字或 `Npx` 字符串转为正数；百分比/非法值返回 null，需要实测矩形。 */
function toPxNumber(value: string | number | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text) return null
  if (/^\d+(\.\d+)?$/.test(text)) {
    const parsed = Number(text)
    return parsed > 0 ? parsed : null
  }
  if (/^\d+(\.\d+)?px$/i.test(text)) {
    const parsed = parseFloat(text)
    return parsed > 0 ? parsed : null
  }
  return null
}

const explicitWidth = computed(() => toPxNumber(props.width))
const explicitHeight = computed(() => toPxNumber(props.height))

function resolveWidthStyle(): string {
  return explicitWidth.value === null && (props.width === undefined || props.width === null || props.width === '')
    ? '100%'
    : addUnit(props.width as string | number)
}

function resolveHeightStyle(): string {
  return explicitHeight.value === null && (props.height === undefined || props.height === null || props.height === '')
    ? '150px'
    : addUnit(props.height as string | number)
}

function pressureOptions(): PressureOptions {
  return {
    pressure: props.pressure === true,
    lineWidth: props.lineWidth,
    minWidth: props.minWidth,
    maxWidth: props.maxWidth,
    minSpeed: props.minSpeed
  }
}

function resolvedText(value: string | undefined, key: string): string {
  return typeof value === 'string' && value.length > 0 ? value : translate(key)
}

const footerActions = computed(() => {
  const actions: { key: string; text: string; variant: 'base' | 'plain'; disabled: boolean; run: () => void }[] = []
  if (props.enableHistory) {
    actions.push({
      key: 'revoke',
      text: resolvedText(props.revokeText, 'revokeText'),
      variant: 'plain',
      disabled: lines.value.length <= 0,
      run: revoke
    })
    actions.push({
      key: 'restore',
      text: resolvedText(props.restoreText, 'restoreText'),
      variant: 'plain',
      disabled: redoLines.value.length <= 0,
      run: restore
    })
  }
  actions.push({ key: 'clear', text: resolvedText(props.clearText, 'clearText'), variant: 'plain', disabled: false, run: clear })
  actions.push({ key: 'confirm', text: resolvedText(props.confirmText, 'confirmText'), variant: 'base', disabled: false, run: confirmSignature })
  return actions
})

/** 当前可用的逻辑尺寸；优先实测矩形，其次显式宽高。 */
function currentLogicalSize(): { width: number; height: number } {
  return {
    width: logicalWidth || explicitWidth.value || rect?.width || 0,
    height: logicalHeight || explicitHeight.value || rect?.height || 0
  }
}

function isRotated(): boolean {
  const angle = props.touchRotation?.angle
  return typeof angle === 'number' && Number.isFinite(angle) && angle % 360 !== 0
}

function toRect(value: unknown): SignatureRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  const rectValue: SignatureRect = {
    left: Number(source.left),
    top: Number(source.top),
    width: Number(source.width),
    height: Number(source.height)
  }
  return Number.isFinite(rectValue.left) && Number.isFinite(rectValue.top) && rectValue.width > 0 && rectValue.height > 0 ? rectValue : null
}

/** 只查询本实例内部 node id；超时或平台不可用时明确返回 null，不长期 pending。 */
function measureCanvas(timeout = 500): Promise<SignatureRect | null> {
  return new Promise<SignatureRect | null>((resolve) => {
    let settled = false
    const finish = (value: SignatureRect | null) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const timer = setTimeout(() => finish(null), timeout)
    try {
      const query = instance?.proxy ? uni.createSelectorQuery().in(instance.proxy) : uni.createSelectorQuery()
      query.select('#' + canvasId).boundingClientRect()
      query.exec((values: unknown[]) => finish(toRect(Array.isArray(values) ? values[0] : null)))
    } catch {
      finish(null)
    }
  })
}

/**
 * 初始化/重测：同一时间只允许一次；失败或超时在本轮结束，@ready、props 变更或 init() 可重试。
 * 晚到回调通过 lifecycle / initializeRequest 判定失效并 dispose。
 */
function initialize(force = false): void {
  if (destroyed || !mounted) return
  if (!force && surface && !surface.disposed && logicalWidth > 0 && logicalHeight > 0) return
  if (initializing) {
    rerunInitialize = true
    rerunForce = rerunForce || force
    return
  }

  initializing = true
  const token = lifecycle
  const request = ++initializeRequest
  void (async () => {
    try {
      await refreshMetrics(token, force)
      if (destroyed || token !== lifecycle) return
      if (!surface || surface.disposed) {
        const created = await acquireSignatureCanvas({
          id: canvasId,
          component: instance?.proxy,
          timeout: 1000,
          isCancelled: () => destroyed || token !== lifecycle
        })
        if (destroyed || token !== lifecycle) {
          created.dispose()
          return
        }
        surface = created
      }
      if (destroyed || token !== lifecycle) return
      repaint()
    } catch {
      // 节点未就绪、上下文失败或超时都到此结束；不向渲染流程抛出，也不保留 pending Promise。
    } finally {
      if (token === lifecycle && request === initializeRequest) {
        initializing = false
        if (rerunInitialize && !destroyed) {
          const nextForce = rerunForce
          rerunInitialize = false
          rerunForce = false
          initialize(nextForce)
        }
      }
    }
  })()
}

/** 更新实测矩形、逻辑尺寸与 DPR；强制或尺寸依赖百分比时重新测量。 */
async function refreshMetrics(token: number, force: boolean): Promise<void> {
  const needsMeasure = force || !rect || explicitWidth.value === null || explicitHeight.value === null
  if (needsMeasure) {
    const measured = await measureCanvas()
    if (destroyed || token !== lifecycle) return
    rect = measured
  }
  if (explicitWidth.value !== null && explicitHeight.value !== null) {
    logicalWidth = explicitWidth.value
    logicalHeight = explicitHeight.value
  } else if (rect) {
    logicalWidth = explicitWidth.value ?? rect.width
    logicalHeight = explicitHeight.value ?? rect.height
  } else {
    logicalWidth = explicitWidth.value ?? 0
    logicalHeight = explicitHeight.value ?? 0
  }
  dpr = readSignaturePixelRatio()
}

/** 按最新逻辑尺寸与 DPR 重设位图并整块重绘（含历史笔迹与当前笔迹）。 */
function repaint(): void {
  if (!surface || surface.disposed || destroyed) return
  if (!(logicalWidth > 0 && logicalHeight > 0)) return
  surface.prepare(logicalWidth, logicalHeight, dpr)
  paint()
}

/** 只重绘画布内容，沿用当前位图与变换；用于撤销/恢复/清屏/背景变更。 */
function paint(jpegBackground = false): void {
  if (!surface || surface.disposed || destroyed) return
  if (!(logicalWidth > 0 && logicalHeight > 0)) return
  paintSignature(surface.context, {
    width: logicalWidth,
    height: logicalHeight,
    backgroundColor: props.backgroundColor,
    lines: lines.value,
    currentLine: currentLine.value,
    jpegBackground
  })
  surface.context.draw?.()
}

function handleCanvasReady(): void {
  if (destroyed || !mounted) return
  if (!surface || surface.disposed) initialize(false)
}

function snapshotLine(line: Line): Line {
  return {
    points: line.points.map((point) => ({ ...point })),
    color: line.color,
    width: line.width,
    backgroundColor: line.backgroundColor,
    isPressure: line.isPressure
  }
}

/** 旧版在 touchend/touchcancel 之外的触摸事件里也调用 preventDefault；iOS 不支持时忽略。 */
function preventTouch(event: unknown): void {
  if (!props.disableScroll) return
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

function mapTouch(clientX: number, clientY: number, event?: unknown): { x: number; y: number } | null {
  const local = !isRotated() ? readCanvasLocalTouch(event) : null
  if (local) return local
  const size = currentLogicalSize()
  return mapClientToCanvas({
    clientX,
    clientY,
    rect,
    width: size.width,
    height: size.height,
    rotation: props.touchRotation as SignatureTouchRotation | undefined
  })
}

function beginStroke(point: { x: number; y: number }, event: unknown, timestamp = Date.now()): void {
  if (destroyed || props.disabled) return
  const options = pressureOptions()
  drawing = true
  currentLine.value = {
    points: [{ x: point.x, y: point.y, t: timestamp }],
    color: props.penColor || '#000',
    width: getDefaultLineWidth(options),
    backgroundColor: props.backgroundColor,
    isPressure: options.pressure
  }
  // 新笔清空重做记录（旧版契约）。
  redoLines.value = []
  emit('start', event)
}

function addPoint(point: { x: number; y: number }, event: unknown, timestamp = Date.now()): void {
  const line = currentLine.value
  if (!line || destroyed || props.disabled) return
  const points = line.points
  const previous = points[points.length - 1]
  if (previous.t === timestamp || (previous.x === point.x && previous.y === point.y)) return

  const next: Point = { x: point.x, y: point.y, t: timestamp }
  next.distance = distanceBetween(previous, next)
  next.speed = computeSpeed(previous, next)

  if (line.isPressure) {
    next.lineWidth = calculateLineWidth(next.speed, pressureOptions())
    // 线宽变化率限制：单点最大变化 20%，保持旧版笔锋手感。
    if (points.length >= 2) {
      const secondPrevious = points[points.length - 2]
      if (secondPrevious.lineWidth && next.lineWidth) {
        const rate = (next.lineWidth - secondPrevious.lineWidth) / secondPrevious.lineWidth
        const maxRate = 0.2
        if (Math.abs(rate) > maxRate) {
          const per = rate > 0 ? maxRate : -maxRate
          next.lineWidth = secondPrevious.lineWidth * (1 + per)
        }
      }
    }
  }

  points.push(next)

  if (line.isPressure) {
    const controls = resolveCurveControls(previous, next, props.minSpeed || 1.5)
    next.lastX1 = controls.lastX1
    next.lastY1 = controls.lastY1
    next.lastX2 = controls.lastX2
    next.lastY2 = controls.lastY2
    if (typeof previous.lastX1 !== 'number') next.isFirstPoint = true
  }

  // 上下文可能仍在异步初始化：先记录点位与参数，待初始化完成后由整块重绘补上，
  // 避免首笔在 canvas 就绪前被静默丢弃（卸载后不绘制）。
  if (surface && !surface.disposed) {
    if (line.isPressure) drawPressureSegment(surface.context, previous, next, line)
    else drawStraightSegment(surface.context, previous, next, line.color, line.width)
  }

  surface?.context.draw?.()
  emit('signing', event)
}

function finishStroke(event: unknown): void {
  drawing = false
  const line = currentLine.value
  if (line) {
    // 单击/单点笔迹：旧版会存进历史但不绘制，这里补一个圆点，保证视觉与历史一致。
    if (line.points.length === 1 && surface && !surface.disposed) drawDot(surface.context, line.points[0], line)
    // 只有一次 move 时尚不足以形成笔锋曲线，结束时补齐短线，避免历史有笔迹但导出空白。
    if (line.isPressure && line.points.length === 2 && surface && !surface.disposed) {
      drawStraightSegment(surface.context, line.points[0], line.points[1], line.color, line.width)
    }
    lines.value.push(snapshotLine(line))
    currentStep.value = lines.value.length
  }
  currentLine.value = null
  pendingStart = null
  pendingMove = null
  surface?.context.draw?.()
  emit('end', event)
}

function addPointFromClient(touch: { event: unknown; clientX: number; clientY: number; t: number }): void {
  const point = mapTouch(touch.clientX, touch.clientY, touch.event)
  if (!point) {
    pendingMove = touch
    return
  }
  addPoint(point, touch.event, touch.t)
}

/** 首次触摸时矩形尚未测量：补测后补上起点与最近一次移动，不丢第一笔。 */
async function ensureRectForTouch(): Promise<void> {
  if (isRotated() || rect) return
  const token = lifecycle
  const measured = await measureCanvas()
  if (destroyed || token !== lifecycle) return
  if (measured) rect = measured
  if (!measured || !pendingStart || !touchActive || drawing) return
  const start = pendingStart
  pendingStart = null
  const point = mapTouch(start.clientX, start.clientY, start.event)
  if (!point) return
  beginStroke(point, start.event, start.t)
  if (pendingMove) {
    const move = pendingMove
    pendingMove = null
    addPointFromClient(move)
  }
}

/** 同步读取当前画布矩形，避免页面/父滚动容器滚动后继续使用初始位置。 */
function refreshTouchRect(event: unknown): void {
  if (isRotated()) return
  const target = (event as { currentTarget?: { getBoundingClientRect?: () => unknown } } | null)?.currentTarget
  try {
    const measured = toRect(target?.getBoundingClientRect?.())
    if (measured) rect = measured
  } catch {
    // 微信没有元素方法，继续使用 Canvas 触点的局部坐标。
  }
}

function handleTouchStart(event: unknown): void {
  if (props.disabled) return
  const touch = readTouchClient(event)
  if (!touch) return
  preventTouch(event)
  refreshTouchRect(event)
  touchActive = true
  pendingMove = null
  const timestamp = Date.now()
  const point = mapTouch(touch.clientX, touch.clientY, event)
  if (!point) {
    pendingStart = { event, clientX: touch.clientX, clientY: touch.clientY, t: timestamp }
    void ensureRectForTouch()
    return
  }
  pendingStart = null
  beginStroke(point, event, timestamp)
}

function handleTouchMove(event: unknown): void {
  if (props.disabled) return
  const touch = readTouchClient(event)
  if (!touch) return
  preventTouch(event)
  if (!touchActive) return
  const timestamp = Date.now()
  if (!drawing) {
    pendingMove = { event, clientX: touch.clientX, clientY: touch.clientY, t: timestamp }
    return
  }
  addPointFromClient({ event, clientX: touch.clientX, clientY: touch.clientY, t: timestamp })
}

function handleTouchEnd(event: unknown): void {
  preventTouch(event)
  if (drawing) finishStroke(event)
  touchActive = false
  pendingStart = null
  pendingMove = null
}

/** 旧版没有 touchcancel 处理；这里按结束当前笔迹处理，避免画布与历史不一致。 */
function handleTouchCancel(event: unknown): void {
  preventTouch(event)
  if (drawing) finishStroke(event)
  touchActive = false
  pendingStart = null
  pendingMove = null
}

function clear(): void {
  lines.value = []
  redoLines.value = []
  currentStep.value = 0
  currentLine.value = null
  drawing = false
  pendingStart = null
  pendingMove = null
  paint()
  emit('clear')
}

function revoke(): void {
  if (!lines.value.length) return
  const step = Math.min(props.step, lines.value.length)
  if (!Number.isFinite(step) || step <= 0) return
  const removed = lines.value.splice(lines.value.length - step, step)
  redoLines.value.push(...removed)
  currentStep.value = Math.max(0, currentStep.value - step)
  paint()
}

function restore(): void {
  if (!redoLines.value.length) return
  const step = Math.min(props.step, redoLines.value.length)
  if (!Number.isFinite(step) || step <= 0) return
  const restored = redoLines.value.splice(redoLines.value.length - step, step)
  lines.value.push(...restored)
  currentStep.value = Math.min(lines.value.length, currentStep.value + step)
  paint()
}

/** 导出一张真实图片；调用方只通过 confirm 事件拿到结果，方法本身保持旧版的同步返回 void。 */
function confirmSignature(): void {
  const token = lifecycle
  exportChain = exportChain.then(() => performExport(token)).catch(() => undefined)
}

async function performExport(token: number): Promise<void> {
  if (destroyed || token !== lifecycle) return
  const resultSize = resolveResultSize(logicalWidth, logicalHeight, props.exportScale)
  if (!surface || surface.disposed || !(logicalWidth > 0 && logicalHeight > 0)) {
    emit('confirm', { tempFilePath: '', success: false, width: resultSize.width, height: resultSize.height })
    return
  }

  const fileType: SignatureFileType = props.fileType === 'jpg' ? 'jpg' : 'png'
  const quality = normalizeSignatureQuality(props.quality)
  const factor = normalizeSignatureExportScale(props.exportScale) * surface.dpr
  const pixel = resolvePixelSize(logicalWidth, logicalHeight, props.exportScale, surface.dpr)
  const expected = { type: fileType, width: pixel.width, height: pixel.height }
  const target = detectSignatureExportTarget()

  try {
    let tempFilePath = ''
    if (target === 'weixin-temp-file' || target === 'alipay-temp-file') {
      tempFilePath = await exportMiniProgram(target, fileType, quality, pixel, expected, token)
    } else if (target === 'data-url' || target === 'app-file') {
      const isCancelled = () => destroyed || token !== lifecycle
      let canvasImage = expected
      // #ifdef APP-ANDROID
      if (target === 'app-file' && fileType === 'jpg') {
        canvasImage = { ...expected, type: 'png' }
      }
      // #endif
      const dataUrl = await renderExportDataUrl(fileType, quality, factor, canvasImage, token)
      if (isCancelled()) return
      // #ifdef APP-ANDROID
      if (canvasImage.type !== fileType) {
        tempFilePath = await deliverAndroidSignatureJpeg(dataUrl, { expected, quality, isCancelled })
      } else {
        // #endif
        tempFilePath = await deliverSignatureDataUrl(dataUrl, { fileType, expected, isCancelled })
        // #ifdef APP-ANDROID
      }
      // #endif
    } else {
      throw unsupportedTarget(target)
    }
    if (destroyed || token !== lifecycle) return
    emit('confirm', { tempFilePath, success: true, width: resultSize.width, height: resultSize.height })
  } catch {
    if (destroyed || token !== lifecycle) return
    emit('confirm', { tempFilePath: '', success: false, width: resultSize.width, height: resultSize.height })
  }
}

function unsupportedTarget(target: SignatureExportTarget): SignatureExportError {
  return new SignatureExportError('unsupported', `当前平台不支持签名图片导出：${target}`)
}

function readCanvasImage(canvas: SignatureCanvas, quality: number, expected: SignatureExpectedImage): string {
  const { element } = canvas
  if (typeof element.toDataURL !== 'function') {
    throw new SignatureExportError('unsupported', '当前平台 Canvas 不支持 toDataURL')
  }
  const mime = resolveSignatureMimeType(expected.type)
  const dataUrl = element.toDataURL(mime, quality)
  const parsed = parseSignatureDataUrl(dataUrl)
  if (!parsed || parsed.mime !== mime) throw new SignatureExportError('invalid-data-url', 'Canvas 返回的图片编码不符合预期')
  assertSignatureImage(readSignatureImageInfo(parsed.base64), expected)
  return dataUrl
}

/**
 * Web 临时调整位图并在 finally 恢复；App 按放大后的布局尺寸创建独立画布。
 * App 的元素 width/height 赋值不保证改变原生位图，因此导出仍须验证实际图片尺寸。
 */
async function renderExportDataUrl(
  fileType: SignatureFileType,
  quality: number,
  factor: number,
  expected: SignatureExpectedImage,
  token: number
): Promise<string> {
  let target = surface as SignatureCanvas
  const separate = detectSignatureExportTarget() === 'app-file'
  const scale = normalizeSignatureExportScale(props.exportScale)
  // #ifdef APP-ANDROID
  if (separate && fileType === 'png' && scale === 1 && !initializing && !touchActive) {
    // 原倍率 PNG 直接读取已绘制的画板，省去创建临时画布和重放笔迹。
    try {
      return readCanvasImage(target, quality, expected)
    } catch {
      // 设备读回失败或尺寸、格式异常时，沿用独立画布的重放路径。
    }
  }
  // #endif
  let dataUrl = ''
  try {
    if (separate) {
      exportCanvasStyle.value = `position:absolute;left:0;top:0;width:${logicalWidth * scale}px;height:${
        logicalHeight * scale
      }px;opacity:0;pointer-events:none;`
      exportCanvasVisible.value = true
      await nextTick()
      target = await acquireSignatureCanvas({
        id: exportCanvasId,
        component: instance?.proxy,
        isCancelled: () => destroyed || token !== lifecycle
      })
    }
    target.prepare(logicalWidth, logicalHeight, factor)
    const paintOptions = {
      width: logicalWidth,
      height: logicalHeight,
      backgroundColor: props.backgroundColor,
      lines: lines.value.slice(),
      currentLine: currentLine.value ? snapshotLine(currentLine.value) : null,
      jpegBackground: fileType === 'jpg'
    }
    const replay = () => {
      paintSignature(target.context, paintOptions)
      target.context.draw?.()
    }
    // #ifdef APP-ANDROID
    if (separate) {
      // 部分 Android 真机的新 Canvas 首次整批绘制会丢笔迹。提交首轮后留出原生绘制时间，再重放同一份快照。
      replay()
      await new Promise<void>((resolve) => setTimeout(resolve, 120))
      if (destroyed || token !== lifecycle) throw new SignatureExportError('cancelled', '组件已卸载')
    }
    // #endif
    replay()
    dataUrl = readCanvasImage(target, quality, expected)
  } finally {
    if (separate) {
      if (target !== surface) target.dispose()
      exportCanvasVisible.value = false
    } else if (!destroyed) {
      try {
        target.prepare(logicalWidth, logicalHeight, dpr)
        paint()
      } catch {
        // 恢复屏幕位图失败不能覆盖原始导出结果；下次 init/resize 会重新同步。
      }
    }
  }
  if (destroyed || token !== lifecycle) {
    throw new SignatureExportError('cancelled', '组件已卸载')
  }
  return dataUrl
}

/**
 * 小程序直接从当前画布导出并按 exportScale 放大，
 * 不临时改位图，避免导出期间落笔坐标错乱；JPG 透明底用 destination-over 合成白色。
 */
async function exportMiniProgram(
  platform: SignatureExportTarget,
  fileType: SignatureFileType,
  quality: number,
  pixel: { width: number; height: number },
  expected: { type: SignatureFileType; width: number; height: number },
  token: number
): Promise<string> {
  const target = surface as SignatureCanvas
  const context = target.context
  let composed = false
  if (fileType === 'jpg' && isTransparentColor(props.backgroundColor)) {
    try {
      context.save?.()
      context.globalCompositeOperation = 'destination-over'
      context.fillStyle = '#FFFFFF'
      context.fillRect(0, 0, logicalWidth, logicalHeight)
      context.restore?.()
      composed = true
    } catch {
      // 合成失败时仍继续导出；JPG 透明底由目标端验收确认实际表现。
    }
  }
  try {
    // #ifdef MP-ALIPAY
    if (platform === 'alipay-temp-file') {
      const delivered = await deliverAlipayCanvasFile(
        target.element,
        canvasId,
        { destWidth: pixel.width, destHeight: pixel.height, fileType, quality },
        () => destroyed || token !== lifecycle,
        (data) => assertSignatureImage(readSignatureImageInfo(data), expected)
      )
      return delivered.value
    }
    // #endif
    return await createWeixinSignatureFile({
      canvas: target.element,
      canvasId,
      component: instance?.proxy,
      sourceWidth: Math.round(logicalWidth * target.dpr),
      sourceHeight: Math.round(logicalHeight * target.dpr),
      destWidth: pixel.width,
      destHeight: pixel.height,
      fileType,
      quality,
      isCancelled: () => destroyed || token !== lifecycle
    })
  } finally {
    if (composed && !destroyed) paint()
  }
}

/** 画布在页面中被 CSS 旋转时，横屏页用 init(true) 等入口重测并重绘；其它 props 变更不需要重建。 */
watch(
  () => [props.backgroundColor],
  () => {
    if (surface && !surface.disposed) paint()
  },
  { flush: 'post' }
)

watch(
  () => [props.width, props.height],
  () => {
    rect = null
    initialize(true)
  },
  { flush: 'post' }
)

onMounted(() => {
  mounted = true
  subscribeResize()
  nextTick(() => initialize(false))
})

onShow(() => {
  if (!destroyed && mounted) initialize(true)
})

onHide(() => {
  // 页面隐藏时保留画布内容；返回可见时由 onShow 重测并重绘。
})

onBeforeUnmount(() => {
  mounted = false
  destroyed = true
  lifecycle++
  initializeRequest++
  unsubscribeResize()
  exportChain = Promise.resolve()
  drawing = false
  touchActive = false
  pendingStart = null
  pendingMove = null
  currentLine.value = null
  lines.value = []
  redoLines.value = []
  surface?.dispose()
  surface = null
})

function subscribeResize(): void {
  try {
    if (typeof uni === 'undefined' || typeof uni.onWindowResize !== 'function') return
    uni.onWindowResize(handleWindowResize)
    resizeSubscribed = true
  } catch {
    resizeSubscribed = false
  }
}

function unsubscribeResize(): void {
  if (!resizeSubscribed) return
  resizeSubscribed = false
  try {
    if (typeof uni.offWindowResize === 'function') uni.offWindowResize(handleWindowResize)
  } catch {
    // 取消订阅失败不阻断卸载清理。
  }
}

/** 旋屏/浏览器缩放后 DPR 与画布尺寸可能变化：重测、重设位图并按历史重绘。 */
function handleWindowResize(): void {
  rect = null
  initialize(true)
}

const init: SignatureExpose['init'] = (forceUpdate = false) => {
  initialize(forceUpdate === true)
}

defineExpose<SignatureExpose>({
  init,
  clear,
  confirm: confirmSignature,
  restore,
  revoke
})
</script>

<style lang="scss">
@use './index.scss';
</style>

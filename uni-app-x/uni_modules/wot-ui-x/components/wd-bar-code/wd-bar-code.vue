<template>
  <view :class="['wd-bar-code', props.customClass]" :style="rootStyle">
    <image v-if="usesCanvasSnapshot && canvasSnapshot" :src="canvasSnapshot" mode="scaleToFill" :style="imageStyle" />
    <!-- #ifdef MP-ALIPAY -->
    <canvas :id="canvasId" :style="canvasStyle" @ready="onCanvasReady" />
    <!-- #endif -->
    <!-- #ifndef MP-ALIPAY -->
    <canvas :id="canvasId" :style="canvasStyle" />
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
import type { DeliveredCanvasExport } from '../../adapters/canvas-export'
// #ifdef MP-ALIPAY
import { deliverAlipayCanvasPng, detectCanvasExportTarget } from '../../adapters/canvas-export'
// #endif
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { addUnit } from '../../common/props'
import JsBarcode from './barCode'
import { drawBarCodeToCanvas, resolveBarCodeRenderSize, type BarCodeRenderEncoding, type BarCodeRenderOptions } from './barCodeRender'
import { createBarCodeSurface, type BarCodeSurface } from './canvas'
import { deliverBarCodePng } from './export'
// #ifdef MP-WEIXIN
import { prefetchBarCodeExportNode } from './export'
// #endif
import {
  barCodeProps,
  DEFAULT_BAR_CODE_LINE_WIDTH,
  isValidBarCodeFormat,
  MAX_BAR_CODE_VALUE_LENGTH,
  type BarCodeExpose,
  type BarCodeFormat
} from './types'

defineOptions({ name: 'wd-bar-code', styleIsolation: 'isolated' })

const props = defineProps(barCodeProps)
const emit = defineEmits<{
  valid: [valid: boolean]
  error: [error: unknown]
}>()

const instance = getCurrentInstance()
// #ifdef MP-WEIXIN
let exportNodeCache: { canvas: unknown; node: unknown; pending?: Promise<unknown> } = { canvas: null, node: null }
// #endif
const canvasId = ref(createCanvasId())
const canvasSnapshot = ref('')
let usesCanvasSnapshot = false
// #ifdef MP-WEIXIN
usesCanvasSnapshot = true
// #endif

/** 同一时刻最多追三次导出，避免持续重绘导致导出永不结束。 */
const MAX_EXPORT_ATTEMPTS = 3

let surface: BarCodeSurface | null = null
let surfaceTask: Promise<BarCodeSurface | null> | null = null
let surfaceEpoch = 0
let lifecycle = 0
let generation = 0
let queued = false
let drawTask: Promise<void> = Promise.resolve()
let mounted = false
let destroyed = false
let encodingCache: { key: string; encodings: BarCodeRenderEncoding[]; valid: boolean } | null = null

type DrawResult = { generation: number; ok: boolean; error?: unknown }
let lastDraw: DrawResult = { generation: 0, ok: false, error: new Error('Barcode is not ready for export') }

function readPostDrawInputs() {
  return [
    props.value,
    props.format,
    props.width,
    props.height,
    props.text,
    props.font,
    props.fontSize,
    props.fontOptions,
    props.textMargin,
    props.margin,
    props.marginTop,
    props.marginBottom,
    props.marginLeft,
    props.marginRight,
    props.displayValue,
    props.textAlign,
    props.textPosition
  ]
}
let previousPostDrawInputs = readPostDrawInputs()
watch(
  readPostDrawInputs,
  () => {
    previousPostDrawInputs = readPostDrawInputs()
    requestDraw()
  },
  { flush: 'post' }
)
watch(
  () => [props.background, props.lineColor],
  () => {
    // 尺寸或内容同时变化时，交给 post 绘制最新颜色，避免原生尺寸提交清空提前绘制的位图。
    const current = readPostDrawInputs()
    if (current.every((value, index) => value === previousPostDrawInputs[index])) requestDraw()
  },
  { flush: 'pre' }
)

const hasValue = computed(() => hasBarCodeValue(props.value))
const logicalWidth = computed(() => (hasValue.value ? normalizeSize(props.width) : 0))
const logicalHeight = computed(() => (hasValue.value ? normalizeSize(props.height) : 0))
const rootStyle = computed(() => `width:${addUnit(logicalWidth.value)};height:${addUnit(logicalHeight.value)};${props.customStyle}`)
const imageStyle = computed(() => `width:${addUnit(logicalWidth.value)};height:${addUnit(logicalHeight.value)};`)
// 微信原生 Canvas 层滚动会滞留；图像参与普通布局，原画布保留用于绘制与真实节点导出。
const canvasStyle = computed(() => `${usesCanvasSnapshot ? 'position:absolute;left:-10000px;top:0;' : ''}${imageStyle.value}`)

onMounted(() => {
  mounted = true
  requestDraw()
})

onBeforeUnmount(() => {
  mounted = false
  destroyed = true
  lifecycle++
  generation++
  lastDraw = { generation, ok: false, error: new Error('Barcode export was cancelled: component unmounted') }
  queued = false
  drawTask = Promise.resolve()
  surface?.dispose()
  surface = null
  // #ifdef MP-WEIXIN
  exportNodeCache.canvas = null
  exportNodeCache.node = null
  exportNodeCache = { canvas: null, node: null }
  // #endif
  surfaceTask = null
  encodingCache = null
})

/** 判断是否存在可绘制内容；数字 0 与空字符串语义不同。 */
function hasBarCodeValue(value: string | number | undefined | null): boolean {
  if (value === undefined || value === null) return false
  if (typeof value === 'string' && value === '') return false
  return true
}

function normalizeSize(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

function createCanvasId() {
  return `wd-bar-code-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

// #ifdef MP-ALIPAY
function onCanvasReady() {
  if (!surface) requestDraw()
}
// #endif

/** 递增代次并合并同一帧内的重复请求；只有最新代次可以发布结果。 */
function requestDraw() {
  if (destroyed || !mounted) return
  generation++
  if (queued) return

  queued = true
  drawTask = drawTask
    .catch(() => undefined)
    .then(async () => {
      await nextTick()
      queued = false
      await renderBarCode()
    })
}

async function ensureSurface(width: number, height: number): Promise<BarCodeSurface | null> {
  if (surface && !surface.disposed) return surface
  if (!surfaceTask) {
    const token = lifecycle
    const epoch = surfaceEpoch
    surfaceTask = createBarCodeSurface({
      id: canvasId.value,
      component: instance?.proxy,
      width,
      height,
      isCancelled: () => destroyed || token !== lifecycle
    })
      .then((created) => {
        if (destroyed || token !== lifecycle || epoch !== surfaceEpoch) {
          created.dispose()
          return null
        }
        surface = created
        // #ifdef MP-WEIXIN
        exportNodeCache = {
          canvas: created.canvas,
          node: null,
          pending: prefetchBarCodeExportNode(created.canvas, canvasId.value, instance?.proxy)
        }
        // #endif
        return created
      })
      .finally(() => {
        if (epoch === surfaceEpoch) surfaceTask = null
      })
  }
  return surfaceTask
}

/** 空值或尺寸归零时释放上下文，避免节点重建后继续使用陈旧上下文。 */
function releaseSurface() {
  surfaceEpoch++
  if (surface) {
    surface.dispose()
    surface = null
    // #ifdef MP-WEIXIN
    exportNodeCache.canvas = null
    exportNodeCache.node = null
    exportNodeCache = { canvas: null, node: null }
    // #endif
  }
  surfaceTask = null
}

function clearSurface() {
  canvasSnapshot.value = ''
  const target = surface
  if (!target || target.disposed) return
  try {
    target.context.clearRect(0, 0, target.pixelWidth, target.pixelHeight)
    target.context.draw?.()
  } catch {
    // 已销毁或节点重建时清空失败不应覆盖真实错误。
  }
}

/** 解析并校验格式；`auto` 交给编码器按内容自选。 */
function resolveFormat(format: string): BarCodeFormat | null {
  if (format === 'auto') return 'auto'
  if (!isValidBarCodeFormat(format)) return null
  return format
}

function getResolvedMargin(value: number | undefined) {
  return value ?? props.margin
}

type ResolvedBarCodeOptions = {
  format: BarCodeFormat
  height: number
  margin: number
  fontSize: number
  font: string
  fontOptions: string
  textMargin: number
  lineColor: string
  background: string
  marginLeft: number
  marginRight: number
  marginTop: number
  marginBottom: number
  displayValue: boolean
  textAlign: string
  textPosition: string
  text?: string
}

async function renderBarCode() {
  const version = generation
  const token = lifecycle

  if (!hasValue.value) {
    if (version === generation) {
      lastDraw = { generation: version, ok: false, error: new Error('Barcode value is empty') }
      clearSurface()
      releaseSurface()
    }
    return
  }

  try {
    const barcodeValue = String(props.value)
    if (barcodeValue.length > MAX_BAR_CODE_VALUE_LENGTH) {
      throw new Error(`Barcode value exceeds max length ${MAX_BAR_CODE_VALUE_LENGTH}`)
    }
    const format = resolveFormat(props.format)
    if (!format) {
      throw new Error(`Unsupported barcode format: ${props.format}`)
    }
    for (const key of ['margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'textMargin'] as const) {
      const margin = props[key]
      if (margin !== undefined && (!Number.isFinite(margin) || margin < 0)) {
        throw new Error(`Barcode ${key} must be a non-negative finite number`)
      }
    }
    if (!Number.isFinite(props.width) || props.width <= 0) {
      throw new Error('Barcode width must be a positive finite number')
    }
    if (!Number.isFinite(props.height) || props.height <= 0) {
      throw new Error('Barcode height must be a positive finite number; increase height')
    }

    let encodingValid = true
    const options: ResolvedBarCodeOptions = {
      format,
      height: props.height,
      fontSize: props.fontSize,
      font: props.font,
      fontOptions: props.fontOptions,
      textMargin: props.textMargin,
      background: props.background,
      lineColor: props.lineColor,
      margin: props.margin,
      marginTop: getResolvedMargin(props.marginTop),
      marginBottom: getResolvedMargin(props.marginBottom),
      marginLeft: getResolvedMargin(props.marginLeft),
      marginRight: getResolvedMargin(props.marginRight),
      displayValue: props.displayValue,
      textAlign: props.textAlign,
      textPosition: props.textPosition,
      text: props.text || undefined
    }
    const validCallback = (valid: boolean) => {
      encodingValid = valid
      emit('valid', valid)
    }

    const encodings = createEncodingsWithValidity(barcodeValue, options, validCallback)
    if (!encodingValid || !encodings.some((encoding) => encoding.data.length > 0)) {
      throw new Error('Invalid barcode value')
    }

    const size = resolveBarCodeRenderSize(encodings, options as BarCodeRenderOptions, props.width)
    const target = await ensureSurface(size.width, size.height)
    if (!target || token !== lifecycle || version !== generation) return

    target.prepare(size.width, size.height)
    await nextTick()
    if (token !== lifecycle || version !== generation) return

    const displayText = options.text || encodings.map((encoding) => encoding.text).join('')
    drawBarCodeToCanvas(target.context, encodings, options as BarCodeRenderOptions, size, displayText, target.dpr)
    target.context.draw?.()
    if (usesCanvasSnapshot) {
      const snapshot = await target.exportPng(target.pixelWidth, target.pixelHeight)
      if (token !== lifecycle || version !== generation) return
      canvasSnapshot.value = snapshot
    }
    lastDraw = { generation: version, ok: true }
  } catch (error) {
    if (token !== lifecycle || version !== generation) return
    lastDraw = { generation: version, ok: false, error }
    clearSurface()
    if (logicalWidth.value === 0 || logicalHeight.value === 0) releaseSurface()
    emit('error', error)
  }
}

/** 兼容编码器通过 options.valid 回调报错的方式。 */
function createEncodingsWithValidity(value: string, options: ResolvedBarCodeOptions, valid: (valid: boolean) => void) {
  // 编码器会用字号/高度生成 EAN 护栏等数据，不能只以 value/format 缓存。
  // 颜色及最终缩放宽度仅由绘制器消费。
  const key = JSON.stringify([value, { ...options, background: undefined, lineColor: undefined }])
  if (encodingCache?.key === key) {
    valid(encodingCache.valid)
    return encodingCache.encodings
  }
  const encoded: { encodings?: BarCodeRenderEncoding[] } = {}
  let result = true
  JsBarcode(encoded, value, {
    ...options,
    width: DEFAULT_BAR_CODE_LINE_WIDTH,
    valid: (value: boolean) => {
      result = value
      valid(value)
    }
  })
  const encodings = encoded.encodings || []
  if (result) encodingCache = { key, encodings, valid: result }
  return encodings
}

async function exportImage(): Promise<string> {
  if (destroyed) {
    throw new Error('Barcode export was cancelled: component unmounted')
  }
  const token = lifecycle

  for (let attempt = 0; attempt < MAX_EXPORT_ATTEMPTS; attempt++) {
    await nextTick()
    if (token !== lifecycle) throw new Error('Barcode export was cancelled: component unmounted')

    let targetGeneration = generation
    await drawTask
    while (targetGeneration !== generation) {
      if (token !== lifecycle) throw new Error('Barcode export was cancelled: component unmounted')
      targetGeneration = generation
      await drawTask
    }
    if (token !== lifecycle) throw new Error('Barcode export was cancelled: component unmounted')
    if (!lastDraw.ok || lastDraw.generation !== targetGeneration) {
      throw lastDraw.error ?? new Error('Barcode is not ready for export')
    }

    const target = surface
    if (!target || target.disposed) {
      throw lastDraw.error ?? new Error('Canvas context is not ready')
    }
    const pixelWidth = target.pixelWidth
    const pixelHeight = target.pixelHeight
    let delivered: DeliveredCanvasExport
    // #ifdef MP-ALIPAY
    if (detectCanvasExportTarget() === 'alipay-temp-file') {
      delivered = await deliverAlipayCanvasPng(target.canvas, canvasId.value, pixelWidth, pixelHeight, () => token !== lifecycle)
    } else {
      // #endif
      const dataUrl = await target.exportPng(pixelWidth, pixelHeight)
      if (token !== lifecycle) throw new Error('Barcode export was cancelled: component unmounted')

      // 导出期间可能又发生绘制：先让 watcher 落地，再决定是否交付。
      await nextTick()
      if (generation !== targetGeneration) continue

      delivered = await deliverBarCodePng(dataUrl, {
        expectedWidth: pixelWidth,
        expectedHeight: pixelHeight,
        canvas: target.canvas,
        canvasId: canvasId.value,
        // #ifdef MP-WEIXIN
        nodeCache: exportNodeCache,
        // #endif
        component: instance?.proxy,
        isCancelled: () => token !== lifecycle
      })
      // #ifdef MP-ALIPAY
    }
    // #endif
    if (token !== lifecycle) {
      await delivered.cleanup()
      throw new Error('Barcode export was cancelled: component unmounted')
    }

    // 写盘/临时文件生成期间可能又有新绘制；未交付的文件不能留下，也不能返回旧结果。
    await nextTick()
    if (generation !== targetGeneration) {
      await delivered.cleanup()
      continue
    }
    return delivered.value
  }

  throw new Error('Barcode is still updating during export; try again later')
}

defineExpose<BarCodeExpose>({ exportImage })
</script>

<style lang="scss">
@use './index.scss';
</style>

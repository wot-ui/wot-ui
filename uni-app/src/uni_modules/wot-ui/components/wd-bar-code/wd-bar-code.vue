<template>
  <view :class="rootClass" :style="customStyle">
    <!-- #ifdef MP-WEIXIN -->
    <canvas v-if="canvasVisible" :id="canvasId" :canvas-id="canvasId" type="2d" :style="canvasStyle" />
    <!-- #endif -->
    <!-- #ifndef MP-WEIXIN -->
    <canvas v-if="canvasVisible" :canvas-id="canvasId" :id="canvasId" :width="canvasRealWidth" :height="canvasRealHeight" :style="canvasStyle" />
    <!-- #endif -->
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-bar-code',
  options: {
    addGlobalClass: true,
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { computed, getCurrentInstance, nextTick, onBeforeMount, onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue'
import { getSystemInfo, isDef, objToStyle, uuid } from '../../common/util'
import JsBarcode from './barCode'
import { drawBarCodeToCanvas, resolveBarCodeRenderSize, type BarCodeRenderEncoding, type BarCodeRenderOptions } from './barCodeRender'
import {
  barCodeProps,
  DEFAULT_BAR_CODE_LINE_WIDTH,
  isValidBarCodeFormat,
  MAX_BAR_CODE_VALUE_LENGTH,
  type BarCodeExpose,
  type BarCodeFormat
} from './types'
// #ifdef MP-WEIXIN
import { canvas2dAdapter, createWechatCanvasQuery } from '../../common/canvasHelper'
// #endif

// #ifdef H5
import { createCanvasSizeWaiter } from '../../common/canvasHelper'
const canvasSizeWaiter = createCanvasSizeWaiter(() => proxy?.$el)
// #endif

// #ifdef MP-WEIXIN
const canvasQuery = createWechatCanvasQuery()
// #endif

const props = defineProps(barCodeProps)

const emit = defineEmits<{
  error: [error: unknown]
  valid: [valid: boolean]
}>()

const instance = getCurrentInstance()
const proxy = instance?.proxy

const canvasId = ref(`wd-bar-code-${uuid()}`)
const canvasWidth = ref(300)
const canvasHeight = ref(150)
const pixelRatio = ref(1)
const renderReady = ref(false)

let ctx: UniApp.CanvasContext | null = null
// #ifdef MP-WEIXIN
let canvasNode: WechatMiniprogram.Canvas | null = null
let canvasNodeVersion = 0
// #endif

const rootClass = computed(() => `wd-bar-code ${props.customClass}`)

const canvasStyle = computed(() =>
  objToStyle({
    width: `${canvasWidth.value}px`,
    height: `${canvasHeight.value}px`,
    visibility: renderReady.value ? 'visible' : 'hidden'
  })
)

const canvasRealWidth = computed(() => {
  return canvasWidth.value
})

const canvasRealHeight = computed(() => {
  return canvasHeight.value
})

const canvasVisible = computed(() => hasBarCodeValue(props.value))

watch(
  () => [
    props.value,
    props.format,
    props.width,
    props.height,
    props.text,
    props.font,
    props.fontSize,
    props.fontOptions,
    props.textMargin,
    props.background,
    props.lineColor,
    props.margin,
    props.marginTop,
    props.marginBottom,
    props.marginLeft,
    props.marginRight,
    props.displayValue,
    props.textAlign,
    props.textPosition
  ],
  () => {
    requestDraw()
  }
)

watch(canvasVisible, (visible) => {
  if (visible) {
    resetCanvasContext()
    requestDraw()
  } else {
    resetCanvasContext()
    canvasWidth.value = 0
    canvasHeight.value = 0
  }
})

onBeforeMount(() => {
  pixelRatio.value = getSystemInfo().pixelRatio || 1
})

onMounted(() => {
  requestDraw()
})

onBeforeUnmount(() => {
  disposed = true
  drawVersion++
  resetCanvasContext()
  // #ifdef H5
  canvasSizeWaiter.cancel()
  // #endif
})

/**
 * 判断是否存在可绘制的条码内容
 */
function hasBarCodeValue(value: string | number | undefined | null) {
  if (!isDef(value)) return false
  if (typeof value === 'string' && value === '') return false
  return true
}

/**
 * 重置 canvas 上下文，避免节点重建后复用失效上下文
 */
function resetCanvasContext() {
  ctx = null
  // #ifdef MP-WEIXIN
  canvasNode = null
  canvasNodeVersion++
  canvasQuery.cancel()
  // #endif
}

// #ifdef MP-WEIXIN
function barcodeCanvas2dAdapter(rawCtx: CanvasRenderingContext2D) {
  const context = canvas2dAdapter(rawCtx) as UniApp.CanvasContext & { font?: string }

  context.setFontSize = (fontSize: number | string) => {
    const size = typeof fontSize === 'number' ? `${fontSize}px` : fontSize
    const font = rawCtx.font || ''
    rawCtx.font = /\d+(?:\.\d+)?px/.test(font) ? font.replace(/\d+(?:\.\d+)?px/, size) : `${size} sans-serif`
  }

  return context
}
// #endif

let drawTask: Promise<void> = Promise.resolve()
let disposed = false
let drawQueued = false
let drawVersion = 0
let drawError: unknown = null

type ResolvedBarCodeOptions = {
  format: BarCodeFormat
  width: number
  height: number
  text?: string
  font: string
  fontSize: number
  fontOptions: string
  textMargin: number
  background: string
  lineColor: string
  margin: number
  marginTop: number
  marginBottom: number
  marginLeft: number
  marginRight: number
  displayValue: boolean
  textAlign: string
  textPosition: string
  valid: (valid: boolean) => void
}

/**
 * 合并同一帧内的重复绘制请求
 */
function requestDraw() {
  // #ifdef H5
  canvasSizeWaiter.cancel()
  // #endif
  drawVersion++
  renderReady.value = false
  drawError = null
  if (drawQueued) return

  drawQueued = true
  drawTask = drawTask
    .catch(() => undefined)
    .then(async () => {
      await nextTick()
      drawQueued = false
      if (!disposed) await renderBarCode()
    })
}

function flushCanvas(context: UniApp.CanvasContext) {
  // #ifdef MP-WEIXIN
  if (canvasNode) return Promise.resolve()
  // #endif

  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Canvas draw timed out')), 5000)
    const done = () => {
      clearTimeout(timeout)
      resolve()
    }
    const fail = (error: unknown) => {
      clearTimeout(timeout)
      reject(error)
    }

    try {
      context.draw(false, done)
    } catch (error) {
      fail(error)
    }
  })
}

function getRenderPixelRatio() {
  let ratio = 1
  // H5/App webview canvases apply HiDPI internally; WeChat uses applyCanvasNodeSize.
  // #ifdef H5 || APP-PLUS || MP-WEIXIN
  ratio = pixelRatio.value
  // #endif
  return ratio
}

/**
 * 获取 canvas 上下文
 */
async function getContext(): Promise<UniApp.CanvasContext | null> {
  if (ctx) return ctx

  // #ifndef MP-WEIXIN
  if (!proxy) return null
  const alipay = (globalThis as any).my
  ctx = alipay?.createCanvasContext ? alipay.createCanvasContext(canvasId.value) : uni.createCanvasContext(canvasId.value, proxy)
  // #endif

  // #ifdef MP-WEIXIN
  const nodeVersion = canvasNodeVersion
  const node = await canvasQuery.query(proxy, canvasId.value)
  if (!node || nodeVersion !== canvasNodeVersion) return null
  const rawCtx = node.getContext('2d') as unknown as CanvasRenderingContext2D
  if (!rawCtx) return null

  const dpr = uni.getWindowInfo ? uni.getWindowInfo().pixelRatio : uni.getSystemInfoSync().pixelRatio
  canvasNode = node
  pixelRatio.value = dpr || 1
  ctx = barcodeCanvas2dAdapter(rawCtx)
  // #endif
  return ctx
}

/**
 * 同步 canvas 节点尺寸
 */
function applyCanvasNodeSize() {
  // #ifdef MP-WEIXIN
  const node = canvasNode
  if (!node) return

  const width = canvasWidth.value
  const height = canvasHeight.value
  if (width <= 0 || height <= 0) return

  const ratio = pixelRatio.value
  node.width = Math.ceil(width * ratio)
  node.height = Math.ceil(height * ratio)

  const rawCtx = node.getContext('2d') as unknown as CanvasRenderingContext2D
  rawCtx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx = barcodeCanvas2dAdapter(rawCtx)
  // #endif
}

/**
 * 等待 canvas 节点尺寸更新。
 */
function waitCanvasUpdated() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
}

function getResolvedMargin(value: number | undefined) {
  return value ?? props.margin
}

function createBarCodeEncodings(barcodeValue: string, options: ResolvedBarCodeOptions) {
  const encoded: { encodings?: BarCodeRenderEncoding[] } = {}
  const encodeOptions: Record<string, unknown> = { ...options, width: DEFAULT_BAR_CODE_LINE_WIDTH }

  JsBarcode(encoded, barcodeValue, encodeOptions)

  return encoded.encodings || []
}

/**
 * 解析并校验条码格式
 */
function resolveFormat(format: string): BarCodeFormat | null {
  if (format === 'auto') {
    return 'auto'
  }

  if (!isValidBarCodeFormat(format)) {
    return null
  }

  return format
}

/**
 * 绘制条形码到 canvas
 */
async function renderBarCode() {
  const version = drawVersion
  if (!canvasVisible.value) {
    drawError = new Error('Barcode value is empty')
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
    const height = Number(props.height)
    if (!Number.isFinite(height) || height <= 0) {
      throw new Error('Barcode height must be a positive finite number')
    }
    for (const key of ['margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'textMargin'] as const) {
      const margin = props[key]
      if (margin !== undefined && (!Number.isFinite(margin) || margin < 0)) {
        throw new Error(`Barcode ${key} must be a non-negative finite number`)
      }
    }
    let encodingValid = true
    const options: ResolvedBarCodeOptions = {
      format,
      width: DEFAULT_BAR_CODE_LINE_WIDTH,
      height,
      text: props.text || undefined,
      font: props.font,
      fontSize: props.fontSize,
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
      valid: (valid: boolean) => {
        encodingValid = valid
        emit('valid', valid)
      }
    }

    const encodings = createBarCodeEncodings(barcodeValue, options)
    if (!encodingValid || !encodings.some((encoding) => encoding.data.length > 0)) {
      throw new Error('Invalid barcode value')
    }
    const renderOptions = options as BarCodeRenderOptions
    const size = resolveBarCodeRenderSize(encodings, renderOptions, props.width)
    const context = await getContext()
    if (version !== drawVersion) return
    if (!context) {
      throw new Error('Canvas context is not ready')
    }
    canvasWidth.value = size.width
    canvasHeight.value = size.height
    applyCanvasNodeSize()
    await nextTick()
    await waitCanvasUpdated()
    if (version !== drawVersion) return
    // #ifdef H5
    const pendingSize = canvasSizeWaiter.wait()
    if (pendingSize && !(await pendingSize)) return
    if (version !== drawVersion) return
    // #endif
    const displayText = options.text || encodings.map((encoding) => encoding.text).join('')
    drawBarCodeToCanvas(context, encodings, renderOptions, size, displayText, getRenderPixelRatio())
    await flushCanvas(context)
    if (version === drawVersion) {
      renderReady.value = true
    }
  } catch (error) {
    if (version !== drawVersion) return
    drawError = error
    renderReady.value = false
    emit('error', error)
  }
}

async function exportImage(): Promise<string> {
  // #ifdef H5
  const startedAt = Date.now()
  // #endif
  let task: Promise<void>
  do {
    await nextTick()
    task = drawTask
    // #ifdef H5
    await canvasSizeWaiter.waitForExport(task, startedAt).catch((error) => {
      if (!disposed) emit('error', error)
      throw error
    })
    // #endif
    // #ifndef H5
    await task
    // #endif
    await nextTick()
  } while (task !== drawTask)

  if (disposed) throw new Error('Barcode disposed')
  if (!renderReady.value) {
    throw drawError || new Error('Barcode is not ready for export')
  }

  return new Promise<string>((resolve, reject) => {
    let sourceWidth = canvasWidth.value
    let sourceHeight = canvasHeight.value
    // #ifdef MP-WEIXIN
    if (canvasNode) {
      sourceWidth = canvasNode.width
      sourceHeight = canvasNode.height
    }
    // #endif
    const options: UniApp.CanvasToTempFilePathOptions = {
      canvasId: canvasId.value,
      width: sourceWidth,
      height: sourceHeight,
      destWidth: Math.ceil(canvasWidth.value * pixelRatio.value),
      destHeight: Math.ceil(canvasHeight.value * pixelRatio.value),
      success: (res) => {
        let tempFilePath = res.tempFilePath
        // #ifdef MP-DINGTALK
        tempFilePath = (res as any).filePath || tempFilePath
        // #endif
        if (typeof tempFilePath !== 'string' || !tempFilePath) {
          reject(new Error('Canvas export did not return an image path'))
          return
        }
        resolve(tempFilePath)
      },
      fail: reject
    }

    // #ifdef MP-WEIXIN
    if (canvasNode) {
      ;(options as any).canvas = toRaw(canvasNode)
    }
    // #endif

    const exportArgs: [UniApp.CanvasToTempFilePathOptions, any?] = [options]
    // #ifndef MP-ALIPAY
    exportArgs.push(proxy)
    // #endif
    uni.canvasToTempFilePath(...exportArgs)
  }).catch((error) => {
    if (!disposed) emit('error', error)
    throw error
  })
}

defineExpose<BarCodeExpose>({
  exportImage
})
</script>

<style lang="scss">
@use './index.scss';
</style>

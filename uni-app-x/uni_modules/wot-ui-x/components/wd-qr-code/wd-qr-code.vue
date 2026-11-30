<template>
  <view :class="['wd-qr-code', props.customClass]" :style="rootStyle" @click="handleClick">
    <canvas :id="canvasId" :style="canvasStyle" @ready="handleCanvasReady" />
  </view>
</template>

<script setup lang="ts">
import type { DeliveredCanvasExport } from '../../adapters/canvas-export'
// #ifdef MP-ALIPAY
import { waitForAlipayCanvasLayout } from '../../adapters/canvas'
import { deliverAlipayCanvasPng, detectCanvasExportTarget, resolveAlipayCanvasImageSource } from '../../adapters/canvas-export'
// #endif
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { addUnit } from '../../common/props'
import { createCanvasSurface, type CanvasSurface } from '../../adapters/canvas'
import { deliverCanvasPng } from '../../adapters/canvas-export'
import { QrCodeError, toQrCodeError } from './errors'
import { createQrEncoder, drawQrModules, QrDrawError, type QrDrawOptions } from './draw'
import { qrCodeProps, type QrCodeExpose } from './types'

defineOptions({ name: 'wd-qr-code', styleIsolation: 'isolated' })

const props = defineProps(qrCodeProps)
const emit = defineEmits<{
  click: [event: Event]
  error: [error: unknown]
}>()

const instance = getCurrentInstance()
const encoder = createQrEncoder()
/** 写盘期间连续重绘时，最多追三次最新内容；超过则明确失败，避免无限导出。 */
const MAX_EXPORT_ATTEMPTS = 3
let canvasSequence = 0
// #ifdef MP-WEIXIN
let exportNodeCache: { canvas: unknown; node: unknown } = { canvas: null, node: null }
// #endif
const canvasId = ref(props.canvasId || createCanvasId())
const logicalSize = computed(() => normalizeSize(props.size))
const rootStyle = computed(() => `width:${addUnit(logicalSize.value)};height:${addUnit(logicalSize.value)};${props.customStyle}`)
const canvasStyle = computed(() => `width:${addUnit(logicalSize.value)};height:${addUnit(logicalSize.value)};`)

let surface: CanvasSurface | null = null
// #ifdef APP-IOS || MP-ALIPAY
let preparedSize: number | null = null
// #endif
let lifecycle = 0
let generation = 0
let currentDraw: Promise<void> = Promise.resolve()
let initializing = false
let mounted = false
let destroyed = false
let ready = false
let initError: QrCodeError | null = null
let readyDeferred = createDeferred()
let readySettled = false
let lastDraw: { generation: number; ok: boolean; degraded: boolean; pixelSize?: number; error?: QrCodeError } = {
  generation: 0,
  ok: false,
  degraded: false,
  error: new QrCodeError('canvas', '二维码尚未完成首次绘制')
}

function readPostDrawInputs() {
  return [props.text, props.size, props.correctLevel, props.margin, props.logo, props.logoWidth, props.logoHeight]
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
  () => [props.colorDark, props.colorLight],
  () => {
    // 尺寸或内容同时变化时，交给 post 绘制最新颜色，避免原生尺寸提交清空提前绘制的位图。
    const current = readPostDrawInputs()
    if (current.every((value, index) => value === previousPostDrawInputs[index])) requestDraw()
  },
  { flush: 'pre' }
)

onMounted(() => {
  mounted = true
  nextTick(() => {
    void initialize()
  })
})

onBeforeUnmount(() => {
  mounted = false
  destroyed = true
  lifecycle++
  generation++
  ready = false
  initError = new QrCodeError('cancelled', '组件已卸载')
  resolveReady(false)
  surface?.dispose()
  surface = null
  // #ifdef MP-WEIXIN
  exportNodeCache.canvas = null
  exportNodeCache.node = null
  exportNodeCache = { canvas: null, node: null }
  // #endif
  currentDraw = Promise.resolve()
  encoder.clear()
  lastDraw = { generation, ok: false, degraded: false, error: initError }
})

/** 支付宝等平台要求 canvas 就绪后再取上下文；已初始化时不重复创建。 */
function handleCanvasReady() {
  if (!destroyed && !surface && !initializing) void initialize()
}

async function initialize() {
  if (destroyed || initializing) return
  initializing = true
  const token = lifecycle
  generation++
  ready = false
  initError = null
  lastDraw = { generation, ok: false, degraded: false, error: new QrCodeError('canvas', 'Canvas 尚未就绪') }
  surface?.dispose()
  surface = null
  // #ifdef MP-WEIXIN
  exportNodeCache.canvas = null
  exportNodeCache.node = null
  exportNodeCache = { canvas: null, node: null }
  // #endif
  if (readySettled) {
    readyDeferred = createDeferred()
    readySettled = false
  }

  try {
    const created = await createCanvasSurface({
      id: canvasId.value,
      component: instance?.proxy,
      size: normalizeSize(props.size),
      isCancelled: () => token !== lifecycle
    })
    if (token !== lifecycle) {
      created.dispose()
      return
    }
    surface = created
    // #ifdef APP-IOS || MP-ALIPAY
    preparedSize = null
    // #endif
    ready = true
    requestDraw()
    resolveReady(true)
  } catch (error) {
    if (token !== lifecycle) return
    initError = toQrCodeError(error, 'context')
    resolveReady(false)
    emitError(initError)
  } finally {
    if (token === lifecycle) initializing = false
  }
}

/**
 * 每次请求递增代次；只有最新代次可以发布结果。
 * 初始化完成前只保留最新 props，就绪后统一绘制一次。
 */
function requestDraw() {
  if (destroyed || !mounted) return
  if (!ready || !surface) {
    // 初始化失败（节点未就绪、尺寸非法）后，属性变化允许重新尝试；
    // 正在初始化时不重复创建，就绪后统一绘制最新 props。
    if (!initializing) void initialize()
    return
  }
  const target = surface
  const token = lifecycle
  const drawGeneration = ++generation
  currentDraw = drawOnce(drawGeneration, token, target)
}

async function drawOnce(drawGeneration: number, token: number, target: CanvasSurface) {
  const isCurrent = () => token === lifecycle && drawGeneration === generation && target === surface && !target.disposed
  if (!isCurrent()) return

  const size = normalizeSize(props.size)
  try {
    // #ifdef APP-IOS
    // iOS 在尺寸提交时会清空位图；等原生尺寸落地后再绘制，颜色更新不增加等待。
    if (preparedSize !== null && preparedSize !== size) {
      await nextTick()
      if (!isCurrent()) return
    }
    // #endif
    // #ifdef MP-ALIPAY
    if (preparedSize !== null && preparedSize !== size && detectCanvasExportTarget() === 'alipay-temp-file') {
      await nextTick()
      if (!isCurrent()) return
      await waitForAlipayCanvasLayout(canvasId.value, size, isCurrent)
      if (!isCurrent()) return
      // 支付宝调整布局后可能替换底层位图；重新取上下文再画，屏幕与文件使用同一张新位图。
      const resized = await createCanvasSurface({
        id: canvasId.value,
        component: instance?.proxy,
        size,
        isCancelled: () => token !== lifecycle
      })
      if (!isCurrent()) {
        resized.dispose()
        return
      }
      target.dispose()
      target = resized
      surface = resized
    }
    // #endif
    target.prepare(size)
    // #ifdef APP-IOS || MP-ALIPAY
    preparedSize = size
    // #endif
    const context = target.context
    context.clearRect(0, 0, size, size)
    context.fillStyle = props.colorLight
    context.fillRect(0, 0, size, size)

    if (!props.text) {
      if (!isCurrent()) return
      lastDraw = { generation: drawGeneration, ok: true, degraded: false, pixelSize: Math.round(size * target.dpr) }
      return
    }

    const options: QrDrawOptions = {
      text: props.text,
      size,
      correctLevel: props.correctLevel,
      colorDark: props.colorDark,
      margin: props.margin,
      logo: props.logo,
      logoWidth: props.logoWidth,
      logoHeight: props.logoHeight
    }
    let loadImage = target.loadImage
    // #ifdef MP-ALIPAY
    if (props.logo && detectCanvasExportTarget() === 'alipay-temp-file') {
      loadImage = async (src) => target.loadImage(await resolveAlipayCanvasImageSource(src))
    }
    // #endif
    const result = await drawQrModules(context, options, { loadImage, isCurrent, encode: encoder.encode })
    if (!isCurrent() || result.cancelled) return

    if (result.logoError) {
      const error = new QrCodeError('logo', result.logoError.message, result.logoError)
      // Logo 失败时保留已绘制的二维码；明确 emit error，exportImage 仍可导出可扫描的码。
      lastDraw = { generation: drawGeneration, ok: true, degraded: true, pixelSize: Math.round(size * target.dpr), error }
      emitError(error)
      return
    }
    lastDraw = { generation: drawGeneration, ok: true, degraded: false, pixelSize: Math.round(size * target.dpr) }
  } catch (error) {
    if (!isCurrent()) return
    const mapped = toQrDrawError(error)
    lastDraw = { generation: drawGeneration, ok: false, degraded: false, error: mapped }
    emitError(mapped)
  }
}

/**
 * 导出规则：
 * 1. 等待初始化完成；
 * 2. 等待调用时的最新代次绘制完成；等待期间若有新代次，继续追到最新；
 * 3. 导出前再次核对代次与绘制结果，失败明确 reject；
 * 4. 写盘/生成临时文件期间若有新代次，删除本次未交付文件并追到最新绘制；
 * 5. 并发导出各自独立，共享同一最新绘制；卸载后全部 reject。
 *
 * 返回结果按平台区分：Web 为可显示的 PNG data URL；App/微信为本地 PNG
 * 路径。已成功返回给调用方的路径不会因组件卸载被删除，调用方负责使用与清理。
 */
async function exportImage(): Promise<string> {
  if (destroyed) throw new QrCodeError('cancelled', '组件已卸载')
  const token = lifecycle
  const readyOk = await readyDeferred.promise
  await nextTick()
  if (token !== lifecycle) throw new QrCodeError('cancelled', '组件已卸载')
  if (!readyOk || !surface) throw initError ?? new QrCodeError('canvas', 'Canvas 尚未就绪')

  try {
    for (let attempt = 0; attempt < MAX_EXPORT_ATTEMPTS; attempt++) {
      await nextTick()
      if (token !== lifecycle || !surface) throw new QrCodeError('cancelled', '组件已卸载')

      let targetGeneration = generation
      await currentDraw
      while (generation !== targetGeneration) {
        if (token !== lifecycle) throw new QrCodeError('cancelled', '组件已卸载')
        targetGeneration = generation
        await currentDraw
      }

      if (token !== lifecycle || !surface) throw new QrCodeError('cancelled', '组件已卸载')
      if (!lastDraw.ok || lastDraw.generation !== targetGeneration || !lastDraw.pixelSize) {
        throw lastDraw.error ?? new QrCodeError('export', '当前绘制尚未完成')
      }
      const pixelSize = lastDraw.pixelSize
      let delivered: DeliveredCanvasExport
      // #ifdef MP-ALIPAY
      if (detectCanvasExportTarget() === 'alipay-temp-file') {
        delivered = await deliverAlipayCanvasPng(surface.canvas, canvasId.value, pixelSize, pixelSize, () => token !== lifecycle)
      } else {
        // #endif
        const dataUrl = await surface.exportPng(pixelSize)
        if (token !== lifecycle) throw new QrCodeError('cancelled', '组件已卸载')

        // toDataURL 期间可能又发生绘制。先让 watcher 落地，再决定是否交付。
        await nextTick()
        if (generation !== targetGeneration) continue

        delivered = await deliverCanvasPng(dataUrl, {
          canvas: surface.canvas,
          canvasId: canvasId.value,
          // #ifdef MP-WEIXIN
          nodeCache: exportNodeCache,
          // #endif
          component: instance?.proxy,
          expectedPixelSize: pixelSize,
          isCancelled: () => token !== lifecycle
        })
        // #ifdef MP-ALIPAY
      }
      // #endif
      if (token !== lifecycle) {
        await delivered.cleanup()
        throw new QrCodeError('cancelled', '组件已卸载')
      }

      // 写盘/临时文件生成期间可能又有新绘制；未交付的文件不能留下，也不能返回旧结果。
      await nextTick()
      if (generation !== targetGeneration) {
        await delivered.cleanup()
        continue
      }
      return delivered.value
    }
    throw new QrCodeError('export', '导出期间二维码持续更新，请稍后重试')
  } catch (error) {
    if (error instanceof QrCodeError) throw error
    throw toQrCodeError(error, 'export')
  }
}

function handleClick(event: Event) {
  emit('click', event)
}

function emitError(error: QrCodeError) {
  emit('error', error)
}

function toQrDrawError(error: unknown): QrCodeError {
  if (error instanceof QrCodeError) return error
  if (error instanceof QrDrawError) return new QrCodeError(error.stage, error.message, error)
  return toQrCodeError(error, 'canvas')
}

function normalizeSize(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

function createCanvasId() {
  canvasSequence += 1
  const random = Math.random().toString(36).slice(2, 8)
  return `wd-qr-code-${Date.now().toString(36)}-${canvasSequence}-${random}`
}

function resolveReady(value: boolean) {
  if (readySettled) return
  readySettled = true
  readyDeferred.resolve(value)
}

function createDeferred() {
  let resolve!: (value: boolean) => void
  const promise = new Promise<boolean>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

defineExpose<QrCodeExpose>({ exportImage })
</script>

<style lang="scss">
@use './index.scss';
</style>

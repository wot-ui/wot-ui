<template>
  <view :class="rootClass" :style="props.customStyle" @click="handleClick">
    <!-- #ifdef MP-WEIXIN -->
    <canvas type="2d" :id="canvasId" :style="canvasStyle" />
    <!-- #endif -->
    <!-- #ifndef MP-WEIXIN -->
    <canvas :id="canvasId" :canvas-id="canvasId" :width="canvasSize" :height="canvasSize" :style="canvasStyle" />
    <!-- #endif -->
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-qr-code',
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
import { addUnit, getSystemInfo, uuid } from '../../common/util'
// #ifdef MP-WEIXIN
import { canvas2dAdapter, createWechatCanvasQuery } from '../../common/canvasHelper'
// #endif
import { generateQRCode, QRErrorCorrectLevel } from './qrcode'
import { qrCodeProps, type QrCodeExpose } from './types'

// #ifdef H5
import { createCanvasSizeWaiter } from '../../common/canvasHelper'
const canvasSizeWaiter = createCanvasSizeWaiter()
// #endif

// #ifdef MP-WEIXIN
const canvasQuery = createWechatCanvasQuery()
// #endif

const props = defineProps(qrCodeProps)
const emit = defineEmits<{
  click: [event: Event]
  error: [error: unknown]
}>()

const { proxy } = getCurrentInstance() as any
const rootClass = computed(() => `wd-qr-code ${props.customClass}`)
const canvasStyle = computed(() => ({
  width: addUnit(props.size),
  height: addUnit(props.size)
}))

const canvasId = ref(props.canvasId || `wd-qr-code-${uuid()}`)
const canvasNode = ref<any>(null)
const canvasCtx = ref<UniApp.CanvasContext | null>(null)
const pixelRatio = ref(1)
let initializing = true
let drawTask: Promise<void> = Promise.resolve()
let drawError: unknown = null
let drawReady = false
let disposed = false
const canvasSize = computed(() => {
  let size = props.size
  // #ifdef MP-ALIPAY
  size *= pixelRatio.value
  // #endif
  return size
})

watch(
  [
    () => props.text,
    () => props.size,
    () => props.correctLevel,
    () => props.colorDark,
    () => props.colorLight,
    () => props.margin,
    () => props.logo,
    () => props.logoWidth,
    () => props.logoHeight,
    () => props.dotType,
    () => props.dotScale,
    () => props.enableGradient,
    () => props.gradientColor,
    () => props.gradientColors,
    () => props.gradientDirection,
    () => props.logoBackgroundColor,
    () => props.logoRadius,
    () => props.logoBorderColor,
    () => props.logoBorderWidth,
    () => props.backgroundImage
  ],
  (values, oldValues) => {
    if (!initializing) {
      // #ifdef MP-ALIPAY
      if (values[1] !== oldValues[1]) {
        canvasCtx.value = null
      }
      // #endif
      requestDraw()
    }
  },
  { deep: true, flush: 'post' }
)

onBeforeMount(() => {
  // #ifdef H5 || MP-ALIPAY
  pixelRatio.value = getSystemInfo().pixelRatio || 1
  // #endif
})

onMounted(() => {
  // 导出也必须等待微信异步节点查询，不能只等待查询完成后的绘制。
  drawTask = nextTick(draw)
})

onBeforeUnmount(() => {
  disposed = true
  // #ifdef MP-WEIXIN
  canvasQuery.cancel()
  // #endif
  // #ifdef H5
  canvasSizeWaiter.cancel()
  // #endif
})

function requestDraw() {
  // #ifdef H5
  canvasSizeWaiter.cancel()
  // #endif
  drawTask = draw()
}

async function draw() {
  if (disposed) return
  drawError = null
  drawReady = false

  try {
    // #ifdef MP-WEIXIN
    if (!canvasNode.value) {
      initializing = true
      const canvas = await canvasQuery.query(proxy, canvasId.value)
      if (disposed) return
      if (!canvas) throw new Error('Canvas node not found')
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Failed to get canvas context')
      canvasNode.value = canvas
      canvasCtx.value = canvas2dAdapter(context as unknown as CanvasRenderingContext2D)
    }
    syncWechatCanvas()
    // #endif
    initializing = false

    // #ifdef H5
    const pendingSize = canvasSizeWaiter.wait(proxy.$el)
    if (pendingSize && !(await pendingSize)) return
    // #endif

    let ctx = canvasCtx.value
    // #ifndef MP-WEIXIN
    if (!ctx) {
      const alipay = (globalThis as any).my
      ctx = alipay?.createCanvasContext ? alipay.createCanvasContext(canvasId.value) : uni.createCanvasContext(canvasId.value, proxy)
      // #ifdef MP-ALIPAY
      ctx?.scale(pixelRatio.value, pixelRatio.value)
      // #endif
      canvasCtx.value = ctx
    }
    // #endif

    if (!ctx) {
      throw new Error('Canvas context not available')
    }

    ctx.clearRect(0, 0, props.size, props.size)
    ctx.setFillStyle(props.colorLight)
    ctx.fillRect(0, 0, props.size, props.size)

    if (!props.text) {
      // #ifndef MP-WEIXIN
      await flushCanvas(ctx)
      // #endif
      drawReady = true
      return
    }

    const errorCorrectLevel = QRErrorCorrectLevel[props.correctLevel as keyof typeof QRErrorCorrectLevel] || QRErrorCorrectLevel.H
    const modules = generateQRCode(props.text, { errorCorrectLevel }).modules

    const tileW = (props.size - props.margin * 2) / modules.length
    const tileH = (props.size - props.margin * 2) / modules.length

    if (props.backgroundImage) {
      try {
        await drawImage(ctx, props.backgroundImage, 0, 0, props.size, props.size)
      } catch (error) {
        emit('error', error)
      }
    }

    if (props.enableGradient) {
      const gradient = createGradient(ctx)
      ctx.setFillStyle(gradient)
    } else {
      ctx.setFillStyle(props.colorDark)
    }

    const hasModule = (row: number, col: number) => {
      return row >= 0 && row < modules.length && col >= 0 && col < modules[row].length && modules[row][col]
    }

    if (props.dotType === 'square' && props.dotScale === 1) {
      drawSquareModules(ctx, modules, tileW, tileH)
    } else {
      const shouldBatchPath = props.dotType !== 'square'
      if (shouldBatchPath) {
        ctx.beginPath()
      }

      for (let row = 0; row < modules.length; row++) {
        for (let col = 0; col < modules[row].length; col++) {
          if (!modules[row][col]) continue

          const x = Math.ceil(col * tileW) + props.margin
          const y = Math.ceil(row * tileH) + props.margin
          const width = Math.ceil((col + 1) * tileW) - Math.ceil(col * tileW)
          const height = Math.ceil((row + 1) * tileH) - Math.ceil(row * tileH)
          const scaledWidth = width * props.dotScale
          const scaledHeight = height * props.dotScale
          const scaledX = x + (width - scaledWidth) / 2
          const scaledY = y + (height - scaledHeight) / 2

          if (props.dotType === 'dots') {
            const centerX = scaledX + scaledWidth / 2
            const centerY = scaledY + scaledHeight / 2
            const radius = scaledWidth / 2
            ctx.moveTo(centerX + radius, centerY)
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
            continue
          }

          if (props.dotType === 'rounded') {
            drawRoundedRect(ctx, scaledX, scaledY, scaledWidth, scaledHeight, scaledWidth * 0.25, false)
            continue
          }

          if (props.dotType === 'liquid') {
            const radius = scaledWidth * 0.5
            const top = hasModule(row - 1, col)
            const bottom = hasModule(row + 1, col)
            const left = hasModule(row, col - 1)
            const right = hasModule(row, col + 1)
            const tl = !top && !left ? radius : 0
            const tr = !top && !right ? radius : 0
            const br = !bottom && !right ? radius : 0
            const bl = !bottom && !left ? radius : 0
            drawRoundedRect(ctx, scaledX, scaledY, scaledWidth, scaledHeight, [tl, tr, br, bl], false)
            continue
          }

          ctx.fillRect(scaledX, scaledY, scaledWidth, scaledHeight)
        }
      }

      if (shouldBatchPath) {
        ctx.fill()
      }
    }

    if (props.logo) {
      await drawLogo(ctx)
    }

    // #ifndef MP-WEIXIN
    await flushCanvas(ctx)
    // #endif
    drawReady = true
  } catch (error) {
    if (disposed) return
    initializing = false
    drawError = error
    emit('error', error)
  }
}

// #ifndef MP-WEIXIN
function flushCanvas(ctx: UniApp.CanvasContext) {
  return new Promise<void>((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      resolve()
    }

    try {
      ctx.draw(false, done)
    } catch (error) {
      void error
      ctx.draw(false)
    }

    // H5 上部分实现不会触发 draw 回调，兜底在下一帧后继续流程。
    setTimeout(done, 16)
  })
}
// #endif

// #ifdef MP-WEIXIN
function syncWechatCanvas() {
  const canvas = toRaw(canvasNode.value)
  const ctx = canvasCtx.value as unknown as CanvasRenderingContext2D | null
  if (!canvas || !ctx) return

  const dpr = uni.getWindowInfo ? uni.getWindowInfo().pixelRatio : uni.getSystemInfoSync().pixelRatio
  const width = props.size * dpr
  const height = props.size * dpr
  pixelRatio.value = dpr

  if (canvas.width !== width) {
    canvas.width = width
  }
  if (canvas.height !== height) {
    canvas.height = height
  }

  if (typeof ctx.setTransform === 'function') {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  } else if (typeof ctx.resetTransform === 'function') {
    ctx.resetTransform()
  } else {
    canvas.width = width
    canvas.height = height
  }

  ctx.scale(dpr, dpr)
}
// #endif

function createGradient(ctx: UniApp.CanvasContext) {
  if (props.gradientDirection === 'horizontal') {
    return createGradientWithStops(ctx.createLinearGradient(0, 0, props.size, 0))
  }
  if (props.gradientDirection === 'vertical') {
    return createGradientWithStops(ctx.createLinearGradient(0, 0, 0, props.size))
  }
  if (typeof props.gradientDirection === 'number') {
    const angle = (props.gradientDirection * Math.PI) / 180
    const center = props.size / 2
    const radius = (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle))) * center
    const x0 = center - Math.cos(angle) * radius
    const y0 = center - Math.sin(angle) * radius
    const x1 = center + Math.cos(angle) * radius
    const y1 = center + Math.sin(angle) * radius
    return createGradientWithStops(ctx.createLinearGradient(x0, y0, x1, y1))
  }

  return createGradientWithStops(ctx.createLinearGradient(0, 0, props.size, props.size))
}

function createGradientWithStops(gradient: CanvasGradient) {
  if (props.gradientColors.length > 0) {
    const lastIndex = Math.max(props.gradientColors.length - 1, 1)
    props.gradientColors.forEach((color, index) => {
      gradient.addColorStop(index / lastIndex, color)
    })
    return gradient
  }

  gradient.addColorStop(0, props.colorDark)
  gradient.addColorStop(1, props.gradientColor)
  return gradient
}

function drawSquareModules(ctx: UniApp.CanvasContext, modules: boolean[][], tileW: number, tileH: number) {
  for (let row = 0; row < modules.length; row++) {
    let runStart = -1
    for (let col = 0; col <= modules[row].length; col++) {
      if (modules[row][col]) {
        if (runStart === -1) {
          runStart = col
        }
        continue
      }
      if (runStart === -1) continue

      const x = Math.ceil(runStart * tileW) + props.margin
      const y = Math.ceil(row * tileH) + props.margin
      const width = Math.ceil(col * tileW) - Math.ceil(runStart * tileW)
      const height = Math.ceil((row + 1) * tileH) - Math.ceil(row * tileH)
      ctx.fillRect(x, y, width, height)
      runStart = -1
    }
  }
}

function drawRoundedRect(
  ctx: UniApp.CanvasContext,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number | number[],
  shouldBeginPath = true
) {
  const [tl, tr, br, bl] = Array.isArray(radius) ? radius : [radius, radius, radius, radius]
  if (shouldBeginPath) {
    ctx.beginPath()
  }
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + width - tr, y)
  ctx.arc(x + width - tr, y + tr, tr, 1.5 * Math.PI, 0)
  ctx.lineTo(x + width, y + height - br)
  ctx.arc(x + width - br, y + height - br, br, 0, 0.5 * Math.PI)
  ctx.lineTo(x + bl, y + height)
  ctx.arc(x + bl, y + height - bl, bl, 0.5 * Math.PI, Math.PI)
  ctx.lineTo(x, y + tl)
  ctx.arc(x + tl, y + tl, tl, Math.PI, 1.5 * Math.PI)
  ctx.closePath()
}

async function drawImage(ctx: UniApp.CanvasContext, src: string, x: number, y: number, width: number, height: number) {
  // #ifdef MP-WEIXIN
  if (canvasNode.value?.createImage) {
    try {
      await drawImageWithCreateImage(ctx, src, x, y, width, height)
      return
    } catch (error) {
      console.warn('[wot ui] warning(wd-qr-code): createImage failed, fallback to getImageInfo', error)
    }
  }
  // #endif

  try {
    await drawImageWithGetImageInfo(ctx, src, x, y, width, height)
  } catch (error) {
    ctx.drawImage(src, x, y, width, height)
    void error
  }
}

function drawImageWithCreateImage(ctx: UniApp.CanvasContext, src: string, x: number, y: number, width: number, height: number) {
  return new Promise<void>((resolve, reject) => {
    const canvas = toRaw(canvasNode.value)
    const image = canvas.createImage()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      ctx.drawImage(image, x, y, width, height)
      resolve()
    }
    image.onerror = (error: unknown) => reject(error)
    setImageSource(image, src)
  })
}

function drawImageWithGetImageInfo(ctx: UniApp.CanvasContext, src: string, x: number, y: number, width: number, height: number) {
  return new Promise<void>((resolve, reject) => {
    uni.getImageInfo({
      src,
      success: (res) => {
        ctx.drawImage(res.path, x, y, width, height)
        resolve()
      },
      fail: reject
    })
  })
}

function setImageSource(image: any, src: string) {
  if (src.startsWith('wxfile://') || src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
    image.src = src
    return
  }

  // #ifdef MP-WEIXIN
  const fs = wx.getFileSystemManager()
  try {
    fs.accessSync(src)
  } catch (error) {
    void error
  }
  // #endif

  image.src = src
}

async function drawLogo(ctx: UniApp.CanvasContext) {
  const logoWidth = props.logoWidth || props.size * 0.2
  const logoHeight = props.logoHeight || logoWidth
  const logoX = (props.size - logoWidth) / 2
  const logoY = (props.size - logoHeight) / 2

  // #ifdef MP-WEIXIN
  if (canvasNode.value?.createImage) {
    try {
      await drawLogoWithCreateImage(ctx, logoX, logoY, logoWidth, logoHeight)
      return
    } catch (error) {
      console.warn('[wot ui] warning(wd-qr-code): logo createImage failed, fallback to getImageInfo', error)
    }
  }
  // #endif

  try {
    await drawLogoWithGetImageInfo(ctx, logoX, logoY, logoWidth, logoHeight)
  } catch (error) {
    drawLogoContent(ctx, props.logo, logoX, logoY, logoWidth, logoHeight)
    void error
  }
}

function drawLogoWithCreateImage(ctx: UniApp.CanvasContext, x: number, y: number, width: number, height: number) {
  return new Promise<void>((resolve, reject) => {
    const canvas = toRaw(canvasNode.value)
    const image = canvas.createImage()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        drawLogoContent(ctx, image, x, y, width, height)
        resolve()
      } catch (error) {
        reject(error)
      }
    }
    image.onerror = (error: unknown) => reject(error)
    setImageSource(image, props.logo)
  })
}

function drawLogoWithGetImageInfo(ctx: UniApp.CanvasContext, x: number, y: number, width: number, height: number) {
  return new Promise<void>((resolve, reject) => {
    uni.getImageInfo({
      src: props.logo,
      success: (res) => {
        try {
          drawLogoContent(ctx, res.path, x, y, width, height)
          resolve()
        } catch (error) {
          reject(error)
        }
      },
      fail: reject
    })
  })
}

function drawLogoContent(ctx: UniApp.CanvasContext, image: any, x: number, y: number, width: number, height: number) {
  const padding = 4
  const boxX = x - padding
  const boxY = y - padding
  const boxWidth = width + padding * 2
  const boxHeight = height + padding * 2
  const radius = props.logoRadius || 0
  const borderWidth = props.logoBorderWidth || 0
  const backgroundColor = props.logoBackgroundColor || '#ffffff'
  const borderColor = props.logoBorderColor || 'transparent'

  if (backgroundColor || borderWidth > 0) {
    drawRoundedRect(ctx, boxX, boxY, boxWidth, boxHeight, radius)
    if (backgroundColor) {
      ctx.setFillStyle(backgroundColor)
      ctx.fill()
    }
    if (borderWidth > 0) {
      ctx.setLineWidth(borderWidth)
      ctx.setStrokeStyle(borderColor)
      ctx.stroke()
    }
  }

  ctx.save()
  if (radius > 0) {
    const innerRadius = Math.max(0, radius - padding)
    drawRoundedRect(ctx, x, y, width, height, innerRadius)
    ctx.clip()
  }
  ctx.drawImage(image, x, y, width, height)
  ctx.restore()
}

async function exportImage(): Promise<string> {
  let task: Promise<void>
  do {
    await nextTick()
    task = drawTask
    await task
    await nextTick()
  } while (task !== drawTask)
  if (disposed) throw new Error('QR code disposed')
  if (drawError || !drawReady) throw drawError || new Error('QR code is not ready for export')

  return new Promise<string>((resolve, reject) => {
    const exportSize = props.size * pixelRatio.value
    let sourceSize = exportSize
    // #ifdef H5
    sourceSize = props.size
    // #endif
    const options: UniApp.CanvasToTempFilePathOptions = {
      canvasId: canvasId.value,
      width: sourceSize,
      height: sourceSize,
      destWidth: exportSize,
      destHeight: exportSize,
      success: (res) => {
        let tempFilePath = res.tempFilePath
        // #ifdef MP-DINGTALK
        tempFilePath = (res as any).filePath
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
    if (canvasNode.value) {
      ;(options as any).canvas = toRaw(canvasNode.value)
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

function handleClick(event: Event) {
  emit('click', event)
}

defineExpose<QrCodeExpose>({
  exportImage
})
</script>

<style lang="scss">
@use './index.scss';
</style>

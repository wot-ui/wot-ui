<template>
  <view :id="rootId" ref="rootRef" :class="rootClass" :style="rootStyle">
    <template v-if="nativeSvgImage">
      <view v-for="block in nativeImageBlocks" :key="block.key" :style="block.style">
        <image
          v-for="tile in block.tiles"
          :key="tile.key"
          :src="tile.src"
          :style="tile.style"
          mode="scaleToFill"
          @error="handleNativeImageError(tile.src, tile.generation)"
        />
      </view>
    </template>
    <!-- 微信 Canvas 原生层在开发者工具中滚动位置滞留，用同次绘制的快照参与普通布局。 -->
    <image
      v-if="usesCanvasSnapshot && canvasSnapshot"
      :src="canvasSnapshot"
      mode="scaleToFill"
      style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none"
    />
    <canvas v-if="!nativeSvgImage" :id="canvasId" class="wd-watermark__canvas" :style="canvasStyle" @ready="handleCanvasReady" />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebWatermarkTheme } from '../../styles/generated/theme-web-watermark.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { resolveWatermarkTokens } from './local-tokens'
import { watermarkProps } from './types'
import { drawWatermarkImage, drawWatermarkText, resolveWatermarkTileGeometry } from './draw'
import { createWatermarkCanvasSurface, createWatermarkId, type WatermarkCanvasSurface, type WatermarkImageHandle } from './canvas'
import {
  createWatermarkResizeObserver,
  readWatermarkRect,
  readWatermarkWindowSize,
  resolveWatermarkObserverTarget,
  type WatermarkRect,
  type WatermarkResizeObserverHandle
} from './measure'

defineOptions({ name: 'wd-watermark', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(watermarkProps)
const instance = getCurrentInstance()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebWatermarkTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebWatermarkTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext

const tokens = computed(() => resolveWatermarkTokens(themeTokens.value))
const rootId = createWatermarkId('root')
const canvasId = createWatermarkId('canvas')
const rootRef = ref<unknown>(null)
let usesCanvasSnapshot = false
// #ifdef MP-WEIXIN
usesCanvasSnapshot = true
// #endif
const canvasSnapshot = ref('')

const areaWidth = ref(0)
const areaHeight = ref(0)
const failedNativeImage = ref('')
const nativeImageGeneration = ref(0)
let supportsNativeSvg = false
// #ifdef APP
supportsNativeSvg = true
// #endif
/** iOS Canvas 能触发 SVG onload 却不绘制像素；原生 image 支持 SVG，保留原资源及平铺几何。 */
const nativeSvgImage = computed(() => supportsNativeSvg && (/\.svg(?:[?#]|$)/i.test(props.image) || /^data:image\/svg\+xml/i.test(props.image)))
const nativeImageBlocks = computed(() => {
  if (!nativeSvgImage.value || failedNativeImage.value === props.image) return []
  const geometry = resolveWatermarkTileGeometry({
    width: props.width,
    height: props.height,
    gutterX: props.gutterX,
    gutterY: props.gutterY,
    layout: props.layout,
    areaWidth: areaWidth.value,
    areaHeight: areaHeight.value
  })
  if (!geometry) return []
  const width = Math.max(0, props.imageWidth)
  const height = Math.max(0, props.imageHeight)
  if (!Number.isFinite(width) || !Number.isFinite(height) || width === 0 || height === 0) return []
  // SVG 原生节点比 Canvas 指令更重，最多256块/512图片；避免病态小tile耗尽原生视图。
  return geometry.blocks.slice(0, 256).map((block, index) => ({
    key: `${nativeImageGeneration.value}:${index}`,
    style: `position:absolute;left:${block.x}px;top:${block.y}px;width:${geometry.blockWidth}px;height:${geometry.blockHeight}px;overflow:hidden;pointer-events:none;`,
    tiles: geometry.copies.map((copy, copyIndex) => ({
      key: copyIndex,
      src: props.image,
      generation: nativeImageGeneration.value,
      style: `position:absolute;left:${copy.x - width / 2}px;top:${copy.y - height / 2}px;width:${width}px;height:${height}px;transform:rotate(${
        props.rotate
      }deg);transform-origin:center center;pointer-events:none;`
    }))
  }))
})

function handleNativeImageError(src: string, generation: number) {
  if (generation === nativeImageGeneration.value && src === props.image) failedNativeImage.value = src
}

watch(
  () => props.image,
  () => {
    nativeImageGeneration.value++
    failedNativeImage.value = ''
    cachedImage = null
  },
  { flush: 'sync' }
)

/**
 * 透明度：显式传入时（包括 0）原样输出；否则用旧版组件令牌，最终仍是具体值。
 * 不把 `var(...)` 透传到原生样式。
 */
const resolvedOpacity = computed(() => {
  const value = props.opacity
  if (value !== undefined && value !== null && Number.isFinite(Number(value))) return String(value)
  return tokens.value.opacity
})

const rootClass = computed(() => {
  const classes = ['wd-watermark']
  if (props.fullScreen) classes.push('is-fullscreen')
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})

/**
 * 根节点语义直接内联，避免依赖样式注入顺序：
 * - fixed 在 App 会被视为页面根节点子元素布局，全屏不随长页面漂移；
 * - 局部使用 absolute 铺满最近的定位祖先，由祖先或自身 overflow 裁切；
 * - pointer-events:none 让底下 Switch/Checkbox/Radio 仍可命中；
 * - customStyle 永远最后拼接，保留用户覆盖优先级。
 */
const rootStyle = computed(() => {
  const position = props.fullScreen ? 'fixed' : 'absolute'
  const style = `position:${position};left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;`
  return `${style}z-index:${props.zIndex};opacity:${resolvedOpacity.value};${props.customStyle}`
})

const canvasStyle = computed(() => {
  const left = usesCanvasSnapshot ? -10000 : 0
  if (areaWidth.value > 0 && areaHeight.value > 0) {
    return `position:absolute;left:${left}px;top:0;width:${areaWidth.value}px;height:${areaHeight.value}px;pointer-events:none;`
  }
  return `position:absolute;left:${left}px;top:0;width:100%;height:100%;pointer-events:none;`
})

let surface: WatermarkCanvasSurface | null = null
let cachedImage: { src: string; target: WatermarkCanvasSurface; promise: Promise<WatermarkImageHandle> } | null = null
let measured: WatermarkRect | null = null
/** 卸载代次：所有异步回调据此判断是否还能提交绘制。 */
let lifecycle = 0
/** 每次 props/尺寸变化递增；只有最新代次允许落笔。 */
let renderVersion = 0
let mounted = false
let destroyed = false
let visible = true
let initializing = false
let retryAfterReady = false
let pendingRender = false
let windowResizeBound = false
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let rootObserver: WatermarkResizeObserverHandle | null = null

watch(
  () => [
    props.content,
    props.image,
    props.imageWidth,
    props.imageHeight,
    props.width,
    props.height,
    props.gutterX,
    props.gutterY,
    props.color,
    props.size,
    props.fontStyle,
    props.fontWeight,
    props.fontFamily,
    props.rotate,
    props.layout,
    // 全屏切换会改变根节点矩形，必须重新测量。
    props.fullScreen,
    props.customStyle,
    props.customClass
  ],
  (next, previous) => requestRender(next.slice(-3).some((value, index) => value !== previous.slice(-3)[index])),
  { flush: 'post' }
)

onMounted(() => {
  mounted = true
  nextTick(() => {
    bindWindowResize()
    // 微信模板 ref 是组件代理，不接入 DOM/UniElement 尺寸观察器。
    // #ifndef MP-WEIXIN
    setupRootObserver()
    // #endif
    void ensureSurface()
  })
})

onHide(() => {
  visible = false
  // 页面隐藏后，迟到的图片/测量结果不得再落笔。
  renderVersion++
})

onShow(() => {
  visible = true
  if (!mounted || destroyed) return
  if (surface || pendingRender) requestRender(true)
  else void ensureSurface()
})

onBeforeUnmount(() => {
  mounted = false
  destroyed = true
  visible = false
  lifecycle++
  renderVersion++
  pendingRender = false
  unbindWindowResize()
  disconnectRootObserver()
  if (resizeTimer !== null) {
    clearTimeout(resizeTimer)
    resizeTimer = null
  }
  if (surface) {
    surface.dispose()
    surface = null
  }
  measured = null
  cachedImage = null
})

/** 支付宝等平台要求 canvas 就绪后再取上下文；已初始化时不重复创建。 */
function handleCanvasReady() {
  if (destroyed) return
  // 如果 ready 早于第一次获取的失败回调，保留一次重新获取机会。
  if (initializing) {
    retryAfterReady = true
    return
  }
  void ensureSurface()
}

async function ensureSurface() {
  if (nativeSvgImage.value) {
    requestRender(true)
    return
  }
  if (!mounted || destroyed || initializing || surface) return
  initializing = true
  const token = lifecycle
  try {
    const created = await createWatermarkCanvasSurface({
      id: canvasId,
      component: instance?.proxy,
      isCancelled: () => token !== lifecycle
    })
    if (token !== lifecycle || destroyed) {
      created.dispose()
      return
    }
    surface = created
    requestRender(true)
  } catch {
    // 上下文缺失/节点未就绪/超时：保持透明，等待 @ready 或下一次 props 变化重试。
  } finally {
    if (token === lifecycle) {
      initializing = false
      const shouldRetry = retryAfterReady
      retryAfterReady = false
      if (shouldRetry && !surface && !destroyed) void ensureSurface()
    }
  }
}

/** 合并请求：即使连续多次变化，也只有最新 renderVersion 能提交。 */
function requestRender(remeasure: boolean) {
  if (!mounted || destroyed) return
  if (remeasure) measured = null
  renderVersion++
  const version = renderVersion
  if (!visible) {
    pendingRender = true
    return
  }
  void render(version)
}

async function render(version: number) {
  if (version !== renderVersion || destroyed) return
  if (!visible) {
    pendingRender = true
    return
  }
  const target = surface
  if (!target && !nativeSvgImage.value) {
    void ensureSurface()
    return
  }

  let rect = measured
  if (!rect) {
    rect = await measureArea(version)
    if (version !== renderVersion || destroyed || target !== surface) return
    if (!rect) return
    measured = rect
    areaWidth.value = rect.width
    areaHeight.value = rect.height
  }
  if (rect.width <= 0 || rect.height <= 0) return

  pendingRender = false

  if (nativeSvgImage.value) {
    if (surface) {
      surface.dispose()
      surface = null
      cachedImage = null
    }
    return
  }
  if (!target) return

  if (props.image) {
    let image: WatermarkImageHandle | null = null
    try {
      const src = props.image
      if (!cachedImage || cachedImage.src !== src || cachedImage.target !== target) {
        const entry = { src, target, promise: target.loadImage(src) }
        cachedImage = entry
        // 失败不缓存；后续属性更新仍可重试同一资源。
        void entry.promise.catch(() => {
          if (cachedImage === entry) cachedImage = null
        })
      }
      image = await cachedImage.promise
    } catch {
      image = null
    }
    // 快速连续切换图片时，只允许最新代次落笔；旧图晚到直接丢弃。
    if (version !== renderVersion || destroyed || target !== surface) return
    if (!image) {
      clearCanvas(target, rect)
      return
    }
    try {
      target.prepare(rect.width, rect.height)
      drawWatermarkImage(target.context, image, {
        areaWidth: rect.width,
        areaHeight: rect.height,
        width: props.width,
        height: props.height,
        gutterX: props.gutterX,
        gutterY: props.gutterY,
        layout: props.layout,
        imageWidth: props.imageWidth,
        imageHeight: props.imageHeight,
        rotate: props.rotate
      })
      target.context.draw?.()
      updateCanvasSnapshot(target)
    } catch {
      canvasSnapshot.value = ''
      // 绘制失败保持透明，不用上一帧冒充新内容。
    }
    return
  }

  try {
    target.prepare(rect.width, rect.height)
    drawWatermarkText(target.context, {
      areaWidth: rect.width,
      areaHeight: rect.height,
      width: props.width,
      height: props.height,
      gutterX: props.gutterX,
      gutterY: props.gutterY,
      layout: props.layout,
      content: props.content,
      color: props.color,
      size: props.size,
      fontStyle: props.fontStyle,
      fontWeight: props.fontWeight,
      fontFamily: props.fontFamily,
      rotate: props.rotate
    })
    target.context.draw?.()
    updateCanvasSnapshot(target)
  } catch {
    canvasSnapshot.value = ''
    // 同上：异常不抛到页面，也不留下永久 pending。
  }
}

function updateCanvasSnapshot(target: WatermarkCanvasSurface) {
  if (!usesCanvasSnapshot) return
  try {
    canvasSnapshot.value = target.toDataURL()
  } catch {
    canvasSnapshot.value = ''
  }
}

function clearCanvas(target: WatermarkCanvasSurface, rect: WatermarkRect) {
  try {
    target.prepare(rect.width, rect.height)
    target.context.clearRect(0, 0, rect.width, rect.height)
    target.context.draw?.()
    updateCanvasSnapshot(target)
  } catch {
    // 清空失败也不能阻断后续 props 变化的重建。
  }
}

/**
 * 读取根节点尺寸。挂载初期可能还没完成布局，按短间隔重试（累计约 366ms）；
 * 单次查询另有 500ms 超时，失败后由下一次 props 变化、页面恢复或尺寸观察重试。
 * 全屏拿不到节点矩形时回退公开窗口尺寸；不会无限等待，也不使用永久轮询。
 */
async function measureArea(version: number): Promise<WatermarkRect | null> {
  const delays = [0, 16, 50, 100, 200]
  for (const delay of delays) {
    if (delay > 0) await wait(delay)
    if (version !== renderVersion || destroyed) return null
    const rect = await readWatermarkRect(instance?.proxy, rootId)
    if (version !== renderVersion || destroyed) return null
    if (rect) return rect
  }
  if (props.fullScreen) return readWatermarkWindowSize()
  return null
}

function wait(delay: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delay)
  })
}

function bindWindowResize() {
  const api = uni as unknown as { onWindowResize?: (handler: () => void) => void }
  if (windowResizeBound || typeof api.onWindowResize !== 'function') return
  api.onWindowResize(handleResize)
  windowResizeBound = true
}

function unbindWindowResize() {
  const api = uni as unknown as { offWindowResize?: (handler: () => void) => void }
  if (!windowResizeBound || typeof api.offWindowResize !== 'function') return
  api.offWindowResize(handleResize)
  windowResizeBound = false
}

/** 尺寸变化只做一次短合并，避免 observer 首次回调与挂载测量重复绘制。 */
function handleResize() {
  if (destroyed || resizeTimer !== null) return
  resizeTimer = setTimeout(() => {
    resizeTimer = null
    requestRender(true)
  }, 16)
}

/**
 * 局部水印跟随容器尺寸：App 用公开 UniResizeObserver，Web 用公开 ResizeObserver。
 * 两者都不可用时保留挂载测量、窗口 resize 与页面恢复路径，不降级为轮询。
 */
function setupRootObserver() {
  if (rootObserver || destroyed) return
  const target = resolveWatermarkObserverTarget(rootRef.value)
  if (!target) return
  rootObserver = createWatermarkResizeObserver(target, handleResize)
}

function disconnectRootObserver() {
  if (!rootObserver) return
  rootObserver.disconnect()
  rootObserver = null
}
</script>

<style lang="scss">
@use './index.scss';
</style>

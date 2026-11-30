import { vi } from 'vitest'

/** WdWatermark 逻辑测试共用的 Canvas / 图片桩；只记录指令，不代表原生渲染。 */

export class FakeCanvasElement {
  width = 0
  height = 0
}

export interface FakeFillRecord {
  text: string
  x: number
  y: number
  font: string
  fillStyle: string
}

export interface FakeDrawImageRecord {
  image: FakeCanvasImage
  x: number
  y: number
  width: number
  height: number
}

export class FakeContext {
  readonly canvas = new FakeCanvasElement()
  font = ''
  fillStyle = ''
  textAlign = ''
  textBaseline = ''
  /** 每个字符串的测量宽度；默认按字符数 ×10。 */
  measureWidth: ((text: string) => number) | null = null

  saves = 0
  restores = 0
  begins = 0
  clips: [number, number, number, number][] = []
  clears: [number, number, number, number][] = []
  translates: [number, number][] = []
  rotates: number[] = []
  scales: [number, number][] = []
  transforms: number[][] = []
  fills: FakeFillRecord[] = []
  drawImages: FakeDrawImageRecord[] = []

  private currentPath: [number, number, number, number] | null = null

  save() {
    this.saves += 1
  }

  restore() {
    this.restores += 1
  }

  beginPath() {
    this.begins += 1
    this.currentPath = null
  }

  rect(x: number, y: number, width: number, height: number) {
    this.currentPath = [x, y, width, height]
  }

  clip() {
    if (this.currentPath) this.clips.push(this.currentPath)
  }

  clearRect(x: number, y: number, width: number, height: number) {
    this.clears.push([x, y, width, height])
  }

  translate(x: number, y: number) {
    this.translates.push([x, y])
  }

  rotate(angle: number) {
    this.rotates.push(angle)
  }

  scale(x: number, y: number) {
    this.scales.push([x, y])
  }

  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) {
    this.transforms.push([a, b, c, d, e, f])
  }

  measureText(text: string) {
    return { width: this.measureWidth ? this.measureWidth(text) : text.length * 10 }
  }

  fillText(text: string, x: number, y: number) {
    this.fills.push({ text, x, y, font: this.font, fillStyle: this.fillStyle })
  }

  drawImage(image: FakeCanvasImage, x: number, y: number, width: number, height: number) {
    this.drawImages.push({ image, x, y, width, height })
  }
}

export class FakeCanvasImage {
  onload: (() => void) | null = null
  onerror: ((error?: unknown) => void) | null = null
  crossOrigin: string | undefined = undefined
  width = 32
  height = 32
  private value = ''

  constructor(private readonly runtime: WatermarkRuntime) {}

  set src(value: string) {
    this.value = value
    this.runtime.onImageSrc(this)
  }

  get src() {
    return this.value
  }
}

export type AcquireMode = 'success' | 'fail' | 'hang' | 'missing'
export type QueryMode = 'success' | 'fail' | 'hang'
export type ImageMode = 'load' | 'error' | 'hang'

interface AcquireOptions {
  id: string
  component?: unknown
  success?: (context: { getContext: (type: '2d') => FakeContext | null; toDataURL: () => string; createImage: () => FakeCanvasImage }) => void
  fail?: (error: { errMsg?: string } | undefined) => void
}

export interface PendingImage {
  image: FakeCanvasImage
  src: string
}

export interface WatermarkRuntime {
  /** 设备像素比。 */
  dpr: number
  /** selector query 返回的根节点尺寸；null 表示查询不到。 */
  rect: { width: number; height: number } | null
  windowSize: { width: number; height: number }
  acquireMode: AcquireMode
  snapshot: string | Error
  contextMode: 'success' | 'null'
  queryMode: QueryMode
  imageBehavior: (src: string) => ImageMode
  contexts: FakeContext[]
  images: FakeCanvasImage[]
  acquireCalls: { id: string; component: unknown }[]
  queryCalls: number
  pendingImages: PendingImage[]
  onImageSrc: (image: FakeCanvasImage) => void
  resolvePendingImage: (index: number, ok: boolean) => void
  completeAcquire: (ok: boolean) => void
  completeQuery: () => void
  emitWindowResize: () => void
  /** 安装 `uni` 全局桩。 */
  install: () => void
}

export function createWatermarkRuntime(): WatermarkRuntime {
  const contexts: FakeContext[] = []
  const images: FakeCanvasImage[] = []
  const acquireCalls: { id: string; component: unknown }[] = []
  const pendingImages: PendingImage[] = []
  const windowHandlers: (() => void)[] = []
  let pendingAcquire: AcquireOptions | null = null
  let pendingQuery: ((rects: unknown) => void) | null = null

  const runtime: WatermarkRuntime = {
    dpr: 1,
    rect: { width: 300, height: 200 },
    windowSize: { width: 375, height: 667 },
    acquireMode: 'success',
    contextMode: 'success',
    snapshot: 'data:image/png;base64,ZmFrZQ==',
    queryMode: 'success',
    imageBehavior: () => 'load',
    contexts,
    images,
    acquireCalls,
    queryCalls: 0,
    pendingImages,
    onImageSrc(image: FakeCanvasImage) {
      const mode = runtime.imageBehavior(image.src)
      if (mode === 'load') {
        queueMicrotask(() => image.onload?.())
        return
      }
      if (mode === 'error') {
        queueMicrotask(() => image.onerror?.(new Error('image load failed')))
        return
      }
      pendingImages.push({ image, src: image.src })
    },
    resolvePendingImage(index: number, ok: boolean) {
      const pending = pendingImages[index]
      if (!pending) return
      pendingImages.splice(index, 1)
      if (ok) pending.image.onload?.()
      else pending.image.onerror?.(new Error('image load failed'))
    },
    completeAcquire(ok: boolean) {
      const options = pendingAcquire
      pendingAcquire = null
      if (!options) return
      if (!ok) {
        options.fail?.({ errMsg: 'canvas id invalid.' })
        return
      }
      settleAcquire(options)
    },
    completeQuery() {
      const callback = pendingQuery
      pendingQuery = null
      callback?.(runtime.rect ? [{ ...runtime.rect, left: 0, top: 0 }] : [])
    },
    emitWindowResize() {
      for (const handler of windowHandlers.slice()) handler()
    },
    install() {
      const uniMock: Record<string, unknown> = {
        getWindowInfo: () => ({ pixelRatio: runtime.dpr, windowWidth: runtime.windowSize.width, windowHeight: runtime.windowSize.height }),
        getDeviceInfo: () => ({ devicePixelRatio: runtime.dpr }),
        getSystemInfoSync: () => ({
          pixelRatio: runtime.dpr,
          windowWidth: runtime.windowSize.width,
          windowHeight: runtime.windowSize.height
        }),
        onWindowResize: (handler: () => void) => {
          windowHandlers.push(handler)
        },
        offWindowResize: (handler: () => void) => {
          const index = windowHandlers.indexOf(handler)
          if (index >= 0) windowHandlers.splice(index, 1)
        },
        createSelectorQuery: () => {
          runtime.queryCalls += 1
          const query = {
            in: () => query,
            select: () => query,
            boundingClientRect: () => query,
            exec: (callback: (rects: unknown) => void) => {
              if (runtime.queryMode === 'success') {
                callback(runtime.rect ? [{ ...runtime.rect, left: 0, top: 0 }] : [])
                return
              }
              if (runtime.queryMode === 'fail') {
                callback([])
                return
              }
              pendingQuery = callback
            }
          }
          return query
        },
        getElementById: () => null
      }

      if (runtime.acquireMode !== 'missing') {
        uniMock.createCanvasContextAsync = (options: AcquireOptions) => {
          acquireCalls.push({ id: options.id, component: options.component })
          if (runtime.acquireMode === 'fail') {
            options.fail?.({ errMsg: 'canvas id invalid.' })
            return
          }
          if (runtime.acquireMode === 'hang') {
            pendingAcquire = options
            return
          }
          settleAcquire(options)
        }
      }

      vi.stubGlobal('uni', uniMock)
    }
  }

  function settleAcquire(options: AcquireOptions) {
    const context = runtime.contextMode === 'null' ? null : new FakeContext()
    if (context) contexts.push(context)
    options.success?.({
      getContext: () => context,
      toDataURL: () => {
        if (runtime.snapshot instanceof Error) throw runtime.snapshot
        return runtime.snapshot
      },
      createImage: () => {
        const image = new FakeCanvasImage(runtime)
        images.push(image)
        return image
      }
    })
  }

  return runtime
}

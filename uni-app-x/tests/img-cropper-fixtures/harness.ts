import { deflateSync, inflateSync } from 'node:zlib'
import { nextTick } from 'vue'

/**
 * wd-img-cropper 测试夹具：受控 Canvas 2D 光栅化 + 真实 PNG 编解码 + 假文件系统。
 *
 * 目的不是“断言 API 被调用”，而是让 drawImage / translate / rotate / scale 真正落到像素：
 * - 合成图源按坐标编码颜色（R=源 x、G=源 y），导出后可反推每个像素来自原图哪个位置；
 * - toDataURL 返回真实可解码的 PNG（微信临时文件同样写真实 PNG 字节）；
 * - `bitmapMode: 'layout'` 模拟 App 只读位图：位图 = DOM 里的 CSS 尺寸 × DPR。
 *
 * 仍然不是 Vapor、原生 Canvas 或真机测试；触摸连续性、平台编码质量与三端像素由 Codex 验收。
 */

export type RGBA = [number, number, number, number]

export interface SourceImage {
  width: number
  height: number
  /** 读取源图像素（整数坐标，越界由夹具夹取）。 */
  sample: (x: number, y: number) => RGBA
}

const sources = new Map<string, SourceImage>()

/** 注册合成图源；组件/测试都用这个 src 字符串引用。 */
export function registerSource(src: string, image: SourceImage): SourceImage {
  sources.set(src, image)
  return image
}

export function getSource(src: string): SourceImage | null {
  return sources.get(src) ?? null
}

/** 坐标编码图：R 编码源 x、G 编码源 y、B 固定 64、A 255。 */
export function createCoordinateSource(width: number, height: number): SourceImage {
  return {
    width,
    height,
    sample(x: number, y: number) {
      const sx = clampInt(x, 0, width - 1)
      const sy = clampInt(y, 0, height - 1)
      return [Math.round((255 * sx) / Math.max(1, width - 1)), Math.round((255 * sy) / Math.max(1, height - 1)), 64, 255]
    }
  }
}

/** 四象限图：便于肉眼看旋转方向（左红/右绿/上蓝/下黄）。 */
export function createQuadrantSource(width: number, height: number): SourceImage {
  return {
    width,
    height,
    sample(x: number, y: number) {
      const sx = clampInt(x, 0, width - 1)
      const sy = clampInt(y, 0, height - 1)
      const right = sx >= width / 2
      const bottom = sy >= height / 2
      if (!right && !bottom) return [214, 60, 60, 255]
      if (right && !bottom) return [60, 150, 90, 255]
      if (!right && bottom) return [60, 90, 200, 255]
      return [230, 190, 60, 255]
    }
  }
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, Math.floor(value)))
}

// #region PNG 编解码
const CRC_TABLE: number[] = []
for (let index = 0; index < 256; index++) {
  let value = index
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  CRC_TABLE[index] = value >>> 0
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function writeUint32(target: Uint8Array, offset: number, value: number) {
  target[offset] = (value >>> 24) & 0xff
  target[offset + 1] = (value >>> 16) & 0xff
  target[offset + 2] = (value >>> 8) & 0xff
  target[offset + 3] = value & 0xff
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) >>> 0) + (bytes[offset + 1] << 16) + (bytes[offset + 2] << 8) + bytes[offset + 3]
}

function pngChunk(type: string, payload: Uint8Array): Uint8Array {
  const result = new Uint8Array(12 + payload.length)
  writeUint32(result, 0, payload.length)
  for (let index = 0; index < 4; index++) result[4 + index] = type.charCodeAt(index)
  result.set(payload, 8)
  writeUint32(result, 8 + payload.length, crc32(result.slice(4, 8 + payload.length)))
  return result
}

/** RGBA 光栅编码为真实 PNG（color type 6，filter 0）。 */
export function encodePng(width: number, height: number, rgba: Uint8ClampedArray | Uint8Array): Uint8Array {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const ihdr = new Uint8Array(13)
  writeUint32(ihdr, 0, w)
  writeUint32(ihdr, 4, h)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = new Uint8Array(h * (w * 4 + 1))
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0
    for (let x = 0; x < w * 4; x++) {
      const target = y * (w * 4 + 1) + 1 + x
      const source = y * (w * 4) + x
      raw[target] = source < rgba.length ? rgba[source] : 0
    }
  }
  const idat = deflateSync(Buffer.from(raw))
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  const parts = [signature, pngChunk('IHDR', ihdr), pngChunk('IDAT', new Uint8Array(idat)), pngChunk('IEND', new Uint8Array(0))]
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const file = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    file.set(part, offset)
    offset += part.length
  }
  return file
}

export interface DecodedPng {
  width: number
  height: number
  rgba: Uint8ClampedArray
}

/** 解码本夹具产生的 PNG（8bit RGBA，filter 0-4）；只服务测试断言。 */
export function decodePng(bytes: Uint8Array): DecodedPng {
  if (!(bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71)) throw new Error('不是 PNG 字节')
  const width = readUint32(bytes, 16)
  const height = readUint32(bytes, 20)
  const colorType = bytes[25]
  if (bytes[24] !== 8 || colorType !== 6) throw new Error(`只支持 8bit RGBA PNG，实际 bitDepth=${bytes[24]} colorType=${colorType}`)
  let offset = 8
  const dataParts: Uint8Array[] = []
  while (offset + 8 <= bytes.length) {
    const length = readUint32(bytes, offset)
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7])
    const payload = bytes.slice(offset + 8, offset + 8 + length)
    if (type === 'IDAT') dataParts.push(payload)
    offset += 12 + length
    if (type === 'IEND') break
  }
  const inflated = inflateSync(Buffer.concat(dataParts.map((part) => Buffer.from(part))))
  const stride = width * 4
  const rgba = new Uint8ClampedArray(width * height * 4)
  let previous = new Uint8Array(stride)
  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (stride + 1)]
    const row = inflated.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    const current = unfilterRow(filter, row, previous, 4)
    rgba.set(current, y * stride)
    previous = current
  }
  return { width, height, rgba }
}

function unfilterRow(filter: number, row: Uint8Array, previous: Uint8Array, bpp: number): Uint8Array {
  const out = new Uint8Array(row.length)
  for (let index = 0; index < row.length; index++) {
    const left = index >= bpp ? out[index - bpp] : 0
    const up = previous[index] ?? 0
    const upLeft = index >= bpp ? previous[index - bpp] ?? 0 : 0
    let value = row[index]
    if (filter === 1) value += left
    else if (filter === 2) value += up
    else if (filter === 3) value += Math.floor((left + up) / 2)
    else if (filter === 4) value += paeth(left, up, upLeft)
    out[index] = value & 0xff
  }
  return out
}

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft
  const distanceLeft = Math.abs(estimate - left)
  const distanceUp = Math.abs(estimate - up)
  const distanceUpLeft = Math.abs(estimate - upLeft)
  if (distanceLeft <= distanceUp && distanceLeft <= distanceUpLeft) return left
  if (distanceUp <= distanceUpLeft) return up
  return upLeft
}

/** 生成带 SOF0 的 JPEG 头（尺寸可解析）；不是完整可解码图，只用于格式/尺寸校验。 */
export function createJpegBytes(width: number, height: number): Uint8Array {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const bytes = new Uint8Array(23)
  bytes.set([0xff, 0xd8], 0)
  bytes.set([0xff, 0xc0, 0x00, 0x11, 0x08], 2)
  bytes[7] = (h >> 8) & 0xff
  bytes[8] = h & 0xff
  bytes[9] = (w >> 8) & 0xff
  bytes[10] = w & 0xff
  bytes[11] = 3
  bytes.set([0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01], 12)
  bytes.set([0xff, 0xd9], 21)
  return bytes
}

export function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64')
}

export function fromBase64(value: string): Uint8Array {
  return new Uint8Array(Buffer.from(value, 'base64'))
}
// #endregion

// #region Canvas 桩
export type BitmapMode = 'element' | 'layout'
export type ToDataUrlMode = 'auto' | 'png-always' | 'empty' | 'throw'

export class FakeCanvasElement {
  readonly id: string
  readonly layoutBacked: boolean
  readonly dpr: number
  readonly toDataUrlMode: ToDataUrlMode
  readonly calls: { type?: string; quality?: number }[] = []
  private widthValue = 0
  private heightValue = 0
  private actualWidth = 0
  private actualHeight = 0
  private raster = new Uint8ClampedArray(0)

  constructor(options: { id: string; bitmapMode: BitmapMode; dpr: number; toDataUrlMode: ToDataUrlMode }) {
    this.id = options.id
    this.layoutBacked = options.bitmapMode === 'layout'
    this.dpr = options.dpr
    this.toDataUrlMode = options.toDataUrlMode
  }

  get width(): number {
    this.sync()
    return this.actualWidth
  }

  set width(value: number) {
    if (this.layoutBacked || !Number.isFinite(value) || value <= 0) return
    this.widthValue = Math.round(value)
    this.sync()
  }

  get height(): number {
    this.sync()
    return this.actualHeight
  }

  set height(value: number) {
    if (this.layoutBacked || !Number.isFinite(value) || value <= 0) return
    this.heightValue = Math.round(value)
    this.sync()
  }

  /** App 只读位图：从 DOM 的 CSS 尺寸 × DPR 推导；提前 1px 取整模拟布局取整。 */
  private resolveSize(): { width: number; height: number } {
    if (!this.layoutBacked) return { width: this.widthValue, height: this.heightValue }
    const node = typeof document !== 'undefined' ? document.getElementById(this.id) : null
    const cssWidth = node ? Number.parseFloat((node as HTMLElement).style.width) : 0
    const cssHeight = node ? Number.parseFloat((node as HTMLElement).style.height) : 0
    return {
      width: cssWidth > 0 ? Math.round(cssWidth * this.dpr) : 0,
      height: cssHeight > 0 ? Math.round(cssHeight * this.dpr) : 0
    }
  }

  private sync() {
    const size = this.resolveSize()
    const width = Math.max(1, size.width)
    const height = Math.max(1, size.height)
    if (width === this.actualWidth && height === this.actualHeight && this.raster.length > 0) return
    this.actualWidth = width
    this.actualHeight = height
    this.raster = new Uint8ClampedArray(width * height * 4)
  }

  buffer(): Uint8ClampedArray {
    this.sync()
    return this.raster
  }

  toDataURL(type?: string, quality?: number): string {
    this.sync()
    this.calls.push({ type, quality })
    if (this.toDataUrlMode === 'throw') throw new Error('toDataURL blocked')
    if (this.toDataUrlMode === 'empty') return ''
    const wantJpeg = this.toDataUrlMode === 'auto' && typeof type === 'string' && type.includes('jpeg')
    if (!wantJpeg) {
      return `data:image/png;base64,${toBase64(encodePng(this.actualWidth, this.actualHeight, this.raster))}`
    }
    return `data:image/jpeg;base64,${toBase64(createJpegBytes(this.actualWidth, this.actualHeight))}`
  }
}

interface Matrix {
  a: number
  b: number
  c: number
  d: number
  e: number
  f: number
}

export class Fake2DContext {
  readonly canvas: FakeCanvasElement
  fillStyle = '#000000'
  globalCompositeOperation = 'source-over'
  readonly ops: { type: string; [key: string]: unknown }[] = []
  private matrix: Matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }
  private stack: Matrix[] = []

  constructor(canvas: FakeCanvasElement) {
    this.canvas = canvas
  }

  save() {
    this.stack.push({ ...this.matrix })
    this.ops.push({ type: 'save' })
  }

  restore() {
    const restored = this.stack.pop()
    if (restored) this.matrix = restored
    this.ops.push({ type: 'restore' })
  }

  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) {
    this.matrix = { a, b, c, d, e, f }
    this.ops.push({ type: 'setTransform', a, b, c, d, e, f })
  }

  resetTransform() {
    this.matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }
    this.ops.push({ type: 'resetTransform' })
  }

  translate(x: number, y: number) {
    this.multiply({ a: 1, b: 0, c: 0, d: 1, e: x, f: y })
    this.ops.push({ type: 'translate', x, y })
  }

  rotate(angle: number) {
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    this.multiply({ a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 })
    this.ops.push({ type: 'rotate', angle })
  }

  scale(x: number, y: number) {
    this.multiply({ a: x, b: 0, c: 0, d: y, e: 0, f: 0 })
    this.ops.push({ type: 'scale', x, y })
  }

  clearRect(x: number, y: number, width: number, height: number) {
    this.ops.push({ type: 'clearRect', x, y, width, height })
    const buffer = this.canvas.buffer()
    buffer.fill(0)
  }

  fillRect(x: number, y: number, width: number, height: number) {
    this.ops.push({ type: 'fillRect', x, y, width, height, fillStyle: this.fillStyle })
    const color = parseColor(this.fillStyle)
    this.paintRect(x, y, width, height, color)
  }

  drawImage(image: { src: string }, dx: number, dy: number, dWidth: number, dHeight: number) {
    this.ops.push({ type: 'drawImage', src: image.src, dx, dy, dWidth, dHeight })
    const source = sources.get(image.src)
    if (!source) return
    this.paintImage(source, dx, dy, dWidth, dHeight)
  }

  draw() {
    this.ops.push({ type: 'draw' })
  }

  /** 当前变换矩阵对应的逆矩阵。 */
  inverse(): Matrix {
    const { a, b, c, d, e, f } = this.matrix
    const det = a * d - b * c
    if (!det) return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }
    return {
      a: d / det,
      b: -b / det,
      c: -c / det,
      d: a / det,
      e: (c * f - d * e) / det,
      f: (b * e - a * f) / det
    }
  }

  private multiply(next: Matrix) {
    const current = this.matrix
    this.matrix = {
      a: current.a * next.a + current.c * next.b,
      b: current.b * next.a + current.d * next.b,
      c: current.a * next.c + current.c * next.d,
      d: current.b * next.c + current.d * next.d,
      e: current.a * next.e + current.c * next.f + current.e,
      f: current.b * next.e + current.d * next.f + current.f
    }
  }

  private paintRect(x: number, y: number, width: number, height: number, color: RGBA) {
    const buffer = this.canvas.buffer()
    const canvasWidth = this.canvas.width
    const canvasHeight = this.canvas.height
    const inverse = this.inverse()
    for (let py = 0; py < canvasHeight; py++) {
      for (let px = 0; px < canvasWidth; px++) {
        const ux = inverse.a * (px + 0.5) + inverse.c * (py + 0.5) + inverse.e
        const uy = inverse.b * (px + 0.5) + inverse.d * (py + 0.5) + inverse.f
        if (ux >= x && ux <= x + width && uy >= y && uy <= y + height) {
          writePixel(buffer, (py * canvasWidth + px) * 4, color)
        }
      }
    }
  }

  private paintImage(source: SourceImage, dx: number, dy: number, dWidth: number, dHeight: number) {
    if (!(dWidth > 0 && dHeight > 0)) return
    const buffer = this.canvas.buffer()
    const canvasWidth = this.canvas.width
    const canvasHeight = this.canvas.height
    const inverse = this.inverse()
    for (let py = 0; py < canvasHeight; py++) {
      for (let px = 0; px < canvasWidth; px++) {
        const ux = inverse.a * (px + 0.5) + inverse.c * (py + 0.5) + inverse.e
        const uy = inverse.b * (px + 0.5) + inverse.d * (py + 0.5) + inverse.f
        const localX = ux - dx
        const localY = uy - dy
        if (localX < 0 || localX >= dWidth || localY < 0 || localY >= dHeight) continue
        const sourceX = Math.floor((localX / dWidth) * source.width)
        const sourceY = Math.floor((localY / dHeight) * source.height)
        const color = source.sample(sourceX, sourceY)
        blendPixel(buffer, (py * canvasWidth + px) * 4, color)
      }
    }
  }
}

function parseColor(value: string): RGBA {
  const hex = value.trim()
  if (hex === '#FFFFFF' || hex === '#ffffff') return [255, 255, 255, 255]
  const short = hex.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  if (short) return [Number.parseInt(short[1], 16), Number.parseInt(short[2], 16), Number.parseInt(short[3], 16), 255]
  return [255, 255, 255, 255]
}

function writePixel(buffer: Uint8ClampedArray, offset: number, color: RGBA) {
  buffer[offset] = color[0]
  buffer[offset + 1] = color[1]
  buffer[offset + 2] = color[2]
  buffer[offset + 3] = color[3]
}

function blendPixel(buffer: Uint8ClampedArray, offset: number, color: RGBA) {
  const alpha = color[3] / 255
  if (alpha >= 1) {
    writePixel(buffer, offset, color)
    return
  }
  const inverse = 1 - alpha
  buffer[offset] = color[0] * alpha + buffer[offset] * inverse
  buffer[offset + 1] = color[1] * alpha + buffer[offset + 1] * inverse
  buffer[offset + 2] = color[2] * alpha + buffer[offset + 2] * inverse
  buffer[offset + 3] = color[3] + buffer[offset + 3] * inverse
}
// #endregion

// #region 假文件系统
export interface FakeFileSystem {
  writeFile: (options: { filePath: string; data: string; success?: (result: object) => void; fail?: (error: { errMsg: string }) => void }) => void
  getFileInfo: (options: { filePath: string; success?: (result: { size: number }) => void; fail?: (error: { errMsg: string }) => void }) => void
  readFile: (options: {
    filePath: string
    encoding?: string
    success?: (result: { data: string }) => void
    fail?: (error: { errMsg: string }) => void
  }) => void
  unlink: (options: { filePath: string; success?: (result: object) => void; fail?: (error: { errMsg: string }) => void }) => void
}

export function createFakeFileSystem(initial: Record<string, string> = {}) {
  const files = new Map<string, string>(Object.entries(initial))
  const calls: string[] = []
  const fs: FakeFileSystem = {
    writeFile(options) {
      calls.push(`write:${options.filePath}`)
      files.set(options.filePath, options.data)
      options.success?.({})
    },
    getFileInfo(options) {
      calls.push(`info:${options.filePath}`)
      const data = files.get(options.filePath)
      if (data === undefined) {
        options.fail?.({ errMsg: 'file not found' })
        return
      }
      options.success?.({ size: Buffer.from(data, 'base64').length })
    },
    readFile(options) {
      calls.push(`read:${options.filePath}`)
      const data = files.get(options.filePath)
      if (data === undefined) {
        options.fail?.({ errMsg: 'file not found' })
        return
      }
      options.success?.({ data })
    },
    unlink(options) {
      calls.push(`unlink:${options.filePath}`)
      if (files.delete(options.filePath)) options.success?.({})
      else options.fail?.({ errMsg: 'file not found' })
    }
  }
  return { fs, files, calls }
}
// #endregion

// #region uni 桩
export interface HarnessOptions {
  windowWidth?: number
  windowHeight?: number
  pixelRatio?: number
  safeAreaBottom?: number
  platform?: string
  bitmapMode?: BitmapMode
  toDataUrlMode?: ToDataUrlMode
  imageLoad?: 'success' | 'fail' | 'hang'
  getImageInfo?: 'success' | 'fail' | 'hang'
  /** getImageInfo 返回的可绘制本地路径；用于验证组件优先用它创建 canvas 图片。 */
  imageInfoPath?: string
  acquire?: 'success' | 'fail' | 'hang'
  context?: 'success' | 'null'
  cachePath?: string
  fileSystem?: 'present' | 'absent'
  writeFile?: 'success' | 'fail'
  canvasToTempFilePath?: 'success' | 'fail' | 'hang' | 'absent'
  tempFileFormat?: 'png' | 'jpeg' | 'fixed-png'
}

/** 异步测试捕获的原生导出请求；未使用的原生字段保持 unknown。 */
export interface CapturedExportRequest extends Record<string, unknown> {
  success?: (result: { tempFilePath: string }) => void
}

export interface HarnessState {
  options: HarnessOptions
  acquireCalls: { id: string; component: unknown }[]
  contexts: Fake2DContext[]
  elements: FakeCanvasElement[]
  pendingAcquire: { id: string; success?: (context: unknown) => void } | null
  pendingImageLoads: { image: { onload: (() => void) | null; onerror: ((error?: unknown) => void) | null }; src: string }[]
  getImageInfoCalls: string[]
  toTempFileCalls: Record<string, unknown>[]
  files: ReturnType<typeof createFakeFileSystem>
  resizeHandlers: (() => void)[]
}

export interface Harness {
  state: HarnessState
  uni: Record<string, unknown>
  /** 读取当前 canvas 光栅（最后一个上下文）。 */
  raster: () => Uint8ClampedArray
  resolvePendingAcquire: () => void
  resolvePendingImageLoads: () => void
}

function createFakeImage(state: HarnessState) {
  let currentSrc = ''
  let loadHandler: (() => void) | null = null
  let errorHandler: ((error?: unknown) => void) | null = null
  let scheduled = false
  const image = {
    crossOrigin: '',
    width: 0,
    height: 0,
    get src() {
      return currentSrc
    },
    set src(value: string) {
      currentSrc = typeof value === 'string' ? value : String(value)
      if (scheduled) return
      scheduled = true
      const mode = state.options.imageLoad ?? 'success'
      if (mode === 'hang') {
        state.pendingImageLoads.push({ image: image as never, src: currentSrc })
        return
      }
      queueMicrotask(() => {
        if (mode === 'fail') errorHandler?.({ errMsg: 'image load failed' })
        else loadHandler?.()
      })
    },
    get onload() {
      return loadHandler
    },
    set onload(value: (() => void) | null) {
      loadHandler = value
    },
    get onerror() {
      return errorHandler
    },
    set onerror(value: ((error?: unknown) => void) | null) {
      errorHandler = value
    }
  }
  return image
}

export function createHarness(overrides: HarnessOptions = {}): Harness {
  const options: HarnessOptions = {
    windowWidth: 200,
    windowHeight: 300,
    pixelRatio: 1,
    safeAreaBottom: 0,
    platform: 'web',
    bitmapMode: 'element',
    toDataUrlMode: 'auto',
    imageLoad: 'success',
    getImageInfo: 'success',
    acquire: 'success',
    context: 'success',
    cachePath: '/cache',
    fileSystem: 'present',
    writeFile: 'success',
    canvasToTempFilePath: 'success',
    tempFileFormat: 'png',
    ...overrides
  }
  const files = createFakeFileSystem()
  const state: HarnessState = {
    options,
    acquireCalls: [],
    contexts: [],
    elements: [],
    pendingAcquire: null,
    pendingImageLoads: [],
    getImageInfoCalls: [],
    toTempFileCalls: [],
    files,
    resizeHandlers: []
  }

  const finishAcquire = (request: { id: string; success?: (context: unknown) => void }) => {
    const element = new FakeCanvasElement({
      id: request.id,
      bitmapMode: options.bitmapMode ?? 'element',
      dpr: options.pixelRatio ?? 1,
      toDataUrlMode: options.toDataUrlMode ?? 'auto'
    })
    const context = new Fake2DContext(element)
    state.contexts.push(context)
    state.elements.push(element)
    const drawing = options.context === 'null' ? null : context
    request.success?.({
      getContext: () => drawing,
      createImage: () => createFakeImage(state),
      toDataURL: () => element.toDataURL('image/png')
    })
  }

  const fs = files.fs
  const uniMock: Record<string, unknown> = {
    getWindowInfo: () => ({
      windowWidth: options.windowWidth,
      windowHeight: options.windowHeight,
      pixelRatio: options.pixelRatio,
      safeAreaInsets: { bottom: options.safeAreaBottom },
      safeArea: { bottom: (options.windowHeight ?? 0) - (options.safeAreaBottom ?? 0) }
    }),
    getSystemInfoSync: () => ({
      windowWidth: options.windowWidth,
      windowHeight: options.windowHeight,
      pixelRatio: options.pixelRatio,
      uniPlatform: options.platform
    }),
    getDeviceInfo: () => ({ devicePixelRatio: options.pixelRatio }),
    getImageInfo: (request: {
      src: string
      success?: (result: { width: number; height: number; path?: string }) => void
      fail?: (error: { errMsg: string }) => void
    }) => {
      state.getImageInfoCalls.push(request.src)
      const mode = options.getImageInfo ?? 'success'
      if (mode === 'hang') return
      queueMicrotask(() => {
        if (mode === 'fail') {
          request.fail?.({ errMsg: 'getImageInfo failed' })
          return
        }
        const source = sources.get(request.src)
        if (!source) {
          request.fail?.({ errMsg: 'image not registered' })
          return
        }
        request.success?.({ width: source.width, height: source.height, path: options.imageInfoPath })
      })
    },
    createCanvasContextAsync: (request: {
      id: string
      component?: unknown
      success?: (context: unknown) => void
      fail?: (error: { errMsg: string }) => void
    }) => {
      state.acquireCalls.push({ id: request.id, component: request.component })
      const mode = options.acquire ?? 'success'
      if (mode === 'fail') {
        request.fail?.({ errMsg: 'canvas node not ready' })
        return
      }
      if (mode === 'hang') {
        state.pendingAcquire = request
        return
      }
      finishAcquire(request)
    },
    onWindowResize: (handler: () => void) => {
      state.resizeHandlers.push(handler)
    },
    offWindowResize: (handler: () => void) => {
      state.resizeHandlers = state.resizeHandlers.filter((item) => item !== handler)
    },
    createSelectorQuery: () => {
      const query: Record<string, unknown> = {
        in: () => query,
        select: () => query,
        boundingClientRect: () => query,
        fields: (_options: { node: boolean }, callback: (result: { node: unknown }) => void) => {
          callback({ node: state.elements[state.elements.length - 1] })
          return query
        },
        exec: (callback?: (values: unknown[]) => void) => callback?.([])
      }
      return query
    },
    previewImage: () => undefined,
    navigateTo: () => undefined,
    showToast: () => undefined
  }

  if (options.fileSystem !== 'absent') {
    uniMock.getFileSystemManager = () => {
      if (options.writeFile === 'fail') {
        return {
          ...fs,
          writeFile: (request: { filePath: string; data: string; success?: () => void; fail?: (error: { errMsg: string }) => void }) => {
            files.calls.push(`write:${request.filePath}`)
            request.fail?.({ errMsg: 'write failed' })
          }
        }
      }
      return fs
    }
  }
  if (options.cachePath) uniMock.env = { CACHE_PATH: options.cachePath, USER_DATA_PATH: '/user' }

  if (options.canvasToTempFilePath !== 'absent') {
    uniMock.canvasToTempFilePath = (request: Record<string, unknown>) => {
      state.toTempFileCalls.push(request)
      const mode = options.canvasToTempFilePath ?? 'success'
      if (mode === 'hang') return
      if (mode === 'fail') {
        ;(request.fail as ((error: { errMsg: string }) => void) | undefined)?.({ errMsg: 'canvasToTempFilePath failed' })
        return
      }
      const canvas = request.canvas as FakeCanvasElement | undefined
      const width = Math.max(1, Math.round(Number(request.destWidth) || canvas?.width || 1))
      const height = Math.max(1, Math.round(Number(request.destHeight) || canvas?.height || 1))
      const tempFilePath = `/tmp/cropper-${Date.now()}-${state.toTempFileCalls.length}.${request.fileType === 'jpg' ? 'jpg' : 'png'}`
      const usePng = options.tempFileFormat === 'fixed-png' || request.fileType !== 'jpg'
      let base64 = ''
      if (usePng && canvas) {
        const resized = resizeRaster(canvas.buffer(), canvas.width, canvas.height, width, height)
        base64 = toBase64(encodePng(width, height, resized))
      } else {
        base64 = toBase64(createJpegBytes(width, height))
      }
      files.files.set(tempFilePath, base64)
      ;(request.success as ((result: { tempFilePath: string }) => void) | undefined)?.({ tempFilePath })
    }
  }

  return {
    state,
    uni: uniMock,
    raster: () => {
      const context = state.contexts[state.contexts.length - 1]
      return context ? context.canvas.buffer() : new Uint8ClampedArray(0)
    },
    resolvePendingAcquire: () => {
      const pending = state.pendingAcquire
      state.pendingAcquire = null
      if (pending) finishAcquire(pending)
    },
    resolvePendingImageLoads: () => {
      const pending = state.pendingImageLoads
      state.pendingImageLoads = []
      for (const item of pending) item.image.onload?.()
    }
  }
}

function resizeRaster(source: Uint8ClampedArray, sourceWidth: number, sourceHeight: number, width: number, height: number): Uint8ClampedArray {
  if (sourceWidth === width && sourceHeight === height) return source
  const target = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sx = Math.min(sourceWidth - 1, Math.floor((x / width) * sourceWidth))
      const sy = Math.min(sourceHeight - 1, Math.floor((y / height) * sourceHeight))
      const sourceIndex = (sy * sourceWidth + sx) * 4
      const targetIndex = (y * width + x) * 4
      target[targetIndex] = source[sourceIndex]
      target[targetIndex + 1] = source[sourceIndex + 1]
      target[targetIndex + 2] = source[sourceIndex + 2]
      target[targetIndex + 3] = source[sourceIndex + 3]
    }
  }
  return target
}
// #endregion

// #region 断言辅助
export interface PngPixel {
  x: number
  y: number
  rgba: RGBA
}

/** 从 data URL 解码 PNG。 */
export function decodePngDataUrl(dataUrl: string): DecodedPng {
  const match = dataUrl.match(/^data:image\/png;base64,(.+)$/)
  if (!match) throw new Error('不是 PNG data URL')
  return decodePng(fromBase64(match[1]))
}

export function readPixel(decoded: DecodedPng, x: number, y: number): RGBA {
  const px = Math.min(decoded.width - 1, Math.max(0, Math.round(x)))
  const py = Math.min(decoded.height - 1, Math.max(0, Math.round(y)))
  const offset = (py * decoded.width + px) * 4
  return [decoded.rgba[offset], decoded.rgba[offset + 1], decoded.rgba[offset + 2], decoded.rgba[offset + 3]]
}

/**
 * 计算导出 PNG 某个像素在可见图中的位置应该对应源图的哪个像素。
 * state 与组件内部一致：图片中心 (left,top)、盒子 box、缩放 scale、旋转 angle。
 */
export function expectedSourcePixel(input: {
  capture: { x: number; y: number }
  canvasSize: { width: number; height: number }
  cut: { width: number; height: number; left: number; top: number }
  box: { width: number; height: number }
  scale: number
  angle: number
  left: number
  top: number
  source: { width: number; height: number }
}): { x: number; y: number } {
  const logicalX = ((input.capture.x + 0.5) * input.cut.width) / input.canvasSize.width
  const logicalY = ((input.capture.y + 0.5) * input.cut.height) / input.canvasSize.height
  const viewportX = input.cut.left + logicalX
  const viewportY = input.cut.top + logicalY
  const rad = (-input.angle * Math.PI) / 180
  const dx = viewportX - input.left
  const dy = viewportY - input.top
  const rotatedX = dx * Math.cos(rad) - dy * Math.sin(rad)
  const rotatedY = dx * Math.sin(rad) + dy * Math.cos(rad)
  const localX = rotatedX / input.scale + input.box.width / 2
  const localY = rotatedY / input.scale + input.box.height / 2
  return {
    x: Math.min(input.source.width - 1, Math.max(0, Math.floor((localX / input.box.width) * input.source.width))),
    y: Math.min(input.source.height - 1, Math.max(0, Math.floor((localY / input.box.height) * input.source.height)))
  }
}

export async function flush(times = 10) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

/** 触发 jsdom 触摸事件；touchend/touchcancel 的 touches 为剩余手指。 */
export function fireTouch(element: Element, type: string, points: [number, number][]) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  const touches = type === 'touchend' || type === 'touchcancel' ? points : points
  Object.assign(event, {
    touches: touches.map(([clientX, clientY]) => ({ clientX, clientY })),
    changedTouches: points.map(([clientX, clientY]) => ({ clientX, clientY })),
    preventDefault: () => undefined,
    stopPropagation: () => undefined
  })
  element.dispatchEvent(event)
  return event
}
// #endregion

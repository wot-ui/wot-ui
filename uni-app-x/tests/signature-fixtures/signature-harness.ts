import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { deflateSync } from 'node:zlib'
import { vi } from 'vitest'
import { nextTick } from 'vue'

/**
 * wd-signature 测试夹具（合成笔迹与 Canvas 桩）。
 *
 * 这里只生成/读取合成图片与记录绘制指令，不代表 Vapor、原生 Canvas 或真实导出通过；
 * 像素清晰度、连续触摸、真机横屏坐标由 Codex 三端验收。
 */

export type TouchPoint = [number, number]

export interface SignatureOp {
  type: string
  [key: string]: unknown
}

/** 记录 2D 指令的上下文桩；canvas 元素按当前位图尺寸生成真实 PNG/JPEG 头部。 */
export class FakeElement {
  width = 0
  height = 0
  readonly calls: { type?: string; quality?: number }[] = []
  toDataURL?: (type?: string, quality?: number) => string

  constructor(reply?: (width: number, height: number, type?: string, quality?: number) => string) {
    if (reply) {
      this.toDataURL = (type?: string, quality?: number) => {
        this.calls.push({ type, quality })
        return reply(this.width, this.height, type, quality)
      }
    }
  }
}

export class Fake2DContext {
  readonly canvas: FakeElement
  fillStyle = '#000000'
  strokeStyle = '#000000'
  lineWidth = 1
  lineCap = 'butt'
  lineJoin = 'miter'
  globalCompositeOperation = 'source-over'
  readonly ops: SignatureOp[] = []
  readonly transforms: number[][] = []
  readonly scales: [number, number][] = []
  readonly saved: number[] = []

  constructor(canvas: FakeElement) {
    this.canvas = canvas
  }

  beginPath() {
    this.ops.push({ type: 'beginPath' })
  }

  moveTo(x: number, y: number) {
    this.ops.push({ type: 'moveTo', x, y })
  }

  lineTo(x: number, y: number) {
    this.ops.push({ type: 'lineTo', x, y })
  }

  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) {
    this.ops.push({ type: 'quadraticCurveTo', cpx, cpy, x, y })
  }

  arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, anticlockwise?: boolean) {
    this.ops.push({ type: 'arc', x, y, radius, startAngle, endAngle, anticlockwise })
  }

  stroke() {
    this.ops.push({ type: 'stroke', strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, lineCap: this.lineCap, lineJoin: this.lineJoin })
  }

  fill() {
    this.ops.push({ type: 'fill', fillStyle: this.fillStyle })
  }

  clearRect(x: number, y: number, width: number, height: number) {
    this.ops.push({ type: 'clearRect', x, y, width, height })
  }

  fillRect(x: number, y: number, width: number, height: number) {
    this.ops.push({ type: 'fillRect', x, y, width, height, fillStyle: this.fillStyle })
  }

  scale(x: number, y: number) {
    this.scales.push([x, y])
  }

  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) {
    this.transforms.push([a, b, c, d, e, f])
  }

  resetTransform() {
    this.transforms.push([1, 0, 0, 1, 0, 0])
  }

  save() {
    this.saved.push(1)
  }

  restore() {
    this.saved.pop()
  }

  /** 只保留路径/描边/填充指令，便于比较“实时绘制”和“按历史重绘”的语义是否一致。 */
  pathOps(): SignatureOp[] {
    return this.ops.filter((op) => ['moveTo', 'lineTo', 'quadraticCurveTo', 'arc', 'stroke', 'fill'].includes(op.type))
  }

  reset() {
    this.ops.length = 0
    this.scales.length = 0
    this.transforms.length = 0
  }
}

export interface HarnessState {
  pixelRatio: number
  platform: string
  rect: { left: number; top: number; width: number; height: number } | null
  acquire: 'success' | 'fail' | 'hang'
  context: 'success' | 'null'
  canvas: 'success' | 'unsupported'
  measureDelay: boolean
  dataUrlFactory?: (width: number, height: number, type?: string, quality?: number) => string
  measureCalls: number
  acquireCalls: { id: string; component: unknown }[]
  contexts: Fake2DContext[]
  resizeHandlers: (() => void)[]
  pendingAcquire: { success?: (context: unknown) => void; fail?: (error: { errMsg: string }) => void } | null
  pendingMeasure: (() => void)[]
}

export interface Harness {
  state: HarnessState
  uni: Record<string, unknown>
  resolvePendingAcquire: () => void
  resolvePendingMeasure: () => void
}

function finishAcquire(state: HarnessState, options: { success?: (context: unknown) => void; fail?: (error: { errMsg: string }) => void }) {
  const element = new FakeElement(state.canvas === 'unsupported' ? undefined : state.dataUrlFactory ?? defaultImageReply)
  const context = new Fake2DContext(element)
  state.contexts.push(context)
  const drawing = state.context === 'null' ? null : context
  options.success?.({ getContext: () => drawing })
}

function defaultImageReply(width: number, height: number, type?: string): string {
  if (typeof type === 'string' && type.includes('jpeg')) {
    return `data:image/jpeg;base64,${createJpegHeaderBase64(width, height)}`
  }
  return `data:image/png;base64,${createPngBase64(width, height)}`
}

/** 创建 uni 桩；测试按需修改 state 后重新挂载。 */
export function createHarness(overrides: Partial<HarnessState> = {}): Harness {
  const state: HarnessState = {
    pixelRatio: 1,
    platform: 'web',
    rect: { left: 0, top: 0, width: 300, height: 150 },
    acquire: 'success',
    context: 'success',
    canvas: 'success',
    measureDelay: false,
    measureCalls: 0,
    acquireCalls: [],
    contexts: [],
    resizeHandlers: [],
    pendingAcquire: null,
    pendingMeasure: [],
    ...overrides
  }

  const uniMock: Record<string, unknown> = {
    getWindowInfo: () => ({ pixelRatio: state.pixelRatio, windowWidth: 375, windowHeight: 812 }),
    getDeviceInfo: () => ({ devicePixelRatio: state.pixelRatio }),
    getSystemInfoSync: () => ({ pixelRatio: state.pixelRatio, uniPlatform: state.platform }),
    createSelectorQuery: () => {
      let nodeCallback: ((result: { node: unknown }) => void) | undefined
      const query: Record<string, unknown> = {
        in: () => query,
        select: () => query,
        boundingClientRect: () => query,
        fields: (_options: { node: boolean }, callback: (result: { node: unknown }) => void) => {
          nodeCallback = callback
          return query
        },
        exec: (callback?: (values: unknown[]) => void) => {
          if (nodeCallback) {
            nodeCallback({ node: state.contexts[state.contexts.length - 1]?.canvas })
            return
          }
          if (!callback) return
          state.measureCalls += 1
          if (state.measureDelay) {
            state.pendingMeasure.push(() => callback([state.rect]))
            return
          }
          callback([state.rect])
        }
      }
      return query
    },
    createCanvasContextAsync: (options: {
      id: string
      component?: unknown
      success?: (context: unknown) => void
      fail?: (error: { errMsg: string }) => void
    }) => {
      state.acquireCalls.push({ id: options.id, component: options.component })
      if (state.acquire === 'fail') {
        options.fail?.({ errMsg: 'canvas id invalid.' })
        return
      }
      if (state.acquire === 'hang') {
        state.pendingAcquire = options
        return
      }
      finishAcquire(state, options)
    },
    onWindowResize: (handler: () => void) => {
      state.resizeHandlers.push(handler)
    },
    offWindowResize: (handler: () => void) => {
      state.resizeHandlers = state.resizeHandlers.filter((item) => item !== handler)
    },
    previewImage: vi.fn(),
    navigateTo: vi.fn(),
    navigateBack: vi.fn(),
    redirectTo: vi.fn()
  }

  return {
    state,
    uni: uniMock,
    resolvePendingAcquire: () => {
      const pending = state.pendingAcquire
      state.pendingAcquire = null
      state.acquire = 'success'
      if (!pending) return
      // 延迟到 success 里才创建上下文：取消/超时后的晚到回调不应产生任何绘制记录。
      const holder: { context: Fake2DContext | null } = { context: null }
      const wrapper = {
        getContext: () => {
          if (!holder.context) {
            const element = new FakeElement(state.canvas === 'unsupported' ? undefined : state.dataUrlFactory ?? defaultImageReply)
            holder.context = new Fake2DContext(element)
            state.contexts.push(holder.context)
          }
          return holder.context
        }
      }
      pending.success?.(wrapper)
    },
    resolvePendingMeasure: () => {
      const pending = state.pendingMeasure
      state.pendingMeasure = []
      state.measureDelay = false
      for (const callback of pending) callback()
    }
  }
}

/** 触发 jsdom 触摸事件；touchend/touchcancel 的 touches 为空，changedTouches 保留末端点。 */
export function fireTouch(element: Element, type: string, touches: TouchPoint[]) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, {
    touches: type === 'touchend' || type === 'touchcancel' ? [] : touches.map(([clientX, clientY]) => ({ clientX, clientY })),
    changedTouches: touches.map(([clientX, clientY]) => ({ clientX, clientY })),
    preventDefault: vi.fn(),
    stopPropagation: vi.fn()
  })
  element.dispatchEvent(event)
  return event
}

export async function flush(times = 8) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

/** 读取合成图片夹具；仅用于验证解析/交付，不是用户签名。兼容从仓库根或 uni-app-x 目录启动。 */
export function readFixture(name: 'sample-64x32.png' | 'sample-64x32.jpg' | 'sample-180x90.png'): Buffer {
  const candidates = [resolve(process.cwd(), 'tests/signature-fixtures', name), resolve(process.cwd(), 'uni-app-x/tests/signature-fixtures', name)]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) throw new Error(`找不到合成图片夹具：${name}（cwd=${process.cwd()}）`)
  return readFileSync(found)
}

/** 把夹具 Buffer 转成 data URL。 */
export function fixtureDataUrl(name: 'sample-64x32.png' | 'sample-64x32.jpg' | 'sample-180x90.png'): string {
  const mime = name.endsWith('.jpg') ? 'image/jpeg' : 'image/png'
  return `data:${mime};base64,${readFixture(name).toString('base64')}`
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export function encodeBase64(bytes: Uint8Array): string {
  let output = ''
  let index = 0
  for (; index + 2 < bytes.length; index += 3) {
    const value = (bytes[index] << 16) | (bytes[index + 1] << 8) | bytes[index + 2]
    output += BASE64_ALPHABET[(value >> 18) & 0x3f]
    output += BASE64_ALPHABET[(value >> 12) & 0x3f]
    output += BASE64_ALPHABET[(value >> 6) & 0x3f]
    output += BASE64_ALPHABET[value & 0x3f]
  }
  if (index < bytes.length) {
    const value = (bytes[index] << 16) | ((bytes[index + 1] ?? 0) << 8)
    output += BASE64_ALPHABET[(value >> 18) & 0x3f]
    output += BASE64_ALPHABET[(value >> 12) & 0x3f]
    output += index + 1 < bytes.length ? BASE64_ALPHABET[(value >> 6) & 0x3f] : '='
    output += '='
  }
  return output
}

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

function chunk(type: string, payload: Uint8Array): Uint8Array {
  const result = new Uint8Array(12 + payload.length)
  writeUint32(result, 0, payload.length)
  for (let index = 0; index < 4; index++) result[4 + index] = type.charCodeAt(index)
  result.set(payload, 8)
  writeUint32(result, 8 + payload.length, crc32(result.slice(4, 8 + payload.length)))
  return result
}

/** 生成真实可解码的 RGBA PNG（透明底），用于导出校验。 */
export function createPngBase64(width: number, height: number): string {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const ihdr = new Uint8Array(13)
  writeUint32(ihdr, 0, w)
  writeUint32(ihdr, 4, h)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = new Uint8Array(h * (w * 4 + 1))
  const idat = deflateSync(Buffer.from(raw))
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  const parts = [signature, chunk('IHDR', ihdr), chunk('IDAT', new Uint8Array(idat)), chunk('IEND', new Uint8Array(0))]
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const file = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    file.set(part, offset)
    offset += part.length
  }
  return encodeBase64(file)
}

/** 生成带 SOF0 的 JPEG 头（尺寸可解析）；不是完整可解码图片，只用于桩环境尺寸校验。 */
export function createJpegHeaderBase64(width: number, height: number): string {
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
  return encodeBase64(bytes)
}

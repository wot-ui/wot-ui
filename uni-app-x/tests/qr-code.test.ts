import { mount, enableAutoUnmount } from '@vue/test-utils'
import jsQR from 'jsqr'
import { deflateSync, inflateSync } from 'node:zlib'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import WdQrCode from '../uni_modules/wot-ui-x/components/wd-qr-code/wd-qr-code.vue'
import * as qrEncoder from '../uni_modules/wot-ui-x/components/wd-qr-code/qrcode'
import { generateQRCode, QRErrorCorrectLevel } from '../uni_modules/wot-ui-x/components/wd-qr-code/qrcode'
import { CanvasAdapterError, getCanvasPixelRatio, readPngSize } from '../uni_modules/wot-ui-x/adapters/canvas'
import { detectCanvasExportTarget, inspectCanvasExport } from '../uni_modules/wot-ui-x/adapters/canvas-export'
import type { QrCodeError } from '../uni_modules/wot-ui-x/components/wd-qr-code/errors'

enableAutoUnmount(afterEach)

type Color = [number, number, number, number]

interface Behavior {
  acquire: 'success' | 'fail' | 'hang'
  context: 'success' | 'null'
  export: 'success' | 'throw' | 'empty' | 'invalid' | 'wrong-size'
  pixelRatio: number
  image: 'manual' | 'success' | 'error'
  readOnlyCanvas: boolean
  uniPlatform: string
}

const defaultBehavior: Behavior = {
  acquire: 'success',
  context: 'success',
  export: 'success',
  pixelRatio: 1,
  image: 'manual',
  readOnlyCanvas: false,
  uniPlatform: 'web'
}
type FileWriteBehavior = 'success' | 'fail' | 'hang' | 'empty' | 'invalid' | 'wrong-size'
type FileReadBehavior = 'success' | 'fail' | 'empty' | 'invalid' | 'wrong-size'
type FileInfoBehavior = 'success' | 'fail' | 'zero' | 'wrong-size'
type TempFileBehavior = 'success' | 'fail' | 'hang' | 'empty' | 'invalid' | 'wrong-size' | 'missing' | 'no-path'

interface FileBehavior {
  enabled: boolean
  cachePath: string
  userDataPath: string
  write: FileWriteBehavior
  read: FileReadBehavior
  info: FileInfoBehavior
  unlink: 'success' | 'fail'
  readAsBuffer: boolean
  tempApi: boolean
  temp: TempFileBehavior
}

const defaultFileBehavior: FileBehavior = {
  enabled: false,
  cachePath: '',
  userDataPath: '',
  write: 'success',
  read: 'success',
  info: 'success',
  unlink: 'success',
  readAsBuffer: false,
  tempApi: true,
  temp: 'success'
}

interface FakeWriteOptions {
  filePath: string
  data: string
  encoding?: string
  success?: (result: { errMsg?: string }) => void
  fail?: (error: { errMsg?: string }) => void
}

interface FakeReadOptions {
  filePath: string
  encoding?: string
  success?: (result: { data?: string | ArrayBuffer }) => void
  fail?: (error: { errMsg?: string }) => void
}

interface FakeInfoOptions {
  filePath: string
  success?: (result: { size?: number }) => void
  fail?: (error: { errMsg?: string }) => void
}

interface FakeUnlinkOptions {
  filePath: string
  success?: (result: { errMsg?: string }) => void
  fail?: (error: { errMsg?: string }) => void
}

interface FakeTempOptions {
  canvas?: unknown
  canvasId?: string
  x?: number
  y?: number
  width?: number
  height?: number
  destWidth?: number
  destHeight?: number
  fileType?: string
  success?: (result: { tempFilePath?: string; filePath?: string }) => void
  fail?: (error: { errMsg?: string }) => void
}

let behavior: Behavior = { ...defaultBehavior }
let fileBehavior: FileBehavior = { ...defaultFileBehavior }
let acquireCalls: { id: string; component: unknown }[] = []
let contexts: FakeCanvasContext[] = []
let images: FakeImage[] = []
let files = new Map<string, string>()
let fileWrites: FakeWriteOptions[] = []
let unlinks: string[] = []
let tempFileCalls: { options: FakeTempOptions; component?: unknown }[] = []
let tempSequence = 0
let pendingWrite: FakeWriteOptions | null = null
let pendingTemp: FakeTempOptions | null = null
let pendingAcquire: {
  id: string
  component?: unknown
  success?: (context: FakeCanvasContext) => void
  fail?: (error: { errMsg: string }) => void
} | null = null

class FakeCanvasElement {
  private pixelWidth = 300
  private pixelHeight = 150
  offsetWidth = 300
  offsetHeight = 150

  get width() {
    return this.pixelWidth
  }

  set width(value: number) {
    if (!behavior.readOnlyCanvas) this.pixelWidth = value
  }

  get height() {
    return this.pixelHeight
  }

  set height(value: number) {
    if (!behavior.readOnlyCanvas) this.pixelHeight = value
  }
}

class Fake2DContext {
  canvas = new FakeCanvasElement()
  fillStyle = '#000000'
  scaleX = 1
  scaleY = 1
  pixels: Uint8ClampedArray = new Uint8ClampedArray(0)
  fillRectCalls: { x: number; y: number; width: number; height: number }[] = []
  drawImageCalls: { image: FakeImage; x: number; y: number; width: number; height: number }[] = []
  scaleCalls: [number, number][] = []

  setTransform() {
    this.scaleX = 1
    this.scaleY = 1
  }

  resetTransform() {
    this.scaleX = 1
    this.scaleY = 1
  }

  scale(x: number, y: number) {
    this.scaleX = x
    this.scaleY = y
    this.scaleCalls.push([x, y])
  }

  clearRect(x: number, y: number, width: number, height: number) {
    this.paint(x, y, width, height, [0, 0, 0, 0])
  }

  fillRect(x: number, y: number, width: number, height: number) {
    this.fillRectCalls.push({ x, y, width, height })
    this.paint(x, y, width, height, parseColor(this.fillStyle))
  }

  drawImage(image: FakeImage, x: number, y: number, width: number, height: number) {
    this.drawImageCalls.push({ image, x, y, width, height })
  }

  snapshot() {
    this.ensurePixels()
    return this.pixels
  }

  private ensurePixels() {
    const length = this.canvas.width * this.canvas.height * 4
    if (this.pixels.length !== length) this.pixels = new Uint8ClampedArray(length)
  }

  private paint(x: number, y: number, width: number, height: number, color: Color) {
    this.ensurePixels()
    const left = Math.max(0, Math.round(x * this.scaleX))
    const top = Math.max(0, Math.round(y * this.scaleY))
    const right = Math.min(this.canvas.width, Math.round((x + width) * this.scaleX))
    const bottom = Math.min(this.canvas.height, Math.round((y + height) * this.scaleY))
    for (let py = top; py < bottom; py++) {
      for (let px = left; px < right; px++) {
        const offset = (py * this.canvas.width + px) * 4
        this.pixels[offset] = color[0]
        this.pixels[offset + 1] = color[1]
        this.pixels[offset + 2] = color[2]
        this.pixels[offset + 3] = color[3]
      }
    }
  }
}

class FakeImage {
  onload: (() => void) | null = null
  onerror: ((error?: unknown) => void) | null = null
  crossOrigin = ''
  private source = ''

  get src() {
    return this.source
  }

  set src(value: string) {
    this.source = value
    images.push(this)
    if (behavior.image === 'success') {
      queueMicrotask(() => this.succeed())
    } else if (behavior.image === 'error') {
      queueMicrotask(() => this.fail())
    }
  }

  succeed() {
    this.onload?.()
  }

  fail(error: unknown = new Error('image failed')) {
    this.onerror?.(error)
  }
}

class FakeCanvasContext {
  context = new Fake2DContext()
  toDataURLCalls = 0

  getContext(type: string) {
    if (type !== '2d') return null
    return behavior.context === 'null' ? null : this.context
  }

  createImage() {
    return new FakeImage()
  }

  toDataURL(type: string) {
    this.toDataURLCalls++
    if (type !== 'image/png') throw new Error(`unexpected image type: ${type}`)
    if (behavior.export === 'throw') throw new Error('toDataURL failed')
    if (behavior.export === 'empty') return ''
    if (behavior.export === 'invalid') return 'data:text/plain;base64,AAAA'
    const width = behavior.export === 'wrong-size' ? Math.max(1, this.context.canvas.width - 2) : this.context.canvas.width
    const height = behavior.export === 'wrong-size' ? Math.max(1, this.context.canvas.height - 2) : this.context.canvas.height
    return encodePng(width, height, this.context.snapshot())
  }
}

function lastCanvasContext() {
  return contexts[contexts.length - 1]?.context
}

function pngBase64ForSize(width: number, height = width) {
  const size = Math.max(1, width)
  return encodePng(size, height, new Uint8ClampedArray(size * height * 4).fill(255)).replace(/^data:image\/png;base64,/, '')
}

function lastCanvasPngBase64(delta = 0) {
  const context = lastCanvasContext()
  const width = Math.max(1, (context?.canvas.width ?? 160) + delta)
  if (!context) return pngBase64ForSize(width)
  return encodePng(width, width, context.snapshot()).replace(/^data:image\/png;base64,/, '')
}

const fsMock = {
  writeFile(options: FakeWriteOptions) {
    fileWrites.push(options)
    if (fileBehavior.write === 'hang') {
      pendingWrite = options
      return
    }
    if (fileBehavior.write === 'fail') {
      options.fail?.({ errMsg: 'write failed' })
      return
    }
    let data = options.data
    if (fileBehavior.write === 'empty') data = ''
    else if (fileBehavior.write === 'invalid') data = Buffer.from('not a png').toString('base64')
    else if (fileBehavior.write === 'wrong-size') data = lastCanvasPngBase64(-2)
    files.set(options.filePath, data)
    options.success?.({ errMsg: 'ok' })
  },
  getFileInfo(options: FakeInfoOptions) {
    const stored = files.get(options.filePath)
    if (fileBehavior.info === 'fail' || stored === undefined) {
      options.fail?.({ errMsg: 'file not found' })
      return
    }
    if (fileBehavior.info === 'zero') {
      options.success?.({ size: 0 })
      return
    }
    const size = Buffer.from(stored, 'base64').length
    options.success?.({ size: fileBehavior.info === 'wrong-size' ? size + 1 : size })
  },
  readFile(options: FakeReadOptions) {
    const stored = files.get(options.filePath)
    if (fileBehavior.read === 'fail' || stored === undefined) {
      options.fail?.({ errMsg: 'read failed' })
      return
    }
    if (fileBehavior.read === 'empty') {
      options.success?.({ data: '' })
      return
    }
    if (fileBehavior.read === 'invalid') {
      options.success?.({ data: Buffer.from('not a png').toString('base64') })
      return
    }
    if (fileBehavior.read === 'wrong-size') {
      options.success?.({ data: lastCanvasPngBase64(-2) })
      return
    }
    if (fileBehavior.readAsBuffer) {
      const bytes = new Uint8Array(Buffer.from(stored, 'base64'))
      options.success?.({ data: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) })
      return
    }
    options.success?.({ data: stored })
  },
  unlink(options: FakeUnlinkOptions) {
    unlinks.push(options.filePath)
    if (fileBehavior.unlink === 'fail') {
      options.fail?.({ errMsg: 'unlink failed' })
      return
    }
    files.delete(options.filePath)
    options.success?.({ errMsg: 'ok' })
  }
}

function fakeCanvasToTempFilePath(options: FakeTempOptions, component?: unknown) {
  tempFileCalls.push({ options, component })
  if (fileBehavior.temp === 'hang') {
    pendingTemp = options
    return
  }
  if (fileBehavior.temp === 'fail') {
    options.fail?.({ errMsg: 'temp file failed' })
    return
  }
  const filePath = `wxfile://tmp_${++tempSequence}.png`
  if (fileBehavior.temp === 'no-path') {
    options.success?.({ tempFilePath: '' })
    return
  }
  if (fileBehavior.temp === 'empty') {
    files.set(filePath, '')
    options.success?.({ tempFilePath: filePath })
    return
  }
  if (fileBehavior.temp === 'invalid') {
    files.set(filePath, Buffer.from('not a png').toString('base64'))
    options.success?.({ tempFilePath: filePath })
    return
  }
  const base64 = fileBehavior.temp === 'wrong-size' ? lastCanvasPngBase64(-2) : lastCanvasPngBase64()
  files.set(filePath, base64)
  if (fileBehavior.temp === 'missing') files.delete(filePath)
  options.success?.({ tempFilePath: filePath })
}

const uniMock = {
  env: {
    get CACHE_PATH() {
      return fileBehavior.cachePath
    },
    get USER_DATA_PATH() {
      return fileBehavior.userDataPath
    }
  },
  getFileSystemManager: () => (fileBehavior.enabled ? fsMock : undefined),
  get canvasToTempFilePath() {
    return fileBehavior.tempApi ? fakeCanvasToTempFilePath : undefined
  },
  getWindowInfo: () => ({ pixelRatio: behavior.pixelRatio }),
  getDeviceInfo: () => ({ devicePixelRatio: behavior.pixelRatio }),
  getSystemInfoSync: () => ({ pixelRatio: behavior.pixelRatio, uniPlatform: behavior.uniPlatform }),
  createCanvasContextAsync(options: {
    id: string
    component?: unknown
    success?: (context: FakeCanvasContext) => void
    fail?: (error: { errMsg: string }) => void
  }) {
    acquireCalls.push({ id: options.id, component: options.component })
    if (behavior.acquire === 'hang') {
      pendingAcquire = options
      return
    }
    if (behavior.acquire === 'fail') {
      options.fail?.({ errMsg: 'canvas id invalid.' })
      return
    }
    const context = new FakeCanvasContext()
    contexts.push(context)
    options.success?.(context)
  }
}

beforeEach(() => {
  behavior = { ...defaultBehavior }
  fileBehavior = { ...defaultFileBehavior }
  acquireCalls = []
  contexts = []
  images = []
  files = new Map()
  fileWrites = []
  unlinks = []
  tempFileCalls = []
  tempSequence = 0
  pendingWrite = null
  pendingTemp = null
  pendingAcquire = null
  vi.stubGlobal('uni', uniMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function flush(times = 5) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

async function waitUntil(predicate: () => boolean, message: string) {
  for (let index = 0; index < 100; index++) {
    if (predicate()) return
    await flush(1)
  }
  throw new Error(message)
}

function notDeliveredError(error: unknown) {
  return (error as QrCodeError).cause as CanvasAdapterError | undefined
}

async function mountQr(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdQrCode, {
    props: { text: 'https://wot-ui.cn', ...props } as never
  })
  await flush()
  return wrapper
}

function errorsOf(wrapper: ReturnType<typeof mount>) {
  return (wrapper.emitted('error') ?? []).map((args) => args[0] as QrCodeError)
}

async function waitForImage(count = 1) {
  for (let index = 0; index < 50; index++) {
    if (images.length >= count) return images[count - 1]
    await flush(1)
  }
  throw new Error(`等待第 ${count} 张图片超时`)
}

describe('QRCode 纯编码与独立解码', () => {
  const cases = [
    ['ASCII', 'https://wot-ui.cn/component/qr-code.html'],
    ['中文', '你好，Wot UI 二维码组件'],
    ['emoji', 'QR 😀😃😄 unicode test'],
    ['混合', 'Wot UI 混合 ASCII + 中文 + 😀 + 1234'],
    ['空字符串', '']
  ] as const

  it.each(cases)('%s 生成模块矩阵可被 jsQR 独立解码', (_name, text) => {
    const result = generateQRCode(text, { errorCorrectLevel: QRErrorCorrectLevel.H })
    expect(result.modules).toHaveLength(result.moduleCount)
    if (text === '') {
      // 空内容仍是一个合法矩阵，但解码器不会返回文本。
      expect(result.moduleCount).toBeGreaterThan(0)
      return
    }
    expect(decodeModules(result.modules)).toBe(text)
  })

  it.each([
    ['L', QRErrorCorrectLevel.L],
    ['M', QRErrorCorrectLevel.M],
    ['Q', QRErrorCorrectLevel.Q],
    ['H', QRErrorCorrectLevel.H]
  ] as const)('%s 纠错级别可解码', (_name, level) => {
    const text = 'https://wot-ui.cn?level=' + _name
    expect(decodeModules(generateQRCode(text, { errorCorrectLevel: level }).modules)).toBe(text)
  })

  it('容量超限时抛出 Too long data', () => {
    expect(() => generateQRCode('a'.repeat(3000), { errorCorrectLevel: QRErrorCorrectLevel.H })).toThrow('Too long data')
  })

  it('指定过小版本时抛出容量溢出错误', () => {
    expect(() =>
      generateQRCode('66d1a39d-7535-41bc-9a5b-469715a1a38e', {
        typeNumber: 4,
        errorCorrectLevel: QRErrorCorrectLevel.H
      })
    ).toThrow(/code length overflow/)
  })

  it('编码文件保留 MIT 声明且不含 CommonJS 导出', () => {
    const candidates = [
      resolve('uni_modules/wot-ui-x/components/wd-qr-code/qrcode.ts'),
      resolve('uni-app-x/uni_modules/wot-ui-x/components/wd-qr-code/qrcode.ts')
    ]
    const filename = candidates.find((candidate) => existsSync(candidate))
    expect(filename).toBeTruthy()
    const source = readFileSync(filename as string, 'utf8')
    expect(source).toContain('@license MIT')
    expect(source).toContain('davidshimjs, Kazuhiko Arase')
    expect(source).not.toMatch(/\bmodule\.exports\b/)
  })
})

describe('Canvas 适配器边界', () => {
  it('DPR 异常时回退到 1', () => {
    behavior.pixelRatio = 0
    expect(getCanvasPixelRatio()).toBe(1)
    behavior.pixelRatio = 2
    expect(getCanvasPixelRatio()).toBe(2)
  })

  it('只接受 PNG data URL，并读出像素尺寸', () => {
    const png = encodePng(2, 3, new Uint8ClampedArray(2 * 3 * 4).fill(255))
    expect(readPngSize(png)).toEqual({ width: 2, height: 3 })
    expect(readPngSize('data:image/jpeg;base64,AAAA')).toBeNull()
    expect(readPngSize('')).toBeNull()
    expect(new CanvasAdapterError('invalid-size', 'x').code).toBe('invalid-size')
  })
})

describe('WdQrCode 组件契约（模拟 Canvas，不等于目标端运行）', () => {
  it('颜色、尺寸重绘不重复编码，文本和纠错等级变化失效', async () => {
    const encode = vi.spyOn(qrEncoder, 'generateQRCode')
    const wrapper = mount(WdQrCode, { props: { text: 'cache' } })
    await flush()
    expect(encode).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ colorDark: '#ff0000', size: 300 })
    await flush()
    expect(encode).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ correctLevel: 'L' })
    await flush()
    expect(encode).toHaveBeenCalledTimes(2)
    await wrapper.setProps({ text: 'new' })
    await flush()
    expect(encode).toHaveBeenCalledTimes(3)
  })
  it('组件的 M 级绘制不能错误回退到 H 级', async () => {
    const text = 'M level https://wot-ui.cn'
    const wrapper = await mountQr({ text, correctLevel: 'M', size: 400, margin: 16 })
    const dataUrl = await wrapper.vm.exportImage()
    const { width, height, data } = decodePng(dataUrl)
    const decoded = jsQR(data, width, height)
    expect(decoded?.data).toBe(text)
    expect(decoded?.version).toBe(generateQRCode(text, { errorCorrectLevel: QRErrorCorrectLevel.M }).typeNumber)
  })
  it('默认生成稳定且实例间不冲突的 canvasId', async () => {
    behavior.pixelRatio = 1
    const first = await mountQr({ text: 'first' })
    const second = await mountQr({ text: 'second' })
    const firstId = first.find('canvas').attributes('id') ?? ''
    const secondId = second.find('canvas').attributes('id') ?? ''

    expect(firstId).toMatch(/^wd-qr-code-/)
    expect(secondId).toMatch(/^wd-qr-code-/)
    expect(firstId).not.toBe(secondId)
    expect(acquireCalls.map((call) => call.id)).toEqual([firstId, secondId])
    expect(acquireCalls.every((call) => call.component != null)).toBe(true)
    expect(first.find('canvas').attributes('canvas-id')).toBeUndefined()
  })

  it('显式 canvasId 原样使用，多实例上下文互相独立', async () => {
    const first = await mountQr({ canvasId: 'qr-explicit-a', text: 'AAA' })
    const second = await mountQr({ text: 'BBB' })

    expect(first.find('canvas').attributes('id')).toBe('qr-explicit-a')
    expect(acquireCalls[0].id).toBe('qr-explicit-a')
    expect(contexts).toHaveLength(2)
    expect(await first.vm.exportImage()).toContain('data:image/png;base64,')
    expect(decodeExport(await second.vm.exportImage())).toBe('BBB')
  })

  it('按 DPR 设置物理像素和缩放，导出 PNG 尺寸正确', async () => {
    behavior.pixelRatio = 2
    const wrapper = await mountQr({ text: 'DPR 二维码', size: 200 })

    expect(contexts[0].context.canvas.width).toBe(400)
    expect(contexts[0].context.canvas.height).toBe(400)
    expect(contexts[0].context.scaleCalls.at(-1)).toEqual([2, 2])
    const dataUrl = await wrapper.vm.exportImage()
    expect(readPngSize(dataUrl)).toEqual({ width: 400, height: 400 })
    expect(decodeExport(dataUrl)).toBe('DPR 二维码')
  })

  it('margin 与 size 参与绘制，非法边距明确报错', async () => {
    const wrapper = await mountQr({ text: 'margin test', size: 240, margin: 12 })
    expect(decodeExport(await wrapper.vm.exportImage())).toBe('margin test')

    const invalid = await mountQr({ text: 'bad margin', size: 200, margin: 100 })
    const errors = errorsOf(invalid)
    expect(errors).toHaveLength(1)
    expect(errors[0].stage).toBe('margin')
    await expect(invalid.vm.exportImage()).rejects.toMatchObject({ stage: 'margin' })
  })

  it('空 text 只绘制浅色底，不生成可解码内容', async () => {
    const wrapper = await mountQr({ text: '', colorLight: '#f2f7ff' })
    const dataUrl = await wrapper.vm.exportImage()
    const png = decodePng(dataUrl)
    expect(decodeFromPng(png)).toBeUndefined()
    expect(rgbaAt(png, 10, 10)).toEqual([242, 247, 255, 255])
  })

  it('colorDark / colorLight 写入导出像素', async () => {
    const wrapper = await mountQr({ text: 'color-test', colorDark: '#3c9cff', colorLight: '#f2f7ff', size: 160 })
    const png = decodePng(await wrapper.vm.exportImage())
    const colors = new Set<string>()
    for (let y = 0; y < png.height; y += 4) {
      for (let x = 0; x < png.width; x += 4) {
        const [red, green, blue, alpha] = rgbaAt(png, x, y)
        if (alpha === 255) colors.add(`${red},${green},${blue}`)
      }
    }
    expect(colors.has('60,156,255')).toBe(true)
    expect(colors.has('242,247,255')).toBe(true)
  })

  it('快速更新 text/size/颜色后只发布最后一次结果', async () => {
    const wrapper = await mountQr({ text: 'step-0', size: 160 })
    for (let index = 1; index <= 8; index++) {
      await wrapper.setProps({ text: `step-${index}`, size: 160 + index, colorDark: index % 2 === 0 ? '#112233' : '#000000' })
    }
    await flush()
    const dataUrl = await wrapper.vm.exportImage()
    expect(decodeExport(dataUrl)).toBe('step-8')
    expect(readPngSize(dataUrl)).toEqual({ width: 168, height: 168 })
  })

  it('尺寸与颜色同时改变只绘制一次最新位图', async () => {
    const wrapper = await mountQr({ text: 'resize-and-color', size: 160 })
    const context = contexts[0].context
    context.fillRectCalls.length = 0

    await wrapper.setProps({ size: 240, colorDark: '#ff0000' })
    const dataUrl = await wrapper.vm.exportImage()
    expect(context.fillRectCalls.filter((call) => call.width === 240 && call.height === 240)).toHaveLength(1)
    expect(readPngSize(dataUrl)).toEqual({ width: 240, height: 240 })
    expect(decodeExport(dataUrl)).toBe('resize-and-color')
    expect(context.fillStyle).toBe('#ff0000')
  })

  it('旧 logo 加载结果不能回写新代次，也不产生过期 error', async () => {
    const wrapper = await mountQr({ text: 'old-text', logo: '/logo-a.png', logoWidth: 32, logoHeight: 32 })
    const oldImage = await waitForImage(1)

    await wrapper.setProps({ text: 'new-text' })
    await flush()
    const newImage = await waitForImage(2)

    oldImage.fail()
    await flush()
    expect(errorsOf(wrapper)).toHaveLength(0)
    expect(contexts[0].context.drawImageCalls).toHaveLength(0)

    newImage.succeed()
    await flush()
    expect(contexts[0].context.drawImageCalls).toHaveLength(1)
    expect(contexts[0].context.drawImageCalls[0].image).toBe(newImage)
    expect(decodeExport(await wrapper.vm.exportImage())).toBe('new-text')
  })

  it('exportImage 等待当前 logo 加载和绘制完成后才解析', async () => {
    const wrapper = await mountQr({ text: 'export-wait', logo: '/logo.png', logoWidth: 32, logoHeight: 32 })
    const image = await waitForImage(1)
    let settled = false
    const pending = wrapper.vm.exportImage().then((value) => {
      settled = true
      return value
    })

    await flush()
    expect(settled).toBe(false)
    image.succeed()
    const dataUrl = await pending
    expect(settled).toBe(true)
    expect(decodeExport(dataUrl)).toBe('export-wait')
  })

  it('重复导出各自完成且都返回当前绘制结果', async () => {
    const wrapper = await mountQr({ text: 'repeat-export' })
    const [first, second] = await Promise.all([wrapper.vm.exportImage(), wrapper.vm.exportImage()])
    expect(contexts[0].toDataURLCalls).toBe(2)
    expect(decodeExport(first)).toBe('repeat-export')
    expect(decodeExport(second)).toBe('repeat-export')
  })

  it('logo 加载失败 emit error，但保留可扫描二维码并可导出', async () => {
    const wrapper = await mountQr({ text: 'logo-failure', logo: '/missing.png' })
    const image = await waitForImage(1)
    image.fail()
    await flush()

    const errors = errorsOf(wrapper)
    expect(errors).toHaveLength(1)
    expect(errors[0].stage).toBe('logo')
    expect(contexts[0].context.drawImageCalls).toHaveLength(0)
    expect(decodeExport(await wrapper.vm.exportImage())).toBe('logo-failure')
  })

  it('节点未就绪时 emit error，导出 reject 而不是空字符串', async () => {
    behavior.acquire = 'fail'
    const wrapper = await mountQr({ text: 'no-node' })
    const errors = errorsOf(wrapper)
    expect(errors).toHaveLength(1)
    expect(errors[0].stage).toBe('canvas')
    await expect(wrapper.vm.exportImage()).rejects.toMatchObject({ stage: 'canvas' })
  })

  it('上下文为 null 时 emit error，导出 reject', async () => {
    behavior.context = 'null'
    const wrapper = await mountQr({ text: 'no-context' })
    expect(errorsOf(wrapper)[0].stage).toBe('context')
    await expect(wrapper.vm.exportImage()).rejects.toMatchObject({ stage: 'context' })
  })

  it('size 非法时不请求节点，emit error 并拒绝导出', async () => {
    const wrapper = await mountQr({ text: 'bad-size', size: 0 })
    expect(acquireCalls).toHaveLength(0)
    expect(errorsOf(wrapper)[0].stage).toBe('size')
    await expect(wrapper.vm.exportImage()).rejects.toMatchObject({ stage: 'size' })
  })

  it('容量超限时 emit encode error，导出 reject 且不返回旧图', async () => {
    const wrapper = await mountQr({ text: 'a'.repeat(3000) })
    const errors = errorsOf(wrapper)
    expect(errors[0].stage).toBe('encode')
    await expect(wrapper.vm.exportImage()).rejects.toMatchObject({ stage: 'encode' })
    const png = decodePng(await captureBackground(wrapper))
    expect(rgbaAt(png, 10, 10)).toEqual([255, 255, 255, 255])
  })

  it.each([
    ['throw', 'export'],
    ['empty', 'export'],
    ['invalid', 'export'],
    ['wrong-size', 'export']
  ] as const)('toDataURL %s 时拒绝导出', async (mode, stage) => {
    behavior.export = mode
    const wrapper = await mountQr({ text: 'export-failure' })
    await expect(wrapper.vm.exportImage()).rejects.toMatchObject({ stage })
  })

  it('卸载时取消进行中的导出与图片加载，晚到回调不回写', async () => {
    const wrapper = await mountQr({ text: 'unmount-export', logo: '/slow.png' })
    const image = await waitForImage(1)
    const pending = wrapper.vm.exportImage()
    await flush()

    wrapper.unmount()
    image.succeed()
    await flush()

    await expect(pending).rejects.toMatchObject({ stage: 'cancelled' })
    expect(contexts[0].context.drawImageCalls).toHaveLength(0)
    expect(errorsOf(wrapper as never)).toHaveLength(0)
  })

  it('卸载后重建，旧实例任务不能写入新实例', async () => {
    const first = await mountQr({ text: 'old-instance', logo: '/old.png' })
    const oldImage = await waitForImage(1)
    const oldContext = contexts[0]
    first.unmount()

    const second = await mountQr({ text: 'new-instance' })
    oldImage.succeed()
    await flush()

    expect(oldContext.context.drawImageCalls).toHaveLength(0)
    expect(contexts).toHaveLength(2)
    expect(decodeExport(await second.vm.exportImage())).toBe('new-instance')
  })

  it('节点获取一直不回调时按超时失败，导出 reject', async () => {
    vi.useFakeTimers()
    try {
      behavior.acquire = 'hang'
      const wrapper = await mountQr({ text: 'timeout' })
      await flush()
      expect(errorsOf(wrapper)).toHaveLength(0)
      vi.advanceTimersByTime(1000)
      await flush()
      expect(errorsOf(wrapper)[0].stage).toBe('canvas')
      await expect(wrapper.vm.exportImage()).rejects.toMatchObject({ stage: 'canvas' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('节点获取期间卸载，晚到 success 不创建画布且导出取消', async () => {
    behavior.acquire = 'hang'
    const wrapper = await mountQr({ text: 'unmount-before-ready' })
    const pending = wrapper.vm.exportImage()
    await flush()

    wrapper.unmount()
    const lateContext = new FakeCanvasContext()
    pendingAcquire?.success?.(lateContext)
    await flush()

    expect(contexts).toHaveLength(0)
    await expect(pending).rejects.toMatchObject({ stage: 'cancelled' })
  })

  it('导出等待期间更新 text/size，导出追到最新绘制', async () => {
    const wrapper = await mountQr({ text: 'before-update', logo: '/logo.png', size: 160, logoWidth: 32, logoHeight: 32 })
    const firstImage = await waitForImage(1)
    const pending = wrapper.vm.exportImage()
    await flush()

    await wrapper.setProps({ text: 'after-update', size: 180 })
    await flush()
    const secondImage = await waitForImage(2)

    firstImage.succeed()
    await flush()
    secondImage.succeed()
    const dataUrl = await pending

    expect(readPngSize(dataUrl)).toEqual({ width: 180, height: 180 })
    expect(decodeExport(dataUrl)).toBe('after-update')
  })

  it('同一 tick 修改属性后立即导出，会等待 watcher 的最新绘制', async () => {
    const wrapper = await mountQr({ text: 'same-tick-old', size: 160 })
    void wrapper.setProps({ text: 'same-tick-new', size: 200 })
    const dataUrl = await wrapper.vm.exportImage()
    expect(readPngSize(dataUrl)).toEqual({ width: 200, height: 200 })
    expect(decodeExport(dataUrl)).toBe('same-tick-new')
  })

  it('挂载后立即导出会等待初始化完成，而不是提前报未就绪', async () => {
    const wrapper = mount(WdQrCode, { props: { text: 'immediate-export' } as never })
    const dataUrl = await wrapper.vm.exportImage()
    expect(decodeExport(dataUrl)).toBe('immediate-export')
  })

  it('尺寸从非法恢复为合法后可以重新初始化并导出', async () => {
    const wrapper = await mountQr({ text: 'recover-size', size: 0 })
    expect(errorsOf(wrapper)[0].stage).toBe('size')
    expect(acquireCalls).toHaveLength(0)

    await wrapper.setProps({ size: 200 })
    await flush()
    expect(acquireCalls).toHaveLength(1)
    expect(decodeExport(await wrapper.vm.exportImage())).toBe('recover-size')
  })

  it('节点首次失败后属性更新可重试初始化', async () => {
    behavior.acquire = 'fail'
    const wrapper = await mountQr({ text: 'retry-node' })
    expect(errorsOf(wrapper)[0].stage).toBe('canvas')

    behavior.acquire = 'success'
    await wrapper.setProps({ text: 'retry-node-ok' })
    await flush()
    expect(contexts).toHaveLength(1)
    expect(decodeExport(await wrapper.vm.exportImage())).toBe('retry-node-ok')
  })

  it('默认 70px Logo 与 200px 尺寸可解码（旧 Demo 参数）', async () => {
    const wrapper = await mountQr({ text: 'https://wot-ui.cn', logo: '/logo.png' })
    const image = await waitForImage(1)
    image.succeed()
    await flush()
    const dataUrl = await wrapper.vm.exportImage()
    expect(decodeExport(dataUrl)).toBe('https://wot-ui.cn')
  })

  it('模拟 App 只读画布尺寸时导出明确失败，不返回错误尺寸图片', async () => {
    behavior.pixelRatio = 2
    behavior.readOnlyCanvas = true
    const wrapper = await mountQr({ text: 'readonly-canvas', size: 200 })
    expect(contexts[0].context.canvas.width).toBe(300)
    await expect(wrapper.vm.exportImage()).rejects.toMatchObject({ stage: 'export' })
  })

  it('点击根节点触发 click 事件', async () => {
    const wrapper = await mountQr()
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})

/** 只用于读取当前画布背景；不伪造成功导出路径。 */
describe('QRCode 导出交付与文件生命周期（平台分支契约）', () => {
  function enableAppFileExport() {
    behavior.uniPlatform = 'app'
    fileBehavior.enabled = true
    fileBehavior.cachePath = 'unifile://cache'
  }

  function enableWeixinTempExport() {
    behavior.uniPlatform = 'mp-weixin'
    fileBehavior.enabled = true
    fileBehavior.cachePath = ''
    fileBehavior.userDataPath = 'wxfile://usr'
    fileBehavior.tempApi = true
  }

  it('按运行时能力识别 Web / App / 微信 / 不支持分支', () => {
    expect(detectCanvasExportTarget()).toBe('data-url')

    enableAppFileExport()
    expect(detectCanvasExportTarget()).toBe('app-file')

    enableWeixinTempExport()
    expect(detectCanvasExportTarget()).toBe('weixin-temp-file')

    fileBehavior.tempApi = false
    expect(detectCanvasExportTarget()).toBe('unsupported')

    behavior.uniPlatform = 'web'
    fileBehavior.enabled = false
    expect(detectCanvasExportTarget()).toBe('data-url')

    behavior.uniPlatform = 'app'
    enableAppFileExport()
    expect(detectCanvasExportTarget()).toBe('app-file')

    behavior.uniPlatform = 'mp-weixin'
    enableWeixinTempExport()
    expect(detectCanvasExportTarget()).toBe('weixin-temp-file')

    behavior.uniPlatform = 'mp-unknown'
    expect(detectCanvasExportTarget()).toBe('unsupported')
  })

  it('缺少 uniPlatform 时按构建目标和缓存能力选择导出路径', () => {
    behavior.uniPlatform = ''
    fileBehavior.enabled = true
    fileBehavior.cachePath = 'unifile://cache'
    const expected = process.env.WOT_X_TEST_PLATFORM === 'mp-alipay' ? 'alipay-temp-file' : 'app-file'
    expect(detectCanvasExportTarget()).toBe(expected)
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'mp-alipay')('支付宝从原画布导出最新可解码的二维码，尺寸错误时删除临时文件', async () => {
    behavior.uniPlatform = 'mp-alipay'
    behavior.export = 'throw'
    behavior.pixelRatio = 3
    fileBehavior.enabled = true
    let layoutSize = 160
    const frames: Array<() => void> = []
    const wrapper = await mountQr({ text: 'race-0', size: layoutSize })
    const select = vi.fn().mockReturnThis()
    vi.stubGlobal('my', {
      createSelectorQuery: () => ({
        select,
        fields() {
          return this
        },
        exec(done: (result: unknown[]) => void) {
          done([
            {
              width: layoutSize,
              height: layoutSize,
              node: {
                toTempFilePath: fakeCanvasToTempFilePath,
                requestAnimationFrame: (callback: () => void) => frames.push(callback)
              }
            }
          ])
        }
      })
    })
    for (let index = 1; index <= 8; index++) {
      layoutSize = 150 + (index % 3) * 10
      await wrapper.setProps({ text: `race-${index} https://wot-ui.cn`, size: layoutSize, colorDark: index % 2 ? '#000000' : '#1C64FD' })
      await flush()
      if (index > 1) {
        // 模拟视图层晚于 Vue watcher 提交 resize，销毁旧位图，然后才通知原生绘制帧。
        lastCanvasContext()!.snapshot().fill(255)
        expect(frames).toHaveLength(1)
        frames.shift()!()
        await flush()
      }
    }
    const screen = lastCanvasContext()!
    expect(decodeFromPng({ width: screen.canvas.width, height: screen.canvas.height, data: screen.snapshot() })).toBe('race-8 https://wot-ui.cn')
    const path = await wrapper.vm.exportImage()
    expect(select).toHaveBeenCalledWith(`#${acquireCalls[0].id}`)
    expect(decodeExport(`data:image/png;base64,${files.get(path)}`)).toBe('race-8 https://wot-ui.cn')
    expect(tempFileCalls[0].options).toMatchObject({ destWidth: 510, destHeight: 510 })
    expect(tempFileCalls[0].options.width).toBeUndefined()
    fileBehavior.temp = 'wrong-size'
    await expect(wrapper.vm.exportImage()).rejects.toThrow(/尺寸/)
    expect(unlinks).toHaveLength(1)
    expect(files.has(path)).toBe(true)
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'mp-alipay')('支付宝节点接口失败后按当前 canvasId 导出并回读', async () => {
    behavior.uniPlatform = 'mp-alipay'
    fileBehavior.enabled = true
    const wrapper = await mountQr({ canvasId: 'order-code', text: 'order-456' })
    Object.assign(lastCanvasContext()!.canvas, { toTempFilePath: () => Promise.reject(new Error('node export unavailable')) })
    const path = await wrapper.vm.exportImage()
    expect(tempFileCalls).toHaveLength(1)
    expect(tempFileCalls[0].options.canvasId).toBe('order-code')
    expect(decodeExport(`data:image/png;base64,${files.get(path)}`)).toBe('order-456')
  })

  it('Web 返回可显示的 PNG Data URL，不写文件也不伪造路径', async () => {
    const wrapper = await mountQr({ text: 'web-export', size: 160 })
    const result = await wrapper.vm.exportImage()

    expect(result.startsWith('data:image/png;base64,')).toBe(true)
    expect(readPngSize(result)).toEqual({ width: 160, height: 160 })
    expect(decodeExport(result)).toBe('web-export')
    expect(fileWrites).toHaveLength(0)
    expect(tempFileCalls).toHaveLength(0)
    expect(unlinks).toHaveLength(0)
  })

  it('App 写入缓存文件并返回可读本地路径', async () => {
    behavior.uniPlatform = 'app'
    enableAppFileExport()
    const wrapper = await mountQr({ text: 'app-export', size: 180 })
    const result = await wrapper.vm.exportImage()

    expect(result).toMatch(/^unifile:\/\/cache\/wot-qr-code-[a-z0-9-]+\.png$/)
    expect(fileWrites).toHaveLength(1)
    expect(fileWrites[0].encoding).toBe('base64')
    expect(tempFileCalls).toHaveLength(0)
    const base64 = files.get(result)
    expect(base64).toBeTruthy()
    const dataUrl = `data:image/png;base64,${base64}`
    expect(readPngSize(dataUrl)).toEqual({ width: 180, height: 180 })
    expect(decodeExport(dataUrl)).toBe('app-export')
    expect(unlinks).toHaveLength(0)
  })

  it('App readFile 返回 ArrayBuffer 时仍能校验并返回路径', async () => {
    enableAppFileExport()
    fileBehavior.readAsBuffer = true
    const wrapper = await mountQr({ text: 'buffer-export', size: 150 })
    const result = await wrapper.vm.exportImage()

    expect(result).toMatch(/^unifile:\/\/cache\/wot-qr-code-[a-z0-9-]+\.png$/)
    const base64 = files.get(result)
    expect(base64).toBeTruthy()
    expect(decodeExport(`data:image/png;base64,${base64}`)).toBe('buffer-export')
  })

  it('多实例与并发导出生成不同文件，内容不互相覆盖', async () => {
    enableAppFileExport()
    const first = await mountQr({ text: 'instance-a', size: 160 })
    const second = await mountQr({ text: 'instance-b', size: 160 })
    const [a, b] = await Promise.all([first.vm.exportImage(), second.vm.exportImage()])

    expect(a).not.toBe(b)
    expect(files.size).toBe(2)
    expect(decodeExport(`data:image/png;base64,${files.get(a)}`)).toBe('instance-a')
    expect(decodeExport(`data:image/png;base64,${files.get(b)}`)).toBe('instance-b')

    const [c, d] = await Promise.all([first.vm.exportImage(), first.vm.exportImage()])
    expect(c).not.toBe(d)
    expect(files.size).toBe(4)
    expect(decodeExport(`data:image/png;base64,${files.get(c)}`)).toBe('instance-a')
    expect(decodeExport(`data:image/png;base64,${files.get(d)}`)).toBe('instance-a')
  })

  it('写盘失败明确 reject，且不删除其他请求已交付的文件', async () => {
    enableAppFileExport()
    const good = await mountQr({ text: 'keep-me', size: 140 })
    const goodPath = await good.vm.exportImage()
    expect(files.has(goodPath)).toBe(true)

    fileBehavior.write = 'fail'
    const bad = await mountQr({ text: 'write-fail', size: 140 })
    const error = await bad.vm.exportImage().catch((reason) => reason)

    expect((error as QrCodeError).stage).toBe('export')
    expect(notDeliveredError(error)?.code).toBe('export-write-failed')
    expect(files.has(goodPath)).toBe(true)
    expect(unlinks).not.toContain(goodPath)
  })

  it.each([
    ['写入空文件', { write: 'empty' as const }, 'export-file-empty'],
    ['写入非 PNG', { write: 'invalid' as const }, 'export-file-invalid'],
    ['写入错误尺寸', { write: 'wrong-size' as const }, 'export-file-invalid'],
    ['文件信息失败', { info: 'fail' as const }, 'export-file-missing'],
    ['文件大小为零', { info: 'zero' as const }, 'export-file-empty'],
    ['文件信息大小错误', { info: 'wrong-size' as const }, 'export-file-invalid'],
    ['读取失败', { read: 'fail' as const }, 'export-file-missing'],
    ['读取为空', { read: 'empty' as const }, 'export-file-empty'],
    ['读取非 PNG', { read: 'invalid' as const }, 'export-file-invalid'],
    ['读取错误尺寸', { read: 'wrong-size' as const }, 'export-file-invalid']
  ])('%s 时拒绝并清理本次创建的文件', async (_name, overrides, code) => {
    enableAppFileExport()
    Object.assign(fileBehavior, overrides)
    const wrapper = await mountQr({ text: 'file-failure', size: 120 })
    const error = await wrapper.vm.exportImage().catch((reason) => reason)

    expect((error as QrCodeError).stage).toBe('export')
    expect(notDeliveredError(error)?.code).toBe(code)
    expect(fileWrites).toHaveLength(1)
    const createdPath = fileWrites[0].filePath
    expect(files.has(createdPath)).toBe(false)
    expect(unlinks).toContain(createdPath)
  })

  it('卸载时取消进行中的写盘，晚到成功不会留下文件', async () => {
    enableAppFileExport()
    fileBehavior.write = 'hang'
    const wrapper = await mountQr({ text: 'cancel-write', size: 140 })
    const pending = wrapper.vm.exportImage()
    await waitUntil(() => pendingWrite != null, '等待写盘开始超时')
    const write = pendingWrite as unknown as FakeWriteOptions
    const createdPath = write.filePath

    wrapper.unmount()
    files.set(createdPath, write.data)
    write.success?.({ errMsg: 'ok' })
    pendingWrite = null

    await expect(pending).rejects.toMatchObject({ stage: 'cancelled' })
    expect(files.has(createdPath)).toBe(false)
    expect(unlinks).toContain(createdPath)
  })

  it('已成功交给调用者的路径不会在组件卸载时被删除', async () => {
    enableAppFileExport()
    const wrapper = await mountQr({ text: 'delivered-path', size: 140 })
    const result = await wrapper.vm.exportImage()

    wrapper.unmount()
    await flush()

    expect(files.has(result)).toBe(true)
    expect(unlinks).not.toContain(result)
  })

  it('写盘期间更新内容时清理旧文件并重导出最新内容', async () => {
    enableAppFileExport()
    fileBehavior.write = 'hang'
    const wrapper = await mountQr({ text: 'old-text', size: 140 })
    const pending = wrapper.vm.exportImage()
    await waitUntil(() => pendingWrite != null, '等待写盘开始超时')
    const firstWrite = pendingWrite as unknown as FakeWriteOptions
    const firstPath = firstWrite.filePath
    files.set(firstPath, firstWrite.data)

    await wrapper.setProps({ text: 'new-text' })
    await flush()
    fileBehavior.write = 'success'
    firstWrite.success?.({ errMsg: 'ok' })
    pendingWrite = null

    const result = await pending
    expect(result).not.toBe(firstPath)
    expect(files.has(firstPath)).toBe(false)
    expect(unlinks).toContain(firstPath)
    const base64 = files.get(result)
    expect(base64).toBeTruthy()
    expect(decodeExport(`data:image/png;base64,${base64}`)).toBe('new-text')
    expect(files.size).toBe(1)
  })

  describe.runIf(process.env.WOT_X_TEST_PLATFORM === 'mp-weixin')('微信宿主节点导出', () => {
    it('微信返回宿主临时文件路径，并通过回读校验 PNG', async () => {
      behavior.uniPlatform = 'mp-weixin'
      enableWeixinTempExport()
      const wrapper = await mountQr({ text: 'wechat-export', size: 180 })
      const result = await wrapper.vm.exportImage()

      expect(result).toMatch(/^wxfile:\/\/tmp_\d+\.png$/)
      expect(tempFileCalls).toHaveLength(1)
      expect(tempFileCalls[0].options.canvas).toBe(contexts[0].context.canvas)
      expect(tempFileCalls[0].options.width).toBe(180)
      expect(tempFileCalls[0].options.destWidth).toBe(180)
      expect(tempFileCalls[0].options.fileType).toBe('png')
      expect(tempFileCalls[0].component).toBeTruthy()
      expect(files.has(result)).toBe(true)
      expect(decodeExport(`data:image/png;base64,${files.get(result)}`)).toBe('wechat-export')
    })

    it('微信导出使用组件内查询节点，不把 context.canvas 当作宿主节点', async () => {
      enableWeixinTempExport()
      const node = { marker: 'queried-canvas' }
      interface ExportQuery {
        in: (component: unknown) => ExportQuery
        select: (selector: string) => ExportQuery
        fields: (options: unknown, done: (result: { node: unknown }) => void) => void
        exec: () => void
      }
      const query: ExportQuery = {
        in: vi.fn((_component: unknown) => query),
        select: vi.fn((_selector: string) => query),
        fields: vi.fn((_options: unknown, done: (result: { node: unknown }) => void) => {
          done({ node })
        }),
        exec: vi.fn()
      }
      vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
      const wrapper = await mountQr({ text: 'queried-node', size: 180 })
      const result = await wrapper.vm.exportImage()

      expect(query.select).toHaveBeenCalledWith(`#${acquireCalls[0].id}`)
      expect(query.in).toHaveBeenCalledWith(acquireCalls[0].component)
      expect(tempFileCalls[0].options.canvas).toBe(node)
      expect(tempFileCalls[0].options).not.toHaveProperty('canvasId')
      expect(decodeExport(`data:image/png;base64,${files.get(result)}`)).toBe('queried-node')
    })

    it.each(['missing', 'throw', 'timeout'] as const)('微信节点查询 %s 不继续交付临时文件', async (mode) => {
      enableWeixinTempExport()
      const query = {
        in: (_component: unknown) => query,
        select: (_selector: string) => query,
        fields: (_options: unknown, done: (result: null) => void) => {
          if (mode === 'throw') throw new Error('query failed')
          if (mode === 'missing') done(null)
        },
        exec: () => {}
      }
      vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
      const wrapper = await mountQr({ text: 'query-failure', size: 120 })
      vi.useFakeTimers()
      try {
        const result = wrapper.vm.exportImage().catch((error: unknown) => error)
        await flush()
        if (mode === 'timeout') await vi.advanceTimersByTimeAsync(1000)
        const error = (await result) as QrCodeError
        expect(error.stage).toBe('export')
        expect(tempFileCalls).toHaveLength(0)
        expect(vi.getTimerCount()).toBe(0)
      } finally {
        vi.useRealTimers()
      }
    })

    it('微信节点查询期间卸载，迟到节点不触发临时文件导出', async () => {
      enableWeixinTempExport()
      let deliverNode: ((result: { node: unknown }) => void) | undefined
      const query = {
        in: (_component: unknown) => query,
        select: (_selector: string) => query,
        fields: (_options: unknown, done: (result: { node: unknown }) => void) => {
          deliverNode = done
        },
        exec: () => {}
      }
      vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
      const wrapper = await mountQr({ text: 'query-unmount', size: 120 })
      const result = wrapper.vm.exportImage().catch((error: unknown) => error)
      await waitUntil(() => deliverNode !== undefined, 'export query did not start')
      wrapper.unmount()
      deliverNode!({ node: { marker: 'late-node' } })
      expect(notDeliveredError(await result)?.code).toBe('export-cancelled')
      expect(tempFileCalls).toHaveLength(0)
      expect(files.size).toBe(0)
    })

    it.each([
      ['调用失败', { temp: 'fail' as const }, 'export-temp-file-failed'],
      ['临时文件为空', { temp: 'empty' as const }, 'export-file-empty'],
      ['临时文件非 PNG', { temp: 'invalid' as const }, 'export-file-invalid'],
      ['临时文件尺寸错误', { temp: 'wrong-size' as const }, 'export-size-mismatch'],
      ['临时文件不存在', { temp: 'missing' as const }, 'export-file-missing'],
      ['未返回路径', { temp: 'no-path' as const }, 'export-file-missing']
    ])('微信临时文件%s时拒绝导出', async (_name, overrides, code) => {
      enableWeixinTempExport()
      Object.assign(fileBehavior, overrides)
      const wrapper = await mountQr({ text: 'wechat-failure', size: 120 })
      const error = await wrapper.vm.exportImage().catch((reason) => reason)

      expect((error as QrCodeError).stage).toBe('export')
      expect(notDeliveredError(error)?.code).toBe(code)
      expect(tempFileCalls).toHaveLength(1)
    })
  })

  it('缺少文件能力且不是 Web 时明确拒绝，不用 Data URL 冒充路径', async () => {
    behavior.uniPlatform = 'app'
    fileBehavior.enabled = true
    fileBehavior.cachePath = ''
    fileBehavior.userDataPath = 'wxfile://usr'
    fileBehavior.tempApi = false
    const wrapper = await mountQr({ text: 'unsupported', size: 120 })
    const error = await wrapper.vm.exportImage().catch((reason) => reason)

    expect((error as QrCodeError).stage).toBe('export')
    expect((error as QrCodeError).message).toContain('缺少 PNG 文件导出能力')
    expect(notDeliveredError(error)?.code).toBe('export-unsupported')
    expect(fileWrites).toHaveLength(0)
    expect(tempFileCalls).toHaveLength(0)
  })

  it('inspectCanvasExport 同时支持 Data URL 与本地文件', async () => {
    const dataUrl = encodePng(3, 4, new Uint8ClampedArray(3 * 4 * 4).fill(255))
    await expect(inspectCanvasExport(dataUrl)).resolves.toMatchObject({ kind: 'data-url', width: 3, height: 4 })

    enableAppFileExport()
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
    const filePath = 'unifile://cache/inspect.png'
    files.set(filePath, base64)
    await expect(inspectCanvasExport(filePath)).resolves.toMatchObject({
      kind: 'file',
      width: 3,
      height: 4,
      byteLength: Buffer.from(base64, 'base64').length
    })
  })

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')(
    'node cache reuses one node for color/size exports, preserves readback validation, and isolates remount',
    async () => {
      enableWeixinTempExport()
      const nodes: unknown[] = []
      const query: NodeCacheQuery = {
        in: (_: unknown) => query,
        select: (_: string) => query,
        fields: (_: unknown, done: (value: { node: unknown }) => void) => {
          const node = { index: nodes.length }
          nodes.push(node)
          done({ node })
        },
        exec: () => {}
      }
      vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
      const wrapper = await mountQr({ text: 'cached-node', size: 120 })
      await wrapper.vm.exportImage()
      await wrapper.setProps({ colorDark: '#ff0000', size: 160 })
      const path = await wrapper.vm.exportImage()
      expect(nodes).toHaveLength(1)
      expect(tempFileCalls[1].options.canvas).toBe(nodes[0])
      expect(decodeExport(`data:image/png;base64,${files.get(path)}`)).toBe('cached-node')
      fileBehavior.temp = 'wrong-size'
      await expect(wrapper.vm.exportImage()).rejects.toBeInstanceOf(Error)
      expect(nodes).toHaveLength(1)
      fileBehavior.temp = 'success'
      wrapper.unmount()
      const next = await mountQr({ text: 'next-instance', size: 120 })
      await next.vm.exportImage()
      expect(nodes).toHaveLength(2)
      expect(tempFileCalls.at(-1)!.options.canvas).toBe(nodes[1])
    }
  )

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')('failed node query is not cached and can recover on the next export', async () => {
    enableWeixinTempExport()
    let calls = 0
    const query: NodeCacheQuery = {
      in: (_: unknown) => query,
      select: (_: string) => query,
      fields: (_: unknown, done: (value: { node: unknown } | null) => void) => {
        calls++
        done(calls === 1 ? null : { node: { marker: 'recovered' } })
      },
      exec: () => {}
    }
    vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
    const wrapper = await mountQr({ text: 'recover-query', size: 120 })
    await expect(wrapper.vm.exportImage()).rejects.toBeInstanceOf(Error)
    await wrapper.vm.exportImage()
    await wrapper.vm.exportImage()
    expect(calls).toBe(2)
  })
})

async function captureBackground(wrapper: ReturnType<typeof mount>) {
  const context = contexts[contexts.length - 1].context
  return encodePng(context.canvas.width, context.canvas.height, context.snapshot())
}

function decodeModules(modules: boolean[][]) {
  const moduleScale = 8
  const quietZone = 4
  const moduleCount = modules.length
  const imageSize = (moduleCount + quietZone * 2) * moduleScale
  const data = new Uint8ClampedArray(imageSize * imageSize * 4)
  for (let y = 0; y < imageSize; y++) {
    for (let x = 0; x < imageSize; x++) {
      const row = Math.floor(y / moduleScale) - quietZone
      const col = Math.floor(x / moduleScale) - quietZone
      const dark = row >= 0 && row < moduleCount && col >= 0 && col < moduleCount && modules[row][col]
      const offset = (y * imageSize + x) * 4
      const color = dark ? 0 : 255
      data[offset] = color
      data[offset + 1] = color
      data[offset + 2] = color
      data[offset + 3] = 255
    }
  }
  return jsQR(data, imageSize, imageSize, { inversionAttempts: 'dontInvert' })?.data
}

function decodeExport(dataUrl: string) {
  return decodeFromPng(decodePng(dataUrl))
}

function decodeFromPng(png: { width: number; height: number; data: Uint8ClampedArray }) {
  const border = Math.ceil(Math.max(png.width, png.height) / 6)
  const width = png.width + border * 2
  const height = png.height + border * 2
  const padded = new Uint8ClampedArray(width * height * 4).fill(255)
  for (let y = 0; y < png.height; y++) {
    padded.set(png.data.slice(y * png.width * 4, (y + 1) * png.width * 4), ((y + border) * width + border) * 4)
  }
  return jsQR(padded, width, height, { inversionAttempts: 'dontInvert' })?.data
}

function rgbaAt(png: { width: number; height: number; data: Uint8ClampedArray }, x: number, y: number): number[] {
  const offset = (y * png.width + x) * 4
  return [png.data[offset], png.data[offset + 1], png.data[offset + 2], png.data[offset + 3]]
}

function parseColor(value: string): Color {
  const normalized = value.trim().toLowerCase()
  if (normalized === 'transparent') return [0, 0, 0, 0]
  if (normalized === 'white') return [255, 255, 255, 255]
  if (normalized === 'black') return [0, 0, 0, 255]
  const hex = normalized.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)
  if (hex) {
    const value = hex[1]
    const full =
      value.length === 3
        ? value
            .split('')
            .map((part) => part + part)
            .join('')
        : value
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16), 255]
  }
  const rgb = normalized.match(/^rgba?\(([^)]+)\)$/)
  if (rgb) {
    const parts = rgb[1].split(',').map((part) => Number(part.trim()))
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, Math.round((parts[3] ?? 1) * 255)]
  }
  return [0, 0, 0, 255]
}

/* -------------------------------------------------------------------------- */
/* 独立 PNG 编解码：只用于测试导出样本，不复用组件实现。 */
/* -------------------------------------------------------------------------- */

function encodePng(width: number, height: number, rgba: Uint8ClampedArray) {
  const stride = width * 4
  const raw = new Uint8Array((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    raw.set(rgba.slice(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  }
  const header = new Uint8Array(13)
  writeUint32(header, 0, width)
  writeUint32(header, 4, height)
  header[8] = 8
  header[9] = 6
  header[10] = 0
  header[11] = 0
  header[12] = 0
  const idat = deflateRaw(raw)
  return (
    'data:image/png;base64,' +
    Buffer.from(concatBytes([PNG_SIGNATURE, pngChunk('IHDR', header), pngChunk('IDAT', idat), pngChunk('IEND', new Uint8Array(0))])).toString(
      'base64'
    )
  )
}

function decodePng(dataUrl: string) {
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
  const bytes = new Uint8Array(Buffer.from(base64, 'base64'))
  for (let index = 0; index < PNG_SIGNATURE.length; index++) {
    if (bytes[index] !== PNG_SIGNATURE[index]) throw new Error('PNG 签名不匹配')
  }
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  const idat: Uint8Array[] = []
  while (offset < bytes.length) {
    const length = readUint32(bytes, offset)
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7])
    const data = bytes.slice(offset + 8, offset + 8 + length)
    offset += 12 + length
    if (type === 'IHDR') {
      width = readUint32(data, 0)
      height = readUint32(data, 4)
      bitDepth = data[8]
      colorType = data[9]
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
  }
  if (bitDepth !== 8) throw new Error(`不支持的 PNG 位深：${bitDepth}`)
  if (colorType !== 6) throw new Error(`不支持的 PNG 颜色类型：${colorType}`)
  const raw = inflateRaw(concatBytes(idat))
  const stride = width * 4
  const pixels = new Uint8ClampedArray(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const source = raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    const target = pixels.slice(y * stride, (y + 1) * stride)
    unfilter(filter, source, target, y === 0 ? null : pixels.slice((y - 1) * stride, y * stride), 4)
    pixels.set(target, y * stride)
  }
  return { width, height, data: pixels }
}

function unfilter(filter: number, source: Uint8Array, target: Uint8ClampedArray, previous: Uint8ClampedArray | null, bpp: number) {
  for (let index = 0; index < source.length; index++) {
    const left = index >= bpp ? target[index - bpp] : 0
    const up = previous ? previous[index] : 0
    const upLeft = previous && index >= bpp ? previous[index - bpp] : 0
    let value = source[index]
    if (filter === 1) value += left
    else if (filter === 2) value += up
    else if (filter === 3) value += Math.floor((left + up) / 2)
    else if (filter === 4) value += paeth(left, up, upLeft)
    target[index] = value & 0xff
  }
}

function paeth(left: number, up: number, upLeft: number) {
  const estimate = left + up - upLeft
  const leftDistance = Math.abs(estimate - left)
  const upDistance = Math.abs(estimate - up)
  const upLeftDistance = Math.abs(estimate - upLeft)
  if (leftDistance <= upDistance && leftDistance <= upLeftDistance) return left
  if (upDistance <= upLeftDistance) return up
  return upLeft
}

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index++) {
    let value = index
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    table[index] = value >>> 0
  }
  return table
})()

function pngChunk(type: string, data: Uint8Array) {
  const typeBytes = new Uint8Array([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)])
  const body = concatBytes([typeBytes, data])
  const chunk = new Uint8Array(body.length + 8)
  writeUint32(chunk, 0, data.length)
  chunk.set(body, 4)
  writeUint32(chunk, chunk.length - 4, crc32(body))
  return chunk
}

function crc32(data: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function concatBytes(chunks: Uint8Array[]) {
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0)
  const result = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }
  return result
}

function writeUint32(target: Uint8Array, offset: number, value: number) {
  target[offset] = (value >>> 24) & 0xff
  target[offset + 1] = (value >>> 16) & 0xff
  target[offset + 2] = (value >>> 8) & 0xff
  target[offset + 3] = value & 0xff
}

function readUint32(source: Uint8Array, offset: number) {
  return ((source[offset] << 24) | (source[offset + 1] << 16) | (source[offset + 2] << 8) | source[offset + 3]) >>> 0
}

function deflateRaw(data: Uint8Array) {
  return new Uint8Array(deflateSync(data))
}

function inflateRaw(data: Uint8Array) {
  return new Uint8Array(inflateSync(data))
}

interface NodeCacheQuery {
  in: (component: unknown) => NodeCacheQuery
  select: (selector: string) => NodeCacheQuery
  fields: (options: unknown, done: (value: { node: unknown } | null) => void) => void
  exec: () => void
}

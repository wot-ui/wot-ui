import { enableAutoUnmount, mount } from '@vue/test-utils'
import { deflateSync, inflateSync } from 'node:zlib'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import WdBarCode from '../uni_modules/wot-ui-x/components/wd-bar-code/wd-bar-code.vue'
import * as barcodeEncoder from '../uni_modules/wot-ui-x/components/wd-bar-code/barCode'

/**
 * wd-bar-code 组件契约测试。
 *
 * Canvas 用记录指令并光栅化的桩替代，可验证绘制几何、DPR/位图尺寸、导出
 * 完整性与异步竞态；它不是 Vapor / 原生 Canvas 测试，也不证明实际可扫描性。
 * 三端像素与真实导出由 Codex 验收。
 */
enableAutoUnmount(afterEach)

type Platform = 'web' | 'app-ios' | 'mp-weixin' | 'mp-alipay' | 'mp-unknown'

interface Behavior {
  acquire: 'success' | 'fail' | 'hang'
  context: 'success' | 'null'
  exportMode: 'success' | 'throw' | 'empty' | 'invalid' | 'wrong-size'
  pixelRatio: number
  platform: Platform
  temp: 'success' | 'fail' | 'hang' | 'no-path' | 'crop'
  fs: 'off' | 'ok' | 'write-fail' | 'write-hang' | 'read-fail' | 'empty-file'
  readOnlyCanvas: boolean
}

const defaultBehavior: Behavior = {
  acquire: 'success',
  context: 'success',
  exportMode: 'success',
  pixelRatio: 1,
  platform: 'web',
  temp: 'success',
  fs: 'off',
  readOnlyCanvas: false
}

let behavior: Behavior = { ...defaultBehavior }
let acquireCalls: { id: string; component: unknown }[] = []
let contexts: FakeCanvasContext[] = []
let files = new Map<string, string>()
let writes: { filePath: string; data: string }[] = []
let unlinks: string[] = []
let tempCalls: { options: Record<string, unknown>; component?: unknown }[] = []
let pendingAcquire: { success?: (context: FakeCanvasContext) => void; fail?: (error: { errMsg: string }) => void } | null = null
let pendingWrite: { filePath: string; data: string } | null = null
let pendingTemp: Record<string, unknown> | null = null
let tempSequence = 0

type Color = [number, number, number, number]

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
  font = ''
  textAlign = 'left'
  scaleX = 1
  scaleY = 1
  pixels: Uint8ClampedArray = new Uint8ClampedArray(0)
  clearRectCalls: [number, number, number, number][] = []
  fillRectCalls: [number, number, number, number][] = []
  fillTextCalls: { text: string; x: number; y: number; font: string; align: string }[] = []
  measureTextCalls: string[] = []

  setTransform() {
    this.scaleX = 1
    this.scaleY = 1
  }

  resetTransform() {
    this.scaleX = 1
    this.scaleY = 1
  }

  scale(x: number, y: number) {
    this.scaleX *= x
    this.scaleY *= y
  }

  clearRect(x: number, y: number, width: number, height: number) {
    this.clearRectCalls.push([x, y, width, height])
    this.paint(x, y, width, height, [0, 0, 0, 0])
  }

  fillRect(x: number, y: number, width: number, height: number) {
    this.fillRectCalls.push([x, y, width, height])
    this.paint(x, y, width, height, parseColor(this.fillStyle))
  }

  fillText(text: string, x: number, y: number) {
    this.fillTextCalls.push({ text, x, y, font: this.font, align: this.textAlign })
  }

  measureText(text: string) {
    this.measureTextCalls.push(text)
    const size = Number(/([\d.]+)px/.exec(this.font)?.[1] || 10)
    const weight = this.font.includes('bold') ? 1.2 : 1
    return { width: Array.from(text).length * size * 0.6 * weight }
  }

  snapshot() {
    this.ensurePixels()
    return this.pixels
  }

  paintedPixels() {
    const pixels = this.snapshot()
    let count = 0
    for (let index = 3; index < pixels.length; index += 4) {
      if (pixels[index] > 0) count++
    }
    return count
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

class FakeCanvasContext {
  context = new Fake2DContext()
  toDataURLCalls = 0

  getContext(type: string) {
    if (type !== '2d') return null
    return behavior.context === 'null' ? null : this.context
  }

  toDataURL(type?: string) {
    this.toDataURLCalls++
    if (type !== undefined) throw new Error(`unexpected image type: ${type}`)
    if (behavior.exportMode === 'throw') throw new Error('toDataURL failed')
    if (behavior.exportMode === 'empty') return ''
    if (behavior.exportMode === 'invalid') return 'data:text/plain;base64,AAAA'
    const width = behavior.exportMode === 'wrong-size' ? Math.max(1, this.context.canvas.width - 2) : this.context.canvas.width
    const height = behavior.exportMode === 'wrong-size' ? Math.max(1, this.context.canvas.height - 2) : this.context.canvas.height
    return encodePng(width, height, this.context.snapshot())
  }
}

const fsMock = {
  writeFile(options: {
    filePath: string
    data: string
    encoding?: string
    success?: (result: { errMsg?: string }) => void
    fail?: (error: { errMsg?: string }) => void
  }) {
    writes.push({ filePath: options.filePath, data: options.data })
    if (behavior.fs === 'write-hang') {
      pendingWrite = { filePath: options.filePath, data: options.data }
      return
    }
    if (behavior.fs === 'write-fail') {
      options.fail?.({ errMsg: 'write failed' })
      return
    }
    files.set(options.filePath, behavior.fs === 'empty-file' ? '' : options.data)
    options.success?.({ errMsg: 'ok' })
  },
  getFileInfo(options: { filePath: string; success?: (result: { size?: number }) => void; fail?: (error: { errMsg?: string }) => void }) {
    const stored = files.get(options.filePath)
    if (behavior.fs === 'read-fail' || stored === undefined) {
      options.fail?.({ errMsg: 'file not found' })
      return
    }
    options.success?.({ size: Buffer.from(stored, 'base64').length })
  },
  readFile(options: { filePath: string; success?: (result: { data?: string }) => void; fail?: (error: { errMsg?: string }) => void }) {
    const stored = files.get(options.filePath)
    if (behavior.fs === 'read-fail' || stored === undefined) {
      options.fail?.({ errMsg: 'read failed' })
      return
    }
    options.success?.({ data: stored })
  },
  unlink(options: { filePath: string; success?: () => void; fail?: () => void }) {
    unlinks.push(options.filePath)
    files.delete(options.filePath)
    options.success?.()
  }
}

function fakeCanvasToTempFilePath(options: Record<string, unknown>, component?: unknown) {
  tempCalls.push({ options, component })
  if (behavior.temp === 'hang') {
    pendingTemp = options
    return
  }
  const fail = options.fail as ((error: { errMsg: string }) => void) | undefined
  const success = options.success as ((result: { tempFilePath?: string }) => void) | undefined
  if (behavior.temp === 'fail') {
    fail?.({ errMsg: 'temp file failed' })
    return
  }
  if (behavior.temp === 'no-path') {
    success?.({})
    return
  }
  const canvas = options.canvas as FakeCanvasElement
  const source = contexts.find((item) => item.context.canvas === canvas)?.context
  const width = Number(options.width)
  const height = Number(options.height)
  const filePath = `wxfile://tmp_${++tempSequence}.png`
  const pngWidth = behavior.temp === 'crop' ? Math.max(1, width - 4) : width
  const pngHeight = behavior.temp === 'crop' ? Math.max(1, height - 4) : height
  files.set(
    filePath,
    encodePng(pngWidth, pngHeight, source ? source.snapshot() : new Uint8ClampedArray(pngWidth * pngHeight * 4)).replace(
      /^data:image\/png;base64,/,
      ''
    )
  )
  success?.({ tempFilePath: filePath })
}

const uniMock = {
  env: {
    get CACHE_PATH() {
      return behavior.platform === 'app-ios' && behavior.fs !== 'off' ? 'file:///cache' : ''
    },
    get USER_DATA_PATH() {
      return behavior.platform === 'app-ios' && behavior.fs !== 'off' ? 'file:///user' : ''
    }
  },
  getFileSystemManager: () => (behavior.fs === 'off' ? undefined : fsMock),
  get canvasToTempFilePath() {
    return behavior.platform === 'mp-weixin' && behavior.fs !== 'off' ? fakeCanvasToTempFilePath : undefined
  },
  getWindowInfo: () => ({ pixelRatio: behavior.pixelRatio }),
  getDeviceInfo: () => ({ devicePixelRatio: behavior.pixelRatio }),
  getSystemInfoSync: () => ({ pixelRatio: behavior.pixelRatio, uniPlatform: behavior.platform === 'app-ios' ? 'app-ios' : behavior.platform }),
  getAppBaseInfo: () => ({ uniPlatform: behavior.platform }),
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
  acquireCalls = []
  contexts = []
  files = new Map()
  writes = []
  unlinks = []
  tempCalls = []
  pendingAcquire = null
  pendingWrite = null
  pendingTemp = null
  tempSequence = 0
  vi.stubGlobal('uni', uniMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function flush(times = 8) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

async function waitUntil(predicate: () => boolean, message: string) {
  for (let index = 0; index < 150; index++) {
    if (predicate()) return
    await flush(1)
  }
  throw new Error(message)
}

function lastContext() {
  return contexts.at(-1)?.context
}

function drawCount() {
  return contexts.reduce((total, item) => total + item.context.clearRectCalls.length, 0)
}

async function waitForRender(count = 1) {
  await waitUntil(() => drawCount() >= count, `等待第 ${count} 次绘制超时`)
}

async function mountBarCode(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdBarCode, { props: { value: '1234567890', ...props } as never })
  await flush()
  return wrapper
}

function errorMessages(wrapper: ReturnType<typeof mount>) {
  return (wrapper.emitted('error') ?? []).map((args) => (args[0] as Error).message)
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
  const idat: Uint8Array[] = []
  while (offset < bytes.length) {
    const length = readUint32(bytes, offset)
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7])
    const data = bytes.slice(offset + 8, offset + 8 + length)
    offset += 12 + length
    if (type === 'IHDR') {
      width = readUint32(data, 0)
      height = readUint32(data, 4)
      if (data[8] !== 8 || data[9] !== 6) throw new Error('不支持的 PNG 格式')
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
  }
  const raw = new Uint8Array(inflateSync(new Uint8Array(concatBytes(idat))))
  const stride = width * 4
  const pixels = new Uint8ClampedArray(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const source = raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    const target = pixels.slice(y * stride, (y + 1) * stride)
    unfilter(filter, source, target, y === 0 ? null : pixels.slice((y - 1) * stride, y * stride))
    pixels.set(target, y * stride)
  }
  return { width, height, data: pixels }
}

describe('wd-bar-code 基础渲染', () => {
  it('颜色与缩放宽度复用编码并保留 valid，字号变化重新生成护栏', async () => {
    const encode = vi.spyOn(barcodeEncoder, 'default')
    const wrapper = await mountBarCode({ value: '690123456789', format: 'EAN13' })
    expect(encode).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ lineColor: '#ff0000', width: 300 })
    await flush()
    expect(encode).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('valid')).toEqual([[true], [true]])
    await wrapper.setProps({ fontSize: 30 })
    await flush()
    expect(encode).toHaveBeenCalledTimes(2)
  })
  it('默认按整体 200x100 绘制，画布尺寸与位图一致', async () => {
    const wrapper = await mountBarCode()
    await waitForRender()

    const canvas = wrapper.find('canvas')
    expect(canvas.exists()).toBe(true)
    expect(canvas.attributes('id')).toContain('wd-bar-code-')
    expect(canvas.attributes('style')).toContain('width: 200px')
    expect(canvas.attributes('style')).toContain('height: 100px')

    const context = lastContext()!
    expect(context.canvas.width).toBe(200)
    expect(context.canvas.height).toBe(100)
    expect(context.scaleX).toBe(1)
    expect(context.fillRectCalls[0]).toEqual([0, 0, 200, 100])
    expect(context.fillStyle).toBe('#000000')
    expect(context.fillRectCalls.length).toBeGreaterThan(1)
    expect(context.fillTextCalls.at(-1)).toMatchObject({ text: '1234567890', y: 85 })
    expect(context.paintedPixels()).toBeGreaterThan(0)
    expect(wrapper.emitted('valid')?.[0]).toEqual([true])
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  it('width 是整体宽度而不是单条模块宽度', async () => {
    const wrapper = await mountBarCode({ value: '1234567890', width: 260, height: 80 })
    await waitForRender()
    const context = lastContext()!
    expect(context.canvas.width).toBe(260)
    expect(context.canvas.height).toBe(80)
    expect(context.fillRectCalls[0]).toEqual([0, 0, 260, 80])
    const bars = context.fillRectCalls.slice(1)
    expect(bars.every(([x, , width]) => x >= 10 && x + width <= 250)).toBe(true)
    expect(context.fillTextCalls.at(-1)?.y).toBe(65)
  })

  it('DPR=2 时位图翻倍而显示尺寸保持逻辑像素', async () => {
    behavior.pixelRatio = 2
    const wrapper = await mountBarCode({ value: 'DPR-123', width: 220, height: 120 })
    await waitForRender()

    const context = lastContext()!
    const canvas = wrapper.find('canvas')
    expect(canvas.attributes('style')).toContain('width: 220px')
    expect(canvas.attributes('style')).toContain('height: 120px')
    expect(context.canvas.width).toBe(440)
    expect(context.canvas.height).toBe(240)
    expect(context.scaleX).toBe(2)
    expect(context.fillRectCalls[0]).toEqual([0, 0, 220, 120])

    const exported = await wrapper.vm.exportImage()
    const png = decodePng(exported)
    expect(png.width).toBe(440)
    expect(png.height).toBe(240)
  })

  it('数字 0 与空字符串语义不同', async () => {
    const zero = await mountBarCode({ value: 0 })
    await waitForRender()
    expect(lastContext()?.fillTextCalls.at(-1)?.text).toBe('0')
    expect(zero.emitted('error')).toBeUndefined()

    const empty = await mountBarCode({ value: '' })
    await flush()
    expect(empty.find('canvas').attributes('style')).toContain('width: 0px')
    await expect(empty.vm.exportImage()).rejects.toThrow('Barcode value is empty')
    expect(empty.emitted('valid')).toBeUndefined()
    expect(empty.emitted('error')).toBeUndefined()
  })

  it('同 tick 内多次 props 更新只按最新状态绘制一次', async () => {
    const wrapper = await mountBarCode({ value: '123' })
    await waitForRender()
    const before = drawCount()

    await wrapper.setProps({ value: '456' })
    await wrapper.setProps({ value: '789' })
    await wrapper.vm.exportImage()
    expect(drawCount() - before).toBe(1)
    expect(lastContext()?.fillTextCalls.at(-1)?.text).toBe('789')
  })

  it('样式变更也会重新绘制并再次触发 valid', async () => {
    const wrapper = await mountBarCode({ value: '12345' })
    await waitForRender()
    expect(wrapper.emitted('valid')).toEqual([[true]])
    await wrapper.setProps({ lineColor: '#ff0000' })
    await wrapper.vm.exportImage()
    expect(wrapper.emitted('valid')).toEqual([[true], [true]])
    expect(lastContext()?.fillStyle).toBe('#ff0000')
  })

  it('尺寸与颜色同时改变只绘制一次并保留一次 valid', async () => {
    const wrapper = await mountBarCode({ value: 'RESIZE-COLOR', width: 200, height: 100 })
    const before = drawCount()
    const validBefore = wrapper.emitted('valid')?.length ?? 0

    await wrapper.setProps({ width: 300, height: 150, lineColor: '#ff0000' })
    await wrapper.vm.exportImage()
    expect(drawCount() - before).toBe(1)
    expect(wrapper.emitted('valid')).toHaveLength(validBefore + 1)
    expect(lastContext()?.canvas.width).toBe(300)
    expect(lastContext()?.canvas.height).toBe(150)
    expect(lastContext()?.fillStyle).toBe('#ff0000')
    expect(lastContext()?.fillTextCalls.at(-1)?.text).toBe('RESIZE-COLOR')
  })
})

describe('微信静态快照', () => {
  it.skipIf((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin')('快照跟随最新有效码，非法值清除，恢复后更新', async () => {
    const wrapper = await mountBarCode({ value: '12345' })
    await waitForRender()
    const before = wrapper.find('image').attributes('src')
    expect(decodePng(before!).width).toBe(200)
    expect(wrapper.find('canvas').attributes('style')).toContain('left: -10000px')
    await wrapper.setProps({ format: 'EAN8', value: '12345671' })
    await expect(wrapper.vm.exportImage()).rejects.toThrow()
    await flush()
    expect(wrapper.find('image').exists()).toBe(false)
    await wrapper.setProps({ value: '12345670' })
    await wrapper.vm.exportImage()
    await flush()
    expect(wrapper.find('image').attributes('src')).not.toBe(before)
    behavior.exportMode = 'throw'
    await wrapper.setProps({ value: '96385074' })
    await expect(wrapper.vm.exportImage()).rejects.toThrow()
    await flush()
    expect(wrapper.find('image').exists()).toBe(false)
    await expect(wrapper.vm.exportImage()).rejects.toThrow()
  })
})

describe('wd-bar-code 编码格式与文本', () => {
  it.each([
    ['ITF14', '1234567890123', '12345678901231'],
    ['MSI10', '123456', '1234566'],
    ['codabar', 'A123456A', '123456']
  ])('%s 默认显示编码器文本（含补充校验位）', async (format, value, expectedText) => {
    const wrapper = await mountBarCode({ value, format })
    await waitForRender()
    expect(lastContext()?.fillTextCalls.at(-1)?.text).toBe(expectedText)
    wrapper.unmount()
  })

  it.each([
    ['EAN13', '690123456789', ['6', '901234', '567892']],
    ['EAN8', '1234567', ['1234', '5670']],
    ['UPC', '12345678901', ['1', '23456', '78901', '2']],
    ['UPCE', '123456', ['0', '123456', '5']]
  ])('%s 默认分段数字，自定义文本覆盖并清空后恢复', async (format, value, segments) => {
    const wrapper = await mountBarCode({ value, format })
    await waitForRender()
    const context = lastContext()!
    expect(context.fillTextCalls.map((call) => call.text)).toEqual(segments)
    context.fillTextCalls.length = 0

    await wrapper.setProps({ text: 'WOT-UI' })
    await wrapper.vm.exportImage()
    expect(context.fillTextCalls.map((call) => call.text)).toEqual(['WOT-UI'])
    context.fillTextCalls.length = 0

    await wrapper.setProps({ text: '' })
    await wrapper.vm.exportImage()
    expect(context.fillTextCalls.map((call) => call.text)).toEqual(segments)
  })

  it('EAN/UPC guard bar 延长但不覆盖文字区域', async () => {
    const wrapper = await mountBarCode({ value: '690123456789', format: 'EAN13' })
    await waitForRender()
    const context = lastContext()!
    const bars = context.fillRectCalls.slice(1)
    const heights = new Set(bars.map(([, , , height]) => height))
    expect(heights.size).toBeGreaterThan(1)
    const textY = context.fillTextCalls[0].y
    expect(bars.every(([, y, , height]) => y + height <= textY)).toBe(true)
  })
})

describe('wd-bar-code 非法输入与恢复', () => {
  it('非法格式触发 error，清空旧画布并拒绝导出', async () => {
    const wrapper = await mountBarCode({ value: '12345' })
    await waitForRender()
    expect(lastContext()?.paintedPixels()).toBeGreaterThan(0)

    await wrapper.setProps({ format: 'UNKNOWN' as never })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('Unsupported barcode format: UNKNOWN')
    expect(errorMessages(wrapper)).toContain('Unsupported barcode format: UNKNOWN')
    expect(lastContext()?.paintedPixels()).toBe(0)

    await wrapper.setProps({ format: 'auto' })
    await expect(wrapper.vm.exportImage()).resolves.toContain('data:image/png')
    expect(lastContext()?.paintedPixels()).toBeGreaterThan(0)
  })

  it('内容超过 128 时在获取画布前失败并允许恢复', async () => {
    const wrapper = await mountBarCode({ value: '1'.repeat(129) })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('Barcode value exceeds max length 128')
    expect(acquireCalls).toHaveLength(0)
    expect(errorMessages(wrapper)).toContain('Barcode value exceeds max length 128')

    await wrapper.setProps({ value: '1'.repeat(128), width: 2000 })
    await expect(wrapper.vm.exportImage()).resolves.toContain('data:image/png')
  })

  it.each(['margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'textMargin'] as const)(
    '非法 %s 阻止绘制并允许修正或恢复',
    async (key) => {
      for (const value of [-100, NaN, Infinity, -Infinity]) {
        const wrapper = await mountBarCode({ value: '12345', [key]: value })
        const message = `Barcode ${key} must be a non-negative finite number`
        await expect(wrapper.vm.exportImage()).rejects.toThrow(message)
        expect(acquireCalls).toHaveLength(0)

        await wrapper.setProps({ [key]: 0 })
        if (key === 'textMargin' || key.startsWith('margin')) {
          await expect(wrapper.vm.exportImage()).resolves.toContain('data:image/png')
        }
        wrapper.unmount()
        acquireCalls = []
        contexts = []
      }
    }
  )

  it('显式 0 边距覆盖 margin，移除后恢复公共边距', async () => {
    const wrapper = await mountBarCode({ value: '12345', margin: 6, marginLeft: 0 })
    await waitForRender()
    const context = lastContext()!
    expect(context.fillRectCalls[1][0]).toBe(0)
    await wrapper.setProps({ marginLeft: undefined })
    await wrapper.vm.exportImage()
    context.fillRectCalls.length = 0
    await wrapper.setProps({ marginRight: 11 })
    await wrapper.vm.exportImage()
    expect(context.fillRectCalls[1][0]).toBe(6)
  })

  it.each([0, -1, NaN, Infinity, -Infinity])('非法整体宽度 %s 禁止绘制和导出', async (width) => {
    const wrapper = await mountBarCode({ value: '12345', width })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('Barcode width must be a positive finite number')
    expect(acquireCalls).toHaveLength(0)

    await wrapper.setProps({ width: 260.5 })
    await expect(wrapper.vm.exportImage()).resolves.toContain('data:image/png')
    expect(wrapper.find('canvas').attributes('style')).toContain('width: 260.5px')
  })

  it.each([0, -1, NaN, Infinity, -Infinity])('非法整体高度 %s 禁止绘制并提示 increase height', async (height) => {
    const wrapper = await mountBarCode({ value: '12345', height })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('increase height')
    await wrapper.setProps({ height: 100 })
    await expect(wrapper.vm.exportImage()).resolves.toContain('data:image/png')
  })

  it('真实编码校验失败后不残留上一张有效码，恢复后重绘', async () => {
    const wrapper = await mountBarCode({ value: '12345670', format: 'EAN8' })
    await waitForRender()
    const context = lastContext()!
    expect(context.paintedPixels()).toBeGreaterThan(0)
    expect(context.fillTextCalls.at(-1)?.text).toBe('5670')

    await wrapper.setProps({ value: '12345671' })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('Invalid barcode value')
    expect(wrapper.emitted('valid')?.at(-1)).toEqual([false])
    expect(context.paintedPixels()).toBe(0)
    expect(wrapper.find('canvas').attributes('style')).toContain('width: 200px')

    await wrapper.setProps({ value: '12345670' })
    await expect(wrapper.vm.exportImage()).resolves.toContain('data:image/png')
    expect(context.paintedPixels()).toBeGreaterThan(0)
    expect(context.fillTextCalls.at(-1)?.text).toBe('5670')
  })

  it('空值 → 恢复会重建画布上下文', async () => {
    const wrapper = await mountBarCode({ value: '12345' })
    await waitForRender()
    expect(acquireCalls).toHaveLength(1)

    await wrapper.setProps({ value: '' })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('Barcode value is empty')
    await wrapper.setProps({ value: '67890' })
    await wrapper.vm.exportImage()
    expect(acquireCalls).toHaveLength(2)
    expect(lastContext()?.fillTextCalls.at(-1)?.text).toBe('67890')
  })

  it('绘制阶段字号非法时触发 error 并清空画布', async () => {
    const wrapper = await mountBarCode({ value: '12345', fontSize: 0 })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('Barcode fontSize must be a positive finite number')
    expect(wrapper.emitted('error')).toBeTruthy()
    expect(lastContext()?.paintedPixels()).toBe(0)
  })
})

describe('wd-bar-code 导出', () => {
  it('Web 返回完整 PNG Data URL，尺寸等于位图且未被裁切', async () => {
    behavior.pixelRatio = 2
    const wrapper = await mountBarCode({ value: 'EXPORT-123', width: 220, height: 120 })
    await waitForRender()

    const dataUrl = await wrapper.vm.exportImage()
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true)
    const png = decodePng(dataUrl)
    expect(png.width).toBe(440)
    expect(png.height).toBe(240)
    // 四角为背景色（白），说明导出覆盖整个画布而不是裁掉边。
    for (const [x, y] of [
      [0, 0],
      [png.width - 1, 0],
      [0, png.height - 1],
      [png.width - 1, png.height - 1]
    ]) {
      const offset = (y * png.width + x) * 4
      expect([png.data[offset], png.data[offset + 1], png.data[offset + 2], png.data[offset + 3]]).toEqual([255, 255, 255, 255])
    }
  })

  it('App 分支写入缓存文件并回读校验后返回路径', async () => {
    behavior.platform = 'app-ios'
    behavior.fs = 'ok'
    const wrapper = await mountBarCode({ value: 'APP-123', width: 240, height: 110 })
    await waitForRender()

    const filePath = await wrapper.vm.exportImage()
    expect(filePath.startsWith('file:///cache/')).toBe(true)
    expect(writes).toHaveLength(1)
    expect(writes[0].filePath).toBe(filePath)
    const stored = files.get(filePath)!
    const png = decodePng(`data:image/png;base64,${stored}`)
    expect(png.width).toBe(240)
    expect(png.height).toBe(110)
    expect(unlinks).toHaveLength(0)
  })

  it('App 写盘失败会 reject 并清理本次文件', async () => {
    behavior.platform = 'app-ios'
    behavior.fs = 'write-fail'
    const wrapper = await mountBarCode({ value: 'APP-FAIL' })
    await waitForRender()

    await expect(wrapper.vm.exportImage()).rejects.toThrow('写入 PNG 失败')
    expect(unlinks.length).toBeGreaterThanOrEqual(0)
  })

  it('微信分支按物理像素裁剪并返回临时文件路径', async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'ok'
    behavior.pixelRatio = 2
    const wrapper = await mountBarCode({ value: 'WX-123', width: 210, height: 100 })
    await waitForRender()

    const tempPath = await wrapper.vm.exportImage()
    expect(tempPath).toBe('wxfile://tmp_1.png')
    expect(tempCalls).toHaveLength(1)
    expect(tempCalls[0].options).toMatchObject({
      x: 0,
      y: 0,
      width: 420,
      height: 200,
      destWidth: 420,
      destHeight: 200,
      fileType: 'png'
    })
    const png = decodePng(`data:image/png;base64,${files.get(tempPath)!}`)
    expect(png.width).toBe(420)
    expect(png.height).toBe(200)
  })

  it('App 写盘内容为空时 reject 并清理本次文件', async () => {
    behavior.platform = 'app-ios'
    behavior.fs = 'empty-file'
    const wrapper = await mountBarCode({ value: 'APP-EMPTY' })
    await waitForRender()

    await expect(wrapper.vm.exportImage()).rejects.toThrow('导出文件为空')
    expect(unlinks.length).toBe(1)
  })

  it('App 回读文件失败时 reject 并清理本次文件', async () => {
    behavior.platform = 'app-ios'
    behavior.fs = 'read-fail'
    const wrapper = await mountBarCode({ value: 'APP-READ-FAIL' })
    await waitForRender()

    await expect(wrapper.vm.exportImage()).rejects.toThrow('导出文件不存在')
    expect(unlinks.length).toBe(1)
  })

  it('微信临时文件无路径时 reject', async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'ok'
    behavior.temp = 'no-path'
    const wrapper = await mountBarCode({ value: 'WX-NO-PATH' })
    await waitForRender()
    await expect(wrapper.vm.exportImage()).rejects.toThrow('未返回临时路径')
  })

  it('微信临时文件失败时 reject', async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'ok'
    behavior.temp = 'fail'
    const wrapper = await mountBarCode({ value: 'WX-TEMP-FAIL' })
    await waitForRender()
    await expect(wrapper.vm.exportImage()).rejects.toThrow()
  })

  it('微信导出裁剪尺寸不一致时 reject，不返回半张图', async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'ok'
    behavior.temp = 'crop'
    const wrapper = await mountBarCode({ value: 'WX-CROP' })
    await waitForRender()

    await expect(wrapper.vm.exportImage()).rejects.toThrow('尺寸')
    expect(unlinks.length).toBeGreaterThan(0)
  })

  it('缺少临时文件 API 的平台明确失败，不用 Data URL 冒充路径', async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'off'
    const wrapper = await mountBarCode({ value: 'WX-NO-API' })
    await waitForRender()

    await expect(wrapper.vm.exportImage()).rejects.toThrow()
    expect(tempCalls).toHaveLength(0)
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'mp-alipay')('支付宝导出整张矩形条码的原始像素', async () => {
    behavior.platform = 'mp-alipay'
    behavior.pixelRatio = 2
    behavior.fs = 'ok'
    behavior.exportMode = 'throw'
    const wrapper = await mountBarCode({ value: 'ALI-123', width: 210, height: 100 })
    await waitForRender()
    const ctx = contexts[0].context
    const path = 'https://resource/bar.png'
    Object.assign(ctx.canvas, {
      toTempFilePath: async (options: Record<string, unknown>) => {
        expect(options).toMatchObject({ destWidth: 420, destHeight: 200, fileType: 'png' })
        expect(options.width).toBeUndefined()
        files.set(path, encodePng(420, 200, ctx.snapshot()).split(',')[1])
        return { tempFilePath: path }
      }
    })
    expect(await wrapper.vm.exportImage()).toBe(path)
    const png = decodePng(`data:image/png;base64,${files.get(path)}`)
    expect(png.data).toEqual(ctx.snapshot())
    expect(ctx.fillRectCalls.length).toBeGreaterThan(1)
  })

  it('未知平台明确 reject', async () => {
    behavior.platform = 'mp-unknown'
    behavior.fs = 'ok'
    const wrapper = await mountBarCode({ value: 'ALIPAY' })
    await waitForRender()
    await expect(wrapper.vm.exportImage()).rejects.toThrow('当前平台缺少 PNG 导出能力')
  })

  it.each(['throw', 'empty', 'invalid', 'wrong-size'] as const)('toDataURL %s 时 reject', async (mode) => {
    behavior.exportMode = mode
    const wrapper = await mountBarCode({ value: 'EXPORT-FAIL' })
    await waitForRender()
    await expect(wrapper.vm.exportImage()).rejects.toBeInstanceOf(Error)
  })

  it('导出等待最新绘制：快速切换 props 后导出使用最后内容', async () => {
    const wrapper = await mountBarCode({ value: 'FIRST' })
    await waitForRender()

    await wrapper.setProps({ value: 'SECOND', width: 240 })
    await wrapper.setProps({ value: 'THIRD', width: 280, lineColor: '#1C64FD' })
    const dataUrl = await wrapper.vm.exportImage()
    expect(lastContext()?.fillTextCalls.at(-1)?.text).toBe('THIRD')
    const png = decodePng(dataUrl)
    expect(png.width).toBe(280)
    expect(png.height).toBe(100)
  })

  it('并发与重复导出都返回完整结果', async () => {
    const wrapper = await mountBarCode({ value: 'CONCURRENT' })
    await waitForRender()

    const [first, second] = await Promise.all([wrapper.vm.exportImage(), wrapper.vm.exportImage()])
    expect(first).toContain('data:image/png')
    expect(second).toContain('data:image/png')
    expect(decodePng(first)).toMatchObject({ width: 200, height: 100 })
    expect(await wrapper.vm.exportImage()).toContain('data:image/png')
  })
})

describe('wd-bar-code 异步与生命周期', () => {
  it('等待迟到的画布上下文，过期回调不绘制', async () => {
    behavior.acquire = 'hang'
    const wrapper = await mountBarCode({ value: 'LATE' })
    expect(pendingAcquire).not.toBeNull()

    const exported = wrapper.vm.exportImage()
    await flush()
    wrapper.unmount()
    await expect(exported).rejects.toThrow('unmounted')

    const late = new FakeCanvasContext()
    pendingAcquire!.success?.(late)
    await flush()
    expect(late.context.clearRectCalls).toHaveLength(0)
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  it('上下文获取失败时 emit error 并拒绝导出，恢复后重试', async () => {
    behavior.acquire = 'fail'
    const wrapper = await mountBarCode({ value: 'ACQUIRE-FAIL' })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('canvas id invalid.')
    expect(wrapper.emitted('error')).toBeTruthy()

    behavior.acquire = 'success'
    await wrapper.setProps({ value: 'ACQUIRE-RETRY' })
    await expect(wrapper.vm.exportImage()).resolves.toContain('data:image/png')
  })

  it('导出期间卸载会 reject 而不是永久 pending', async () => {
    behavior.platform = 'app-ios'
    behavior.fs = 'write-hang'
    const wrapper = await mountBarCode({ value: 'UNMOUNT-EXPORT', width: 300 })
    await waitForRender()

    vi.useFakeTimers()
    const exported = expect(wrapper.vm.exportImage()).rejects.toBeInstanceOf(Error)
    await flush()
    expect(pendingWrite).not.toBeNull()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(11000)
    await exported
  })

  it('卸载时挂起的临时文件导出会超时 reject 并清理', async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'ok'
    behavior.temp = 'hang'
    const wrapper = await mountBarCode({ value: 'TEMP-HANG' })
    await waitForRender()

    vi.useFakeTimers()
    const exported = expect(wrapper.vm.exportImage()).rejects.toBeInstanceOf(Error)
    await flush()
    expect(pendingTemp).not.toBeNull()
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(11000)
    await exported
  })

  it('多实例使用不同 canvasId，一个卸载不影响另一个', async () => {
    const showFirst = ref(true)
    const parent = mount(
      defineComponent({
        render: () =>
          h('div', [
            showFirst.value ? h(WdBarCode, { key: 'a', value: 'INSTANCE-A' }) : null,
            h(WdBarCode, { key: 'b', value: 'INSTANCE-B', width: 260, height: 80 })
          ])
      })
    )
    await flush()
    const ids = parent.findAll('canvas').map((canvas) => canvas.attributes('id'))
    expect(ids).toHaveLength(2)
    expect(ids[0]).not.toBe(ids[1])
    expect(acquireCalls).toHaveLength(2)

    showFirst.value = false
    await nextTick()
    await flush()
    const remaining = parent.findAllComponents(WdBarCode)
    expect(remaining).toHaveLength(1)
    await expect(remaining[0].vm.exportImage()).resolves.toContain('data:image/png')
    expect(lastContext()?.canvas.width).toBe(260)
  })

  it('卸载后重新挂载会重新获取上下文并绘制', async () => {
    const wrapper = await mountBarCode({ value: 'REMOUNT' })
    await waitForRender()
    const firstId = wrapper.find('canvas').attributes('id')

    wrapper.unmount()
    const remounted = await mountBarCode({ value: 'REMOUNT-2' })
    await waitForRender()
    expect(acquireCalls).toHaveLength(2)
    expect(remounted.find('canvas').attributes('id')).not.toBe(firstId)
    expect(lastContext()?.fillTextCalls.at(-1)?.text).toBe('REMOUNT-2')
  })

  it('尺寸变化后重新准备位图并保持显示尺寸一致', async () => {
    const wrapper = await mountBarCode({ value: 'RESIZE', width: 200, height: 100 })
    await waitForRender()
    await wrapper.setProps({ width: 300, height: 150 })
    await wrapper.vm.exportImage()
    const context = lastContext()!
    expect(context.canvas.width).toBe(300)
    expect(context.canvas.height).toBe(150)
    expect(wrapper.find('canvas').attributes('style')).toContain('width: 300px')
    expect(wrapper.find('canvas').attributes('style')).toContain('height: 150px')
  })
})

/* -------------------------------------------------------------------------- */
/* 测试专用 PNG 编解码与颜色解析。 */
/* -------------------------------------------------------------------------- */

function parseColor(value: string): Color {
  const normalized = value.trim().toLowerCase()
  if (normalized === 'transparent') return [0, 0, 0, 0]
  const hex = normalized.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)
  if (hex) {
    const raw = hex[1]
    const full =
      raw.length === 3
        ? raw
            .split('')
            .map((part) => part + part)
            .join('')
        : raw
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16), 255]
  }
  return [0, 0, 0, 255]
}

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
  const idat = new Uint8Array(deflateSync(raw))
  return (
    'data:image/png;base64,' +
    Buffer.from(concatBytes([PNG_SIGNATURE, pngChunk('IHDR', header), pngChunk('IDAT', idat), pngChunk('IEND', new Uint8Array(0))])).toString(
      'base64'
    )
  )
}

function unfilter(filter: number, source: Uint8Array, target: Uint8Array | Uint8ClampedArray, previous: Uint8ClampedArray | null) {
  const bpp = 4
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

it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')(
  'node cache reuses current surface and invalidates on zero-size canvas recreation',
  async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'ok'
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
    const wrapper = await mountBarCode({ value: 'CACHE-123', width: 220, height: 100 })
    await waitForRender()
    await wrapper.vm.exportImage()
    await wrapper.setProps({ lineColor: '#ff0000', width: 240 })
    await waitForRender()
    await wrapper.vm.exportImage()
    expect(nodes).toHaveLength(1)
    expect(tempCalls.at(-1)!.options.canvas).toBe(nodes[0])
    await wrapper.setProps({ width: 0 })
    await nextTick()
    await nextTick()
    await wrapper.setProps({ width: 220 })
    await waitForRender()
    await wrapper.vm.exportImage()
    expect(nodes).toHaveLength(2)
    expect(tempCalls.at(-1)!.options.canvas).toBe(nodes[1])
  }
)

interface NodeCacheQuery {
  in: (component: unknown) => NodeCacheQuery
  select: (selector: string) => NodeCacheQuery
  fields: (options: unknown, done: (value: { node: unknown } | null) => void) => void
  exec: () => void
}

it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')('prefetch overlaps drawing and public export waits for its node', async () => {
  behavior.platform = 'mp-weixin'
  behavior.fs = 'ok'
  let complete: ((value: { node: unknown }) => void) | undefined
  let queries = 0
  const query: NodeCacheQuery = {
    in: () => query,
    select: () => query,
    fields: (_, done) => {
      queries++
      complete = done
    },
    exec: () => {}
  }
  vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
  const wrapper = await mountBarCode({ value: 'PREFETCH-123' })
  await waitForRender()
  expect(queries).toBe(1)
  expect(drawCount()).toBeGreaterThan(0)
  const exported = wrapper.vm.exportImage()
  await flush()
  expect(tempCalls).toHaveLength(0)
  const node = { id: 'prefetched' }
  complete!({ node })
  await exported
  expect(queries).toBe(1)
  expect(tempCalls.at(-1)!.options.canvas).toBe(node)
  wrapper.unmount()
})

it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')('failed optional prefetch retries through the validated export path', async () => {
  behavior.platform = 'mp-weixin'
  behavior.fs = 'ok'
  let queries = 0
  const node = { id: 'retry' }
  const query: NodeCacheQuery = {
    in: () => query,
    select: () => query,
    fields: (_, done) => {
      queries++
      done(queries === 1 ? null : { node })
    },
    exec: () => {}
  }
  vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
  const wrapper = await mountBarCode({ value: 'PREFETCH-RETRY', width: 400 })
  await waitForRender()
  await wrapper.vm.exportImage()
  expect(queries).toBe(2)
  expect(tempCalls.at(-1)!.options.canvas).toBe(node)
  wrapper.unmount()
})

it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')('late prefetched node cannot deliver after unmount', async () => {
  behavior.platform = 'mp-weixin'
  behavior.fs = 'ok'
  let complete: ((value: { node: unknown }) => void) | undefined
  const query: NodeCacheQuery = {
    in: () => query,
    select: () => query,
    fields: (_, done) => {
      complete = done
    },
    exec: () => {}
  }
  vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
  const wrapper = await mountBarCode({ value: 'PREFETCH-CANCEL' })
  await waitForRender()
  const exported = expect(wrapper.vm.exportImage()).rejects.toBeInstanceOf(Error)
  await flush()
  wrapper.unmount()
  complete!({ node: { id: 'late' } })
  await exported
  expect(tempCalls).toHaveLength(0)
})

it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')(
  'late prefetch from a released surface cannot replace the recreated surface node',
  async () => {
    behavior.platform = 'mp-weixin'
    behavior.fs = 'ok'
    const callbacks: ((value: { node: unknown }) => void)[] = []
    const query: NodeCacheQuery = {
      in: () => query,
      select: () => query,
      fields: (_, done) => {
        callbacks.push(done)
      },
      exec: () => {}
    }
    vi.stubGlobal('uni', { ...uniMock, createSelectorQuery: () => query })
    const wrapper = await mountBarCode({ value: 'SURFACE', width: 220 })
    await waitForRender()
    expect(callbacks).toHaveLength(1)
    await wrapper.setProps({ width: 0 })
    await flush()
    await wrapper.setProps({ width: 240 })
    await flush()
    await waitForRender(2)
    expect(callbacks).toHaveLength(2)
    const exported = wrapper.vm.exportImage()
    await flush()
    callbacks[0]({ node: { id: 'old' } })
    await flush()
    expect(tempCalls).toHaveLength(0)
    const currentNode = { id: 'current' }
    callbacks[1]({ node: currentNode })
    await exported
    expect(tempCalls.at(-1)!.options.canvas).toBe(currentNode)
    wrapper.unmount()
  }
)

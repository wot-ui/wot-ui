import { afterEach, describe, expect, it, vi } from 'vitest'
import { acquireSignatureCanvas, readSignaturePixelRatio } from '../uni_modules/wot-ui-x/components/wd-signature/canvas'
import { acquireImgCropperCanvas, readImgCropperPixelRatio } from '../uni_modules/wot-ui-x/components/wd-img-cropper/canvas'
import { createWatermarkCanvasSurface, readWatermarkPixelRatio } from '../uni_modules/wot-ui-x/components/wd-watermark/canvas'
import { createBarCodeSurface } from '../uni_modules/wot-ui-x/components/wd-bar-code/canvas'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
interface Options {
  id: string
  timeout?: number
  isCancelled?: () => boolean
}
interface Callbacks {
  success: (context: unknown) => void
  fail: (error?: { errMsg?: string }) => void
}
function drawing() {
  return { canvas: { width: 0, height: 0 }, scale: vi.fn(), resetTransform: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn() }
}
function install(context: unknown, createImage?: () => unknown) {
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ pixelRatio: 2 }),
    createCanvasContextAsync: (request: Callbacks) => request.success({ getContext: () => context, createImage })
  })
}
const factories = [
  { name: 'Signature', create: (options: Options) => acquireSignatureCanvas(options), unavailable: 'canvas-unavailable' },
  { name: 'ImgCropper', create: (options: Options) => acquireImgCropperCanvas(options), unavailable: 'canvas-unavailable' },
  { name: 'Watermark', create: (options: Options) => createWatermarkCanvasSurface(options), unavailable: 'canvas-unavailable' },
  { name: 'BarCode', create: (options: Options) => createBarCodeSurface({ ...options, width: 100, height: 50 }), unavailable: 'context-unavailable' }
]
for (const factory of factories) {
  describe(`${factory.name} Canvas 适配异常`, () => {
    it('宿主能力缺失时明确拒绝，不返回假 surface', async () => {
      vi.stubGlobal('uni', {})
      await expect(factory.create({ id: 'missing' })).rejects.toMatchObject({ code: factory.unavailable })
    })
    it('无效上下文、缺少 canvas 与 getContext 抛错都结束等待', async () => {
      for (const context of [
        {},
        { getContext: () => null },
        { getContext: () => ({}) },
        {
          getContext: () => {
            throw new Error('2D 故障')
          }
        }
      ]) {
        vi.stubGlobal('uni', { createCanvasContextAsync: (request: Callbacks) => request.success(context) })
        await expect(factory.create({ id: 'invalid' })).rejects.toBeInstanceOf(Error)
      }
    })
    it('创建抛错或 fail 无消息时仍有可定位错误，失败后重复回调无效', async () => {
      vi.stubGlobal('uni', {
        createCanvasContextAsync: () => {
          throw new Error('创建故障')
        }
      })
      await expect(factory.create({ id: 'throws' })).rejects.toBeInstanceOf(Error)
      const getContext = vi.fn(() => drawing())
      vi.stubGlobal('uni', {
        createCanvasContextAsync: (request: Callbacks) => {
          request.fail()
          request.success({ getContext })
        }
      })
      await expect(factory.create({ id: 'failed' })).rejects.toBeInstanceOf(Error)
      expect(getContext).not.toHaveBeenCalled()
    })
    it('取消和超时都拒绝晚到的上下文，不再读取 2D', async () => {
      vi.useFakeTimers()
      let request!: Callbacks
      vi.stubGlobal('uni', {
        createCanvasContextAsync: (value: Callbacks) => {
          request = value
        }
      })
      const getContext = vi.fn(() => drawing())
      const cancelled = expect(factory.create({ id: 'cancel', isCancelled: () => true })).rejects.toMatchObject({ code: 'disposed' })
      request.success({ getContext })
      await cancelled
      const timedOut = expect(factory.create({ id: 'timeout', timeout: 10 })).rejects.toMatchObject({ code: 'timeout' })
      await vi.advanceTimersByTimeAsync(10)
      await timedOut
      request.success({ getContext })
      expect(getContext).not.toHaveBeenCalled()
      expect(vi.getTimerCount()).toBe(0)
    })
  })
}
for (const [name, read] of [
  ['Signature', readSignaturePixelRatio],
  ['ImgCropper', readImgCropperPixelRatio],
  ['Watermark', readWatermarkPixelRatio]
] as const) {
  it(`${name} DPR 缺失/异常逐级回退，非法值归一到 1`, () => {
    for (const [api, expected] of [
      [{}, 1],
      [{ getWindowInfo: () => ({ pixelRatio: NaN }) }, 1],
      [
        {
          getWindowInfo: () => {
            throw new Error('窗口关闭')
          },
          getDeviceInfo: () => ({ devicePixelRatio: 3 })
        },
        3
      ],
      [{ getSystemInfoSync: () => ({ pixelRatio: 2 }) }, 2]
    ] as const) {
      vi.stubGlobal('uni', api)
      expect(read()).toBe(expected)
    }
  })
}

it('Signature 非法逻辑尺寸安全归一，resetTransform 与只读位图兼容，销毁后禁止 prepare', async () => {
  const ctx = drawing()
  Object.defineProperties(ctx.canvas, { width: { value: 20, writable: false }, height: { value: 30, writable: false } })
  install(ctx)
  const surface = await acquireSignatureCanvas({ id: 'signature' })
  expect(surface.prepare(NaN, -1)).toEqual({ pixelWidth: 1, pixelHeight: 1, scale: 2, dpr: 2 })
  expect(surface.dpr).toBe(2)
  expect(ctx.resetTransform).toHaveBeenCalledTimes(1)
  surface.dispose()
  expect(surface.disposed).toBe(true)
  expect(() => surface.prepare(20, 30)).toThrow('Canvas 已销毁')
})

it('ImgCropper 读回只读位图的实际尺寸，统一缩放；非法逻辑尺寸拒绝', async () => {
  const ctx = drawing()
  Object.defineProperties(ctx.canvas, { width: { value: 200, writable: false }, height: { value: 100, writable: false } })
  install(ctx)
  const surface = await acquireImgCropperCanvas({ id: 'crop' })
  expect(surface.dpr).toBe(2)
  expect(surface.prepare(100, 50, 300, 150)).toEqual({ pixelWidth: 200, pixelHeight: 100, scaleX: 2, scaleY: 2 })
  expect(() => surface.prepare(0, 50, 100, 100)).toThrow('逻辑宽度')
  surface.dispose()
  surface.dispose()
  expect(surface.disposed).toBe(true)
  expect(() => surface.prepare(100, 50, 100, 50)).toThrow('Canvas 已销毁')
})

for (const [name, create] of [
  ['ImgCropper', acquireImgCropperCanvas],
  ['Watermark', createWatermarkCanvasSurface]
] as const) {
  describe(`${name} 图片加载清理`, () => {
    it('空地址、缺失图片能力和 createImage 抛错都明确拒绝', async () => {
      for (const createImage of [
        undefined,
        () => {
          throw new Error('无法创建图片')
        }
      ]) {
        install(drawing(), createImage)
        const surface = await create({ id: 'image' })
        await expect(surface.loadImage('')).rejects.toMatchObject({ code: 'image-load-failed' })
        await expect(surface.loadImage('image.png')).rejects.toMatchObject({ code: 'image-load-failed' })
        surface.dispose()
        await expect(surface.loadImage('image.png')).rejects.toMatchObject({ code: 'disposed' })
      }
    })
    it.each(['error', 'timeout', 'dispose', 'cancel'] as const)('%s 结束图片等待并移除监听、清理 timer', async (mode) => {
      vi.useFakeTimers()
      const image = { src: '', crossOrigin: '', onload: null as null | (() => void), onerror: null as null | ((error?: unknown) => void) }
      install(drawing(), () => image)
      let cancelled = false
      const surface = await create({ id: 'image', isCancelled: () => cancelled })
      const pending = expect(surface.loadImage('https://example.test/image.png?signature=abc')).rejects.toMatchObject({
        code: mode === 'dispose' || mode === 'cancel' ? 'disposed' : 'image-load-failed'
      })
      expect(image.src).toBe('https://example.test/image.png?signature=abc')
      expect(image.crossOrigin).toBe('anonymous')
      if (mode === 'error') image.onerror?.(new Error('图片错误'))
      if (mode === 'timeout') await vi.advanceTimersByTimeAsync(10000)
      if (mode === 'dispose') surface.dispose()
      if (mode === 'cancel') {
        cancelled = true
        image.onload?.()
      }
      await pending
      expect(image.onload).toBeNull()
      expect(image.onerror).toBeNull()
      expect(vi.getTimerCount()).toBe(0)
      surface.dispose()
    })
    it('src 赋值抛错也结束等待并清理回调', async () => {
      const image = {
        onload: null,
        onerror: null,
        set src(_value: string) {
          throw new Error('src 不可写')
        }
      }
      install(drawing(), () => image)
      const surface = await create({ id: 'image' })
      await expect(surface.loadImage('image.png')).rejects.toMatchObject({ code: 'image-load-failed' })
      expect(image.onload).toBeNull()
      expect(image.onerror).toBeNull()
      surface.dispose()
    })
  })
}

it('Watermark 快照能力缺失或格式错误不返回假图片；销毁后快照拒绝', async () => {
  install(drawing())
  const missing = await createWatermarkCanvasSurface({ id: 'watermark' })
  expect(missing.dpr).toBe(2)
  expect(() => missing.toDataURL()).toThrow('Canvas 不支持快照')
  missing.dispose()
  expect(missing.disposed).toBe(true)
  expect(() => missing.toDataURL()).toThrow('Canvas 已销毁')
  vi.stubGlobal('uni', {
    createCanvasContextAsync: (request: Callbacks) => request.success({ getContext: () => drawing(), toDataURL: () => 'not-png' })
  })
  const invalid = await createWatermarkCanvasSurface({ id: 'invalid' })
  expect(() => invalid.toDataURL()).toThrow('Canvas 快照无效')
  invalid.dispose()
})

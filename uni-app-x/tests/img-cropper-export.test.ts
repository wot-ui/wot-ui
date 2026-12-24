import type { CapturedExportRequest } from './img-cropper-fixtures/harness'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as imgCropperExport from '../uni_modules/wot-ui-x/components/wd-img-cropper/export'
import { createFakeFileSystem, createJpegBytes, encodePng, fromBase64, toBase64 } from './img-cropper-fixtures/harness'

const {
  ImgCropperExportError,
  assertImageInfo,
  createWeixinImageFile,
  deliverImageDataUrl,
  detectImageExportTarget,
  normalizeFileType,
  normalizeQuality,
  parseImageDataUrl,
  readDataUrlInfo,
  readFileInfo,
  readImageInfo,
  resolveExpectedImage,
  resolveMimeType
} = imgCropperExport
const isAndroidTest = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'

/**
 * 导出交付契约：真实 PNG/JPEG 字节解析、格式不可冒充、尺寸容差、Web/App/微信三条真实路径。
 * 文件系统与 canvasToTempFilePath 是受控桩；真实写盘与宿主编码由 Codex 三端验收。
 */

const CUT = { width: 160, height: 90, left: 0, top: 0 }

function pngDataUrl(width = 64, height = 32): string {
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < width * height; index++) {
    rgba[index * 4] = 255
    rgba[index * 4 + 1] = 0
    rgba[index * 4 + 2] = 0
    rgba[index * 4 + 3] = 255
  }
  return `data:image/png;base64,${toBase64(encodePng(width, height, rgba))}`
}

function jpegDataUrl(width = 64, height = 32): string {
  return `data:image/jpeg;base64,${toBase64(createJpegBytes(width, height))}`
}

interface InstallOptions {
  platform: string
  files?: ReturnType<typeof createFakeFileSystem>
  cachePath?: string
  canvasToTempFilePath?: unknown
  compressImage?: unknown
  writeFails?: boolean
}

function installUni(options: InstallOptions) {
  const files = options.files ?? createFakeFileSystem()
  const uniMock: Record<string, unknown> = {
    getSystemInfoSync: () => ({ uniPlatform: options.platform }),
    getFileSystemManager: () => {
      if (!options.writeFails) return files.fs
      return {
        ...files.fs,
        writeFile: (request: { filePath: string; data: string; fail?: (error: { errMsg: string }) => void }) => {
          files.calls.push(`write:${request.filePath}`)
          request.fail?.({ errMsg: 'write failed' })
        }
      }
    },
    env: { CACHE_PATH: options.cachePath ?? '/cache', USER_DATA_PATH: '/user' }
  }
  if (options.canvasToTempFilePath !== undefined) uniMock.canvasToTempFilePath = options.canvasToTempFilePath
  if (options.compressImage !== undefined) uniMock.compressImage = options.compressImage
  vi.stubGlobal('uni', uniMock)
  return files
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('参数归一化', () => {
  it('fileType：jpeg 等价 jpg，未知值回退 png', () => {
    expect(normalizeFileType('png')).toBe('png')
    expect(normalizeFileType('jpg')).toBe('jpg')
    expect(normalizeFileType('jpeg')).toBe('jpg')
    expect(normalizeFileType('webp')).toBe('png')
    expect(normalizeFileType(undefined)).toBe('png')
    expect(resolveMimeType('jpg')).toBe('image/jpeg')
    expect(resolveMimeType('png')).toBe('image/png')
  })

  it('quality：越界/非法按官方说明当作 1', () => {
    expect(normalizeQuality(0.8)).toBe(0.8)
    expect(normalizeQuality(1)).toBe(1)
    expect(normalizeQuality(0)).toBe(1)
    expect(normalizeQuality(1.5)).toBe(1)
    expect(normalizeQuality(-0.5)).toBe(1)
    expect(normalizeQuality(Number.NaN)).toBe(1)
  })

  it('期望尺寸 = 裁剪框 × exportScale', () => {
    expect(resolveExpectedImage(CUT, 2, 'png')).toEqual({ type: 'png', width: 320, height: 180 })
    expect(resolveExpectedImage(CUT, 3, 'jpg')).toEqual({ type: 'jpg', width: 480, height: 270 })
    expect(resolveExpectedImage(CUT, 0, 'png')).toEqual({ type: 'png', width: 160, height: 90 })
  })
})

describe('真实字节解析', () => {
  it('解析 PNG IHDR 与 JPEG SOF 的格式/尺寸/字节数', () => {
    const png = encodePng(64, 32, new Uint8ClampedArray(64 * 32 * 4).fill(255))
    const pngInfo = readImageInfo(toBase64(png))
    expect(pngInfo).toEqual({ type: 'png', width: 64, height: 32, byteLength: png.length })

    const jpeg = createJpegBytes(48, 24)
    const jpegInfo = readImageInfo(toBase64(jpeg))
    expect(jpegInfo).toEqual({ type: 'jpeg', width: 48, height: 24, byteLength: jpeg.length })
  })

  it('把 PNG 内容声明成 JPEG 会失败，不靠扩展名冒充', () => {
    const png = encodePng(64, 32, new Uint8ClampedArray(64 * 32 * 4).fill(255))
    const disguised = `data:image/jpeg;base64,${toBase64(png)}`
    expect(() => readDataUrlInfo(disguised)).toThrow(ImgCropperExportError)
    expect(() => assertImageInfo(readImageInfo(toBase64(png)), { type: 'jpg', width: 64, height: 32 })).toThrow(/期望 jpeg，实际 png/)
  })

  it('尺寸成倍（重复乘 DPR）即使比例正确也失败', () => {
    const info = readImageInfo(toBase64(encodePng(640, 360, new Uint8ClampedArray(640 * 360 * 4).fill(255))))
    expect(() => assertImageInfo(info, { type: 'png', width: 320, height: 180 })).toThrow(/疑似重复乘 DPR/)
  })

  it('非法 data URL / 空字节明确报错', () => {
    expect(parseImageDataUrl('data:text/plain;base64,AAAA')).toBeNull()
    expect(readImageInfo('')).toBeNull()
    expect(readImageInfo('AAAA')).toBeNull()
    expect(() => readDataUrlInfo('data:image/png;base64,')).toThrow(/不是有效的 PNG\/JPEG data URL/)
  })
})

describe('导出目标探测', () => {
  it('Web/微信/App/其他小程序按能力返回', () => {
    installUni({ platform: 'web' })
    expect(detectImageExportTarget()).toBe('data-url')

    installUni({ platform: 'mp-weixin', canvasToTempFilePath: () => undefined })
    expect(detectImageExportTarget()).toBe('weixin-temp-file')

    installUni({ platform: 'mp-weixin' })
    expect(detectImageExportTarget()).toBe('unsupported')

    installUni({ platform: 'app-ios' })
    expect(detectImageExportTarget()).toBe('app-file')

    installUni({ platform: 'mp-unknown', canvasToTempFilePath: () => undefined })
    expect(detectImageExportTarget()).toBe('unsupported')
  })
})

describe('data URL 交付', () => {
  it('Web 原样返回 data URL 与真实信息', async () => {
    installUni({ platform: 'web' })
    const url = pngDataUrl(320, 180)
    const delivered = await deliverImageDataUrl(url, { fileType: 'png', expected: { type: 'png', width: 320, height: 180 } })
    expect(delivered.value).toBe(url)
    expect(delivered.info).toMatchObject({ type: 'png', width: 320, height: 180 })
  })

  it('App 写入缓存文件、回读校验并保留文件供预览', async () => {
    const files = installUni({ platform: 'app-ios' })
    const delivered = await deliverImageDataUrl(pngDataUrl(320, 180), {
      fileType: 'png',
      expected: { type: 'png', width: 320, height: 180 }
    })
    expect(delivered.value.startsWith('/cache/wot-img-cropper-')).toBe(true)
    expect(delivered.info).toMatchObject({ type: 'png', width: 320, height: 180 })
    expect(files.files.has(delivered.value)).toBe(true)
    expect(files.calls.some((call) => call.startsWith('unlink:'))).toBe(false)
    const readBack = await readFileInfo(files.fs, delivered.value)
    expect(readBack).toMatchObject({ type: 'png', width: 320, height: 180 })
  })

  it('App 写盘失败时清理本次文件并抛错', async () => {
    const files = installUni({ platform: 'app-ios', writeFails: true })
    await expect(deliverImageDataUrl(pngDataUrl(64, 32), { fileType: 'png', expected: { type: 'png', width: 64, height: 32 } })).rejects.toThrow(
      /写入图片失败/
    )
    expect(files.calls.some((call) => call.startsWith('unlink:'))).toBe(true)
  })

  it('取消后不再交付成功', async () => {
    installUni({ platform: 'app-ios' })
    await expect(
      deliverImageDataUrl(pngDataUrl(64, 32), {
        fileType: 'png',
        expected: { type: 'png', width: 64, height: 32 },
        isCancelled: () => true
      })
    ).rejects.toThrow(/导出已取消/)
  })

  it('JPEG 请求收到 PNG 数据 URL 时失败（不重命名）', async () => {
    installUni({ platform: 'web' })
    await expect(deliverImageDataUrl(pngDataUrl(64, 32), { fileType: 'jpg', expected: { type: 'jpg', width: 64, height: 32 } })).rejects.toThrow(
      /期望 image\/jpeg，实际 image\/png/
    )
  })
})

describe('微信临时文件交付', () => {
  function installWeixin(tempFileFormat: 'png' | 'jpeg' | 'fixed-png', mode: 'success' | 'fail' = 'success') {
    const files = createFakeFileSystem()
    const calls: Record<string, unknown>[] = []
    installUni({
      platform: 'mp-weixin',
      files,
      canvasToTempFilePath: (request: CapturedExportRequest) => {
        calls.push(request)
        if (mode === 'fail') {
          ;(request.fail as ((error: { errMsg: string }) => void) | undefined)?.({ errMsg: 'temp failed' })
          return
        }
        const width = Number(request.destWidth)
        const height = Number(request.destHeight)
        const fileType = String(request.fileType)
        const path = `/tmp/cropper.${fileType === 'jpg' ? 'jpg' : 'png'}`
        const usePng = tempFileFormat === 'fixed-png' || fileType !== 'jpg'
        const bytes = usePng ? encodePng(width, height, new Uint8ClampedArray(width * height * 4).fill(255)) : createJpegBytes(width, height)
        files.files.set(path, toBase64(bytes))
        request.success?.({ tempFilePath: path })
      }
    })
    return { files, calls }
  }

  const canvas = { width: 320, height: 180 }

  it('把 fileType/quality/destWidth 交给宿主，并回读校验真实尺寸', async () => {
    const { calls } = installWeixin('png')
    const delivered = await createWeixinImageFile({
      canvas,
      canvasId: 'canvas-1',
      destWidth: 320,
      destHeight: 180,
      fileType: 'png',
      quality: 1,
      expected: { type: 'png', width: 320, height: 180 }
    })
    expect(delivered.info).toMatchObject({ type: 'png', width: 320, height: 180 })
    expect(calls[0]).toMatchObject({ fileType: 'png', quality: 1, destWidth: 320, destHeight: 180 })
  })

  it('JPEG 请求但宿主返回 PNG 时失败并删除临时文件', async () => {
    const { files } = installWeixin('fixed-png')
    await expect(
      createWeixinImageFile({
        canvas,
        canvasId: 'canvas-1',
        destWidth: 320,
        destHeight: 180,
        fileType: 'jpg',
        quality: 0.8,
        expected: { type: 'jpg', width: 320, height: 180 }
      })
    ).rejects.toThrow(/期望 jpeg，实际 png/)
    expect(files.files.size).toBe(0)
  })

  it('宿主导出失败时抛错且不返回路径', async () => {
    installWeixin('png', 'fail')
    await expect(
      createWeixinImageFile({
        canvas,
        canvasId: 'canvas-1',
        destWidth: 320,
        destHeight: 180,
        fileType: 'png',
        quality: 1,
        expected: { type: 'png', width: 320, height: 180 }
      })
    ).rejects.toThrow(/temp failed/)
  })

  it('宿主导出超时后抛错；晚到的临时文件会被清理', async () => {
    const files = createFakeFileSystem()
    const pending: { current?: CapturedExportRequest } = {}
    installUni({
      platform: 'mp-weixin',
      files,
      canvasToTempFilePath: (request: CapturedExportRequest) => {
        pending.current = request
      }
    })
    const promise = createWeixinImageFile({
      canvas,
      canvasId: 'canvas-1',
      destWidth: 320,
      destHeight: 180,
      fileType: 'jpg',
      quality: 0.8,
      expected: { type: 'jpg', width: 320, height: 180 }
    })
    const assertion = expect(promise).rejects.toThrow(/超时/)
    // resolveExportCanvas 是微任务：先让它完成并创建临时文件导出的 10s 定时器。
    await vi.advanceTimersByTimeAsync(0)
    vi.advanceTimersByTime(10000)
    await assertion
    const latePath = '/tmp/late.jpg'
    files.files.set(latePath, toBase64(createJpegBytes(320, 180)))
    if (!pending.current) throw new Error('Expected captured export request')
    pending.current.success?.({ tempFilePath: latePath })
    await Promise.resolve()
    expect(files.files.has(latePath)).toBe(false)
  })

  it('缺少文件系统或 canvas 节点时明确 unsupported', async () => {
    installUni({ platform: 'mp-weixin', canvasToTempFilePath: () => undefined })
    await expect(
      createWeixinImageFile({
        canvas: null,
        canvasId: 'canvas-1',
        destWidth: 10,
        destHeight: 10,
        fileType: 'png',
        quality: 1,
        expected: { type: 'png', width: 10, height: 10 }
      })
    ).rejects.toThrow(/需要 Canvas 节点/)
  })
})

describe.skipIf(!isAndroidTest)('Android JPEG 交付', () => {
  const expected = { type: 'jpg' as const, width: 64, height: 32 }
  const output = '/cache/uni-media/cropped.jpg'

  it('写入中间 PNG、按目标尺寸与质量转码 JPEG，回读校验后清理中间 PNG', async () => {
    const files = createFakeFileSystem()
    const compress = vi.fn(
      (request: {
        src: string
        quality?: number
        compressedWidth?: number
        compressedHeight?: number
        success?: (result: { tempFilePath: string }) => void
      }) => {
        expect(request.src).toMatch(/^\/cache\/wot-img-cropper-.+\.png$/)
        expect(files.files.has(request.src)).toBe(true)
        files.files.set(output, toBase64(createJpegBytes(64, 32)))
        request.success?.({ tempFilePath: output })
      }
    )
    installUni({ platform: 'app-android', files, compressImage: compress })

    const delivered = await imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), {
      expected,
      quality: 0.85,
      isCancelled: () => false
    })
    expect(delivered.value).toBe(output)
    expect(delivered.info).toMatchObject({ type: 'jpeg', width: 64, height: 32 })
    expect(compress).toHaveBeenCalledWith(expect.objectContaining({ quality: 85, compressedWidth: 64, compressedHeight: 32 }))
    expect([...files.files.keys()]).toEqual([output])
  })

  it('极小或越界质量按 [1, 100] 与 normalizeQuality 语义映射', async () => {
    const recorded: number[] = []
    for (const inputQuality of [0.001, 0, 1, 2]) {
      const files = createFakeFileSystem()
      installUni({
        platform: 'app-android',
        files,
        compressImage: (request: { quality?: number; success?: (result: { tempFilePath: string }) => void }) => {
          recorded.push(request.quality ?? -1)
          files.files.set(output, toBase64(createJpegBytes(64, 32)))
          request.success?.({ tempFilePath: output })
        }
      })
      await imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: inputQuality })
    }
    expect(recorded).toEqual([1, 100, 100, 100])
  })

  it('转码结果仍为 PNG 或尺寸不符时拒绝交付并清理两个文件', async () => {
    const pngFiles = createFakeFileSystem()
    installUni({
      platform: 'app-android',
      files: pngFiles,
      compressImage: (request: { success?: (result: { tempFilePath: string }) => void }) => {
        pngFiles.files.set(output, pngDataUrl(64, 32).split(',')[1])
        request.success?.({ tempFilePath: output })
      }
    })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.9 })).rejects.toMatchObject({
      code: 'format-mismatch'
    })
    expect(pngFiles.files.size).toBe(0)

    const wrongSizeFiles = createFakeFileSystem()
    installUni({
      platform: 'app-android',
      files: wrongSizeFiles,
      compressImage: (request: { success?: (result: { tempFilePath: string }) => void }) => {
        wrongSizeFiles.files.set(output, toBase64(createJpegBytes(128, 64)))
        request.success?.({ tempFilePath: output })
      }
    })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.9 })).rejects.toMatchObject({
      code: 'size-mismatch'
    })
    expect(wrongSizeFiles.files.size).toBe(0)
  })

  it('compressImage 失败、返回空路径、抛错、缺失或非 app-file 时明确失败并清理中间文件', async () => {
    const failFiles = createFakeFileSystem()
    installUni({
      platform: 'app-android',
      files: failFiles,
      compressImage: (request: { fail?: (error: { errMsg: string }) => void }) => request.fail?.({ errMsg: 'encode failed' })
    })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })).rejects.toMatchObject({
      code: 'temp-file-failed'
    })
    expect(failFiles.files.size).toBe(0)

    const emptyFiles = createFakeFileSystem()
    installUni({
      platform: 'app-android',
      files: emptyFiles,
      compressImage: (request: { success?: (result: { tempFilePath: string }) => void }) => request.success?.({ tempFilePath: '' })
    })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })).rejects.toMatchObject({
      code: 'temp-file-failed'
    })
    expect(emptyFiles.files.size).toBe(0)

    const throwFiles = createFakeFileSystem()
    installUni({
      platform: 'app-android',
      files: throwFiles,
      compressImage: () => {
        throw new Error('compress exploded')
      }
    })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })).rejects.toMatchObject({
      code: 'temp-file-failed'
    })
    expect(throwFiles.files.size).toBe(0)

    const unsupportedFiles = createFakeFileSystem()
    installUni({ platform: 'app-android', files: unsupportedFiles })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })).rejects.toMatchObject({
      code: 'unsupported'
    })
    expect(unsupportedFiles.files.size).toBe(0)

    const webFiles = createFakeFileSystem()
    installUni({ platform: 'web', files: webFiles, compressImage: () => undefined })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })).rejects.toMatchObject({
      code: 'unsupported'
    })
    expect(webFiles.files.size).toBe(0)
  })

  it('compressImage 超时后失败清理中间 PNG，晚到的目标文件也会被清理', async () => {
    const files = createFakeFileSystem()
    let pending: { success?: (result: { tempFilePath: string }) => void } | undefined
    installUni({
      platform: 'app-android',
      files,
      compressImage: (request: { success?: (result: { tempFilePath: string }) => void }) => {
        pending = request
      }
    })

    const promise = imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })
    const assertion = expect(promise).rejects.toMatchObject({ code: 'temp-file-failed' })
    await vi.advanceTimersByTimeAsync(10000)
    await assertion
    expect(files.files.size).toBe(0)

    const latePath = '/cache/uni-media/late.jpg'
    files.files.set(latePath, toBase64(createJpegBytes(64, 32)))
    pending?.success?.({ tempFilePath: latePath })
    await Promise.resolve()
    expect(files.files.has(latePath)).toBe(false)
  })

  it('转码进行中取消会拒绝交付并清理中间 PNG 与目标 JPEG', async () => {
    const files = createFakeFileSystem()
    let cancelled = false
    let pending: { success?: (result: { tempFilePath: string }) => void } | undefined
    installUni({
      platform: 'app-android',
      files,
      compressImage: (request: { success?: (result: { tempFilePath: string }) => void }) => {
        pending = request
      }
    })

    const promise = imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), {
      expected,
      quality: 0.8,
      isCancelled: () => cancelled
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(pending).toBeTruthy()
    cancelled = true
    files.files.set(output, toBase64(createJpegBytes(64, 32)))
    pending?.success?.({ tempFilePath: output })
    await expect(promise).rejects.toMatchObject({ code: 'cancelled' })
    expect(files.files.size).toBe(0)
  })

  it('中间 PNG 清理期间取消也会拒绝交付并清理目标 JPEG', async () => {
    const base = createFakeFileSystem()
    let cancelled = false
    let finishSourceUnlink: (() => void) | undefined
    const fs = {
      ...base.fs,
      unlink(request: { filePath: string; success?: (result: object) => void; fail?: (error: { errMsg: string }) => void }) {
        if (request.filePath.endsWith('.png')) {
          base.calls.push(`unlink:${request.filePath}`)
          base.files.delete(request.filePath)
          finishSourceUnlink = () => request.success?.({})
          return
        }
        base.fs.unlink(request)
      }
    }
    installUni({
      platform: 'app-android',
      files: { ...base, fs },
      compressImage: (request: { success?: (result: { tempFilePath: string }) => void }) => {
        base.files.set(output, toBase64(createJpegBytes(64, 32)))
        request.success?.({ tempFilePath: output })
      }
    })

    const promise = imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), {
      expected,
      quality: 0.8,
      isCancelled: () => cancelled
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(finishSourceUnlink).toBeTruthy()
    cancelled = true
    finishSourceUnlink?.()
    await expect(promise).rejects.toMatchObject({ code: 'cancelled' })
    expect(base.files.size).toBe(0)
  })

  it('compressImage 原地覆盖同路径返回真实 JPEG 时保留结果；返回原 PNG 时失败并清理', async () => {
    const okFiles = createFakeFileSystem()
    installUni({
      platform: 'app-android',
      files: okFiles,
      compressImage: (request: { src: string; success?: (result: { tempFilePath: string }) => void }) => {
        okFiles.files.set(request.src, toBase64(createJpegBytes(64, 32)))
        request.success?.({ tempFilePath: request.src })
      }
    })
    const delivered = await imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })
    expect(okFiles.files.has(delivered.value)).toBe(true)

    const unchangedFiles = createFakeFileSystem()
    installUni({
      platform: 'app-android',
      files: unchangedFiles,
      compressImage: (request: { src: string; success?: (result: { tempFilePath: string }) => void }) => {
        request.success?.({ tempFilePath: request.src })
      }
    })
    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })).rejects.toMatchObject({
      code: 'format-mismatch'
    })
    expect(unchangedFiles.files.size).toBe(0)
  })

  it('超时或失败清理中间 PNG 后，原地覆写迟到重建同路径并 success 也会被清理', async () => {
    const timeoutFiles = createFakeFileSystem()
    let timeoutPending: { src: string; success?: (result: { tempFilePath: string }) => void } | undefined
    installUni({
      platform: 'app-android',
      files: timeoutFiles,
      compressImage: (request: { src: string; success?: (result: { tempFilePath: string }) => void }) => {
        timeoutPending = request
      }
    })

    const timeoutPromise = imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })
    const timeoutAssertion = expect(timeoutPromise).rejects.toMatchObject({ code: 'temp-file-failed' })
    await vi.advanceTimersByTimeAsync(10000)
    await timeoutAssertion
    expect(timeoutPending?.src).toBeTruthy()
    const timeoutSrc = timeoutPending!.src
    expect(timeoutFiles.files.has(timeoutSrc)).toBe(false)

    // 模拟 native 迟到完成并在已删除的原 source 路径上原地重建 JPEG 后再触发 success。
    timeoutFiles.files.set(timeoutSrc, toBase64(createJpegBytes(64, 32)))
    timeoutPending?.success?.({ tempFilePath: timeoutSrc })
    await Promise.resolve()
    expect(timeoutFiles.files.has(timeoutSrc)).toBe(false)
    expect(timeoutFiles.files.size).toBe(0)

    const failFiles = createFakeFileSystem()
    let failPending: { src: string; success?: (result: { tempFilePath: string }) => void } | undefined
    installUni({
      platform: 'app-android',
      files: failFiles,
      compressImage: (request: { src: string; success?: (result: { tempFilePath: string }) => void; fail?: (error: { errMsg: string }) => void }) => {
        failPending = request
        request.fail?.({ errMsg: 'encode failed' })
      }
    })

    await expect(imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })).rejects.toMatchObject({
      code: 'temp-file-failed'
    })
    expect(failPending?.src).toBeTruthy()
    const failSrc = failPending!.src
    expect(failFiles.files.has(failSrc)).toBe(false)

    failFiles.files.set(failSrc, toBase64(createJpegBytes(64, 32)))
    failPending?.success?.({ tempFilePath: failSrc })
    await Promise.resolve()
    expect(failFiles.files.has(failSrc)).toBe(false)
    expect(failFiles.files.size).toBe(0)
  })

  it('正常成功（独立输出或原地覆写）后收到同路径重复 success 回调不会误删用户结果', async () => {
    const separateFiles = createFakeFileSystem()
    let separateSuccess: ((result: { tempFilePath: string }) => void) | undefined
    installUni({
      platform: 'app-android',
      files: separateFiles,
      compressImage: (request: { success?: (result: { tempFilePath: string }) => void }) => {
        separateSuccess = request.success
        separateFiles.files.set(output, toBase64(createJpegBytes(64, 32)))
        request.success?.({ tempFilePath: output })
      }
    })
    const separateDelivered = await imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })
    separateSuccess?.({ tempFilePath: output })
    await Promise.resolve()
    expect(separateFiles.files.has(separateDelivered.value)).toBe(true)
    expect(separateFiles.calls.includes(`unlink:${separateDelivered.value}`)).toBe(false)

    const inPlaceFiles = createFakeFileSystem()
    let inPlaceSrc = ''
    let inPlaceSuccess: ((result: { tempFilePath: string }) => void) | undefined
    installUni({
      platform: 'app-android',
      files: inPlaceFiles,
      compressImage: (request: { src: string; success?: (result: { tempFilePath: string }) => void }) => {
        inPlaceSrc = request.src
        inPlaceSuccess = request.success
        inPlaceFiles.files.set(request.src, toBase64(createJpegBytes(64, 32)))
        request.success?.({ tempFilePath: request.src })
      }
    })
    const inPlaceDelivered = await imgCropperExport.deliverAndroidImageJpeg(pngDataUrl(64, 32), { expected, quality: 0.8 })
    expect(inPlaceDelivered.value).toBe(inPlaceSrc)
    inPlaceSuccess?.({ tempFilePath: inPlaceSrc })
    await Promise.resolve()
    expect(inPlaceFiles.files.has(inPlaceDelivered.value)).toBe(true)
    expect(inPlaceFiles.calls.includes(`unlink:${inPlaceDelivered.value}`)).toBe(false)
  })
})

describe('base64 往返', () => {
  it('编码/解码与原始字节一致', () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 255, 128])
    expect(Array.from(fromBase64(toBase64(bytes)))).toEqual(Array.from(bytes))
  })
})

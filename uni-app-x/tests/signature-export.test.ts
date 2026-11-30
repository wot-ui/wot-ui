import { afterEach, describe, expect, it, vi } from 'vitest'
import * as signatureExport from '../uni_modules/wot-ui-x/components/wd-signature/export'
import { fixtureDataUrl, readFixture, createPngBase64 } from './signature-fixtures/signature-harness'

/**
 * Signature 导出交付契约：目标探测、真实图片校验、App 缓存文件、微信临时文件。
 * 这里用受控文件系统与 canvasToTempFilePath 桩验证逻辑；真实平台写盘与图片可打开性由 Codex 验收。
 */

interface FakeFileSystem {
  writeFile: (options: { filePath: string; data: string; success?: (result: object) => void; fail?: (error: { errMsg: string }) => void }) => void
  getFileInfo: (options: { filePath: string; success?: (result: { size: number }) => void; fail?: (error: { errMsg: string }) => void }) => void
  readFile: (options: { filePath: string; success?: (result: { data: string }) => void; fail?: (error: { errMsg: string }) => void }) => void
  unlink: (options: { filePath: string; success?: (result: object) => void; fail?: (error: { errMsg: string }) => void }) => void
}

function createFakeFs(initial: Record<string, string> = {}) {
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

function installUni(platform: string, options: { fs?: FakeFileSystem; cachePath?: string; tempFile?: string; canvasToTempFilePath?: unknown } = {}) {
  const uniMock: Record<string, unknown> = {
    getSystemInfoSync: () => ({ uniPlatform: platform }),
    getFileSystemManager: options.fs ? () => options.fs : undefined,
    env: { CACHE_PATH: options.cachePath },
    canvasToTempFilePath: options.canvasToTempFilePath
  }
  vi.stubGlobal('uni', uniMock)
  return uniMock
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const expectedPng64x32 = { type: 'png' as const, width: 64, height: 32 }
const { createWeixinSignatureFile, deliverSignatureDataUrl, detectSignatureExportTarget, readSignatureFileInfo, SignatureExportError } =
  signatureExport
const isAndroidTest = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'
const isAlipayTest = process.env.WOT_X_TEST_PLATFORM === 'mp-alipay'

describe.skipIf(!isAndroidTest)('Android JPEG 交付', () => {
  const expected = { ...expectedPng64x32, type: 'jpg' as const }
  const output = '/cache/uni-media/encoded.jpg'

  it('保留目标尺寸和质量，回读 JPEG 并删除中间 PNG', async () => {
    const { fs, files } = createFakeFs()
    const uni = installUni('app-android', { fs, cachePath: '/cache' })
    const compress = vi.fn((options: { src: string; success: (result: { tempFilePath: string }) => void }) => {
      expect(files.has(options.src)).toBe(true)
      files.set(output, readFixture('sample-64x32.jpg').toString('base64'))
      options.success({ tempFilePath: output })
    })
    uni.compressImage = compress

    await expect(
      signatureExport.deliverAndroidSignatureJpeg(fixtureDataUrl('sample-64x32.png'), { quality: 0.5, expected, isCancelled: () => false })
    ).resolves.toBe(output)
    expect(compress).toHaveBeenCalledWith(expect.objectContaining({ quality: 50, compressedWidth: 64, compressedHeight: 32 }))
    expect([...files.keys()]).toEqual([output])
  })

  it('编码结果仍为 PNG 时拒绝交付，并清理两个临时文件', async () => {
    const { fs, files } = createFakeFs()
    const uni = installUni('app-android', { fs, cachePath: '/cache' })
    uni.compressImage = ({ success }: { success: (result: { tempFilePath: string }) => void }) => {
      files.set(output, createPngBase64(64, 32))
      success({ tempFilePath: output })
    }

    await expect(
      signatureExport.deliverAndroidSignatureJpeg(fixtureDataUrl('sample-64x32.png'), { quality: 1, expected, isCancelled: () => false })
    ).rejects.toMatchObject({ code: 'invalid-image' })
    expect(files.size).toBe(0)
  })
})

describe('导出目标探测', () => {
  it('Web 使用 data URL，App 需要缓存目录，微信需要临时文件能力', () => {
    const { fs } = createFakeFs()
    installUni('web', { fs })
    expect(detectSignatureExportTarget()).toBe('data-url')

    installUni('h5')
    expect(detectSignatureExportTarget()).toBe('data-url')

    installUni('app-ios', { fs, cachePath: '/cache' })
    expect(detectSignatureExportTarget()).toBe('app-file')

    installUni('app-ios', { fs })
    expect(detectSignatureExportTarget()).toBe('unsupported')

    installUni('mp-weixin', { fs, tempFile: 'x', canvasToTempFilePath: () => {} })
    expect(detectSignatureExportTarget()).toBe('weixin-temp-file')

    installUni('mp-weixin', { fs })
    expect(detectSignatureExportTarget()).toBe('unsupported')

    installUni('mp-unknown', { fs, cachePath: '/cache' })
    expect(detectSignatureExportTarget()).toBe('unsupported')
  })

  it.skipIf(isAlipayTest)('拿不到 uniPlatform 时按能力回退', () => {
    const { fs } = createFakeFs()
    installUni('', { fs, cachePath: '/cache' })
    expect(detectSignatureExportTarget()).toBe('app-file')

    installUni('', { fs, canvasToTempFilePath: () => {} })
    expect(detectSignatureExportTarget()).toBe('weixin-temp-file')

    installUni('')
    expect(detectSignatureExportTarget()).toBe('data-url')
  })

  it.runIf(isAlipayTest)('支付宝构建拿不到 uniPlatform 时仍走支付宝临时文件', () => {
    const { fs } = createFakeFs()
    installUni('', { fs, cachePath: '/cache' })
    expect(detectSignatureExportTarget()).toBe('alipay-temp-file')

    installUni('', { fs, canvasToTempFilePath: () => {} })
    expect(detectSignatureExportTarget()).toBe('alipay-temp-file')

    installUni('')
    expect(detectSignatureExportTarget()).toBe('alipay-temp-file')
  })
})

describe('data URL 交付', () => {
  it('Web 原样返回 data URL，并保留真实图片字节', async () => {
    installUni('web')
    const dataUrl = fixtureDataUrl('sample-64x32.png')
    const delivered = await deliverSignatureDataUrl(dataUrl, { fileType: 'png', expected: expectedPng64x32 })
    expect(delivered).toBe(dataUrl)
  })

  it('格式或尺寸不符时明确失败，不返回假路径', async () => {
    installUni('web')
    const png = fixtureDataUrl('sample-64x32.png')
    await expect(deliverSignatureDataUrl(png, { fileType: 'jpg', expected: { type: 'jpg', width: 64, height: 32 } })).rejects.toThrowError(
      /期望 image\/jpeg/
    )
    await expect(deliverSignatureDataUrl(png, { fileType: 'png', expected: { type: 'png', width: 65, height: 32 } })).rejects.toThrowError(/尺寸/)
    await expect(deliverSignatureDataUrl('data:image/png;base64,', { fileType: 'png', expected: expectedPng64x32 })).rejects.toBeInstanceOf(
      SignatureExportError
    )
  })

  it('取消后不再交付', async () => {
    installUni('web')
    await expect(
      deliverSignatureDataUrl(fixtureDataUrl('sample-64x32.png'), {
        fileType: 'png',
        expected: expectedPng64x32,
        isCancelled: () => true
      })
    ).rejects.toThrowError(/取消/)
  })

  it('不支持文件且不是 Web 时明确 unsupported', async () => {
    installUni('mp-unknown')
    await expect(deliverSignatureDataUrl(fixtureDataUrl('sample-64x32.png'), { fileType: 'png', expected: expectedPng64x32 })).rejects.toThrowError(
      /不支持|缺少/
    )
  })
})

describe('App 缓存文件交付', () => {
  it('写入缓存目录、回读校验后返回本地路径', async () => {
    const { fs, files } = createFakeFs()
    installUni('app-ios', { fs, cachePath: '/cache' })
    const dataUrl = fixtureDataUrl('sample-64x32.png')
    const path = await deliverSignatureDataUrl(dataUrl, { fileType: 'png', expected: expectedPng64x32 })
    expect(path).toMatch(/^\/cache\/wot-signature-.+\.png$/)
    expect(Buffer.from(files.get(path) ?? '', 'base64').equals(readFixture('sample-64x32.png'))).toBe(true)
  })

  it('回读尺寸不符时失败并清理本次文件', async () => {
    const { fs, files } = createFakeFs()
    installUni('app-ios', { fs, cachePath: '/cache' })
    await expect(
      deliverSignatureDataUrl(fixtureDataUrl('sample-64x32.png'), { fileType: 'png', expected: { type: 'png', width: 64, height: 64 } })
    ).rejects.toThrowError(/尺寸/)
    expect(files.size).toBe(0)
  })

  it('写盘失败时给出 write-failed，并尽力清理', async () => {
    const { fs } = createFakeFs()
    const failing: FakeFileSystem = {
      ...fs,
      writeFile(options) {
        options.fail?.({ errMsg: 'disk full' })
      }
    }
    installUni('app-ios', { fs: failing, cachePath: '/cache' })
    await expect(deliverSignatureDataUrl(fixtureDataUrl('sample-64x32.png'), { fileType: 'png', expected: expectedPng64x32 })).rejects.toThrowError(
      /写入图片失败/
    )
  })
})

describe('微信临时文件交付', () => {
  it('导出使用公开查询返回的节点，而不是绘图上下文的 canvas 对象', async () => {
    const { fs } = createFakeFs({ '/tmp/signature.png': readFixture('sample-64x32.png').toString('base64') })
    const node = { name: 'selector-node' }
    const component = {}
    const api = installUni('mp-weixin', {
      fs,
      canvasToTempFilePath(options: { canvas?: unknown; success?: (result: { tempFilePath: string }) => void }) {
        expect(options.canvas).toBe(node)
        options.success?.({ tempFilePath: '/tmp/signature.png' })
      }
    })
    let callback: (result: { node: unknown }) => void = () => {}
    const query = {
      in: (scope: unknown) => {
        expect(scope).toBe(component)
        return query
      },
      select: (selector: string) => {
        expect(selector).toBe('#wx-canvas')
        return {
          fields: (_options: unknown, next: typeof callback) => {
            callback = next
          }
        }
      },
      exec: () => callback({ node })
    }
    Object.assign(api, { createSelectorQuery: () => query })
    await expect(
      createWeixinSignatureFile({
        canvas: { name: 'drawing-context-canvas' },
        canvasId: 'wx-canvas',
        component,
        sourceWidth: 64,
        sourceHeight: 32,
        destWidth: 64,
        destHeight: 32,
        fileType: 'png',
        quality: 1
      })
    ).resolves.toBe('/tmp/signature.png')
  })

  it('canvasToTempFilePath 返回临时文件并回读校验尺寸', async () => {
    const base64 = readFixture('sample-64x32.png').toString('base64')
    const { fs, files } = createFakeFs({ '/tmp/signature.png': base64 })
    installUni('mp-weixin', {
      fs,
      canvasToTempFilePath(options: {
        success?: (result: { tempFilePath: string }) => void
        destWidth?: number
        destHeight?: number
        fileType?: string
        quality?: number
      }) {
        expect(options).not.toHaveProperty('canvasId')
        expect(options.destWidth).toBe(64)
        expect(options.destHeight).toBe(32)
        expect(options.fileType).toBe('png')
        options.success?.({ tempFilePath: '/tmp/signature.png' })
      }
    })
    const path = await createWeixinSignatureFile({
      canvas: { width: 64, height: 32 },
      canvasId: 'wx-canvas',
      sourceWidth: 64,
      sourceHeight: 32,
      destWidth: 64,
      destHeight: 32,
      fileType: 'png',
      quality: 1
    })
    expect(path).toBe('/tmp/signature.png')
    expect(files.has(path)).toBe(true)
  })

  it('缺少 canvas / 文件系统 / API 时明确失败', async () => {
    const { fs } = createFakeFs()
    installUni('mp-weixin', { fs, canvasToTempFilePath: () => {} })
    await expect(
      createWeixinSignatureFile({
        canvas: null,
        canvasId: 'wx-canvas',
        sourceWidth: 64,
        sourceHeight: 32,
        destWidth: 64,
        destHeight: 32,
        fileType: 'png',
        quality: 1
      })
    ).rejects.toThrowError(/Canvas 节点/)

    installUni('mp-weixin', {})
    await expect(
      createWeixinSignatureFile({
        canvas: {},
        canvasId: 'wx-canvas',
        sourceWidth: 64,
        sourceHeight: 32,
        destWidth: 64,
        destHeight: 32,
        fileType: 'png',
        quality: 1
      })
    ).rejects.toThrowError(/文件系统/)
  })

  it('临时文件尺寸不符时失败并删除本次文件', async () => {
    const base64 = readFixture('sample-64x32.png').toString('base64')
    const { fs, files } = createFakeFs({ '/tmp/signature.png': base64 })
    installUni('mp-weixin', {
      fs,
      canvasToTempFilePath(options: { success?: (result: { tempFilePath: string }) => void }) {
        options.success?.({ tempFilePath: '/tmp/signature.png' })
      }
    })
    await expect(
      createWeixinSignatureFile({
        canvas: {},
        canvasId: 'wx-canvas',
        sourceWidth: 64,
        sourceHeight: 32,
        destWidth: 64,
        destHeight: 64,
        fileType: 'png',
        quality: 1
      })
    ).rejects.toThrowError(/尺寸/)
    expect(files.size).toBe(0)
  })

  it('canvasToTempFilePath 超时后会清理晚到文件', async () => {
    vi.useFakeTimers()
    const base64 = readFixture('sample-64x32.png').toString('base64')
    const { fs, files } = createFakeFs({ '/tmp/late.png': base64 })
    let late: ((result: { tempFilePath: string }) => void) | undefined
    installUni('mp-weixin', {
      fs,
      canvasToTempFilePath(options: { success?: (result: { tempFilePath: string }) => void }) {
        late = options.success
      }
    })
    const pending = createWeixinSignatureFile({
      canvas: {},
      canvasId: 'wx-canvas',
      sourceWidth: 64,
      sourceHeight: 32,
      destWidth: 64,
      destHeight: 32,
      fileType: 'png',
      quality: 1
    })
    const assertion = expect(pending).rejects.toThrowError(/超时/)
    await vi.advanceTimersByTimeAsync(10000)
    await assertion
    late?.({ tempFilePath: '/tmp/late.png' })
    await vi.advanceTimersByTimeAsync(2000)
    expect(files.has('/tmp/late.png')).toBe(false)
  })
})

describe('文件回读校验', () => {
  it('空文件、非法内容、字节数不一致都会明确失败', async () => {
    const empty = createFakeFs({ '/tmp/empty.png': '' })
    await expect(readSignatureFileInfo(empty.fs as never, '/tmp/empty.png')).rejects.toThrowError(/为空/)

    const invalid = createFakeFs({ '/tmp/bad.png': Buffer.from('not an image').toString('base64') })
    await expect(readSignatureFileInfo(invalid.fs as never, '/tmp/bad.png')).rejects.toThrowError(/不是有效的/)

    const png = createPngBase64(4, 4)
    const truncated = createFakeFs({ '/tmp/truncated.png': png.slice(0, 24) })
    await expect(readSignatureFileInfo(truncated.fs as never, '/tmp/truncated.png')).rejects.toThrowError(/不是有效的/)

    // 文件系统回报的大小与回读字节数不一致：不能当作有效导出。
    const { fs } = createFakeFs({ '/tmp/mismatch.png': png })
    const mismatch = { ...fs, getFileInfo: (options: { success?: (result: { size: number }) => void }) => options.success?.({ size: 999 }) }
    await expect(readSignatureFileInfo(mismatch as never, '/tmp/mismatch.png')).rejects.toThrowError(/大小/)
  })
})

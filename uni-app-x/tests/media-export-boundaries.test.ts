import { afterEach, describe, expect, it, vi } from 'vitest'
import * as signature from '../uni_modules/wot-ui-x/components/wd-signature/export'
import * as crop from '../uni_modules/wot-ui-x/components/wd-img-cropper/export'
import { deliverBarCodePng, resolveBarCodeExportTarget } from '../uni_modules/wot-ui-x/components/wd-bar-code/export'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const fixture = (name: string) =>
  new Uint8Array(
    readFileSync(
      resolve(process.cwd(), process.cwd().endsWith('uni-app-x') ? 'tests/signature-fixtures' : 'uni-app-x/tests/signature-fixtures', name)
    )
  )
const toBase64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64')

const png = fixture('sample-64x32.png')
const base64 = toBase64(png)
const dataUrl = 'data:image/png;base64,' + base64
const expected = { type: 'png' as const, width: 64, height: 32 }
type Fs = Parameters<typeof crop.readFileInfo>[0]
function createFakeFileSystem(initial: Record<string, string> = {}) {
  const files = new Map(Object.entries(initial))
  const calls: string[] = []
  const fs: Fs = {
    writeFile(request) {
      calls.push('write:' + request.filePath)
      files.set(request.filePath, request.data)
      request.success?.({})
    },
    getFileInfo(request) {
      calls.push('info:' + request.filePath)
      const bytes = files.get(request.filePath)
      if (bytes === undefined) request.fail?.({})
      else request.success?.({ size: Buffer.from(bytes, 'base64').length })
    },
    readFile(request) {
      calls.push('read:' + request.filePath)
      const data = files.get(request.filePath)
      if (data === undefined) request.fail?.({})
      else request.success?.({ data })
    },
    unlink(request) {
      calls.push('unlink:' + request.filePath)
      files.delete(request.filePath)
      request.success?.({})
    }
  }
  return { fs, files, calls }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function install(fs: Fs, extra: Record<string, unknown> = {}) {
  vi.stubGlobal('uni', {
    getSystemInfoSync: () => ({ uniPlatform: 'app' }),
    env: { CACHE_PATH: '/cache/' },
    getFileSystemManager: () => fs,
    ...extra
  })
}
const factories = [
  {
    name: 'Signature',
    deliver: (cancel?: () => boolean) => signature.deliverSignatureDataUrl(dataUrl, { fileType: 'png', expected, isCancelled: cancel })
  },
  { name: 'ImgCropper', deliver: (cancel?: () => boolean) => crop.deliverImageDataUrl(dataUrl, { fileType: 'png', expected, isCancelled: cancel }) },
  { name: 'BarCode', deliver: (cancel?: () => boolean) => deliverBarCodePng(dataUrl, { expectedWidth: 64, expectedHeight: 32, isCancelled: cancel }) }
]
for (const factory of factories) {
  describe(`${factory.name} 文件交付失败边界`, () => {
    it.each(['throw', 'fail', 'timeout'] as const)('写入 %s 后拒绝交付并尝试清理', async (mode) => {
      vi.useFakeTimers()
      const fake = createFakeFileSystem()
      const fs: Fs = {
        ...fake.fs,
        writeFile: (request) => {
          if (mode === 'throw') throw new Error('磁盘错误')
          if (mode === 'fail') request.fail?.({})
        }
      }
      install(fs)
      const rejected = expect(factory.deliver()).rejects.toBeInstanceOf(Error)
      if (mode === 'timeout') await vi.advanceTimersByTimeAsync(10000)
      await rejected
      expect(fake.calls.some((call) => call.startsWith('unlink:'))).toBe(true)
      expect(vi.getTimerCount()).toBe(0)
    })
    it.each(['info-fail', 'info-throw', 'read-fail', 'read-throw', 'empty', 'invalid'] as const)('回读 %s 不交付路径并清理已写文件', async (mode) => {
      const fake = createFakeFileSystem()
      const fs: Fs = { ...fake.fs }
      if (mode === 'info-fail') fs.getFileInfo = (request) => request.fail?.({})
      if (mode === 'info-throw')
        fs.getFileInfo = () => {
          throw new Error('信息错误')
        }
      if (mode === 'read-fail') fs.readFile = (request) => request.fail?.({})
      if (mode === 'read-throw')
        fs.readFile = () => {
          throw new Error('读取错误')
        }
      if (mode === 'empty') fs.readFile = (request) => request.success?.({})
      if (mode === 'invalid') fs.readFile = (request) => request.success?.({ data: 'aW52YWxpZA==' })
      install(fs)
      await expect(factory.deliver()).rejects.toBeInstanceOf(Error)
      expect(fake.files.size).toBe(0)
      expect(fake.calls.some((call) => call.startsWith('unlink:'))).toBe(true)
    })
    it('写入成功后取消，不再回读或交付并删除文件', async () => {
      const fake = createFakeFileSystem()
      let cancelled = false
      const fs: Fs = {
        ...fake.fs,
        writeFile: (request) => {
          fake.fs.writeFile(request)
          cancelled = true
        }
      }
      install(fs)
      await expect(factory.deliver(() => cancelled)).rejects.toBeInstanceOf(Error)
      expect(fake.files.size).toBe(0)
      expect(fake.calls.some((call) => call.startsWith('read:'))).toBe(false)
    })
    it('回读超时且清理接口抛错也能结束失败，不留下 timer', async () => {
      vi.useFakeTimers()
      const fake = createFakeFileSystem()
      const unlink = vi.fn(() => {
        throw new Error('删除失败')
      })
      install({ ...fake.fs, readFile: () => {}, unlink })
      const rejected = expect(factory.deliver()).rejects.toBeInstanceOf(Error)
      await vi.advanceTimersByTimeAsync(5000)
      await rejected
      expect(unlink).toHaveBeenCalledTimes(1)
      expect(vi.getTimerCount()).toBe(0)
    })
  })
}

for (const [name, read, encode, detect] of [
  ['Signature', signature.readSignatureImageInfo, signature.encodeBase64, signature.detectSignatureExportTarget],
  ['ImgCropper', crop.readImageInfo, crop.encodeBase64, crop.detectImageExportTarget]
] as const) {
  describe(`${name} 图片字节与宿主探测`, () => {
    it('自带 base64 编码覆盖余数 0/1/2，二进制往返与标准编码一致', () => {
      for (const bytes of [new Uint8Array(), new Uint8Array([255]), new Uint8Array([255, 0]), new Uint8Array([1, 2, 3]), png]) {
        expect(encode(bytes)).toBe(Buffer.from(bytes).toString('base64'))
      }
      expect(read(encode(png))).toMatchObject({ type: 'png', width: 64, height: 32, byteLength: png.length })
    })
    it('损坏 PNG/JPEG、零尺寸及非法 base64 不被当作图片', () => {
      const zero = png.slice()
      zero.fill(0, 16, 20)
      for (const input of [
        '',
        '%%%=',
        'AAAA',
        toBase64(zero),
        toBase64(new Uint8Array(24)),
        toBase64(new Uint8Array([255, 216, 255, 217, 0, 0, 0, 0, 0, 0, 0, 0]))
      ]) {
        expect(read(input)).toBeNull()
      }
    })
    it('平台信息/文件系统/env 抛错安全降级，不误判文件可用', () => {
      vi.stubGlobal('uni', {
        getSystemInfoSync: () => {
          throw new Error('无系统信息')
        },
        getFileSystemManager: () => {
          throw new Error('无文件系统')
        }
      })
      expect(detect()).toBe('data-url')
      vi.stubGlobal('uni', {
        getSystemInfoSync: () => ({ uniPlatform: 'app' }),
        getFileSystemManager: () => createFakeFileSystem().fs,
        get env() {
          throw new Error('目录不可读')
        }
      })
      expect(detect()).toBe('unsupported')
    })
  })
}

it('Signature / ImgCropper 文件回读支持 ArrayBuffer，返回真实格式与尺寸', async () => {
  const fake = createFakeFileSystem({ '/image': base64 })
  const fs: Fs = { ...fake.fs, readFile: (request) => request.success?.({ data: png.slice().buffer as ArrayBuffer }) }
  expect(await signature.readSignatureFileInfo(fs, '/image')).toMatchObject({ width: 64, height: 32, type: 'png' })
  expect(await crop.readFileInfo(fs, '/image')).toMatchObject({ width: 64, height: 32, type: 'png' })
  expect(Buffer.from((await crop.readFileDataUrl(fs, '/image')).split(',')[1], 'base64')).toEqual(Buffer.from(png))
  const jpeg = fixture('sample-64x32.jpg')
  const jpegFs: Fs = { ...fake.fs, readFile: (request) => request.success?.({ data: jpeg.slice().buffer as ArrayBuffer }) }
  expect(Buffer.from((await crop.readFileDataUrl(jpegFs, '/image')).split(',')[1], 'base64')).toEqual(Buffer.from(jpeg))
})

it('BarCode Web 交付 data URL 与空清理函数，尺寸非法/不符不交付', async () => {
  install(createFakeFileSystem().fs, { getSystemInfoSync: () => ({ uniPlatform: 'web' }) })
  expect(resolveBarCodeExportTarget()).toBe('data-url')
  const result = await deliverBarCodePng(dataUrl, { expectedWidth: 64, expectedHeight: 32 })
  expect(result.value).toBe(dataUrl)
  await expect(result.cleanup()).resolves.toBeUndefined()
  for (const width of [0, NaN, 5])
    await expect(deliverBarCodePng(dataUrl, { expectedWidth: width, expectedHeight: 32 })).rejects.toBeInstanceOf(Error)
  await expect(deliverBarCodePng('bad', { expectedWidth: 64, expectedHeight: 32 })).rejects.toBeInstanceOf(Error)
})

it('BarCode 成功交付后的 cleanup 立即取消兜底 timer，重复清理不再删除', async () => {
  vi.useFakeTimers()
  const fake = createFakeFileSystem()
  install(fake.fs)
  const result = await deliverBarCodePng(dataUrl, { expectedWidth: 64, expectedHeight: 32 })
  expect(fake.files.has(result.value)).toBe(true)
  await result.cleanup()
  expect(fake.files.size).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
  await result.cleanup()
  expect(fake.calls.filter((call) => call.startsWith('unlink:'))).toHaveLength(1)
})

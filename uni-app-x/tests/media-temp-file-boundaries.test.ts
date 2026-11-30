import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createWeixinSignatureFile } from '../uni_modules/wot-ui-x/components/wd-signature/export'
import { createWeixinImageFile, type ImgCropperFileSystem } from '../uni_modules/wot-ui-x/components/wd-img-cropper/export'
import { deliverBarCodePng } from '../uni_modules/wot-ui-x/components/wd-bar-code/export'

const bytes = readFileSync(
  resolve(
    process.cwd(),
    process.cwd().endsWith('uni-app-x') ? 'tests/signature-fixtures/sample-64x32.png' : 'uni-app-x/tests/signature-fixtures/sample-64x32.png'
  )
)
const dataUrl = 'data:image/png;base64,' + bytes.toString('base64')
const options = {
  canvas: {},
  canvasId: 'canvas',
  sourceWidth: 64,
  sourceHeight: 32,
  destWidth: 64,
  destHeight: 32,
  fileType: 'png' as const,
  quality: 1,
  expected: { type: 'png' as const, width: 64, height: 32 }
}
interface TempRequest {
  success?: (value: { tempFilePath?: string; filePath?: string }) => void
  fail?: (error: { errMsg?: string }) => void
}
function install(exportFile: (request: TempRequest) => void) {
  const unlink = vi.fn<Parameters<ImgCropperFileSystem['unlink']>, void>((request) => request.success?.({}))
  const fs: ImgCropperFileSystem = {
    writeFile: () => {},
    getFileInfo: (request) => request.success?.({ size: bytes.length }),
    readFile: (request) => request.success?.({ data: bytes.toString('base64') }),
    unlink
  }
  vi.stubGlobal('uni', { getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin' }), getFileSystemManager: () => fs, canvasToTempFilePath: exportFile })
  return { fs, unlink }
}
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const factories = [
  { name: 'Signature', create: () => createWeixinSignatureFile(options) },
  { name: 'ImgCropper', create: () => createWeixinImageFile(options) },
  {
    name: 'BarCode',
    create: () => deliverBarCodePng(dataUrl, { canvas: { width: 64, height: 32 }, canvasId: 'canvas', expectedWidth: 64, expectedHeight: 32 })
  }
]
for (const factory of factories) {
  describe(`${factory.name} 微信临时文件宿主异常`, () => {
    it.each(['fail', 'throw', 'empty'] as const)('%s 明确拒绝，不返回伪造路径', async (mode) => {
      install((request) => {
        if (mode === 'throw') throw new Error('宿主异常')
        if (mode === 'fail') request.fail?.({})
        if (mode === 'empty') request.success?.({})
      })
      await expect(factory.create()).rejects.toBeInstanceOf(Error)
    })
    it('导出超时后晚到的文件被清理，不重新交付', async () => {
      vi.useFakeTimers()
      let request!: TempRequest
      const { unlink } = install((value) => {
        request = value
      })
      const rejected = expect(factory.create()).rejects.toBeInstanceOf(Error)
      await vi.advanceTimersByTimeAsync(10000)
      await rejected
      request.success?.({ tempFilePath: '/late.png' })
      await Promise.resolve()
      expect(unlink).toHaveBeenCalledWith(expect.objectContaining({ filePath: '/late.png' }))
      expect(vi.getTimerCount()).toBe(0)
    })
    it('临时文件回读失败时清理宿主文件', async () => {
      const { fs, unlink } = install((request) => request.success?.({ filePath: '/broken.png' }))
      fs.readFile = (request) => request.fail?.({})
      await expect(factory.create()).rejects.toBeInstanceOf(Error)
      expect(unlink).toHaveBeenCalledWith(expect.objectContaining({ filePath: '/broken.png' }))
    })
  })
}

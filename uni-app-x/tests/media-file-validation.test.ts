import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as crop from '../uni_modules/wot-ui-x/components/wd-img-cropper/export'
import * as signature from '../uni_modules/wot-ui-x/components/wd-signature/export'

const fixture = (name: string) =>
  readFileSync(resolve(process.cwd(), process.cwd().endsWith('uni-app-x') ? 'tests/signature-fixtures' : 'uni-app-x/tests/signature-fixtures', name))
const png = fixture('sample-64x32.png')
const jpeg = fixture('sample-64x32.jpg')
const valid = { type: 'png' as const, width: 64, height: 32, byteLength: png.length }
const expected = { type: 'png' as const, width: 64, height: 32 }
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

for (const [name, parse, read, assertImage, readFile] of [
  ['ImgCropper', crop.parseImageDataUrl, crop.readImageInfo, crop.assertImageInfo, crop.readFileInfo],
  ['Signature', signature.parseSignatureDataUrl, signature.readSignatureImageInfo, signature.assertSignatureImage, signature.readSignatureFileInfo]
] as const) {
  describe(`${name} 图片与文件校验边界`, () => {
    it('非字符串、只有空白的 data URL 和错误长度 base64 被拒绝', () => {
      expect(parse(null as unknown as string)).toBeNull()
      expect(parse('data:image/png;base64, \n ')).toBeNull()
      expect(read('A'.repeat(17))).toBeNull()
      expect(read(null as unknown as string)).toBeNull()
    })
    it.each(['missing', 'empty'] as const)('%s 图片信息不能通过预期尺寸校验', (mode) => {
      expect(() => assertImage(mode === 'missing' ? null : { ...valid, byteLength: 0 }, expected)).toThrow(mode === 'missing' ? '无法解析' : '为空')
    })
    it('JPEG 填充标记与无长度重启标记不改变实际尺寸', () => {
      const withMarkers = Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xd0, 0xff, 0x01, 0xff]), jpeg.subarray(2)])
      expect(read(withMarkers.toString('base64'))).toMatchObject({ type: 'jpeg', width: 64, height: 32, byteLength: withMarkers.length })
    })
    it.each([
      [255, 216, 255, 192, 0, 17, 8, 0, 0, 0, 64, 0],
      [255, 216, 255, 224, 0, 1, 0, 0, 0, 0, 0, 0],
      [255, 216, 255, 224, 255, 255, 0, 0, 0, 0, 0, 0],
      [255, 216, 0, 0, 255, 218, 0, 0, 0, 0, 0, 0]
    ])('损坏 JPEG 标记/尺寸不生成图片信息 %#', (...bytes) => {
      expect(read(Buffer.from(bytes).toString('base64'))).toBeNull()
    })
    it.each(['missing-size', 'empty-content', 'wrong-size'] as const)('文件回读 %s 不被当成完整导出', async (mode) => {
      const fs: crop.ImgCropperFileSystem = {
        writeFile: () => {},
        unlink: () => {},
        getFileInfo: (request) => request.success?.({ size: mode === 'missing-size' ? undefined : png.length + (mode === 'wrong-size' ? 1 : 0) }),
        readFile: (request) => request.success?.({ data: mode === 'empty-content' ? '' : png.toString('base64') })
      }
      await expect(readFile(fs, '/image.png')).rejects.toThrow(mode === 'wrong-size' ? '字节' : '为空')
    })
  })
}

it('ImgCropper 拒绝声明 MIME 与实际字节不一致，也拒绝非法像素及错误比例', () => {
  expect(() => crop.readDataUrlInfo('data:image/jpeg;base64,' + png.toString('base64'))).toThrow('声明 jpeg')
  expect(crop.readDataUrlInfo('data:image/jpeg;base64,' + jpeg.toString('base64'))).toMatchObject({ type: 'jpeg', width: 64, height: 32 })
  expect(() => crop.assertPixelSize({ width: 0, height: 32 }, expected)).toThrow('尺寸无效')
  expect(() => crop.assertPixelSize({ width: 64, height: 64 }, expected)).toThrow('比例')
})

it.each(['', 'aW52YWxpZA=='])('ImgCropper 读取 data URL 时拒绝空文件或无效图片 %s', async (data) => {
  const fs: crop.ImgCropperFileSystem = {
    writeFile: () => {},
    unlink: () => {},
    getFileInfo: () => {},
    readFile: (request) => request.success?.({ data })
  }
  await expect(crop.readFileDataUrl(fs, '/bad.png')).rejects.toThrow(data ? '有效的 PNG/JPEG' : '为空')
})

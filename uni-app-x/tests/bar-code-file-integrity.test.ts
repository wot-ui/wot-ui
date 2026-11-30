import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { deliverBarCodePng } from '../uni_modules/wot-ui-x/components/wd-bar-code/export'
import type { ImgCropperFileSystem } from '../uni_modules/wot-ui-x/components/wd-img-cropper/export'

const bytes = readFileSync(
  resolve(
    process.cwd(),
    process.cwd().endsWith('uni-app-x') ? 'tests/signature-fixtures/sample-64x32.png' : 'uni-app-x/tests/signature-fixtures/sample-64x32.png'
  )
)
const base64 = bytes.toString('base64')
const dataUrl = 'data:image/png;base64,' + base64
const options = { expectedWidth: 64, expectedHeight: 32, canvas: { width: 64, height: 32 }, canvasId: 'export-canvas' }
type TempRequest = { canvas: unknown; success: (value: { tempFilePath: string }) => void }
function install(platform = 'app') {
  const fs: ImgCropperFileSystem = {
    writeFile: vi.fn((request) => request.success?.({})),
    getFileInfo: vi.fn((request) => request.success?.({ size: bytes.length })),
    readFile: vi.fn((request) => request.success?.({ data: base64 })),
    unlink: vi.fn((request) => request.success?.({}))
  }
  const api = {
    getSystemInfoSync: () => ({ uniPlatform: platform }),
    getFileSystemManager: () => fs,
    env: { CACHE_PATH: '/cache/' },
    canvasToTempFilePath: vi.fn((request: TempRequest) => request.success({ tempFilePath: '/tmp/barcode.png' }))
  }
  vi.stubGlobal('uni', api)
  return { fs, api }
}
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('BarCode 文件完整性与结束清理', () => {
  it.each([undefined, 0, -1, bytes.length - 1, bytes.length + 1])('App 文件大小 %s 不交付路径', async (size) => {
    const { fs } = install()
    fs.getFileInfo = (request) => request.success?.({ size })
    await expect(deliverBarCodePng(dataUrl, options)).rejects.toMatchObject({
      code: size === undefined || size <= 0 ? 'export-file-empty' : 'export-file-invalid'
    })
    expect(fs.readFile).not.toHaveBeenCalled()
    expect(fs.unlink).toHaveBeenCalledTimes(1)
  })
  it('App 接收 ArrayBuffer 回读，返回可清理路径', async () => {
    const { fs } = install('app-harmony')
    fs.readFile = (request) => request.success?.({ data: new Uint8Array(bytes).buffer })
    const result = await deliverBarCodePng(dataUrl, options)
    expect(result.value).toMatch(/^\/cache\/wd-bar-code-.*\.png$/)
    expect(fs.writeFile).toHaveBeenCalledWith(expect.objectContaining({ data: base64, encoding: 'base64' }))
    await result.cleanup()
    expect(fs.unlink).toHaveBeenCalledWith(expect.objectContaining({ filePath: result.value }))
  })
  it.each(['app', 'mp-weixin'])('%s 空字符串回读拒绝并清理', async (platform) => {
    const { fs } = install(platform)
    fs.readFile = (request) => request.success?.({ data: '' })
    await expect(deliverBarCodePng(dataUrl, options)).rejects.toMatchObject({ code: 'export-file-empty' })
    expect(fs.unlink).toHaveBeenCalledTimes(1)
  })
  it('App 回读后取消，不交付已读出的路径', async () => {
    const { fs } = install()
    let cancelled = false
    fs.readFile = (request) => {
      request.success?.({ data: base64 })
      cancelled = true
    }
    await expect(deliverBarCodePng(dataUrl, { ...options, isCancelled: () => cancelled })).rejects.toMatchObject({ code: 'export-cancelled' })
    expect(fs.unlink).toHaveBeenCalledTimes(1)
  })
  it('文件信息超时后迟到的成功/失败不能继续回读或重复清理', async () => {
    vi.useFakeTimers()
    const { fs } = install()
    let request!: Parameters<ImgCropperFileSystem['getFileInfo']>[0]
    fs.getFileInfo = (value) => {
      request = value
    }
    const result = expect(deliverBarCodePng(dataUrl, options)).rejects.toMatchObject({ code: 'export-file-invalid' })
    await vi.advanceTimersByTimeAsync(5000)
    await result
    request.success?.({ size: bytes.length })
    request.fail?.({})
    expect(fs.readFile).not.toHaveBeenCalled()
    expect(fs.unlink).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it.each(['fail', 'timeout'] as const)('cleanup %s 仍结束且幂等，不重复 unlink', async (mode) => {
    vi.useFakeTimers()
    const { fs } = install()
    let request!: Parameters<ImgCropperFileSystem['unlink']>[0]
    fs.unlink = vi.fn((value) => {
      request = value
      if (mode === 'fail') value.fail?.({})
    })
    const result = await deliverBarCodePng(dataUrl, options)
    const cleanup = result.cleanup()
    if (mode === 'timeout') await vi.advanceTimersByTimeAsync(2000)
    await cleanup
    request.success?.({})
    await result.cleanup()
    expect(fs.unlink).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it.each(['empty', 'not-png', 'wrong-size'] as const)('微信临时文件 %s 不被交付', async (mode) => {
    const { fs } = install('mp-weixin')
    if (mode === 'empty') fs.getFileInfo = (request) => request.success?.({ size: 0 })
    else {
      const altered = Buffer.from(bytes)
      altered.writeUInt32BE(63, 16)
      fs.readFile = (request) => request.success?.({ data: mode === 'not-png' ? 'aW52YWxpZA==' : altered.toString('base64') })
    }
    await expect(deliverBarCodePng(dataUrl, options)).rejects.toMatchObject({
      code: mode === 'empty' ? 'export-file-empty' : mode === 'wrong-size' ? 'export-size-mismatch' : 'export-file-invalid'
    })
    expect(fs.unlink).toHaveBeenCalledTimes(1)
  })
  it('微信没有 Canvas 节点时在调用导出 API 前明确拒绝', async () => {
    const { api } = install('mp-weixin')
    await expect(deliverBarCodePng(dataUrl, { ...options, canvas: null })).rejects.toMatchObject({ code: 'export-unsupported' })
    expect(api.canvasToTempFilePath).not.toHaveBeenCalled()
  })
})

describe('BarCode 微信导出查询的真实节点与失败边界', () => {
  it.each([false, true])('查询节点替代 context.canvas（component scope=%s）', async (scoped) => {
    const { api } = install('mp-weixin')
    const node = { width: 64, height: 32, marker: 'queried' }
    const component = scoped ? {} : undefined
    interface Query {
      in: (component: unknown) => Query
      select: (selector: string) => Query
      fields: (options: unknown, done: (value: { node: unknown }) => void) => Query
      exec: () => void
    }
    const query: Query = {
      in: vi.fn(() => query),
      select: vi.fn(() => query),
      fields: vi.fn((_options: unknown, done: (value: { node: unknown }) => void) => {
        done({ node })
        return query
      }),
      exec: vi.fn()
    }
    vi.stubGlobal('uni', { ...api, createSelectorQuery: () => query })
    const result = await deliverBarCodePng(dataUrl, { ...options, component })
    expect(query.select).toHaveBeenCalledWith('#export-canvas')
    expect(query.in).toHaveBeenCalledTimes(scoped ? 1 : 0)
    expect(api.canvasToTempFilePath).toHaveBeenCalledWith(expect.objectContaining({ canvas: node, width: 64, height: 32 }), component)
    await result.cleanup()
  })
  it.each(['missing', 'throw', 'timeout'] as const)('查询 %s 不调用临时导出', async (mode) => {
    vi.useFakeTimers()
    const { api } = install('mp-weixin')
    const query = {
      select: () => query,
      fields: (_options: unknown, done: (value: null) => void) => {
        if (mode === 'throw') throw new Error('查询异常')
        if (mode === 'missing') done(null)
        return query
      },
      exec: () => {}
    }
    vi.stubGlobal('uni', { ...api, createSelectorQuery: () => query })
    const rejected = expect(deliverBarCodePng(dataUrl, options)).rejects.toThrow(mode === 'throw' ? '查询异常' : 'Canvas 节点')
    if (mode === 'timeout') await vi.advanceTimersByTimeAsync(1000)
    await rejected
    expect(api.canvasToTempFilePath).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
})

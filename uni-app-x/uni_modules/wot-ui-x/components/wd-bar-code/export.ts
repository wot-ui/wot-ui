import {
  CanvasAdapterError,
  encodeBase64,
  getBase64ByteLength,
  getPngBase64,
  normalizeBase64,
  readPngBase64Size,
  type CanvasElementLike
} from '../../adapters/canvas'
import { detectCanvasExportTarget } from '../../adapters/canvas-export'

/**
 * BarCode 专用 PNG 交付（局部实现，非公共适配器）。
 *
 * 公共 `deliverCanvasPng` 以正方形边长校验导出尺寸，而条形码需要
 * `pixelWidth x pixelHeight`；这里按实际位图尺寸交付，并在 Web/App/微信
 * 分支分别返回可直接消费的结果。平台判断复用公共 `detectCanvasExportTarget`，
 * 但不再假定 `canvasToTempFilePath` 的旧签名在所有端可用。
 */

export interface BarCodeDeliverOptions {
  /** 画布位图物理像素尺寸，来自 `BarCodeSurface`。 */
  expectedWidth: number
  expectedHeight: number
  /** 微信临时文件导出需要真实 canvas 节点。 */
  canvas?: CanvasElementLike | null
  canvasId?: string
  /** Caller-owned cache; replaced whenever the canvas surface is released. */
  nodeCache?: { canvas: unknown; node: unknown; pending?: Promise<unknown> }
  component?: unknown
  isCancelled?: () => boolean
}

export interface DeliveredBarCodePng {
  /** Web 为 data URL；App/微信为本地 PNG 路径。 */
  value: string
  /** 只删除本次请求创建且尚未交付的文件；可安全重复调用。 */
  cleanup: () => Promise<void>
}

interface FileSystemSuccessResult {
  errMsg?: string
}

interface FileSystemFail {
  errMsg?: string
}

interface WriteFileOptions {
  filePath: string
  data: string
  encoding?: string
  success?: (result: FileSystemSuccessResult) => void
  fail?: (error: FileSystemFail) => void
}

interface GetFileInfoOptions {
  filePath: string
  success?: (result: { size?: number }) => void
  fail?: (error: FileSystemFail) => void
}

interface ReadFileOptions {
  filePath: string
  encoding?: string
  success?: (result: { data?: string | ArrayBuffer }) => void
  fail?: (error: FileSystemFail) => void
}

interface UnlinkOptions {
  filePath: string
  success?: (result: FileSystemSuccessResult) => void
  fail?: (error: FileSystemFail) => void
}

interface FileSystemManagerLike {
  writeFile: (options: WriteFileOptions) => void
  getFileInfo: (options: GetFileInfoOptions) => void
  readFile: (options: ReadFileOptions) => void
  unlink: (options: UnlinkOptions) => void
}

interface CanvasToTempFileOptions {
  canvas?: unknown
  canvasId?: string
  x?: number
  y?: number
  width?: number
  height?: number
  destWidth?: number
  destHeight?: number
  fileType?: string
  success?: (result: { tempFilePath?: string; filePath?: string; errMsg?: string }) => void
  fail?: (error: FileSystemFail) => void
  complete?: () => void
}

interface ExportCanvasQuery {
  in: (component: unknown) => ExportCanvasQuery
  select: (selector: string) => { fields: (options: { node: boolean }, callback: (result: { node?: unknown } | null) => void) => void }
  exec: () => void
}

interface BarCodeExportUniApi {
  createSelectorQuery?: () => ExportCanvasQuery
  getFileSystemManager?: () => FileSystemManagerLike
  getSystemInfoSync?: () => { uniPlatform?: string }
  getAppBaseInfo?: () => { uniPlatform?: string }
  env?: {
    CACHE_PATH?: string
    USER_DATA_PATH?: string
  }
  canvasToTempFilePath?: (options: CanvasToTempFileOptions, component?: unknown) => void
}

declare const uni: BarCodeExportUniApi

const WRITE_TIMEOUT = 10000
const READ_TIMEOUT = 5000
const UNLINK_TIMEOUT = 2000

let exportSequence = 0

/** 交付已由 `exportPng` 校验过的 data URL；所有分支在返回前再次校验落盘结果。 */
export async function deliverBarCodePng(dataUrl: string, options: BarCodeDeliverOptions): Promise<DeliveredBarCodePng> {
  const expectedWidth = normalizePixelSize(options.expectedWidth)
  const expectedHeight = normalizePixelSize(options.expectedHeight)
  const base64 = getPngBase64(dataUrl)
  const pngSize = base64 ? readPngBase64Size(base64) : null
  if (!base64 || !pngSize) {
    throw new CanvasAdapterError('export-invalid', '导出结果不是有效的 PNG data URL')
  }
  if (pngSize.width !== expectedWidth || pngSize.height !== expectedHeight) {
    throw new CanvasAdapterError(
      'export-size-mismatch',
      `导出 PNG 尺寸 ${pngSize.width}x${pngSize.height} 与期望 ${expectedWidth}x${expectedHeight} 不一致`
    )
  }

  const isCancelled = options.isCancelled ?? (() => false)
  ensureActive(isCancelled)
  const target = detectCanvasExportTarget()
  if (target === 'data-url') {
    return { value: dataUrl.trim(), cleanup: async () => {} }
  }
  if (target === 'app-file') {
    return deliverCacheFile(base64, expectedWidth, expectedHeight, options, isCancelled)
  }
  if (target === 'weixin-temp-file') {
    return deliverWeixinTempFile(expectedWidth, expectedHeight, options, isCancelled)
  }
  throw new CanvasAdapterError('export-unsupported', unsupportedMessage())
}

/** 仅为测试/诊断暴露的探测转发，保持与公共适配器一致。 */
export function resolveBarCodeExportTarget() {
  return detectCanvasExportTarget()
}

async function deliverCacheFile(
  base64: string,
  expectedWidth: number,
  expectedHeight: number,
  options: BarCodeDeliverOptions,
  isCancelled: () => boolean
): Promise<DeliveredBarCodePng> {
  const api = getUniApi()
  const fs = getFileSystemManager(api)
  const cachePath = readEnv(api, 'CACHE_PATH')
  if (!fs || !cachePath) {
    throw new CanvasAdapterError('export-unsupported', '当前平台缺少可写缓存目录，无法生成 PNG 文件')
  }

  const filePath = joinPath(cachePath, createExportFileName())
  const cleanup = createFileCleanup(fs, filePath)
  try {
    await writeBase64File(fs, filePath, base64)
    ensureActive(isCancelled)

    const byteLength = await readFileSize(fs, filePath)
    if (byteLength <= 0) {
      throw new CanvasAdapterError('export-file-empty', `导出文件为空：${filePath}`)
    }
    const expectedBytes = getBase64ByteLength(base64)
    if (expectedBytes <= 0) {
      throw new CanvasAdapterError('export-invalid', 'PNG base64 字节长度无效')
    }
    if (byteLength !== expectedBytes) {
      throw new CanvasAdapterError('export-file-invalid', `导出文件大小 ${byteLength} 与 PNG ${expectedBytes} 字节不一致：${filePath}`)
    }

    const readBack = await readFileBase64(fs, filePath)
    ensureActive(isCancelled)
    if (!readBack) {
      throw new CanvasAdapterError('export-file-empty', `导出文件读取为空：${filePath}`)
    }
    if (normalizeBase64(readBack) !== normalizeBase64(base64)) {
      throw new CanvasAdapterError('export-file-invalid', `导出文件回读内容与写入 PNG 不一致：${filePath}`)
    }
    const filePng = readPngBase64Size(readBack)
    if (!filePng) {
      throw new CanvasAdapterError('export-file-invalid', `导出文件不是有效的 PNG：${filePath}`)
    }
    if (filePng.width !== expectedWidth || filePng.height !== expectedHeight) {
      throw new CanvasAdapterError(
        'export-size-mismatch',
        `文件 PNG 尺寸 ${filePng.width}x${filePng.height} 与期望 ${expectedWidth}x${expectedHeight} 不一致：${filePath}`
      )
    }
    ensureActive(isCancelled)
    return { value: filePath, cleanup }
  } catch (error) {
    await cleanup()
    throw asExportError(error, 'export-write-failed', '保存 PNG 文件失败')
  }
}

async function deliverWeixinTempFile(
  expectedWidth: number,
  expectedHeight: number,
  options: BarCodeDeliverOptions,
  isCancelled: () => boolean
): Promise<DeliveredBarCodePng> {
  const api = getUniApi()
  const fs = getFileSystemManager(api)
  if (!fs) {
    throw new CanvasAdapterError('export-unsupported', '微信导出缺少文件系统，无法校验临时文件')
  }
  if (!options.canvas) {
    throw new CanvasAdapterError('export-unsupported', '微信临时文件导出需要 Canvas 节点')
  }
  if (typeof api.canvasToTempFilePath !== 'function') {
    throw new CanvasAdapterError('export-unsupported', '当前平台没有 uni.canvasToTempFilePath')
  }

  const cache = options.nodeCache?.canvas === options.canvas ? options.nodeCache : null
  const prefetched = cache?.node ?? (cache?.pending ? await cache.pending : null)
  ensureActive(isCancelled)
  const exportCanvas = prefetched ?? (await resolveExportCanvas(api, options.canvasId, options.component, options.canvas))
  ensureActive(isCancelled)
  if (options.nodeCache) {
    options.nodeCache.canvas = options.canvas
    options.nodeCache.node = exportCanvas
    options.nodeCache.pending = undefined
  }
  const tempFilePath = await callCanvasToTempFilePath(
    api,
    {
      canvas: exportCanvas,
      // 新版 2D Canvas 使用查询取得的节点，不依赖旧 canvas-id。
      x: 0,
      y: 0,
      width: expectedWidth,
      height: expectedHeight,
      destWidth: expectedWidth,
      destHeight: expectedHeight,
      fileType: 'png'
    },
    options.component
  )
  const cleanup = createFileCleanup(fs, tempFilePath)
  try {
    ensureActive(isCancelled)
    const byteLength = await readFileSize(fs, tempFilePath)
    if (byteLength <= 0) {
      throw new CanvasAdapterError('export-file-empty', `微信临时文件为空：${tempFilePath}`)
    }
    const base64 = await readFileBase64(fs, tempFilePath)
    ensureActive(isCancelled)
    if (!base64) {
      throw new CanvasAdapterError('export-file-empty', `微信临时文件读取为空：${tempFilePath}`)
    }
    const pngSize = readPngBase64Size(base64)
    if (!pngSize) {
      throw new CanvasAdapterError('export-file-invalid', `微信临时文件不是有效的 PNG：${tempFilePath}`)
    }
    if (pngSize.width !== expectedWidth || pngSize.height !== expectedHeight) {
      throw new CanvasAdapterError(
        'export-size-mismatch',
        `微信临时 PNG 尺寸 ${pngSize.width}x${pngSize.height} 与期望 ${expectedWidth}x${expectedHeight} 不一致：${tempFilePath}`
      )
    }
    return { value: tempFilePath, cleanup }
  } catch (error) {
    await cleanup()
    throw asExportError(error, 'export-temp-file-failed', '微信临时文件导出失败')
  }
}

function callCanvasToTempFilePath(api: BarCodeExportUniApi, options: CanvasToTempFileOptions, component: unknown): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false
    const finish = (error: CanvasAdapterError | null, path?: string) => {
      if (settled) {
        // 超时后晚到的临时文件也要清掉，避免失败请求留下宿主临时文件。
        if (!error && path) void removeFileQuietly(getFileSystemManager(api), path)
        return
      }
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      if (!path) {
        reject(new CanvasAdapterError('export-file-missing', '微信 canvasToTempFilePath 未返回临时路径'))
        return
      }
      resolve(path)
    }
    const timer = setTimeout(() => {
      finish(new CanvasAdapterError('export-temp-file-failed', '微信 canvasToTempFilePath 超时'))
    }, WRITE_TIMEOUT)

    const invoke = api.canvasToTempFilePath
    if (!invoke) {
      finish(new CanvasAdapterError('export-unsupported', '当前平台没有 uni.canvasToTempFilePath'))
      return
    }
    try {
      invoke(
        {
          ...options,
          success: (result) => finish(null, result?.tempFilePath || result?.filePath || ''),
          fail: (error) => finish(new CanvasAdapterError('export-temp-file-failed', error?.errMsg || '微信 canvasToTempFilePath 失败', error))
        },
        component
      )
    } catch (cause) {
      finish(new CanvasAdapterError('export-temp-file-failed', '微信 canvasToTempFilePath 调用失败', cause))
    }
  })
}

function writeBase64File(fs: FileSystemManagerLike, filePath: string, base64: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false
    const finish = (error: CanvasAdapterError | null) => {
      if (settled) {
        if (!error) void removeFileQuietly(fs, filePath)
        return
      }
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      if (error) reject(error)
      else resolve()
    }
    const timer = setTimeout(() => {
      finish(new CanvasAdapterError('export-write-failed', `写入 PNG 超时：${filePath}`))
    }, WRITE_TIMEOUT)

    try {
      fs.writeFile({
        filePath,
        data: base64,
        encoding: 'base64',
        success: () => finish(null),
        fail: (error) => finish(new CanvasAdapterError('export-write-failed', `写入 PNG 失败：${error?.errMsg || filePath}`, error))
      })
    } catch (cause) {
      finish(new CanvasAdapterError('export-write-failed', `写入 PNG 失败：${filePath}`, cause))
    }
  })
}

function readFileSize(fs: FileSystemManagerLike, filePath: string): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    let settled = false
    const finish = (error: CanvasAdapterError | null, size?: number) => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      if (error) reject(error)
      else resolve(size ?? 0)
    }
    const timer = setTimeout(() => {
      finish(new CanvasAdapterError('export-file-invalid', `读取文件信息超时：${filePath}`))
    }, READ_TIMEOUT)

    try {
      fs.getFileInfo({
        filePath,
        success: (result) => finish(null, typeof result?.size === 'number' ? result.size : 0),
        fail: (error) => finish(new CanvasAdapterError('export-file-missing', `导出文件不存在：${filePath}`, error))
      })
    } catch (cause) {
      finish(new CanvasAdapterError('export-file-missing', `无法读取导出文件：${filePath}`, cause))
    }
  })
}

function readFileBase64(fs: FileSystemManagerLike, filePath: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false
    const finish = (error: CanvasAdapterError | null, value?: string) => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      if (error) reject(error)
      else resolve(value ?? '')
    }
    const timer = setTimeout(() => {
      finish(new CanvasAdapterError('export-file-invalid', `读取 PNG 文件超时：${filePath}`))
    }, READ_TIMEOUT)

    try {
      fs.readFile({
        filePath,
        encoding: 'base64',
        success: (result) => {
          try {
            const data = result?.data
            if (typeof data === 'string') {
              finish(null, normalizeBase64(data))
              return
            }
            if (data != null) {
              finish(null, normalizeBase64(encodeBase64(new Uint8Array(data))))
              return
            }
            finish(new CanvasAdapterError('export-file-empty', `导出文件内容为空：${filePath}`))
          } catch (cause) {
            finish(new CanvasAdapterError('export-file-invalid', `无法解析导出文件内容：${filePath}`, cause))
          }
        },
        fail: (error) => finish(new CanvasAdapterError('export-file-missing', `读取导出文件失败：${filePath}`, error))
      })
    } catch (cause) {
      finish(new CanvasAdapterError('export-file-missing', `读取导出文件失败：${filePath}`, cause))
    }
  })
}

function createFileCleanup(fs: FileSystemManagerLike, filePath: string): () => Promise<void> {
  let cleaned = false
  return async () => {
    if (cleaned) return
    cleaned = true
    await removeFileQuietly(fs, filePath)
  }
}

function removeFileQuietly(fs: FileSystemManagerLike | null, filePath: string): Promise<void> {
  if (!fs || !filePath) return Promise.resolve()
  return new Promise<void>((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(finish, UNLINK_TIMEOUT)
    try {
      fs.unlink({
        filePath,
        success: finish,
        fail: finish
      })
    } catch {
      clearTimeout(timer)
      finish()
    }
  })
}

function getUniApi(): BarCodeExportUniApi {
  return uni as unknown as BarCodeExportUniApi
}

function getFileSystemManager(api: BarCodeExportUniApi): FileSystemManagerLike | null {
  try {
    return typeof api.getFileSystemManager === 'function' ? api.getFileSystemManager() ?? null : null
  } catch {
    return null
  }
}

function readEnv(api: BarCodeExportUniApi, key: 'CACHE_PATH' | 'USER_DATA_PATH'): string {
  try {
    const value = api.env?.[key]
    return typeof value === 'string' ? value : ''
  } catch {
    return ''
  }
}

function createExportFileName() {
  exportSequence += 1
  const random = Math.random().toString(36).slice(2, 8)
  return `wd-bar-code-${Date.now().toString(36)}-${exportSequence}-${random}.png`
}

function joinPath(directory: string, fileName: string) {
  return `${directory.replace(/\/+$/, '')}/${fileName}`
}

function normalizePixelSize(value: number) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new CanvasAdapterError('export-invalid', `无效的导出尺寸：${String(value)}`)
  }
  return Math.max(1, Math.round(value))
}

function ensureActive(isCancelled: () => boolean) {
  if (isCancelled()) {
    throw new CanvasAdapterError('export-cancelled', '导出已取消')
  }
}

function asExportError(error: unknown, code: 'export-write-failed' | 'export-temp-file-failed', message: string) {
  return error instanceof CanvasAdapterError ? error : new CanvasAdapterError(code, message, error)
}

function unsupportedMessage() {
  return '当前平台缺少 PNG 导出能力：Web 使用 Data URL，App 写缓存文件，微信使用临时文件；不会用 Data URL 冒充本地路径'
}

/** 微信导出要求 selector query 返回的 Canvas 节点，不能以 2D context.canvas 代替。 */
function resolveExportCanvas(api: BarCodeExportUniApi, id: string | undefined, component: unknown, fallback: unknown): Promise<unknown> {
  if (!api.createSelectorQuery || !id) return Promise.resolve(fallback)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new CanvasAdapterError('export-temp-file-failed', '获取导出 Canvas 节点超时')), 1000)
    try {
      const query = api.createSelectorQuery!()
      const scoped = component ? query.in(component) : query
      scoped.select(`#${id}`).fields({ node: true }, (result) => {
        clearTimeout(timer)
        if (result?.node) resolve(result.node)
        else reject(new CanvasAdapterError('export-temp-file-failed', '导出 Canvas 节点不存在'))
      })
      scoped.exec()
    } catch (error) {
      clearTimeout(timer)
      reject(error)
    }
  })
}

// #ifdef MP-WEIXIN
/** 与首次绘制并行预取；预取失败由正式导出路径重试，不产生未处理的拒绝。 */
export function prefetchBarCodeExportNode(canvas: unknown, canvasId: string, component: unknown): Promise<unknown> {
  return resolveExportCanvas(getUniApi(), canvasId, component, canvas).catch(() => null)
}
// #endif

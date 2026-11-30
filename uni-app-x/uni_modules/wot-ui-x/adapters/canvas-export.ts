/**
 * Canvas PNG 导出交付适配器（内部实现，不从模块 index 导出）。
 *
 * 目标：在保留 `CanvasContext.toDataURL()` 绘制结果的前提下，把已校验的
 * PNG 交付成目标平台可消费的结果：
 * - Web：返回可直接显示的 PNG data URL（旧版 H5 `canvasToTempFilePath`
 *   的 `tempFilePath` 实际就是 base64，官方文档亦注明）。
 * - App（Android / iOS / HarmonyOS）：写入 `uni.env.CACHE_PATH`，返回本地
 *   文件路径；写入后再读回校验文件大小、PNG 签名/IHDR 与像素尺寸。
 * - 微信小程序：调用 `uni.canvasToTempFilePath` 生成宿主临时文件，再读回
 *   校验，返回临时文件路径。
 * - 支付宝小程序：从当前 2D 节点整幅导出，回读宿主临时文件。
 * - 其他缺少文件能力且不是 Web 的平台：明确 reject，不拿 data URL 冒充路径。
 *
 * 依据（HBuilder V Alpha 5.33.2026102115-alpha 本地类型与官方文档）：
 * - `CanvasContext.toDataURL()`：Web 4.25 / 微信 4.41 / Android 4.25 /
 *   iOS 4.25 / HarmonyOS 4.61。
 * - `uni.getFileSystemManager()`：Web x / 微信 4.41 / Android 3.9.0 /
 *   iOS 4.11 / HarmonyOS 4.61。
 * - `uni.env.CACHE_PATH`：Web x / 微信 x / Android 3.99 / iOS 4.11 /
 *   HarmonyOS 4.61；微信的 `USER_DATA_PATH` 虽可用，但不是宿主临时文件，
 *   因此微信分支使用官方临时文件 API。
 * - `FileSystemManager.writeFile/readFile/getFileInfo/unlink` 的 base64
 *   能力：微信 4.41 / Android 3.9.0 / iOS 4.11 / HarmonyOS 4.61（Web x）。
 * - `uni.canvasToTempFilePath`：Web 4.0 / 微信 4.41 / 支付宝 5.31 / App x /
 *   HarmonyOS x。
 *
 * 不引用 Node fs/Buffer，不使用 plus，不依赖项目外插件。
 */

import {
  CanvasAdapterError,
  encodeBase64,
  getBase64ByteLength,
  getPngBase64,
  normalizeBase64,
  readPngBase64Size,
  type CanvasElementLike
} from './canvas'

export type CanvasExportTarget = 'data-url' | 'app-file' | 'weixin-temp-file' | 'alipay-temp-file' | 'unsupported'

export interface CanvasExportInfo {
  kind: 'data-url' | 'file'
  width?: number
  height?: number
  byteLength?: number
}

export interface CanvasExportOptions {
  /** 微信临时文件导出需要真实 canvas 节点；其他分支可省略。 */
  canvas?: CanvasElementLike | null
  /** canvasToTempFilePath 的 canvas 标识。 */
  canvasId?: string
  /** 实例持有的真实节点缓存；画布释放时清空并更换缓存对象。 */
  nodeCache?: { canvas: unknown; node: unknown }
  /** 微信自定义组件实例；用于在组件内查找 canvas。 */
  component?: unknown
  /** `exportPng` 已校验的物理像素边长。 */
  expectedPixelSize: number
  /** 卸载/重建或调用方取消后，交付过程不得再返回成功。 */
  isCancelled?: () => boolean
  /** 仅测试与内部平台探测使用；生产调用不传，由 detectCanvasExportTarget 决定。 */
  target?: CanvasExportTarget
}

export interface DeliveredCanvasExport {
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

interface TempFileResult {
  tempFilePath?: string
  filePath?: string
  apFilePath?: string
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
  quality?: number
  success?: (result: TempFileResult) => void
  fail?: (error: FileSystemFail) => void
  complete?: () => void
}

interface ExportCanvasQuery {
  in: (component: unknown) => ExportCanvasQuery
  select: (selector: string) => { fields: (options: { node: boolean }, callback: (result: { node?: unknown } | null) => void) => void }
  exec: () => void
}

interface CanvasExportUniApi {
  createSelectorQuery?: () => ExportCanvasQuery
  getFileSystemManager?: () => FileSystemManagerLike
  getSystemInfoSync?: () => { uniPlatform?: string }
  getAppBaseInfo?: (options?: { filter: string[] }) => { uniPlatform?: string }
  env?: {
    CACHE_PATH?: string
    USER_DATA_PATH?: string
  }
  canvasToTempFilePath?: (options: CanvasToTempFileOptions, component?: unknown) => void
}

const WRITE_TIMEOUT = 10000
const READ_TIMEOUT = 5000
const UNLINK_TIMEOUT = 2000

let exportSequence = 0

/**
 * 探测当前运行时可交付的导出种类。
 * Web 的 `getFileSystemManager` 为 x，因此没有文件系统时回退 data URL；
 * 微信虽然 `CACHE_PATH` 为 x，但有文件系统与 `canvasToTempFilePath`。
 */
export function detectCanvasExportTarget(): CanvasExportTarget {
  const api = getUniApi()
  const platform = getRuntimePlatform(api)
  if (platform === 'web' || platform === 'h5') return 'data-url'
  // #ifdef MP-ALIPAY
  if (platform === 'mp-alipay' || !platform) return 'alipay-temp-file'
  // #endif
  if (platform === 'mp-weixin') {
    return canDeliverWeixinTempFile(api) ? 'weixin-temp-file' : 'unsupported'
  }
  if (platform === 'app' || platform === 'app-android' || platform === 'app-ios' || platform === 'app-harmony') {
    return canWriteAppCacheFile(api) ? 'app-file' : 'unsupported'
  }
  if (platform !== '') {
    // 其余小程序在 x 下没有可用的文件系统组合；不拿 data URL 冒充路径。
    return 'unsupported'
  }

  // 测试或运行时拿不到 uniPlatform 时，按能力回退；
  // 实际构建仍由 isWeixinBuild / allowsDataUrlFallback 的条件编译兜底。
  const fs = getFileSystemManager(api)
  if (fs) {
    if (readEnv(api, 'CACHE_PATH')) return 'app-file'
    if (isWeixinBuild() && canDeliverWeixinTempFile(api)) return 'weixin-temp-file'
    return 'unsupported'
  }
  return allowsDataUrlFallback() ? 'data-url' : 'unsupported'
}

/**
 * 交付已经过 `CanvasSurface.exportPng` 校验的 data URL。
 * 所有写盘/临时文件分支都会在返回前重新读取文件，校验存在性、大小、
 * PNG 签名/IHDR 与像素尺寸；取消或校验失败时只清理本次创建的文件。
 */
export async function deliverCanvasPng(dataUrl: string, options: CanvasExportOptions): Promise<DeliveredCanvasExport> {
  const expected = normalizePixelSize(options.expectedPixelSize)
  const base64 = getPngBase64(dataUrl)
  const pngSize = base64 ? readPngBase64Size(base64) : null
  if (!base64 || !pngSize) {
    throw new CanvasAdapterError('export-invalid', '导出结果不是有效的 PNG data URL')
  }
  if (pngSize.width !== expected || pngSize.height !== expected) {
    throw new CanvasAdapterError('export-size-mismatch', `导出 PNG 尺寸 ${pngSize.width}x${pngSize.height} 与期望 ${expected}x${expected} 不一致`)
  }

  const isCancelled = options.isCancelled ?? (() => false)
  ensureActive(isCancelled)
  const target = options.target ?? detectCanvasExportTarget()
  if (target === 'data-url') {
    return { value: dataUrl.trim(), cleanup: async () => {} }
  }
  if (target === 'app-file') {
    return deliverCacheFile(base64, expected, options, isCancelled)
  }
  if (target === 'weixin-temp-file') {
    return deliverWeixinTempFile(expected, options, isCancelled)
  }
  throw new CanvasAdapterError('export-unsupported', unsupportedMessage())
}

// #ifdef MP-ALIPAY
interface AlipayCanvasNode {
  toTempFilePath?: (options: CanvasToTempFileOptions) => Promise<TempFileResult> | void
}

interface AlipayCanvasQuery {
  select: (selector: string) => AlipayCanvasQuery
  fields: (options: { node: boolean }) => AlipayCanvasQuery
  exec: (callback: (results: Array<{ node?: AlipayCanvasNode } | null>) => void) => void
}

declare const my: { createSelectorQuery: () => AlipayCanvasQuery }

/** SDK 的 context.canvas 可能是绘图元素，宿主文件 API 在 selector 返回的 2D 节点上。 */
async function getAlipayCanvasNode(canvas: unknown, id: string): Promise<AlipayCanvasNode | undefined> {
  const element = canvas as AlipayCanvasNode
  if (typeof element?.toTempFilePath === 'function') return element
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new CanvasAdapterError('timeout', `获取支付宝画布超时：${id}`)), READ_TIMEOUT)
    try {
      my.createSelectorQuery()
        .select(`#${id}`)
        .fields({ node: true })
        .exec((results) => {
          clearTimeout(timer)
          resolve(results?.[0]?.node)
        })
    } catch (error) {
      clearTimeout(timer)
      reject(error)
    }
  })
}

/** 从当前 2D 画布整幅导出，不对源区域再次应用 DPR。交付前回读临时文件。 */
export async function deliverAlipayCanvasFile<T>(
  canvas: unknown,
  canvasId: string,
  options: { destWidth: number; destHeight: number; fileType: 'png' | 'jpg'; quality?: number },
  isCancelled: () => boolean,
  validate: (base64: string) => T
): Promise<DeliveredCanvasExport & { info: T }> {
  const api = getUniApi()
  const fs = getFileSystemManager(api)
  if (!fs) throw new CanvasAdapterError('export-unsupported', '支付宝文件系统不可用')
  ensureActive(isCancelled)
  let path: string
  try {
    const node = await getAlipayCanvasNode(canvas, canvasId)
    ensureActive(isCancelled)
    if (typeof node?.toTempFilePath !== 'function') throw new CanvasAdapterError('export-unsupported', '支付宝画布节点缺少 toTempFilePath')
    path = await callCanvasToTempFilePath(api, options, undefined, (args) => {
      const pending = node.toTempFilePath!(args)
      pending?.then(args.success, args.fail)
    })
  } catch (error) {
    ensureActive(isCancelled)
    // 部分宿主只提供按 id 的导出桥接。SDK 5.37 在支付宝会归一化 apFilePath。
    if (!api.canvasToTempFilePath) throw error
    path = await callCanvasToTempFilePath(api, { canvasId, ...options }, undefined)
  }
  const cleanup = createFileCleanup(fs, path)
  try {
    ensureActive(isCancelled)
    const data = await readFileBase64(fs, path)
    const size = await readFileSize(fs, path)
    if (!size || getBase64ByteLength(data) !== size) throw new CanvasAdapterError('export-file-invalid', '支付宝导出文件回读字节数不一致')
    const info = validate(data)
    ensureActive(isCancelled)
    return { value: path, cleanup, info }
  } catch (error) {
    await cleanup()
    throw error
  }
}

/** 支付宝 CanvasImage 不支持直接加载部分本地路径，用原文件字节构造图片源。 */
export async function resolveAlipayCanvasImageSource(src: string): Promise<string> {
  if (/^data:/i.test(src) || (/^https?:\/\//i.test(src) && !/^https?:\/\/(resource|usr)\//i.test(src))) return src
  const fs = getFileSystemManager(getUniApi())
  if (!src || !fs) return src
  try {
    const data = await readFileBase64(fs, src)
    let type = ''
    if (data.startsWith('iVBORw0KGgo')) type = 'png'
    else if (data.startsWith('/9j/')) type = 'jpeg'
    else if (data.startsWith('R0lGOD')) type = 'gif'
    else if (data.startsWith('UklGR') && data.slice(12, 16) === 'RUJQ') type = 'webp'
    if (type) return `data:image/${type};base64,${data.padEnd(Math.ceil(data.length / 4) * 4, '=')}`
  } catch {
    // 宿主可直接识别的资源 URI 可能无法通过文件系统读取。
  }
  return src
}

export function deliverAlipayCanvasPng(canvas: CanvasElementLike, id: string, width: number, height: number, isCancelled: () => boolean) {
  return deliverAlipayCanvasFile(canvas, id, { destWidth: width, destHeight: height, fileType: 'png' }, isCancelled, (data) => {
    const size = readPngBase64Size(data)
    if (!size) throw new CanvasAdapterError('export-invalid', '支付宝临时文件不是 PNG')
    if (size.width !== width || size.height !== height) {
      throw new CanvasAdapterError('export-size-mismatch', `导出 PNG 尺寸 ${size.width}x${size.height} 与期望 ${width}x${height} 不一致`)
    }
    return size
  })
}
// #endif

/** 只读检查导出结果：Demo 用它展示返回种类、PNG 尺寸与字节数。 */
export async function inspectCanvasExport(value: string): Promise<CanvasExportInfo> {
  const normalized = value.trim()
  if (normalized.startsWith('data:image/')) {
    const base64 = getPngBase64(normalized)
    const size = base64 ? readPngBase64Size(base64) : null
    if (!base64 || !size) {
      throw new CanvasAdapterError('export-invalid', '导出结果不是有效的 PNG data URL')
    }
    return { kind: 'data-url', width: size.width, height: size.height, byteLength: getBase64ByteLength(base64) }
  }

  const api = getUniApi()
  const fs = getFileSystemManager(api)
  if (!fs) {
    throw new CanvasAdapterError('export-unsupported', '当前平台无法读取本地导出文件')
  }
  const byteLength = await readFileSize(fs, normalized)
  if (byteLength <= 0) {
    throw new CanvasAdapterError('export-file-empty', `导出文件为空：${normalized}`)
  }
  const base64 = await readFileBase64(fs, normalized)
  const size = base64 ? readPngBase64Size(base64) : null
  if (!size) {
    throw new CanvasAdapterError('export-file-invalid', `导出文件不是有效的 PNG：${normalized}`)
  }
  return { kind: 'file', width: size.width, height: size.height, byteLength }
}

async function deliverCacheFile(
  base64: string,
  expected: number,
  options: CanvasExportOptions,
  isCancelled: () => boolean
): Promise<DeliveredCanvasExport> {
  const api = getUniApi()
  const fs = getFileSystemManager(api)
  const cachePath = readEnv(api, 'CACHE_PATH')
  if (!fs || !cachePath) {
    throw new CanvasAdapterError('export-unsupported', '当前平台缺少可写缓存目录，无法生成 PNG 文件')
  }

  const filePath = joinPath(cachePath, createExportFileName())
  const cleanup = createFileCleanup(fs, filePath)
  // 文件名由时间、进程内序号和随机数组成；写入抛错/取消/校验失败时都只删除这个精确路径。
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
    if (filePng.width !== expected || filePng.height !== expected) {
      throw new CanvasAdapterError(
        'export-size-mismatch',
        `文件 PNG 尺寸 ${filePng.width}x${filePng.height} 与期望 ${expected}x${expected} 不一致：${filePath}`
      )
    }
    ensureActive(isCancelled)
    return { value: filePath, cleanup }
  } catch (error) {
    await cleanup()
    throw asExportError(error, 'export-write-failed', '保存 PNG 文件失败')
  }
}

async function deliverWeixinTempFile(expected: number, options: CanvasExportOptions, isCancelled: () => boolean): Promise<DeliveredCanvasExport> {
  let delivered: DeliveredCanvasExport | null = null
  // #ifdef MP-WEIXIN
  delivered = await createWeixinTempFile(expected, options, isCancelled)
  // #endif
  if (delivered) return delivered
  throw new CanvasAdapterError('export-unsupported', '当前平台没有canvasToTempFilePath 临时文件导出能力')
}

// #ifdef MP-WEIXIN
async function createWeixinTempFile(expected: number, options: CanvasExportOptions, isCancelled: () => boolean): Promise<DeliveredCanvasExport> {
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

  const cachedNode = options.nodeCache?.canvas === options.canvas ? options.nodeCache?.node : null
  const exportCanvas = cachedNode ?? (await resolveExportCanvas(api, options.canvasId, options.component, options.canvas))
  ensureActive(isCancelled)
  if (options.nodeCache) {
    options.nodeCache.canvas = options.canvas
    options.nodeCache.node = exportCanvas
  }
  const tempFilePath = await callCanvasToTempFilePath(
    api,
    {
      canvas: exportCanvas,
      x: 0,
      y: 0,
      width: expected,
      height: expected,
      destWidth: expected,
      destHeight: expected,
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
    if (pngSize.width !== expected || pngSize.height !== expected) {
      throw new CanvasAdapterError(
        'export-size-mismatch',
        `微信临时 PNG 尺寸 ${pngSize.width}x${pngSize.height} 与期望 ${expected}x${expected} 不一致：${tempFilePath}`
      )
    }
    return { value: tempFilePath, cleanup }
  } catch (error) {
    await cleanup()
    throw asExportError(error, 'export-temp-file-failed', '微信临时文件导出失败')
  }
}
// #endif

/** 微信 2D 导出需要查询取得的节点，context.canvas 不一定是宿主接受的 Canvas 对象。 */
function resolveExportCanvas(api: CanvasExportUniApi, id: string | undefined, component: unknown, fallback: unknown): Promise<unknown> {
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

function callCanvasToTempFilePath(
  api: CanvasExportUniApi,
  options: CanvasToTempFileOptions,
  component: unknown,
  invoke = api.canvasToTempFilePath
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false
    let timedOut = false
    const finish = (error: CanvasAdapterError | null, path?: string) => {
      if (settled) {
        // 超时后晚到的临时文件也要清掉，避免失败请求留下宿主临时文件。
        if (timedOut && !error && path) void removeFileQuietly(getFileSystemManager(api), path)
        return
      }
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      if (!path) {
        reject(new CanvasAdapterError('export-file-missing', 'canvasToTempFilePath 未返回临时路径'))
        return
      }
      resolve(path)
    }
    const timer = setTimeout(() => {
      timedOut = true
      finish(new CanvasAdapterError('export-temp-file-failed', 'canvasToTempFilePath 超时'))
    }, WRITE_TIMEOUT)

    if (!invoke) {
      finish(new CanvasAdapterError('export-unsupported', '当前平台没有 uni.canvasToTempFilePath'))
      return
    }
    try {
      invoke(
        {
          ...options,
          success: (result) => finish(null, result?.tempFilePath || result?.filePath || result?.apFilePath || ''),
          fail: (error) => finish(new CanvasAdapterError('export-temp-file-failed', error?.errMsg || 'canvasToTempFilePath 失败', error))
        },
        component
      )
    } catch (cause) {
      finish(new CanvasAdapterError('export-temp-file-failed', 'canvasToTempFilePath 调用失败', cause))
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
      if (timer !== undefined) clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(finish, UNLINK_TIMEOUT)
    try {
      fs.unlink({ filePath, success: finish, fail: finish })
    } catch {
      finish()
    }
  })
}

function getUniApi(): CanvasExportUniApi {
  return uni as unknown as CanvasExportUniApi
}

function getRuntimePlatform(api: CanvasExportUniApi): string {
  // #ifdef APP-HARMONY
  // 导出只需要运行平台，避免每次同步查询窗口和设备等完整信息。
  const appPlatform = callSafely(() => api.getAppBaseInfo?.({ filter: ['uniPlatform'] }))?.uniPlatform
  if (typeof appPlatform === 'string' && appPlatform.length > 0) return appPlatform
  // #endif
  const info = callSafely(() => api.getSystemInfoSync?.()) ?? callSafely(() => api.getAppBaseInfo?.())
  const platform = info?.uniPlatform
  return typeof platform === 'string' ? platform : ''
}

function canWriteAppCacheFile(api: CanvasExportUniApi): boolean {
  return Boolean(getFileSystemManager(api) && readEnv(api, 'CACHE_PATH'))
}

function canDeliverWeixinTempFile(api: CanvasExportUniApi): boolean {
  return Boolean(getFileSystemManager(api) && typeof api.canvasToTempFilePath === 'function')
}

function callSafely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}

function getFileSystemManager(api: CanvasExportUniApi): FileSystemManagerLike | null {
  try {
    const fs = api.getFileSystemManager?.()
    return fs && typeof fs.writeFile === 'function' ? fs : null
  } catch {
    return null
  }
}

function readEnv(api: CanvasExportUniApi, key: 'CACHE_PATH' | 'USER_DATA_PATH'): string {
  try {
    return key === 'CACHE_PATH' ? api.env?.CACHE_PATH ?? '' : api.env?.USER_DATA_PATH ?? ''
  } catch {
    return ''
  }
}

function isWeixinBuild(): boolean {
  let weixin = false
  // #ifdef MP-WEIXIN
  weixin = true
  // #endif
  return weixin
}

function allowsDataUrlFallback(): boolean {
  let web = false
  // #ifdef WEB
  web = true
  // #endif
  return web
}

function normalizePixelSize(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new CanvasAdapterError('export-size-mismatch', `无效的期望 PNG 像素尺寸：${String(value)}`)
  }
  return Math.max(1, Math.round(value))
}

function ensureActive(isCancelled: () => boolean) {
  if (isCancelled()) {
    throw new CanvasAdapterError('export-cancelled', '导出已取消')
  }
}

function asExportError(error: unknown, fallbackCode: 'export-write-failed' | 'export-temp-file-failed', fallbackMessage: string): CanvasAdapterError {
  if (error instanceof CanvasAdapterError) return error
  const message = error instanceof Error ? error.message : String(error)
  return new CanvasAdapterError(fallbackCode, `${fallbackMessage}：${message}`, error)
}

function unsupportedMessage(): string {
  return '当前平台缺少 PNG 文件导出能力：需要可写缓存目录（App）或 canvasToTempFilePath（微信）；Web 应回退 data URL'
}

function joinPath(directory: string, fileName: string): string {
  return `${directory.replace(/\/+$/, '')}/${fileName}`
}

function createExportFileName(): string {
  exportSequence += 1
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).slice(2, 10) || '0'
  return `wot-qr-code-${timestamp}-${exportSequence}-${random}.png`
}

/**
 * wd-img-cropper 的图片编码、校验与交付。
 *
 * 旧版统一走 `uni.canvasToTempFilePath({ fileType, quality, width, destWidth })`：
 * - x 的该 API 只覆盖 Web 4.0 / 微信 4.41，App 为 x（官方兼容表），因此分三条真实路径：
 *   Web 返回 PNG/JPEG data URL；App 用 `element.toDataURL(type, quality)` 后写入
 *   `uni.env.CACHE_PATH`（Android 原生 Canvas 忽略 `image/jpeg` MIME 时，先导出铺白底的
 *   PNG 写入缓存，再通过 `uni.compressImage` 转码为真实 JPEG 并清理中间 PNG）；
 *   微信继续用 `uni.canvasToTempFilePath`（支持 fileType/quality）。
 * - 交付前解析真实字节：PNG 校验签名 + IHDR，JPEG 校验 SOI + SOF；格式与请求不一致
 *   直接失败，绝不把 PNG 改扩展名冒充 JPEG。
 * - 尺寸按“裁剪框逻辑尺寸 × exportScale”核对；App 位图由布局 × DPR 决定，允许 2%/2px
 *   的平台取整差异，但能识别出被 DPR 二次放大（比例仍对、尺寸成倍）的情况。
 * - 质量值原样交给平台（PNG 忽略）；`normalizeQuality` 按官方说明把越界值当作 1。
 * - 交付成功后不删除文件（调用方还要预览）；只有失败/取消时清理本次创建的文件。
 *
 * base64/PNG/JPEG 解析均为本地实现，不引用 `wd-signature` 或共享 `adapters` 的内部 helper。
 */

import { resolveExportPixels, type CutRect, type Size } from './geometry'

export type ImgCropperFileType = 'png' | 'jpg'

export type ImgCropperExportErrorCode =
  | 'invalid-cut'
  | 'image-not-ready'
  | 'invalid-data-url'
  | 'invalid-image'
  | 'empty-image'
  | 'format-mismatch'
  | 'size-mismatch'
  | 'unsupported'
  | 'write-failed'
  | 'read-failed'
  | 'file-empty'
  | 'file-invalid'
  | 'temp-file-failed'
  | 'cancelled'

/** 导出链路明确错误；调用方据此 emit error，不返回假路径。 */
export class ImgCropperExportError extends Error {
  readonly code: ImgCropperExportErrorCode
  readonly cause?: unknown

  constructor(code: ImgCropperExportErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'ImgCropperExportError'
    this.code = code
    this.cause = cause
  }
}

export type ImgCropperExportTarget = 'data-url' | 'app-file' | 'weixin-temp-file' | 'alipay-temp-file' | 'unsupported'

/** 解析出的真实图片信息。 */
export interface ImgCropperImageInfo {
  type: 'png' | 'jpeg'
  width: number
  height: number
  byteLength: number
}

export interface ImgCropperExpectedImage {
  type: ImgCropperFileType
  /** 期望像素尺寸（逻辑裁剪框 × exportScale）。 */
  width: number
  height: number
}

export interface ImgCropperDeliveredImage {
  /** Web 为 data URL；App/微信为本地图片路径。 */
  value: string
  /** 实际交付文件的真实信息；confirm 的 width/height 取这里的值。 */
  info: ImgCropperImageInfo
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

export interface ImgCropperFileSystem {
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
  quality?: number
  success?: (result: { tempFilePath?: string; filePath?: string; errMsg?: string }) => void
  fail?: (error: FileSystemFail) => void
}

interface CompressImageOptions {
  src: string
  quality?: number
  compressedWidth?: number
  compressedHeight?: number
  success?: (result: { tempFilePath?: string }) => void
  fail?: (error: FileSystemFail) => void
}

interface ExportCanvasQuery {
  in: (component: unknown) => ExportCanvasQuery
  select: (selector: string) => {
    fields: (options: { node: boolean }, callback: (result: { node?: unknown } | null) => void) => void
  }
  exec: () => void
}

interface ImgCropperExportUniApi {
  createSelectorQuery?: () => ExportCanvasQuery
  getFileSystemManager?: () => ImgCropperFileSystem
  getSystemInfoSync?: () => { uniPlatform?: string } | undefined
  getAppBaseInfo?: () => { uniPlatform?: string } | undefined
  env?: {
    CACHE_PATH?: string
    USER_DATA_PATH?: string
  }
  canvasToTempFilePath?: (options: CanvasToTempFileOptions, component?: unknown) => void
  compressImage?: (options: CompressImageOptions) => void
}

const WRITE_TIMEOUT = 10000
const READ_TIMEOUT = 5000
const TEMP_FILE_TIMEOUT = 10000
const UNLINK_TIMEOUT = 2000
/** 允许 App 位图取整差异：2% 或 2px，取较大者。 */
const SIZE_TOLERANCE_RATIO = 0.02
const SIZE_TOLERANCE_PIXELS = 2

let exportSequence = 0

/** 归一化文件类型：`jpeg` 等价于 `jpg`；未知值回退 `png`（旧版默认）。 */
export function normalizeFileType(value: unknown): ImgCropperFileType {
  if (value === 'jpg' || value === 'jpeg') return 'jpg'
  return 'png'
}

/** 导出 MIME；`jpg` 对应 image/jpeg。 */
export function resolveMimeType(fileType: ImgCropperFileType): string {
  return fileType === 'jpg' ? 'image/jpeg' : 'image/png'
}

/** 质量归一化：非有限值或越界按官方说明当作 1；PNG 会忽略该值。 */
export function normalizeQuality(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1
  return value > 0 && value <= 1 ? value : 1
}

/** 期望交付尺寸；`exportScale` 非法时回退 1（与几何层一致）。 */
export function resolveExpectedImage(cut: CutRect, exportScale: unknown, fileType: ImgCropperFileType): ImgCropperExpectedImage {
  const pixels = resolveExportPixels(cut, exportScale)
  return { type: fileType, width: pixels.width, height: pixels.height }
}

/** 图片格式与像素尺寸的兜底校验；不合法直接抛错。 */
export function assertImageInfo(info: ImgCropperImageInfo | null, expected: ImgCropperExpectedImage): ImgCropperImageInfo {
  if (!info) throw new ImgCropperExportError('invalid-image', '导出图片无法解析')
  if (info.byteLength <= 0) throw new ImgCropperExportError('empty-image', '导出图片为空')
  const expectedType = expected.type === 'jpg' ? 'jpeg' : 'png'
  if (info.type !== expectedType) {
    throw new ImgCropperExportError('format-mismatch', `期望 ${expectedType}，实际 ${info.type}；不把 PNG 改扩展名冒充 JPEG`)
  }
  assertPixelSize(info, expected)
  return info
}

/** 像素尺寸校验：允许平台取整，拒绝成倍放大/缩小的假成功。 */
export function assertPixelSize(actual: Size, expected: Size) {
  if (!(actual.width > 0 && actual.height > 0)) {
    throw new ImgCropperExportError('invalid-image', `导出尺寸无效：${actual.width}x${actual.height}`)
  }
  const expectedRatio = expected.width / expected.height
  const actualRatio = actual.width / actual.height
  if (Math.abs(actualRatio - expectedRatio) > 0.02) {
    throw new ImgCropperExportError('size-mismatch', `导出比例 ${actualRatio.toFixed(4)} 与期望 ${expectedRatio.toFixed(4)} 不一致`)
  }
  const allowedWidth = Math.max(SIZE_TOLERANCE_PIXELS, expected.width * SIZE_TOLERANCE_RATIO)
  const allowedHeight = Math.max(SIZE_TOLERANCE_PIXELS, expected.height * SIZE_TOLERANCE_RATIO)
  if (Math.abs(actual.width - expected.width) > allowedWidth || Math.abs(actual.height - expected.height) > allowedHeight) {
    throw new ImgCropperExportError(
      'size-mismatch',
      `导出尺寸 ${actual.width}x${actual.height} 与期望 ${expected.width}x${expected.height} 不一致（疑似重复乘 DPR 或漏乘 exportScale）`
    )
  }
}

/** 从 data URL 取出 MIME 与 base64；不是 PNG/JPEG data URL 时返回 null。 */
export function parseImageDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  if (typeof dataUrl !== 'string') return null
  const match = dataUrl.trim().match(/^data:(image\/png|image\/jpeg);base64,([A-Za-z0-9+/=\s]+)$/i)
  if (!match) return null
  const base64 = match[2].replace(/\s/g, '')
  return base64 ? { mime: match[1].toLowerCase(), base64 } : null
}

/** 解析 base64 图片的真实类型、像素尺寸与字节数；不合法返回 null。 */
export function readImageInfo(base64: string): ImgCropperImageInfo | null {
  const clean = normalizeBase64(base64)
  if (!clean) return null
  const bytes = decodeBase64(clean)
  if (!bytes || bytes.length < 12) return null
  const byteLength = bytes.length

  if (isPng(bytes)) {
    const width = readUint32(bytes, 16)
    const height = readUint32(bytes, 20)
    if (!(width > 0 && height > 0)) return null
    return { type: 'png', width, height, byteLength }
  }

  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    const size = readJpegSize(bytes)
    if (!size) return null
    return { type: 'jpeg', width: size.width, height: size.height, byteLength }
  }

  return null
}

/** 解析 data URL 图片信息；解析失败明确抛错。 */
export function readDataUrlInfo(dataUrl: string): ImgCropperImageInfo {
  const parsed = parseImageDataUrl(dataUrl)
  if (!parsed) throw new ImgCropperExportError('invalid-data-url', '导出结果不是有效的 PNG/JPEG data URL')
  const info = readImageInfo(parsed.base64)
  if (!info) throw new ImgCropperExportError('invalid-image', '导出图片数据不完整或格式不受支持')
  // data URL 的 MIME 必须与真实字节一致：PNG 内容声明成 JPEG 不能靠扩展名通过。
  const declared = parsed.mime === 'image/jpeg' ? 'jpeg' : 'png'
  if (info.type !== declared) {
    throw new ImgCropperExportError('format-mismatch', `data URL 声明 ${declared}，实际字节是 ${info.type}`)
  }
  return info
}

/** 探测当前运行时可交付的导出种类；不可用组合明确返回 unsupported。 */
export function detectImageExportTarget(): ImgCropperExportTarget {
  const api = getUniApi()
  const platform = getRuntimePlatform(api)
  if (platform === 'web' || platform === 'h5') return 'data-url'
  // #ifdef MP-ALIPAY
  if (platform === 'mp-alipay' || !platform) return 'alipay-temp-file'
  // #endif
  if (platform === 'mp-weixin') return canCreateWeixinTempFile(api) ? 'weixin-temp-file' : 'unsupported'
  if (platform === 'app' || platform === 'app-android' || platform === 'app-ios' || platform === 'app-harmony') {
    return canWriteCacheFile(api) ? 'app-file' : 'unsupported'
  }
  if (platform !== '') return 'unsupported'

  // 测试或运行时拿不到 uniPlatform 时按能力回退；构建期仍由平台 API 是否存在决定。
  const fs = getFileSystemManager(api)
  if (fs) {
    if (readEnv(api, 'CACHE_PATH')) return 'app-file'
    if (canCreateWeixinTempFile(api)) return 'weixin-temp-file'
    return 'unsupported'
  }
  return 'data-url'
}

/**
 * 交付已校验的 data URL。
 * - Web：原样返回 data URL；
 * - App：写入 CACHE_PATH，回读校验后返回本地路径（保留文件供调用方预览）；
 * - 其他：明确 unsupported。
 */
export async function deliverImageDataUrl(
  dataUrl: string,
  options: { fileType: ImgCropperFileType; expected: ImgCropperExpectedImage; isCancelled?: () => boolean }
): Promise<ImgCropperDeliveredImage> {
  const isCancelled = options.isCancelled ?? (() => false)
  const parsed = parseImageDataUrl(dataUrl)
  if (!parsed) throw new ImgCropperExportError('invalid-data-url', '导出结果不是有效的 PNG/JPEG data URL')
  if (parsed.mime !== resolveMimeType(options.fileType)) {
    throw new ImgCropperExportError('format-mismatch', `期望 ${resolveMimeType(options.fileType)}，实际 ${parsed.mime}`)
  }
  const info = assertImageInfo(readImageInfo(parsed.base64), options.expected)
  ensureActive(isCancelled)

  const target = detectImageExportTarget()
  if (target === 'data-url') return { value: dataUrl.trim(), info }
  if (target !== 'app-file') throw new ImgCropperExportError('unsupported', unsupportedMessage())

  const api = getUniApi()
  const fs = getFileSystemManager(api)
  const cachePath = readEnv(api, 'CACHE_PATH')
  if (!fs || !cachePath) throw new ImgCropperExportError('unsupported', '当前平台缺少可写缓存目录，无法生成图片文件')

  const filePath = joinPath(cachePath, createFileName(options.fileType))
  try {
    await writeBase64File(fs, filePath, parsed.base64)
    ensureActive(isCancelled)
    const fileInfo = await readFileInfo(fs, filePath)
    assertImageInfo(fileInfo, options.expected)
    ensureActive(isCancelled)
    return { value: filePath, info: fileInfo }
  } catch (error) {
    await removeFileQuietly(fs, filePath)
    if (error instanceof ImgCropperExportError) throw error
    throw new ImgCropperExportError('write-failed', `保存图片文件失败：${filePath}`, error)
  }
}

// #ifdef APP-ANDROID
/**
 * Android 原生 Canvas 的 `toDataURL('image/jpeg')` 会忽略 MIME 并返回 PNG；
 * 将已铺白底的 PNG 写入缓存后调用 `uni.compressImage` 转码为真实 JPEG，
 * 回读校验格式与像素尺寸，并始终清理中间 PNG（失败/取消/超时迟到时连同目标文件一起清理）。
 */
export async function deliverAndroidImageJpeg(
  pngUrl: string,
  options: { expected: ImgCropperExpectedImage; quality: number; isCancelled?: () => boolean }
): Promise<ImgCropperDeliveredImage> {
  const isCancelled = options.isCancelled ?? (() => false)
  const expectedJpeg: ImgCropperExpectedImage = { ...options.expected, type: 'jpg' }
  const api = getUniApi()
  const fs = getFileSystemManager(api)
  if (detectImageExportTarget() !== 'app-file' || !fs || typeof api.compressImage !== 'function') {
    throw new ImgCropperExportError('unsupported', '当前平台缺少 JPEG 编码能力')
  }
  ensureActive(isCancelled)

  const source = await deliverImageDataUrl(pngUrl, {
    fileType: 'png',
    expected: { ...options.expected, type: 'png' },
    isCancelled
  })
  let jpegPath = ''
  let acceptedPath = ''
  let fileInfo: ImgCropperImageInfo | null = null
  let deliveredPath = ''
  let sourceRemoved = false
  try {
    ensureActive(isCancelled)
    const quality = Math.min(100, Math.max(1, Math.round(normalizeQuality(options.quality) * 100)))
    const compressedWidth = Math.max(1, Math.round(expectedJpeg.width))
    const compressedHeight = Math.max(1, Math.round(expectedJpeg.height))
    jpegPath = await new Promise<string>((resolve, reject) => {
      let settled = false
      const finish = (error: ImgCropperExportError | null, path = '') => {
        if (settled) {
          // 超时/失败后迟到（含原地重建 source.value）或非已接受路径的重复回调文件都要清掉；
          // 正常已接受路径（独立输出或原地 JPEG）的重复回调因 path === acceptedPath 不会被误删。
          if (path && path !== acceptedPath) void removeFileQuietly(fs, path)
          return
        }
        settled = true
        clearTimeout(timer)
        if (error) {
          reject(error)
          return
        }
        if (!path) {
          reject(new ImgCropperExportError('temp-file-failed', 'JPEG 编码未返回文件'))
          return
        }
        acceptedPath = path
        resolve(path)
      }
      const timer = setTimeout(() => finish(new ImgCropperExportError('temp-file-failed', 'JPEG 编码超时')), TEMP_FILE_TIMEOUT)
      try {
        api.compressImage?.({
          src: source.value,
          // Android 将 0 当作未指定质量，映射为 [1, 100] 保留最小质量语义。
          quality,
          compressedWidth,
          compressedHeight,
          success: (result) => finish(null, result?.tempFilePath || ''),
          fail: (error) => finish(new ImgCropperExportError('temp-file-failed', error?.errMsg || 'JPEG 编码失败', error))
        })
      } catch (cause) {
        finish(new ImgCropperExportError('temp-file-failed', 'JPEG 编码调用失败', cause))
      }
    })
    ensureActive(isCancelled)
    fileInfo = await readFileInfo(fs, jpegPath)
    assertImageInfo(fileInfo, expectedJpeg)
    ensureActive(isCancelled)
    // 先清理中间 PNG 再做最终取消校验，避免清理等待期间取消时遗留未交付的 JPEG。
    if (source.value && source.value !== jpegPath) {
      await removeFileQuietly(fs, source.value)
      sourceRemoved = true
    }
    ensureActive(isCancelled)
    deliveredPath = jpegPath
  } catch (error) {
    acceptedPath = ''
    if (jpegPath && jpegPath !== source.value) await removeFileQuietly(fs, jpegPath)
    if (error instanceof ImgCropperExportError) throw error
    throw new ImgCropperExportError('temp-file-failed', 'JPEG 编码失败', error)
  } finally {
    if (!sourceRemoved && source.value && source.value !== deliveredPath) await removeFileQuietly(fs, source.value)
  }
  return { value: deliveredPath, info: fileInfo }
}
// #endif

/**
 * 微信：从当前 canvas 位图导出临时文件，并按请求的 fileType/quality 编码。
 * 不传 width/height，默认截取整块画布；destWidth/destHeight 固定为期望导出像素，
 * 从而把“是否重复乘 DPR”交给宿主按目标尺寸输出，而不是由我们猜测。
 */
export async function createWeixinImageFile(options: {
  canvas: unknown
  canvasId: string
  component?: unknown
  destWidth: number
  destHeight: number
  fileType: ImgCropperFileType
  quality: number
  expected: ImgCropperExpectedImage
  isCancelled?: () => boolean
}): Promise<ImgCropperDeliveredImage> {
  const isCancelled = options.isCancelled ?? (() => false)
  const api = getUniApi()
  const fs = getFileSystemManager(api)
  if (!fs) throw new ImgCropperExportError('unsupported', '微信导出缺少文件系统，无法校验临时文件')
  if (!options.canvas) throw new ImgCropperExportError('unsupported', '微信临时文件导出需要 Canvas 节点')
  if (typeof api.canvasToTempFilePath !== 'function') throw new ImgCropperExportError('unsupported', '当前平台没有 uni.canvasToTempFilePath')
  ensureActive(isCancelled)

  // 微信要求旧式节点导出使用 selector query 取到的 Canvas 节点；2D context.canvas 只作兜底。
  const exportCanvas = await resolveExportCanvas(api, options.canvasId, options.component, options.canvas)
  ensureActive(isCancelled)
  const tempFilePath = await callCanvasToTempFilePath(
    api,
    {
      canvas: exportCanvas,
      canvasId: options.canvasId,
      x: 0,
      y: 0,
      destWidth: Math.max(1, Math.round(options.destWidth)),
      destHeight: Math.max(1, Math.round(options.destHeight)),
      fileType: options.fileType,
      quality: options.quality
    },
    options.component
  )

  try {
    ensureActive(isCancelled)
    const info = await readFileInfo(fs, tempFilePath)
    assertImageInfo(info, options.expected)
    ensureActive(isCancelled)
    return { value: tempFilePath, info }
  } catch (error) {
    await removeFileQuietly(fs, tempFilePath)
    if (error instanceof ImgCropperExportError) throw error
    throw new ImgCropperExportError('temp-file-failed', '微信临时图片文件校验失败', error)
  }
}

/** 读取本地图片文件并解析信息；用于 App/微信交付后的回读校验。 */
export async function readFileInfo(fs: ImgCropperFileSystem, filePath: string): Promise<ImgCropperImageInfo> {
  const size = await readFileSize(fs, filePath)
  if (size <= 0) throw new ImgCropperExportError('file-empty', `导出文件为空：${filePath}`)
  const base64 = await readFileBase64(fs, filePath)
  if (!base64) throw new ImgCropperExportError('file-empty', `导出文件读取为空：${filePath}`)
  const info = readImageInfo(base64)
  if (!info) throw new ImgCropperExportError('file-invalid', `导出文件不是有效的 PNG/JPEG：${filePath}`)
  if (info.byteLength !== size) {
    throw new ImgCropperExportError('file-invalid', `导出文件大小 ${size} 与图片字节数 ${info.byteLength} 不一致：${filePath}`)
  }
  return info
}

/** 读取本地文件为 data URL；Demo/测试用它检查交付文件内容。 */
export async function readFileDataUrl(fs: ImgCropperFileSystem, filePath: string): Promise<string> {
  const base64 = await readFileBase64(fs, filePath)
  if (!base64) throw new ImgCropperExportError('file-empty', `导出文件读取为空：${filePath}`)
  const info = readImageInfo(base64)
  if (!info) throw new ImgCropperExportError('file-invalid', `导出文件不是有效的 PNG/JPEG：${filePath}`)
  return `data:${info.type === 'jpeg' ? 'image/jpeg' : 'image/png'};base64,${base64}`
}

function createFileName(fileType: ImgCropperFileType): string {
  exportSequence += 1
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).slice(2, 10) || '0'
  return `wot-img-cropper-${timestamp}-${exportSequence}-${random}.${fileType === 'jpg' ? 'jpg' : 'png'}`
}

function callCanvasToTempFilePath(api: ImgCropperExportUniApi, options: CanvasToTempFileOptions, component?: unknown): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false
    const finish = (error: ImgCropperExportError | null, path?: string) => {
      if (settled) {
        // 超时后晚到的临时文件也要清掉，避免失败请求留下宿主临时文件。
        if (!error && path) void removeFileQuietly(getFileSystemManager(api), path)
        return
      }
      settled = true
      clearTimeout(timer)
      if (error) {
        reject(error)
        return
      }
      if (!path) {
        reject(new ImgCropperExportError('temp-file-failed', 'canvasToTempFilePath 未返回临时路径'))
        return
      }
      resolve(path)
    }
    const timer = setTimeout(() => {
      finish(new ImgCropperExportError('temp-file-failed', 'canvasToTempFilePath 超时'))
    }, TEMP_FILE_TIMEOUT)

    try {
      api.canvasToTempFilePath?.(
        {
          ...options,
          success: (result) => finish(null, result?.tempFilePath || result?.filePath || ''),
          fail: (error) => finish(new ImgCropperExportError('temp-file-failed', error?.errMsg || 'canvasToTempFilePath 失败', error))
        },
        component
      )
    } catch (cause) {
      finish(new ImgCropperExportError('temp-file-failed', 'canvasToTempFilePath 调用失败', cause))
    }
  })
}

/** 微信导出需要真实 Canvas 节点；查询不可用时回退到 2D 上下文持有的节点。 */
function resolveExportCanvas(api: ImgCropperExportUniApi, id: string, component: unknown, fallback: unknown): Promise<unknown> {
  if (!api.createSelectorQuery) return Promise.resolve(fallback)
  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      finish(new ImgCropperExportError('temp-file-failed', '获取导出 Canvas 节点超时'))
    }, 1000)
    const finish = (error: ImgCropperExportError | null, node?: unknown) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(node)
    }
    try {
      const query = api.createSelectorQuery!()
      const scoped = component ? query.in(component) : query
      scoped.select(`#${id}`).fields({ node: true }, (result) => {
        if (result?.node) finish(null, result.node)
        else finish(new ImgCropperExportError('temp-file-failed', '导出 Canvas 节点不存在'))
      })
      scoped.exec()
    } catch (cause) {
      finish(new ImgCropperExportError('temp-file-failed', '获取导出 Canvas 节点失败', cause))
    }
  })
}

function writeBase64File(fs: ImgCropperFileSystem, filePath: string, base64: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false
    const finish = (error: ImgCropperExportError | null) => {
      if (settled) {
        if (!error) void removeFileQuietly(fs, filePath)
        return
      }
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve()
    }
    const timer = setTimeout(() => {
      finish(new ImgCropperExportError('write-failed', `写入图片超时：${filePath}`))
    }, WRITE_TIMEOUT)

    try {
      fs.writeFile({
        filePath,
        data: base64,
        encoding: 'base64',
        success: () => finish(null),
        fail: (error) => finish(new ImgCropperExportError('write-failed', `写入图片失败：${error?.errMsg || filePath}`, error))
      })
    } catch (cause) {
      finish(new ImgCropperExportError('write-failed', `写入图片失败：${filePath}`, cause))
    }
  })
}

function readFileSize(fs: ImgCropperFileSystem, filePath: string): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    let settled = false
    const finish = (error: ImgCropperExportError | null, size?: number) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(size ?? 0)
    }
    const timer = setTimeout(() => {
      finish(new ImgCropperExportError('read-failed', `读取文件信息超时：${filePath}`))
    }, READ_TIMEOUT)

    try {
      fs.getFileInfo({
        filePath,
        success: (result) => finish(null, typeof result?.size === 'number' ? result.size : 0),
        fail: (error) => finish(new ImgCropperExportError('read-failed', `导出文件不存在：${filePath}`, error))
      })
    } catch (cause) {
      finish(new ImgCropperExportError('read-failed', `无法读取导出文件：${filePath}`, cause))
    }
  })
}

function readFileBase64(fs: ImgCropperFileSystem, filePath: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false
    const finish = (error: ImgCropperExportError | null, value?: string) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(value ?? '')
    }
    const timer = setTimeout(() => {
      finish(new ImgCropperExportError('read-failed', `读取图片文件超时：${filePath}`))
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
            finish(new ImgCropperExportError('file-empty', `导出文件内容为空：${filePath}`))
          } catch (cause) {
            finish(new ImgCropperExportError('file-invalid', `无法解析导出文件内容：${filePath}`, cause))
          }
        },
        fail: (error) => finish(new ImgCropperExportError('read-failed', `读取导出文件失败：${filePath}`, error))
      })
    } catch (cause) {
      finish(new ImgCropperExportError('read-failed', `读取导出文件失败：${filePath}`, cause))
    }
  })
}

function removeFileQuietly(fs: ImgCropperFileSystem | null, filePath: string): Promise<void> {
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
      fs.unlink({ filePath, success: finish, fail: finish })
    } catch {
      finish()
    }
  })
}

function getUniApi(): ImgCropperExportUniApi {
  return uni as unknown as ImgCropperExportUniApi
}

function getFileSystemManager(api: ImgCropperExportUniApi): ImgCropperFileSystem | null {
  try {
    const fs = api.getFileSystemManager?.()
    return fs && typeof fs.writeFile === 'function' ? fs : null
  } catch {
    return null
  }
}

function readEnv(api: ImgCropperExportUniApi, key: 'CACHE_PATH' | 'USER_DATA_PATH'): string {
  try {
    return key === 'CACHE_PATH' ? api.env?.CACHE_PATH ?? '' : api.env?.USER_DATA_PATH ?? ''
  } catch {
    return ''
  }
}

function getRuntimePlatform(api: ImgCropperExportUniApi): string {
  const info = callSafely(() => api.getSystemInfoSync?.()) ?? callSafely(() => api.getAppBaseInfo?.())
  const platform = info?.uniPlatform
  return typeof platform === 'string' ? platform : ''
}

function canWriteCacheFile(api: ImgCropperExportUniApi): boolean {
  return Boolean(getFileSystemManager(api) && readEnv(api, 'CACHE_PATH'))
}

function canCreateWeixinTempFile(api: ImgCropperExportUniApi): boolean {
  return Boolean(getFileSystemManager(api) && typeof api.canvasToTempFilePath === 'function')
}

function callSafely<T>(callback: () => T): T | undefined {
  try {
    return callback()
  } catch {
    return undefined
  }
}

function joinPath(directory: string, fileName: string): string {
  return `${directory.replace(/\/+$/, '')}/${fileName}`
}

function ensureActive(isCancelled: () => boolean) {
  if (isCancelled()) throw new ImgCropperExportError('cancelled', '导出已取消')
}

function unsupportedMessage(): string {
  return '当前平台缺少图片文件导出能力：需要可写缓存目录（App）或 canvasToTempFilePath（微信）；Web 使用 data URL'
}

function isPng(bytes: Uint8Array): boolean {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]
  if (bytes.length < 24) return false
  for (let index = 0; index < signature.length; index++) {
    if (bytes[index] !== signature[index]) return false
  }
  return bytes[12] === 73 && bytes[13] === 72 && bytes[14] === 68 && bytes[15] === 82
}

function readJpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  let offset = 2
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1
      continue
    }
    let marker = bytes[offset + 1]
    // 0xFF 填充字节。
    while (marker === 0xff && offset + 2 < bytes.length) {
      offset += 1
      marker = bytes[offset + 1]
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3]
    if (length < 2) return null
    if (isJpegSof(marker)) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6]
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8]
      if (!(width > 0 && height > 0)) return null
      return { width, height }
    }
    offset += 2 + length
  }
  return null
}

function isJpegSof(marker: number): boolean {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  )
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) >>> 0) + (bytes[offset + 1] << 16) + (bytes[offset + 2] << 8) + bytes[offset + 3]
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const BASE64_LOOKUP: Record<string, number> = {}
for (let index = 0; index < BASE64_ALPHABET.length; index++) {
  BASE64_LOOKUP[BASE64_ALPHABET[index]] = index
}

/** 去掉空白和尾部 padding，便于比较平台回读结果。 */
export function normalizeBase64(base64: string): string {
  return typeof base64 === 'string' ? base64.replace(/\s/g, '').replace(/=+$/, '') : ''
}

/** 把字节编码为 base64；不依赖 atob/btoa，App 原生运行时可用。 */
export function encodeBase64(bytes: Uint8Array): string {
  let output = ''
  let index = 0
  for (; index + 2 < bytes.length; index += 3) {
    const value = (bytes[index] << 16) | (bytes[index + 1] << 8) | bytes[index + 2]
    output += BASE64_ALPHABET[(value >> 18) & 0x3f]
    output += BASE64_ALPHABET[(value >> 12) & 0x3f]
    output += BASE64_ALPHABET[(value >> 6) & 0x3f]
    output += BASE64_ALPHABET[value & 0x3f]
  }
  if (index < bytes.length) {
    const value = (bytes[index] << 16) | ((bytes[index + 1] ?? 0) << 8)
    output += BASE64_ALPHABET[(value >> 18) & 0x3f]
    output += BASE64_ALPHABET[(value >> 12) & 0x3f]
    output += index + 1 < bytes.length ? BASE64_ALPHABET[(value >> 6) & 0x3f] : '='
    output += '='
  }
  return output
}

/** 不依赖 atob，App 原生运行时同样可用。 */
export function decodeBase64(value: string): Uint8Array | null {
  const clean = normalizeBase64(value)
  if (clean.length === 0 || clean.length % 4 === 1) return null
  const outputLength = Math.floor((clean.length * 3) / 4)
  const bytes = new Uint8Array(outputLength)
  let buffer = 0
  let bits = 0
  let offset = 0
  for (let index = 0; index < clean.length; index++) {
    const code = BASE64_LOOKUP[clean[index]]
    if (code === undefined) return null
    buffer = (buffer << 6) | code
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes[offset++] = (buffer >> bits) & 0xff
      buffer &= (1 << bits) - 1
    }
  }
  return offset === outputLength ? bytes : bytes.slice(0, offset)
}

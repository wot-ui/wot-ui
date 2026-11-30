import type { SignatureFileType } from './types'

/**
 * wd-signature 的图片编码、校验与交付。
 *
 * 旧版直接 `uni.canvasToTempFilePath` 在全部平台导出；uni-app x 的该 API 只覆盖
 * Web 4.0 / 微信 4.41（App 为 x，见 handoff 的官方能力表），因此分两条真实路径：
 * - Web / App：`canvas.toDataURL(type, quality)`（App 4.25 / Web 4.21），Android 的 JPEG 由原生图片 API 编码；
 * - 微信：`uni.canvasToTempFilePath`（4.41），并回读临时文件校验。
 *
 * 交付前一律解析 PNG IHDR / JPEG SOF 得到真实像素尺寸，并与“逻辑尺寸 × exportScale × DPR”
 * 比对；不把“toDataURL 字符串存在”当作导出成功，也不用 data URL 冒充本地文件路径。
 * 模块自包含：base64/PNG 解析为本地实现，不复用也不修改公共 Canvas 适配器。
 */

export type SignatureExportErrorCode =
  | 'invalid-data-url'
  | 'invalid-image'
  | 'empty-image'
  | 'size-mismatch'
  | 'unsupported'
  | 'write-failed'
  | 'read-failed'
  | 'file-empty'
  | 'file-invalid'
  | 'temp-file-failed'
  | 'cancelled'

/** 导出链路的明确错误；调用方据此决定成功/失败结果，不返回假路径。 */
export class SignatureExportError extends Error {
  readonly code: SignatureExportErrorCode
  readonly cause?: unknown

  constructor(code: SignatureExportErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'SignatureExportError'
    this.code = code
    this.cause = cause
  }
}

export type SignatureExportTarget = 'data-url' | 'app-file' | 'weixin-temp-file' | 'alipay-temp-file' | 'unsupported'

/** 解析出的真实图片信息。 */
export interface SignatureImageInfo {
  type: 'png' | 'jpeg'
  width: number
  height: number
  byteLength: number
}

export interface SignatureExpectedImage {
  type: SignatureFileType
  /** 期望的真实像素宽度（逻辑宽度 × exportScale × DPR）。 */
  width: number
  /** 期望的真实像素高度。 */
  height: number
}

export interface FileSystemSuccessResult {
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
  quality?: number
  success?: (result: { tempFilePath?: string; filePath?: string; errMsg?: string }) => void
  fail?: (error: FileSystemFail) => void
}

interface ExportCanvasQuery {
  in: (component: unknown) => ExportCanvasQuery
  select: (selector: string) => { fields: (options: { node: boolean }, callback: (result: { node?: unknown } | null) => void) => void }
  exec: () => void
}

interface SignatureExportUniApi {
  createSelectorQuery?: () => ExportCanvasQuery
  getFileSystemManager?: () => FileSystemManagerLike
  getSystemInfoSync?: () => { uniPlatform?: string } | undefined
  getAppBaseInfo?: () => { uniPlatform?: string } | undefined
  env?: {
    CACHE_PATH?: string
    USER_DATA_PATH?: string
  }
  canvasToTempFilePath?: (options: CanvasToTempFileOptions, component?: unknown) => void
}

const WRITE_TIMEOUT = 10000
const READ_TIMEOUT = 5000
const TEMP_FILE_TIMEOUT = 10000
const UNLINK_TIMEOUT = 2000

let exportSequence = 0

/**
 * 探测当前运行时可交付的导出种类。
 * Web 的 `getFileSystemManager` 为 x，因此没有文件系统时回退 data URL；
 * 微信虽然 `CACHE_PATH` 为 x，但有文件系统与 `canvasToTempFilePath`。
 */
export function detectSignatureExportTarget(): SignatureExportTarget {
  const api = getUniApi()
  const platform = getRuntimePlatform(api)
  if (platform === 'web' || platform === 'h5') return 'data-url'
  // #ifdef MP-ALIPAY
  if (platform === 'mp-alipay' || !platform) return 'alipay-temp-file'
  // #endif
  if (platform === 'mp-weixin') {
    return canCreateWeixinTempFile(api) ? 'weixin-temp-file' : 'unsupported'
  }
  if (platform === 'app' || platform === 'app-android' || platform === 'app-ios' || platform === 'app-harmony') {
    return canWriteCacheFile(api) ? 'app-file' : 'unsupported'
  }
  if (platform !== '') return 'unsupported'

  // 测试或运行时拿不到 uniPlatform 时按能力回退；真实构建由平台分支兜底。
  const fs = getFileSystemManager(api)
  if (fs) {
    if (readEnv(api, 'CACHE_PATH')) return 'app-file'
    if (canCreateWeixinTempFile(api)) return 'weixin-temp-file'
    return 'unsupported'
  }
  return 'data-url'
}

/** 质量归一化：非有限值回退 1，钳制 0–1（旧版原样透传，负数会被平台拒绝）。 */
export function normalizeSignatureQuality(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1
  return Math.min(1, Math.max(0, value))
}

/** 导出倍率归一化：非有限或小于等于 0 回退 1；上限 10，避免异常参数生成超大位图。 */
export function normalizeSignatureExportScale(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 1
  return Math.min(10, value)
}

/** 逻辑尺寸 × exportScale（上报给 confirm 的宽高；不含 DPR）。 */
export function resolveResultSize(logicalWidth: number, logicalHeight: number, exportScale: number): { width: number; height: number } {
  const scale = normalizeSignatureExportScale(exportScale)
  return {
    width: Math.max(1, Math.round(Math.max(0, logicalWidth) * scale)),
    height: Math.max(1, Math.round(Math.max(0, logicalHeight) * scale))
  }
}

/** 逻辑尺寸 × exportScale × DPR（真实像素尺寸，用于校验导出文件）。 */
export function resolvePixelSize(logicalWidth: number, logicalHeight: number, exportScale: number, dpr: number): { width: number; height: number } {
  const scale = normalizeSignatureExportScale(exportScale) * (Number.isFinite(dpr) && dpr > 0 ? dpr : 1)
  return {
    width: Math.max(1, Math.round(Math.max(0, logicalWidth) * scale)),
    height: Math.max(1, Math.round(Math.max(0, logicalHeight) * scale))
  }
}

/** 导出 MIME；`jpg` 对应 image/jpeg。 */
export function resolveSignatureMimeType(fileType: SignatureFileType): string {
  return fileType === 'jpg' ? 'image/jpeg' : 'image/png'
}

/** 从 data URL 取出 MIME 与 base64；不是支持的图片 data URL 时返回 null。 */
export function parseSignatureDataUrl(dataUrl: string): { mime: string; base64: string } | null {
  if (typeof dataUrl !== 'string') return null
  const match = dataUrl.trim().match(/^data:(image\/png|image\/jpeg);base64,([A-Za-z0-9+/=\s]+)$/i)
  if (!match) return null
  const base64 = match[2].replace(/\s/g, '')
  return base64 ? { mime: match[1].toLowerCase(), base64 } : null
}

/** 解析 base64 图片的真实类型、像素尺寸与字节数；不合法返回 null。 */
export function readSignatureImageInfo(base64: string): SignatureImageInfo | null {
  const clean = normalizeBase64(base64)
  if (!clean) return null
  const bytes = decodeBase64(clean)
  if (!bytes || bytes.length < 12) return null
  const byteLength = bytes.length

  if (isPng(bytes)) {
    const width = readUint32(bytes, 16)
    const height = readUint32(bytes, 20)
    if (width <= 0 || height <= 0) return null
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
export function readSignatureDataUrlInfo(dataUrl: string, requireBase64?: boolean): SignatureImageInfo {
  const parsed = parseSignatureDataUrl(dataUrl)
  if (!parsed) throw new SignatureExportError('invalid-data-url', '导出结果不是有效的 PNG/JPEG data URL')
  if (requireBase64 && !parsed.base64) throw new SignatureExportError('empty-image', '导出结果为空')
  const info = readSignatureImageInfo(parsed.base64)
  if (!info) throw new SignatureExportError('invalid-image', '导出图片数据不完整或格式不受支持')
  if (info.byteLength <= 0) throw new SignatureExportError('empty-image', '导出图片字节数为 0')
  return info
}

/** 校验图片真实类型与像素尺寸；失败明确抛错。 */
export function assertSignatureImage(info: SignatureImageInfo | null, expected: SignatureExpectedImage): SignatureImageInfo {
  if (!info) throw new SignatureExportError('invalid-image', '导出图片无法解析')
  if (info.byteLength <= 0) throw new SignatureExportError('empty-image', '导出图片为空')
  const expectedType = expected.type === 'jpg' ? 'jpeg' : 'png'
  if (info.type !== expectedType) {
    throw new SignatureExportError('invalid-image', `期望 ${expectedType}，实际 ${info.type}`)
  }
  if (info.width !== expected.width || info.height !== expected.height) {
    throw new SignatureExportError('size-mismatch', `导出尺寸 ${info.width}x${info.height} 与期望 ${expected.width}x${expected.height} 不一致`)
  }
  return info
}

/**
 * 交付已经过校验的 data URL。
 * - Web：原样返回 data URL（可直接给 image / previewImage）；
 * - App：写入 `uni.env.CACHE_PATH`，回读校验后返回本地路径；
 * - 其他：明确抛 unsupported，不用 data URL 冒充文件路径。
 */
export async function deliverSignatureDataUrl(
  dataUrl: string,
  options: { fileType: SignatureFileType; expected: SignatureExpectedImage; isCancelled?: () => boolean }
): Promise<string> {
  const isCancelled = options.isCancelled ?? (() => false)
  const parsed = parseSignatureDataUrl(dataUrl)
  if (!parsed) throw new SignatureExportError('invalid-data-url', '导出结果不是有效的 PNG/JPEG data URL')
  if (parsed.mime !== resolveSignatureMimeType(options.fileType)) {
    throw new SignatureExportError('invalid-image', `期望 ${resolveSignatureMimeType(options.fileType)}，实际 ${parsed.mime}`)
  }
  assertSignatureImage(readSignatureImageInfo(parsed.base64), options.expected)
  ensureActive(isCancelled)

  const target = detectSignatureExportTarget()
  if (target === 'data-url') return dataUrl.trim()
  if (target !== 'app-file') throw new SignatureExportError('unsupported', unsupportedMessage())

  const api = getUniApi()
  const fs = getFileSystemManager(api)
  const cachePath = readEnv(api, 'CACHE_PATH')
  if (!fs || !cachePath) throw new SignatureExportError('unsupported', '当前平台缺少可写缓存目录，无法生成图片文件')

  const filePath = joinPath(cachePath, createFileName(options.fileType))
  try {
    await writeBase64File(fs, filePath, parsed.base64)
    ensureActive(isCancelled)
    const info = await readSignatureFileInfo(fs, filePath)
    assertSignatureImage(info, options.expected)
    ensureActive(isCancelled)
    return filePath
  } catch (error) {
    await removeFileQuietly(fs, filePath)
    if (error instanceof SignatureExportError) throw error
    throw new SignatureExportError('write-failed', `保存图片文件失败：${filePath}`, error)
  }
}

// #ifdef APP-ANDROID
/** Android Canvas 先输出已铺好背景的 PNG，由系统以指定尺寸和质量编码 JPEG。 */
export async function deliverAndroidSignatureJpeg(
  pngUrl: string,
  options: { expected: SignatureExpectedImage; quality: number; isCancelled: () => boolean }
): Promise<string> {
  const { expected, quality, isCancelled } = options
  const fs = getFileSystemManager(getUniApi())
  if (!fs || typeof uni.compressImage !== 'function') {
    throw new SignatureExportError('unsupported', '当前平台缺少 JPEG 编码能力')
  }

  const source = await deliverSignatureDataUrl(pngUrl, { fileType: 'png', expected: { ...expected, type: 'png' }, isCancelled })
  let jpeg = ''
  try {
    ensureActive(isCancelled)
    jpeg = await new Promise<string>((resolve, reject) => {
      let settled = false
      let acceptedPath = ''
      const finish = (error: SignatureExportError | null, path = '') => {
        if (settled) {
          if (path && path !== acceptedPath && path !== source) void removeFileQuietly(fs, path)
          return
        }
        settled = true
        clearTimeout(timer)
        if (error) reject(error)
        else {
          acceptedPath = path
          resolve(path)
        }
      }
      const timer = setTimeout(() => finish(new SignatureExportError('temp-file-failed', 'JPEG 编码超时')), TEMP_FILE_TIMEOUT)
      try {
        uni.compressImage({
          src: source,
          // Android 将 0 当作未指定质量，使用 1 保留最小质量语义。
          quality: Math.max(1, Math.round(quality * 100)),
          compressedWidth: expected.width,
          compressedHeight: expected.height,
          success: ({ tempFilePath }) =>
            tempFilePath ? finish(null, tempFilePath) : finish(new SignatureExportError('temp-file-failed', 'JPEG 编码未返回文件')),
          fail: (error) => finish(new SignatureExportError('temp-file-failed', 'JPEG 编码失败', error))
        })
      } catch (cause) {
        finish(new SignatureExportError('temp-file-failed', 'JPEG 编码调用失败', cause))
      }
    })
    ensureActive(isCancelled)
    assertSignatureImage(await readSignatureFileInfo(fs, jpeg), expected)
    ensureActive(isCancelled)
    return jpeg
  } catch (error) {
    if (jpeg !== source) await removeFileQuietly(fs, jpeg)
    throw error
  } finally {
    await removeFileQuietly(fs, source)
  }
}
// #endif

/**
 * 微信：把当前 canvas 内容导出为临时文件，并回读校验真实格式与尺寸。
 * `sourceWidth/sourceHeight` 为画布物理像素（未缩放），`destWidth/destHeight` 为导出像素。
 */
export async function createWeixinSignatureFile(options: {
  canvas: unknown
  canvasId: string
  component?: unknown
  sourceWidth: number
  sourceHeight: number
  destWidth: number
  destHeight: number
  fileType: SignatureFileType
  quality: number
  isCancelled?: () => boolean
}): Promise<string> {
  const isCancelled = options.isCancelled ?? (() => false)
  const api = getUniApi()
  const fs = getFileSystemManager(api)
  if (!fs) throw new SignatureExportError('unsupported', '微信导出缺少文件系统，无法校验临时文件')
  if (!options.canvas) throw new SignatureExportError('unsupported', '微信临时文件导出需要 Canvas 节点')
  if (typeof api.canvasToTempFilePath !== 'function') {
    throw new SignatureExportError('unsupported', '当前平台没有 uni.canvasToTempFilePath')
  }
  ensureActive(isCancelled)

  const exportCanvas = await resolveExportCanvas(api, options.canvasId, options.component, options.canvas)
  ensureActive(isCancelled)
  const tempFilePath = await callCanvasToTempFilePath(
    api,
    {
      canvas: exportCanvas,
      // 新版 2D Canvas 使用查询取得的节点，不依赖旧 canvas-id。
      x: 0,
      y: 0,
      width: Math.max(1, Math.round(options.sourceWidth)),
      height: Math.max(1, Math.round(options.sourceHeight)),
      destWidth: Math.max(1, Math.round(options.destWidth)),
      destHeight: Math.max(1, Math.round(options.destHeight)),
      fileType: options.fileType,
      quality: options.quality
    },
    options.component
  )

  try {
    ensureActive(isCancelled)
    const info = await readSignatureFileInfo(fs, tempFilePath)
    assertSignatureImage(info, { type: options.fileType, width: options.destWidth, height: options.destHeight })
    ensureActive(isCancelled)
    return tempFilePath
  } catch (error) {
    await removeFileQuietly(fs, tempFilePath)
    if (error instanceof SignatureExportError) throw error
    throw new SignatureExportError('temp-file-failed', '微信临时图片文件校验失败', error)
  }
}

/** 读取本地图片文件并解析信息；用于 App/微信交付后的回读校验。 */
export async function readSignatureFileInfo(fs: FileSystemManagerLike, filePath: string): Promise<SignatureImageInfo> {
  const size = await readFileSize(fs, filePath)
  if (size <= 0) throw new SignatureExportError('file-empty', `导出文件为空：${filePath}`)
  const base64 = await readFileBase64(fs, filePath)
  if (!base64) throw new SignatureExportError('file-empty', `导出文件读取为空：${filePath}`)
  const info = readSignatureImageInfo(base64)
  if (!info) throw new SignatureExportError('file-invalid', `导出文件不是有效的 PNG/JPEG：${filePath}`)
  if (info.byteLength !== size) {
    throw new SignatureExportError('file-invalid', `导出文件大小 ${size} 与图片字节数 ${info.byteLength} 不一致：${filePath}`)
  }
  return info
}

function createFileName(fileType: SignatureFileType): string {
  exportSequence += 1
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).slice(2, 10) || '0'
  return `wot-signature-${timestamp}-${exportSequence}-${random}.${fileType === 'jpg' ? 'jpg' : 'png'}`
}

function callCanvasToTempFilePath(api: SignatureExportUniApi, options: CanvasToTempFileOptions, component: unknown): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false
    const finish = (error: SignatureExportError | null, path?: string) => {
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
        reject(new SignatureExportError('temp-file-failed', 'canvasToTempFilePath 未返回临时路径'))
        return
      }
      resolve(path)
    }
    const timer = setTimeout(() => {
      finish(new SignatureExportError('temp-file-failed', 'canvasToTempFilePath 超时'))
    }, TEMP_FILE_TIMEOUT)

    try {
      api.canvasToTempFilePath?.(
        {
          ...options,
          success: (result) => finish(null, result?.tempFilePath || result?.filePath || ''),
          fail: (error) => finish(new SignatureExportError('temp-file-failed', error?.errMsg || 'canvasToTempFilePath 失败', error))
        },
        component
      )
    } catch (cause) {
      finish(new SignatureExportError('temp-file-failed', 'canvasToTempFilePath 调用失败', cause))
    }
  })
}

function writeBase64File(fs: FileSystemManagerLike, filePath: string, base64: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false
    const finish = (error: SignatureExportError | null) => {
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
      finish(new SignatureExportError('write-failed', `写入图片超时：${filePath}`))
    }, WRITE_TIMEOUT)

    try {
      fs.writeFile({
        filePath,
        data: base64,
        encoding: 'base64',
        success: () => finish(null),
        fail: (error) => finish(new SignatureExportError('write-failed', `写入图片失败：${error?.errMsg || filePath}`, error))
      })
    } catch (cause) {
      finish(new SignatureExportError('write-failed', `写入图片失败：${filePath}`, cause))
    }
  })
}

function readFileSize(fs: FileSystemManagerLike, filePath: string): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    let settled = false
    const finish = (error: SignatureExportError | null, size?: number) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(size ?? 0)
    }
    const timer = setTimeout(() => {
      finish(new SignatureExportError('read-failed', `读取文件信息超时：${filePath}`))
    }, READ_TIMEOUT)

    try {
      fs.getFileInfo({
        filePath,
        success: (result) => finish(null, typeof result?.size === 'number' ? result.size : 0),
        fail: (error) => finish(new SignatureExportError('read-failed', `导出文件不存在：${filePath}`, error))
      })
    } catch (cause) {
      finish(new SignatureExportError('read-failed', `无法读取导出文件：${filePath}`, cause))
    }
  })
}

function readFileBase64(fs: FileSystemManagerLike, filePath: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let settled = false
    const finish = (error: SignatureExportError | null, value?: string) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(value ?? '')
    }
    const timer = setTimeout(() => {
      finish(new SignatureExportError('read-failed', `读取图片文件超时：${filePath}`))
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
            finish(new SignatureExportError('file-empty', `导出文件内容为空：${filePath}`))
          } catch (cause) {
            finish(new SignatureExportError('file-invalid', `无法解析导出文件内容：${filePath}`, cause))
          }
        },
        fail: (error) => finish(new SignatureExportError('read-failed', `读取导出文件失败：${filePath}`, error))
      })
    } catch (cause) {
      finish(new SignatureExportError('read-failed', `读取导出文件失败：${filePath}`, cause))
    }
  })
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
      fs.unlink({ filePath, success: finish, fail: finish })
    } catch {
      finish()
    }
  })
}

function getUniApi(): SignatureExportUniApi {
  return uni as unknown as SignatureExportUniApi
}

function getFileSystemManager(api: SignatureExportUniApi): FileSystemManagerLike | null {
  try {
    const fs = api.getFileSystemManager?.()
    return fs && typeof fs.writeFile === 'function' ? fs : null
  } catch {
    return null
  }
}

function readEnv(api: SignatureExportUniApi, key: 'CACHE_PATH' | 'USER_DATA_PATH'): string {
  try {
    return key === 'CACHE_PATH' ? api.env?.CACHE_PATH ?? '' : api.env?.USER_DATA_PATH ?? ''
  } catch {
    return ''
  }
}

function getRuntimePlatform(api: SignatureExportUniApi): string {
  const info = callSafely(() => api.getSystemInfoSync?.()) ?? callSafely(() => api.getAppBaseInfo?.())
  const platform = info?.uniPlatform
  return typeof platform === 'string' ? platform : ''
}

function canWriteCacheFile(api: SignatureExportUniApi): boolean {
  return Boolean(getFileSystemManager(api) && readEnv(api, 'CACHE_PATH'))
}

function canCreateWeixinTempFile(api: SignatureExportUniApi): boolean {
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
  if (isCancelled()) throw new SignatureExportError('cancelled', '导出已取消')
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
      if (width <= 0 || height <= 0) return null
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
function decodeBase64(value: string): Uint8Array | null {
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

/** 微信导出要求 selector query 返回的 Canvas 节点，不能以 2D context.canvas 代替。 */
function resolveExportCanvas(api: SignatureExportUniApi, id: string, component: unknown, fallback: unknown): Promise<unknown> {
  if (!api.createSelectorQuery) return Promise.resolve(fallback)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new SignatureExportError('temp-file-failed', '获取导出 Canvas 节点超时')), 1000)
    try {
      const query = api.createSelectorQuery!()
      const scoped = component ? query.in(component) : query
      scoped.select(`#${id}`).fields({ node: true }, (result) => {
        clearTimeout(timer)
        if (result?.node) resolve(result.node)
        else reject(new SignatureExportError('temp-file-failed', '导出 Canvas 节点不存在'))
      })
      scoped.exec()
    } catch (error) {
      clearTimeout(timer)
      reject(error)
    }
  })
}

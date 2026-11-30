/**
 * ImgCropper Demo 的独立测试图与导出校验。
 *
 * 旧版 Demo 依赖用户从相册选图，无法在无设备窗口时自证“导出的文件是什么格式/多大”。
 * 这里内置一张 240×160 的合成 PNG（四象限 + 中心黑白标记 + 左上白色方向条），
 * 运行时优先写入缓存目录得到真实本地路径（App/微信），没有文件系统时退回 data URL（Web）。
 * 图片内容会随旋转/裁剪改变方向，三端验收可直接肉眼判断可见图与导出图是否同一变换。
 */
import { computeCutRect, resolveExportPixels, type Size } from '../../uni_modules/wot-ui-x/components/wd-img-cropper/geometry'
import { parseImageDataUrl, readImageInfo, type ImgCropperImageInfo } from '../../uni_modules/wot-ui-x/components/wd-img-cropper/export'

export const TEST_IMAGE_WIDTH = 240
export const TEST_IMAGE_HEIGHT = 160
/** 合成 PNG 的 base64（不含 data URL 前缀）。 */
export const TEST_IMAGE_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAPAAAACgCAIAAAC9uXYyAAABn0lEQVR42u3YsQ2CQBSAYc4wB7VxAgtY5GrDBI5hzRDMQeEG9i7y7I0WFwkh5/eVB9XLnxe4FBFNiccwNJQbc2cIGzgYAYIGQYOgQdAIGgQNe9O6V8aGBkGDoEHQCBoEDYIGQYOgETQIGgQNggZBI2gQNAgaBA2CRtAgaBA0CBoEjaBB0CBoEDQIGkGDoEHQIGgQNIIGQYOgQdAIGgQNggZBg6ARNAgaBA2CBkEjaBA0CBoEDYJG0CBoEDQIGgSNoEHQIGgQNAiairVGsK7Tsnx+8OW4n7Kh2dAgaAQNggY/hZWKiLeTlJKx2NAgaP7wk2PsbqawqnPR2/PxaWQ2NAgatxz8yJ2GDQ2CBkEjaNj3T0uf76awgflyNQQbGgSNoEHQIGgQNAgaQYOgQdAgaBA0ggZBg6BB0CBoBA2CBkGDoEHQCBoEDYIGQYOgETQIGgQNggZBI2gQNAgaBI2gQdAgaBA0CBpBg6BB0CBoEDSCBkGDoEHQIGgEDYIGQYOgQdAIGgQNggZBg6ARNAgaBA2CBkEjaBA0CBoEDYKmLi+DwBRHiL5vRAAAAABJRU5ErkJggg=='

export const TEST_IMAGE_DATA_URL = `data:image/png;base64,${TEST_IMAGE_BASE64}`

interface FileSystemLike {
  writeFile: (options: {
    filePath: string
    data: string
    encoding?: string
    success?: () => void
    fail?: (error: { errMsg?: string }) => void
  }) => void
  readFile: (options: {
    filePath: string
    encoding?: string
    success?: (result: { data?: string | ArrayBuffer }) => void
    fail?: (error: { errMsg?: string }) => void
  }) => void
}

interface DemoUniApi {
  getFileSystemManager?: () => FileSystemLike
  env?: { CACHE_PATH?: string; USER_DATA_PATH?: string }
  getWindowInfo?: () => { windowWidth?: number; windowHeight?: number }
  getSystemInfoSync?: () => { windowWidth?: number; windowHeight?: number }
}

function getUniApi(): DemoUniApi {
  return uni as unknown as DemoUniApi
}

function getCacheDirectory(): string {
  const api = getUniApi()
  try {
    return api.env?.CACHE_PATH || api.env?.USER_DATA_PATH || ''
  } catch {
    return ''
  }
}

/** 把内置测试图落到本地文件；没有可写目录时返回 data URL（Web）。 */
export function createTestImageSource(): Promise<{ src: string; kind: 'file' | 'data-url'; note: string }> {
  const api = getUniApi()
  let fs: FileSystemLike | null = null
  try {
    fs = api.getFileSystemManager?.() ?? null
  } catch {
    fs = null
  }
  const directory = getCacheDirectory()
  if (!fs || !directory) {
    return Promise.resolve({ src: TEST_IMAGE_DATA_URL, kind: 'data-url', note: '当前平台没有可写缓存目录，改用 data URL' })
  }
  const filePath = `${directory.replace(/\/+$/, '')}/wot-img-cropper-test-${Date.now()}.png`
  return new Promise((resolve) => {
    try {
      fs!.writeFile({
        filePath,
        data: TEST_IMAGE_BASE64,
        encoding: 'base64',
        success: () => resolve({ src: filePath, kind: 'file', note: filePath }),
        fail: (error) => resolve({ src: TEST_IMAGE_DATA_URL, kind: 'data-url', note: `写入测试图失败：${error?.errMsg || filePath}` })
      })
    } catch (error) {
      resolve({ src: TEST_IMAGE_DATA_URL, kind: 'data-url', note: `写入测试图失败：${String(error)}` })
    }
  })
}

export interface ExportInspection {
  kind: 'data-url' | 'file'
  info: ImgCropperImageInfo
}

/** 读取导出结果（data URL 或本地文件）的真实格式与像素信息。 */
export function inspectExportValue(value: string): Promise<ExportInspection> {
  const parsed = parseImageDataUrl(value)
  if (parsed) {
    const info = readImageInfo(parsed.base64)
    if (!info) return Promise.reject(new Error('导出 data URL 无法解析'))
    return Promise.resolve({ kind: 'data-url', info })
  }
  const api = getUniApi()
  let fs: FileSystemLike | null = null
  try {
    fs = api.getFileSystemManager?.() ?? null
  } catch {
    fs = null
  }
  if (!fs) return Promise.reject(new Error('当前平台无法读取导出文件'))
  return new Promise((resolve, reject) => {
    fs!.readFile({
      filePath: value,
      encoding: 'base64',
      success: (result) => {
        const data = result?.data
        if (typeof data !== 'string' || data.length === 0) {
          reject(new Error('导出文件读取为空'))
          return
        }
        const info = readImageInfo(data)
        if (!info) {
          reject(new Error('导出文件不是有效的 PNG/JPEG'))
          return
        }
        resolve({ kind: 'file', info })
      },
      fail: (error) => reject(new Error(error?.errMsg || '读取导出文件失败'))
    })
  })
}

/** 按当前窗口与比例推算期望导出像素，用于对比真实文件尺寸。 */
export function resolveExpectedPixels(aspectRatio: string, exportScale: number): Size {
  const api = getUniApi()
  let info: { windowWidth?: number; windowHeight?: number } = {}
  try {
    info = api.getWindowInfo?.() ?? api.getSystemInfoSync?.() ?? {}
  } catch {
    info = {}
  }
  const cut = computeCutRect(info.windowWidth, info.windowHeight, aspectRatio)
  return resolveExportPixels(cut, exportScale)
}

/** 尺寸是否在 2%/2px 容差内（与导出口径一致）。 */
export function isSizeClose(actual: Size, expected: Size): boolean {
  if (!(actual.width > 0 && actual.height > 0) || !(expected.width > 0 && expected.height > 0)) return false
  if (Math.abs(actual.width / actual.height - expected.width / expected.height) > 0.02) return false
  const allowedWidth = Math.max(2, expected.width * 0.02)
  const allowedHeight = Math.max(2, expected.height * 0.02)
  return Math.abs(actual.width - expected.width) <= allowedWidth && Math.abs(actual.height - expected.height) <= allowedHeight
}

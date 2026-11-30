import type { ChooseFile, ChooseFileOption, UploadMethod, UploadResponse, UploadFailure, UploadTask } from './types'
export type UploadPlatform = 'app' | 'h5' | 'mp-weixin'
type NativeFile = {
  path?: string
  tempFilePath?: string
  name?: string
  size?: number
  type?: string
  fileType?: string
  thumbTempFilePath?: string
  duration?: number
}
type NativeResult = { tempFiles?: NativeFile[]; tempFilePath?: string; size?: number; duration?: number; name?: string; thumbTempFilePath?: string }
type NativeOptions = Record<string, unknown> & { success: (result: NativeResult) => void; fail: (error: unknown) => void }
interface UploadNativeApi {
  chooseImage(options: NativeOptions): void
  chooseVideo(options: NativeOptions): void
  chooseMedia(options: NativeOptions): void
  chooseFile(options: NativeOptions): void
  chooseMessageFile(options: NativeOptions): void
  compressVideo(options: { src: string; success: (result: { tempFilePath: string; size: number }) => void; fail: (error: unknown) => void }): void
  uploadFile(options: Record<string, unknown> & { success: (result: UploadResponse) => void; fail: (error: UploadFailure) => void }): UploadTask
  previewImage(options: Record<string, unknown>): void
  previewMedia(options: Record<string, unknown>): void
  openDocument(options: Record<string, unknown>): void
}
export function getUploadApi(): UploadNativeApi {
  return uni as unknown as UploadNativeApi
}
export function mediaType(file: { url?: string; path?: string; name?: string; type?: unknown }): ChooseFile['type'] {
  if (file.type === 'image' || file.type === 'video' || file.type === 'file') return file.type
  const name = (file.name || '') + ' ' + (file.url || file.path || '').split(/[?#]/)[0]
  if (/\.(jpeg|jpg|png|gif|webp|bmp|svg|avif|heic)(?:$|\s)/i.test(name) || /^data:image\//.test(file.url || '')) return 'image'
  if (/\.(mp4|mov|m4v|avi|mkv|webm|3gp)(?:$|\s)/i.test(name)) return 'video'
  return 'file'
}
/** 平台调用集中于此；选择失败/取消原样拒绝，未知能力不返回假成功。 */
export async function chooseFiles(options: ChooseFileOption, platform: UploadPlatform, api = getUploadApi()): Promise<ChooseFile[]> {
  if (options.extension?.some((value) => value.trim() === '')) throw new Error('extension 不能包含空字符串')
  const accept = options.accept ?? 'image'
  const defaultCount = accept === 'file' || accept === 'all' ? 100 : 9
  const count = options.multiple ? Math.max(0, options.maxCount ?? defaultCount) : 1
  if (options.maxCount === 0) return []
  if (accept === 'media' && platform !== 'mp-weixin') throw new Error('media 仅保留微信旧版支持范围；Web 不支持 chooseMedia，App 压缩组合尚未验收')
  const result = await new Promise<NativeResult>((resolve, reject) => {
    const common = {
      count,
      sourceType: options.sourceType,
      sizeType: options.sizeType,
      camera: options.camera,
      maxDuration: options.maxDuration,
      success: resolve,
      fail: reject
    }
    if (platform === 'mp-weixin' && (accept === 'file' || accept === 'all')) {
      api.chooseMessageFile({ count, type: accept, extension: options.extension, success: resolve, fail: reject })
    } else if (accept === 'file' || accept === 'all') {
      api.chooseFile({ count, type: 'all', ...(platform === 'h5' ? { extension: options.extension } : {}), success: resolve, fail: reject })
    } else if (accept === 'media' || platform === 'mp-weixin') {
      api.chooseMedia({ ...common, mediaType: accept === 'media' ? ['image', 'video'] : [accept] })
    } else if (accept === 'video') {
      // 当前 x compressed 已废弃；选择原视频后显式压缩，false 保留原视频。
      api.chooseVideo({ ...common, compressed: false, ...(platform === 'h5' ? { extension: options.extension } : {}) })
    } else {
      api.chooseImage({ ...common, ...(platform === 'h5' ? { extension: options.extension } : {}) })
    }
  })
  const raw: NativeFile[] = result.tempFiles ?? [
    {
      tempFilePath: result.tempFilePath,
      size: result.size,
      duration: result.duration,
      name: result.name,
      thumbTempFilePath: result.thumbTempFilePath
    }
  ]
  let files: ChooseFile[] = raw
    .map((file) => {
      const path = file.path ?? file.tempFilePath ?? ''
      const type = accept === 'image' || accept === 'video' ? accept : mediaType({ path, name: file.name, type: file.fileType ?? file.type })
      return { path, name: file.name ?? '', size: file.size, type, thumb: type === 'image' ? path : file.thumbTempFilePath, duration: file.duration }
    })
    .filter((file) => file.path !== '')
  if (accept === 'file') files = files.filter((file) => file.type === 'file')
  if (options.extension?.length) {
    const extensions = options.extension.filter(Boolean).map((value) => value.toLowerCase().replace(/^\./, ''))
    files = files.filter((file) => extensions.includes((file.name || file.path).split(/[?#]/)[0].split('.').pop()?.toLowerCase() ?? ''))
  }
  files = files.slice(0, count)
  if (accept === 'video' && options.compressed && platform === 'app') {
    for (const file of files) {
      const compressed = await new Promise<{ tempFilePath: string; size: number }>((resolve, reject) =>
        api.compressVideo({ src: file.path, success: resolve, fail: reject })
      )
      file.path = compressed.tempFilePath
      file.size = compressed.size
    }
  }
  return files
}
/** 不传旧 uni-app 特有 fileType/fileName 参数给 x 原生 API。 */
export const defaultUpload: UploadMethod = (file, formData, options) => {
  const task = getUploadApi().uploadFile({
    url: options.action,
    filePath: file.url,
    name: options.name,
    header: options.header,
    formData,
    success(result) {
      const accepted = Array.isArray(options.statusCode) ? options.statusCode.includes(result.statusCode) : options.statusCode === result.statusCode
      if (accepted) options.onSuccess(result, file, formData)
      else options.onError({ ...result, errMsg: `HTTP ${result.statusCode}` }, file, formData)
    },
    fail(error) {
      options.onError(error, file, formData)
    }
  })
  task.onProgressUpdate?.((result) => options.onProgress(result, file))
  return task
}

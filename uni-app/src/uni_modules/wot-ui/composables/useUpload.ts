// #ifdef APP-HARMONY
import { useTranslate } from './useTranslate'
import { isVideoUrl } from '../common/util'
// #endif
import { isArray, isDef, isFunction } from '../common/util'
import type { ChooseFile, ChooseFileOption, UploadFileItem, UploadMethod, UploadStatusType, UploadSuccessStatus } from '../components/wd-upload/types'

export const UPLOAD_STATUS: Record<string, UploadStatusType> = {
  PENDING: 'pending',
  LOADING: 'loading',
  SUCCESS: 'success',
  FAIL: 'fail'
}

export interface UseUploadReturn {
  // 开始上传文件
  startUpload: (file: UploadFileItem, options: UseUploadOptions) => UniApp.UploadTask | void | Promise<void>
  // 中断上传
  abort: (task?: UniApp.UploadTask) => void
  // 上传状态常量
  UPLOAD_STATUS: Record<string, UploadStatusType>
  // 选择文件
  chooseFile: (options: ChooseFileOption) => Promise<ChooseFile[]>
}

export interface UseUploadOptions {
  // 上传地址
  action: string
  // 请求头
  header?: Record<string, any>
  // 文件对应的 key
  name?: string
  // 其它表单数据
  formData?: Record<string, any>
  // 文件类型 仅支付宝支持且在支付宝平台必填
  fileType?: 'image' | 'video' | 'audio'
  // 成功状态码
  statusCode?: UploadSuccessStatus
  // 文件状态的key
  statusKey?: string
  // 自定义上传方法
  uploadMethod?: UploadMethod
  // 上传成功回调
  onSuccess?: (res: UniApp.UploadFileSuccessCallbackResult, file: UploadFileItem, formData: Record<string, any>) => void
  // 上传失败回调
  onError?: (res: UniApp.GeneralCallbackResult, file: UploadFileItem, formData: Record<string, any>) => void
  // 上传进度回调
  onProgress?: (res: UniApp.OnProgressUpdateResult, file: UploadFileItem) => void
  // 是否自动中断之前的上传任务
  abortPrevious?: boolean
  // 根据文件拓展名过滤(H5支持全部类型过滤,微信小程序支持all和file时过滤,其余平台不支持)
  extension?: string[]
}

export function useUpload(): UseUploadReturn {
  let currentTask: UniApp.UploadTask | null = null

  // 中断上传
  const abort = (task?: UniApp.UploadTask) => {
    if (task) {
      task.abort()
    } else if (currentTask) {
      currentTask.abort()
      currentTask = null
    }
  }

  /**
   * 默认上传方法
   */
  const defaultUpload: UploadMethod = (file, formData, options) => {
    // 如果配置了自动中断,则中断之前的上传任务
    if (options.abortPrevious) {
      abort()
    }

    const uploadTask = uni.uploadFile({
      url: options.action,
      header: options.header,
      name: options.name,
      fileName: options.name,
      fileType: options.fileType,
      formData,
      filePath: file.url,
      success(res) {
        const successStatus = options.statusCode
        const isSuccess = isArray(successStatus) ? successStatus.includes(res.statusCode) : res.statusCode === successStatus
        if (isSuccess) {
          // 上传成功
          options.onSuccess(res, file, formData)
        } else {
          // 上传失败
          options.onError({ ...res, errMsg: res.errMsg || '' }, file, formData)
        }
      },
      fail(err) {
        // 上传失败
        options.onError(err, file, formData)
      }
    })

    currentTask = uploadTask

    // 获取当前文件加载的百分比
    uploadTask.onProgressUpdate((res) => {
      options.onProgress(res, file)
    })

    // 返回上传任务实例,让外部可以控制上传过程
    return uploadTask
  }

  /**
   * 开始上传文件
   */
  const startUpload = (file: UploadFileItem, options: UseUploadOptions) => {
    const {
      uploadMethod,
      formData = {},
      action,
      name = 'file',
      header = {},
      fileType = 'image',
      statusCode = 200,
      statusKey = 'status',
      abortPrevious = false
    } = options

    // 设置上传中状态
    file[statusKey] = UPLOAD_STATUS.LOADING

    const uploadOptions = {
      action,
      header,
      name,
      fileName: name,
      fileType,
      statusCode,
      abortPrevious,
      onSuccess: (res: UniApp.UploadFileSuccessCallbackResult, file: UploadFileItem, formData: Record<string, any>) => {
        // 更新文件状态
        file[statusKey] = UPLOAD_STATUS.SUCCESS
        currentTask = null
        options.onSuccess?.(res, file, formData)
      },
      onError: (error: UniApp.GeneralCallbackResult, file: UploadFileItem, formData: Record<string, any>) => {
        // 更新文件状态和错误信息
        file[statusKey] = UPLOAD_STATUS.FAIL
        file.error = error.errMsg
        currentTask = null
        options.onError?.(error, file, formData)
      },
      onProgress: (res: UniApp.OnProgressUpdateResult, file: UploadFileItem) => {
        // 更新上传进度
        file.percent = res.progress
        options.onProgress?.(res, file)
      }
    }

    // 返回上传任务实例,支持外部获取uploadTask进行操作
    if (isFunction(uploadMethod)) {
      return uploadMethod(file, formData, uploadOptions)
    } else {
      return defaultUpload(file, formData, uploadOptions)
    }
  }

  /**
   * 格式化图片信息
   */
  function formatImage(res: UniApp.ChooseImageSuccessCallbackResult): ChooseFile[] {
    // #ifdef MP-DINGTALK
    // 钉钉文件在files中
    res.tempFiles = isDef((res as any).files) ? (res as any).files : res.tempFiles
    // #endif
    if (isArray(res.tempFiles)) {
      return res.tempFiles.map((item: any) => ({
        path: item.path || '',
        name: item.name || '',
        size: item.size,
        type: 'image' as ChooseFile['type'],
        thumb: item.path || ''
      }))
    }
    return [
      {
        path: (res.tempFiles as any).path || '',
        name: (res.tempFiles as any).name || '',
        size: (res.tempFiles as any).size,
        type: 'image',
        thumb: (res.tempFiles as any).path || ''
      }
    ]
  }

  /**
   * 格式化视频信息
   */
  function formatVideo(res: UniApp.ChooseVideoSuccess): ChooseFile[] {
    return [
      {
        path: res.tempFilePath || (res as any).filePath || '',
        name: res.name || '',
        size: res.size,
        type: 'video',
        thumb: (res as any).thumbTempFilePath || '',
        duration: res.duration
      }
    ]
  }

  // #ifdef APP-PLUS || APP-HARMONY
  // iOS 图片的 size 可能是解码后的内存占用，App 视频的 size 则以 KB 表示。
  async function getAppMediaSize(item: UniApp.ChooseMediaSuccessCallbackResult['tempFiles'][number] & { byteSize?: number }) {
    if (item.tempFilePath && isFunction(uni.getFileInfo)) {
      const size = await new Promise<number>((resolve, reject) => {
        uni.getFileInfo({ filePath: item.tempFilePath, success: (info) => resolve(info.size), fail: reject })
      }).catch(() => undefined)
      if (isDef(size) && Number.isFinite(size) && size >= 0) return size
    }
    if (isDef(item.byteSize) && Number.isFinite(item.byteSize) && item.byteSize >= 0) return item.byteSize
    return item.fileType === 'video' ? Math.round(item.size * 1024) : item.size
  }
  // #endif

  /**
   * 格式化媒体信息，保留选择顺序。微信选择器已返回字节数。
   */
  function formatMedia(res: UniApp.ChooseMediaSuccessCallbackResult): Promise<ChooseFile[]> {
    return Promise.all(
      res.tempFiles.map(async (item) => {
        let type = item.fileType
        // #ifdef APP-HARMONY
        // 旧版鸿蒙混选会将视频也标为图片，且此时 size 已是字节数。
        if (type === 'image' && isVideoUrl(item.tempFilePath)) type = 'video'
        // #endif
        let size = item.size
        // #ifdef APP-PLUS || APP-HARMONY
        size = await getAppMediaSize(item)
        // #endif
        return {
          type,
          path: item.tempFilePath,
          thumb: type === 'video' ? item.thumbTempFilePath : item.tempFilePath,
          size,
          duration: item.duration
        }
      })
    )
  }

  /**
   * 选择文件
   */
  function chooseFile({
    multiple,
    sizeType,
    sourceType,
    albumPicker,
    maxCount,
    accept,
    compressed,
    maxDuration,
    camera,
    extension
  }: ChooseFileOption): Promise<ChooseFile[]> {
    return new Promise((resolve, reject) => {
      switch (accept) {
        case 'image':
          // #ifdef MP-WEIXIN
          uni.chooseMedia({
            count: multiple ? maxCount : 1,
            mediaType: ['image'],
            sourceType,
            sizeType,
            camera,
            success: (res) => resolve(formatMedia(res)),
            fail: reject
          })
          // #endif
          // #ifndef MP-WEIXIN
          uni.chooseImage({
            count: multiple ? maxCount : 1,
            sizeType,
            sourceType,
            // #ifdef H5
            extension,
            // #endif
            success: (res) => resolve(formatImage(res)),
            fail: reject
          })
          // #endif
          break
        case 'video':
          // #ifdef MP-WEIXIN
          uni.chooseMedia({
            count: multiple ? maxCount : 1,
            mediaType: ['video'],
            sourceType,
            camera,
            maxDuration,
            success: (res) => resolve(formatMedia(res)),
            fail: reject
          })
          // #endif
          // #ifndef MP-WEIXIN
          uni.chooseVideo({
            sourceType,
            compressed,
            maxDuration,
            camera,
            // #ifdef H5
            extension,
            // #endif
            success: (res) => resolve(formatVideo(res)),
            fail: reject
          })
          // #endif
          break
        // #ifdef MP-WEIXIN || APP-PLUS || APP-HARMONY
        case 'media': {
          // #ifdef APP-HARMONY
          const albumOnly = sourceType?.length === 1 && sourceType[0] === 'album'
          if (albumOnly && isFunction(albumPicker)) {
            const count = multiple ? maxCount || 9 : 1
            // 先转换为 JS Promise，避免 UTS 跨端回调丢失 then 的返回值。
            resolve(
              Promise.resolve(albumPicker(count)).then((files) => {
                if (!files.length) return Promise.reject({ errMsg: 'chooseMedia:fail cancel' })
                return files.slice(0, count)
              })
            )
            return
          }
          // #endif
          if (!isFunction(uni.chooseMedia)) {
            reject(new Error('uni.chooseMedia is not available'))
            return
          }
          const options: UniApp.ChooseMediaOption = {
            count: multiple ? maxCount : 1,
            mediaType: ['image', 'video'],
            sourceType,
            sizeType,
            camera,
            maxDuration,
            success: (res) => {
              // #ifdef APP-HARMONY
              // 从鸿蒙图库返回时也可能成功回调空列表。
              if (!res.tempFiles.length) {
                reject({ errMsg: 'chooseMedia:fail cancel' })
                return
              }
              // #endif
              resolve(formatMedia(res))
            },
            fail: reject
          }
          // #ifdef APP-HARMONY
          // 鸿蒙混选会忽略仅相册限制，先选媒体类型再打开对应图库。
          if (albumOnly) {
            const { translate } = useTranslate('upload')
            uni.showActionSheet({
              itemList: [translate('image'), translate('video')],
              success: ({ tapIndex }) => uni.chooseMedia({ ...options, mediaType: [tapIndex === 0 ? 'image' : 'video'] }),
              fail: reject
            })
            return
          }
          // #endif
          uni.chooseMedia(options)
          break
        }
        // #endif
        // #ifdef MP-WEIXIN
        case 'file':
          uni.chooseMessageFile({
            count: multiple ? (isDef(maxCount) ? maxCount : 100) : 1,
            type: accept,
            extension,
            success: (res) => resolve(res.tempFiles),
            fail: reject
          })
          break
        // #endif
        case 'all':
          // #ifdef H5
          uni.chooseFile({
            count: multiple ? maxCount : 1,
            type: accept,
            extension,
            success: (res) => resolve(res.tempFiles as ChooseFile[]),
            fail: reject
          })
          // #endif
          // #ifdef MP-WEIXIN
          uni.chooseMessageFile({
            count: multiple ? Number(maxCount) : 1,
            type: accept,
            extension,
            success: (res) => resolve(res.tempFiles),
            fail: reject
          })
          // #endif

          break
        default:
          // #ifdef MP-WEIXIN
          uni.chooseMedia({
            count: multiple ? maxCount : 1,
            mediaType: ['image'],
            sourceType,
            sizeType,
            camera,
            success: (res) => resolve(formatMedia(res)),
            fail: reject
          })
          // #endif
          // #ifndef MP-WEIXIN
          uni.chooseImage({
            count: multiple ? maxCount : 1,
            sizeType,
            sourceType,
            // #ifdef H5
            extension,
            // #endif
            success: (res) => resolve(formatImage(res)),
            fail: reject
          })
          // #endif
          break
      }
    })
  }

  return {
    startUpload,
    abort,
    UPLOAD_STATUS,
    chooseFile
  }
}

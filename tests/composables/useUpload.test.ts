import { useUpload } from '@/uni_modules/wot-ui/composables/useUpload'
import type { UploadFileItem } from '@/uni_modules/wot-ui/components/wd-upload/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock uni API
const mockUploadTask = {
  abort: vi.fn(),
  onProgressUpdate: vi.fn((callback) => {
    callback({ progress: 50 })
  })
}

const isWechat = process.env.UNI_PLATFORM === 'mp-weixin'
const isApp = ['app', 'app-plus', 'app-harmony'].includes(process.env.UNI_PLATFORM || '')
const isHarmony = process.env.UNI_PLATFORM === 'app-harmony'
const getFileInfo = vi.fn()
const showActionSheet = vi.fn()
const pickers = {
  chooseMedia: vi.fn(),
  chooseImage: vi.fn(),
  chooseVideo: vi.fn(),
  chooseFile: vi.fn(),
  chooseMessageFile: vi.fn()
}
const imagePicker = isWechat ? pickers.chooseMedia : pickers.chooseImage
const videoPicker = isWechat ? pickers.chooseMedia : pickers.chooseVideo

// 使用 vi.stubGlobal 来模拟全局对象
vi.stubGlobal('uni', {
  uploadFile: vi.fn((options) => {
    const { success, fail } = options
    if (options.url.includes('success')) {
      success?.({ statusCode: 200, data: 'success' })
    } else {
      fail?.({ errMsg: 'upload failed' })
    }
    return mockUploadTask
  }),
  showActionSheet,
  getFileInfo,
  ...pickers
})

describe('useUpload', () => {
  const { startUpload, abort, chooseFile, UPLOAD_STATUS } = useUpload()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 测试基本上传功能
  it('should upload file successfully', async () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const onSuccess = vi.fn()
    const onProgress = vi.fn()

    await startUpload(file, {
      action: 'https://api.example.com/success',
      name: 'file',
      onSuccess,
      onProgress
    })

    expect(file.status).toBe(UPLOAD_STATUS.SUCCESS)
    expect(onSuccess).toHaveBeenCalled()
    expect(onProgress).toHaveBeenCalledWith({ progress: 50 }, file)
  })

  // 测试上传失败场景
  it('should handle upload failure', async () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const onError = vi.fn()

    await startUpload(file, {
      action: 'https://api.example.com/fail',
      name: 'file',
      onError
    })

    expect(file.status).toBe(UPLOAD_STATUS.FAIL)
    expect(file.error).toBe('upload failed')
    expect(onError).toHaveBeenCalled()
  })

  // 测试自定义上传方法
  it('should use custom upload method', async () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const customUpload = vi.fn()

    await startUpload(file, {
      action: 'https://api.example.com',
      uploadMethod: customUpload
    })

    expect(customUpload).toHaveBeenCalledWith(
      file,
      {},
      expect.objectContaining({
        action: 'https://api.example.com'
      })
    )
  })

  // 测试中断上传
  it('should abort upload task', () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    startUpload(file, {
      action: 'https://api.example.com/success',
      abortPrevious: true
    })

    abort()
    expect(mockUploadTask.abort).toHaveBeenCalled()
  })

  // 测试自动中断之前的上传任务
  it('should abort previous upload when abortPrevious is true', async () => {
    const file1: UploadFileItem = {
      url: 'file://temp/image1.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const file2: UploadFileItem = {
      url: 'file://temp/image2.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    await startUpload(file1, {
      action: 'https://api.example.com/success',
      abortPrevious: true
    })

    await startUpload(file2, {
      action: 'https://api.example.com/success',
      abortPrevious: true
    })

    expect(mockUploadTask.abort).toHaveBeenCalledTimes(1)
  })

  // 测试请求头和表单数据的传递
  it('should pass custom headers and formData', () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const customHeaders = { 'X-Custom-Header': 'test' }
    const customFormData = { field: 'value' }

    startUpload(file, {
      action: 'https://api.example.com/success',
      header: customHeaders,
      formData: customFormData
    })

    expect(uni.uploadFile).toHaveBeenCalledWith(
      expect.objectContaining({
        header: customHeaders,
        formData: customFormData
      })
    )
  })

  // 测试特定文件类型上传
  it('should handle specific file types', () => {
    const file: UploadFileItem = {
      url: 'file://temp/video.mp4',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    startUpload(file, {
      action: 'https://api.example.com/success',
      fileType: 'video'
    })

    expect(uni.uploadFile).toHaveBeenCalledWith(
      expect.objectContaining({
        fileType: 'video'
      })
    )
  })

  // 测试自定义状态码
  it('should handle custom status code', async () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const onSuccess = vi.fn()
    const onError = vi.fn()

    await startUpload(file, {
      action: 'https://api.example.com/success',
      statusCode: 201,
      onSuccess,
      onError
    })

    // 由于mock返回200，使用201作为成功状态码应该触发错误回调
    expect(onError).toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('should handle status code array', async () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const onSuccess = vi.fn()
    const onError = vi.fn()

    await startUpload(file, {
      action: 'https://api.example.com/success',
      statusCode: [200, 201],
      onSuccess,
      onError
    })

    expect(onSuccess).toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  // 测试自定义状态字段
  it('should use custom status key', async () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      customStatus: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    await startUpload(file, {
      action: 'https://api.example.com/success',
      statusKey: 'customStatus'
    })

    expect(file.customStatus).toBe(UPLOAD_STATUS.SUCCESS)
  })

  // 测试具体任务的中断
  it('should abort specific upload task', () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const task = startUpload(file, {
      action: 'https://api.example.com/success'
    })

    abort(task as UniApp.UploadTask)
    expect(mockUploadTask.abort).toHaveBeenCalled()
  })

  // 测试进度回调的详细信息
  it('should provide detailed progress information', () => {
    const file: UploadFileItem = {
      url: 'file://temp/image.png',
      status: UPLOAD_STATUS.PENDING,
      percent: 0,
      uid: 1
    }

    const onProgress = vi.fn()

    mockUploadTask.onProgressUpdate = vi.fn((callback) => {
      callback({
        progress: 50,
        totalBytesSent: 5000,
        totalBytesExpectedToSend: 10000
      })
    })

    startUpload(file, {
      action: 'https://api.example.com/success',
      onProgress
    })

    expect(onProgress).toHaveBeenCalledWith(
      expect.objectContaining({
        progress: 50,
        totalBytesSent: 5000,
        totalBytesExpectedToSend: 10000
      }),
      file
    )
  })

  // 测试选择图片文件
  it.each(['image', undefined] as const)('uses the image picker for accept = %s', async (accept) => {
    const images = [
      { path: 'temp/image1.jpg', size: 1024 },
      { path: 'temp/image2.jpg', size: 2048 }
    ]
    imagePicker.mockImplementationOnce(({ success }) =>
      success({ tempFiles: isWechat ? images.map(({ path, size }) => ({ tempFilePath: path, fileType: 'image', size, duration: 0 })) : images })
    )

    const files = await chooseFile({
      accept,
      multiple: true,
      maxCount: 9,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 60,
      camera: 'back'
    })

    expect(files).toHaveLength(2)
    expect(files[0]).toEqual({
      path: 'temp/image1.jpg',
      size: 1024,
      type: 'image',
      thumb: 'temp/image1.jpg',
      ...(isWechat ? { duration: 0 } : { name: '' })
    })
  })

  // 测试选择视频文件
  it('should choose video file', async () => {
    const video = { tempFilePath: 'temp/video.mp4', thumbTempFilePath: 'temp/thumb.jpg', size: 10240, duration: 15 }
    videoPicker.mockImplementationOnce(({ success }) => success(isWechat ? { tempFiles: [{ ...video, fileType: 'video' }] } : video))

    const files = await chooseFile({
      accept: 'video',
      multiple: false,
      maxCount: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 60,
      camera: 'back'
    })

    expect(files).toHaveLength(1)
    expect(files[0]).toEqual({
      path: 'temp/video.mp4',
      size: 10240,
      type: 'video',
      thumb: 'temp/thumb.jpg',
      duration: 15,
      ...(isWechat ? {} : { name: '' })
    })
  })

  describe.runIf(isApp || isWechat)('media picker', () => {
    it('preserves order, file types, byte sizes and the video thumbnail', async () => {
      const image = { tempFilePath: 'temp/image.jpg', fileType: 'image', size: isApp ? 97880832 : 7690778 }
      const video = {
        tempFilePath: 'temp/video.mp4',
        fileType: 'video',
        thumbTempFilePath: 'temp/thumb.jpg',
        size: isApp ? 6058.148 : 6203544,
        duration: 15
      }
      pickers.chooseMedia.mockImplementationOnce(({ success }) => success({ tempFiles: [image, video], type: 'mix' }))
      getFileInfo.mockImplementation(({ filePath, success }) => success({ size: filePath === image.tempFilePath ? 7690778 : 6203544 }))

      const files = await chooseFile({ accept: 'media', multiple: true, maxCount: 5, sourceType: ['album', 'camera'], sizeType: ['compressed'] })
      expect(pickers.chooseMedia).toHaveBeenCalledWith(
        expect.objectContaining({ count: 5, mediaType: ['image', 'video'], sourceType: ['album', 'camera'], sizeType: ['compressed'] })
      )
      expect(getFileInfo).toHaveBeenCalledTimes(isApp ? 2 : 0)
      expect(files).toEqual([
        { path: image.tempFilePath, type: 'image', thumb: image.tempFilePath, size: 7690778 },
        { path: video.tempFilePath, type: 'video', thumb: video.thumbTempFilePath, size: 6203544, duration: 15 }
      ])
    })

    it.runIf(isHarmony)('uses the optional album picker independently of uni.chooseMedia', async () => {
      const files = [
        { path: '/cache/movie.mp4', type: 'video', size: 4710 },
        { path: '/cache/picture.png', type: 'image', size: 160044 }
      ]
      const albumPicker = vi.fn().mockResolvedValue(files)
      const original = uni.chooseMedia
      try {
        Reflect.deleteProperty(uni, 'chooseMedia')
        const result = await chooseFile({ accept: 'media', sourceType: ['album'], multiple: true, maxCount: 2, albumPicker })
        expect(albumPicker).toHaveBeenCalledWith(2)
        expect(result).toEqual(files)
        expect(showActionSheet).not.toHaveBeenCalled()
        expect(getFileInfo).not.toHaveBeenCalled()
      } finally {
        uni.chooseMedia = original
      }
    })

    it.runIf(isHarmony)('keeps the selection when a native thenable drops the JS callback return value', async () => {
      const first = { path: '/cache/first.png', type: 'image', size: 256 }
      const albumPicker = vi.fn().mockReturnValue({
        then(onSelected: (files: (typeof first)[]) => void) {
          onSelected([first, { ...first, path: '/cache/second.png' }])
          return Promise.resolve()
        }
      })
      const files = await chooseFile({ accept: 'media', sourceType: ['album'], albumPicker })
      expect(files).toEqual([first])
    })

    it.skipIf(isHarmony)('ignores the HarmonyOS album picker on other platforms', async () => {
      const albumPicker = vi.fn()
      const cancel = { errMsg: 'chooseMedia:fail cancel' }
      pickers.chooseMedia.mockImplementationOnce(({ fail }) => fail(cancel))
      await expect(chooseFile({ accept: 'media', sourceType: ['album'], albumPicker })).rejects.toBe(cancel)
      expect(albumPicker).not.toHaveBeenCalled()
    })

    it.runIf(isHarmony)('does not open another picker after cancellation or failure', async () => {
      const error = new Error('Album unavailable')
      const albumPicker = vi.fn().mockResolvedValueOnce([]).mockRejectedValueOnce(error)
      const options = { accept: 'media', albumPicker } as const
      await expect(chooseFile({ ...options, sourceType: ['album'] })).rejects.toEqual({ errMsg: 'chooseMedia:fail cancel' })
      await expect(chooseFile({ ...options, sourceType: ['album'], multiple: true })).rejects.toBe(error)
      expect(albumPicker.mock.calls).toEqual([[1], [9]])
      expect(showActionSheet).not.toHaveBeenCalled()
      expect(pickers.chooseMedia).not.toHaveBeenCalled()
    })

    it('leaves the default media sources unchanged when an album picker is provided', async () => {
      const albumPicker = vi.fn()
      const cancel = { errMsg: 'chooseMedia:fail cancel' }
      pickers.chooseMedia.mockImplementationOnce(({ fail }) => fail(cancel))
      await expect(chooseFile({ accept: 'media', sourceType: ['album', 'camera'], albumPicker })).rejects.toBe(cancel)
      expect(albumPicker).not.toHaveBeenCalled()
    })

    it.runIf(isHarmony).each(['image', 'video'])('restricts the HarmonyOS album to %s without offering the camera', async (type) => {
      showActionSheet.mockImplementationOnce(({ success }) => success({ tapIndex: type === 'image' ? 0 : 1 }))
      pickers.chooseMedia.mockImplementationOnce(({ success }) => success({ tempFiles: [{ tempFilePath: 'temp/file', fileType: type, size: 1 }] }))
      getFileInfo.mockImplementationOnce(({ success }) => success({ size: 1024 }))
      const files = await chooseFile({ accept: 'media', sourceType: ['album'], multiple: true, maxCount: 3 })
      expect(showActionSheet).toHaveBeenCalledWith(expect.objectContaining({ itemList: ['图片', '视频'] }))
      expect(pickers.chooseMedia).toHaveBeenCalledWith(expect.objectContaining({ sourceType: ['album'], mediaType: [type], count: 3 }))
      expect(files[0]).toMatchObject({ type, size: 1024 })
    })

    it.runIf(isHarmony)('propagates album menu cancellation without opening a picker', async () => {
      const cancel = { errMsg: 'showActionSheet:fail cancel' }
      showActionSheet.mockImplementationOnce(({ fail }) => fail(cancel))
      await expect(chooseFile({ accept: 'media', sourceType: ['album'] })).rejects.toBe(cancel)
      expect(pickers.chooseMedia).not.toHaveBeenCalled()
    })

    it.runIf(isHarmony)('preserves a camera-only source', async () => {
      const cancel = { errMsg: 'chooseMedia:fail cancel' }
      pickers.chooseMedia.mockImplementationOnce(({ fail }) => fail(cancel))
      await expect(chooseFile({ accept: 'media', sourceType: ['camera'], camera: 'front' })).rejects.toBe(cancel)
      expect(showActionSheet).not.toHaveBeenCalled()
      expect(pickers.chooseMedia).toHaveBeenCalledWith(
        expect.objectContaining({ sourceType: ['camera'], camera: 'front', mediaType: ['image', 'video'] })
      )
    })

    it.runIf(isHarmony)('keeps byte sizes when an older HarmonyOS picker labels a video as an image', async () => {
      const item = { tempFilePath: 'file://media/Photo/1/VID_1.MP4', fileType: 'image', size: 4710 }
      pickers.chooseMedia.mockImplementationOnce(({ success }) => success({ tempFiles: [item] }))
      getFileInfo.mockImplementationOnce(({ fail }) => fail({ errMsg: 'getFileInfo:fail' }))
      const files = await chooseFile({ accept: 'media' })
      expect(files[0]).toMatchObject({ type: 'video', size: 4710, path: item.tempFilePath })
      expect(files[0].thumb).toBeFalsy()
    })

    it.runIf(isApp)('falls back to bytes for images, byteSize or KB for videos when file info fails', async () => {
      const tempFiles = [
        { tempFilePath: 'content://image/1', fileType: 'image', size: 1536 },
        { tempFilePath: 'content://video/2', fileType: 'video', size: 2, byteSize: 2049 },
        { tempFilePath: 'content://video/3', fileType: 'video', size: 2.5 }
      ]
      pickers.chooseMedia.mockImplementationOnce(({ success }) => success({ tempFiles }))
      getFileInfo.mockImplementation(({ fail }) => fail({ errMsg: 'getFileInfo:fail' }))
      const files = await chooseFile({ accept: 'media', multiple: true })
      expect(files.map((file) => file.size)).toEqual([1536, 2049, 2560])
    })

    it('propagates picker cancellation without reading files', async () => {
      const cancel = { errMsg: 'chooseMedia:fail cancel' }
      pickers.chooseMedia.mockImplementationOnce(({ fail }) => fail(cancel))
      await expect(chooseFile({ accept: 'media' })).rejects.toBe(cancel)
      expect(pickers.chooseMedia).toHaveBeenCalledWith(expect.objectContaining({ count: 1 }))
      expect(getFileInfo).not.toHaveBeenCalled()
    })

    it('rejects if the runtime does not support chooseMedia', async () => {
      const chooseMedia = uni.chooseMedia
      try {
        Object.assign(uni, { chooseMedia: undefined })
        await expect(chooseFile({ accept: 'media' })).rejects.toThrow('uni.chooseMedia is not available')
      } finally {
        uni.chooseMedia = chooseMedia
      }
    })
  })

  // 测试选择文件失败的情况
  it('should handle choose file failure', async () => {
    imagePicker.mockImplementationOnce(({ fail }) => fail(new Error('Permission denied')))

    await expect(
      chooseFile({
        accept: 'image',
        multiple: false,
        maxCount: 1,
        sizeType: ['original', 'compressed'],
        sourceType: ['album', 'camera'],
        compressed: true,
        maxDuration: 60,
        camera: 'back'
      })
    ).rejects.toThrow('Permission denied')
  })

  // 测试多选限制
  it('should respect maxCount limit', async () => {
    imagePicker.mockImplementationOnce(({ success }) => success({ tempFiles: [] }))

    await chooseFile({
      accept: 'image',
      multiple: true,
      maxCount: 3,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 60,
      camera: 'back'
    })

    expect(imagePicker).toHaveBeenCalledWith(
      expect.objectContaining({
        count: 3,
        sizeType: ['original', 'compressed'],
        sourceType: ['album', 'camera']
      })
    )
  })

  // 测试文件来源限制
  it('should respect sourceType option', async () => {
    imagePicker.mockImplementationOnce(({ success }) => success({ tempFiles: [] }))

    await chooseFile({
      accept: 'image',
      multiple: false,
      maxCount: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['camera'],
      compressed: true,
      maxDuration: 60,
      camera: 'back'
    })

    expect(imagePicker).toHaveBeenCalledWith(
      expect.objectContaining({
        count: 1,
        sizeType: ['original', 'compressed'],
        sourceType: ['camera']
      })
    )
  })

  it.runIf(isWechat || (process.env.UNI_PLATFORM || 'h5') === 'h5')('should choose all file types with the platform picker', async () => {
    const file = { path: 'temp/file.txt', size: 512, name: 'file.txt', ...(isWechat ? { type: 'file' } : {}) }
    const filePicker = isWechat ? pickers.chooseMessageFile : pickers.chooseFile
    filePicker.mockImplementationOnce(({ success }) => success({ tempFiles: [file] }))

    const files = await chooseFile({
      accept: 'all',
      multiple: true,
      maxCount: 100,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 60,
      camera: 'back'
    })

    expect(filePicker).toHaveBeenCalledWith(
      expect.objectContaining({
        count: 100,
        type: 'all'
      })
    )
    expect(files).toEqual([file])
  })
})

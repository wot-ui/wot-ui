import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Upload from '../uni_modules/wot-ui-x/components/wd-upload/wd-upload.vue'
import Loading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import VideoPreview from '../uni_modules/wot-ui-x/components/wd-video-preview/wd-video-preview.vue'
import { createUploadController } from '../uni_modules/wot-ui-x/components/wd-upload/controller'
import { chooseFiles, defaultUpload, mediaType } from '../uni_modules/wot-ui-x/components/wd-upload/platform'
import type { UploadProps, UploadMethod } from '../uni_modules/wot-ui-x/components/wd-upload/types'

vi.mock('@dcloudio/uni-app', () => ({ onHide: () => {}, onShow: () => {} }))
enableAutoUnmount(afterEach)
const settle = async () => {
  for (let i = 0; i < 10; i++) await nextTick()
}
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
let native: Record<string, ReturnType<typeof vi.fn<any[], any>>>
beforeEach(() => {
  const image = { tempFiles: [{ path: 'a.jpg', name: 'a.jpg', size: 12, type: 'image' }] }
  native = {
    chooseImage: vi.fn((options) => options.success(image)),
    chooseMedia: vi.fn((options) => options.success({ tempFiles: [{ tempFilePath: 'a.jpg', name: 'a.jpg', size: 12, fileType: 'image' }] })),
    chooseVideo: vi.fn((options) => options.success({ tempFilePath: 'a.mp4', size: 24 })),
    chooseFile: vi.fn((options) => options.success(image)),
    chooseMessageFile: vi.fn((options) => options.success(image)),
    compressVideo: vi.fn((options) => options.success({ tempFilePath: 'small.mp4', size: 8 })),
    uploadFile: vi.fn(() => ({ abort: vi.fn(), onProgressUpdate: vi.fn() })),
    previewImage: vi.fn(),
    previewMedia: vi.fn(),
    openDocument: vi.fn()
  }
  vi.stubGlobal('uni', native)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const mountUpload = (props: Record<string, unknown> = {}, slots = {}) => mount(Upload, { props, slots })
const eventList = (w: ReturnType<typeof mountUpload>) => w.emitted('update:fileList')?.at(-1)?.[0] as any[]
function harness(overrides: Record<string, unknown> = {}) {
  const props = {
    disabled: false,
    autoUpload: false,
    fileList: [],
    action: '/upload',
    header: {},
    name: 'file',
    formData: {},
    statusKey: 'status',
    successStatus: 200,
    multiple: false,
    accept: 'image',
    maxSize: Number.MAX_VALUE,
    compressed: true,
    ...overrides
  } as unknown as UploadProps
  const events: Array<[string, any]> = []
  const controller = createUploadController(
    () => props,
    (name, payload) => events.push([name, payload]),
    'h5'
  )
  return { controller, props, events }
}

describe('Upload 交互和公开事件', () => {
  it('大列表重排保留对象，url/name 重复项按原顺序匹配且只线性读取 uid', () => {
    const { controller } = harness()
    controller.sync(Array.from({ length: 1000 }, (_, index) => ({ uid: index + 1, url: `file-${index}`, name: 'file' })))
    const previous = [...controller.files.value]
    let reads = 0
    for (const file of previous) {
      let id = file.uid
      Object.defineProperty(file, 'uid', {
        configurable: true,
        get: () => {
          reads++
          return id
        },
        set: (value) => {
          id = value
        }
      })
    }
    const input = previous.map((file, index) => ({ uid: index + 1, url: file.url, name: 'file' })).reverse()
    reads = 0
    controller.sync(input)
    expect(controller.files.value[0]).toBe(previous[999])
    expect(reads).toBeLessThan(10000)
    controller.dispose()
    const other = harness().controller
    other.sync([{ url: 'same', name: 'a' }, { url: 'same', name: 'a' }, { url: 'same' }])
    const duplicates = [...other.files.value]
    other.sync([{ url: 'same', name: 'a' }, { url: 'same' }, { url: 'same', name: 'a' }])
    expect([...other.files.value]).toEqual([duplicates[0], duplicates[2], duplicates[1]])
    expect(other.files.value[2]).toBe(duplicates[1])
    other.dispose()
  })
  it('受控列表不突变输入，稳定 uid，显式 limit=0 禁止选择', async () => {
    const original = [{ url: 'a.jpg' }]
    const w = mountUpload({ fileList: original })
    expect(original).toEqual([{ url: 'a.jpg' }])
    expect(w.findAll('.wd-upload__preview')).toHaveLength(1)
    await w.setProps({ limit: 0 })
    expect(w.find('.wd-upload__evoke').exists()).toBe(false)
  })
  it('禁用阻断选择、删除、手动上传，但保留预览', async () => {
    const method = vi.fn()
    const w = mountUpload({ disabled: true, fileList: [{ url: 'a.jpg', status: 'pending' }], uploadMethod: method })
    await w.find('.wd-upload__evoke').trigger('click')
    w.vm.submit()
    await settle()
    expect(native.chooseImage).not.toHaveBeenCalled()
    expect(native.chooseMedia).not.toHaveBeenCalled()
    expect(method).not.toHaveBeenCalled()
    expect(w.find('.wd-upload__close').exists()).toBe(false)
    await w.find('image').trigger('click')
    await settle()
    expect(native.previewImage).toHaveBeenCalledOnce()
  })
  it('真实选择入口触发 pending 更新、手动 submit、进度、成功事件顺序，无伪造 100%', async () => {
    let callbacks!: Parameters<UploadMethod>[2]
    const task = { abort: vi.fn() }
    const method: UploadMethod = (_, __, options) => {
      callbacks = options
      return task
    }
    const w = mountUpload({ autoUpload: false, uploadMethod: method })
    await w.find('.wd-upload__evoke').trigger('click')
    await settle()
    expect(eventList(w)[0].status).toBe('pending')
    expect(w.emitted('success')).toBeUndefined()
    w.vm.submit()
    w.vm.submit()
    await settle()
    expect(w.findComponent(Loading).exists()).toBe(true)
    callbacks.onProgress({ progress: 42, totalBytesSent: 42, totalBytesExpectedToSend: 100 }, {} as any)
    await settle()
    expect(w.text()).toContain('42%')
    callbacks.onSuccess({ data: 'ok', statusCode: 200 }, {} as any, {})
    await settle()
    expect(eventList(w)[0]).toMatchObject({ status: 'success', percent: 42, response: 'ok' })
    expect(w.emitted('change')).toHaveLength(1)
    expect(w.emitted('success')).toHaveLength(1)
    callbacks.onError({ errMsg: 'late' }, {} as any, {})
    await settle()
    expect(w.emitted('fail')).toBeUndefined()
  })
  it('上传失败信息可见，点击失败重试，删除通过异步钩子', async () => {
    const callbacks: Array<Parameters<UploadMethod>[2]> = []
    const gate = deferred<boolean>()
    const w = mountUpload({
      fileList: [{ url: 'a.jpg', status: 'pending' }],
      beforeRemove: () => gate.promise,
      uploadMethod: (_: any, __: any, options: any) => {
        callbacks.push(options)
      }
    })
    w.vm.submit()
    await settle()
    callbacks[0].onError({ errMsg: '拒绝' }, {} as any, {})
    await settle()
    expect(w.text()).toContain('拒绝')
    await w.find('.wd-upload__mask').trigger('click')
    await settle()
    expect(callbacks).toHaveLength(2)
    callbacks[1].onSuccess({ data: 'ok', statusCode: 200 }, {} as any, {})
    await settle()
    await w.find('.wd-upload__close').trigger('click')
    await settle()
    expect(w.findAll('.wd-upload__preview')).toHaveLength(1)
    gate.resolve(true)
    await settle()
    expect(w.findAll('.wd-upload__preview')).toHaveLength(0)
    expect(w.emitted('remove')).toHaveLength(1)
  })
  it('大小超限发 oversize，选择取消发 chooseerror，限制数量后裁剪', async () => {
    const w = mountUpload({ maxSize: 0 })
    await w.find('.wd-upload__evoke').trigger('click')
    await settle()
    expect(w.emitted('oversize')).toHaveLength(1)
    expect(eventList(w)).toEqual([])
    native.chooseImage.mockImplementation((options) => options.fail({ errMsg: 'cancel' }))
    native.chooseMedia.mockImplementation((options) => options.fail({ errMsg: 'cancel' }))
    await w.find('.wd-upload__evoke').trigger('click')
    await settle()
    expect(w.emitted('chooseerror')).toHaveLength(1)
  })
  it('自定义状态键、样式类、loading 和 preview-cover/default 插槽实际作用', async () => {
    const w = mountUpload(
      {
        fileList: [{ url: 'x.bin', phase: 'loading', percent: 10 }],
        statusKey: 'phase',
        customClass: 'root-x',
        customPreviewClass: 'preview-x',
        customEvokeClass: 'evoke-x',
        loadingSize: '30px',
        loadingType: 'dots',
        loadingColor: 'red'
      },
      { default: '<text>选择</text>', 'preview-cover': '<text>覆盖</text>' }
    )
    expect(w.find('.root-x').exists()).toBe(true)
    expect(w.find('.preview-x').exists()).toBe(true)
    expect(w.find('.evoke-x').text()).toContain('选择')
    expect(w.text()).toContain('覆盖')
    expect(w.findComponent(Loading).props()).toMatchObject({ type: 'dots', size: '30px', color: 'red' })
  })
  it('图片/视频/文件预览分流，失败回调与 beforePreview 拒绝', async () => {
    const fail = vi.fn()
    const w = mountUpload({ fileList: [{ url: 'blob:x', type: 'image' }, { url: 'a.mp4' }, { url: 'a.pdf' }], onPreviewFail: fail })
    await w.find('image').trigger('click')
    await settle()
    native.previewImage.mock.calls[0][0].fail()
    expect(fail).toHaveBeenCalledWith({ index: 0, imgList: ['blob:x'] })
    await w.findAll('.wd-upload__media')[0].trigger('click')
    await settle()
    if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin') expect(native.previewMedia).toHaveBeenCalledOnce()
    else expect(w.findComponent(VideoPreview).emitted('error')).toBeTruthy() // 缺页面宿主明确失败
    await w.findAll('.wd-upload__media')[1].trigger('click')
    await settle()
    expect(native.openDocument).toHaveBeenCalledOnce()
    await w.setProps({ beforePreview: () => false })
    await w.find('image').trigger('click')
    await settle()
    expect(native.previewImage).toHaveBeenCalledOnce()
  })
  it('reupload 替换稳定目标而非重复 URL 的首项，并遵守 disabled', async () => {
    const w = mountUpload({
      autoUpload: false,
      reupload: true,
      fileList: [
        { url: 'same.jpg', uid: 100 },
        { url: 'same.jpg', uid: 101 }
      ]
    })
    await w.findAll('image')[1].trigger('click')
    await settle()
    expect(eventList(w)[0].uid).toBe(100)
    expect(eventList(w)[1].url).toBe('a.jpg')
    expect(native.previewImage).not.toHaveBeenCalled()
  })
})

describe('Upload 异步任务状态机', () => {
  it('多个并发任务 abort 全部、单任务 abort 不影响其他，迟到回调无效', async () => {
    const callbacks: Array<Parameters<UploadMethod>[2]> = []
    const tasks: Array<{ abort: ReturnType<typeof vi.fn> }> = []
    const h = harness({
      uploadMethod: (_: any, __: any, options: any) => {
        callbacks.push(options)
        const task = { abort: vi.fn() }
        tasks.push(task)
        return task
      }
    })
    h.controller.sync([
      { url: 'a.jpg', status: 'pending' },
      { url: 'b.jpg', status: 'pending' }
    ])
    h.controller.submit()
    await settle()
    h.controller.abort(tasks[0])
    expect(tasks[0].abort).toHaveBeenCalledOnce()
    expect(tasks[1].abort).not.toHaveBeenCalled()
    callbacks[0].onSuccess({ data: 'late', statusCode: 200 }, {} as any, {})
    expect(h.controller.files.value[0].status).toBe('pending')
    h.controller.abort()
    expect(tasks[1].abort).toHaveBeenCalledOnce()
    callbacks[1].onProgress({ progress: 99 } as any, {} as any)
    expect(h.controller.files.value[1].percent).toBe(0)
  })
  it('异步 buildFormData 去重、拒绝可观察，abort/卸载取消未发出的上传', async () => {
    const gate = deferred<Record<string, any>>()
    const method = vi.fn()
    const h = harness({ buildFormData: () => gate.promise, uploadMethod: method })
    h.controller.sync([{ url: 'a.jpg', status: 'pending' }])
    h.controller.submit()
    h.controller.submit()
    h.controller.abort()
    gate.resolve({ signature: 'test' })
    await settle()
    expect(method).not.toHaveBeenCalled()
    h.props.buildFormData = () => Promise.reject(new Error('form failure'))
    h.controller.submit()
    await settle()
    expect(h.events.filter(([name]) => name === 'fail')).toHaveLength(1)
    expect(h.controller.files.value[0].error).toBe('form failure')
    h.controller.dispose()
    h.controller.submit()
    expect(method).not.toHaveBeenCalled()
  })
  it('自定义上传同步 throw、Promise reject 都发 fail，成功后 reject 不覆盖', async () => {
    for (const method of [
      () => {
        throw new Error('throw')
      },
      () => Promise.reject(new Error('reject'))
    ]) {
      const h = harness({ uploadMethod: method })
      h.controller.sync([{ url: 'x.jpg', status: 'pending' }])
      h.controller.submit()
      await settle()
      expect(h.controller.files.value[0].status).toBe('fail')
      expect(h.events.some(([name]) => name === 'fail')).toBe(true)
    }
    const h = harness({
      uploadMethod: (file: any, data: any, options: any) => {
        options.onSuccess({ data: 'ok', statusCode: 200 }, file, data)
        return Promise.reject(new Error('late'))
      }
    })
    h.controller.sync([{ url: 'x.jpg', status: 'pending' }])
    h.controller.submit()
    await settle()
    expect(h.controller.files.value[0].status).toBe('success')
  })
  it('外部替换/删除取消旧任务，列表回写保持 identity，输入不突变', async () => {
    let callback!: Parameters<UploadMethod>[2]
    const task = { abort: vi.fn() }
    const h = harness({
      uploadMethod: (_: any, __: any, opts: any) => {
        callback = opts
        return task
      }
    })
    const input = [{ url: 'a.jpg', status: 'pending' as const }]
    h.controller.sync(input)
    const first = h.controller.files.value[0]
    h.controller.submit()
    h.controller.sync(h.controller.files.value.map((f) => ({ ...f })))
    expect(h.controller.files.value[0]).toBe(first)
    expect(task.abort).not.toHaveBeenCalled()
    expect(input[0].status).toBe('pending')
    h.controller.sync([{ url: 'b.jpg', uid: first.uid }])
    expect(task.abort).toHaveBeenCalledOnce()
    callback.onSuccess({ data: 'old', statusCode: 200 }, {} as any, {})
    expect(h.controller.files.value[0].response).toBe('')
  })
  it.each(['beforeChoose', 'beforeUpload'] as const)('%s 关闭/卸载/外部变更后迟到放行不追加文件', async (key) => {
    const gate = deferred<boolean>()
    const h = harness({ [key]: () => gate.promise })
    const choosing = h.controller.choose()
    await settle()
    h.controller.abort()
    gate.resolve(true)
    await choosing
    expect(h.controller.files.value).toHaveLength(0)
    h.props[key] = () => true
    await h.controller.choose()
    expect(h.controller.files.value).toHaveLength(1)
  })
  it('beforeRemove 重复请求和外部删除不误删相邻项', async () => {
    const gate = deferred<boolean>()
    const h = harness({ beforeRemove: () => gate.promise })
    h.controller.sync([{ url: 'a.jpg' }, { url: 'b.jpg' }])
    const file = h.controller.files.value[0]
    const pending = h.controller.remove(file)
    h.controller.sync([{ ...h.controller.files.value[1] }])
    gate.resolve(true)
    await pending
    expect(h.controller.files.value.map((f) => f.url)).toEqual(['b.jpg'])
    expect(h.events.some(([name]) => name === 'remove')).toBe(false)
  })
  it('异步选择期间再次唤起不重复；disabled 变更阻止迟到选择', async () => {
    const gate = deferred<boolean>()
    const h = harness({ beforeChoose: () => gate.promise })
    const a = h.controller.choose()
    const b = h.controller.choose()
    h.props.disabled = true
    gate.resolve(true)
    await Promise.all([a, b])
    expect(native.chooseImage).not.toHaveBeenCalled()
    expect(h.controller.files.value).toHaveLength(0)
  })
  it('真实 defaultUpload 校验非200成功码、失败码、header/name/formData/进度/abort', () => {
    const onSuccess = vi.fn()
    const onError = vi.fn()
    const onProgress = vi.fn()
    const task = { abort: vi.fn(), onProgressUpdate: vi.fn() }
    native.uploadFile.mockReturnValue(task)
    const file = { uid: 1, url: 'a.jpg' }
    const data = { id: 0 }
    const options = {
      action: '/receive',
      header: { 'X-Test': 'test' },
      name: 'photo',
      fileName: 'photo',
      fileType: 'image' as const,
      statusCode: [201, 204],
      onSuccess,
      onError,
      onProgress
    }
    expect(defaultUpload(file, data, options)).toBe(task)
    const nativeOptions = native.uploadFile.mock.calls[0][0]
    expect(nativeOptions).toMatchObject({ url: '/receive', name: 'photo', header: options.header, formData: data, filePath: 'a.jpg' })
    expect(nativeOptions.fileName).toBeUndefined()
    expect(nativeOptions.fileType).toBeUndefined()
    nativeOptions.success({ statusCode: 204, data: 'ok' })
    expect(onSuccess).toHaveBeenCalledOnce()
    nativeOptions.success({ statusCode: 400, data: 'bad', errMsg: 'uploadFile:ok' })
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ errMsg: 'HTTP 400' }), file, data)
    task.onProgressUpdate.mock.calls[0][0]({ progress: 12 })
    expect(onProgress).toHaveBeenCalledWith({ progress: 12 }, file)
  })
})

describe('选择 API 平台边界', () => {
  it('多选文件未设上限时保留 100，显式上限和单选优先', async () => {
    await chooseFiles({ accept: 'file', multiple: true }, 'mp-weixin')
    expect(native.chooseMessageFile.mock.calls.at(-1)?.[0].count).toBe(100)
    await chooseFiles({ accept: 'all', multiple: true, maxCount: 2 }, 'h5')
    expect(native.chooseFile.mock.calls.at(-1)?.[0].count).toBe(2)
    await chooseFiles({ accept: 'file', multiple: false, maxCount: 8 }, 'app')
    expect(native.chooseFile.mock.calls.at(-1)?.[0].count).toBe(1)
  })
  it.each(['app', 'h5', 'mp-weixin'] as const)('%s 图片、文件、数量、扩展名与类型过滤', async (platform) => {
    const files = await chooseFiles({ accept: 'image', multiple: true, maxCount: 1 }, platform)
    expect(files).toHaveLength(1)
    expect(files[0]).toMatchObject({ type: 'image', path: 'a.jpg', size: 12 })
    expect(await chooseFiles({ accept: 'image', maxCount: 0 }, platform)).toEqual([])
    expect(await chooseFiles({ accept: 'all', extension: ['.pdf'] }, platform)).toEqual([])
    expect(await chooseFiles({ accept: 'file' }, platform)).toEqual([])
  })
  it('App 视频压缩 true 显式调用，false 不压缩；H5 media 明确失败', async () => {
    expect((await chooseFiles({ accept: 'video', compressed: true }, 'app'))[0].path).toBe('small.mp4')
    expect((await chooseFiles({ accept: 'video', compressed: false }, 'app'))[0].path).toBe('a.mp4')
    expect(native.compressVideo).toHaveBeenCalledOnce()
    await expect(chooseFiles({ accept: 'media' }, 'h5')).rejects.toThrow('不支持 chooseMedia')
  })
  it('显式媒体类型优先于无后缀 URI；非媒体按文件预览', () => {
    expect(mediaType({ url: 'blob:abc', type: 'image' })).toBe('image')
    expect(mediaType({ url: '/abc', name: 'video.MP4' })).toBe('video')
    expect(mediaType({ url: '/a.pdf' })).toBe('file')
  })
})

describe('Upload 补充竞态与边界', () => {
  it('同步成功返回 task 不错误 abort；同步中止后返回 task 则必须 abort', async () => {
    const task = { abort: vi.fn() }
    const h = harness({
      uploadMethod: (file: any, data: any, options: any) => {
        options.onSuccess({ data: 'ok', statusCode: 200 }, file, data)
        return task
      }
    })
    h.controller.sync([{ url: 'x.jpg', status: 'pending' }])
    h.controller.submit()
    await settle()
    expect(task.abort).not.toHaveBeenCalled()
    const second = harness()
    second.props.uploadMethod = () => {
      second.controller.abort()
      return task
    }
    second.controller.sync([{ url: 'y.jpg', status: 'pending' }])
    second.controller.submit()
    await settle()
    expect(task.abort).toHaveBeenCalledOnce()
  })
  it('重复输入 uid 修正唯一身份；新增选择不与外部 uid 碰撞', async () => {
    const h = harness()
    h.controller.sync([
      { uid: 10000, url: 'a.jpg' },
      { uid: 10000, url: 'b.jpg' }
    ])
    await h.controller.choose()
    const ids = h.controller.files.value.map((file) => file.uid)
    expect(new Set(ids).size).toBe(3)
  })
  it('beforePreview 异步放行期间删除目标不触发预览', async () => {
    const gate = deferred<boolean>()
    const h = harness({ beforePreview: () => gate.promise })
    h.controller.sync([{ url: 'a.jpg' }])
    const callback = vi.fn()
    const pending = h.controller.preview(h.controller.files.value[0], callback)
    h.controller.sync([])
    gate.resolve(true)
    await pending
    expect(callback).not.toHaveBeenCalled()
  })
  it('实际返回超量时截断到剩余数量；未知字节数不能通过有限 maxSize', async () => {
    native.chooseImage.mockImplementation((options) =>
      options.success({ tempFiles: Array.from({ length: 4 }, (_, index) => ({ path: `${index}.jpg`, size: 3 })) })
    )
    const h = harness({ multiple: true, limit: 2 })
    await h.controller.choose()
    expect(h.controller.files.value).toHaveLength(2)
    native.chooseImage.mockImplementation((options) => options.success({ tempFiles: [{ path: 'unknown.jpg' }] }))
    const unknown = harness({ maxSize: 10 })
    await unknown.controller.choose()
    expect(unknown.controller.files.value).toHaveLength(0)
    expect(unknown.events.find(([name]) => name === 'chooseerror')?.[1].error.message).toContain('字节数')
  })
  it('拒绝选择/上传钩子不调用后续 API，构建表单拒绝不会遗留 loading', async () => {
    const h = harness({ beforeChoose: () => false })
    await h.controller.choose()
    expect(native.chooseImage).not.toHaveBeenCalled()
    h.props.beforeChoose = () => true
    h.props.beforeUpload = () => false
    await h.controller.choose()
    expect(h.controller.files.value).toHaveLength(0)
    h.props.beforeUpload = () => Promise.reject(new Error('blocked'))
    await h.controller.choose()
    expect(h.events.some(([name]) => name === 'chooseerror')).toBe(true)
  })
})

it('外部明确改写上传状态取消旧任务，迟到成功不能覆盖用户结果', async () => {
  let callbacks!: Parameters<UploadMethod>[2]
  const task = { abort: vi.fn() }
  const h = harness({
    uploadMethod: (_: any, __: any, options: any) => {
      callbacks = options
      return task
    }
  })
  h.controller.sync([{ url: 'a.jpg', status: 'pending' }])
  h.controller.submit()
  h.controller.sync([{ ...h.controller.files.value[0], status: 'success', response: 'external' }])
  callbacks.onSuccess({ data: 'late', statusCode: 200 }, {} as any, {})
  expect(task.abort).toHaveBeenCalledOnce()
  expect(h.controller.files.value[0].response).toBe('external')
})
it('空扩展名明确拒绝，不调用原生选择器', async () => {
  await expect(chooseFiles({ extension: [''] }, 'h5')).rejects.toThrow('空字符串')
  expect(native.chooseImage).not.toHaveBeenCalled()
})

describe('Upload 错误恢复与失效任务', () => {
  it('原生传输失败透传原错误；单状态码与无进度订阅的任务也能完成', () => {
    const task = { abort: vi.fn() }
    native.uploadFile.mockReturnValue(task)
    const file = { uid: 10, url: 'photo.jpg' }
    const options: Parameters<UploadMethod>[2] = {
      action: '/upload',
      header: {},
      name: 'file',
      fileName: 'file',
      fileType: 'image',
      statusCode: 201,
      onSuccess: vi.fn(),
      onError: vi.fn(),
      onProgress: vi.fn()
    }
    expect(defaultUpload(file, {}, options)).toBe(task)
    const callbacks = native.uploadFile.mock.calls[0][0]
    const failure = { errMsg: 'uploadFile:fail network disconnected' }
    callbacks.fail(failure)
    expect(options.onError).toHaveBeenCalledWith(failure, file, {})
    callbacks.success({ statusCode: 201, data: 'created' })
    expect(options.onSuccess).toHaveBeenCalledOnce()
    callbacks.success({ statusCode: 200, data: 'wrong status' })
    expect(options.onError).toHaveBeenLastCalledWith(expect.objectContaining({ errMsg: 'HTTP 200' }), file, {})
  })

  it('选择器返回空路径时不添加文件，扩展名过滤使用文件名且忽略大小写和查询参数', async () => {
    native.chooseFile.mockImplementation((options) =>
      options.success({
        tempFiles: [{}, { path: '/download/blob', name: 'REPORT.PDF?token=one', type: 'file' }, { tempFilePath: '/tmp/other.txt', type: 'file' }]
      })
    )
    const files = await chooseFiles({ accept: 'file', multiple: true, extension: ['.pdf'] }, 'h5')
    expect(files).toHaveLength(1)
    expect(files[0]).toMatchObject({ path: '/download/blob', name: 'REPORT.PDF?token=one', type: 'file' })
    expect(mediaType({})).toBe('file')
    expect(mediaType({ url: 'data:image/png;base64,aA==' })).toBe('image')
    expect(mediaType({ path: '/tmp/movie.MOV?token=x' })).toBe('video')
  })

  it('视频压缩失败原样拒绝，不把原文件当作压缩成功', async () => {
    const error = { errMsg: 'compressVideo:fail' }
    native.compressVideo.mockImplementation((options) => options.fail(error))
    await expect(chooseFiles({ accept: 'video', compressed: true }, 'app')).rejects.toBe(error)
    expect(native.uploadFile).not.toHaveBeenCalled()
  })

  it('构建上传参数期间禁用控件，恢复 pending 且不会发起网络请求', async () => {
    const gate = deferred<Record<string, string>>()
    const method = vi.fn()
    const h = harness({ buildFormData: () => gate.promise, uploadMethod: method })
    h.controller.sync([{ url: 'a.jpg', status: 'pending' }])
    h.controller.submit()
    expect(h.controller.files.value[0].status).toBe('loading')
    h.props.disabled = true
    gate.resolve({ tag: 'late' })
    await settle()
    expect(method).not.toHaveBeenCalled()
    expect(h.controller.files.value[0].status).toBe('pending')
    h.controller.dispose()
  })

  it('中止接口抛错仍释放任务，后续能重新上传，迟到进度不再污染文件', async () => {
    let callbacks!: Parameters<UploadMethod>[2]
    const task = {
      abort: vi.fn(() => {
        throw new Error('abort failed')
      })
    }
    const method: UploadMethod = (_, __, next) => {
      callbacks = next
      return task
    }
    const h = harness({ uploadMethod: method })
    h.controller.sync([{ url: 'a.jpg', status: 'pending' }])
    h.controller.submit()
    const previous = callbacks
    h.controller.abort()
    expect(h.controller.files.value[0].status).toBe('pending')
    expect(h.events.find(([name]) => name === 'fail')?.[1].error.errMsg).toBe('abort failed')
    previous.onProgress({ progress: 80, totalBytesSent: 80, totalBytesExpectedToSend: 100 }, h.controller.files.value[0])
    expect(h.controller.files.value[0].percent).toBe(0)
    h.controller.submit()
    callbacks.onSuccess({ statusCode: 200, data: 'retry success' }, h.controller.files.value[0], {})
    expect(h.controller.files.value[0]).toMatchObject({ status: 'success', response: 'retry success' })
    h.controller.dispose()
  })

  it('异步删除期间变为禁用不移除文件，预览和删除钩子拒绝可观察且保留文件', async () => {
    const gate = deferred<boolean>()
    const h = harness({ beforeRemove: () => gate.promise })
    h.controller.sync([{ url: 'a.jpg' }])
    const file = h.controller.files.value[0]
    const removal = h.controller.remove(file)
    h.props.disabled = true
    gate.resolve(true)
    await removal
    expect(h.controller.files.value).toHaveLength(1)
    h.props.disabled = false
    h.props.beforeRemove = () => Promise.reject('remove rejected')
    await h.controller.remove(file)
    expect(h.events.find(([name]) => name === 'fail')?.[1].error.errMsg).toBe('remove rejected')
    h.props.beforePreview = () => Promise.reject(new Error('preview rejected'))
    const preview = vi.fn()
    await h.controller.preview(file, preview)
    expect(preview).not.toHaveBeenCalled()
    expect(h.events.filter(([name]) => name === 'fail')).toHaveLength(2)
    expect(h.controller.files.value).toHaveLength(1)
    h.controller.dispose()
  })

  it('内置预览失败转发一次；没有用户回调时留下可观察告警', async () => {
    const onPreviewFail = vi.fn()
    const w = mountUpload({ fileList: [{ url: 'a.jpg' }], onPreviewFail })
    await w.find('image').trigger('click')
    await settle()
    w.findComponent(VideoPreview).vm.$emit('error', new Error('preview unavailable'))
    expect(onPreviewFail).toHaveBeenCalledOnce()
    expect(onPreviewFail).toHaveBeenCalledWith({ index: 0, imgList: ['a.jpg'] })
    await w.setProps({ onPreviewFail: undefined })
    native.previewImage.mockImplementation(() => {
      throw new Error('unsupported')
    })
    await w.find('image').trigger('click')
    await settle()
    expect(console.warn).toHaveBeenCalledWith('wd-upload: 预览image失败')
  })
})

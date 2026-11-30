import { ref } from 'vue'
import type { UploadProps, UploadFile, UploadFileItem, UploadTask, UploadFormData, UploadFailure, UploadMethod, ChooseFile } from './types'
import { chooseFiles, defaultUpload, mediaType, type UploadPlatform } from './platform'

let nextUid = 0
const uid = () => ++nextUid
const asError = (error: unknown): UploadFailure =>
  typeof error === 'object' && error !== null && 'errMsg' in error
    ? (error as UploadFailure)
    : { errMsg: error instanceof Error ? error.message : String(error) }
type Session = { canceled?: boolean; file: UploadFileItem; task?: UploadTask; statusKey: string; formData: UploadFormData }
/** 每实例独立任务表，session 身份控制异步结果；公开列表是快照，不向输入数组写入。 */
export function createUploadController(getProps: () => UploadProps, emit: (name: string, payload: any) => void, platform: UploadPlatform) {
  const files = ref<UploadFileItem[]>([])
  const sessions = new Map<number, Session>()
  let disposed = false
  let choiceVersion = 0
  let choosing = false
  const snapshot = () => files.value.map((file) => ({ ...file }))
  const publish = () => {
    if (!disposed) emit('update:fileList', snapshot())
  }
  const contains = (file: UploadFileItem) => !disposed && files.value.includes(file)
  function sync(input: UploadFile[]) {
    if (disposed) return
    const previous = files.value
    for (const item of input) if (typeof item.uid === 'number' && Number.isFinite(item.uid)) nextUid = Math.max(nextUid, item.uid)
    const used = new Set<number>()
    type Candidates = { files: UploadFileItem[]; cursor: number }
    const byUid = new Map<number, Candidates>()
    const byUrl = new Map<string, Map<string | undefined, Candidates>>()
    function append<K>(index: Map<K, Candidates>, key: K, file: UploadFileItem) {
      const queue = index.get(key)
      if (queue) queue.files.push(file)
      else index.set(key, { files: [file], cursor: 0 })
    }
    for (const file of previous) {
      append(byUid, file.uid, file)
      let names = byUrl.get(file.url)
      if (!names) byUrl.set(file.url, (names = new Map()))
      append(names, file.name, file)
    }
    function take(queue: Candidates | undefined) {
      if (!queue) return undefined
      while (queue.cursor < queue.files.length) {
        const file = queue.files[queue.cursor++]
        if (!used.has(file.uid)) return file
      }
      return undefined
    }
    const next = input.map((item) => {
      // Map 的 NaN 相等规则不同于原来的 ===；显式保持 NaN 不匹配。
      const old = take(item.uid !== undefined ? (Number.isNaN(item.uid) ? undefined : byUid.get(item.uid)) : byUrl.get(item.url)?.get(item.name))
      if (old && old.url === item.url) {
        used.add(old.uid)
        // v-model 回写不替换正在上传的对象；外部 url 变更会取消旧 session。
        const session = sessions.get(old.uid)
        if (session && item[session.statusKey] !== undefined && item[session.statusKey] !== old[session.statusKey]) cancel(session, false)
        Object.assign(old, item)
        return old
      }
      const nextId = item.uid !== undefined && !used.has(item.uid) ? item.uid : uid()
      used.add(nextId)
      return {
        ...item,
        uid: nextId,
        [getProps().statusKey]: item[getProps().statusKey] ?? 'success',
        response: item.response ?? ''
      } as UploadFileItem
    })
    if (previous.length !== next.length || previous.some((file, index) => file !== next[index])) {
      ++choiceVersion
      choosing = false
    }
    const retained = new Set(next)
    for (const session of sessions.values()) if (!retained.has(session.file)) cancel(session, false)
    files.value = next
  }
  function live(session: Session) {
    return contains(session.file) && sessions.get(session.file.uid) === session
  }
  function cancel(session: Session, notify: boolean) {
    sessions.delete(session.file.uid)
    session.canceled = true
    // 先失效再 abort，防止同步 fail 回调污染状态。
    try {
      session.task?.abort()
    } catch (error) {
      if (notify) emit('fail', { error: asError(error), file: session.file, formData: session.formData })
    }
    if (contains(session.file)) {
      session.file[session.statusKey] = 'pending'
      if (notify) publish()
    }
  }
  function abort(task?: UploadTask) {
    ++choiceVersion
    choosing = false
    for (const session of Array.from(sessions.values())) if (!task || session.task === task) cancel(session, true)
  }
  async function start(file: UploadFileItem) {
    const props = getProps()
    if (disposed || props.disabled || !contains(file) || sessions.has(file.uid) || file[props.statusKey] !== 'pending') return
    const session: Session = { file, statusKey: props.statusKey, formData: { ...props.formData } }
    sessions.set(file.uid, session)
    file[session.statusKey] = 'loading'
    delete file.error
    file.percent = 0
    publish()
    const failure = (error: unknown) => {
      if (!live(session)) return
      sessions.delete(file.uid)
      const normalized = asError(error)
      file[session.statusKey] = 'fail'
      file.error = normalized.errMsg
      file.response = normalized
      emit('fail', { error: normalized, file: { ...file }, formData: session.formData })
      publish()
    }
    try {
      if (!live(session)) return
      if (props.buildFormData) session.formData = await props.buildFormData({ file: { ...file }, formData: session.formData })
      if (!live(session)) return
      if (!session.formData || typeof session.formData !== 'object') throw new Error('buildFormData 必须返回对象')
      if (getProps().disabled) {
        cancel(session, true)
        return
      }
      const options: Parameters<UploadMethod>[2] = {
        action: props.action,
        header: { ...props.header },
        name: props.name,
        fileName: props.name,
        fileType: mediaType(file) === 'video' ? 'video' : 'image',
        statusCode: props.successStatus,
        onSuccess(result) {
          if (!live(session)) return
          sessions.delete(file.uid)
          file[session.statusKey] = 'success'
          file.response = result.data
          // 进度只接受原生/自定义回调，不伪造 100%。
          emit('change', { fileList: snapshot() })
          emit('success', { file: { ...file }, fileList: snapshot(), formData: session.formData })
          publish()
        },
        onError: failure,
        onProgress(result) {
          if (!live(session)) return
          file.percent = result.progress
          emit('progress', { response: result, file: { ...file } })
        }
      }
      const task = (props.uploadMethod ?? defaultUpload)({ ...file }, session.formData, options)
      if (task && typeof (task as UploadTask).abort === 'function') {
        if (live(session)) session.task = task as UploadTask
        else if (session.canceled) (task as UploadTask).abort()
      } else if (task && typeof (task as Promise<void>).then === 'function') {
        await task
      }
    } catch (error) {
      failure(error)
    }
  }
  function submit() {
    if (!disposed && !getProps().disabled) for (const file of files.value) void start(file)
  }
  async function allowed(hook: ((value: any) => boolean | Promise<boolean>) | undefined, value: any) {
    if (!hook) return true
    return Boolean(await hook(value))
  }
  async function choose(replace?: UploadFileItem) {
    const props = getProps()
    if (disposed || props.disabled || choosing) return
    const remaining = replace ? 1 : props.limit === undefined ? undefined : Math.max(0, props.limit - files.value.length)
    if (remaining === 0 || (replace && !contains(replace))) return
    choosing = true
    const version = ++choiceVersion
    const current = () => !disposed && version === choiceVersion && !getProps().disabled && (!replace || contains(replace))
    try {
      if (!(await allowed(props.beforeChoose, { fileList: snapshot() })) || !current()) return
      const selected = await chooseFiles({ ...props, maxCount: remaining, multiple: replace ? false : props.multiple }, platform)
      if (!current() || !(await allowed(props.beforeUpload, { files: selected, fileList: snapshot() })) || !current()) return
      const additions: ChooseFile[] = []
      for (const file of selected) {
        if (file.size === undefined && props.maxSize !== Number.MAX_VALUE) throw new Error('选择接口未返回文件字节数，无法验证 maxSize')
        if ((file.size ?? 0) > props.maxSize) emit('oversize', { file })
        else additions.push(file)
      }
      const capacity = replace ? 1 : getProps().limit === undefined ? additions.length : Math.max(0, getProps().limit! - files.value.length)
      for (const selectedFile of additions.slice(0, capacity)) {
        const item: UploadFileItem = {
          uid: uid(),
          url: selectedFile.path,
          name: selectedFile.name ?? '',
          thumb: selectedFile.thumb ?? '',
          size: selectedFile.size,
          type: selectedFile.type,
          percent: 0,
          [props.statusKey]: 'pending'
        }
        if (replace) {
          const session = sessions.get(replace.uid)
          if (session) cancel(session, false)
          files.value.splice(files.value.indexOf(replace), 1, item)
        } else files.value.push(item)
      }
      publish()
      if (props.autoUpload) submit()
    } catch (error) {
      if (current()) emit('chooseerror', { error })
    } finally {
      if (version === choiceVersion) choosing = false
    }
  }
  async function remove(file: UploadFileItem) {
    if (!contains(file) || getProps().disabled) return
    try {
      if (!(await allowed(getProps().beforeRemove, { file: { ...file }, index: files.value.indexOf(file), fileList: snapshot() }))) return
      if (!contains(file) || getProps().disabled) return
      const session = sessions.get(file.uid)
      if (session) cancel(session, false)
      files.value.splice(files.value.indexOf(file), 1)
      emit('change', { fileList: snapshot() })
      emit('remove', { file: { ...file } })
      publish()
    } catch (error) {
      if (contains(file)) emit('fail', { error: asError(error), file: { ...file }, formData: {} })
    }
  }
  async function preview(file: UploadFileItem, callback: (index: number, list: UploadFileItem[]) => void) {
    if (!contains(file)) return
    if (getProps().reupload) {
      await choose(file)
      return
    }
    const list = snapshot()
    const index = files.value.indexOf(file)
    const imgList = list.filter((item) => mediaType(item) === 'image').map((item) => item.url)
    try {
      if ((await allowed(getProps().beforePreview, { file: { ...file }, index, imgList, fileList: list })) && contains(file))
        callback(files.value.indexOf(file), snapshot())
    } catch (error) {
      if (contains(file)) emit('fail', { error: asError(error), file: { ...file }, formData: {} })
    }
  }
  function dispose() {
    disposed = true
    ++choiceVersion
    for (const session of Array.from(sessions.values())) cancel(session, false)
  }
  return { files, sync, submit, abort, choose, remove, preview, dispose }
}

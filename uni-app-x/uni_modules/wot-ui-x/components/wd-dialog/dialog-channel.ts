import {
  getCurrentInstance,
  getCurrentScope,
  inject,
  onScopeDispose,
  provide,
  ref,
  shallowRef,
  type EffectScope,
  type InjectionKey,
  type Ref,
  type ShallowRef
} from 'vue'
import type { DialogAction, DialogOptions, DialogOptionsWithCallBack, DialogResult, DialogType } from './types'
import {
  DIALOG_DEFAULT_OPTIONS,
  isPromiseLike,
  mergeDialogOptions,
  normalizeShortcutOptions,
  resolvePromptInputValue,
  validatePromptOptions,
  warnActionConflict
} from './dialog-options'

/** 一次函数式打开的内部请求；不暴露私有实例或 Vue 内部字段。 */
export interface DialogRequest {
  /** 通道内单调递增的请求身份，用于丢弃迟到回调。 */
  id: number
  /** 本次请求合并后的独立配置。 */
  options: DialogOptionsWithCallBack
  /** 是否已经结算，保证只结算一次。 */
  settled: boolean
}

interface InternalRequest extends DialogRequest {
  resolve: (result: DialogResult) => void
  reject: (result: DialogResult) => void
}

/**
 * 每个 selector 对应一个独立通道。
 * 所有活动状态、输入、错误、beforeConfirm 身份都在通道内，不使用模块级 timer 或按 selector 的全局 Map。
 */
export interface DialogChannel {
  /** 当前请求；null 表示没有待结算请求。 */
  current: ShallowRef<DialogRequest | null>
  /** 当前 prompt 输入值，组件直接双向绑定。 */
  input: Ref<string | number>
  /** 当前校验错误状态。 */
  showErr: Ref<boolean>
  /** 通道是否已被其提供者销毁。 */
  isDisposed: () => boolean
  /** 打开新请求；替换未完成请求时先以 close 拒绝旧请求。 */
  open: (option: DialogOptions | string, shortcutType?: DialogType) => Promise<DialogResult>
  /** 程序关闭：以 close 拒绝未完成请求，仅一次。 */
  close: () => void
  /** 默认确认按钮：校验 + beforeConfirm + 结算。 */
  confirm: () => void
  /** 默认取消/遮罩/关闭按钮，按传入 action 拒绝结算。 */
  cancel: (action: 'cancel' | 'modal' | 'close') => void
  /** 自定义 actions 按钮：不 await click、不校验、不走 beforeConfirm，立即 confirm。 */
  runAction: (action: DialogAction) => void
  /** 提供者销毁：以 close 拒绝未完成请求，之后 open 直接拒绝且不再新建实例。 */
  dispose: () => void
}

/** beforeConfirm 异常必须可观察，不伪造成成功或静默吞掉。 */
function reportDialogError(error: unknown) {
  console.error('[wot-ui-x] Dialog beforeConfirm/click 执行失败：', error)
}

let nextRequestId = 0

/** 创建一个独立通道；只被 provider 与组件局部宿主使用。 */
export function createDialogChannel(): DialogChannel {
  const current = shallowRef<DialogRequest | null>(null)
  const input = ref<string | number>('')
  const showErr = ref(false)
  let disposed = false
  let pendingConfirm: InternalRequest | null = null

  function isActive(request: InternalRequest | null): request is InternalRequest {
    return !disposed && request !== null && current.value === request && !request.settled
  }

  /** 先使旧请求失效并清空活动状态，再调用 resolve/reject；重复调用无副作用。 */
  function settle(request: InternalRequest | null, ok: boolean, result: DialogResult): boolean {
    if (!request || request.settled || current.value !== request) return false
    request.settled = true
    if (pendingConfirm === request) pendingConfirm = null
    current.value = null
    showErr.value = false
    input.value = ''
    if (ok) request.resolve(result)
    else request.reject(result)
    return true
  }

  function buildOptions(option: DialogOptions | string, shortcutType?: DialogType): DialogOptionsWithCallBack {
    if (!shortcutType) {
      return mergeDialogOptions(DIALOG_DEFAULT_OPTIONS, typeof option === 'string' ? { title: option } : option)
    }
    const patch = typeof option === 'string' ? { title: option } : option
    const shortcut = mergeDialogOptions({ type: shortcutType } as DialogOptionsWithCallBack, patch)
    if (shortcut.cancelButtonProps === undefined && shortcut.showCancelButton === undefined) {
      shortcut.showCancelButton = shortcut.type === 'confirm' || shortcut.type === 'prompt'
    }
    normalizeShortcutOptions(shortcut)
    warnActionConflict(shortcut)
    return mergeDialogOptions(DIALOG_DEFAULT_OPTIONS, shortcut)
  }

  function open(option: DialogOptions | string, shortcutType?: DialogType): Promise<DialogResult> {
    if (disposed) return Promise.reject<DialogResult>({ action: 'close' })
    // 被新 show 替换：旧请求以现有 close 动作拒绝，且只结算一次。
    settle(current.value as InternalRequest | null, false, { action: 'close' })
    const options = buildOptions(option, shortcutType)
    let resolveRequest!: (result: DialogResult) => void
    let rejectRequest!: (result: DialogResult) => void
    const promise = new Promise<DialogResult>((resolve, reject) => {
      resolveRequest = resolve
      rejectRequest = reject
    })
    const request: InternalRequest = {
      id: ++nextRequestId,
      options,
      settled: false,
      resolve: resolveRequest,
      reject: rejectRequest
    }
    input.value = resolvePromptInputValue(options)
    showErr.value = !!options.showErr
    current.value = request
    return promise
  }

  function confirm() {
    const request = current.value as InternalRequest | null
    if (!isActive(request)) return
    if (request.options.type === 'prompt' && !validatePromptOptions(request.options, input.value)) {
      showErr.value = true
      return
    }
    showErr.value = false
    // 异步 beforeConfirm 未完成前，重复确认不再触发第二个 hook。
    if (pendingConfirm === request) return
    const hook = request.options.beforeConfirm
    if (typeof hook !== 'function') {
      settle(request, true, { action: 'confirm', value: input.value })
      return
    }
    let hookResult: boolean | Promise<boolean>
    try {
      hookResult = hook(input.value) as boolean | Promise<boolean>
    } catch (error) {
      reportDialogError(error)
      return
    }
    if (!isPromiseLike(hookResult)) {
      if (hookResult) settle(request, true, { action: 'confirm', value: input.value })
      return
    }
    pendingConfirm = request
    Promise.resolve(hookResult).then(
      (value) => {
        if (pendingConfirm === request) pendingConfirm = null
        // 取消、卸载或新 show 已让旧请求失效时，迟到结果不得关闭新 Dialog。
        if (!isActive(request)) return
        if (value) settle(request, true, { action: 'confirm', value: input.value })
      },
      (error: unknown) => {
        if (pendingConfirm === request) pendingConfirm = null
        if (isActive(request)) reportDialogError(error)
      }
    )
  }

  function cancel(action: 'cancel' | 'modal' | 'close') {
    settle(current.value as InternalRequest | null, false, { action })
  }

  function runAction(action: DialogAction) {
    const request = current.value as InternalRequest | null
    if (!isActive(request)) return
    if (action.disabled || action.loading) return
    if (typeof action.click === 'function') {
      try {
        const result = action.click()
        // 旧版不 await click：立即 confirm，异步失败只记录，不阻止结算。
        if (isPromiseLike(result)) Promise.resolve(result).catch(reportDialogError)
      } catch (error) {
        reportDialogError(error)
      }
    }
    settle(request, true, { action: 'confirm', value: input.value })
  }

  function close() {
    settle(current.value as InternalRequest | null, false, { action: 'close' })
  }

  function dispose() {
    if (disposed) return
    settle(current.value as InternalRequest | null, false, { action: 'close' })
    disposed = true
  }

  return {
    current,
    input,
    showErr,
    isDisposed: () => disposed,
    open,
    close,
    confirm,
    cancel,
    runAction,
    dispose
  }
}

interface DialogProvider {
  disposed: boolean
  get: (selector: string) => DialogChannel
  dispose: () => void
}

const dialogProviderKey = '__WOT_X_DIALOG_PROVIDER__' as unknown as InjectionKey<DialogProvider>

/** inject 只查祖先。把本级 provider 记在当前作用域上，让不同模块副本也能复用它。 */
interface DialogScope extends EffectScope {
  __wotUiXDialogProvider?: DialogProvider
}

function createDialogProvider(): DialogProvider {
  const channels = new Map<string, DialogChannel>()
  const provider: DialogProvider = {
    disposed: false,
    get(selector) {
      const key = selector || ''
      const existing = channels.get(key)
      if (existing) return existing
      const channel = createDialogChannel()
      channels.set(key, channel)
      if (provider.disposed) channel.dispose()
      return channel
    },
    dispose() {
      if (provider.disposed) return
      provider.disposed = true
      for (const channel of channels.values()) channel.dispose()
      channels.clear()
    }
  }
  return provider
}

/**
 * 解析最近的 Dialog provider：
 * 1. 同一 setup 作用域已创建过 provider 时复用，避免第二次 useDialog 覆盖第一次的 provide；
 * 2. 后代 setup 通过 inject 共享祖先 provider；
 * 3. 都没有时创建新 provider，并在作用域销毁时以 close 结束未完成请求。
 */
function resolveProvider(): DialogProvider {
  const scope: DialogScope | undefined = getCurrentScope()
  if (scope?.__wotUiXDialogProvider) return scope.__wotUiXDialogProvider
  const injected = getCurrentInstance() ? inject(dialogProviderKey, null) : null
  if (injected) return injected
  const provider = createDialogProvider()
  provide(dialogProviderKey, provider)
  if (scope) {
    scope.__wotUiXDialogProvider = provider
    onScopeDispose(() => {
      delete scope.__wotUiXDialogProvider
      provider.dispose()
    })
  }
  return provider
}

/** 组件与函数式 API 共用的通道入口；不得在组件外直接调用。 */
export function useDialogChannel(selector = ''): DialogChannel {
  return resolveProvider().get(typeof selector === 'string' ? selector : '')
}

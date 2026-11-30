import { getCurrentInstance, getCurrentScope, inject, onScopeDispose, provide, ref, type InjectionKey, type Ref } from 'vue'
import type { Toast, ToastOptions } from './types'

/**
 * 旧实现的活动状态：默认时长与显示开关。
 * 这里只作为“每次调用生成独立活动配置”的合并基底，不会被直接写入。
 */
export const defaultOptions: ToastOptions = {
  duration: 2000,
  show: false
}

/** 旧结果图标映射；x 仅使用内置图标名称，不迁移 classPrefix/cssIcon 字体机制。 */
export const toastIcon: Record<'success' | 'warning' | 'info' | 'error', string> = {
  success: 'check-circle',
  warning: 'exclamation-circle',
  info: 'info-circle',
  error: 'close-circle'
}

const successDefaults: ToastOptions = { iconName: 'success', duration: 1500 }
const errorDefaults: ToastOptions = { iconName: 'error' }
const warningDefaults: ToastOptions = { iconName: 'warning' }
const infoDefaults: ToastOptions = { iconName: 'info' }
const loadingDefaults: ToastOptions = { iconName: 'loading', duration: 0, cover: true }

export interface ToastRequest {
  /** 每次展示递增的请求身份，用于丢弃迟到的定时器与回调。 */
  id: number
  options: ToastOptions
}

export interface ToastState {
  show: boolean
  request: ToastRequest | null
}

export interface ToastController {
  state: Ref<ToastState>
  show: (options: ToastOptions) => void
  close: () => void
  /** 入场动画完成后结算 opened；同一请求只结算一次，重复消费者不会重复回调。 */
  settleOpened: (requestId: number, callback: (() => void) | null) => void
  /** 离场动画完成后结算 closed；迟到的旧请求被忽略。 */
  settleLeft: (requestId: number, callback: (() => void) | null) => void
  dispose: () => void
}

/** 一个提供者上下文内的 selector → 活动实例表；实例不跨页面。 */
export interface ToastChannel {
  get: (selector: string) => ToastController
  dispose: () => void
}

/**
 * 使用字符串 key 而不是模块级 Symbol：provide/inject 的身份由组件树决定，
 * 即使工具链把同一模块拆成多份，字符串 key 仍能在父子链上命中。
 */
const CHANNEL_KEY = '__WOT_X_TOAST_CHANNEL__' as unknown as InjectionKey<ToastChannel>
/** 同一 setup 作用域内的通道登记；键是作用域对象本身，不是 selector 字符串。 */
const scopeChannels = new WeakMap<object, ToastChannel>()
let warnedOutsideSetup = false

function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null
}

/** 浅合并只跳过 undefined/null，显式 false、0、空串与函数、引用都原样保留。 */
function mergeOptions(base: ToastOptions, override?: ToastOptions): ToastOptions {
  const result: ToastOptions = { ...base }
  if (!override) return result
  if (isDefined(override.msg)) result.msg = override.msg
  if (isDefined(override.duration)) result.duration = override.duration
  if (isDefined(override.direction)) result.direction = override.direction
  if (isDefined(override.iconName)) result.iconName = override.iconName
  if (isDefined(override.iconSize)) result.iconSize = override.iconSize
  if (isDefined(override.loadingType)) result.loadingType = override.loadingType
  if (isDefined(override.loadingColor)) result.loadingColor = override.loadingColor
  if (isDefined(override.loadingSize)) result.loadingSize = override.loadingSize
  if (isDefined(override.iconColor)) result.iconColor = override.iconColor
  if (isDefined(override.position)) result.position = override.position
  if (isDefined(override.show)) result.show = override.show
  if (isDefined(override.zIndex)) result.zIndex = override.zIndex
  if (isDefined(override.cover)) result.cover = override.cover
  if (isDefined(override.iconClass)) result.iconClass = override.iconClass
  if (isDefined(override.opened)) result.opened = override.opened
  if (isDefined(override.closed)) result.closed = override.closed
  return result
}

function normalizeInput(input: ToastOptions | string): ToastOptions {
  return typeof input === 'string' ? { msg: input } : input
}

function createController(isChannelDisposed: () => boolean): ToastController {
  const state = ref<ToastState>({ show: false, request: null })
  let timer: ReturnType<typeof setTimeout> | undefined
  // sequence 同时作为请求身份与定时器代次；close 递增后旧回调必然失配。
  let sequence = 0
  let disposed = false
  let lastShownId = 0
  // 每个请求的 opened/closed 至多结算一次；同通道重复消费者只算一次。
  let openedSettledId = 0
  let closedSettledId = 0

  function clearTimer() {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
  }

  function dispose() {
    if (disposed) return
    disposed = true
    sequence++
    clearTimer()
  }

  function close() {
    if (disposed || isChannelDisposed()) return
    clearTimer()
    if (!state.value.show) return
    sequence++
    // 保留最后一个请求的展示配置，离场动画期间维持旧视觉。
    state.value = { show: false, request: state.value.request }
  }

  function schedule(duration: number | undefined, requestId: number) {
    // 正 duration 才计时；0、负数与未提供都保持常驻。
    if (duration === undefined || duration <= 0) return
    timer = setTimeout(() => {
      timer = undefined
      if (disposed || isChannelDisposed() || requestId !== sequence) return
      close()
    }, duration)
  }

  function show(options: ToastOptions) {
    if (disposed || isChannelDisposed()) return
    // 每次展示都先取消上一轮定时器，即使新请求 duration 为 0。
    clearTimer()
    const merged = mergeOptions(defaultOptions, options)
    const requestId = ++sequence
    lastShownId = requestId
    state.value = { show: true, request: { id: requestId, options: { ...merged, show: true } } }
    schedule(merged.duration, requestId)
  }

  function settleOpened(requestId: number, callback: (() => void) | null) {
    if (disposed || isChannelDisposed() || !callback) return
    if (!state.value.show || requestId !== state.value.request?.id) return
    if (openedSettledId === requestId) return
    openedSettledId = requestId
    callback()
  }

  function settleLeft(requestId: number, callback: (() => void) | null) {
    if (disposed || isChannelDisposed() || !callback) return
    // 已被新请求重开时不结算旧 closed。
    if (state.value.show || requestId !== lastShownId) return
    if (closedSettledId === requestId) return
    closedSettledId = requestId
    callback()
  }

  return { state, show, close, settleOpened, settleLeft, dispose }
}

function createChannel(): ToastChannel {
  const controllers = new Map<string, ToastController>()
  let disposed = false
  return {
    get(selector) {
      const key = selector || ''
      const existing = controllers.get(key)
      if (existing) return existing
      // 通道销毁后返回惰性实例，避免已卸载的消费者重建可见通道。
      const controller = createController(() => disposed)
      controllers.set(key, controller)
      return controller
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const controller of controllers.values()) controller.dispose()
      controllers.clear()
    }
  }
}

function createToast(controller: ToastController): Toast {
  const run = (base: ToastOptions, input: ToastOptions | string) => controller.show(mergeOptions(base, normalizeInput(input)))
  return {
    show(input) {
      controller.show(normalizeInput(input))
    },
    success(input) {
      run(successDefaults, input)
    },
    error(input) {
      run(errorDefaults, input)
    },
    info(input) {
      run(infoDefaults, input)
    },
    warning(input) {
      run(warningDefaults, input)
    },
    loading(input) {
      run(loadingDefaults, input)
    },
    close() {
      controller.close()
    }
  }
}

/** 无提供者上下文时的退化为不可见实例；只告警一次，避免渲染期重复刷日志。 */
function createDetachedToast(): Toast {
  if (!warnedOutsideSetup) {
    warnedOutsideSetup = true
    console.warn('[wot-ui-x] useToast 需要在页面或组件 setup 中调用，当前展示不会出现在页面上。')
  }
  return createToast(createController(() => true))
}

/**
 * 解析当前调用的提供者通道：
 * 1. 祖先已提供 → 直接共享（后代不新建通道）；
 * 2. 同一 setup 已创建 → 复用该作用域登记，不覆盖第一个提供者；
 * 3. 否则创建通道并 provide，在作用域销毁时清理本通道的 timer。
 */
function resolveChannel(): ToastChannel | null {
  const instance = getCurrentInstance()
  if (instance) {
    const injected = inject(CHANNEL_KEY, null)
    if (injected) return injected
  }
  const scope = getCurrentScope()
  if (!scope) return null
  const existed = scopeChannels.get(scope)
  if (existed) return existed
  const channel = createChannel()
  scopeChannels.set(scope, channel)
  if (instance) provide(CHANNEL_KEY, channel)
  onScopeDispose(() => {
    scopeChannels.delete(scope)
    channel.dispose()
  })
  return channel
}

/** 页面/组件 setup 中调用，按 selector 取得当前提供者内的函数式句柄。 */
export function useToast(selector: string = ''): Toast {
  const channel = resolveChannel()
  if (!channel) return createDetachedToast()
  return createToast(channel.get(selector))
}

/** 供 wd-toast 组件读取页面已提供的通道；不会隐式创建通道。 */
export function injectToastChannel(): ToastChannel | null {
  return inject(CHANNEL_KEY, null)
}

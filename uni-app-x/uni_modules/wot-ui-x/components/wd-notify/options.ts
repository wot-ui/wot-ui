import type { NotifyOptions, NotifyState } from './types'

/** 旧版默认模板；只作为后续 show 的合并底稿，不承载活动状态。 */
export const notifyDefaultState: NotifyState = {
  type: 'danger',
  color: '',
  zIndex: 99,
  visible: false,
  message: '',
  duration: 3000,
  position: 'top',
  safeHeight: undefined,
  background: '',
  rootPortal: false,
  closable: false,
  variant: 'filled',
  onClick: undefined,
  onOpened: undefined,
  onClosed: undefined
}

let defaultOptions: NotifyOptions = { ...notifyDefaultState }

/** 读取共享默认模板的副本；调用方修改返回值不会影响后续 show。 */
export function getNotifyDefaultOptions(): NotifyOptions {
  return { ...defaultOptions }
}

/**
 * 合并单次配置。只做一层展开，函数和 RegExp 按引用保留，
 * 不修改传入对象，也不把显式 false / 0 / 空串当成缺省值丢弃。
 */
export function mergeNotifyOptions(base: NotifyOptions, patch?: NotifyOptions | null): NotifyOptions {
  const result: NotifyOptions = { ...base }
  if (!patch) return result
  const target = result as Record<string, unknown>
  const source = patch as Record<string, unknown>
  for (const key of Object.keys(source)) {
    const value = source[key]
    if (value === undefined) continue
    target[key] = value
  }
  return result
}

/** setNotifyDefaultOptions 只替换共享模板，不影响已创建通道的活动状态。 */
export function setNotifyDefaultOptions(options: NotifyOptions) {
  defaultOptions = mergeNotifyOptions(defaultOptions, options)
}

export function resetNotifyDefaultOptions() {
  defaultOptions = { ...notifyDefaultState }
}

/** 把字符串参数视为 message；对象原样参与合并，不使用 JSON 序列化。 */
export function normalizeNotifyOption(option: NotifyOptions | string): NotifyOptions {
  return typeof option === 'string' ? { message: option } : option
}

/** 合并底稿与单次配置后生成完整状态；每次 show 都是独立对象。 */
export function createNotifyState(options: NotifyOptions): NotifyState {
  return {
    type: options.type ?? notifyDefaultState.type,
    color: options.color ?? notifyDefaultState.color,
    zIndex: options.zIndex ?? notifyDefaultState.zIndex,
    visible: options.visible ?? false,
    message: options.message ?? notifyDefaultState.message,
    duration: options.duration ?? notifyDefaultState.duration,
    position: options.position ?? notifyDefaultState.position,
    safeHeight: options.safeHeight,
    background: options.background ?? notifyDefaultState.background,
    rootPortal: options.rootPortal ?? notifyDefaultState.rootPortal,
    closable: options.closable ?? notifyDefaultState.closable,
    variant: options.variant ?? notifyDefaultState.variant,
    onClick: options.onClick,
    onOpened: options.onOpened,
    onClosed: options.onClosed
  }
}

/** 非有限值不参与计时；0 与负数常驻。 */
export function resolveNotifyDuration(duration: number): number {
  const value = Number(duration)
  return Number.isFinite(value) ? value : 0
}

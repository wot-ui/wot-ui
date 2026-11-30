import type { ButtonProps } from '../wd-button/types'
import zhCN from '../../locale/lang/zh-CN'
import {
  DIALOG_BUILTIN_ICON_MAP,
  OPEN_TYPE_EVENT_KEYS,
  type DialogAction,
  type DialogBoxButtonOption,
  type DialogBuiltinIconType,
  type DialogButtonOpenTypeEvents,
  type DialogOptions,
  type DialogOptionsWithCallBack
} from './types'

/** 旧版 defaultOptions 快照；本轮只读使用，每次打开都会深拷贝。 */
export const DIALOG_DEFAULT_OPTIONS: DialogOptionsWithCallBack = {
  title: '',
  show: false,
  closeOnClickModal: false,
  msg: '',
  type: 'alert',
  inputProps: {
    type: 'text',
    modelValue: ''
  },
  showErr: false,
  zIndex: 99,
  lazyRender: true,
  inputError: '',
  theme: 'button',
  actionLayout: 'horizontal',
  confirmButtonProps: {}
}

/** 供旧的子路径导入读取简体中文文案。 */
export const DIALOG_FALLBACK_TEXT = {
  confirm: zhCN.dialog.confirm,
  cancel: zhCN.dialog.cancel,
  inputNoValidate: zhCN.dialog.inputNoValidate
} as const

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]'
}

function isRegExp(value: unknown): value is RegExp {
  return Object.prototype.toString.call(value) === '[object RegExp]'
}

/** 只复制普通对象、数组和正则，保留函数引用；不修改调用方对象。 */
export function cloneDialogValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => cloneDialogValue(item)) as unknown as T
  if (isRegExp(value)) {
    const cloned = new RegExp(value.source, value.flags)
    cloned.lastIndex = value.lastIndex
    return cloned as unknown as T
  }
  if (isPlainObject(value)) {
    const cloned: Record<string, unknown> = {}
    for (const key of Object.keys(value)) cloned[key] = cloneDialogValue(value[key])
    return cloned as T
  }
  return value
}

/**
 * 旧 deepMerge 语义：目标深拷贝后按源对象自有键覆盖。
 * 显式 undefined / false / 0 / '' / null 都保留，不做真值过滤。
 */
export function mergeDialogOptions(base: DialogOptionsWithCallBack, patch: DialogOptions | null | undefined): DialogOptionsWithCallBack {
  const merged = cloneDialogValue(base)
  if (!patch || typeof patch !== 'object') return merged
  for (const key of Object.keys(patch)) {
    ;(merged as Record<string, unknown>)[key] = cloneDialogValue((patch as Record<string, unknown>)[key])
  }
  return merged
}

function isDef<T>(value: T | null | undefined): value is T {
  return value !== undefined && value !== null
}

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return isDef(value) && typeof value === 'object'
}

/**
 * 快捷方法归一化，逐条对应旧 index.ts 的真实分支。
 * 注意：show() 不经过这里，因此 show 不会自动获得默认取消按钮或快捷文案。
 */
export function normalizeShortcutOptions(options: DialogOptionsWithCallBack): DialogOptionsWithCallBack {
  if (options.confirmButtonText) {
    if (isDef(options.confirmButtonProps) && isObjectLike(options.confirmButtonProps)) {
      options.confirmButtonProps = { ...options.confirmButtonProps, text: options.confirmButtonText }
    } else if (!options.confirmButtonProps) {
      options.confirmButtonProps = options.confirmButtonText
    }
  }

  if (options.cancelButtonText) {
    if (isDef(options.cancelButtonProps) && isObjectLike(options.cancelButtonProps)) {
      options.cancelButtonProps = { ...options.cancelButtonProps, text: options.cancelButtonText }
    } else if (!options.cancelButtonProps) {
      options.cancelButtonProps = options.cancelButtonText
    }
  }

  if (options.showCancelButton === false && !isDef(options.cancelButtonProps)) {
    options.cancelButtonProps = null
  } else if (options.showCancelButton === true && !isDef(options.cancelButtonProps)) {
    options.cancelButtonProps = {}
  }

  if (options.icon || options.iconColor) {
    const iconProps = { ...(options.iconProps || {}) }
    if (options.icon) iconProps.name = options.icon
    if (options.iconColor) iconProps.color = options.iconColor
    options.iconProps = iconProps
  }
  return options
}

/** 快捷方法与按钮配置冲突时保持旧版告警，不改变实际优先级。 */
export function warnActionConflict(options: DialogOptionsWithCallBack) {
  if (options.actions && options.actions.length > 0 && (options.confirmButtonProps !== undefined || options.cancelButtonProps !== undefined)) {
    console.warn(
      '[wot-ui] DialogBox: actions 和 confirmButtonProps/cancelButtonProps 同时配置时，将使用 actions 配置，confirmButtonProps/cancelButtonProps 将被忽略'
    )
  }
}

/** 按钮是否显示：null 与 undefined 隐藏，字符串和对象显示。 */
export function isButtonShown(option: DialogBoxButtonOption | undefined): boolean {
  return isDef(option)
}

/** 按钮文本优先级：字符串 > 对象 text（truthy） > 兜底文案。 */
export function getButtonText(option: DialogBoxButtonOption | undefined, fallback: string): string {
  if (typeof option === 'string') return option
  if (isDef(option) && isObjectLike(option) && option.text) return String(option.text)
  return fallback
}

/** 从按钮配置提取透传属性：剥离 text/click/openType 回调，避免与显式事件重复。 */
export function pickButtonProps(
  option: DialogBoxButtonOption | DialogAction | undefined,
  defaults: Partial<ButtonProps> = {},
  skipUndefined = false
): Partial<ButtonProps> {
  const result: Record<string, unknown> = { ...defaults }
  if (!isDef(option) || typeof option !== 'object') return result as Partial<ButtonProps>
  for (const key of Object.keys(option)) {
    if (key === 'text' || key === 'click' || OPEN_TYPE_EVENT_KEYS.includes(key as keyof DialogButtonOpenTypeEvents)) continue
    const value = (option as Record<string, unknown>)[key]
    if (skipUndefined && value === undefined) continue
    result[key] = value
  }
  return result as Partial<ButtonProps>
}

/** 取按钮配置上的开放能力回调。 */
export function getOpenTypeHandler(
  option: DialogBoxButtonOption | DialogAction | undefined,
  eventName: keyof DialogButtonOpenTypeEvents
): ((detail: any) => void) | undefined {
  if (!isDef(option) || typeof option !== 'object') return undefined
  const handler = (option as Record<string, unknown>)[eventName]
  return typeof handler === 'function' ? (handler as (detail: any) => void) : undefined
}

/** prompt 初值优先级：inputValue > textareaProps.modelValue > inputProps.modelValue。 */
export function resolvePromptInputValue(options: DialogOptionsWithCallBack): string | number {
  if (isDef(options.inputValue)) return options.inputValue
  if (options.textareaProps && isDef(options.textareaProps.modelValue)) return options.textareaProps.modelValue
  if (options.inputProps && isDef(options.inputProps.modelValue)) return options.inputProps.modelValue
  return ''
}

export interface ResolvedDialogIcon {
  /** 实际传给 Icon 的名称，内置类型已映射。 */
  name: string
  /** 内置类型，用于类名和颜色选择；自定义图标为空。 */
  builtin: DialogBuiltinIconType | ''
  color?: string
  size?: string | number
}

/** 内置图标映射；iconProps.name 也参与内置类型识别，与旧组件一致。 */
export function resolveDialogIcon(options: DialogOptionsWithCallBack): ResolvedDialogIcon | null {
  const iconName = options.iconProps?.name || options.icon
  if (!iconName) return null
  const builtin = (Object.keys(DIALOG_BUILTIN_ICON_MAP) as DialogBuiltinIconType[]).includes(iconName as DialogBuiltinIconType)
    ? (iconName as DialogBuiltinIconType)
    : ''
  return {
    name: builtin ? DIALOG_BUILTIN_ICON_MAP[builtin] : iconName,
    builtin,
    color: options.iconProps?.color,
    size: options.iconProps?.size
  }
}

/**
 * 正则校验。全局/粘连正则的 lastIndex 会让重复校验不稳定；测试前归零并在结束后恢复，
 * 既不修改调用方 RegExp，也不保留上一次匹配状态。
 */
export function testInputPattern(pattern: RegExp, value: string | number): boolean {
  if (!isRegExp(pattern)) return false
  const stateful = pattern.global || pattern.sticky
  const lastIndex = pattern.lastIndex
  if (stateful) pattern.lastIndex = 0
  try {
    return pattern.test(String(value))
  } finally {
    if (stateful) pattern.lastIndex = lastIndex
  }
}

/**
 * prompt 校验。保留旧版 truthy 语义：inputValidate 返回非空字符串视为通过，
 * 返回 false/0/''/undefined 视为失败；不做异步校验。
 */
export function validatePromptOptions(options: DialogOptionsWithCallBack, value: string | number): boolean {
  if (options.inputPattern && !testInputPattern(options.inputPattern, value)) return false
  if (typeof options.inputValidate === 'function') {
    const result = options.inputValidate(value)
    if (!result) return false
  }
  return true
}

/** 判断 beforeConfirm 返回值是否 Promise-like，兼容 Promise 和自定义 thenable。 */
export function isPromiseLike(value: unknown): value is PromiseLike<boolean> {
  return isDef(value) && (typeof value === 'object' || typeof value === 'function') && typeof (value as PromiseLike<boolean>).then === 'function'
}

import { useDialogChannel } from './dialog-channel'
import { DIALOG_DEFAULT_OPTIONS } from './dialog-options'
import type { Dialog, DialogOptions, DialogResult, DialogType } from './types'

/** 旧版导出的默认配置快照；本轮只读，每次调用都会生成独立副本。 */
export const defaultOptions = DIALOG_DEFAULT_OPTIONS

/**
 * Dialog 弹窗函数式调用。
 * selector 只接受字符串；同一 provider 内相同 selector 共享一个通道，不同页面天然隔离。
 * 程序 close、被新 show 替换、provider 卸载都会以现有 action 'close' 拒绝未完成请求。
 */
export function useDialog(selector: string = ''): Dialog {
  const channel = useDialogChannel(typeof selector === 'string' ? selector : '')

  const show = (option: DialogOptions | string): Promise<DialogResult> => channel.open(option)
  const createMethod =
    (type: DialogType) =>
    (option: DialogOptions | string): Promise<DialogResult> =>
      channel.open(option, type)

  return {
    show,
    alert: createMethod('alert'),
    confirm: createMethod('confirm'),
    prompt: createMethod('prompt'),
    close: () => channel.close()
  }
}

/**
 * 旧版 provide/inject 字符串 key 生成器。
 * 现实现按 provider 作用域与 provider 内 Map 隔离，不再使用字符串全局 key；
 * 仅为可能存在的旧调用方保留与原实现一致的返回值。
 */
export function getDialogDefaultOptionKey(selector: string) {
  return selector ? `__MESSAGE_OPTION__${selector}` : '__MESSAGE_OPTION__'
}

export type {
  ActionType,
  Dialog,
  DialogAction,
  DialogActionLayout,
  DialogBeforeConfirm,
  DialogBoxButtonOption,
  DialogBuiltinIconType,
  DialogButtonOpenTypeEvents,
  DialogInputType,
  DialogOptions,
  DialogOptionsWithCallBack,
  DialogProps,
  DialogResult,
  DialogSelector,
  DialogTheme,
  DialogType,
  InputValidate
} from './types'
export { DIALOG_BUILTIN_ICON_MAP, OPEN_TYPE_EVENT_KEYS, dialogProps } from './types'
export type { DialogChannel, DialogRequest } from './dialog-channel'
export { useDialogChannel } from './dialog-channel'
export {
  DIALOG_DEFAULT_OPTIONS,
  DIALOG_FALLBACK_TEXT,
  getButtonText,
  isButtonShown,
  resolveDialogIcon,
  resolvePromptInputValue,
  testInputPattern,
  validatePromptOptions
} from './dialog-options'

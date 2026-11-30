import { describe, expect, it, vi } from 'vitest'
import {
  DIALOG_DEFAULT_OPTIONS,
  getButtonText,
  getOpenTypeHandler,
  mergeDialogOptions,
  normalizeShortcutOptions,
  pickButtonProps,
  warnActionConflict
} from '../uni_modules/wot-ui-x/components/wd-dialog/dialog-options'

describe('Dialog 配置优先级与隔离', () => {
  it.each([null, undefined])('没有补丁时也复制默认配置，单次打开的修改不污染下一次', (patch) => {
    const first = mergeDialogOptions(DIALOG_DEFAULT_OPTIONS, patch)
    first.inputProps!.modelValue = '本次输入'
    expect(DIALOG_DEFAULT_OPTIONS.inputProps!.modelValue).toBe('')
    expect(mergeDialogOptions(DIALOG_DEFAULT_OPTIONS, patch).inputProps!.modelValue).toBe('')
  })

  it('显式字符串按钮优先于快捷文案，空按钮则接受快捷文案', () => {
    const named = normalizeShortcutOptions({
      confirmButtonProps: '自定义确定',
      cancelButtonProps: '自定义取消',
      confirmButtonText: '快捷确定',
      cancelButtonText: '快捷取消'
    })
    expect(named.confirmButtonProps).toBe('自定义确定')
    expect(named.cancelButtonProps).toBe('自定义取消')
    const empty = normalizeShortcutOptions({ confirmButtonProps: null, cancelButtonProps: null, confirmButtonText: '确定', cancelButtonText: '取消' })
    expect(empty.confirmButtonProps).toBe('确定')
    expect(empty.cancelButtonProps).toBe('取消')
  })

  it('隐藏取消按钮不覆盖显式对象，图标颜色与名称分别覆盖配置', () => {
    const cancel = { text: '保留取消', disabled: true }
    const options = normalizeShortcutOptions({
      showCancelButton: false,
      cancelButtonProps: cancel,
      iconColor: 'red',
      iconProps: { name: 'info', size: 24 }
    })
    expect(options.cancelButtonProps).toBe(cancel)
    expect(options.iconProps).toEqual({ name: 'info', size: 24, color: 'red' })
    expect(normalizeShortcutOptions({ icon: 'success', iconProps: { color: 'blue' } }).iconProps).toEqual({ name: 'success', color: 'blue' })
  })

  it('按钮默认值和空值语义保留，事件处理器与 click 不作为普通属性重复下传', () => {
    const handler = vi.fn()
    const option = { text: '', disabled: undefined, customClass: 'mine', onContact: handler }
    expect(pickButtonProps(option, { disabled: true }, true)).toEqual({ disabled: true, customClass: 'mine' })
    expect(pickButtonProps(option, { disabled: true }, false)).toEqual({ disabled: undefined, customClass: 'mine' })
    expect(getButtonText(option, '默认')).toBe('默认')
    expect(getButtonText('', '默认')).toBe('')
    expect(getOpenTypeHandler('纯文本', 'onContact')).toBeUndefined()
    expect(getOpenTypeHandler({}, 'onContact')).toBeUndefined()
    expect(getOpenTypeHandler(option, 'onContact')).toBe(handler)
    expect(option.onContact).toBe(handler)
  })

  it('仅 actions 与显式按钮冲突时告警，单独 actions 和空动作列表合法', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      warnActionConflict({ actions: [{ text: '继续' }] })
      warnActionConflict({ actions: [], confirmButtonProps: {} })
      expect(warning).not.toHaveBeenCalled()
      warnActionConflict({ actions: [{ text: '继续' }], cancelButtonProps: {} })
      expect(warning).toHaveBeenCalledOnce()
    } finally {
      warning.mockRestore()
    }
  })
})

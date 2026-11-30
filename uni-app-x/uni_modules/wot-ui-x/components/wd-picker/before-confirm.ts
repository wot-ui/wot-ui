import type { PickerValue } from '../wd-picker-view/types'
import type { PickerBeforeConfirm } from './types'

/** 包一层 PromiseLike，兼容第三方 thenable。 */
function isPromiseLike(value: unknown): value is PromiseLike<boolean> {
  return typeof value === 'object' && value !== null && typeof (value as PromiseLike<boolean>).then === 'function'
}

/** 校验结果：直接通过、直接拒绝或等待异步结果。 */
export type PickerBeforeConfirmResult = { type: 'pass' } | { type: 'block' } | { type: 'pending'; promise: Promise<boolean> }

/**
 * 调用 beforeConfirm。
 *
 * - 没有钩子直接通过；
 * - 返回 true 通过，返回 false 拒绝；
 * - Promise resolve(true) 通过，resolve(false)/reject 拒绝；
 * - 同步 throw 视为拒绝，并输出一次警告，不提交。
 */
export function runPickerBeforeConfirm(interceptor: PickerBeforeConfirm | undefined, value: PickerValue[]): PickerBeforeConfirmResult {
  if (!interceptor) return { type: 'pass' }
  let result: boolean | Promise<boolean>
  try {
    result = interceptor(value)
  } catch (error) {
    console.warn(`[wd-picker] beforeConfirm 执行失败，已取消本次确认：${String(error)}`)
    return { type: 'block' }
  }
  if (isPromiseLike(result)) {
    return {
      type: 'pending',
      promise: Promise.resolve(result as PromiseLike<boolean>).then(
        (allowed) => allowed === true,
        (error) => {
          console.warn(`[wd-picker] beforeConfirm 异步校验失败，已取消本次确认：${String(error)}`)
          return false
        }
      )
    }
  }
  return result ? { type: 'pass' } : { type: 'block' }
}

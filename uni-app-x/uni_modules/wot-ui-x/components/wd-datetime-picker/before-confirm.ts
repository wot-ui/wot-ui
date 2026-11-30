import type { DatetimePickerBeforeConfirm, DatetimePickerValue } from './types'

/** 把 thenable 归一化为 PromiseLike，兼容第三方实现。 */
function isPromiseLike(value: unknown): value is PromiseLike<boolean> {
  return typeof value === 'object' && value !== null && typeof (value as PromiseLike<boolean>).then === 'function'
}

/** 校验结果：直接通过、直接拒绝或等待异步结果。 */
export type DatetimeBeforeConfirmResult = { type: 'pass' } | { type: 'block' } | { type: 'pending'; promise: Promise<boolean> }

/**
 * 调用 beforeConfirm。
 *
 * 入参与旧版 `callInterceptor` 一致：单值传标量，区间传 `[开始, 结束]` 数组，且只传一个参数。
 * 旧版对同步 throw 不捕获、对 reject 静默；这里都收敛为「本次不提交」并输出一次警告，
 * 弹窗保持打开，避免异常直接冒泡到点击处理器。
 */
export function runDatetimeBeforeConfirm(
  interceptor: DatetimePickerBeforeConfirm | undefined,
  value: DatetimePickerValue
): DatetimeBeforeConfirmResult {
  if (!interceptor) return { type: 'pass' }
  let result: boolean | Promise<boolean>
  try {
    result = interceptor(value)
  } catch (error) {
    console.warn(`[wd-datetime-picker] beforeConfirm 执行失败，已取消本次确认：${String(error)}`)
    return { type: 'block' }
  }
  if (isPromiseLike(result)) {
    return {
      type: 'pending',
      promise: Promise.resolve(result as PromiseLike<boolean>).then(
        (allowed) => allowed === true,
        (error) => {
          console.warn(`[wd-datetime-picker] beforeConfirm 异步校验失败，已取消本次确认：${String(error)}`)
          return false
        }
      )
    }
  }
  return result ? { type: 'pass' } : { type: 'block' }
}

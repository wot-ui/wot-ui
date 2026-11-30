import type { SwitchBeforeChange } from './types'

export interface SwitchBeforeChangeHandlers {
  /** 拦截通过（未提供 beforeChange 或返回/ resolve 真值）。 */
  accept: () => void
  /** 拦截返回假值、reject 或同步抛错；调用方只丢弃本次请求。 */
  reject: () => void
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return !!value && typeof (value as PromiseLike<unknown>).then === 'function'
}

/**
 * 执行 beforeChange，保持旧版语义：未提供时直接通过；同步真值通过、假值拒绝；
 * Promise 按 resolve 的真假决定，reject 不通过。
 *
 * 旧版对同步抛错没有保护，异常会穿出点击链；这里统一按 reject 处理。
 * 请求代次、外部值变化与卸载是否让回调失效仍由 Switch 判定，本函数只保证
 * 同一个 thenable 多次 settle 时只提交一次，避免合成 Promise 造成重复事件。
 */
export function callSwitchBeforeChange(
  interceptor: SwitchBeforeChange | undefined,
  args: readonly unknown[],
  handlers: SwitchBeforeChangeHandlers
): void {
  if (typeof interceptor !== 'function') {
    handlers.accept()
    return
  }
  let settled = false
  const settle = (passed: boolean) => {
    if (settled) return
    settled = true
    if (passed) handlers.accept()
    else handlers.reject()
  }
  let result: unknown
  try {
    result = (interceptor as (...values: unknown[]) => unknown)(...args)
  } catch {
    settle(false)
    return
  }
  if (isThenable(result)) {
    try {
      result.then(
        (value) => settle(!!value),
        () => settle(false)
      )
    } catch {
      settle(false)
    }
    return
  }
  settle(!!result)
}

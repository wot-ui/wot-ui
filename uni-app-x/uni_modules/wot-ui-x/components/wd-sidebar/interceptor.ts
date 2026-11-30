import type { SidebarBeforeChange } from './types'

export interface SidebarBeforeChangeHandlers {
  /** 拦截通过（未提供 beforeChange 或返回真值）。 */
  accept: () => void
  /** 拦截返回假值或 reject；调用方只丢弃本次请求。 */
  reject: () => void
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return !!value && typeof (value as PromiseLike<unknown>).then === 'function'
}

/**
 * 执行 beforeChange，保持旧版语义：未提供时直接通过；同步真值通过、假值拒绝；
 * Promise 按 resolve 的真假决定，reject 不通过。
 * 旧版对同步抛错未做保护，会让异常穿出点击链；这里统一按 reject 处理，
 * 只丢弃该请求，不提交选中也不发事件。请求代次与有效性仍由 Sidebar 判定。
 */
export function callBeforeChange(
  interceptor: SidebarBeforeChange | undefined,
  args: readonly unknown[],
  handlers: SidebarBeforeChangeHandlers
): void {
  if (typeof interceptor !== 'function') {
    handlers.accept()
    return
  }
  let result: unknown
  try {
    result = (interceptor as (...values: unknown[]) => unknown)(...args)
  } catch {
    handlers.reject()
    return
  }
  if (isThenable(result)) {
    try {
      result.then(
        (value) => (value ? handlers.accept() : handlers.reject()),
        () => handlers.reject()
      )
    } catch {
      handlers.reject()
    }
    return
  }
  if (result) handlers.accept()
  else handlers.reject()
}

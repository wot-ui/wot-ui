import { createPublicResizeObserver, resolveResizeObserverTarget, type PublicResizeObserver } from '../wd-resize/observer'
interface NativeObserver {
  observe: (target: unknown) => void
  unobserve: (target: unknown) => void
  disconnect: () => void
}
interface ResizeEntry {
  target: unknown
}
declare const UniResizeObserver: (new (callback: (entries: ResizeEntry[]) => void) => NativeObserver) | undefined
declare const uni: { getElementById?: (id: string) => unknown }
let shared: NativeObserver | null = null
const subscribers = new Map<unknown, Set<() => void>>()
/** Module callback never closes over a component. Only live subscriptions own callbacks. */
function dispatch(entries: ResizeEntry[]) {
  const notified = new Set<() => void>()
  for (const entry of entries) {
    const callbacks = subscribers.get(entry.target)
    if (!callbacks) continue
    for (const callback of callbacks) {
      if (!notified.has(callback)) {
        notified.add(callback)
        callback()
      }
    }
  }
}
function createRelay(callback: (() => void) | undefined) {
  return {
    notify: () => callback?.(),
    release: () => {
      callback = undefined
    }
  }
}
export function createTrackResizeObserver(target: unknown, onNotify: () => void, id: string): PublicResizeObserver | null {
  let element = resolveResizeObserverTarget(target)
  if (!element) {
    try {
      element = typeof uni !== 'undefined' ? uni.getElementById?.(id) : null
    } catch {
      element = null
    }
  }
  if (!element) return null
  if (typeof UniResizeObserver !== 'undefined' && UniResizeObserver) {
    try {
      if (!shared) shared = new UniResizeObserver(dispatch)
    } catch {
      return null
    }
    let callbacks = subscribers.get(element)
    if (!callbacks) {
      callbacks = new Set()
      subscribers.set(element, callbacks)
    }
    callbacks.add(onNotify)
    try {
      shared.observe(element)
    } catch {
      callbacks.delete(onNotify)
      if (callbacks.size === 0) subscribers.delete(element)
      return null
    }
    let connected = true
    return {
      mode: 'uni',
      disconnect: () => {
        if (!connected) return
        connected = false
        const current = subscribers.get(element)
        current?.delete(onNotify)
        if (current?.size === 0) {
          subscribers.delete(element)
          try {
            shared?.unobserve(element)
          } catch {
            // 原生目标可能已销毁；订阅引用已先释放，继续完成其余清理。
          }
        }
        if (subscribers.size === 0) {
          try {
            shared?.disconnect()
          } catch {
            // 原生目标可能已销毁；订阅引用已先释放，继续完成其余清理。
          }
        }
      }
    }
  }
  const relay = createRelay(onNotify),
    observer = createPublicResizeObserver(element, relay.notify, id)
  if (!observer) {
    relay.release()
    return null
  }
  return {
    mode: observer.mode,
    disconnect: () => {
      relay.release()
      observer.disconnect()
    }
  }
}

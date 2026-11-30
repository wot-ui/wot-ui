/** 当前页面可提供局部队列；默认队列仅保存可注销句柄，不保留实例。 */
import { provide, type InjectionKey } from 'vue'
export interface FloatingQueue {
  add: (close: () => void) => () => void
  closeOther: (close?: () => void) => void
}
export function createFloatingQueue(): FloatingQueue {
  const entries = new Set<() => void>()
  return {
    add(close) {
      entries.add(close)
      return () => entries.delete(close)
    },
    closeOther(current) {
      for (const close of entries) if (close !== current) close()
    }
  }
}
export const floatingQueueKey: InjectionKey<FloatingQueue> = Symbol('wd-floating-queue')
export const defaultFloatingQueue = createFloatingQueue()
/** 与旧 Demo 的 closeOutside 对应；调用方在页面根 click 绑定。 */
export function useFloatingQueue() {
  const queue = createFloatingQueue()
  provide(floatingQueueKey, queue)
  return { closeOutside: () => queue.closeOther() }
}

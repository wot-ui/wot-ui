/** App 固定列的同步更新通道；不经过响应式状态和组件渲染队列。 */
export function createFixedScrollSync() {
  let offset = 0
  const listeners = new Set<(left: number) => void>()
  return {
    getOffset: () => offset,
    register(listener: (left: number) => void) {
      listeners.add(listener)
      listener(offset)
      return () => listeners.delete(listener)
    },
    update(left: number) {
      if (!Number.isFinite(left) || left < 0) return
      offset = left
      listeners.forEach((listener) => listener(left))
    },
    dispose: () => listeners.clear()
  }
}

/** 仅使用公开 UniElement.style API，测试端可由 HTMLElement 实现。 */
export interface FixedScrollElement {
  style: { setProperty: (name: string, value: string) => void }
  children?: ArrayLike<FixedScrollElement>
}

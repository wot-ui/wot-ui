/** 显式子项集合只管理身份和生命周期；成员顺序不代表渲染顺序。 */
export interface ChildDescriptor {
  id: string
}
export interface ChildCollection<Entry extends ChildDescriptor> {
  snapshot: () => Entry[]
  register: (entry: Entry) => () => void
  notify: () => void
  subscribe: (listener: () => void) => () => void
  dispose: () => void
}
export function createChildCollection<Entry extends ChildDescriptor>(): ChildCollection<Entry> {
  const entries = new Map<string, Entry>()
  const listeners = new Set<() => void>()
  let disposed = false
  function notify() {
    if (!disposed) for (const listener of Array.from(listeners)) listener()
  }
  function register(entry: Entry) {
    if (disposed) return () => {}
    if (entries.has(entry.id)) throw new Error('[wot-ui-x] 子项重复注册: ' + entry.id)
    entries.set(entry.id, entry)
    notify()
    let registered = true
    return () => {
      if (!registered) return
      registered = false
      if (disposed || entries.get(entry.id) !== entry) return
      entries.delete(entry.id)
      notify()
    }
  }
  function subscribe(listener: () => void) {
    if (disposed) return () => {}
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    entries.clear()
    listeners.clear()
  }
  return { snapshot: () => Array.from(entries.values()), register, notify, subscribe, dispose }
}

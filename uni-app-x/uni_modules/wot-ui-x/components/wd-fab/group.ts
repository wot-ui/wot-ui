import { inject, onBeforeUnmount, provide, type InjectionKey } from 'vue'

/**
 * 组件只向组暴露无参 close（即公开 close 行为），不把实例、uid 或私有字段交给页面。
 * 同页互斥、外部点击关闭都通过这个句柄完成。
 */
export interface FabGroupHandle {
  close: () => void
}

export interface FabGroup {
  register: (handle: FabGroupHandle) => () => void
  closeOthers: (handle: FabGroupHandle) => void
  closeAll: () => void
  size: () => number
  dispose: () => void
}

export const fabGroupKey: InjectionKey<FabGroup> = Symbol('wot-fab-group-x')

/**
 * 页面级注册表。成员按对象身份区分，不使用组件实例内部字段。
 * 最后一个成员卸载时立即删除页面登记，不做永久全局 Set。
 */
export function createFabGroup(onEmpty?: () => void): FabGroup {
  const handles = new Set<FabGroupHandle>()
  let disposed = false

  function register(handle: FabGroupHandle) {
    if (disposed || handles.has(handle)) return () => {}
    handles.add(handle)
    let registered = true
    return () => {
      if (!registered) return
      registered = false
      if (disposed) return
      handles.delete(handle)
      if (handles.size === 0) onEmpty?.()
    }
  }

  function closeOthers(handle: FabGroupHandle) {
    if (disposed) return
    for (const item of Array.from(handles)) {
      if (item !== handle) item.close()
    }
  }

  function closeAll() {
    if (disposed) return
    for (const item of Array.from(handles)) item.close()
  }

  function size() {
    return handles.size
  }

  function dispose() {
    if (disposed) return
    disposed = true
    handles.clear()
  }

  return { register, closeOthers, closeAll, size, dispose }
}

/**
 * 页面显式提供隔离组；Demo 的外部点击用这个句柄关闭所有 Fab。
 * 页面卸载时释放，不把组生命周期交给模块级全局状态。
 */
export function provideFabGroup(): FabGroup {
  const group = createFabGroup()
  provide(fabGroupKey, group)
  onBeforeUnmount(() => group.dispose())
  return group
}

declare function getCurrentPages(): unknown[]

/**
 * 页面对象到组的映射。最后一个实例卸载时立即删除对应项；
 * 不用 WeakMap（UTS 未提供），也不会保留永久跨页队列。
 */
const pageGroups = new Map<object, FabGroup>()

/** 未显式提供时按当前页面对象隔离，避免历史 useQueue 的永久跨页队列。 */
function currentPage(): object | null {
  try {
    if (typeof getCurrentPages !== 'function') return null
    const pages = getCurrentPages()
    const page = Array.isArray(pages) && pages.length > 0 ? pages[pages.length - 1] : null
    return page && typeof page === 'object' ? (page as object) : null
  } catch {
    return null
  }
}

export function useFabGroup(): FabGroup | null {
  const injected = inject(fabGroupKey, null)
  if (injected) return injected
  const page = currentPage()
  if (!page) return null
  const existing = pageGroups.get(page)
  if (existing) return existing
  const group: FabGroup = createFabGroup(() => {
    if (pageGroups.get(page) !== group) return
    pageGroups.delete(page)
    group.dispose()
  })
  pageGroups.set(page, group)
  return group
}

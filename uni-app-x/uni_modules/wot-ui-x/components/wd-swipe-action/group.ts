import { inject, onBeforeUnmount, provide, type InjectionKey } from 'vue'

/** 组件只向组暴露无参关闭，关闭其他实例时不经过对方的 beforeClose。 */
export interface SwipeActionGroupHandle {
  close: () => void
}

export interface SwipeActionGroup {
  register: (handle: SwipeActionGroupHandle) => () => void
  closeOthers: (handle: SwipeActionGroupHandle) => void
  closeAll: () => void
  size: () => number
  dispose: () => void
}

export const swipeActionGroupKey: InjectionKey<SwipeActionGroup> = Symbol('wot-swipe-action-group-x')

/** 页面级注册表；成员用对象身份区分，不暴露组件实例内部字段。 */
export function createSwipeActionGroup(onEmpty?: () => void): SwipeActionGroup {
  const handles = new Set<SwipeActionGroupHandle>()
  let disposed = false

  function register(handle: SwipeActionGroupHandle) {
    if (disposed) return () => {}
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

  function closeOthers(handle: SwipeActionGroupHandle) {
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
 * 页面显式提供隔离组；页面卸载时释放。
 * 需要 closeOutside 的页面调用本函数拿到同一组。
 */
export function provideSwipeActionGroup(): SwipeActionGroup {
  const group = createSwipeActionGroup()
  provide(swipeActionGroupKey, group)
  onBeforeUnmount(() => group.dispose())
  return group
}

declare function getCurrentPages(): unknown[]

/**
 * 页面对象到组的映射。最后一个实例卸载时立即删除对应项；
 * 不使用 WeakMap（UTS 未提供），也不会保留永久跨页队列。
 */
const pageGroups = new Map<object, SwipeActionGroup>()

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

export function useSwipeActionGroup(): SwipeActionGroup | null {
  const injected = inject(swipeActionGroupKey, null)
  if (injected) return injected
  const page = currentPage()
  if (!page) return null
  const existing = pageGroups.get(page)
  if (existing) return existing
  const group: SwipeActionGroup = createSwipeActionGroup(() => {
    if (pageGroups.get(page) !== group) return
    pageGroups.delete(page)
    group.dispose()
  })
  pageGroups.set(page, group)
  return group
}

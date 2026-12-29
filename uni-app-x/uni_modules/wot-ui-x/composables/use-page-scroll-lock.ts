import { computed, inject, onBeforeUnmount, provide, ref, watch, type ComputedRef, type InjectionKey } from 'vue'

export interface PageScrollLock {
  /** 页面绑定到 page-meta 或 scroll-view，实际执行滚动控制。 */
  locked: ComputedRef<boolean>
  /** 页面 onHide/onShow 显式调用；隐藏时释放效果，恢复时按当前所有者重算。 */
  setActive: (active: boolean) => void
  /** 页面 onUnload 调用，永久清理该页面的锁。 */
  dispose: () => void
}
interface PageScrollLockContext extends PageScrollLock {
  active: ComputedRef<boolean>
  acquire: () => () => void
}
const pageScrollLockKey = '__WOT_X_PAGE_SCROLL_LOCK__' as unknown as InjectionKey<PageScrollLockContext>
const scrollLockScopeKey = '__WOT_X_SCROLL_LOCK_SCOPE__' as unknown as InjectionKey<ComputedRef<boolean>>

/** 原生 Portal 隐藏可能保留插槽实例，锁的有效性不能只依赖卸载。嵌套范围取交集。 */
export function provideScrollLockScope(isActive: () => boolean) {
  const parent = inject(scrollLockScopeKey, null)
  provide(
    scrollLockScopeKey,
    computed(() => (parent?.value ?? true) && isActive())
  )
}

/** 每个页面 setup 调用一次，不共享跨页面状态。 */
export function providePageScrollLock(): PageScrollLock {
  const count = ref(0)
  const active = ref(true)
  const owners = new Set<symbol>()
  let disposed = false
  const context: PageScrollLockContext = {
    active: computed(() => active.value),
    locked: computed(() => active.value && count.value > 0),
    setActive(value) {
      if (!disposed) active.value = value
    },
    dispose() {
      disposed = true
      active.value = false
      owners.clear()
      count.value = 0
    },
    acquire() {
      const owner = Symbol('overlay')
      if (!disposed) owners.add(owner)
      count.value = owners.size
      return () => {
        owners.delete(owner)
        count.value = owners.size
      }
    }
  }
  provide(pageScrollLockKey, context)
  onBeforeUnmount(context.dispose)
  return context
}

/** 遮罩在离场动画完成前持有锁；卸载时始终释放。 */
export function usePageScrollLock(shouldLock: () => boolean) {
  const context = inject(pageScrollLockKey, null)
  const scope = inject(scrollLockScopeKey, null)
  let release: (() => void) | undefined
  let warned = false
  watch(
    () => shouldLock() && (scope?.value ?? true),
    (value) => {
      if (value && !release) {
        if (context) release = context.acquire()
        else if (!warned) {
          warned = true
          console.warn('[wot-ui-x] lockScroll 需要页面调用 providePageScrollLock 并绑定滚动容器；当前仅拦截遮罩触摸。')
        }
      } else if (!value) {
        release?.()
        release = undefined
      }
    },
    { immediate: true, flush: 'sync' }
  )
  onBeforeUnmount(() => release?.())
  return { active: computed(() => (context?.active.value ?? true) && (scope?.value ?? true)) }
}

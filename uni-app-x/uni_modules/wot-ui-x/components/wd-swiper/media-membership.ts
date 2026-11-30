import { computed, getCurrentScope, onScopeDispose, watch, type ComputedRef, type WatchStopHandle } from 'vue'

/** 大列表懒加载按媒体键订阅；普通列表不创建成员缓存及额外监听。 */
export function useMediaMembership(keys: () => readonly number[], enabled: () => boolean, loaded: ComputedRef<ReadonlySet<number>>) {
  const scope = getCurrentScope()
  let disposed = false
  let cache: { members: Map<number, ComputedRef<boolean>>; validKeys: Set<number>; stop: WatchStopHandle } | undefined
  function getCache() {
    if (cache) return cache
    const state = {
      members: new Map<number, ComputedRef<boolean>>(),
      validKeys: new Set(keys()),
      stop: (() => {}) as WatchStopHandle
    }
    const observe = () =>
      watch(
        () => [keys(), enabled()] as const,
        ([nextKeys, active]) => {
          if (!active) {
            state.members.clear()
            state.validKeys.clear()
            return
          }
          state.validKeys = new Set(nextKeys)
          for (const key of state.members.keys()) if (!state.validKeys.has(key)) state.members.delete(key)
        },
        { flush: 'sync' }
      )
    state.stop = scope?.run(observe) ?? observe()
    cache = state
    return state
  }
  if (scope)
    onScopeDispose(() => {
      disposed = true
      if (cache) {
        cache.stop()
        cache.members.clear()
        cache.validKeys.clear()
        cache = undefined
      }
    })
  return {
    has(key: number): boolean {
      if (disposed) return false
      if (!enabled()) return loaded.value.has(key)
      const state = getCache()
      if (!state.validKeys.has(key)) return false
      let member = state.members.get(key)
      if (!member) {
        member = computed(() => loaded.value.has(key))
        state.members.set(key, member)
      }
      return member.value
    }
  }
}

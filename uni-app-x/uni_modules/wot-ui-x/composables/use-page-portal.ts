import { computed, getCurrentInstance, inject, nextTick, onBeforeUnmount, onMounted, provide, ref, type ComputedRef, type InjectionKey } from 'vue'
import { measurePageRoot, retryPortalProbe } from '../adapters/overlay'
import { providePageScrollLock } from './use-page-scroll-lock'

export type PortalStatus = 'missing' | 'pending' | 'ready' | 'hidden' | 'failed' | 'disposed'
export interface PortalError {
  code: 'missing-provider' | 'missing-host' | 'duplicate-host' | 'host-not-ready' | 'mount-failed'
  message: string
}
export interface PagePortalOptions {
  usePageRoot?: boolean
}
export interface PagePortal {
  /** 页面目标 ID；启用 usePageRoot 时绑定至已有页面根 view。 */
  targetId: string
  status: ComputedRef<PortalStatus>
  error: ComputedRef<PortalError | null>
  locked: ComputedRef<boolean>
  /** 页面 onHide/onShow 接入；恢复后重新测量宿主。 */
  setActive: (active: boolean) => void
  /** 外部布局改变后可主动重试。 */
  refresh: () => void
  /** 页面 onUnload 接入，销毁后不可复用。 */
  dispose: () => void
}
interface HostRegistration {
  /** 首次异步测量响应的等待上限；收到零尺寸后仍只重试 600ms。 */
  initialResponseTimeout?: number
  measure: (done: (ready: boolean) => void) => void
  verify: (portalId: string, done: (ready: boolean) => void) => void
}
interface PagePortalContext extends PagePortal {
  usePageRoot: boolean
  revision: ComputedRef<number>
  nativeRevision: ComputedRef<number>
  register: (host: HostRegistration) => (() => void) | null
  verify: HostRegistration['verify']
}
export function usesNativePagePortal() {
  // #ifdef MP-WEIXIN || MP-ALIPAY
  return true
  // #endif
  // #ifndef MP-WEIXIN
  // #ifndef MP-ALIPAY
  return false
  // #endif
  // #endif
}
const portalKey: InjectionKey<PagePortalContext> = Symbol('wot-ui-x-page-portal')
let nextId = 0
/** 仅生成身份，不保存页面、节点或共享宿主状态。 */
export function createPortalId(prefix = 'portal') {
  return `wot-x-${prefix}-${++nextId}`
}
export function reportPortalError(code: PortalError['code'], message: string): PortalError {
  const error = { code, message }
  console.warn(`[wot-ui-x] ${code}: ${message}`)
  return error
}

/** 每页 setup 调用一次，包含该页滚动锁。 */
export function providePagePortal(options: PagePortalOptions = {}): PagePortal {
  const scroll = providePageScrollLock()
  const usePageRoot = options.usePageRoot === true
  const native = usesNativePagePortal()
  const scope = usePageRoot && !native ? getCurrentInstance()?.proxy : null
  const targetId = createPortalId('host')
  const pageRoot: HostRegistration | null =
    usePageRoot && !native
      ? {
          measure: (done) => measurePageRoot(scope, targetId, done),
          verify: (id, done) => measurePageRoot(scope, targetId, done, id),
          initialResponseTimeout: 3000
        }
      : null
  const status = ref<PortalStatus>(native ? 'ready' : 'missing')
  const error = ref<PortalError | null>(null)
  const revision = ref(0)
  const nativeRevision = ref(0)
  let active = true
  let disposed = false
  let host: HostRegistration | null = null
  let cancel: (() => void) | undefined
  function invalidate() {
    revision.value++
    cancel?.()
    cancel = undefined
  }
  function refresh() {
    if (disposed) return
    invalidate()
    error.value = null
    if (!active) {
      status.value = 'hidden'
      return
    }
    if (!host) {
      status.value = native ? 'ready' : 'missing'
      return
    }
    status.value = 'pending'
    const version = revision.value
    const current = host
    nextTick(() => {
      if (version !== revision.value || disposed) return
      cancel = retryPortalProbe(
        current.measure,
        (ready) => {
          if (version !== revision.value || disposed) return
          status.value = ready ? 'ready' : 'failed'
          if (!ready) error.value = reportPortalError('host-not-ready', '页面外移目标无法测量，请确认已配置且具有有效尺寸。')
        },
        current.initialResponseTimeout
      )
    })
  }
  const context: PagePortalContext = {
    targetId,
    usePageRoot,
    status: computed(() => status.value),
    error: computed(() => error.value),
    revision: computed(() => revision.value),
    nativeRevision: computed(() => nativeRevision.value),
    locked: scroll.locked,
    refresh() {
      if (disposed) return
      if (native) nativeRevision.value++
      refresh()
    },
    setActive(value) {
      if (disposed || active === value) return
      active = value
      scroll.setActive(value)
      refresh()
    },
    dispose() {
      if (disposed) return
      disposed = true
      invalidate()
      host = null
      status.value = 'disposed'
      scroll.dispose()
    },
    register(value) {
      if (disposed || usePageRoot) return null
      if (host) {
        reportPortalError('duplicate-host', '一个页面只能声明一个 wd-portal-host。')
        return null
      }
      host = value
      refresh()
      return () => {
        if (host !== value) return
        host = null
        refresh()
      }
    },
    verify(id, done) {
      if (status.value !== 'ready' || !host) {
        done(false)
        return
      }
      host.verify(id, done)
    }
  }
  provide(portalKey, context)
  if (pageRoot) {
    onMounted(() => {
      host = pageRoot
      refresh()
    })
  }
  onBeforeUnmount(context.dispose)
  return context
}
export function usePagePortal() {
  return inject(portalKey, null)
}

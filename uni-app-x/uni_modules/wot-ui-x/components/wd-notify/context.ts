import {
  computed,
  getCurrentInstance,
  getCurrentScope,
  inject,
  onBeforeUnmount,
  onScopeDispose,
  provide,
  shallowReactive,
  shallowRef,
  type ComputedRef,
  type InjectionKey,
  type ShallowRef
} from 'vue'
import type { NotifyOptions, NotifyState } from './types'
import { createNotifyState, getNotifyDefaultOptions, mergeNotifyOptions, normalizeNotifyOption, resolveNotifyDuration } from './options'

/** 单个 selector 的状态、计时器和请求版本；所有字段都属于提供者上下文。 */
export interface NotifyChannel {
  state: ShallowRef<NotifyState>
  timer: ReturnType<typeof setTimeout> | undefined
  request: number
  openedRequest: number
  closedRequest: number
}

/** 页面（或显式提供者）拥有的通道集合；活动状态不跨提供者共享。 */
export interface NotifyProvider {
  channels: Map<string, NotifyChannel>
  disposed: boolean
  ensure: (selector: string) => NotifyChannel
  show: (selector: string, option: NotifyOptions | string) => void
  close: (selector: string) => void
  dispose: () => void
}

export const notifyProviderKey: InjectionKey<NotifyProvider> = Symbol('wot-ui-x-notify-provider')

/**
 * 提供者身份使用当前 setup 作用域对象；同类重复调用命中同一项，
 * 后代优先 inject 祖先上下文，不会因 selector 相同而另建通道。
 * 不使用 WeakMap（UTS 未提供），最后一项卸载时立即删除。
 */
const providers = new Map<object, NotifyProvider>()

function clearChannelTimer(channel: NotifyChannel) {
  if (channel.timer === undefined) return
  clearTimeout(channel.timer)
  channel.timer = undefined
}

/** 关闭只改通道状态并让旧计时请求失效；不在这里触发组件回调。 */
export function closeNotifyChannel(channel: NotifyChannel) {
  clearChannelTimer(channel)
  channel.request += 1
  if (!channel.state.value.visible) return
  channel.state.value = { ...channel.state.value, visible: false }
}

function createNotifyProvider(): NotifyProvider {
  const channels = shallowReactive(new Map<string, NotifyChannel>())
  let disposed = false

  function ensure(selector: string): NotifyChannel {
    const existing = channels.get(selector)
    if (existing) return existing
    const channel: NotifyChannel = {
      state: shallowRef(createNotifyState(getNotifyDefaultOptions())),
      timer: undefined,
      request: 0,
      openedRequest: -1,
      closedRequest: -1
    }
    if (!disposed) channels.set(selector, channel)
    return channel
  }

  function show(selector: string, option: NotifyOptions | string) {
    if (disposed) return
    const channel = ensure(selector)
    clearChannelTimer(channel)
    // 每次 show 先让早先的计时请求失效，再按本次 duration 决定是否重新计时。
    channel.request += 1
    const request = channel.request
    const next = createNotifyState(mergeNotifyOptions(getNotifyDefaultOptions(), normalizeNotifyOption(option)))
    next.visible = true
    channel.state.value = next
    const duration = resolveNotifyDuration(next.duration)
    if (duration <= 0) return
    channel.timer = setTimeout(() => {
      channel.timer = undefined
      if (disposed || channel.request !== request) return
      closeNotifyChannel(channel)
    }, duration)
  }

  function close(selector: string) {
    const channel = channels.get(selector)
    if (channel) closeNotifyChannel(channel)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    for (const channel of channels.values()) {
      clearChannelTimer(channel)
      channel.request += 1
    }
    channels.clear()
  }

  return {
    channels,
    get disposed() {
      return disposed
    },
    ensure,
    show,
    close,
    dispose
  }
}

/** 创建或复用当前 setup 的上下文，并同步向子树 provide。 */
export function provideNotifyProvider(): NotifyProvider {
  const instance = getCurrentInstance()
  const injected = instance ? inject(notifyProviderKey, null) : null
  if (injected) return injected
  const scope = getCurrentScope()
  const identity: object | null = scope ?? (instance ? (instance as unknown as object) : null)
  if (identity) {
    const existing = providers.get(identity)
    if (existing && !existing.disposed) return existing
  }
  const provider = createNotifyProvider()
  if (identity) {
    providers.set(identity, provider)
    const cleanup = () => {
      if (providers.get(identity) === provider) providers.delete(identity)
      provider.dispose()
    }
    if (instance) onBeforeUnmount(cleanup)
    else if (scope) onScopeDispose(cleanup)
  }
  if (instance) provide(notifyProviderKey, provider)
  return provider
}

/** 组件只读取已有通道；该 selector 未被 useNotify 声明时保持受控模式。 */
export function useNotifyChannel(selector: string): ComputedRef<NotifyChannel | null> {
  const instance = getCurrentInstance()
  const provider = instance ? inject(notifyProviderKey, null) : null
  return computed(() => {
    if (!provider || provider.disposed) return null
    return provider.channels.get(selector) ?? null
  })
}

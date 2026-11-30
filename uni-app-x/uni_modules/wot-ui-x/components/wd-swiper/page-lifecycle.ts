import { onBeforeUnmount } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'

// #ifdef WEB
interface VisibilityCallbacks {
  show?: () => void
  hide?: () => void
}
/** 共享函数被两个绑定引用，防止生产压缩把转发闭包内联到组件 setup。 */
function invokeVisibility(callbacks: VisibilityCallbacks, name: 'show' | 'hide') {
  callbacks[name]?.()
}
// #endif

// #ifndef WEB
/** Page hooks may outlive a child; the registered relay must not retain its callbacks after unmount. */
function createRelay(show: (() => void) | undefined, hide: (() => void) | undefined) {
  return {
    show: () => show?.(),
    hide: () => hide?.(),
    dispose: () => {
      show = undefined
      hide = undefined
    }
  }
}
// #endif
export function useSwiperPageLifecycle(show: () => void, hide: () => void) {
  // #ifdef WEB
  const callbacks: VisibilityCallbacks = { show, hide }
  onShow(invokeVisibility.bind(null, callbacks, 'show'))
  onHide(invokeVisibility.bind(null, callbacks, 'hide'))
  onBeforeUnmount(() => {
    callbacks.show = undefined
    callbacks.hide = undefined
  })
  // #endif
  // #ifndef WEB
  const relay = createRelay(show, hide)
  onShow(relay.show)
  onHide(relay.hide)
  onBeforeUnmount(relay.dispose)
  // #endif
}

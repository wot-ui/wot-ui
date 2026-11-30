import { onBeforeUnmount } from 'vue'
import { onHide, onShow, onResize } from '@dcloudio/uni-app'

/** 页面可能比子组件存活更久；转发闭包独立于组件 setup，卸载时断开订阅者。 */
function createRelay(show: (() => void) | undefined, hide: (() => void) | undefined, resize: (() => void) | undefined) {
  return {
    show: () => show?.(),
    hide: () => hide?.(),
    resize: () => resize?.(),
    dispose: () => {
      show = undefined
      hide = undefined
      resize = undefined
    }
  }
}

/** 保持页面生命周期语义，并释放已经卸载的子组件回调。 */
export function usePageLifecycleRelay(show: () => void, hide: () => void, resize?: () => void) {
  const relay = createRelay(show, hide, resize)
  onShow(relay.show)
  onHide(relay.hide)
  if (resize) onResize(relay.resize)
  onBeforeUnmount(relay.dispose)
}

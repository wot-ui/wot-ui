import { provideNotifyProvider } from './context'
import type { NotifyOptions } from './types'

export { setNotifyDefaultOptions, resetNotifyDefaultOptions } from './options'
export type {
  NotifyClickEvent,
  NotifyOptions,
  NotifyPortalError,
  NotifyPosition,
  NotifyProps,
  NotifyState,
  NotifyThemeVars,
  NotifyType,
  NotifyVariant
} from './types'

/**
 * 页面 setup 中获取通知 API。相同 setup 重复调用复用同一提供者，
 * 不同 selector 各自拥有状态与计时器；后代组件通过同一次 provide 注入。
 */
export function useNotify(selector: string = '') {
  const provider = provideNotifyProvider()
  provider.ensure(selector)
  return {
    showNotify(option: NotifyOptions | string) {
      provider.show(selector, option)
    },
    closeNotify() {
      provider.close(selector)
    }
  }
}

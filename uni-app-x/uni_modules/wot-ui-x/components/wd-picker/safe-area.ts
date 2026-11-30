/**
 * Picker 本地的底部安全区读取。
 *
 * x Popup 没有 `safeAreaInsetBottom`，不能把旧 prop 透传后当作已生效。这里只通过公开窗口 API
 * 读取 `safeAreaInsets.bottom`，由 Picker 自己给内容根节点补一次 padding-bottom，Popup 与页面
 * 不再加同向留白。不使用 `env(safe-area-inset-bottom)`，避免与 API 值叠加。
 */
interface RawWindowInfo {
  safeAreaInsets?: { bottom?: number }
}

interface PickerUniApi {
  getWindowInfo?: () => RawWindowInfo | undefined
  getSystemInfoSync?: () => RawWindowInfo | undefined
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: PickerUniApi

/** 读取底部安全距离；取不到或非法时为 0。 */
export function readPickerBottomInset(): number {
  let raw: RawWindowInfo | undefined
  try {
    if (typeof uni === 'undefined') return 0
    raw =
      typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : undefined
  } catch {
    return 0
  }
  const bottom = raw && raw.safeAreaInsets ? raw.safeAreaInsets.bottom : undefined
  return typeof bottom === 'number' && Number.isFinite(bottom) && bottom > 0 ? bottom : 0
}

/** 订阅窗口尺寸变化；不可用时返回空清理函数。 */
export function subscribePickerResize(handler: () => void): () => void {
  try {
    if (typeof uni === 'undefined' || typeof uni.onWindowResize !== 'function') return () => {}
    uni.onWindowResize(handler)
    return () => {
      try {
        if (typeof uni.offWindowResize === 'function') uni.offWindowResize(handler)
      } catch {
        // 取消订阅失败不应阻断卸载。
      }
    }
  } catch {
    return () => {}
  }
}

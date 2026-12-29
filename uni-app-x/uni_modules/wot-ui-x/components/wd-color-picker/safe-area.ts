/**
 * ColorPicker 底部安全区读取（与 wd-picker/safe-area.ts 保持同一公开窗口 API 约定）。
 */
interface RawWindowInfo {
  safeAreaInsets?: { bottom?: number }
}

interface ColorPickerSafeAreaUni {
  getWindowInfo?: () => RawWindowInfo | undefined
  getSystemInfoSync?: () => RawWindowInfo | undefined
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: ColorPickerSafeAreaUni

/** 读取底部安全距离；取不到或非法时返回 0。 */
export function readColorPickerBottomInset(): number {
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
export function subscribeColorPickerResize(handler: () => void): () => void {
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

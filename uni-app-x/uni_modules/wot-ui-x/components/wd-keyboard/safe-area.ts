/**
 * Keyboard 本地的窗口底部安全区读取。
 *
 * x Popup 没有 `safeAreaInsetBottom`，不能把旧 prop 透传后当作已生效。这里只用公开窗口 API
 * 读取底部安全距离，由 Keyboard 内容根节点补一次 padding-bottom；Popup 与页面都不再加同向
 * 留白，避免重复计入。不使用 `env(safe-area-inset-bottom)`，防止与 API 值叠加。
 */
interface RawWindowInfo {
  screenHeight?: number
  safeArea?: { bottom?: number }
  safeAreaInsets?: { bottom?: number }
}

interface KeyboardUniApi {
  getWindowInfo?: () => RawWindowInfo | undefined
  getSystemInfoSync?: () => RawWindowInfo | undefined
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: KeyboardUniApi

function toFinite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function toNonNegative(value: unknown): number {
  const number = toFinite(value)
  return number !== undefined && number > 0 ? number : 0
}

/**
 * 优先使用 `safeAreaInsets.bottom`；缺失时仅在 MP-WEIXIN 分支沿用旧 Popup 的
 * `screenHeight - safeArea.bottom` 换算，避免 H5 地址栏差异误算出留白。读不到时为 0。
 */
export function readKeyboardBottomInset(): number {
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
  if (!raw || typeof raw !== 'object') return 0
  const inset = toNonNegative(raw.safeAreaInsets?.bottom)
  if (inset > 0) return inset
  // #ifdef MP-WEIXIN
  // 微信窗口信息可能只有 safeArea/screenHeight；沿用旧 Popup 的 MP-WEIXIN 换算。
  const screenHeight = toNonNegative(raw.screenHeight)
  const safeBottom = toNonNegative(raw.safeArea?.bottom)
  if (screenHeight > 0 && safeBottom > 0) return Math.max(0, screenHeight - safeBottom)
  // #endif
  return 0
}

/** 订阅公开的窗口尺寸变化；不可用时返回空清理函数，卸载时调用。 */
export function subscribeKeyboardResize(handler: () => void): () => void {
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

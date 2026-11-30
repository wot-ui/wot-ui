export const ACTION_SHEET_ACTIONS_MAX_HEIGHT_RATIO = 0.5
export const ACTION_SHEET_FALLBACK_WINDOW_HEIGHT = 800

/**
 * ActionSheet 本地的窗口/底部安全区读取。
 *
 * x Popup 没有 `safeAreaInsetBottom`，不能把旧 prop 透传后当作已生效。这里只用公开窗口 API
 * 读取底部安全距离，由 ActionSheet 自己给内容根节点补一次 padding-bottom；Popup 与页面
 * 都不再加同向留白，避免重复计入。不使用 `env(safe-area-inset-bottom)`，防止与 API 值叠加。
 */
export interface ActionSheetViewport {
  /** 窗口高度，用于换算约半屏的 actions 滚动高度；取不到时为 0。 */
  windowHeight: number
  /** 底部安全区，单位 px；取不到时为 0。 */
  bottomInset: number
}

interface RawWindowInfo {
  windowHeight?: number
  screenHeight?: number
  safeAreaInsets?: { bottom?: number }
}

interface ActionSheetUniApi {
  getWindowInfo?: () => RawWindowInfo | undefined
  getSystemInfoSync?: () => RawWindowInfo | undefined
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: ActionSheetUniApi

function toFinite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function toNonNegative(value: unknown): number {
  const number = toFinite(value)
  return number !== undefined && number > 0 ? number : 0
}

/**
 * 读取窗口信息。优先 `getWindowInfo`，缺失时退回 `getSystemInfoSync`。
 *
 * 底部安全区只认 `safeAreaInsets.bottom`，与 x Navbar 的 `device-info.ts` 一致：
 * 不用 `screenHeight - safeArea.bottom` 跨端猜测，避免在 H5 地址栏/窗口高度差异下
 * 误算出非 0 留白；读不到时为 0。Popup 与页面都不再加同向 padding。
 */
export function readActionSheetViewport(): ActionSheetViewport | null {
  let raw: RawWindowInfo | undefined
  try {
    if (typeof uni === 'undefined') return null
    raw =
      typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : undefined
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object') return null
  const windowHeight = toNonNegative(raw.windowHeight) || toNonNegative(raw.screenHeight)
  return { windowHeight, bottomInset: toNonNegative(raw.safeAreaInsets?.bottom) }
}

/** 订阅公开的窗口尺寸变化；不可用时返回空清理函数，卸载时调用。 */
export function subscribeActionSheetResize(handler: () => void): () => void {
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

/** 约半屏的 actions 滚动高度：旧 `max-height: 50vh` 换成可直接断言的像素值。 */
export function resolveActionSheetActionsMaxHeight(windowHeight: number): number {
  const height = Number.isFinite(windowHeight) && windowHeight > 0 ? windowHeight : ACTION_SHEET_FALLBACK_WINDOW_HEIGHT
  return Math.round(height * ACTION_SHEET_ACTIONS_MAX_HEIGHT_RATIO)
}

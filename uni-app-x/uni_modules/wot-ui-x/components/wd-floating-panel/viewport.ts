/**
 * FloatingPanel 本地的窗口/底部安全区读取。
 *
 * 不依赖 `env(safe-area-inset-bottom)` 与 API 值叠加：开启 `safeAreaInsetBottom` 时只把
 * `safeAreaInsets.bottom` 作为一次 padding-bottom 写进面板高度（border-box），锚点高度
 * 不再额外增加安全区，避免“双加”。读取不到时按 0 处理，不阻断渲染。
 */
export interface FloatingPanelViewport {
  /** 窗口高度；取不到时为 0，锚点规范化会回退稳定值。 */
  windowHeight: number
  /** 底部安全区，单位 px；取不到时为 0。 */
  bottomInset: number
}

interface RawWindowInfo {
  windowHeight?: unknown
  screenHeight?: unknown
  safeAreaInsets?: { bottom?: unknown } | null
}

interface FloatingPanelUniApi {
  getWindowInfo?: () => RawWindowInfo | undefined
  getSystemInfoSync?: () => RawWindowInfo | undefined
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: FloatingPanelUniApi

function toFinite(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return undefined
}

function toNonNegative(value: unknown): number {
  const number = toFinite(value)
  return number !== undefined && number > 0 ? number : 0
}

/** 读取窗口信息；优先 `getWindowInfo`，缺失时退回 `getSystemInfoSync`。 */
export function readFloatingPanelViewport(): FloatingPanelViewport {
  let raw: RawWindowInfo | undefined
  try {
    if (typeof uni === 'undefined') return { windowHeight: 0, bottomInset: 0 }
    raw =
      typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : undefined
  } catch {
    return { windowHeight: 0, bottomInset: 0 }
  }
  if (!raw || typeof raw !== 'object') return { windowHeight: 0, bottomInset: 0 }
  const windowHeight = toNonNegative(raw.windowHeight) || toNonNegative(raw.screenHeight)
  return { windowHeight, bottomInset: toNonNegative(raw.safeAreaInsets?.bottom) }
}

/** 订阅公开的窗口尺寸变化；不可用时返回空清理函数，卸载时调用。 */
export function subscribeFloatingPanelResize(handler: () => void): () => void {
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

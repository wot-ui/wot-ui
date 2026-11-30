export interface NotifyWindowInsets {
  /** 内容区相对窗口顶部的偏移；App 上通常为 0。 */
  top: number
  /** 内容区底部偏移；不使用屏幕高度减安全区推算。 */
  bottom: number
}

interface NotifyWindowInfo {
  windowTop?: number
  windowBottom?: number
}

declare const uni:
  | {
      getWindowInfo?: () => NotifyWindowInfo | undefined
      getSystemInfoSync?: () => NotifyWindowInfo | undefined
    }
  | undefined

function toOffset(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

/**
 * 位置使用当前页面/窗口内容区坐标，不复制旧版 `--window-top` / `--window-bottom`，
 * 也不额外叠加状态栏；safeHeight 由组件单独相加一次。
 */
export function readNotifyWindowInsets(): NotifyWindowInsets {
  try {
    if (typeof uni === 'undefined') return { top: 0, bottom: 0 }
    const info =
      typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : undefined
    return { top: toOffset(info?.windowTop), bottom: toOffset(info?.windowBottom) }
  } catch {
    return { top: 0, bottom: 0 }
  }
}

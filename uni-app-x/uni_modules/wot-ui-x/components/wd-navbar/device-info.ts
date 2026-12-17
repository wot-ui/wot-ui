/**
 * Navbar 本地的窗口/胶囊信息读取与高度计算。
 *
 * 只使用公开的窗口、页面与胶囊 API，不复制旧库共享 `useDeviceInfo` 到公共目录，
 * 也不在运行时引用其它组件的内部 helper。screen / window 的尺寸分别保留，
 * 不用 `screenHeight - safeArea.bottom` 跨端猜测底部安全区。
 */

/** 与导航栏相关的窗口信息；page 尺寸不在这里推断。 */
export interface NavbarWindowInfo {
  /** 状态栏高度；取不到时为 0。 */
  statusBarHeight: number
  /** 顶部安全区距离（仅用于诊断与状态栏回退）。 */
  safeAreaTop: number
  windowWidth: number
  windowHeight: number
  screenWidth: number
  screenHeight: number
}

/** 小程序胶囊按钮的公开矩形。 */
export interface NavbarCapsuleRect {
  width: number
  height: number
  left: number
  right: number
  top: number
  bottom: number
}

/** 导航栏内容高度与状态栏高度。 */
export interface NavbarMetrics {
  statusBarHeight: number
  navBarHeight: number
}

/** 最终参与布局的高度；状态栏只在 safeAreaInsetTop 开启时计入一次。 */
export interface NavbarHeights extends NavbarMetrics {
  topInset: number
  totalHeight: number
}

interface RawWindowInfo {
  statusBarHeight?: number
  windowWidth?: number
  windowHeight?: number
  screenWidth?: number
  screenHeight?: number
  safeArea?: { top?: number; left?: number; right?: number; bottom?: number }
  safeAreaInsets?: { top?: number; left?: number; right?: number; bottom?: number }
}

interface RawCapsuleRect {
  width?: number
  height?: number
  left?: number
  right?: number
  top?: number
  bottom?: number
}

interface NavbarUniApi {
  getWindowInfo?: () => RawWindowInfo | undefined
  getSystemInfoSync?: () => RawWindowInfo | undefined
  getMenuButtonBoundingClientRect?: () => RawCapsuleRect | undefined
  onWindowResize?: (handler: () => void) => void
  offWindowResize?: (handler: () => void) => void
}

declare const uni: NavbarUniApi

/** 旧版无胶囊时的主题 fallback；由 `navbar-height`（当前映射 `n-44`）覆盖。 */
export const NAVBAR_HEIGHT_FALLBACK = 44
/** 与小程序系统胶囊保持的水平间距。 */
export const NAVBAR_CAPSULE_GAP = 8

function toFinite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function toNonNegative(value: unknown): number {
  const number = toFinite(value)
  return number !== undefined && number > 0 ? number : 0
}

/**
 * 读取窗口信息：优先 `getWindowInfo`（App 页面 ready 后更准确），缺失时退回 `getSystemInfoSync`。
 * 返回值只包含本组件会消费的字段；读不到时返回 null，由调用方使用主题 fallback。
 */
export function readNavbarWindowInfo(): NavbarWindowInfo | null {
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
  const safeAreaTop = toNonNegative(raw.safeAreaInsets?.top) || toNonNegative(raw.safeArea?.top)
  return {
    // 状态栏高度优先取 API 原值；缺失或负数时退回顶部安全区距离，仍取不到则为 0。
    statusBarHeight: toNonNegative(raw.statusBarHeight) || safeAreaTop,
    safeAreaTop,
    windowWidth: toNonNegative(raw.windowWidth),
    windowHeight: toNonNegative(raw.windowHeight),
    screenWidth: toNonNegative(raw.screenWidth),
    screenHeight: toNonNegative(raw.screenHeight)
  }
}

/**
 * 读取小程序胶囊按钮矩形。
 * 全零、负尺寸、越界或绝对不是可用区域时返回 null，避免旧版“无胶囊导致导航高度为负”的问题。
 */
export function readNavbarCapsule(windowInfo: NavbarWindowInfo | null): NavbarCapsuleRect | null {
  let raw: RawCapsuleRect | undefined
  try {
    if (typeof uni === 'undefined' || typeof uni.getMenuButtonBoundingClientRect !== 'function') return null
    raw = uni.getMenuButtonBoundingClientRect()
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object') return null
  const width = toFinite(raw.width)
  const height = toFinite(raw.height)
  const left = toFinite(raw.left)
  const right = toFinite(raw.right)
  const top = toFinite(raw.top)
  const bottom = toFinite(raw.bottom)
  if (width === undefined || height === undefined || left === undefined || right === undefined || top === undefined || bottom === undefined)
    return null
  if (width <= 0 || height <= 0) return null
  if (top < 0 || left < 0 || bottom <= top || right <= left) return null
  if (windowInfo && windowInfo.windowWidth > 0 && (left >= windowInfo.windowWidth || right > windowInfo.windowWidth + 1)) return null
  return { width, height, left, right, top, bottom }
}

/**
 * 旧版公式为 `capsule.height + (capsule.top - statusBarHeight) * 2`，
 * 没有胶囊时该值为 0（旧版甚至可能为负）。x 改为：
 * 只有同时拿到窗口信息（状态栏已知）且胶囊有效、结果为正数才采用，否则使用主题的 `navbar-height` fallback。
 */
export function resolveNavbarMetrics(windowInfo: NavbarWindowInfo | null, capsule: NavbarCapsuleRect | null, fallbackHeight: number): NavbarMetrics {
  const statusBarHeight = windowInfo ? windowInfo.statusBarHeight : 0
  const fallback = Number.isFinite(fallbackHeight) && fallbackHeight > 0 ? fallbackHeight : NAVBAR_HEIGHT_FALLBACK
  let navBarHeight = fallback
  if (windowInfo && capsule) {
    const computed = capsule.height + (capsule.top - statusBarHeight) * 2
    if (Number.isFinite(computed) && computed > 0) navBarHeight = computed
  }
  return { statusBarHeight, navBarHeight }
}

/** 组合最终高度：状态栏只在 `safeAreaInsetTop` 开启时计入一次。 */
export function resolveNavbarHeights(metrics: NavbarMetrics, safeAreaInsetTop: boolean): NavbarHeights {
  const statusBarHeight = toNonNegative(metrics.statusBarHeight)
  const navBarHeight = Number.isFinite(metrics.navBarHeight) && metrics.navBarHeight > 0 ? metrics.navBarHeight : NAVBAR_HEIGHT_FALLBACK
  const topInset = safeAreaInsetTop ? statusBarHeight : 0
  return { statusBarHeight, navBarHeight, topInset, totalHeight: navBarHeight + topInset }
}

/**
 * 小程序系统胶囊与右侧按钮的水平避让距离。
 * 只在胶囊有效且能取到窗口宽度时返回正数；H5/App 没有胶囊时为 0。
 */
export function resolveNavbarRightInset(windowInfo: NavbarWindowInfo | null, capsule: NavbarCapsuleRect | null): number {
  if (!windowInfo || !capsule || !(windowInfo.windowWidth > 0)) return 0
  const inset = windowInfo.windowWidth - capsule.left + NAVBAR_CAPSULE_GAP
  return Number.isFinite(inset) && inset > 0 ? inset : 0
}

/** 标题保持整栏居中，因此两边都要留出较宽一侧所需的距离。 */
export function resolveNavbarCenteredTitleWidth(barWidth: number, leftWidth: number, rightWidth: number, capsuleInset: number): number {
  const side = Math.max(leftWidth, rightWidth + capsuleInset)
  return Math.max(0, barWidth - 2 * side)
}

/**
 * 订阅公开的窗口尺寸变化事件；不可用时返回空清理函数。
 * 组件卸载必须调用返回值，避免页面切换后仍触发重测。
 */
export function onNavbarWindowResize(handler: () => void): () => void {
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

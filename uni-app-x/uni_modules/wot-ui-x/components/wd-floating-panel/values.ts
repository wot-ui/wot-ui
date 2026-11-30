/**
 * FloatingPanel 的锚点、阻尼与时长计算。
 *
 * 旧实现把锚点直接当作 props 数组使用，并用 truthy 判断首尾项：
 * - `anchors[0] ? ... : 100` 会忽略显式 0；
 * - 空数组/非有限值会把 NaN 写进样式；
 * - 乱序、重复锚点会让 `closest` 的“同距离取前项”失真。
 * 这里只在本地生成规范化副本，不排序/改写用户传入的数组。
 */

/** 默认最小锚点，与旧版 `anchors[0]` 回退值一致。 */
export const FLOATING_PANEL_DEFAULT_MIN = 100
/** 旧 `windowHeight * 0.6` 的比例。 */
export const FLOATING_PANEL_DEFAULT_MAX_RATIO = 0.6
/** 取不到窗口高度时的稳定回退，避免默认最大锚点变成 0。 */
export const FLOATING_PANEL_FALLBACK_WINDOW_HEIGHT = 667
/** 旧版阻尼系数。 */
export const FLOATING_PANEL_DAMP = 0.2
/** 默认动画时长（ms）。 */
export const FLOATING_PANEL_DEFAULT_DURATION = 300

export interface FloatingPanelAnchors {
  /** 规范化后的升序锚点，至少两项；单锚点会展开为相同的最小/最大项。 */
  anchors: number[]
  /** 来源：显式传入的合法锚点，或空/全非法时使用的默认锚点。 */
  source: 'props' | 'default'
  /** 被忽略的非有限值/负数/非数字项数量，供诊断使用。 */
  ignored: number
}

function isNonNegativeFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

/** 默认锚点：`[100, round(windowHeight * 0.6)]`，窗口异常时仍保证不小于 100。 */
export function defaultFloatingPanelAnchors(windowHeight: number): number[] {
  const height = isNonNegativeFinite(windowHeight) && windowHeight > 0 ? windowHeight : FLOATING_PANEL_FALLBACK_WINDOW_HEIGHT
  const max = Math.max(FLOATING_PANEL_DEFAULT_MIN, Math.round(height * FLOATING_PANEL_DEFAULT_MAX_RATIO))
  return [FLOATING_PANEL_DEFAULT_MIN, max]
}

/**
 * 规范化锚点：
 * - 只保留非负有限数字，过滤 NaN/Infinity/负数/非数字；
 * - 去重后升序排序，不改写原数组；
 * - 空/全非法 → 默认 `[100, round(windowHeight * 0.6)]`；
 * - 仅一个有效锚点 → `[anchor, anchor]`，面板固定在该高度，拖动有阻尼但结束回到该点；
 * - 重复锚点去重后只剩一个 → 同上，不会 `reduce` 空数组。
 */
export function normalizeFloatingPanelAnchors(raw: unknown, windowHeight: number): FloatingPanelAnchors {
  const list = Array.isArray(raw) ? raw : []
  const valid: number[] = []
  let ignored = 0
  for (const value of list) {
    if (isNonNegativeFinite(value)) valid.push(value)
    else ignored++
  }
  const unique = Array.from(new Set(valid)).sort((left, right) => left - right)
  if (unique.length === 0) {
    return { anchors: defaultFloatingPanelAnchors(windowHeight), source: 'default', ignored }
  }
  if (unique.length === 1) {
    return { anchors: [unique[0], unique[0]], source: 'props', ignored }
  }
  return { anchors: unique, source: 'props', ignored }
}

/** 数值收敛到 2 位小数，避免阻尼乘法的浮点尾数进入样式与事件。 */
export function roundFloatingPanelValue(value: number): number {
  return Math.round(value * 100) / 100
}

/** 限制在 [min, max]；非有限值回退 min，且不会把 NaN 写出。 */
export function clampFloatingPanelHeight(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  const lower = Number.isFinite(min) ? min : 0
  const upper = Number.isFinite(max) ? Math.max(lower, max) : lower
  return Math.min(Math.max(value, lower), upper)
}

/**
 * 按旧版 0.2 阻尼计算拖动高度。
 * 与旧版在 `[min, max]` 及向上越界时一致；向下拖过 0 后不再像旧版那样反弹回最大高度，
 * 而是继续阻尼收敛并夹在 0，修复旧的负高度/回弹缺陷。
 */
export function dampFloatingPanelHeight(raw: number, min: number, max: number, damp: number = FLOATING_PANEL_DAMP): number {
  if (!Number.isFinite(raw)) return Number.isFinite(min) ? min : 0
  const lower = Number.isFinite(min) ? min : 0
  const upper = Number.isFinite(max) ? Math.max(lower, max) : lower
  const ratio = Number.isFinite(damp) && damp >= 0 ? damp : FLOATING_PANEL_DAMP
  if (raw > upper) return upper + (raw - upper) * ratio
  if (raw < lower) return Math.max(0, lower - (lower - raw) * ratio)
  return raw
}

/**
 * 最近锚点；同距离取前项（也即排序后的较小值），与旧版实现一致。
 * 空数组防御性返回 0，但规范化后的锚点不会为空。
 */
export function closestFloatingPanelAnchor(anchors: readonly number[], height: number): number {
  if (!anchors.length) return Number.isFinite(height) ? height : 0
  let result = anchors[0]
  let distance = Math.abs(height - result)
  for (let index = 1; index < anchors.length; index++) {
    const nextDistance = Math.abs(height - anchors[index])
    if (nextDistance < distance) {
      result = anchors[index]
      distance = nextDistance
    }
  }
  return result
}

/** 解析 duration：数字/数字字符串为 ms，`300ms`/`0.3s` 也接受；0 生效，非法值回退 300。 */
export function parseFloatingPanelDuration(value: number | string | null | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : FLOATING_PANEL_DEFAULT_DURATION
  }
  if (typeof value !== 'string') return FLOATING_PANEL_DEFAULT_DURATION
  const text = value.trim()
  if (!text) return FLOATING_PANEL_DEFAULT_DURATION
  const match = /^(\d+(?:\.\d+)?)(ms|s)?$/.exec(text)
  if (!match) return FLOATING_PANEL_DEFAULT_DURATION
  const amount = Number(match[1])
  if (!Number.isFinite(amount) || amount < 0) return FLOATING_PANEL_DEFAULT_DURATION
  return match[2] === 's' ? amount * 1000 : amount
}

/** 具体 px；非有限值收敛为 0，不写 NaN/Infinity。 */
export function formatFloatingPanelPx(value: number): string {
  return `${Number.isFinite(value) ? roundFloatingPanelValue(value) : 0}px`
}

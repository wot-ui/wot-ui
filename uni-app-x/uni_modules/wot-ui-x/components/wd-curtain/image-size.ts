/**
 * 幕帘图片尺寸解析。
 *
 * 旧 `wd-curtain.vue` 只在 `props.width` 为真值时输出自定义尺寸：
 * `width: ${width}px; height: ${width / imgScale}px`。旧实现没有校验 load 事件里的
 * `detail.width/height`，快速换图、无 detail、0 尺寸时会得到 NaN / Infinity，
 * 并把上一张图的宽高比带到新图上。这里把校验收敛到纯函数，组件只消费结果。
 */

/** 图片自然尺寸比例，初始值与原实现一致为 1（高度先等于 width，load 后再校正）。 */
export const DEFAULT_IMAGE_SCALE = 1

/** 图片 load 事件 detail 的最小形状。 */
export interface CurtainImageDetail {
  width?: number
  height?: number
}

/** 正有限数才可作为宽高；0、负数、NaN、Infinity 一律无效。 */
export function isPositiveFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

/**
 * 计算宽高比。detail 缺失、字段无效或高度为 0 时保留当前比例，
 * 不输出 NaN / Infinity，也不把失败加载当成新尺寸。
 */
export function resolveImageScale(detail: CurtainImageDetail | null | undefined, current: number = DEFAULT_IMAGE_SCALE): number {
  const safeCurrent = isPositiveFinite(current) ? current : DEFAULT_IMAGE_SCALE
  if (!detail) return safeCurrent
  if (!isPositiveFinite(detail.width) || !isPositiveFinite(detail.height)) return safeCurrent
  const scale = detail.width / detail.height
  return isPositiveFinite(scale) ? scale : safeCurrent
}

/**
 * 旧版图片样式：`width` 未设置（含 0）时不输出自定义尺寸，使用图片自然尺寸。
 * 非法 width 与非法比例都不会产生负值、NaN 或 Infinity。
 */
export function resolveImageStyle(width: number | undefined, scale: number): string {
  if (!isPositiveFinite(width)) return ''
  const safeScale = isPositiveFinite(scale) ? scale : DEFAULT_IMAGE_SCALE
  const height = width / safeScale
  if (!isPositiveFinite(height)) return `width:${width}px;`
  return `width:${width}px;height:${height}px;`
}

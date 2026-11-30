/** 固定行高窗口。无效尺寸回退完整列表，保留动态高度组件的默认行为。 */
export function resolveFixedWindow(count: number, scrollTop: number, height: number, itemHeight: number, enabled = true, buffer = 2) {
  const total = Math.max(0, Math.floor(count))
  if (!enabled || !Number.isFinite(height) || height <= 0 || !Number.isFinite(itemHeight) || itemHeight <= 0) {
    return { start: 0, end: total, before: 0, after: 0, virtual: false }
  }
  const top = Math.max(0, Math.min(Number.isFinite(scrollTop) ? scrollTop : 0, Math.max(0, total * itemHeight - height)))
  const overscan = Math.max(0, Math.floor(buffer))
  const start = Math.max(0, Math.floor(top / itemHeight) - overscan)
  const end = Math.min(total, Math.ceil((top + height) / itemHeight) + overscan)
  return { start, end, before: start * itemHeight, after: (total - end) * itemHeight, virtual: true }
}

/** 只接受明确 px 或无单位像素；百分比、rpx、calc 不能直接推断视口高度。 */
export function readPixelHeight(value: string): number {
  return /^\s*\d+(?:\.\d+)?(?:px)?\s*$/.test(value) ? Number.parseFloat(value) : NaN
}

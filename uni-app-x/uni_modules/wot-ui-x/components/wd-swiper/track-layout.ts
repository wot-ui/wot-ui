/** Place each stable item in the closest periodic window; no clones. */
export function itemPosition(index: number, total: number, visible: number, viewport: number, circular: boolean): number {
  if (!circular || total <= visible) return index
  return index + Math.floor((viewport + (visible - 1) / 2 + total / 2 - index) / total) * total
}
export function normalizeCurrent(value: number, total: number, visible: number, circular: boolean): number {
  if (total <= visible || total <= 0) return 0
  const index = Number.isFinite(value) ? Math.trunc(value) : 0
  return circular ? ((index % total) + total) % total : Math.max(0, Math.min(index, total - visible))
}

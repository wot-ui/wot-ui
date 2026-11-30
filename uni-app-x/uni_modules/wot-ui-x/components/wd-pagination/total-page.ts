/** 总页数计算的输入，全部来自 props，组件不保留内部副本。 */
export interface TotalPageInput {
  total: number
  totalPage: number
  pageSize: number
}

/** 只有有限正数参与计算；0、负数、NaN、Infinity 一律按 0。 */
function positiveOrZero(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

/** 有限非负的 totalPage 取整数部分，其余（负数、NaN、Infinity）按 0。 */
function nonNegativeInteger(value: number): number {
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

/**
 * 响应式计算总页数，修正旧版双 watcher 的三个问题：
 * 1. `total` 的默认 0 会覆盖显式 `totalPage`；
 * 2. `pageSize` 变化不重新计算；
 * 3. `totalPage` 后续更新被忽略。
 *
 * 优先级：pageSize 非有限或 <= 0 → 0；total 为有限正数 → ceil(total / pageSize)；
 * 否则回退 totalPage（默认 props 值 1）。`total = 0` 因此改用 `totalPage`，属于本轮明确修改。
 */
export function resolveTotalPage(input: TotalPageInput): number {
  if (!Number.isFinite(input.pageSize) || input.pageSize <= 0) return 0
  const total = positiveOrZero(input.total)
  if (total > 0) return Math.ceil(total / input.pageSize)
  return nonNegativeInteger(input.totalPage)
}

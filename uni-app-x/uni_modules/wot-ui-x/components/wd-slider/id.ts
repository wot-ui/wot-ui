/**
 * 每个滑块实例使用独立的轨道节点 id，避免同页多个实例的 selector query 相互命中。
 * 只在组件内部使用，不进入公共 API。
 */
let nextId = 0

export function createSliderId() {
  return `wd-slider-${++nextId}`
}

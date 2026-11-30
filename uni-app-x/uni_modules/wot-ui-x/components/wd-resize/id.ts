/**
 * 每个 Resize 实例使用独立的节点 id，selector query 同时通过 `.in(scope)` 限定实例，
 * 避免同页多个 Resize 互相命中。只在组件内部使用，不进入公共 API。
 */
let nextId = 0

export function createResizeId() {
  return `wd-resize-${++nextId}`
}

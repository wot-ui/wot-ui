/**
 * 每个实例使用独立的根节点 id，避免同页多个 SlideVerify 的 selector query 相互命中。
 * 只在组件内部使用，不进入公共 API。
 */
let nextId = 0

export function createSlideVerifyId(): string {
  return `wd-slide-verify-${++nextId}`
}

/** 表单项稳定 id：一次创建、跨层读写；数值大小不代表渲染位置。 */
let seed = 0

export function createFormItemId(): string {
  seed += 1
  return `wd-form-item-${seed}`
}

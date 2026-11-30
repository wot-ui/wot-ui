/** 组件内部生成的 DOM id 前缀；全局递增，避免同页多实例或递归节点重名。 */
let domSequence = 0

export function createRichTextDomId(prefix: string): string {
  domSequence += 1
  return `${prefix}-${domSequence}`
}

/** CollapseItem 内部身份，仅用于同一 Collapse 内的顺序解析与测量选择器，不作为公开 API。 */
let sequence = 0

export function createCollapseItemId(): string {
  return 'wot-collapse-item-x-' + ++sequence
}

/** GridItem 内部身份，只用于与同一 Grid 的注册成员匹配，不作为公开 API。 */
let sequence = 0

export function createGridItemId(): string {
  return 'wot-grid-item-x-' + ++sequence
}

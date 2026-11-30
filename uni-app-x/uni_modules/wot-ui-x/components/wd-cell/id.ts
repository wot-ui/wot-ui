/** Cell 内部身份，仅用于同一 CellGroup 内的顺序解析，不作为公开 API。 */
let sequence = 0

export function createCellId(): string {
  return 'wot-cell-x-' + ++sequence
}

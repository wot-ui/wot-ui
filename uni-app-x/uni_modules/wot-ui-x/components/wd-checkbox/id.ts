/** Checkbox 内部身份，仅用于组内身份/注销与重复 name 核对，不作为公开 API。 */
let sequence = 0

export function createCheckboxId(): string {
  return 'wot-checkbox-x-' + ++sequence
}

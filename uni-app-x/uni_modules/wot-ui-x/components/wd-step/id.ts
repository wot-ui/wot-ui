/** Step 内部身份，仅用于与 Steps 的顺序快照匹配锚点；不作为公开 API。 */
let sequence = 0

export function createStepId(): string {
  return 'wot-step-x-' + ++sequence
}

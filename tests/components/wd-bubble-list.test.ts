import { describe, expect, it } from 'vitest'
import ClassicBubbleList from '@/uni_modules/wot-ui/components/wd-bubble-list/wd-bubble-list.vue'
import * as classic from '@/uni_modules/wot-ui/components/wd-bubble-list/state'
import * as vapor from '../../uni-app-x/uni_modules/wot-ui-x/components/wd-bubble-list/state'
import { testBubbleListContract } from './bubble-list-contract'

testBubbleListContract(ClassicBubbleList)

describe.each([
  ['Classic', classic],
  ['X', vapor]
] as const)('%s BubbleList geometry', (_, logic) => {
  it('uses keyOption and keeps numeric keys separate from strings and fallbacks', () => {
    expect(logic.resolveBubbleListKeys([{ key: 0 }, { key: '0' }, {}], 'key')).toEqual(['business:number:0', 'business:string:0', 'fallback:index:2'])
    expect(() => logic.resolveBubbleListKeys([{ id: 'same' }, { id: 'same' }], 'id')).toThrow('unique message keys')
  })

  it('preserves a pixel anchor even when rows above the visible message grow', () => {
    const before = { keys: ['first', 'second', 'last'], heights: [120, 140, 100], viewport: 100 }
    const after = { keys: ['old', ...before.keys], heights: [60, 150, 180, 100], viewport: 100 }
    expect(logic.scrollForLayout(before, after, 133, false)).toBe(223)
    expect(logic.scrollForLayout(before, after, 133, true)).toBe(390)
  })

  it('does not count on prepend, reorder of existing messages or same-key chunks', () => {
    expect(logic.countAppended(['first', 'last'], ['older', 'first', 'last', 'new'])).toBe(1)
    expect(logic.countAppended(['first', 'last'], ['last', 'first'])).toBe(0)
    expect(logic.countAppended(['first', 'last'], ['first', 'last'])).toBe(0)
  })
})

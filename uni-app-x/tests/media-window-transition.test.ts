import { describe, expect, it } from 'vitest'
import { effectScope, ref } from 'vue'
import { useMediaWindow } from '../uni_modules/wot-ui-x/composables/use-media-window'

describe('动画路径媒体窗口', () => {
  it.each([
    { current: 29, range: [15, 29], loop: true, expected: [0, ...Array.from({ length: 16 }, (_, i) => i + 14)] },
    { current: 0, range: [-2, 0], loop: true, expected: [0, 1, 27, 28, 29] },
    { current: 0, range: [-1, 2], loop: false, expected: [0, 1, 2, 3] },
    { current: 29, range: [28, 32], loop: false, expected: [27, 28, 29] },
    { current: 0, range: [-1000, 1000], loop: true, expected: Array.from({ length: 30 }, (_, i) => i) },
    { current: 4, range: [NaN, 10], loop: true, expected: [3, 4, 5] }
  ])('准备 $range，循环=$loop', ({ current, range, loop, expected }) => {
    const scope = effectScope()
    const loaded = scope.run(() =>
      useMediaWindow(
        () => Array.from({ length: 30 }, (_, i) => i),
        () => current,
        () => 1,
        () => loop,
        () => true,
        () => range as [number, number]
      )
    )!
    expect([...loaded.value].sort((a, b) => a - b)).toEqual(expected)
    scope.stop()
    expect(loaded.value.size).toBe(0)
  })
  it('路径改变保留已访问媒体，换源与删除释放旧身份', () => {
    const scope = effectScope(),
      keys = ref(Array.from({ length: 30 }, (_, i) => `${i}`)),
      range = ref<readonly [number, number]>()
    const loaded = scope.run(() =>
      useMediaWindow(
        () => keys.value,
        () => 0,
        () => 1,
        () => true,
        () => true,
        () => range.value
      )
    )!
    expect(loaded.value.size).toBe(3)
    range.value = [0, 15]
    expect(loaded.value.size).toBe(18)
    range.value = undefined
    expect(loaded.value.size).toBe(18)
    keys.value = ['new-0', 'new-1']
    expect([...loaded.value].sort()).toEqual(['new-0', 'new-1'])
    scope.stop()
  })
})

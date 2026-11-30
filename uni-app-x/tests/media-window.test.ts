import { describe, expect, it } from 'vitest'
import { effectScope, ref } from 'vue'
import { useMediaWindow } from '../uni_modules/wot-ui-x/composables/use-media-window'

describe('媒体邻近首次加载', () => {
  it('作用域停止后清空已发布集合，迟到读取不恢复缓存，其他实例不受影响', () => {
    const keys = ref([0, 1, 2, 3, 4])
    const create = () =>
      useMediaWindow(
        () => keys.value,
        () => 0,
        () => 1,
        () => true,
        () => true
      )
    const firstScope = effectScope()
    const secondScope = effectScope()
    const first = firstScope.run(create)!
    const second = secondScope.run(create)!
    const retained = first.value
    expect([...retained]).toEqual([4, 0, 1])
    expect(second.value.size).toBe(3)
    firstScope.stop()
    expect(retained.size).toBe(0)
    keys.value = [10, 11, 12]
    expect(first.value.size).toBe(0)
    expect([...second.value]).toEqual([12, 10, 11])
    expect(keys.value).toEqual([10, 11, 12])
    secondScope.stop()
    expect(second.value.size).toBe(0)
  })
  it('循环边缘、同时多项与快速跳转加载邻居，已访问项保留，换源/删除释放', () => {
    const keys = ref(Array.from({ length: 30 }, (_, i) => i))
    const current = ref(0),
      count = ref(2)
    const loaded = useMediaWindow(
      () => keys.value,
      () => current.value,
      () => count.value,
      () => true,
      () => true
    )
    expect([...loaded.value].sort((a, b) => a - b)).toEqual([0, 1, 2, 29])
    current.value = 15
    expect([...loaded.value]).toEqual(expect.arrayContaining([0, 1, 2, 14, 15, 16, 17, 29]))
    keys.value = [100, 101]
    expect([...loaded.value].sort()).toEqual([100, 101])
  })
  it('默认完整加载；非法同时展示数仍包含当前和邻居', () => {
    const keys = () => [0, 1, 2, 3, 4]
    expect(
      useMediaWindow(
        keys,
        () => 0,
        () => 1,
        () => false,
        () => false
      ).value.size
    ).toBe(5)
    expect([
      ...useMediaWindow(
        keys,
        () => 2,
        () => NaN,
        () => false,
        () => true
      ).value
    ]).toEqual([1, 2, 3])
  })
})

import { afterEach, describe, expect, it } from 'vitest'
import { effectScope, nextTick, ref, watchEffect } from 'vue'
import { useMediaWindow } from '../uni_modules/wot-ui-x/composables/use-media-window'
import { useMediaMembership } from '../uni_modules/wot-ui-x/components/wd-swiper/media-membership'

const scopes: ReturnType<typeof effectScope>[] = []
afterEach(() => {
  for (const scope of scopes) scope.stop()
  scopes.length = 0
})
function create(size = 30) {
  const scope = effectScope()
  scopes.push(scope)
  const keys = ref(Array.from({ length: size }, (_, index) => index))
  const current = ref(0)
  const lazy = ref(true)
  const reader = scope.run(() => {
    const loaded = useMediaWindow(
      () => keys.value,
      () => current.value,
      () => 1,
      () => true,
      () => lazy.value
    )
    return useMediaMembership(
      () => keys.value,
      () => lazy.value && keys.value.length > 3,
      loaded
    )
  })!
  return { scope, keys, current, lazy, reader }
}

describe('Swiper 媒体成员订阅', () => {
  it('新增一个媒体只刷新对应订阅，已访问状态保持', async () => {
    const { scope, current, reader } = create()
    let evaluations = 0
    const values: boolean[] = []
    scope.run(() => {
      for (let key = 0; key < 30; key++) {
        watchEffect(() => {
          evaluations++
          values[key] = reader.has(key)
        })
      }
    })
    expect(values.filter(Boolean)).toHaveLength(3)
    evaluations = 0
    current.value = 1
    await nextTick()
    expect(evaluations).toBe(1)
    expect(values.filter(Boolean)).toHaveLength(4)
    evaluations = 0
    current.value = 0
    await nextTick()
    expect(evaluations).toBe(0)
    expect(values[2]).toBe(true)
  })

  it('完整加载及重新启用懒加载保留已经访问的媒体', async () => {
    const { reader, current, lazy } = create()
    expect(reader.has(15)).toBe(false)
    lazy.value = false
    await nextTick()
    expect(Array.from({ length: 30 }, (_, key) => reader.has(key)).every(Boolean)).toBe(true)
    lazy.value = true
    current.value = 15
    await nextTick()
    expect(Array.from({ length: 30 }, (_, key) => reader.has(key)).every(Boolean)).toBe(true)
  })

  it('删除和替换列表后过期键不能被迟到读取恢复', async () => {
    const { reader, keys } = create()
    expect(reader.has(0)).toBe(true)
    keys.value = keys.value.filter((key) => key !== 0)
    await nextTick()
    expect(reader.has(0)).toBe(false)
    expect(reader.has(2)).toBe(true)
    keys.value = Array.from({ length: 30 }, (_, index) => index + 100)
    await nextTick()
    expect(reader.has(1)).toBe(false)
    expect(reader.has(100)).toBe(true)
    expect(reader.has(129)).toBe(true)
    expect(reader.has(130)).toBe(false)
  })

  it('小列表扩大后创建的订阅仍归原作用域管理，停止后不恢复', async () => {
    const first = create(3)
    const second = create()
    expect(first.reader.has(2)).toBe(true)
    expect(second.reader.has(29)).toBe(true)
    first.keys.value = Array.from({ length: 30 }, (_, index) => index)
    await nextTick()
    expect(first.reader.has(29)).toBe(true)
    first.scope.stop()
    first.current.value = 15
    await nextTick()
    expect(first.reader.has(29)).toBe(false)
    expect(first.reader.has(15)).toBe(false)
    expect(second.reader.has(29)).toBe(true)
  })
})

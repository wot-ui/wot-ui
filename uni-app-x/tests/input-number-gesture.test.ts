import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdInputNumber from '../uni_modules/wot-ui-x/components/wd-input-number/wd-input-number.vue'

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

type Value = string | number

function mountControlled(initial: Value, extra: Record<string, unknown> = {}) {
  const value = ref<Value>(initial)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(WdInputNumber, {
            ...extra,
            modelValue: value.value,
            'onUpdate:modelValue': (next: Value) => {
              value.value = next
            }
          })
      }
    })
  )
  return { wrapper, number: wrapper.findComponent(WdInputNumber), value }
}

function deferred() {
  let resolve!: (value: boolean) => void
  const promise = new Promise<boolean>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

const sub = (number: any) => number.get('.wd-input-number__sub')
const add = (number: any) => number.get('.wd-input-number__add')

describe('InputNumber 长按时序（jsdom 事件契约，不证明原生手势）', () => {
  it('longPress=false 时长按无效，短按仍只加一次', async () => {
    const { number, value } = mountControlled(5)
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(1000)
    expect(value.value).toBe(5)
    expect(vi.getTimerCount()).toBe(0)
    await add(number).trigger('touchend')
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(6)
    expect(number.emitted('change')).toEqual([[{ value: 6 }]])
  })

  it('600ms 起步、250ms 重复；松手后的合成 click 不再多加', async () => {
    const { number, value } = mountControlled(5, { longPress: true })
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(599)
    expect(value.value).toBe(5)
    await vi.advanceTimersByTimeAsync(1)
    await flush()
    expect(value.value).toBe(6)
    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(value.value).toBe(7)
    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(value.value).toBe(8)

    await add(number).trigger('touchend')
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(8)
    expect(number.emitted('update:modelValue')).toHaveLength(3)

    // 下一次独立点击仍正常生效，抑制标记不会跨手势残留。
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(100)
    await add(number).trigger('touchend')
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(9)
  })

  it('长按 true 的短按只步进一次', async () => {
    const { number, value } = mountControlled(5, { longPress: true })
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(300)
    await add(number).trigger('touchend')
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(6)
    expect(number.emitted('update:modelValue')).toHaveLength(1)
  })

  it('touchcancel 停止重复，之后的新手势重新生效', async () => {
    const { number, value } = mountControlled(5, { longPress: true })
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    await flush()
    expect(value.value).toBe(6)
    await add(number).trigger('touchcancel')
    await vi.advanceTimersByTimeAsync(1000)
    expect(vi.getTimerCount()).toBe(0)
    expect(value.value).toBe(6)
    // 取消手势后的合成 click 仍被吞掉。
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(6)
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(100)
    await add(number).trigger('touchend')
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(7)
  })

  it('到达边界时停止重复，不越界也不残留定时器', async () => {
    const { number, value } = mountControlled(6, { longPress: true, max: 7 })
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    await flush()
    expect(value.value).toBe(7)
    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(value.value).toBe(7)
    expect(vi.getTimerCount()).toBe(0)
    await add(number).trigger('touchend')
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(7)
  })

  it('长按中切换 disabled 立即停止', async () => {
    const wrapper = mount(WdInputNumber, { props: { modelValue: 5, longPress: true } })
    await wrapper.get('.wd-input-number__add').trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    await flush()
    expect(wrapper.get('input').element.value).toBe('6')
    await wrapper.setProps({ disabled: true })
    await flush()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it('长按进行中卸载会清理定时器', async () => {
    const wrapper = mount(WdInputNumber, { props: { modelValue: 5, longPress: true } })
    await wrapper.get('.wd-input-number__add').trigger('touchstart')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('减号长按同样遵循 600/250ms，并在 min 处停止', async () => {
    const { number, value } = mountControlled(4, { longPress: true, min: 1 })
    await sub(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    await flush()
    expect(value.value).toBe(3)
    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(value.value).toBe(2)
    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(value.value).toBe(1)
    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(value.value).toBe(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('InputNumber 长按与异步 beforeChange', () => {
  it('异步决策未完成时不堆积步进，等待后再继续', async () => {
    const gates: Array<ReturnType<typeof deferred>> = []
    const beforeChange = vi.fn(() => {
      const gate = deferred()
      gates.push(gate)
      return gate.promise
    })
    const { number, value } = mountControlled(5, { longPress: true, beforeChange })
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    expect(beforeChange).toHaveBeenCalledTimes(1)
    // 850 / 1100 / 1350 的重复 tick 在等待决策期间跳过，不产生新请求。
    await vi.advanceTimersByTimeAsync(750)
    expect(beforeChange).toHaveBeenCalledTimes(1)
    expect(value.value).toBe(5)

    gates[0].resolve(true)
    await flush()
    expect(value.value).toBe(6)
    expect(number.emitted('update:modelValue')).toEqual([[6]])

    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(beforeChange).toHaveBeenCalledTimes(2)
    // 第二次请求同样在等待决策，完成后才落值。
    expect(value.value).toBe(6)
    gates[1].resolve(true)
    await flush()
    expect(value.value).toBe(7)

    await add(number).trigger('touchend')
    await add(number).trigger('click')
    await flush()
    expect(value.value).toBe(7)
    expect(gates).toHaveLength(2)
  })

  it('长按中同步拒绝：不发事件、恢复显示，但重复手势继续请求', async () => {
    const beforeChange = vi.fn(() => false)
    const { number, value } = mountControlled(5, { longPress: true, beforeChange })
    await add(number).trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    await flush()
    expect(beforeChange).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(250)
    await flush()
    expect(beforeChange).toHaveBeenCalledTimes(2)
    expect(number.emitted('update:modelValue')).toBeUndefined()
    expect(value.value).toBe(5)
    expect(number.get('input').element.value).toBe('5')
  })

  it('长按等待决策时卸载，完成后的 Promise 不再提交', async () => {
    const gate = deferred()
    const wrapper = mount(WdInputNumber, { props: { modelValue: 5, longPress: true, beforeChange: () => gate.promise } })
    await wrapper.get('.wd-input-number__add').trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    wrapper.unmount()
    gate.resolve(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

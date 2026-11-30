import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdTextarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

type NativeTextarea = HTMLTextAreaElement & { focus: unknown }

function textareaOf(wrapper: VueWrapper<any>) {
  return wrapper.get('textarea') as DOMWrapper<NativeTextarea>
}

/** jsdom 的 FocusEvent/UIEvent detail 只有 getter，带 detail 的事件用 CustomEvent 派发。 */
async function fire(wrapper: VueWrapper<any>, type: string, detail?: unknown) {
  textareaOf(wrapper).element.dispatchEvent(new CustomEvent(type, { detail }))
  await nextTick()
}

describe('Textarea 清空、焦点与 150ms blur 竞态（真实软键盘另行验收）', () => {
  it('blur 延迟 150ms 发射，使用本地值；cursor=0 保留，缺失才回传 null', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc' } })
    await fire(wrapper, 'blur', { value: 'abc', cursor: 0 })
    await vi.advanceTimersByTimeAsync(149)
    expect(wrapper.emitted('blur')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.emitted('blur')).toEqual([[{ value: 'abc', cursor: 0 }]])

    await fire(wrapper, 'blur', { value: 'abc' })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toHaveLength(2)
    expect(wrapper.emitted('blur')![1]).toEqual([{ value: 'abc', cursor: null }])

    await fire(wrapper, 'blur', { value: 'abc', cursor: null })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')![2]).toEqual([{ value: 'abc', cursor: null }])
  })

  it('blur 载荷取本地输入值，不依赖原生 detail.value 的先后', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc' } })
    await textareaOf(wrapper).trigger('input', { detail: { value: '本地更新', cursor: 4 } })
    await fire(wrapper, 'blur', { value: '旧值', cursor: 2 })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '本地更新', cursor: 2 }]])
  })

  it('连续 blur 只按最后一次发射；卸载后不再发射', async () => {
    vi.useFakeTimers()
    const blurs: unknown[] = []
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', onBlur: (payload: unknown) => blurs.push(payload) } })
    await fire(wrapper, 'blur', { value: 'abc', cursor: 1 })
    await fire(wrapper, 'blur', { value: 'abc', cursor: 2 })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: 'abc', cursor: 2 }]])

    await fire(wrapper, 'blur', { value: 'abc', cursor: 3 })
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(500)
    expect(blurs).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('focus-only 清空按钮在聚焦时出现，blur 延迟结束后隐藏', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true, clearTrigger: 'focus' } })
    expect(wrapper.find('.wd-textarea__clear').exists()).toBe(false)
    await fire(wrapper, 'focus', { value: 'abc', height: 300 })
    expect(wrapper.find('.wd-textarea__clear').exists()).toBe(true)
    await fire(wrapper, 'blur', { value: 'abc', cursor: 3 })
    await vi.advanceTimersByTimeAsync(149)
    expect(wrapper.find('.wd-textarea__clear').exists()).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.find('.wd-textarea__clear').exists()).toBe(false)
  })

  it('清空先更新值再发 clear，并异步恢复焦点', async () => {
    const order: string[] = []
    const wrapper = mount(WdTextarea, {
      props: {
        modelValue: 'abc',
        clearable: true,
        'onUpdate:modelValue': () => order.push('update'),
        onClear: () => order.push('clear')
      }
    })
    order.length = 0
    await wrapper.get('.wd-textarea__clear').trigger('click')
    await nextTick()
    expect(order).toEqual(['update', 'clear'])
    expect(wrapper.emitted('update:modelValue')).toEqual([['abc'], ['']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('input')).toBeUndefined()
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(true)
    expect(textareaOf(wrapper).element.value).toBe('')
  })

  it('focusWhenClear=false 时清空但不主动聚焦，也不吞随后的真实 blur', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true, focusWhenClear: false } })
    await wrapper.get('.wd-textarea__clear').trigger('click')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([['abc'], ['']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(false)
    await fire(wrapper, 'blur', { value: '', cursor: 0 })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '', cursor: 0 }]])
  })

  it('清空只吞一次 blur：清空引起的 blur 不发射，下一次真实 blur 正常发射', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    await wrapper.get('.wd-textarea__clear').trigger('click')
    await nextTick()
    await fire(wrapper, 'blur', { value: '', cursor: 2 })
    await vi.advanceTimersByTimeAsync(400)
    expect(wrapper.emitted('blur')).toBeUndefined()

    await fire(wrapper, 'blur', { value: '', cursor: 2 })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '', cursor: 2 }]])
  })

  it('清空后没有 blur 时，抑制窗口过期，不再永久吞掉之后的真实 blur', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    await wrapper.get('.wd-textarea__clear').trigger('click')
    await nextTick()
    await vi.advanceTimersByTimeAsync(400)
    await fire(wrapper, 'blur', { value: '', cursor: 1 })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '', cursor: 1 }]])
  })

  it('清空会取消点击前已排队但未发射的 blur', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    await fire(wrapper, 'blur', { value: 'abc', cursor: 3 })
    await wrapper.get('.wd-textarea__clear').trigger('click')
    await nextTick()
    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.emitted('blur')).toBeUndefined()
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('清空等待期间外部 model 更新优先，迟到清空不覆盖且不抢焦点', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    const pending = wrapper.get('.wd-textarea__clear').trigger('click')
    await wrapper.setProps({ modelValue: '外部更新' })
    await pending
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([['abc']])
    expect(wrapper.emitted('clear')).toBeUndefined()
    expect(textareaOf(wrapper).element.value).toBe('外部更新')
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(false)
    // 清空尝试带来的一次性 blur 抑制仍有界；窗口过期后真实 blur 正常发射。
    await vi.advanceTimersByTimeAsync(400)
    await fire(wrapper, 'blur', { value: '外部更新', cursor: 4 })
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '外部更新', cursor: 4 }]])
  })

  it('清空等待期间 focus 受控变化时不重新聚焦、不写入清空结果', async () => {
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true, focus: true } })
    const pending = wrapper.get('.wd-textarea__clear').trigger('click')
    await wrapper.setProps({ focus: false })
    await pending
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([['abc']])
    expect(wrapper.emitted('clear')).toBeUndefined()
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(false)
  })

  it.each(['disabled', 'readonly'] as const)('清空等待期间切换 %s 时旧回调不写入、不重新聚焦', async (state) => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    const pending = wrapper.get('.wd-textarea__clear').trigger('click')
    await wrapper.setProps({ [state]: true })
    await pending
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([['abc']])
    expect(wrapper.emitted('clear')).toBeUndefined()
    expect((textareaOf(wrapper).element as NativeTextarea).focus).toBe(false)
    expect(textareaOf(wrapper).element.disabled).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('卸载时作废等待中的清空，不残留计时器', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true } })
    const pending = wrapper.get('.wd-textarea__clear').trigger('click')
    wrapper.unmount()
    await pending
    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.emitted('clear')).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('禁用/只读切换会取消已排队的 blur 与清空抑制窗口', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc' } })
    await fire(wrapper, 'blur', { value: 'abc', cursor: 1 })
    await wrapper.setProps({ disabled: true })
    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.emitted('blur')).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })
})

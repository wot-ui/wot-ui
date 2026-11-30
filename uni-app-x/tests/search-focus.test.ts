import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdSearch from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

async function fire(wrapper: VueWrapper<any>, type: string, detail?: unknown) {
  wrapper.get('input').element.dispatchEvent(new CustomEvent(type, { detail }))
  await nextTick()
}

/** jsdom 不实现原生聚焦；同时检查编译器把 focus 落到属性还是 DOM 属性。 */
function focusedOf(wrapper: VueWrapper<any>) {
  const input = wrapper.find('input')
  if (!input.exists()) return false
  return input.attributes('focus') === 'true' || (input.element as unknown as { focus?: unknown }).focus === true
}

function coverDisplay(wrapper: VueWrapper<any>) {
  return wrapper.get<HTMLElement>('.wd-search__cover').element.style.display
}

describe('Search 居中 cover、100ms 聚焦、150ms blur 与清空竞态（模拟焦点，不证明真机键盘）', () => {
  it('点击 cover 后 100ms 才隐藏并挂载 input，再经约 33ms 请求聚焦', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch)
    await wrapper.get('.wd-search__cover').trigger('click')
    await vi.advanceTimersByTimeAsync(99)
    expect(wrapper.find('input').exists()).toBe(false)
    expect(coverDisplay(wrapper)).toBe('flex')

    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.find('input').exists()).toBe(true)
    expect(coverDisplay(wrapper)).toBe('none')
    expect(focusedOf(wrapper)).toBe(false)

    await vi.advanceTimersByTimeAsync(33)
    expect(focusedOf(wrapper)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('连续点击 cover 不建立多份焦点请求，最终只保留一份延时任务', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch)
    const cover = wrapper.get('.wd-search__cover')
    await cover.trigger('click')
    await cover.trigger('click')
    await cover.trigger('click')
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(100)
    expect(vi.getTimerCount()).toBe(1)
    expect(wrapper.findAll('input')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(33)
    expect(vi.getTimerCount()).toBe(0)
    expect(focusedOf(wrapper)).toBe(true)
  })

  it('blur 延迟 150ms 发射并使用本地值；空值恢复 cover，有值保留 input', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc' } })
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(149)
    expect(wrapper.emitted('blur')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.emitted('blur')).toEqual([[{ value: 'abc' }]])
    expect(coverDisplay(wrapper)).toBe('none')
    expect(wrapper.find('input').exists()).toBe(true)

    await fire(wrapper, 'input', { value: '' })
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')![1]).toEqual([{ value: '' }])
    expect(coverDisplay(wrapper)).toBe('flex')
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('blur 载荷取本地草稿，连续 blur 只按最后一次发射', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc' } })
    await fire(wrapper, 'input', { value: '本地更新' })
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(100)
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '本地更新' }]])
  })

  it('focusWhenClear=true 先异步恢复焦点，再按 change → update → clear 发事件', async () => {
    vi.useFakeTimers()
    const order: string[] = []
    const wrapper = mount(WdSearch, {
      props: {
        modelValue: 'abc',
        focusWhenClear: true,
        onChange: (event: { value: string }) => order.push(`change:${event.value}`),
        'onUpdate:modelValue': (value: string) => order.push(`update:${value}`),
        onClear: () => order.push('clear')
      }
    })
    await fire(wrapper, 'focus', { value: 'abc' })
    await wrapper.get('.wd-search__clear').trigger('click')
    // 清空本地值后 input 仍挂载，直到异步阶段把 showInput 置为 true。
    await vi.advanceTimersByTimeAsync(32)
    expect(order).toEqual([])
    await vi.advanceTimersByTimeAsync(1)
    expect(order).toEqual(['change:', 'update:', 'clear'])
    expect(wrapper.find('input').exists()).toBe(true)
    expect(coverDisplay(wrapper)).toBe('none')
    expect(focusedOf(wrapper)).toBe(false)
    await vi.advanceTimersByTimeAsync(33)
    expect(focusedOf(wrapper)).toBe(true)
  })

  it('focusWhenClear=true 吞掉清空引发的 blur，但下一次真实 blur 正常发射', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', focusWhenClear: true } })
    await fire(wrapper, 'focus', { value: 'abc' })
    await wrapper.get('.wd-search__clear').trigger('click')
    // 清空导致的原生 blur 先到达：一次性抑制，不发射。
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(33)
    expect(wrapper.emitted('clear')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toBeUndefined()

    await vi.advanceTimersByTimeAsync(33)
    expect(focusedOf(wrapper)).toBe(true)
    // 第二次真实 blur 不能被旧 clearing 状态永久吞掉。
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '' }]])
  })

  it('清空后若没有 blur，到达 300ms 抑制窗口后下一次 blur 仍会发射', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', focusWhenClear: true } })
    await wrapper.get('.wd-search__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.emitted('clear')).toHaveLength(1)
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '' }]])
  })

  it('focusWhenClear=false 清空后恢复居中 cover，不请求聚焦也不吞 blur', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc' } })
    await fire(wrapper, 'focus', { value: 'abc' })
    await wrapper.get('.wd-search__clear').trigger('click')
    // false 模式不抑制 blur：清空过程中到达的 blur 仍按 150ms 发射。
    await fire(wrapper, 'blur')
    await vi.advanceTimersByTimeAsync(33)
    expect(coverDisplay(wrapper)).toBe('flex')
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('focus')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '' }]])
  })

  it('外部 model 更新使未落定的清空失效，不迟到写入也不抢焦点', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', focusWhenClear: true } })
    await wrapper.get('.wd-search__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(10)
    await wrapper.setProps({ modelValue: '外部值' })
    await vi.advanceTimersByTimeAsync(200)
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('clear')).toBeUndefined()
    expect(wrapper.get('input').element.value).toBe('外部值')
    expect(focusedOf(wrapper)).toBe(false)
  })

  it('清空已发事件但聚焦尚未落定时，外部非空 model 取消旧聚焦回调', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', focusWhenClear: true } })
    await wrapper.get('.wd-search__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(33)
    expect(wrapper.emitted('clear')).toHaveLength(1)
    await wrapper.setProps({ modelValue: '外部覆盖' })
    await vi.advanceTimersByTimeAsync(100)
    expect(focusedOf(wrapper)).toBe(false)
    expect(wrapper.get('input').element.value).toBe('外部覆盖')
  })

  it('清空等待中切换 disabled 会取消清空与聚焦，不迟到发事件', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', focusWhenClear: true } })
    await wrapper.get('.wd-search__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(10)
    await wrapper.setProps({ disabled: true })
    await vi.advanceTimersByTimeAsync(200)
    expect(wrapper.emitted('clear')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.find('input').exists()).toBe(false)
    expect(coverDisplay(wrapper)).toBe('flex')
    expect(focusedOf(wrapper)).toBe(false)
  })

  it('cover 等待中切换 disabled 或卸载，旧聚焦回调不再改状态', async () => {
    vi.useFakeTimers()
    const disabled = mount(WdSearch)
    await disabled.get('.wd-search__cover').trigger('click')
    await vi.advanceTimersByTimeAsync(50)
    await disabled.setProps({ disabled: true })
    await vi.advanceTimersByTimeAsync(200)
    expect(disabled.find('input').exists()).toBe(false)
    expect(coverDisplay(disabled)).toBe('flex')
    expect(focusedOf(disabled)).toBe(false)

    const unmounted = mount(WdSearch)
    await unmounted.get('.wd-search__cover').trigger('click')
    unmounted.unmount()
    await vi.advanceTimersByTimeAsync(500)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('focus prop 只有 true 触发：false 不主动 blur、不丢输入框', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { focus: false } })
    expect(wrapper.find('input').exists()).toBe(false)
    await wrapper.setProps({ focus: true })
    await vi.advanceTimersByTimeAsync(100)
    expect(wrapper.find('input').exists()).toBe(true)
    await vi.advanceTimersByTimeAsync(33)
    expect(focusedOf(wrapper)).toBe(true)
    await wrapper.setProps({ focus: false })
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.find('input').exists()).toBe(true)
    expect(wrapper.emitted('blur')).toBeUndefined()
  })

  it('disabled 下 focus=true 不建请求，cover 保持可见', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { focus: true, disabled: true } })
    await vi.advanceTimersByTimeAsync(200)
    expect(wrapper.find('input').exists()).toBe(false)
    expect(coverDisplay(wrapper)).toBe('flex')
    expect(focusedOf(wrapper)).toBe(false)
  })

  it('清空期间原生 focus 事件仍按内部值回传，且 clear 事件只发一次', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSearch, { props: { modelValue: 'abc', focusWhenClear: true } })
    await wrapper.get('.wd-search__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(66)
    await fire(wrapper, 'focus', { value: '' })
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('focus')).toEqual([[{ value: '' }]])
    expect(wrapper.emitted('change')).toHaveLength(1)
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
})

describe('Input 值与事件契约（原生键盘/IME 另行验收）', () => {
  it('数字零可见；初始化限长回写一次；外部更新不伪造用户事件', async () => {
    const wrapper = mount(WdInput, { props: { modelValue: 0, clearable: true } })
    expect(wrapper.get('input').element.value).toBe('0')
    expect(wrapper.find('.wd-input__clear').exists()).toBe(true)
    await wrapper.setProps({ modelValue: '中文😀' })
    expect(wrapper.get('input').element.value).toBe('中文😀')
    expect(wrapper.emitted('input')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    const limited = mount(WdInput, { props: { modelValue: 'abcd', maxlength: 2 } })
    expect(limited.get('input').element.value).toBe('ab')
    expect(limited.emitted('update:modelValue')).toEqual([['ab']])
  })

  it('以原生 detail 为准，一次输入发一次更新，外部赋值可覆盖已完成输入', async () => {
    const wrapper = mount(WdInput)
    await wrapper.get('input').trigger('input', { detail: { value: '你好', cursor: 2 } })
    expect(wrapper.emitted('update:modelValue')).toEqual([['你好']])
    expect(wrapper.emitted('input')).toEqual([[{ value: '你好', cursor: 2 }]])
    await wrapper.setProps({ modelValue: '服务器更新' })
    expect(wrapper.get('input').element.value).toBe('服务器更新')
    expect(wrapper.emitted('input')).toHaveLength(1)
  })

  it.each(['disabled', 'readonly'] as const)('%s 阻止编辑、清空和密码切换，外部值仍可更新', async (state) => {
    const wrapper = mount(WdInput, { props: { modelValue: 'abc', [state]: true, clearable: true, showPassword: true } })
    expect(wrapper.get('input').element.disabled).toBe(true)
    expect(wrapper.find('.wd-input__clear').exists()).toBe(false)
    await wrapper.get('input').trigger('input', { detail: { value: '不应写入' } })
    await wrapper.get('.wd-input__password').trigger('click')
    expect(wrapper.get('input').attributes('password')).toBe('true')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.setProps({ modelValue: '外部' })
    expect(wrapper.get('input').element.value).toBe('外部')
  })

  it('聚焦时才显示 clear；清空只更新一次且抑制该次清空引起的 blur', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdInput, { props: { modelValue: 'abc', clearable: true, clearTrigger: 'focus' } })
    expect(wrapper.find('.wd-input__clear').exists()).toBe(false)
    wrapper.get('input').element.dispatchEvent(new CustomEvent('focus', { detail: { value: 'abc', height: 200 } }))
    await nextTick()
    await wrapper.get('input').trigger('blur')
    await wrapper.get('.wd-input__clear').trigger('click')
    await nextTick()
    expect(wrapper.get('input').element.value).toBe('')
    expect(wrapper.get('input').element.focus).toBe(true)
    // 原生桥接可能晚送达清空引起的 blur，不能撤销刚请求的焦点。
    await wrapper.get('input').trigger('blur')
    expect(wrapper.get('input').element.focus).toBe(true)
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('input')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toBeUndefined()
    await wrapper.get('input').trigger('blur')
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '' }]])
  })

  it('不自动聚焦模式仍保留真正的失焦事件', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdInput, { props: { modelValue: 'abc', clearable: true, focusWhenClear: false } })
    await wrapper.get('input').trigger('blur')
    await wrapper.get('.wd-input__clear').trigger('click')
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.get('input').element.focus).toBe(false)
    expect(wrapper.emitted('blur')).toEqual([[{ value: '' }]])
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('clear 监听器同步禁用或卸载时不重新抢焦点、不残留计时器', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdInput, { props: { modelValue: 'abc', clearable: true } })
    const pending = wrapper.get('.wd-input__clear').trigger('click')
    wrapper.unmount()
    await pending
    expect(vi.getTimerCount()).toBe(0)
    const disabled = mount(WdInput, { props: { modelValue: 'abc', clearable: true } })
    const clearing = disabled.get('.wd-input__clear').trigger('click')
    await disabled.setProps({ disabled: true })
    await clearing
    expect(disabled.get('input').element.focus).toBe(false)
    disabled.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('正常 blur 延迟与卸载清理、confirm/键盘高度 detail 转发', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdInput, { props: { modelValue: '完成' } })
    await wrapper.get('input').trigger('confirm', { detail: { value: '完成' } })
    await wrapper.get('input').trigger('keyboardheightchange', { detail: { height: 260, duration: 250 } })
    expect(wrapper.emitted('confirm')).toEqual([[{ value: '完成' }]])
    expect(wrapper.emitted('keyboardheightchange')).toEqual([[{ height: 260, duration: 250 }]])
    await wrapper.get('input').trigger('blur')
    wrapper.unmount()
    await vi.runAllTimersAsync()
    expect(wrapper.emitted('blur')).toBeUndefined()
  })

  it('字数统计按 Unicode 码点，密码可切换，显式空 placeholder 不回退', async () => {
    const wrapper = mount(WdInput, { props: { modelValue: 'A😀中', maxlength: 20, showWordLimit: true, showPassword: true, placeholder: '' } })
    expect(wrapper.get('.wd-input__count').text()).toBe('3/20')
    expect(wrapper.get('input').attributes('placeholder')).toBe('')
    await wrapper.get('.wd-input__password').trigger('click')
    expect(wrapper.get('input').attributes('password')).toBe('false')
    await wrapper.setProps({ readonly: true })
    expect(wrapper.find('.wd-input__count').exists()).toBe(false)
  })

  it.each([
    { maxlength: -1, modelValue: '😀😀', expected: '😀😀', writes: 0 },
    { maxlength: 0, modelValue: 'abc', expected: '', writes: 1 },
    { maxlength: 1, modelValue: '😀', expected: '', writes: 1 },
    { maxlength: 1, modelValue: '中文', expected: '中', writes: 1 },
    { maxlength: 2, modelValue: '😀', expected: '😀', writes: 0 },
    { maxlength: 2, modelValue: 'A😀B', expected: 'A', writes: 1 },
    { maxlength: 2, modelValue: '😀😀', expected: '😀', writes: 1 },
    { maxlength: 3, modelValue: 'A😀B', expected: 'A😀', writes: 1 },
    { maxlength: 3, modelValue: '😀😀', expected: '😀', writes: 1 },
    { maxlength: 3, modelValue: 'abc', expected: 'abc', writes: 0 },
    { maxlength: 3, modelValue: '', expected: '', writes: 0 },
    { maxlength: 3, modelValue: 0, expected: '0', writes: 0 }
  ])('初始化 maxlength=$maxlength、初值 $modelValue 按 UTF-16 预算截断且不切开完整代理对', ({ maxlength, modelValue, expected, writes }) => {
    const wrapper = mount(WdInput, { props: { modelValue, maxlength, showWordLimit: true } })
    expect(wrapper.get('input').element.value).toBe(expected)
    expect(wrapper.emitted('update:modelValue') ?? []).toHaveLength(writes)
    if (writes) expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
    expect(wrapper.emitted('input')).toBeUndefined()
    expect(wrapper.emitted('clear')).toBeUndefined()
    if (maxlength >= 0) expect(wrapper.get('.wd-input__count').text()).toBe(`${Array.from(expected).length}/${maxlength}`)
  })

  it('父级接受初始化回写后不重复发 update，也不伪造 input', async () => {
    const wrapper = mount(WdInput, { props: { modelValue: '😀😀', maxlength: 3, showWordLimit: true } })
    expect(wrapper.emitted('update:modelValue')).toEqual([['😀']])
    await wrapper.setProps({ modelValue: '😀' })
    expect(wrapper.get('input').element.value).toBe('😀')
    expect(wrapper.get('.wd-input__count').text()).toBe('1/3')
    expect(wrapper.emitted('update:modelValue')).toEqual([['😀']])
    expect(wrapper.emitted('input')).toBeUndefined()
  })

  it('初始化只避免在预算点切开完整代理对，不清理原值已有的孤立代理项', () => {
    const wrapper = mount(WdInput, { props: { modelValue: 'A\ud83dB', maxlength: 2, showWordLimit: true } })
    expect(wrapper.get('input').element.value).toBe('A\ud83d')
    expect(wrapper.get('.wd-input__count').text()).toBe('2/2')
    expect(wrapper.emitted('update:modelValue')).toEqual([['A\ud83d']])
  })

  it('显示计数取当前本地值：外部超长不截断、输入后立即计数、清空归零', async () => {
    const wrapper = mount(WdInput, { props: { modelValue: 'abc', maxlength: 5, showWordLimit: true, clearable: true } })
    expect(wrapper.get('.wd-input__count').text()).toBe('3/5')
    await wrapper.setProps({ modelValue: 'abcdefgh' })
    expect(wrapper.get('input').element.value).toBe('abcdefgh')
    expect(wrapper.get('.wd-input__count').text()).toBe('8/5')
    expect(wrapper.emitted('input')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.setProps({ modelValue: '😀😀' })
    expect(wrapper.get('input').element.value).toBe('😀😀')
    expect(wrapper.get('.wd-input__count').text()).toBe('2/5')
    await wrapper.get('input').trigger('input', { detail: { value: 'abcd', cursor: 4 } })
    expect(wrapper.get('input').element.value).toBe('abcd')
    expect(wrapper.get('.wd-input__count').text()).toBe('4/5')
    expect(wrapper.emitted('update:modelValue')).toEqual([['abcd']])
    expect(wrapper.emitted('input')).toEqual([[{ value: 'abcd', cursor: 4 }]])
    // 父级延迟接收或只传 model-value：本地计数不等待回写。
    await wrapper.setProps({ modelValue: 'abcd' })
    expect(wrapper.get('.wd-input__count').text()).toBe('4/5')
    await wrapper.get('.wd-input__clear').trigger('click')
    expect(wrapper.get('input').element.value).toBe('')
    expect(wrapper.get('.wd-input__count').text()).toBe('0/5')
    expect(wrapper.emitted('update:modelValue')).toEqual([['abcd'], ['']])
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('组合字符与 ZWJ 按 UTF-16 预算处理，码点计数不冒充字素簇长度', () => {
    const combined = mount(WdInput, { props: { modelValue: 'e\u0301', maxlength: 1, showWordLimit: true } })
    expect(combined.get('input').element.value).toBe('e')
    expect(combined.get('.wd-input__count').text()).toBe('1/1')
    expect(combined.emitted('update:modelValue')).toEqual([['e']])

    const family = '👨\u200d👩\u200d👧'
    const full = mount(WdInput, { props: { modelValue: family, maxlength: 8, showWordLimit: true } })
    expect(full.get('input').element.value).toBe(family)
    expect(full.get('.wd-input__count').text()).toBe('5/8')
    expect(full.emitted('update:modelValue')).toBeUndefined()

    const half = mount(WdInput, { props: { modelValue: family, maxlength: 6, showWordLimit: true } })
    expect(half.get('input').element.value).toBe('👨\u200d👩\u200d')
    expect(half.get('.wd-input__count').text()).toBe('4/6')
    expect(half.emitted('update:modelValue')).toHaveLength(1)
  })

  it('原生 maxlength 原样透传，不因初始化预算改写属性', () => {
    const limited = mount(WdInput, { props: { maxlength: 3 } })
    expect(limited.get('input').attributes('maxlength')).toBe('3')
    const unlimited = mount(WdInput, { props: { maxlength: -1 } })
    expect(unlimited.get('input').attributes('maxlength')).toBe('-1')
  })

  it('仅 Web 传递组合输入配置，并保留显式 false', async () => {
    const wrapper = mount(WdInput)
    const input = wrapper.get('input')
    const isWeb = process.env.WOT_X_TEST_PLATFORM === 'h5'
    expect(input.attributes('ignore-composition-event')).toBe(isWeb ? 'true' : undefined)
    await wrapper.setProps({ ignoreCompositionEvent: false })
    expect(input.attributes('ignore-composition-event')).toBe(isWeb ? 'false' : undefined)
  })

  it('未显式 placeholder 时使用旧版中文默认文案，显式空串不回退', () => {
    const wrapper = mount(WdInput)
    expect(wrapper.get('input').attributes('placeholder')).toBe('请输入...')
    const explicit = mount(WdInput, { props: { placeholder: '' } })
    expect(explicit.get('input').attributes('placeholder')).toBe('')
  })

  it('主题动态更新，紧凑布局、显式样式与插槽覆盖生效', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { inputInnerColor: '#123456' } },
      slots: {
        default: () =>
          h(
            WdInput,
            { compact: true, customStyle: 'width:70px;', prefixIcon: 'sound', suffixIcon: 'send' },
            {
              prefix: () => h('text', '前缀'),
              suffix: () => h('text', '后缀')
            }
          )
      }
    })
    const input = wrapper.getComponent(WdInput)
    expect(input.get('input').element.style.color).toBe('rgb(18, 52, 86)')
    expect(input.element.style.padding).toBe('0px')
    expect(input.element.style.width).toBe('70px')
    expect(input.text()).toContain('前缀后缀')
    expect(input.find('wd-icon').exists()).toBe(false)
    await wrapper.setProps({ themeVars: { inputInnerColor: '#abcdef' } })
    expect(input.get('input').element.style.color).toBe('rgb(171, 205, 239)')
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const LONG_TEXT = '多选'.repeat(15)

async function flush(times = 6) {
  for (let index = 0; index < times; index++) await nextTick()
}

function iconOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdIcon)[0]
}

describe('WdCheckbox 独立使用（逻辑契约，不证明原生渲染）', () => {
  it('默认值、类名与无标签结构', () => {
    const wrapper = mount(WdCheckbox)
    expect(wrapper.classes()).toContain('wd-checkbox')
    expect(wrapper.classes()).toContain('wd-checkbox--left')
    expect(wrapper.classes()).toContain('wd-checkbox--vertical')
    expect(wrapper.classes()).not.toContain('is-checked')
    expect(wrapper.find('.wd-checkbox__label').exists()).toBe(false)
    expect(wrapper.find('.wd-checkbox__shape').exists()).toBe(true)
    expect(iconOf(wrapper).props('name')).toBe('uncheck-circle')
    expect(iconOf(wrapper).props('size')).toBe('22px')
    expect(wrapper.attributes('id')).toMatch(/^wot-checkbox-x-\d+$/)
  })

  it('独立点击依次发出 update:modelValue 和 change，独立实例 id 互不相同', async () => {
    const wrapper = mount(WdCheckbox)
    const other = mount(WdCheckbox)
    await wrapper.trigger('click')
    // trigger 也会把原生 click 记录进 emitted()，这里只核对业务事件的先后顺序。
    expect(Object.keys(wrapper.emitted()).filter((name) => name !== 'click')).toEqual(['update:modelValue', 'change'])
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([true])
    expect(wrapper.emitted('change')![0]).toEqual([{ value: true }])
    expect(wrapper.attributes('id')).not.toBe(other.attributes('id'))
  })

  it('受控值回写后再次点击回到 falseValue', async () => {
    const wrapper = mount(WdCheckbox, { props: { modelValue: false, trueValue: true, falseValue: false } })
    await wrapper.setProps({ modelValue: true })
    expect(wrapper.classes()).toContain('is-checked')
    await wrapper.trigger('click')
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([false])
  })

  it('自定义 trueValue / falseValue 与严格身份（0、false 不混同）', async () => {
    const text = mount(WdCheckbox, { props: { modelValue: 'no', trueValue: 'yes', falseValue: 'no' } })
    // 旧 Demo 初值就是 'no'：与 trueValue 'yes' 不相等，因此未选中。
    expect(text.classes()).not.toContain('is-checked')
    await text.trigger('click')
    expect(text.emitted('update:modelValue')![0]).toEqual(['yes'])
    await text.setProps({ modelValue: 'yes' })
    expect(text.classes()).toContain('is-checked')
    await text.trigger('click')
    expect(text.emitted('update:modelValue')![1]).toEqual(['no'])

    const zero = mount(WdCheckbox, { props: { modelValue: 0, trueValue: 0, falseValue: false } })
    expect(zero.classes()).toContain('is-checked')
    await zero.trigger('click')
    expect(zero.emitted('update:modelValue')![0]).toEqual([false])

    const falseValue = mount(WdCheckbox, { props: { modelValue: false, trueValue: 0, falseValue: false } })
    expect(falseValue.classes()).not.toContain('is-checked')
    expect(iconOf(falseValue).props('name')).toBe('uncheck-circle')
  })

  it('disabled 与 readonly 阻止点击，expose.toggle 同样遵守', async () => {
    const disabled = mount(WdCheckbox, { props: { disabled: true } })
    expect(disabled.classes()).toContain('is-disabled')
    expect(disabled.attributes('style')).toContain('opacity')
    await disabled.trigger('click')
    ;(disabled.vm as unknown as { toggle: () => void }).toggle()
    expect(disabled.emitted('update:modelValue')).toBeUndefined()
    expect(disabled.emitted('change')).toBeUndefined()

    const readonly = mount(WdCheckbox, { props: { readonly: true } })
    await readonly.trigger('click')
    ;(readonly.vm as unknown as { toggle: () => void }).toggle()
    expect(readonly.emitted('update:modelValue')).toBeUndefined()
  })

  it('expose.toggle 可切换独立 checkbox', async () => {
    const wrapper = mount(WdCheckbox, { props: { modelValue: false } })
    expect(typeof (wrapper.vm as unknown as { toggle?: unknown }).toggle).toBe('function')
    ;(wrapper.vm as unknown as { toggle: () => void }).toggle()
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([true])
    expect(wrapper.emitted('change')![0]).toEqual([{ value: true }])
  })

  it('四种形状的图标名', async () => {
    const circle = mount(WdCheckbox)
    expect(iconOf(circle).props('name')).toBe('uncheck-circle')
    const square = mount(WdCheckbox, { props: { type: 'square' } })
    expect(iconOf(square).props('name')).toBe('uncheck-square')
    const dot = mount(WdCheckbox, { props: { type: 'dot' } })
    expect(iconOf(dot).props('name')).toBe('uncheck-circle')

    const buttonChecked = mount(WdCheckbox, { props: { type: 'button', modelValue: true } })
    expect(buttonChecked.classes()).toContain('is-button')
    expect(buttonChecked.find('.wd-checkbox__shape').exists()).toBe(true)
    expect(iconOf(buttonChecked).props('name')).toBe('check')
    // 角标图标的顶部偏移由真实节点类接管（启用时不再写死 top 内联）。
    expect(iconOf(buttonChecked).classes()).toContain('wd-checkbox__icon--button-top')

    const buttonUnchecked = mount(WdCheckbox, { props: { type: 'button', modelValue: false } })
    expect(buttonUnchecked.find('.wd-checkbox__shape').exists()).toBe(false)
    expect(buttonUnchecked.findAllComponents(WdIcon)).toHaveLength(0)
  })

  it('选中状态图标名随 modelValue 变化', async () => {
    const wrapper = mount(WdCheckbox, { props: { type: 'square' } })
    expect(iconOf(wrapper).props('name')).toBe('uncheck-square')
    await wrapper.setProps({ modelValue: true })
    expect(iconOf(wrapper).props('name')).toBe('check-square-fill')
  })

  it('半选状态优先用 minus-circle-fill 与选中色；button 不进入半选分支', async () => {
    const wrapper = mount(WdCheckbox, { props: { modelValue: false, indeterminate: true } })
    expect(wrapper.classes()).toContain('is-indeterminate')
    expect(iconOf(wrapper).props('name')).toBe('minus-circle-fill')
    expect(iconOf(wrapper).props('color')).toBe(resolveTheme('light')['primary-6'])

    const button = mount(WdCheckbox, { props: { type: 'button', modelValue: false, indeterminate: true } })
    expect(button.find('.wd-checkbox__shape').exists()).toBe(false)
    const buttonChecked = mount(WdCheckbox, { props: { type: 'button', modelValue: true, indeterminate: true } })
    expect(iconOf(buttonChecked).props('name')).toBe('check')
  })

  it('checkedColor / uncheckedColor 只影响非 button 图标颜色', async () => {
    const checked = mount(WdCheckbox, { props: { modelValue: true, checkedColor: '#ff0000' } })
    expect(iconOf(checked).props('color')).toBe('#ff0000')
    expect(iconOf(checked).props('name')).toBe('check-circle-fill')

    const unchecked = mount(WdCheckbox, { props: { modelValue: false, uncheckedColor: '#00ff00' } })
    expect(iconOf(unchecked).props('color')).toBe('#00ff00')

    // 半选 + 未选中 + 只给 uncheckedColor：旧版先用未选中色（inline style 优先级高于 .is-indeterminate）
    const half = mount(WdCheckbox, { props: { modelValue: false, indeterminate: true, uncheckedColor: '#00ff00' } })
    expect(iconOf(half).props('color')).toBe('#00ff00')

    // button 角标始终使用主题选中色 + 白色图标，checkedColor 不参与
    const button = mount(WdCheckbox, { props: { type: 'button', modelValue: true, checkedColor: '#ff0000' } })
    expect(iconOf(button).props('color')).toBe(resolveTheme('light')['text-white'])
    // button 选中态用主题选中色（不是 checkedColor 属性），角标背景与边框同色。
    // jsdom 会把十六进制颜色序列化回 rgb()。
    const themeChecked = 'rgb(28, 100, 253)'
    expect(resolveTheme('light')['primary-6']).toBe('#1C64FDFF')
    expect(button.attributes('style')).toContain(`color: ${themeChecked}`)
    expect(button.attributes('style')).not.toContain('rgb(255, 0, 0)')
  })

  it('customLabelClass 应用于标签容器，长文本完整渲染', () => {
    const wrapper = mount(WdCheckbox, { props: { customLabelClass: 'my-label' }, slots: { default: LONG_TEXT } })
    const label = wrapper.find('.wd-checkbox__label')
    expect(label.exists()).toBe(true)
    expect(label.classes()).toContain('my-label')
    expect(label.text()).toBe(LONG_TEXT)
  })

  it('size / maxWidth 与旧源码一致：接受但模板不消费', () => {
    const wrapper = mount(WdCheckbox, { props: { size: 'large', maxWidth: '200px' } })
    expect(wrapper.props('size')).toBe('large')
    expect(wrapper.props('maxWidth')).toBe('200px')
    expect(wrapper.classes()).not.toContain('is-large')
    expect(wrapper.find('.wd-checkbox__label').exists()).toBe(false)
    const label = mount(WdCheckbox, { props: { maxWidth: '200px' }, slots: { default: '标签' } })
    expect(label.find('.wd-checkbox__label').attributes('style') || '').not.toContain('max-width')
  })

  it('默认插槽与 icon 插槽（isChecked）保留，icon 插槽替换默认图标', async () => {
    const wrapper = mount(WdCheckbox, {
      props: { modelValue: false },
      slots: {
        default: '自定义',
        icon: ({ isChecked }: { isChecked: boolean }) => h('view', { class: isChecked ? 'custom-checked' : 'custom-unchecked' })
      }
    })
    expect(wrapper.find('.wd-checkbox__label').text()).toBe('自定义')
    expect(wrapper.find('.custom-unchecked').exists()).toBe(true)
    expect(wrapper.findAllComponents(WdIcon)).toHaveLength(0)
    await wrapper.setProps({ modelValue: true })
    expect(wrapper.find('.custom-checked').exists()).toBe(true)
  })

  it('button 形状下 icon 插槽替换整个角标容器', () => {
    const wrapper = mount(WdCheckbox, {
      props: { type: 'button', modelValue: true },
      slots: { icon: () => h('view', { class: 'custom-button-icon' }) }
    })
    expect(wrapper.find('.custom-button-icon').exists()).toBe(true)
    expect(wrapper.find('.wd-checkbox__shape').exists()).toBe(false)
  })

  it('非法 type 输出旧版错误文案', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(WdCheckbox)
    // 旧版 watch 没有 immediate，初始挂载不校验；后续变更才输出错误。
    await wrapper.setProps({ type: 'invalid' as never })
    await flush(2)
    expect(spy).toHaveBeenCalledWith('type must be one of circle,square,button,dot')
    spy.mockRestore()
  })

  it('独立使用 modelValue=null 仍按旧版告警', async () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(WdCheckbox, { props: { modelValue: null as never } })
    await flush(2)
    expect(spy.mock.calls.some((call) => String(call[0]).includes('value must be set'))).toBe(true)
    spy.mockRestore()
  })

  it('主题切换会重新解析图标颜色（深色 primary-6）', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: () => h(WdCheckbox, { modelValue: true }) }
    })
    const icon = wrapper.findAllComponents(WdIcon)[0]
    expect(icon.props('color')).toBe(resolveTheme('dark')['primary-6'])
    expect(icon.props('color')).not.toBe(resolveTheme('light')['primary-6'])
  })

  it('placement right / direction horizontal 生成旧版类名与间距', async () => {
    const wrapper = mount(WdConfigProvider, {
      slots: {
        default: () =>
          h('div', null, [h(WdCheckbox, { placement: 'right', modelValue: true }), h(WdCheckbox, { direction: 'horizontal', modelValue: true })])
      }
    })
    const right = wrapper.findAllComponents(WdCheckbox)[0]
    expect(right.classes()).toContain('wd-checkbox--right')
    expect(right.attributes('style')).toContain('justify-content: space-between')
    const horizontal = wrapper.findAllComponents(WdCheckbox)[1]
    expect(horizontal.classes()).toContain('wd-checkbox--horizontal')
  })
})

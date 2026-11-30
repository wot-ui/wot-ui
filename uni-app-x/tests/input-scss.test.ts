import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import WdTextarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { provideGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'

const enabled = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: enabled }))
const Resolver = defineComponent({
  name: 'WotStyleResolver',
  props: ['properties', 'revision'],
  emits: ['resolved'],
  setup: () => () => h('view')
})
const global = { stubs: { WotStyleResolver: Resolver } }
enableAutoUnmount(afterEach)
afterEach(() => enabled.clear())
function enable(token: string, consumer: string, property: string, selector: string) {
  enabled.add([consumer, token, property, selector].join('|'))
}
function ordinary() {
  for (const [token, consumer, property, selector] of [
    ['input-bg', 'input.root', 'background-color', '.wd-input--bg'],
    ['input-padding', 'input.root', 'padding', '.wd-input--padding'],
    ['input-inner-height', 'input.text', 'height', '.wd-input__inner--height'],
    ['input-inner-font-size', 'input.text', 'font-size', '.wd-input__inner--font-size'],
    ['input-inner-color', 'input.text', 'color', '.wd-input__inner--normal'],
    ['input-count-color', 'input.count', 'color', '.wd-input__count--color'],
    ['input-count-font-size', 'input.count', 'font-size', '.wd-input__count--font-size'],
    ['input-count-margin', 'input.count', 'margin-left', '.wd-input__count--margin'],
    ['input-count-line-height', 'input.count', 'line-height', '.wd-input__count--line-height'],
    ['input-icon-margin', 'input.icon-gap', 'margin-right', '.wd-input__prefix--margin'],
    ['input-icon-margin', 'input.icon-gap', 'margin-left', '.wd-input__action--margin']
  ])
    enable(token, consumer, property, selector)
}

describe('Input SCSS 消费与最终值适配（逻辑验证，不代表原生绘制）', () => {
  it('原生输入框同步禁用和只读状态，错误文字色优先，禁用占位色独立切换', async () => {
    ordinary()
    enable('input-error-color', 'input.text', 'color', '.wd-input__inner--error')
    enable('input-disabled-color', 'input.text', 'color', '.wd-input__inner--disabled')
    enable('input-disabled-color', 'input.placeholder', 'color', '.wd-input__placeholder--disabled')
    enable('input-inner-placeholder-color', 'input.placeholder', 'color', '.wd-input__placeholder--normal')
    const wrapper = mount(WdInput, {
      props: { modelValue: 'abc', prefixIcon: 'search', suffixIcon: 'download', showWordLimit: true, maxlength: 10 },
      global
    })
    expect(wrapper.get('.wd-input__count').text()).toBe('3/10')
    expect(wrapper.get('.wd-input__action').classes()).toContain('wd-input__action--margin')
    for (const [disabled, readonly, error, color] of [
      [false, false, false, 'normal'],
      [true, false, false, 'disabled'],
      [true, false, true, 'error'],
      [false, false, true, 'error'],
      [false, true, false, 'normal']
    ] as const) {
      await wrapper.setProps({ disabled, readonly, error })
      const field = wrapper.get('input')
      expect((field.element as HTMLInputElement).disabled).toBe(disabled || readonly)
      expect(field.classes()).toContain('wd-input__inner--' + color)
      expect((field.element as HTMLInputElement).style.color).toBe('')
      const placeholderClass = disabled ? '.wd-input__placeholder--disabled' : '.wd-input__placeholder--normal'
      expect(wrapper.find(placeholderClass).exists()).toBe(true)
    }
  })

  it('已开启落点让位给 SCSS，显式根样式和 compact 继续优先，error 先于 disabled', async () => {
    ordinary()
    const wrapper = mount(WdInput, { props: { modelValue: 'abc', prefixIcon: 'search', showWordLimit: true, maxlength: 10 }, global })
    const root = wrapper.element as HTMLElement
    const field = wrapper.get('input').element as HTMLInputElement
    expect(root.style.padding).toBe('')
    expect(root.style.backgroundColor).toBe('')
    expect(field.style.height).toBe('')
    expect(field.style.fontSize).toBe('')
    expect(field.style.color).toBe('')
    expect(wrapper.get('.wd-input__count').attributes('style') ?? '').toBe('')
    expect(wrapper.get('.wd-input__prefix').attributes('style') ?? '').toBe('')
    await wrapper.setProps({ customStyle: 'padding:7px;background-color:#123456;', compact: true })
    expect(root.style.padding).toBe('7px')
    expect(root.style.backgroundColor).toBe('rgb(18, 52, 86)')
    expect(wrapper.classes()).not.toContain('wd-input--padding')
    await wrapper.setProps({ customStyle: '' })
    expect(root.style.padding).toBe('0px')
    expect(root.style.backgroundColor).toBe('transparent')
    await wrapper.setProps({ disabled: true, error: true })
    expect(wrapper.get('input').classes()).toContain('wd-input__inner--error')
    expect(field.style.color).not.toBe('')
    await wrapper.setProps({ disabled: false, error: false, readonly: true })
    expect(wrapper.get('input').classes()).toContain('wd-input__inner--normal')
    expect(field.style.color).toBe('')
  })

  it('未开启落点随主题更新，空值不被 Sass 默认补回', async () => {
    const vars = ref({ inputInnerColor: '#123456', inputInnerHeight: '41px', inputCountColor: '#654321', inputPadding: '6px' })
    const Host = defineComponent({
      setup() {
        provideGlobalConfig(() => ({ themeVars: vars.value }))
        return () => h(WdInput, { modelValue: 'abc', showWordLimit: true, maxlength: 10 })
      }
    })
    const wrapper = mount(Host, { global })
    const field = wrapper.get('input').element as HTMLInputElement
    expect(field.style.color).toBe('rgb(18, 52, 86)')
    expect(field.style.height).toBe('41px')
    vars.value = { inputInnerColor: '#abcdef', inputInnerHeight: '', inputCountColor: '', inputPadding: '' }
    await nextTick()
    expect(field.style.color).toBe('rgb(171, 205, 239)')
    expect(field.style.height).toBe('')
    expect(wrapper.get('input').classes()).not.toContain('wd-input__inner--height')
    expect(wrapper.get('.wd-input__count').classes()).not.toContain('wd-input__count--color')
    expect(wrapper.classes()).not.toContain('wd-input--padding')
  })

  it('图标具体 props 来自 SCSS 读取，主题更新拒绝旧回调；placeholderStyle 最后合并', async () => {
    enable('input-icon-color', 'input.icon', 'color', '.wd-input__icon--color')
    enable('input-icon-font-size', 'input.icon', 'font-size', '.wd-input__icon--font-size')
    enable('input-inner-placeholder-color', 'input.placeholder', 'color', '.wd-input__placeholder--normal')
    const vars = ref({ inputIconColor: '#123456', inputIconFontSize: '18px', inputInnerPlaceholderColor: '#654321' })
    const Host = defineComponent({
      setup() {
        provideGlobalConfig(() => ({ themeVars: vars.value }))
        return () => h(WdInput, { prefixIcon: 'search', placeholderStyle: 'color:#112233;' })
      }
    })
    const wrapper = mount(Host, { global })
    let iconProbe = wrapper.findAllComponents(Resolver).find((node) => node.props('properties').includes('font-size'))!
    const oldRevision = iconProbe.props('revision')
    iconProbe.vm.$emit('resolved', { color: '#abcdef', 'font-size': '26px' }, oldRevision)
    await nextTick()
    expect(wrapper.getComponent(WdIcon).props()).toMatchObject({ color: '#abcdef', size: '26px' })
    vars.value = { inputIconColor: '#334455', inputIconFontSize: '20px', inputInnerPlaceholderColor: '#445566' }
    await nextTick()
    iconProbe = wrapper.findAllComponents(Resolver).find((node) => node.props('properties').includes('font-size'))!
    iconProbe.vm.$emit('resolved', { color: '#old', 'font-size': '99px' }, oldRevision)
    await nextTick()
    expect(wrapper.getComponent(WdIcon).props()).toMatchObject({ color: '#334455', size: '20px' })
    iconProbe.vm.$emit('resolved', { color: '#778899', 'font-size': '28px' }, iconProbe.props('revision'))
    const placeholder = wrapper.findAllComponents(Resolver).find((node) => !node.props('properties').includes('font-size'))!
    placeholder.vm.$emit('resolved', { color: '#aabbcc' }, placeholder.props('revision'))
    await nextTick()
    expect(wrapper.getComponent(WdIcon).props()).toMatchObject({ color: '#778899', size: '28px' })
    expect(wrapper.get('input').attributes('placeholder-style')).toBe('color:#aabbcc;color:#112233;')
  })

  it('Textarea 禁用占位色独立于 error/readonly，切换状态忽略过期读取，撤销显式色恢复 CSS', async () => {
    enable('textarea-inner-placeholder-color', 'textarea.placeholder', 'color', '.wd-textarea__placeholder--normal')
    enable('textarea-disabled-color', 'textarea.placeholder', 'color', '.wd-textarea__placeholder--disabled')
    const wrapper = mount(WdTextarea, { props: { placeholderStyle: 'color:#112233;' }, global })
    const previous = wrapper.getComponent(Resolver).props('revision')
    wrapper.getComponent(Resolver).vm.$emit('resolved', { color: '#abcdef' }, previous)
    await nextTick()
    expect(wrapper.get('textarea').attributes('placeholder-style')).toBe('color:#abcdef;color:#112233;')
    await wrapper.setProps({ disabled: true, error: true, placeholderStyle: '' })
    const probe = wrapper.getComponent(Resolver)
    expect(probe.classes()).toContain('wd-textarea__placeholder--disabled')
    probe.vm.$emit('resolved', { color: '#old' }, previous)
    await nextTick()
    expect(wrapper.get('textarea').attributes('placeholder-style')).not.toContain('#old')
    probe.vm.$emit('resolved', { color: '#987654' }, probe.props('revision'))
    await nextTick()
    expect(wrapper.get('textarea').attributes('placeholder-style')).toBe('color:#987654;')
    await wrapper.setProps({ disabled: false, readonly: true })
    expect(wrapper.getComponent(Resolver).classes()).toContain('wd-textarea__placeholder--normal')
  })
})

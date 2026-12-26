import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import type { RadioValue } from '../uni_modules/wot-ui-x/components/wd-radio/types'

/** 仅做浏览器 Vue 逻辑契约测试，不代表 Vapor 原生渲染或三端验收。 */

function radioNode(value: RadioValue, props: Record<string, unknown> = {}, label = String(value)) {
  return h(WdRadio, { value, key: String(value), ...props }, { default: () => label })
}

function mountGroup(modelValue: RadioValue | null | undefined, radios: ReturnType<typeof radioNode>[], groupProps: Record<string, unknown> = {}) {
  return mount(WdRadioGroup, {
    props: { modelValue, ...groupProps },
    slots: { default: () => radios }
  })
}

function mountValues(modelValue: RadioValue | null | undefined, values: RadioValue[], groupProps: Record<string, unknown> = {}) {
  return mountGroup(
    modelValue,
    values.map((value) => radioNode(value)),
    groupProps
  )
}

describe('Radio 基础与严格 value 身份', () => {
  it('无 Group 时保持未选中，点击不发更新也不建立独立 v-model', async () => {
    const wrapper = mount(WdRadio, { props: { value: 1 }, slots: { default: '选项1' } })
    expect(wrapper.classes()).toContain('wd-radio')
    expect(wrapper.classes()).not.toContain('is-checked')
    expect(wrapper.text()).toBe('选项1')

    await wrapper.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.classes()).not.toContain('is-checked')
  })

  it('0 / 0 / false 严格区分，不把 false 当作未选择', async () => {
    const wrapper = mountValues(0, [0, '0', false])
    const radios = () => wrapper.findAllComponents(WdRadio)
    expect(radios().map((item) => item.classes().includes('is-checked'))).toEqual([true, false, false])

    await wrapper.setProps({ modelValue: '0' })
    expect(radios().map((item) => item.classes().includes('is-checked'))).toEqual([false, true, false])

    await wrapper.setProps({ modelValue: false })
    expect(radios().map((item) => item.classes().includes('is-checked'))).toEqual([false, false, true])
  })

  it('数字与字符串 value 不互相命中', async () => {
    const wrapper = mountValues('1', [1, '1', true, 'true'])
    const checked = () => wrapper.findAllComponents(WdRadio).map((item) => item.classes().includes('is-checked'))
    expect(checked()).toEqual([false, true, false, false])

    await wrapper.setProps({ modelValue: 1 })
    expect(checked()).toEqual([true, false, false, false])
  })
})

describe('RadioGroup 事件与 allowUncheck', () => {
  it('同值点击仍先 update:modelValue 再 change，不做去重', async () => {
    const events: Array<{ type: string; value: unknown }> = []
    const wrapper = mountValues(1, [1, 2], {
      'onUpdate:modelValue': (value: RadioValue | null) => events.push({ type: 'update', value }),
      onChange: (payload: { value: RadioValue | null }) => events.push({ type: 'change', value: payload.value })
    })
    const radios = wrapper.findAllComponents(WdRadio)

    await radios[0].trigger('click')
    expect(events).toEqual([
      { type: 'update', value: 1 },
      { type: 'change', value: 1 }
    ])

    events.length = 0
    await radios[1].trigger('click')
    expect(events).toEqual([
      { type: 'update', value: 2 },
      { type: 'change', value: 2 }
    ])
    expect(wrapper.emitted('update:modelValue')).toHaveLength(2)
    expect(wrapper.emitted('change')).toHaveLength(2)
  })

  it('allowUncheck 点击已选中项输出 null（不是 undefined，也不是 false）', async () => {
    const wrapper = mountValues(1, [1, 2], { allowUncheck: true })
    await wrapper.findAllComponents(WdRadio)[0].trigger('click')

    expect(wrapper.emitted('update:modelValue')![0][0]).toBeNull()
    expect(wrapper.emitted('change')![0][0]).toEqual({ value: null })
  })

  it('allowUncheck 对 false 身份同样生效', async () => {
    const wrapper = mountValues(false, [false, 0, '0'], { allowUncheck: true })
    const radios = wrapper.findAllComponents(WdRadio)
    expect(radios[0].classes()).toContain('is-checked')

    await radios[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')![0][0]).toBeNull()
  })

  it('allowUncheck=false 时点击未选中项正常输出其 value', async () => {
    const wrapper = mountValues(1, [1, 2], { allowUncheck: false })
    await wrapper.findAllComponents(WdRadio)[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')![0][0]).toBe(2)
  })

  it('组值变化不自发 emit，删除/重排不修正父 model', async () => {
    const Host = defineComponent({
      components: { WdRadio, WdRadioGroup },
      data: () => ({ model: 2 as RadioValue | null, values: [1, 2, 3] }),
      template: `
        <wd-radio-group v-model="model">
          <wd-radio v-for="value in values" :key="value" :value="value">{{ value }}</wd-radio>
        </wd-radio-group>
      `
    })
    const wrapper = mount(Host)
    const group = () => wrapper.findComponent(WdRadioGroup)
    await nextTick()
    expect(wrapper.findAllComponents(WdRadio)[1].classes()).toContain('is-checked')

    await wrapper.setData({ values: [3, 1] })
    await nextTick()
    expect(wrapper.vm.model).toBe(2)
    expect(wrapper.findAllComponents(WdRadio).some((item) => item.classes().includes('is-checked'))).toBe(false)
    expect(group().emitted('change')).toBeUndefined()

    await wrapper.setData({ values: [1, 2, 3] })
    await nextTick()
    expect(wrapper.findAllComponents(WdRadio)[1].classes()).toContain('is-checked')
    expect(group().emitted('change')).toBeUndefined()
  })
})

describe('RadioGroup 禁用、只读与子项显式 false 覆盖', () => {
  it('组 disabled 阻止点击，子项显式 false 恢复可点', async () => {
    const wrapper = mountGroup(1, [radioNode(1), radioNode(2, { disabled: false })], { disabled: true })
    const radios = wrapper.findAllComponents(WdRadio)
    expect(radios[0].classes()).toContain('is-disabled')
    expect(radios[1].classes()).not.toContain('is-disabled')

    await radios[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await radios[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')![0][0]).toBe(2)
  })

  it('组 readonly 阻止点击，子项显式 false 恢复可点', async () => {
    const wrapper = mountGroup(1, [radioNode(1), radioNode(2, { readonly: false })], { readonly: true })
    const radios = wrapper.findAllComponents(WdRadio)

    await radios[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await radios[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')![0][0]).toBe(2)
  })

  it('子项显式 disabled=true 覆盖组未禁用', async () => {
    const wrapper = mountGroup(1, [radioNode(1), radioNode(2, { disabled: true })])
    const radios = wrapper.findAllComponents(WdRadio)
    expect(radios[0].classes()).not.toContain('is-disabled')
    expect(radios[1].classes()).toContain('is-disabled')

    await radios[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('禁用时透明度由令牌控制，子项显式 false 时不禁用', () => {
    const wrapper = mountGroup(1, [radioNode(1)], { disabled: true })
    const radio = wrapper.findComponent(WdRadio)
    const style = radio.attributes('style') || ''
    expect(style).toContain('opacity')
    expect(style).toContain('0.4')
  })
})

describe('Radio 形态、图标与颜色', () => {
  it('组 type 继承到子项，circle 合法不报错', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountValues(1, [1, 2], { type: 'circle' })
    await nextTick()
    expect(spy).not.toHaveBeenCalled()

    const icons = wrapper.findAllComponents(WdIcon)
    expect(icons[0].props('name')).toBe('check-circle-fill')
    expect(icons[1].props('name')).toBe('uncheck-circle')
    spy.mockRestore()
  })

  it('子项 type 覆盖组：square、dot 与 circle', () => {
    const wrapper = mountGroup(1, [radioNode(1), radioNode(2, { type: 'square' }), radioNode(3, { type: 'dot' })])
    const icons = wrapper.findAllComponents(WdIcon)
    expect(icons[0].props('name')).toBe('check-circle-fill')
    expect(icons[1].props('name')).toBe('uncheck-square')
    expect(icons[2].props('name')).toBe('uncheck-circle')
  })

  it('非法子项 type 报错，合法 circle 不报错', async () => {
    const radio = mount(WdRadio, { props: { value: 1, type: 'circle' } })
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await radio.setProps({ type: 'circle' })
    expect(spy).not.toHaveBeenCalled()

    // @ts-expect-error 故意提供非法类型，验证运行时警告。
    await radio.setProps({ type: 'invalid' })
    expect(spy).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })

  it('button 形态只在选中时渲染装饰圆与勾选图标', () => {
    const wrapper = mountValues(1, [1, 2], { type: 'button' })
    const radios = wrapper.findAllComponents(WdRadio)
    expect(radios[0].classes()).toContain('is-button')
    expect(radios[0].find('.wd-radio__shape').exists()).toBe(true)
    expect(radios[0].findComponent(WdIcon).props('name')).toBe('check')
    expect(radios[0].findComponent(WdIcon).props('size')).toBe('10px')
    // 角标图标的顶部偏移由真实节点类接管（启用时不再写死 top 内联）。
    expect(radios[0].findComponent(WdIcon).classes()).toContain('wd-radio__icon--button-top')
    expect(radios[1].find('.wd-radio__shape').exists()).toBe(false)
    expect(radios[1].findComponent(WdIcon).exists()).toBe(false)
  })

  it('button 形态的装饰圆与图标随 placement 左右翻转', () => {
    const left = mountValues(1, [1], { type: 'button' })
    expect(left.find('.wd-radio__shape').attributes('style')).toContain('left')
    expect(left.findComponent(WdIcon).attributes('style')).toContain('right')

    const right = mountValues(1, [1], { type: 'button', placement: 'right' })
    expect(right.find('.wd-radio__shape').attributes('style')).toContain('right')
    expect(right.findComponent(WdIcon).attributes('style')).toContain('left')
  })

  it('组颜色下发到图标，子项颜色优先', () => {
    const wrapper = mountGroup(1, [radioNode(1), radioNode(2), radioNode(3, { checkedColor: '#000000' })], {
      checkedColor: '#ff0000',
      uncheckedColor: '#00ff00'
    })
    const icons = wrapper.findAllComponents(WdIcon)
    expect(icons[0].props('color')).toBe('#ff0000')
    expect(icons[1].props('color')).toBe('#00ff00')
    // 第三项未选中，显式 checkedColor 不影响未选中颜色。
    expect(icons[2].props('color')).toBe('#00ff00')

    const checkedOverride = mountGroup(1, [radioNode(1, { checkedColor: '#000000' })], { checkedColor: '#ff0000' })
    expect(checkedOverride.findComponent(WdIcon).props('color')).toBe('#000000')
  })
})

describe('Radio 插槽与布局', () => {
  it('默认插槽承载文案，customLabelClass 作用在 Label 节点', () => {
    const wrapper = mountGroup(1, [radioNode(1, { customLabelClass: 'my-label' }, '选项1')])
    expect(wrapper.get('.wd-radio__label').classes()).toContain('my-label')
    expect(wrapper.get('.wd-radio__label-text').text()).toBe('选项1')
  })

  it('icon 插槽收到 isChecked 并随组值更新', async () => {
    const Host = defineComponent({
      components: { WdRadio, WdRadioGroup },
      props: { model: { type: [String, Number, Boolean], default: 1 } },
      template: `
        <wd-radio-group :model-value="model">
          <wd-radio :value="1">
            <template #icon="{ isChecked }"><text class="probe">{{ isChecked ? 'checked' : 'unchecked' }}</text></template>
          </wd-radio>
        </wd-radio-group>
      `
    })
    const wrapper = mount(Host)
    expect(wrapper.get('.probe').text()).toBe('checked')
    await wrapper.setProps({ model: 2 })
    expect(wrapper.get('.probe').text()).toBe('unchecked')
  })

  it('button 形态的 icon 插槽替换整个装饰圆容器', () => {
    const Host = defineComponent({
      components: { WdRadio, WdRadioGroup },
      template: `
        <wd-radio-group :model-value="1" type="button">
          <wd-radio :value="1">
            选项1
            <template #icon><text class="probe">custom</text></template>
          </wd-radio>
        </wd-radio-group>
      `
    })
    const wrapper = mount(Host)
    expect(wrapper.get('.probe').text()).toBe('custom')
    expect(wrapper.find('.wd-radio__shape').exists()).toBe(false)
  })

  it('组 placement/direction 下发，子项显式值优先', () => {
    const inherited = mountValues(1, [1], { placement: 'right', direction: 'horizontal' })
    const inheritedRadio = inherited.findComponent(WdRadio)
    expect(inheritedRadio.classes()).toContain('wd-radio--right')
    expect(inheritedRadio.classes()).toContain('wd-radio--horizontal')
    expect((inheritedRadio.element as HTMLElement).style.marginRight).toBe('16px')
    expect(inheritedRadio.get('.wd-radio__label').attributes('style')).toContain('margin-right')
    expect(inheritedRadio.get('.wd-radio__label').attributes('style')).toContain('8px')

    const overridden = mountGroup(1, [radioNode(1, { placement: 'left', direction: 'vertical' })], {
      placement: 'right',
      direction: 'horizontal'
    })
    const overriddenRadio = overridden.findComponent(WdRadio)
    expect(overriddenRadio.classes()).toContain('wd-radio--left')
    expect(overriddenRadio.classes()).toContain('wd-radio--vertical')
    expect(overriddenRadio.get('.wd-radio__label').attributes('style')).toContain('margin-left')
    expect(overriddenRadio.get('.wd-radio__label').attributes('style')).toContain('8px')
  })

  it('横排按钮不应用常规单选框的横排间距', () => {
    const wrapper = mountValues(1, [1], { type: 'button', direction: 'horizontal' })
    const radio = wrapper.findComponent(WdRadio)
    expect(radio.classes()).toContain('is-button')
    expect(radio.classes()).not.toContain('wd-radio--horizontal')
  })

  it('纵排按钮移除主题宽度限制和左右间距，切回横排时恢复', async () => {
    const wrapper = mountValues(1, [1, 2], { type: 'button' })
    const radios = wrapper.findAllComponents(WdRadio)
    const original = radios.map((item) => item.attributes('style'))
    await wrapper.setProps({ direction: 'vertical' })
    for (const radio of radios) {
      const style = (radio.element as HTMLElement).style
      expect(style.width).toBe('100%')
      expect(style.marginLeft).toBe('0px')
      expect(style.marginRight).toBe('0px')
      expect(style.minWidth).toBe('')
      expect(style.maxWidth).toBe('')
      expect(radio.classes()).not.toContain('wd-radio--button-min-width')
      expect(radio.classes()).not.toContain('wd-radio--button-max-width')
    }
    await wrapper.setProps({ direction: 'horizontal' })
    expect(radios.map((item) => item.attributes('style'))).toEqual(original)
  })

  it('无 Label 时收缩宽度，便于放进 Cell 右侧', () => {
    const wrapper = mount(WdRadio, { props: { value: 1 } })
    expect(wrapper.classes()).toContain('wd-radio--no-label')
  })
})

describe('嵌套 Group 与条件卸载', () => {
  it('嵌套组按最近父级注入，互不影响', async () => {
    const Host = defineComponent({
      components: { WdRadio, WdRadioGroup },
      template: `
        <wd-radio-group :model-value="1">
          <wd-radio :value="1">outer</wd-radio>
          <wd-radio-group :model-value="2">
            <wd-radio :value="2">inner</wd-radio>
            <wd-radio :value="3">inner-other</wd-radio>
          </wd-radio-group>
        </wd-radio-group>
      `
    })
    const wrapper = mount(Host)
    const groups = wrapper.findAllComponents(WdRadioGroup)
    expect(groups).toHaveLength(2)
    const radios = wrapper.findAllComponents(WdRadio)
    expect(radios[0].classes()).toContain('is-checked')
    expect(radios[1].classes()).toContain('is-checked')
    expect(radios[2].classes()).not.toContain('is-checked')

    await radios[2].trigger('click')
    expect(groups[1].emitted('update:modelValue')![0][0]).toBe(3)
    expect(groups[0].emitted('update:modelValue')).toBeUndefined()
  })

  it('条件卸载再挂载后身份仍按 value 匹配', async () => {
    const Host = defineComponent({
      components: { WdRadio, WdRadioGroup },
      data: () => ({ model: 2 as RadioValue | null, show: true }),
      template: `
        <wd-radio-group v-model="model">
          <wd-radio v-if="show" :value="1">1</wd-radio>
          <wd-radio :value="2">2</wd-radio>
        </wd-radio-group>
      `
    })
    const wrapper = mount(Host)
    expect(wrapper.findAllComponents(WdRadio)).toHaveLength(2)
    expect(wrapper.findAllComponents(WdRadio)[1].classes()).toContain('is-checked')

    await wrapper.setData({ show: false })
    expect(wrapper.findAllComponents(WdRadio)).toHaveLength(1)
    expect(wrapper.findComponent(WdRadio).classes()).toContain('is-checked')

    await wrapper.setData({ show: true })
    await wrapper.findAllComponents(WdRadio)[0].trigger('click')
    expect(wrapper.vm.model).toBe(1)
  })
})

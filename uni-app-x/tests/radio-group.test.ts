import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import type { RadioValue } from '../uni_modules/wot-ui-x/components/wd-radio/types'

/** 仅做浏览器 Vue 逻辑契约测试，不代表 Vapor 原生渲染或三端验收。 */

function mountGroup(modelValue: RadioValue | null | undefined, groupProps: Record<string, unknown> = {}, values: RadioValue[] = [1, 2]) {
  const props: Record<string, unknown> = { ...groupProps }
  if (modelValue !== undefined) props.modelValue = modelValue
  return mount(WdRadioGroup, {
    props,
    slots: {
      default: () => values.map((value) => h(WdRadio, { value, key: String(value) }, { default: () => String(value) }))
    }
  })
}

describe('RadioGroup 默认值与 modelValue', () => {
  it('默认 type/disabled/readonly/placement/direction/allowUncheck 与旧版一致', () => {
    const wrapper = mount(WdRadioGroup)
    expect(wrapper.classes()).toContain('wd-radio-group')
    expect(wrapper.props('type')).toBe('circle')
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('readonly')).toBe(false)
    expect(wrapper.props('placement')).toBe('left')
    expect(wrapper.props('direction')).toBe('vertical')
    expect(wrapper.props('allowUncheck')).toBe(false)
  })

  it('modelValue 没有显式 default，Boolean casting 使其未传时为 false', () => {
    const wrapper = mount(WdRadioGroup)
    // [String, Number, Boolean] 含 Boolean 且没有显式 default 时，Vue 把缺省值解析为 false。
    expect(wrapper.props('modelValue')).toBe(false)

    // 该结果会真实参与严格比较：未传 v-model 时 value 为 false 的子项会被视为选中。
    const withFalse = mountGroup(undefined, {}, [false, 0])
    expect(withFalse.findAllComponents(WdRadio)[0].classes()).toContain('is-checked')
    expect(withFalse.findAllComponents(WdRadio)[1].classes()).not.toContain('is-checked')
  })

  it('modelValue 的 0、false 与空串按原值保留，不误触发 Boolean 转换', () => {
    const zero = mountGroup(0)
    expect(zero.props('modelValue')).toBe(0)

    const bool = mountGroup(false)
    expect(bool.props('modelValue')).toBe(false)

    const empty = mountGroup('')
    // [String, Number, Boolean] 中 String 在 Boolean 之前，空串不转换为 true。
    expect(empty.props('modelValue')).toBe('')
  })

  it('modelValue=null 时没有选中项', () => {
    const wrapper = mountGroup(null)
    expect(wrapper.findAllComponents(WdRadio).some((item) => item.classes().includes('is-checked'))).toBe(false)
  })
})

describe('RadioGroup 事件', () => {
  it('子项提交时先 update:modelValue 再 change，载荷为 { value }', async () => {
    const events: string[] = []
    const wrapper = mountGroup(1, {
      'onUpdate:modelValue': (value: RadioValue | null) => events.push(`update:${String(value)}`),
      onChange: (payload: { value: RadioValue | null }) => events.push(`change:${String(payload.value)}`)
    })
    await wrapper.findAllComponents(WdRadio)[1].trigger('click')

    expect(events).toEqual(['update:2', 'change:2'])
    expect(wrapper.emitted('change')![0][0]).toEqual({ value: 2 })
  })

  it('allowUncheck 取消时 update 与 change 都输出 null', async () => {
    const wrapper = mountGroup(1, { allowUncheck: true })
    await wrapper.findAllComponents(WdRadio)[0].trigger('click')

    expect(wrapper.emitted('update:modelValue')![0][0]).toBeNull()
    expect(wrapper.emitted('change')![0][0]).toEqual({ value: null })
  })

  it('外部更新 modelValue 不自发 change', async () => {
    const wrapper = mountGroup(1)
    await wrapper.setProps({ modelValue: 2 })
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('父级不回写时重复点击同一项仍逐次发事件', async () => {
    const wrapper = mountGroup(1)
    const radio = wrapper.findAllComponents(WdRadio)[0]
    await radio.trigger('click')
    await radio.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toHaveLength(2)
    expect(wrapper.emitted('change')).toHaveLength(2)
  })
})

describe('RadioGroup type 校验与外观', () => {
  it('合法 type 不报错，非法组 type 在挂载时立即报错', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mountGroup(1, { type: 'circle' })
    await nextTick()
    expect(spy).not.toHaveBeenCalled()

    mountGroup(1, { type: 'invalid' })
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0][0]).toContain('circle,square,dot,button')
    spy.mockRestore()
  })

  it('customClass 与 customStyle 作用在根节点', () => {
    const wrapper = mountGroup(1, { customClass: 'my-group', customStyle: 'margin:16px;' })
    expect(wrapper.classes()).toContain('my-group')
    expect(wrapper.attributes('style')).toContain('margin: 16px')
  })

  it('组配置下发到子项，子项仅按 value 身份参与', () => {
    const wrapper = mountGroup(1, { type: 'button', disabled: true, placement: 'right' })
    const radios = wrapper.findAllComponents(WdRadio)
    expect(radios).toHaveLength(2)
    expect(radios[0].classes()).toContain('is-button')
    expect(radios[0].classes()).toContain('wd-radio--right')
    expect(radios[0].classes()).toContain('is-disabled')
    expect(radios[0].classes()).toContain('is-checked')
    expect(radios[1].classes()).not.toContain('is-checked')
  })

  it('组内删除子项不移除父 modelValue', async () => {
    const Host = {
      components: { WdRadio, WdRadioGroup },
      data: () => ({ model: 2 as RadioValue | null, show: true }),
      template: `
        <wd-radio-group v-model="model">
          <wd-radio :value="1">1</wd-radio>
          <wd-radio v-if="show" :value="2">2</wd-radio>
        </wd-radio-group>
      `
    }
    const wrapper = mount(Host)
    expect(wrapper.findAllComponents(WdRadio)).toHaveLength(2)
    await wrapper.setData({ show: false })
    expect(wrapper.findAllComponents(WdRadio)).toHaveLength(1)
    expect(wrapper.vm.model).toBe(2)
    expect(wrapper.emitted('change')).toBeUndefined()
  })
})

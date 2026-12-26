import { mount } from '@vue/test-utils'
import WdRadioGroup from '@/uni_modules/wot-ui/components/wd-radio-group/wd-radio-group.vue'
import WdRadio from '@/uni_modules/wot-ui/components/wd-radio/wd-radio.vue'
import { describe, test, expect, expectTypeOf, vi } from 'vitest'
import { defineComponent, h, inject, nextTick, shallowRef } from 'vue'
import { RADIO_GROUP_KEY, type RadioProps as RadioGroupProps } from '@/uni_modules/wot-ui/components/wd-radio-group/types'
import type { RadioDirection } from '@/uni_modules/wot-ui/components/wd-radio/types'

describe('单选框组组件', () => {
  // 测试基本渲染
  test('使用默认属性渲染单选框组', () => {
    expectTypeOf<RadioGroupProps['direction']>().toEqualTypeOf<RadioDirection>()
    expectTypeOf<{ type: 'button' }>().toMatchTypeOf<InstanceType<typeof WdRadioGroup>['$props']>()
    const wrapper = mount(WdRadioGroup)
    expect(wrapper.classes()).toContain('wd-radio-group')
    expect(wrapper.props('direction')).toBe('vertical')
  })

  // 测试无效的形状
  test('处理无效的形状', async () => {
    // 模拟 console.error
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    // 测试无效的 type（wd-radio-group 使用 type prop，有效值为 circle/square/dot/button）
    mount(WdRadioGroup, {
      props: {
        // @ts-expect-error - 故意使用无效的 type 进行测试
        type: 'invalid'
      }
    })
    await nextTick()

    // 应该输出错误信息
    expect(consoleErrorSpy).toHaveBeenCalled()

    // 恢复 console.error
    consoleErrorSpy.mockRestore()
  })

  // 测试事件触发
  test('值变化时触发事件', async () => {
    const wrapper = mount(WdRadioGroup, {
      props: {
        modelValue: '1'
      }
    })

    // 调用 updateValue 方法
    await (wrapper.vm as any).updateValue('2')

    // 验证事件
    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['update:modelValue']).toBeTruthy()
    expect(emitted['update:modelValue'][0][0]).toBe('2')

    expect(emitted['change']).toBeTruthy()
    expect(emitted['change'][0][0]).toEqual({ value: '2' })
  })

  // 测试自定义类名
  test('应用自定义类名', () => {
    const customClass = 'custom-radio-group'
    const wrapper = mount(WdRadioGroup, {
      props: { customClass }
    })
    expect(wrapper.classes()).toContain(customClass)
  })

  // 测试自定义样式
  test('应用自定义样式', () => {
    const customStyle = 'margin: 16px;'
    const wrapper = mount(WdRadioGroup, {
      props: { customStyle }
    })
    expect(wrapper.attributes('style')).toContain(customStyle)
  })

  // 测试父子组件组合使用
  test('与子单选框组件一起工作', async () => {
    const wrapper = mount({
      components: {
        WdRadioGroup,
        WdRadio
      },
      template: `
        <wd-radio-group v-model="value">
          <wd-radio value="1">选项1</wd-radio>
          <wd-radio value="2">选项2</wd-radio>
          <wd-radio value="3">选项3</wd-radio>
        </wd-radio-group>
      `,
      data() {
        return {
          value: '1'
        }
      }
    })

    await nextTick()

    // 检查初始状态
    const radios = wrapper.findAllComponents(WdRadio)
    expect(radios.length).toBe(3)

    // 第一个选项应该被选中
    expect(radios[0].classes()).toContain('is-checked')
    expect(radios[1].classes()).not.toContain('is-checked')
    expect(radios[2].classes()).not.toContain('is-checked')

    // 点击第二个选项
    await radios[1].trigger('click')

    // 检查选中状态变化
    expect(radios[0].classes()).not.toContain('is-checked')
    expect(radios[1].classes()).toContain('is-checked')
    expect(radios[2].classes()).not.toContain('is-checked')

    // 检查数据模型是否更新
    expect(wrapper.vm.value).toBe('2')
  })

  // 测试父子组件属性传递
  test('将属性从父组件传递给子组件', async () => {
    const wrapper = mount({
      components: {
        WdRadioGroup,
        WdRadio
      },
      template: `
        <wd-radio-group v-model="value" type="dot" checked-color="#ff0000" disabled>
          <wd-radio value="1">选项1</wd-radio>
          <wd-radio value="2">选项2</wd-radio>
        </wd-radio-group>
      `,
      data() {
        return {
          value: '1'
        }
      }
    })

    await nextTick()

    const radios = wrapper.findAllComponents(WdRadio)

    // type="dot" 不会在 radio 上添加 is-dot 类（只影响图标），验证 is-checked 传递正常
    expect(radios[0].classes()).toContain('is-checked')

    // 检查禁用属性是否传递
    expect(radios[0].classes()).toContain('is-disabled')
    expect(radios[1].classes()).toContain('is-disabled')
  })

  // 测试子组件覆盖父组件属性
  test('子单选框可以覆盖父组件属性', async () => {
    const wrapper = mount({
      components: {
        WdRadioGroup,
        WdRadio
      },
      template: `
        <wd-radio-group v-model="value" disabled>
          <wd-radio value="1">选项1</wd-radio>
          <wd-radio value="2" :disabled="false">选项2</wd-radio>
        </wd-radio-group>
      `,
      data() {
        return {
          value: '1'
        }
      }
    })

    await nextTick()

    const radios = wrapper.findAllComponents(WdRadio)

    // 第一个选项应该被禁用（继承父组件属性）
    expect(radios[0].classes()).toContain('is-disabled')

    // 第二个选项不应该被禁用（覆盖父组件属性）
    expect(radios[1].classes()).not.toContain('is-disabled')

    // 点击第二个选项（未禁用）应该可以改变选中状态
    await radios[1].trigger('click')
    expect(wrapper.vm.value).toBe('2')
  })
})

describe('按钮单选框排列方向', () => {
  test('父组件引用可直接读取已解析的组配置，更新和撤销与 $props 同步', async () => {
    type Group = InstanceType<typeof WdRadioGroup>
    expectTypeOf<Group['direction']>().toEqualTypeOf<RadioDirection>()
    const group = shallowRef<Group>()
    const options = shallowRef<Group['$props']>({ type: 'button' })
    const wrapper = mount(
      defineComponent({
        setup: () => () => h(WdRadioGroup, { ...options.value, ref: group })
      })
    )
    try {
      const instance = group.value
      if (!instance) throw new Error('未获取到 RadioGroup 引用')
      expect(instance.direction).toBe('vertical')
      expect(instance.type).toBe('button')
      options.value = {
        type: 'square',
        direction: 'horizontal',
        checkedColor: 'red',
        uncheckedColor: 'blue',
        modelValue: 0,
        disabled: true,
        readonly: true,
        allowUncheck: true,
        placement: 'right',
        customClass: 'choice',
        customStyle: 'color: red;'
      }
      await nextTick()
      expect(instance).toMatchObject(options.value)
      expect(instance.$props).toMatchObject(options.value)
      options.value = {}
      await nextTick()
      expect(instance.direction).toBe('vertical')
      expect(instance.type).toBe('circle')
      expect(instance.checkedColor).toBeUndefined()
      expect(instance.disabled).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  test('注入配置保留默认纵向，按钮仅在显式纵向时整行显示', async () => {
    const Reader = defineComponent({
      setup() {
        const { props } = inject(RADIO_GROUP_KEY)!
        return () => h('text', { class: 'group-config' }, [props.direction, props.checkedColor].join('/'))
      }
    })
    const wrapper = mount(WdRadioGroup, {
      props: { type: 'button' },
      slots: { default: () => [h(Reader), h(WdRadio, { value: 1 })] }
    })
    const config = () => wrapper.get('.group-config').text()
    const publicProps = wrapper.vm.$props
    const vertical = () => wrapper.findComponent(WdRadio).classes().includes('wd-radio--vertical')
    try {
      expect(publicProps.direction).toBe('vertical')
      expect([config(), vertical()]).toEqual(['vertical/', false])
      await wrapper.setProps({ direction: 'vertical', checkedColor: 'red' })
      expect(publicProps.checkedColor).toBe('red')
      expect([config(), vertical()]).toEqual(['vertical/red', true])
      await wrapper.setProps({ direction: 'horizontal' })
      expect(publicProps.direction).toBe('horizontal')
      expect([config(), vertical()]).toEqual(['horizontal/red', false])
      await wrapper.setProps({ direction: undefined, checkedColor: undefined })
      expect(publicProps.direction).toBe('vertical')
      expect([config(), vertical()]).toEqual(['vertical/', false])
    } finally {
      wrapper.unmount()
    }
  })

  test('未指定方向时按每一项的实际类型布局，切换组类型后重新计算', async () => {
    const wrapper = mount(WdRadioGroup, {
      props: { type: 'button' },
      slots: {
        default: () => [
          h(WdRadio, { value: 1 }),
          h(WdRadio, { value: 2, type: 'square' }),
          h(WdRadio, { value: 3, type: 'dot' }),
          h(WdRadio, { value: 4, type: 'button' })
        ]
      }
    })
    const vertical = () => wrapper.findAllComponents(WdRadio).map((item) => item.classes().includes('wd-radio--vertical'))
    expect(vertical()).toEqual([false, true, true, false])
    await wrapper.setProps({ type: 'circle' })
    expect(vertical()).toEqual([true, true, true, false])
    await wrapper.setProps({ direction: 'vertical' })
    expect(vertical()).toEqual([true, true, true, true])
    await wrapper.setProps({ direction: 'horizontal' })
    expect(vertical()).toEqual([false, false, false, false])
  })

  test('组方向动态切换，子项方向优先，选择与禁用行为不变', async () => {
    const wrapper = mount(WdRadioGroup, {
      props: { type: 'button', modelValue: 1 },
      slots: {
        default: () => [
          h(WdRadio, { value: 1 }, () => '一'),
          h(WdRadio, { value: 2, direction: 'horizontal' }, () => '二'),
          h(WdRadio, { value: 3, direction: 'vertical', disabled: true }, () => '三')
        ]
      }
    })
    const radios = wrapper.findAllComponents(WdRadio)
    const vertical = () => radios.map((item) => item.classes().includes('wd-radio--vertical'))
    expect(vertical()).toEqual([false, false, true])
    await wrapper.setProps({ direction: 'vertical' })
    expect(vertical()).toEqual([true, false, true])
    expect(radios[0].classes()).toContain('is-button')
    expect(radios[0].classes()).toContain('is-checked')
    await radios[2].trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
    await wrapper.setProps({ modelValue: 2 })
    await radios[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[1]])
    expect(wrapper.emitted('change')).toEqual([[{ value: 1 }]])
    await wrapper.setProps({ direction: 'horizontal' })
    expect(vertical()).toEqual([false, false, true])
    await wrapper.setProps({ direction: 'vertical' })
    await wrapper.setProps({ direction: undefined })
    expect(vertical()).toEqual([false, false, true])
  })

  test('独立按钮支持显式纵排和恢复默认横排', async () => {
    const wrapper = mount(WdRadio, { props: { value: 1, type: 'button', direction: 'vertical' } })
    expect(wrapper.classes()).toContain('wd-radio--vertical')
    await wrapper.setProps({ direction: undefined })
    expect(wrapper.classes()).not.toContain('wd-radio--vertical')
  })
})

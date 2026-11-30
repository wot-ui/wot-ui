import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdCheckboxGroup from '../uni_modules/wot-ui-x/components/wd-checkbox-group/wd-checkbox-group.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import type { CheckboxGroupToggleAllOptions, CheckboxGroupInstance } from '../uni_modules/wot-ui-x/components/wd-checkbox-group/types'

enableAutoUnmount(afterEach)

const components = { WdCheckbox, WdCheckboxGroup }

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function groupOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.findComponent(WdCheckboxGroup)
}

function groupVm(wrapper: ReturnType<typeof mount>) {
  return groupOf(wrapper).vm as unknown as CheckboxGroupInstance
}

async function toggleAll(wrapper: ReturnType<typeof mount>, options?: CheckboxGroupToggleAllOptions) {
  groupVm(wrapper).toggleAll(options)
  await flush(4)
}

describe('WdCheckboxGroup 组配置与事件归属（逻辑契约，不证明原生渲染）', () => {
  it('共享选择索引保留严格类型、NaN 和原地数组变更', async () => {
    const wrapper = mount({
      components,
      data: () => ({ model: [0, false, NaN] as (string | number | boolean)[], names: [0, '0', false, NaN] }),
      template: '<wd-checkbox-group v-model="model"><wd-checkbox v-for="(name, i) in names" :key="i" :name="name" /></wd-checkbox-group>'
    })
    const checked = () => wrapper.findAllComponents(WdCheckbox).map((box) => box.classes().includes('is-checked'))
    expect(checked()).toEqual([true, false, true, false])
    const model = (wrapper.vm as unknown as { model: Array<string | number | boolean> }).model
    model.splice(0, 2, '0')
    await flush()
    expect(checked()).toEqual([false, true, false, false])
  })
  it('继承 type / 颜色 / placement，子项自身配置优先', async () => {
    const Host = {
      components,
      data: () => ({ model: [1] }),
      template: `
        <wd-checkbox-group v-model="model" type="square" checked-color="#ff0000" unchecked-color="#00ff00" placement="right">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
          <wd-checkbox :name="3" type="dot" placement="left">三</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes[0].classes()).toContain('wd-checkbox--right')
    expect(boxes[0].classes()).toContain('is-checked')
    expect(boxes[0].findAllComponents(WdIcon)[0].props('name')).toBe('check-square-fill')
    expect(boxes[0].findAllComponents(WdIcon)[0].props('color')).toBe('#ff0000')
    expect(boxes[1].findAllComponents(WdIcon)[0].props('name')).toBe('uncheck-square')
    expect(boxes[1].findAllComponents(WdIcon)[0].props('color')).toBe('#00ff00')
    expect(boxes[2].classes()).toContain('wd-checkbox--left')
    expect(boxes[2].findAllComponents(WdIcon)[0].props('name')).toBe('uncheck-circle')
  })

  it('direction horizontal 传播到子项，仅非末项保留右间距', async () => {
    const Host = {
      components,
      data: () => ({ model: [1] }),
      template: `
        <wd-checkbox-group v-model="model" direction="horizontal">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(8)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes[0].classes()).toContain('wd-checkbox--horizontal')
    expect((boxes[0].element as HTMLElement).style.marginRight).toBe('16px')
    expect(boxes[1].attributes('style') || '').not.toContain('margin-right')
  })

  it('严格身份：数字 0、字符串 0、false 互不选中，点击写回保持原类型', async () => {
    const Host = {
      components,
      data: () => ({ model: [0] as Array<number | string | boolean> }),
      template: `
        <wd-checkbox-group v-model="model">
          <wd-checkbox :name="0">零</wd-checkbox>
          <wd-checkbox name="0">字符串零</wd-checkbox>
          <wd-checkbox :name="false">假</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes.map((box) => box.classes().includes('is-checked'))).toEqual([true, false, false])

    await wrapper.setData({ model: ['0'] })
    expect(boxes.map((box) => box.classes().includes('is-checked'))).toEqual([false, true, false])

    await wrapper.setData({ model: [false] })
    expect(boxes.map((box) => box.classes().includes('is-checked'))).toEqual([false, false, true])

    await wrapper.setData({ model: [] })
    await boxes[2].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([false])

    await wrapper.setData({ model: [] })
    await boxes[0].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([0])
  })

  it('组禁用 / 只读阻止点击；子项显式 false 覆盖组配置', async () => {
    const Host = {
      components,
      data: () => ({ model: [1], disabled: true, readonly: false }),
      template: `
        <wd-checkbox-group v-model="model" :disabled="disabled" :readonly="readonly">
          <wd-checkbox :name="1" :disabled="false" :readonly="false">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes[1].classes()).toContain('is-disabled')

    await boxes[1].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1])
    expect(groupOf(wrapper).emitted('update:modelValue')).toBeUndefined()

    // 显式 disabled=false 绕过组 disabled，点击可以移除。
    await boxes[0].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([])

    await wrapper.setData({ model: [1], disabled: false, readonly: true })
    await boxes[1].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1])
    await boxes[0].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([])
  })

  it('min 自动禁用选中项，但显式 disabled=false 仍可移除（旧版真实边界）', async () => {
    const Host = {
      components,
      data: () => ({ model: [1, 2] }),
      template: `
        <wd-checkbox-group v-model="model" :min="1" :max="0">
          <wd-checkbox :name="1" :disabled="false">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    await boxes[0].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([2])

    // 剩余唯一选中项继承 min 自动禁用。
    expect(boxes[1].classes()).toContain('is-disabled')
    await boxes[1].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([2])
  })

  it('max 达到上限时新增被禁用，移除仍允许；changeSelectState 自身也有 max 守卫', async () => {
    const Host = {
      components,
      data: () => ({ model: [1, 2] }),
      template: `
        <wd-checkbox-group v-model="model" :max="2">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
          <wd-checkbox :name="3">三</wd-checkbox>
          <wd-checkbox :name="4" :disabled="false">四</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes[2].classes()).toContain('is-disabled')
    await boxes[2].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1, 2])

    await boxes[0].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([2])

    // 显式 disabled=false 绕过了自动禁用，但点击路径的 max 守卫仍拒绝第三项。
    const second = mount(Host)
    await flush(4)
    const secondBoxes = second.findAllComponents(WdCheckbox)
    await secondBoxes[3].trigger('click')
    expect((second.vm as unknown as { model: unknown[] }).model).toEqual([1, 2])
    expect(groupOf(second).emitted('update:modelValue')).toBeUndefined()
  })

  it('min 只自动禁用已选项，未选中的子项仍可点击补足', async () => {
    const Host = {
      components,
      data: () => ({ model: [] as number[] }),
      template: `
        <wd-checkbox-group v-model="model" :min="1">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes[0].classes()).not.toContain('is-disabled')
    await boxes[0].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1])
  })

  it('组内点击只由 Group 发事件，数组不被就地修改', async () => {
    const original = [1]
    const Host = {
      components,
      data: () => ({ model: original }),
      template: `
        <wd-checkbox-group v-model="model">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    await boxes[1].trigger('click')

    const group = groupOf(wrapper)
    expect(Object.keys(group.emitted()).filter((name) => name !== 'click')).toEqual(['update:modelValue', 'change'])
    expect(group.emitted('update:modelValue')![0][0]).toEqual([1, 2])
    expect(group.emitted('change')![0][0]).toEqual({ value: [1, 2] })
    expect(boxes[1].emitted('update:modelValue')).toBeUndefined()
    expect(boxes[1].emitted('change')).toBeUndefined()
    expect(original).toEqual([1])
    expect((wrapper.vm as unknown as { model: number[] }).model).not.toBe(original)
  })
})

describe('WdCheckboxGroup.toggleAll 程序调用路径', () => {
  const BaseHost = {
    components,
    data: () => ({ model: [1] as Array<number | string | boolean> }),
    template: `
      <wd-checkbox-group ref="group" v-model="model">
        <wd-checkbox :name="1">一</wd-checkbox>
        <wd-checkbox :name="2">二</wd-checkbox>
        <wd-checkbox :name="3">三</wd-checkbox>
      </wd-checkbox-group>
    `
  }

  it('无参反转、布尔全选/全不选，事件载荷为数组', async () => {
    const wrapper = mount(BaseHost)
    await flush(6)
    await toggleAll(wrapper)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([2, 3])
    await toggleAll(wrapper, true)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1, 2, 3])
    await toggleAll(wrapper, false)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([])

    const group = groupOf(wrapper)
    const updates = group.emitted('update:modelValue') as unknown[][]
    expect(updates[updates.length - 1][0]).toEqual([])
    const changes = group.emitted('change') as Array<[{ value: unknown[] }]>
    expect(changes[changes.length - 1][0]).toEqual({ value: [] })
  })

  it('skipDisabled 读取子项 raw disabled，已禁用且原本选中会保留', async () => {
    const Host = {
      components,
      data: () => ({ model: [2] as Array<number | string | boolean> }),
      template: `
        <wd-checkbox-group ref="group" v-model="model">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2" disabled>二</wd-checkbox>
          <wd-checkbox :name="3">三</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(6)
    await toggleAll(wrapper, { checked: false, skipDisabled: true })
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([2])
    await toggleAll(wrapper, { checked: true, skipDisabled: true })
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1, 2, 3])
  })

  it('skipDisabled 不保留仅因组 min/max 派生的禁用项', async () => {
    const Host = {
      components,
      data: () => ({ model: [1] as Array<number | string | boolean> }),
      template: `
        <wd-checkbox-group ref="group" v-model="model" :min="5">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(6)
    await toggleAll(wrapper, { checked: false, skipDisabled: true })
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([])
  })

  it('不检查 min / max / readonly / 组 disabled，也不检查子项派生 disabled', async () => {
    const Host = {
      components,
      data: () => ({ model: [2] as Array<number | string | boolean> }),
      template: `
        <wd-checkbox-group ref="group" v-model="model" :min="5" :max="1" readonly disabled>
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
          <wd-checkbox :name="3">三</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(6)
    await toggleAll(wrapper, true)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1, 2, 3])
    await toggleAll(wrapper, false)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([])
  })

  it('不在注册集合中的 model 值会丢失；订单 = 子项顺序，允许重复 name', async () => {
    const Host = {
      components,
      data: () => ({ model: [99, 1] as Array<number | string | boolean> }),
      template: `
        <wd-checkbox-group ref="group" v-model="model">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="1">一（重复 name）</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(6)
    await toggleAll(wrapper, true)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1, 1, 2])
  })

  it('未注册值 + 取消选中后输出只包含子项顺序', async () => {
    const Host = {
      components,
      data: () => ({ model: [99, 2] as Array<number | string | boolean> }),
      template: `
        <wd-checkbox-group ref="group" v-model="model">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(6)
    await toggleAll(wrapper)
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1])
  })
})

describe('WdCheckboxGroup 诊断与生命周期', () => {
  it('重复 model 值 / 低于 min / 高于 max / 非法 type 输出错误', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mount(WdCheckboxGroup, { props: { modelValue: ['1', '1'] } })
    await flush(2)
    expect(spy.mock.calls.some((call) => String(call[0]).includes('includes same value'))).toBe(true)

    spy.mockClear()
    mount(WdCheckboxGroup, { props: { modelValue: [], min: 1 } })
    await flush(2)
    // eslint-disable-next-line quotes
    expect(spy.mock.calls.some((call) => String(call[0]).includes("can't be less than min"))).toBe(true)

    spy.mockClear()
    mount(WdCheckboxGroup, { props: { modelValue: [1, 2, 3], max: 2 } })
    await flush(2)
    // eslint-disable-next-line quotes
    expect(spy.mock.calls.some((call) => String(call[0]).includes("can't be large than max"))).toBe(true)

    spy.mockClear()
    const wrapper = mount(WdCheckboxGroup)
    await wrapper.setProps({ type: 'invalid' as never })
    await flush(2)
    expect(spy).toHaveBeenCalledWith('type must be one of circle,square,button,dot')
    spy.mockRestore()
  })

  it('min / max 为负数时抛出与旧版一致的错误', () => {
    // eslint-disable-next-line quotes
    expect(() => mount(WdCheckboxGroup, { props: { min: -1 } })).toThrow("min shouldn't be less than zero")
    // eslint-disable-next-line quotes
    expect(() => mount(WdCheckboxGroup, { props: { max: -1 } })).toThrow("max shouldn't be less than zero")
  })

  it('子项改名为已存在的 name 时告警，不去重也不改 model', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const Host = {
      components,
      data: () => ({ model: [1], second: 2 }),
      template: `
        <wd-checkbox-group v-model="model">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox :name="second">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    expect(spy).not.toHaveBeenCalled()
    await wrapper.setData({ second: 1 })
    await flush(4)
    // eslint-disable-next-line quotes
    expect(spy).toHaveBeenCalledWith("The checkbox's bound value: 1 has been used")
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([1])
    spy.mockRestore()
  })

  it('组内缺 name 告警；name=0 / false 合法不告警', async () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(WdCheckboxGroup, { slots: { default: () => null } })
    // 直接挂一个无 name 子项
    const MissingName = {
      components,
      template: '<wd-checkbox-group><wd-checkbox>无 name</wd-checkbox></wd-checkbox-group>'
    }
    mount(MissingName)
    await flush(4)
    expect(spy.mock.calls.some((call) => String(call[0]).includes('name must be set'))).toBe(true)

    spy.mockClear()
    const ValidName = {
      components,
      template: '<wd-checkbox-group><wd-checkbox :name="0">零</wd-checkbox><wd-checkbox :name="false">假</wd-checkbox></wd-checkbox-group>'
    }
    mount(ValidName)
    await flush(4)
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it('嵌套组就近隔离：内外同名 name 互不影响', async () => {
    const Host = {
      components,
      data: () => ({ outer: [1] as Array<number | string | boolean>, inner: ['a'] as string[] }),
      template: `
        <wd-checkbox-group v-model="outer">
          <wd-checkbox :name="1">外层一</wd-checkbox>
          <wd-checkbox :name="2">外层二</wd-checkbox>
          <wd-checkbox-group v-model="inner">
            <wd-checkbox name="a">内层 a</wd-checkbox>
            <wd-checkbox name="b">内层 b</wd-checkbox>
          </wd-checkbox-group>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(8)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes).toHaveLength(4)
    expect(boxes.map((box) => box.classes().includes('is-checked'))).toEqual([true, false, true, false])
    await boxes[3].trigger('click')
    expect((wrapper.vm as unknown as { inner: string[] }).inner).toEqual(['a', 'b'])
    expect((wrapper.vm as unknown as { outer: unknown[] }).outer).toEqual([1])
    await boxes[1].trigger('click')
    expect((wrapper.vm as unknown as { outer: unknown[] }).outer).toEqual([1, 2])
    expect((wrapper.vm as unknown as { inner: string[] }).inner).toEqual(['a', 'b'])
  })

  it('条件卸载与重新挂载：注销幂等，重新注册后可继续点击', async () => {
    const Host = {
      components,
      data: () => ({ model: [] as number[], show: true }),
      template: `
        <wd-checkbox-group v-model="model">
          <wd-checkbox :name="1">一</wd-checkbox>
          <wd-checkbox v-if="show" :name="2">二</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(6)
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(2)
    await wrapper.setData({ show: false })
    await flush(6)
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(1)
    await wrapper.setData({ show: true })
    await flush(6)
    const boxes = wrapper.findAllComponents(WdCheckbox)
    expect(boxes).toHaveLength(2)
    await boxes[1].trigger('click')
    expect((wrapper.vm as unknown as { model: unknown[] }).model).toEqual([2])
  })

  it('组卸载后再挂载不残留成员', async () => {
    const Host = {
      components,
      data: () => ({ model: [1], show: true }),
      template: `
        <view>
          <wd-checkbox-group v-if="show" ref="group" v-model="model">
            <wd-checkbox :name="1">一</wd-checkbox>
          </wd-checkbox-group>
        </view>
      `
    }
    const wrapper = mount(Host)
    await flush(6)
    await wrapper.setData({ show: false })
    await flush(6)
    expect(wrapper.findComponent(WdCheckboxGroup).exists()).toBe(false)
    await wrapper.setData({ show: true })
    await flush(6)
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(1)
  })

  it('组 size 与旧版一致：子项不消费组 size', async () => {
    const Host = {
      components,
      data: () => ({ model: [1] }),
      template: `
        <wd-checkbox-group v-model="model" size="large">
          <wd-checkbox :name="1">一</wd-checkbox>
        </wd-checkbox-group>
      `
    }
    const wrapper = mount(Host)
    await flush(4)
    expect(groupOf(wrapper).props('size')).toBe('large')
    expect(wrapper.findComponent(WdCheckbox).classes()).not.toContain('is-large')
  })
})

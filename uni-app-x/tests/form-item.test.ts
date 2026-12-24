import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { FormProbeCompact, FormProbeControl, FormProbeWrapper, StandaloneProbe } from './form-fixtures/harness'
import type { FormExpose, FormSchema } from '../uni_modules/wot-ui-x/components/wd-form/types'

enableAutoUnmount(afterEach)

const global = {
  components: { WdForm, WdFormItem, WdCell, WdInput, WdIcon, FormProbeControl, FormProbeWrapper, FormProbeCompact, StandaloneProbe }
}

async function flush(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

function cellOf(wrapper: ReturnType<typeof mount>) {
  const cell = wrapper.findComponent(WdCell)
  expect(cell.exists()).toBe(true)
  return cell
}

function errorTexts(wrapper: ReturnType<typeof mount>): string[] {
  return wrapper.findAll('.wd-form-item').map((item) => {
    const error = item.find('.wd-form-item__error-message')
    return error.exists() ? error.text() : ''
  })
}

function formVm(wrapper: ReturnType<typeof mount>): FormExpose {
  return wrapper.findComponent({ ref: 'form' }).vm as unknown as FormExpose
}

describe('FormItem 基本渲染与插槽', () => {
  it('根节点带 wd-form-item 类，customClass/customStyle 作用在根节点', () => {
    const wrapper = mount(WdFormItem, {
      props: { customClass: 'my-item', customStyle: 'margin-top: 2px;' },
      global
    })
    const item = wrapper.find('.wd-form-item')
    expect(item.exists()).toBe(true)
    expect(item.classes()).toContain('my-item')
    expect(item.attributes('style')).toContain('margin-top: 2px')
  })

  it('默认插槽渲染内容，title/label 插槽优先于同名 props', () => {
    const wrapper = mount(WdFormItem, {
      props: { title: '属性标题', label: '属性描述' },
      slots: {
        default: '<text class="custom-slot">自定义内容</text>',
        title: '<text class="custom-title">插槽标题</text>',
        label: '<text class="custom-label">插槽描述</text>'
      },
      global
    })
    expect(wrapper.find('.custom-slot').text()).toBe('自定义内容')
    expect(wrapper.find('.custom-title').text()).toBe('插槽标题')
    expect(wrapper.find('.custom-label').text()).toBe('插槽描述')
    expect(wrapper.text()).not.toContain('属性标题')
    expect(wrapper.text()).not.toContain('属性描述')
  })

  it('value 渲染取值，不显示 placeholder', () => {
    const wrapper = mount(WdFormItem, { props: { value: '张三', placeholder: '请输入姓名' }, global })
    expect(wrapper.find('.wd-form-item__value').text()).toBe('张三')
    expect(wrapper.find('.wd-form-item__placeholder').exists()).toBe(false)
  })

  it('value 为 ""/undefined/null 时显示 placeholder', () => {
    for (const value of ['', undefined, null]) {
      const wrapper = mount(WdFormItem, { props: { value: value as string, placeholder: '请输入内容' }, global })
      expect(wrapper.find('.wd-form-item__placeholder').text()).toBe('请输入内容')
    }
  })

  it('value 为数字 0 时显示 0，不显示 placeholder', () => {
    const wrapper = mount(WdFormItem, { props: { value: 0, placeholder: '请输入数字' }, global })
    expect(wrapper.find('.wd-form-item__placeholder').exists()).toBe(false)
    expect(wrapper.find('.wd-form-item__value').text()).toBe('0')
  })

  it('label prop 透传给 Cell', () => {
    const wrapper = mount(WdFormItem, { props: { title: '姓名', label: '请输入真实姓名' }, global })
    expect(cellOf(wrapper).props('label')).toBe('请输入真实姓名')
  })
})

describe('FormItem 配置继承与显式覆盖', () => {
  it('没有 Form 时使用旧版回退值', () => {
    const wrapper = mount(WdFormItem, { global })
    const cell = cellOf(wrapper)
    expect(cell.props('titleWidth')).toBe('98px')
    expect(cell.props('layout')).toBe('horizontal')
    expect(cell.props('valueAlign')).toBe('left')
    expect(cell.props('asteriskPosition')).toBe('start')
    expect(cell.props('border')).toBe(false)
    expect(cell.props('center')).toBeUndefined()
    // x Cell 的 ellipsis 默认 false（无 undefined 语义），FormItem 未设置时按未启用处理。
    expect(cell.props('ellipsis')).toBe(false)
  })

  it('Form 配置被继承', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form
          :model="model"
          title-width="120"
          layout="vertical"
          value-align="right"
          asterisk-position="end"
          center
          size="large"
          ellipsis
        >
          <wd-form-item title="姓名" />
        </wd-form>
      `,
      data() {
        return { model: {} }
      }
    })
    await flush()
    const cell = cellOf(wrapper.findComponent(WdFormItem))
    expect(cell.props('titleWidth')).toBe('120')
    expect(cell.props('layout')).toBe('vertical')
    expect(cell.props('valueAlign')).toBe('right')
    expect(cell.props('asteriskPosition')).toBe('end')
    expect(cell.props('center')).toBe(true)
    expect(cell.props('size')).toBe('large')
    expect(cell.props('ellipsis')).toBe(true)
  })

  it('FormItem 显式值优先于 Form，显式 false 也会覆盖', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" title-width="120" layout="vertical" value-align="right" center :ellipsis="true">
          <wd-form-item title="姓名" title-width="80" layout="horizontal" value-align="center" :center="false" :ellipsis="false" />
        </wd-form>
      `,
      data() {
        return { model: {} }
      }
    })
    await flush()
    const cell = cellOf(wrapper.findComponent(WdFormItem))
    expect(cell.props('titleWidth')).toBe('80')
    expect(cell.props('layout')).toBe('horizontal')
    expect(cell.props('valueAlign')).toBe('center')
    expect(cell.props('center')).toBe(false)
    expect(cell.props('ellipsis')).toBe(false)
  })

  it('Form.titleWidth 为 0 时回落到 98px，FormItem 显式 0 会保留', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :title-width="0">
          <wd-form-item title="继承" />
          <wd-form-item title="显式 0" :title-width="0" />
        </wd-form>
      `,
      data() {
        return { model: {} }
      }
    })
    await flush()
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells[0].props('titleWidth')).toBe('98px')
    expect(cells[1].props('titleWidth')).toBe(0)
  })
})

describe('FormItem 边框继承', () => {
  function mountBorder(border: boolean | undefined, itemBorders: Array<boolean | undefined> = []) {
    const attrs = itemBorders.map((value, index) =>
      value === undefined ? `<wd-form-item title="项 ${index}" />` : `<wd-form-item title="项 ${index}" :border="${value}" />`
    )
    return mount({
      components: global.components,
      template: `
        <wd-form :model="model" :border="border">
          ${attrs.join('')}
        </wd-form>
      `,
      data() {
        return { model: {}, border }
      }
    })
  }

  it('Form.border 未开启时所有表单项都没有边框', async () => {
    const wrapper = mountBorder(false, [undefined, undefined])
    await flush()
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells.map((cell) => cell.props('border'))).toEqual([false, false])
  })

  it('Form.border 开启时首项不画线，后续项画线', async () => {
    const wrapper = mountBorder(true, [undefined, undefined, undefined])
    await flush()
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells.map((cell) => cell.props('border'))).toEqual([false, true, true])
  })

  it('表单项显式 border 覆盖继承：显式 false 隐藏、显式 true 即使首项也画线', async () => {
    const wrapper = mountBorder(true, [true, false, undefined])
    await flush()
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells.map((cell) => cell.props('border'))).toEqual([true, false, true])
  })

  it('删除首项后，新的首个可见表单项不再画线', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" border>
          <wd-form-item v-for="(item, index) in items" :key="item" :title="item" />
        </wd-form>
      `,
      data() {
        return { model: {}, items: ['a', 'b', 'c'] }
      }
    })
    await flush()
    expect(wrapper.findAllComponents(WdCell).map((cell) => cell.props('border'))).toEqual([false, true, true])
    ;(wrapper.vm as unknown as { items: string[] }).items = ['b', 'c']
    await flush(14)
    expect(wrapper.findAllComponents(WdCell).map((cell) => cell.props('border'))).toEqual([false, true])
  })
})

describe('FormItem 必填语义', () => {
  it('required=true 直接生效', () => {
    const wrapper = mount(WdFormItem, { props: { required: true, title: '必填' }, global })
    expect(cellOf(wrapper).props('required')).toBe(true)
  })

  it('未传 required 时由 schema.isRequired 推导', async () => {
    const schema: FormSchema = { validate: () => [], isRequired: (path) => path === 'name' }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
          <wd-form-item title="备注" prop="remark" />
        </wd-form>
      `,
      data() {
        return { model: { name: '', remark: '' }, schema }
      }
    })
    await flush()
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells[0].props('required')).toBe(true)
    expect(cells[1].props('required')).toBe(false)
  })

  it('required=false 不会阻止 schema.isRequired（旧版真实语义）', async () => {
    const schema: FormSchema = { validate: () => [], isRequired: () => true }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" :required="false" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    expect(cellOf(wrapper.findComponent(WdFormItem)).props('required')).toBe(true)
  })

  it('没有 schema 且未传 required 时不展示星号', () => {
    const wrapper = mount(WdFormItem, { props: { title: '姓名' }, global })
    expect(cellOf(wrapper).props('required')).toBe(false)
  })
})

describe('FormItem 禁用与点击', () => {
  it('clickable 时点击发出 click，且没有禁用类', async () => {
    const wrapper = mount(WdFormItem, { props: { clickable: true }, global })
    expect(wrapper.find('.wd-form-item').classes()).not.toContain('is-disabled')
    // click 由 Cell 根节点发出，FormItem 再向调用方转出（无 payload）。
    await wrapper.find('.wd-cell').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('Form.disabled 阻止点击与链接反馈', async () => {
    const onClick = vi.fn()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" disabled>
          <wd-form-item title="选择日期" is-link clickable value="2026-07-07" @click="onClick" />
        </wd-form>
      `,
      data() {
        return { model: {}, onClick }
      }
    })
    await flush()
    const item = wrapper.findComponent(WdFormItem)
    expect(item.find('.wd-form-item').classes()).toContain('is-disabled')
    expect(item.find('.wd-cell').classes()).not.toContain('is-border')
    expect(wrapper.find('.wd-cell__arrow').exists()).toBe(false)
    await item.find('.wd-cell').trigger('click')
    expect(onClick).not.toHaveBeenCalled()
  })

  it('FormItem disabled=false 覆盖 Form.disabled 的点击拦截', async () => {
    const onClick = vi.fn()
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" disabled>
          <wd-form-item title="选择日期" is-link clickable :disabled="false" value="2026-07-07" @click="onClick" />
        </wd-form>
      `,
      data() {
        return { model: {}, onClick }
      }
    })
    await flush()
    const item = wrapper.findComponent(WdFormItem)
    expect(item.find('.wd-form-item').classes()).not.toContain('is-disabled')
    expect(wrapper.find('.wd-cell__arrow').exists()).toBe(true)
    await item.find('.wd-cell').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('FormItem disabled=true 单独阻止点击', async () => {
    const onClick = vi.fn()
    const wrapper = mount(WdFormItem, { props: { clickable: true, disabled: true, onClick }, global })
    await wrapper.find('.wd-cell').trigger('click')
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('helper 禁用矩阵（探针证明 hook，不代表真实控件已接线）', () => {
  interface MatrixCase {
    form?: boolean
    item?: boolean
    control?: boolean
    expected: string
  }

  const matrix: MatrixCase[] = [
    { form: false, item: undefined, control: undefined, expected: 'false' },
    { form: true, item: undefined, control: undefined, expected: 'true' },
    { form: true, item: false, control: undefined, expected: 'false' },
    { form: true, item: false, control: false, expected: 'false' },
    { form: true, item: false, control: true, expected: 'true' },
    { form: true, item: true, control: undefined, expected: 'true' },
    { form: true, item: true, control: false, expected: 'true' },
    { form: false, item: true, control: undefined, expected: 'true' },
    { form: false, item: undefined, control: true, expected: 'true' },
    { form: true, item: undefined, control: false, expected: 'true' }
  ]

  it.each(matrix)('form=$form item=$item control=$control → $expected', async (testCase) => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :disabled="formDisabled">
          <wd-form-item title="探针" :disabled="itemDisabled">
            <form-probe-control :disabled="controlDisabled" />
          </wd-form-item>
        </wd-form>
      `,
      data() {
        return {
          model: {},
          formDisabled: testCase.form ?? false,
          itemDisabled: testCase.item,
          controlDisabled: testCase.control
        }
      }
    })
    await flush()
    expect(wrapper.find('.probe-control').attributes('data-disabled')).toBe(testCase.expected)
  })

  it('helper 可穿过普通包装组件读取同一个 FormItem', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" disabled>
          <wd-form-item title="探针" :disabled="false">
            <form-probe-wrapper />
          </wd-form-item>
        </wd-form>
      `,
      data() {
        return { model: {} }
      }
    })
    await flush()
    expect(wrapper.find('.probe-wrapped').attributes('data-disabled')).toBe('false')
  })

  it('自动 compact 判定：FormItem 内为 true，独立使用为 false', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model">
          <wd-form-item title="探针">
            <form-probe-compact />
          </wd-form-item>
        </wd-form>
      `,
      data() {
        return { model: {} }
      }
    })
    await flush()
    expect(wrapper.find('.probe-compact').attributes('data-in-form-item')).toBe('true')
    const standalone = mount(FormProbeCompact, { global })
    expect(standalone.find('.probe-compact').attributes('data-in-form-item')).toBe('false')
  })

  it('没有 Form/FormItem 时 helper 返回未禁用且触发时机为空', () => {
    const wrapper = mount(StandaloneProbe, { global })
    expect(wrapper.find('.standalone-probe').attributes('data-change')).toBe('false')
    expect(wrapper.find('.standalone-probe').attributes('data-blur')).toBe('false')
  })
})

describe('FormItem 校验错误文案对齐', () => {
  it.each(['left', 'center', 'right'] as const)('显式 valueAlign=%s 同步到实际错误 text，不改变 Cell 布局', async (align) => {
    const schema: FormSchema = { validate: () => [{ path: ['name'], message: '姓名必填' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" :value-align="align">
            <wd-input v-model="model.name" />
          </wd-form-item>
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema, align }
      }
    })
    await flush()
    const item = wrapper.get('.wd-form-item')
    const value = item.get('.wd-cell__value')
    const cellLayout = item.get('.wd-cell__wrapper').attributes('style')
    const valueStyle = value.attributes('style')
    const control = item.get('.wd-input').element
    expect(item.find('.wd-form-item__error-text').exists()).toBe(false)

    await formVm(wrapper).validate()
    await flush()
    const error = item.get('.wd-form-item__error-text')
    expect(error.text()).toBe('姓名必填')
    expect(error.attributes('style')).toContain(`text-align: ${align}`)
    expect(error.attributes('style')).toContain('width: 100%')
    expect(item.get('.wd-cell__value').attributes('style')).toBe(valueStyle)
    expect(item.get('.wd-cell__wrapper').attributes('style')).toBe(cellLayout)
    expect(item.get('.wd-input').element).toBe(control)
    expect(error.element.parentElement?.previousElementSibling).toBe(control)
  })

  it('继承 Form 对齐配置，响应父级变更，显式配置覆盖父级，默认左对齐', async () => {
    const schema: FormSchema = { validate: () => [{ path: ['name'], message: '姓名必填' }] }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" :value-align="align" :layout="layout">
          <wd-form-item title="继承" prop="name" />
          <wd-form-item title="覆盖" prop="name" value-align="left" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema, align: undefined as 'center' | 'right' | undefined, layout: 'horizontal' }
      }
    })
    await flush()
    await formVm(wrapper).validate()
    await flush()
    const errorStyles = () => wrapper.findAll('.wd-form-item__error-text').map((error) => error.attributes('style'))
    expect(errorStyles()).toHaveLength(2)
    expect(errorStyles()[0]).toContain('text-align: left')
    expect(errorStyles()[1]).toContain('text-align: left')
    ;(wrapper.vm as unknown as { align?: 'center' | 'right' }).align = 'center'
    await flush()
    expect(errorStyles()[0]).toContain('text-align: center')
    expect(errorStyles()[1]).toContain('text-align: left')
    ;(wrapper.vm as unknown as { align?: 'center' | 'right' }).align = 'right'
    await flush()
    expect(errorStyles()[0]).toContain('text-align: right')
    expect(errorStyles()[1]).toContain('text-align: left')
    // Cell 的纵向布局固定左对齐，错误文案也遵循既有布局语义。
    ;(wrapper.vm as unknown as { layout: string }).layout = 'vertical'
    await flush()
    expect(errorStyles()[0]).toContain('text-align: left')
    expect(errorStyles()[1]).toContain('text-align: left')
  })
})

describe('FormItem 校验触发时机', () => {
  const schema: FormSchema = {
    validate: () => [{ path: ['name'], message: '姓名必填' }]
  }

  it('默认 submit：model 变化不自动校验', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :schema="schema">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
  })

  it('Form validate-trigger=change：model 变化自动校验并展示错误', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :schema="schema" validate-trigger="change">
          <wd-form-item title="姓名" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填'])
  })

  it('FormItem 的 validate-trigger 覆盖 Form 设置', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :schema="schema" validate-trigger="submit">
          <wd-form-item title="变更字段" prop="name" validate-trigger="change" />
          <wd-form-item title="提交字段" prop="name" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填', '姓名必填'])
  })

  it('空数组关闭自动触发，显式 validate 仍生效', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" validate-trigger="change">
          <wd-form-item title="姓名" prop="name" :validate-trigger="[]" />
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
    await formVm(wrapper).validate()
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填'])
  })

  it('blur 时机不响应 model 变化，探针的显式 blur 入口才触发', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" validate-trigger="blur">
          <wd-form-item title="姓名" prop="name">
            <form-probe-control />
          </wd-form-item>
        </wd-form>
      `,
      data() {
        return { model: { name: '' }, schema }
      }
    })
    await flush()
    const probe = wrapper.find('.probe-control')
    expect(probe.attributes('data-change')).toBe('false')
    expect(probe.attributes('data-blur')).toBe('true')
    ;(wrapper.vm as unknown as { model: { name: string } }).model.name = 'wot'
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
    await wrapper.find('.probe-blur').trigger('click')
    await flush()
    expect(errorTexts(wrapper)).toEqual(['姓名必填'])
  })

  it('未设置 prop 的探针调用 blur 安全无操作', async () => {
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :schema="schema" validate-trigger="blur">
          <wd-form-item title="无 prop">
            <form-probe-control />
          </wd-form-item>
        </wd-form>
      `,
      data() {
        return { model: {}, schema }
      }
    })
    await flush()
    expect(wrapper.find('.probe-control').attributes('data-prop')).toBe('')
    await wrapper.find('.probe-blur').trigger('click')
    await flush()
    expect(errorTexts(wrapper)).toEqual([''])
  })

  it('change 触发按点路径深监听嵌套字段与数组下标', async () => {
    const deepSchema: FormSchema = {
      validate: () => [
        { path: ['user', 'name'], message: '用户名必填' },
        { path: ['phones', 0, 'value'], message: '号码必填' }
      ]
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form :model="model" :schema="deepSchema" validate-trigger="change" :reset-on-change="false">
          <wd-form-item title="用户名" prop="user.name" />
          <wd-form-item title="号码" prop="phones.0.value" />
        </wd-form>
      `,
      data() {
        return { model: { user: { name: '' }, phones: [{ value: '' }] }, deepSchema }
      }
    })
    await flush()
    ;(wrapper.vm as unknown as { model: { user: { name: string } } }).model.user.name = 'wot'
    await flush()
    expect(errorTexts(wrapper)).toEqual(['用户名必填', ''])
    ;(wrapper.vm as unknown as { model: { phones: Array<{ value: string }> } }).model.phones[0].value = '001'
    await flush()
    expect(errorTexts(wrapper)).toEqual(['用户名必填', '号码必填'])
  })
})

describe('FormItem 相对旧版的能力差异', () => {
  it('不声明 iconPrefix / cssIcon（x Icon 与 Cell 无对应能力，不做无效透传）', () => {
    const props = (WdFormItem as unknown as { props: Record<string, unknown> }).props
    expect('iconPrefix' in props).toBe(false)
    expect('cssIcon' in props).toBe(false)
  })

  it('prefixIcon / iconSize 仍然透传给 Cell', () => {
    const wrapper = mount(WdFormItem, { props: { prefixIcon: 'settings', iconSize: 18 }, global })
    const cell = cellOf(wrapper)
    expect(cell.props('prefixIcon')).toBe('settings')
    expect(cell.props('iconSize')).toBe(18)
  })
})

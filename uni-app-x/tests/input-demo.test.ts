import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import InputPage from '../pages/input/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

const EXPECTED_GROUPS = ['组件类型', '组件状态', '组件变体', '内容形态', '组件样式', '特殊用法', 'uni-app x 扩展与验证']
const EXPECTED_ITEMS = [
  '基本使用',
  '数字类型',
  '禁用状态',
  '只读状态',
  '错误状态',
  '清空按钮',
  '有值且聚焦时展示清空按钮',
  '点击清除按钮时不自动聚焦',
  '密码框',
  '设置前后Icon',
  '后缀插槽',
  '字数限制',
  '紧凑布局',
  '结合表单使用',
  '受控值与焦点',
  '中文组合输入',
  'Unicode 初始化与外部赋值'
]

function mountPage() {
  return mount(InputPage, { global: pageGlobal })
}

function inputs(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAllComponents(WdInput)
}

describe('Input Demo 页面结构与初始状态（仅逻辑与 DOM，不证明原生渲染/路由）', () => {
  it('分组与条目顺序逐项对齐旧 uni-app/src/subPages/input/Index.vue，并追加平台诊断组', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(EXPECTED_GROUPS)
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual(EXPECTED_ITEMS)
    expect(inputs(wrapper)).toHaveLength(25)
  })

  it('旧完整 Demo 的初值逐项保持，含禁用/只读与表单密码初值', async () => {
    const wrapper = mountPage()
    await flush()
    const list = inputs(wrapper)
    expect(list.slice(0, 13).map((item) => item.props('modelValue'))).toEqual([
      '',
      '',
      '这是禁用状态',
      '这是只读状态',
      '123456',
      '支持清空',
      '',
      '',
      'password',
      '',
      '',
      '1234',
      ''
    ])
    expect(list.slice(13, 21).map((item) => item.props('modelValue'))).toEqual(['', '该输入框禁用', '12345678', '', '', '', '', ''])
  })

  it('旧示例的 props 映射保持：类型、状态、清空、图标、字数与价格 compact', () => {
    const list = inputs(mountPage())
    expect(list[0].props('type')).toBe('text')
    expect(list[1].props('type')).toBe('number')
    expect(list[2].props('disabled')).toBe(true)
    expect(list[3].props('readonly')).toBe(true)
    expect(list[4].props('error')).toBe(true)
    expect(list[5].props('clearable')).toBe(true)
    expect(list[6].props('clearTrigger')).toBe('focus')
    expect(list[7].props('focusWhenClear')).toBe(false)
    expect(list[8].props('showPassword')).toBe(true)
    expect(list[9].props('prefixIcon')).toBe('sound')
    expect(list[9].props('suffixIcon')).toBe('send')
    expect(list[11].props('maxlength')).toBe(20)
    expect(list[11].props('showWordLimit')).toBe(true)
    expect(list[12].props('compact')).toBe(true)
    expect(list[12].props('customStyle')).toBe('width:70px;')
  })

  it('真实 Form/FormItem 绑定旧八行、98px 标题宽度、必填标记与显式 compact', () => {
    const wrapper = mountPage()
    const form = wrapper.findComponent(WdForm)
    expect(form.exists()).toBe(true)
    expect(form.props('border')).toBe(true)
    expect(form.props('titleWidth')).toBe('98px')
    expect(form.props('model')).toEqual({
      basic: '',
      disabled: '该输入框禁用',
      password: '12345678',
      error: '',
      required: '',
      limit: '',
      icon: '',
      slot: ''
    })
    const items = wrapper.findAllComponents(WdFormItem)
    expect(items).toHaveLength(8)
    expect(items.map((item) => item.props('title'))).toEqual(['基础用法', '禁用', '清除密码', '错误状态', '必填', '字数限制', '图标', '自定义插槽'])
    expect(items.map((item) => item.props('prop'))).toEqual(['basic', 'disabled', 'password', 'error', 'required', 'limit', 'icon', 'slot'])
    expect(items[6].props('prefixIcon')).toBe('sound')
    expect(items[7].props('center')).toBe(true)
    expect(wrapper.findAll('.wd-cell__required')).toHaveLength(1)
    expect(wrapper.get('.wd-cell__required').text()).toBe('*')
    expect(wrapper.get<HTMLElement>('.wd-cell__left').element.style.minWidth).toBe('98px')
    expect(wrapper.get<HTMLElement>('.wd-cell__left').element.style.maxWidth).toBe('98px')
    expect(
      inputs(wrapper)
        .slice(13, 21)
        .every((item) => item.props('compact') === true)
    ).toBe(true)
    expect(wrapper.text()).not.toContain('Form / FormItem 尚未迁移')
  })

  it('表单输入真实回写 Form.model，禁用行保持原生禁用且可 copy 清空行仍可输入', async () => {
    const wrapper = mountPage()
    await flush()
    const list = inputs(wrapper)
    const form = wrapper.findComponent(WdForm)

    await list[13].get('input').trigger('input', { detail: { value: '表单基础', cursor: 4 } })
    await flush()
    expect(list[13].props('modelValue')).toBe('表单基础')
    expect(form.props('model')).toMatchObject({ basic: '表单基础' })
    expect((form.props('model') as Record<string, string>).disabled).toBe('该输入框禁用')

    expect(list[14].get('input').element.disabled).toBe(true)
    await list[14].get('input').trigger('input', { detail: { value: '被禁用', cursor: 3 } })
    await flush()
    expect(list[14].props('modelValue')).toBe('该输入框禁用')

    await list[15].get('input').trigger('input', { detail: { value: '新密码', cursor: 3 } })
    await flush()
    expect(list[15].props('modelValue')).toBe('新密码')
    expect(form.props('model')).toMatchObject({ password: '新密码' })

    await list[15].get('.wd-input__clear').trigger('click')
    await flush()
    expect(list[15].props('modelValue')).toBe('')
    expect(form.props('model')).toMatchObject({ password: '' })
  })

  it('平台验证组：外部赋值与请求焦点保持原有诊断交互', async () => {
    const wrapper = mountPage()
    await flush()
    const probe = inputs(wrapper)[21]
    await probe.get('input').trigger('input', { detail: { value: '输入一次', cursor: 4 } })
    await flush()
    expect(wrapper.text()).toContain('input=1')

    const external = wrapper.findAllComponents(WdButton).find((item) => item.text() === '外部赋值')
    expect(external).toBeTruthy()
    await external!.get('.wd-button__native').trigger('click')
    await flush()
    expect(probe.props('modelValue')).toBe('外部更新')
    expect(probe.get('input').element.value).toBe('外部更新')
    expect(wrapper.text()).toContain('input=1')

    const focusButton = wrapper.findAllComponents(WdButton).find((item) => item.text() === '请求焦点')
    await focusButton!.get('.wd-button__native').trigger('click')
    await flush()
    expect(probe.props('focus')).toBe(true)
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import TextareaPage from '../pages/textarea/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdTextarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'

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

const EXPECTED_GROUPS = ['组件类型', '组件状态', '组件变体', '组件样式', '特殊样式', 'uni-app x 扩展与验证']
const EXPECTED_ITEMS = [
  '基本使用',
  '只读',
  '禁用',
  '清空按钮 和 字数限制',
  '有值且聚焦时展示清空按钮',
  '点击清除按钮时不自动聚焦',
  '高度自适应',
  '紧凑布局',
  '结合表单使用',
  '受控值、焦点与事件计数',
  '光标位置与自动增高'
]

function mountPage() {
  return mount(TextareaPage, { global: pageGlobal })
}

function textareas(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAllComponents(WdTextarea)
}

describe('Textarea Demo 页面结构（仅逻辑与 DOM，不证明原生渲染/路由）', () => {
  it('分组与条目顺序逐项对齐旧 uni-app/src/subPages/textarea/Index.vue，并追加平台诊断组', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(EXPECTED_GROUPS)
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual(EXPECTED_ITEMS)
    expect(textareas(wrapper)).toHaveLength(17)
  })

  it('旧完整 Demo 的初值逐项保持', async () => {
    const wrapper = mountPage()
    await flush()
    const list = textareas(wrapper)
    expect(list[0].props('modelValue')).toBe('')
    expect(list[1].props('modelValue')).toBe('只读只读只度')
    expect(list[2].props('modelValue')).toBe('禁用禁用禁用')
    expect(list[3].props('modelValue')).toBe('支持清空和字数限制的文本域')
    expect(list[4].props('modelValue')).toBe('')
    expect(list[5].props('modelValue')).toBe('')
    expect(list[6].props('modelValue')).toBe('输入文字后，输入框高度跟随字数多少变化')
    expect(list[7].props('modelValue')).toBe('')
    expect(list[8].props('modelValue')).toBe('')
    expect(list[9].props('modelValue')).toBe('该输入框禁用')
    expect(list[10].props('modelValue')).toBe('')
    expect(list[11].props('modelValue')).toBe('')
    expect(list[12].props('modelValue')).toBe('')
    expect(list[13].props('modelValue')).toBe('')
    expect(list[14].props('modelValue')).toBe('只读只读只度')
    expect(list[15].props('modelValue')).toBe('')
    expect(list[16].props('modelValue')).toBe('')
  })

  it('旧示例的 props 映射保持：字数限制、focus 清空、按钮时机、autoHeight、compact、只读/禁用', () => {
    const list = textareas(mountPage())
    expect(list.filter((item) => item.props('maxlength') === 120)).toHaveLength(3)
    expect(list.filter((item) => item.props('maxlength') === 240)).toHaveLength(2)
    expect(list.filter((item) => item.props('maxlength') === 40)).toHaveLength(1)
    expect(list[4].props('clearTrigger')).toBe('focus')
    expect(list[5].props('focusWhenClear')).toBe(false)
    expect(list.filter((item) => item.props('autoHeight') === true)).toHaveLength(3)
    expect(list.filter((item) => item.props('compact') === true)).toHaveLength(8)
    expect(list.filter((item) => item.props('readonly') === true)).toHaveLength(2)
    expect(list.filter((item) => item.props('disabled') === true)).toHaveLength(2)
    expect(list.filter((item) => item.props('showWordLimit') === true)).toHaveLength(6)
    expect(list[0].props('placeholder')).toBe('请填写评价')
    expect(list[7].props('placeholder')).toBe('请填写评价')
  })

  it('结合表单使用：真实 Form/FormItem 保留七行、98px 标题宽度、必填标记与显式 compact', () => {
    const wrapper = mountPage()
    const form = wrapper.findComponent(WdForm)
    expect(form.exists()).toBe(true)
    expect(form.props('border')).toBe(true)
    expect(form.props('titleWidth')).toBe('98px')
    expect(form.props('model')).toEqual({
      basic: '',
      disabled: '该输入框禁用',
      clearable: '',
      autoHeight: '',
      limit: '',
      required: '',
      readonly: '只读只读只度'
    })
    const items = wrapper.findAllComponents(WdFormItem)
    expect(items).toHaveLength(7)
    expect(items.map((item) => item.props('title'))).toEqual(['基础用法', '禁用', '清空按钮', '高度自适应', '字数限制', '必填', '只读'])
    expect(items.map((item) => item.props('prop'))).toEqual(['basic', 'disabled', 'clearable', 'autoHeight', 'limit', 'required', 'readonly'])
    expect(wrapper.findAll('.wd-cell__required')).toHaveLength(1)
    expect(wrapper.get('.wd-cell__required').text()).toBe('*')
    expect(wrapper.get<HTMLElement>('.wd-cell__left').element.style.minWidth).toBe('98px')
    expect(wrapper.get<HTMLElement>('.wd-cell__left').element.style.maxWidth).toBe('98px')
    expect(wrapper.text()).not.toContain('Form / FormItem 尚未迁移')
  })

  it('字数统计与旧版一致：13/120，且只读/禁用示例不显示计数', () => {
    const wrapper = mountPage()
    const list = textareas(wrapper)
    expect(list[3].get('.wd-textarea__count').text()).toBe('13/120')
    expect(list[1].find('.wd-textarea__count').exists()).toBe(false)
    expect(list[2].find('.wd-textarea__count').exists()).toBe(false)
  })

  it('基础示例与表单组合示例均可输入并回写页面状态', async () => {
    const wrapper = mountPage()
    await flush()
    const list = textareas(wrapper)
    await list[0].get('textarea').trigger('input', { detail: { value: '页面输入', cursor: 4 } })
    await flush()
    expect(list[0].props('modelValue')).toBe('页面输入')
    expect(list[0].get('textarea').element.value).toBe('页面输入')

    await list[8].get('textarea').trigger('input', { detail: { value: '表单基础', cursor: 4 } })
    await flush()
    expect(list[8].props('modelValue')).toBe('表单基础')
    expect(wrapper.findComponent(WdForm).props('model')).toMatchObject({ basic: '表单基础' })
  })

  it('表单组合的清空按钮与只读/禁用行为保持', async () => {
    const wrapper = mountPage()
    await flush()
    const list = textareas(wrapper)
    await list[10].get('textarea').trigger('input', { detail: { value: '待清空', cursor: 3 } })
    await flush()
    expect(list[10].props('modelValue')).toBe('待清空')
    await list[10].get('.wd-textarea__clear').trigger('click')
    await flush()
    expect(list[10].props('modelValue')).toBe('')
    expect(list[10].get('textarea').element.value).toBe('')

    expect(list[9].get('textarea').element.disabled).toBe(true)
    expect(list[14].get('textarea').element.disabled).toBe(true)
  })

  it('平台验证组：外部赋值生效且 input 计数递增', async () => {
    const wrapper = mountPage()
    await flush()
    const probe = textareas(wrapper)[15]
    await probe.get('textarea').trigger('input', { detail: { value: '输入一次', cursor: 4 } })
    await flush()
    expect(wrapper.text()).toContain('input=1')

    const external = wrapper.findAllComponents(WdButton).find((item) => item.text() === '外部赋值')
    expect(external).toBeTruthy()
    // 原生交互由 wd-button 内的叶子 button 承接。
    await external!.get('.wd-button__native').trigger('click')
    await flush()
    expect(probe.props('modelValue')).toBe('外部更新')
    expect(probe.get('textarea').element.value).toBe('外部更新')
    // 外部赋值不增加原生 input 计数。
    expect(wrapper.text()).toContain('input=1')
  })

  it('平台验证组：请求焦点先复位再置真，cursor=0 示例保留显式光标', async () => {
    const wrapper = mountPage()
    await flush()
    const probe = textareas(wrapper)[15]
    const focusButton = wrapper.findAllComponents(WdButton).find((item) => item.text() === '请求焦点')
    await focusButton!.get('.wd-button__native').trigger('click')
    await flush()
    expect(probe.props('focus')).toBe(true)
    expect(textareas(wrapper)[16].props('cursor')).toBe(0)
    expect(textareas(wrapper)[16].props('autoHeight')).toBe(true)
  })
})

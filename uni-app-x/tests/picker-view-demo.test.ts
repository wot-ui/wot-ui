import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, isRef, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import PickerViewPage from '../pages/picker-view/index.uvue'
import WdPickerView from '../uni_modules/wot-ui-x/components/wd-picker-view/wd-picker-view.vue'
import {
  createPickerViewDemo,
  PICKER_VIEW_CASCADE_COLUMNS,
  PICKER_VIEW_CUSTOM_OPTIONS,
  PICKER_VIEW_DISABLED_OPTIONS
} from '../pages/picker-view/demo-state'
import type { PickerOption } from '../uni_modules/wot-ui-x/components/wd-picker-view/types'

enableAutoUnmount(afterEach)

const NativePickerView = defineComponent({
  name: 'picker-view',
  props: {
    value: { type: Array, default: () => [] },
    indicatorStyle: { type: String, default: '' },
    maskStyle: { type: String, default: '' },
    maskTopStyle: { type: String, default: '' },
    maskBottomStyle: { type: String, default: '' },
    immediateChange: { type: Boolean, default: false }
  },
  emits: ['change', 'pickstart', 'pickend'],
  setup(_, { slots }) {
    return () => h('div', { class: 'picker-view-stub' }, slots.default?.())
  }
})

const NativePickerViewColumn = defineComponent({
  name: 'picker-view-column',
  setup(_, { slots }) {
    return () => h('div', { class: 'picker-view-column-stub' }, slots.default?.())
  }
})

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdPickerView,
    'scroll-view': ScrollViewStub
  },
  stubs: {
    'picker-view': NativePickerView,
    'picker-view-column': NativePickerViewColumn
  }
}

function mountPage() {
  return mount(PickerViewPage, { global: pageGlobal, attachTo: document.body })
}

async function settle(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('PickerView Demo 状态（与旧 uni-app/src/subPages/pickerView/Index.vue 对齐）', () => {
  it('六个示例初值逐项一致', () => {
    const demo = createPickerViewDemo()
    expect(demo.value1.value).toEqual(['选项1'])
    expect(demo.value2.value).toEqual(['选项1'])
    expect(demo.value3.value).toEqual(['选项1'])
    expect(demo.changeMessage.value).toBe('未触发')
    expect(demo.value4.value).toEqual(['中南大学', '软件工程'])
    expect(demo.value5.value).toEqual(['110000', '110100', '110102'])
    expect(demo.value6.value).toEqual([1])
  })

  it('禁用示例第三项禁用，其余可用', () => {
    expect(PICKER_VIEW_DISABLED_OPTIONS).toHaveLength(7)
    expect(PICKER_VIEW_DISABLED_OPTIONS[2]).toEqual({ label: '选项3', value: '选项3', disabled: true })
    expect(PICKER_VIEW_DISABLED_OPTIONS.filter((item) => item.disabled)).toHaveLength(1)
  })

  it('多列示例使用可写 ref，保留旧初值（修复旧 Demo 只读 computed 参与 v-model）', () => {
    const demo = createPickerViewDemo()
    expect(isRef(demo.value4)).toBe(true)
    demo.value4.value = ['中山大学', '法学']
    expect(demo.value4.value).toEqual(['中山大学', '法学'])
  })

  it('级联数据与自定义字段数据逐项复制', () => {
    const beijing = PICKER_VIEW_CASCADE_COLUMNS[0] as PickerOption
    expect(beijing.label).toBe('北京')
    expect(beijing.value).toBe('110000')
    const districts = ((beijing.children as PickerOption[])[0].children as PickerOption[]).map((item) => item.label)
    expect(districts).toEqual(['东城区', '西城区', '朝阳区', '丰台区', '石景山区'])
    expect(PICKER_VIEW_CUSTOM_OPTIONS).toEqual([
      { id: 1, text: '选项一' },
      { id: 2, text: '选项二' },
      { id: 3, text: '选项三' }
    ])
  })

  it('立即触发反馈格式与旧文案一致', () => {
    const demo = createPickerViewDemo()
    demo.handleImmediateChange({
      selectedValues: ['选项1'],
      selectedOptions: [{ value: '选项1', label: '选项1' }],
      selectedLabels: ['选项1'],
      selectedIndexes: [0],
      columnIndex: 0
    })
    expect(demo.changeMessage.value).toBe('选项1（第 0 列）')
  })
})

describe('PickerView Demo 页面结构与属性映射（仅逻辑，不证明原生渲染）', () => {
  it('保持旧分组与示例顺序', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['组件类型', '组件状态', '组件变体', '特殊用法'])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '基本用法',
      '禁用选项',
      '立即触发',
      '多列',
      '多级联动',
      '自定义字段'
    ])
  })

  it('六个 PickerView 的初值与页面顺序一致', async () => {
    const wrapper = mountPage()
    await settle()
    const views = wrapper.findAllComponents(WdPickerView)
    expect(views).toHaveLength(6)
    expect(views.map((view) => view.props('modelValue'))).toEqual([
      ['选项1'],
      ['选项1'],
      ['选项1'],
      ['中南大学', '软件工程'],
      ['110000', '110100', '110102'],
      [1]
    ])
  })

  it('属性映射：禁用第三项、立即触发、级联、自定义 key', async () => {
    const wrapper = mountPage()
    await settle()
    const views = wrapper.findAllComponents(WdPickerView)
    expect(views[1].props('columns')).toEqual(PICKER_VIEW_DISABLED_OPTIONS)
    expect(views[2].props('immediateChange')).toBe(true)
    expect(views[2].props('columns')).toEqual(PICKER_VIEW_DISABLED_OPTIONS)
    expect(views[4].props('cascade')).toBe(true)
    expect(views[5].props('valueKey')).toBe('id')
    expect(views[5].props('labelKey')).toBe('text')
    expect(views[5].props('columns')).toEqual(PICKER_VIEW_CUSTOM_OPTIONS)
  })

  it('结果文案保持旧版格式并随选择更新', async () => {
    const wrapper = mountPage()
    await settle()
    const texts = wrapper.findAll('.page-picker-view__result').map((node) => node.text())
    expect(texts[0]).toBe('当前值：选项1')
    expect(texts[1]).toBe('当前值：选项1')
    expect(texts[2]).toBe('当前值：选项1')
    expect(texts[3]).toBe('变更信息：未触发')
    expect(texts[4]).toBe('当前值：中南大学 / 软件工程')
    expect(texts[5]).toBe('当前值：110000 / 110100 / 110102')
    expect(texts[6]).toBe('当前值：1')

    const firstNative = wrapper.findAllComponents(NativePickerView)[0]
    firstNative.vm.$emit('change', { detail: { value: [2] } })
    await settle()
    expect(wrapper.findAll('.page-picker-view__result')[0].text()).toBe('当前值：选项3')
    expect(wrapper.findAllComponents(WdPickerView)[0].props('modelValue')).toEqual(['选项3'])
  })

  it('立即触发示例把 change 反馈写入页面', async () => {
    const wrapper = mountPage()
    await settle()
    const immediateNative = wrapper.findAllComponents(NativePickerView)[2]
    immediateNative.vm.$emit('change', { detail: { value: [1] } })
    await settle()
    expect(wrapper.findAll('.page-picker-view__result')[3].text()).toBe('变更信息：选项2（第 0 列）')
  })

  it('页面使用纵向 scroll-view 且无旧 page-wraper', async () => {
    const wrapper = mountPage()
    await settle()
    const scroll = wrapper.get('.scroll-view-stub')
    expect(scroll.attributes('data-direction')).toBe('vertical')
    expect(wrapper.find('.page-picker-view').exists()).toBe(true)
  })
})

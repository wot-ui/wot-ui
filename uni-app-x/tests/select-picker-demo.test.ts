import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import SelectPickerPage from '../pages/select-picker/index.uvue'
import WdSelectPicker from '../uni_modules/wot-ui-x/components/wd-select-picker/wd-select-picker.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdSearch from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import type { SelectPickerBeforeConfirm } from '../uni_modules/wot-ui-x/components/wd-select-picker/types'

enableAutoUnmount(afterEach)
const hooks = vi.hoisted(() => ({ hide: [] as Array<() => void>, show: [] as Array<() => void>, unload: [] as Array<() => void> }))
vi.mock('@dcloudio/uni-app', () => ({
  onHide: (callback: () => void) => hooks.hide.push(callback),
  onShow: (callback: () => void) => hooks.show.push(callback),
  onUnload: (callback: () => void) => hooks.unload.push(callback)
}))
const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction', 'scrollTop'],
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  }
})
const mountPage = () => mount(SelectPickerPage, { global: { stubs: { 'scroll-view': ScrollView } }, attachTo: document.body })
const settle = async () => {
  for (let index = 0; index < 14; index++) await nextTick()
}

beforeEach(() => {
  hooks.hide.length = 0
  hooks.show.length = 0
  hooks.unload.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('SelectPicker 正式 Demo 与旧版四组十项对齐', () => {
  it('分组、条目和顺序沿用旧中文文案', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual([
      '组件类型',
      '组件状态',
      '组件样式',
      '特殊样式',
      'uni-app x 扩展与验证'
    ])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '选择地址',
      '类型切换',
      '禁用选项',
      'loading',
      '标题',
      '可搜索',
      '单选可搜索',
      '选择器change',
      'before-confirm',
      '自动完成',
      '自定义选项内容',
      '弹层宿主与主题边界验收'
    ])
    expect(wrapper.findAllComponents(WdSelectPicker)).toHaveLength(11)
  })
  it('十二项分类、禁用数据、初值与旧版完全相同', async () => {
    const wrapper = mountPage()
    await settle()
    const pickers = wrapper.findAllComponents(WdSelectPicker)
    expect(pickers.map((picker) => picker.props('modelValue'))).toEqual([['101'], '101', [], [], [], ['102'], '102', [], [], '101', ['101']])
    expect(pickers[0].props('columns')!.map((item) => item.label)).toEqual([
      '男装',
      '奢侈品',
      '女装',
      '鞋靴',
      '内衣配饰',
      '箱包',
      '美妆护肤',
      '个性清洁',
      '钟表珠宝',
      '手机',
      '数码',
      '电脑办公'
    ])
    expect(pickers[2].props('columns')).toEqual([
      { value: '101', label: '男装', disabled: true },
      { value: '102', label: '奢侈品' },
      { value: '103', label: '女装' }
    ])
    expect(pickers[3].props('loading')).toBe(true)
    expect(pickers[4].props('title')).toBe('多选')
    expect(pickers[9].props('showConfirm')).toBe(false)
  })
  it('选择地址确认后回显多个名称，取消不修改已提交结果', async () => {
    const wrapper = mountPage()
    await settle()
    await wrapper.findAllComponents(WdCell)[0].trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdSelectPicker)[0]
    await picker.findAllComponents(WdCheckbox)[1].trigger('click')
    picker.findComponent(WdButton).vm.$emit('click')
    await settle()
    expect(wrapper.findAllComponents(WdCell)[0].props('value')).toBe('男装, 奢侈品')
    await wrapper.findAllComponents(WdCell)[0].trigger('click')
    await settle()
    await picker.findAllComponents(WdCheckbox)[2].trigger('click')
    picker.findComponent(WdActionSheet).vm.$emit('close')
    await settle()
    expect(wrapper.findAllComponents(WdCell)[0].props('value')).toBe('男装, 奢侈品')
  })
  it('可搜索示例过滤女装后保留初始奢侈品，确认回写正确文本', async () => {
    const wrapper = mountPage()
    await settle()
    await wrapper.findAllComponents(WdCell)[5].trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdSelectPicker)[5]
    picker.findComponent(WdSearch).vm.$emit('update:modelValue', '女装')
    await settle()
    await picker.findComponent(WdCheckbox).trigger('click')
    picker.findComponent(WdButton).vm.$emit('click')
    await settle()
    expect(wrapper.findAllComponents(WdCell)[5].props('value')).toBe('奢侈品, 女装')
  })
  it('change 和 before-confirm 仍用真实 Toast 反馈，空选允许确认', async () => {
    const wrapper = mountPage()
    await settle()
    await wrapper.findAllComponents(WdCell)[7].trigger('click')
    await settle()
    await wrapper.findAllComponents(WdSelectPicker)[7].findComponent(WdCheckbox).trigger('click')
    await settle()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('选择了101')
    const beforeConfirm = wrapper.findAllComponents(WdSelectPicker)[8].props('beforeConfirm') as SelectPickerBeforeConfirm
    await expect(beforeConfirm(['101'])).resolves.toBe(false)
    await settle()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('暂时无法选择商品')
    await expect(beforeConfirm([])).resolves.toBe(true)
  })
  it('自动完成示例实际选中并关闭，更新 Cell', async () => {
    const wrapper = mountPage()
    await settle()
    await wrapper.findAllComponents(WdCell)[9].trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdSelectPicker)[9]
    await picker.findAllComponents(WdRadio)[2].trigger('click')
    await settle()
    expect(picker.props('visible')).toBe(false)
    expect(wrapper.findAllComponents(WdCell)[9].props('value')).toBe('女装')
  })
  it('自定义选项内容示例渲染图标与描述，选中并确认回显 Cell', async () => {
    const wrapper = mountPage()
    await settle()
    await wrapper.findAllComponents(WdCell)[10].trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdSelectPicker)[10]
    const options = picker.findAll('.page-select-picker__option')
    expect(options).toHaveLength(3)
    const glyphs = picker.findAll('.page-select-picker__option .wd-icon__glyph')
    expect(glyphs).toHaveLength(3)
    expect(glyphs.every((node) => node.text().trim().length > 0)).toBe(true)
    expect(options[1].text()).toContain('高端箱包与腕表配饰')
    await options[1].trigger('click')
    await options[2].trigger('click')
    picker.findComponent(WdButton).vm.$emit('click')
    await settle()
    expect(wrapper.findAllComponents(WdCell)[10].props('value')).toBe('男装, 奢侈品')
  })
  it('页面滚动和弹层是根布局兄弟，接入隐藏/恢复/退出清理', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findAllComponents(WdSelectPicker)[0].element.parentElement).toBe(wrapper.element)
    expect(wrapper.get('.page-select-picker__scroll').element.parentElement).toBe(wrapper.element)
    expect(hooks.hide).toHaveLength(1)
    expect(hooks.show).toHaveLength(1)
    expect(hooks.unload).toHaveLength(1)
    hooks.hide[0]()
    hooks.show[0]()
    hooks.unload[0]()
    await settle()
  })
})

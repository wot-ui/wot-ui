import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { useCascaderAreaData } from '@vant/area-data'
import CascaderPage from '../pages/cascader/index.uvue'
import { areaData } from '../pages/cascader/area-data'
import WdCascader from '../uni_modules/wot-ui-x/components/wd-cascader/wd-cascader.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdTab from '../uni_modules/wot-ui-x/components/wd-tab/wd-tab.vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'

const hooks = vi.hoisted(() => ({ hide: [] as (() => void)[], show: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onHide: (callback: () => void) => hooks.hide.push(callback),
  onShow: (callback: () => void) => hooks.show.push(callback),
  onUnload: (callback: () => void) => hooks.unload.push(callback),
  onResize: () => {}
}))
enableAutoUnmount(afterEach)
const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction'],
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  }
})
const mountPage = () => mount(CascaderPage, { global: { stubs: { 'scroll-view': ScrollView } }, attachTo: document.body })
const settle = async () => {
  for (let index = 0; index < 25; index++) await nextTick()
}
beforeEach(() => {
  hooks.hide.length = hooks.show.length = hooks.unload.length = 0
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('Cascader 正式 Demo 四组十一项', () => {
  it('地区快照完整等于旧 @vant/area-data 2.1.0（34 个一级地区）', () => {
    expect(areaData).toEqual(useCascaderAreaData())
    expect(areaData).toHaveLength(34)
  })
  it('分组、标题、初值、禁用/提示、自定义字段及顺序保持旧版', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['组件类型', '组件状态', '组件样式', '特殊样式'])
    expect(wrapper.findAllComponents(WdCell).map((cell) => cell.props('title'))).toEqual([
      '基本用法',
      '初始选项',
      '自定义字段',
      '禁用选项',
      '选项提示信息',
      'before-confirm',
      '展示格式化',
      '标题',
      '异步加载',
      '异步加载（无初始值）',
      '任意级可选'
    ])
    const pickers = wrapper.findAllComponents(WdCascader)
    expect(pickers).toHaveLength(11)
    expect(pickers.map((picker) => picker.props('modelValue'))).toEqual([
      '',
      '150121',
      1,
      '',
      '',
      '',
      '130204',
      '',
      ['130000', '130200', '130204'],
      '',
      ''
    ])
    expect(pickers[2].props()).toMatchObject({ valueKey: 'id', textKey: 'name', childrenKey: 'items' })
    expect(pickers[3].props('options')!.find((item) => item.value === '140000')?.disabled).toBe(true)
    expect(pickers[4].props('options')!.find((item) => item.value === '150000')?.tip).toBe('该地区配送时间可能较长')
    expect(pickers[7].props('title')).toBe('选择地址')
    expect(pickers[10].props('checkStrictly')).toBe(true)
  })
  it('静态初值打开显示三列完整路径，格式化示例确认回显唐山市-古冶区', async () => {
    const wrapper = mountPage()
    await settle()
    const cells = wrapper.findAllComponents(WdCell)
    await cells[1].trigger('click')
    await settle()
    const first = wrapper.findAllComponents(WdCascader)[1]
    expect(first.findAll('.wd-tabs__title').map((node) => node.text())).toEqual(['内蒙古自治区', '呼和浩特市', '土默特左旗'])
    first.findComponent(WdActionSheet).vm.$emit('update:modelValue', false)
    await cells[6].trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdCascader)[6]
    await picker.findAllComponents(WdTab)[2].find('.wd-cascader__list-item--selected').trigger('click')
    await settle()
    expect(cells[6].props('value')).toBe('唐山市-古冶区')
    expect(picker.props('visible')).toBe(false)
  })
  it('自定义字段实际选择，Cell 按 name 回显', async () => {
    const wrapper = mountPage()
    await settle()
    const cell = wrapper.findAllComponents(WdCell)[2]
    await cell.trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdCascader)[2]
    await picker.findAllComponents(WdTab)[1].findAll('.wd-cascader__list-item')[1].trigger('click')
    await settle()
    expect(cell.props('value')).toBe('选项一/选项一-二')
    expect(picker.props('modelValue')).toBe(12)
  })
  it('库存拦截保留选择并真实显示 Toast 反馈', async () => {
    const wrapper = mountPage()
    await settle()
    const picker = wrapper.findAllComponents(WdCascader)[5]
    expect(picker.props('beforeConfirm')!('130204', [])).toBe(false)
    await settle()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('该地区库存不足')
    expect(picker.props('beforeConfirm')!('110101', [])).toBe(true)
  })
  it('异步初值延迟逐级回显，未确认不改变 Cell', async () => {
    const wrapper = mountPage()
    await settle()
    const cell = wrapper.findAllComponents(WdCell)[8]
    await cell.trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdCascader)[8]
    for (let level = 0; level < 3; level++) {
      await vi.advanceTimersByTimeAsync(300)
      await settle()
    }
    expect(picker.findAll('.wd-tabs__title').map((node) => node.text())).toEqual(['河北省', '唐山市', '古冶区'])
    expect(picker.emitted('confirm')).toBeUndefined()
    expect(cell.props('value')).toBe('河北省/唐山市/古冶区')
  })
  it('无初值行业示例实际走三层并回显带空格路径', async () => {
    const wrapper = mountPage()
    await settle()
    const cell = wrapper.findAllComponents(WdCell)[9]
    await cell.trigger('click')
    await settle()
    const picker = wrapper.findAllComponents(WdCascader)[9]
    for (let level = 0; level < 3; level++) {
      await vi.advanceTimersByTimeAsync(300)
      await settle()
      await picker.findAllComponents(WdTab)[level].findAll('.wd-cascader__list-item')[0].trigger('click')
      await settle()
    }
    expect(picker.props('modelValue')).toEqual(['it', 'it-dev', 'it-dev-fe'])
    expect(cell.props('value')).toBe('IT 互联网 / 软件开发 / 前端开发')
  })
  it('页面滚动与弹层同根兄弟；隐藏/退出清理定时器和页面宿主', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findAllComponents(WdCascader).every((picker) => picker.element.parentElement === wrapper.element)).toBe(true)
    expect(wrapper.find('.page-cascader__scroll').element.parentElement).toBe(wrapper.element)
    await wrapper.findAllComponents(WdCell)[8].trigger('click')
    await settle()
    hooks.hide.forEach((callback) => callback())
    await vi.advanceTimersByTimeAsync(1000)
    await settle()
    expect(wrapper.findAllComponents(WdCascader)[8].emitted('confirm')).toBeUndefined()
    hooks.show.forEach((callback) => callback())
    hooks.unload.forEach((callback) => callback())
    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(1000)
    expect(vi.getTimerCount()).toBe(0)
  })
})

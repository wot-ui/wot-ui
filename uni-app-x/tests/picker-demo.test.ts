import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import PickerPage from '../pages/picker/index.uvue'
import {
  createPickerDemo,
  formatPickerSelectedItems,
  isPickerBeforeConfirmRejected,
  PICKER_BEFORE_CONFIRM_DELAY,
  PICKER_LONG_OPTION
} from '../pages/picker/demo-state'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import WdPicker from '../uni_modules/wot-ui-x/components/wd-picker/wd-picker.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import type { PickerBeforeConfirm, PickerConfirmPayload } from '../uni_modules/wot-ui-x/components/wd-picker/types'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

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
    WdCell,
    WdCellGroup,
    WdPicker,
    WdPopup,
    WdPortalHost,
    WdToast,
    'scroll-view': ScrollViewStub
  },
  stubs: {
    'picker-view': NativePickerView,
    'picker-view-column': NativePickerViewColumn
  }
}

function mountPage() {
  return mount(PickerPage, { global: pageGlobal, attachTo: document.body })
}

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

beforeEach(() => {
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

const expectedValues = [[], [], ['110000', '110100', '110102'], ['选项1'], ['选项3'], ['选项3'], ['中南大学', '软件工程'], []]

describe('Picker Demo 状态（与旧 uni-app/src/subPages/picker/Index.vue 对齐）', () => {
  it('八个示例初值逐项一致', () => {
    const demo = createPickerDemo()
    const values = [
      demo.value0.value,
      demo.value4.value,
      demo.value5.value,
      demo.value9.value,
      demo.value13.value,
      demo.value14.value,
      demo.value6.value,
      demo.value7.value
    ]
    expect(values).toEqual(expectedValues)
    expect(demo.displayValue4.value).toBe('')
    expect(demo.displayValue5.value).toBe('北京 - 北京 - 西城区')
    expect(demo.displayValue6.value).toBe('中南大学-软件工程')
  })

  it('首列使用旧版 13 次重复的超长选项', () => {
    expect(PICKER_LONG_OPTION).toBe('选项1'.repeat(13))
    expect(PICKER_LONG_OPTION.length).toBe(39)
  })

  it('confirm 处理器按旧格式回写展示值', () => {
    const demo = createPickerDemo()
    const payload: PickerConfirmPayload = {
      value: ['中南大学', '软件工程'],
      selectedItems: [
        { value: '中南大学', label: '中南大学' },
        { value: '软件工程', label: '软件工程' }
      ]
    }
    demo.handleConfirm4(payload)
    demo.handleConfirm5(payload)
    demo.handleConfirm6(payload)
    expect(demo.displayValue4.value).toBe('中南大学, 软件工程')
    expect(demo.displayValue5.value).toBe('中南大学 - 软件工程')
    expect(demo.displayValue6.value).toBe('中南大学-软件工程')
    expect(formatPickerSelectedItems(payload.selectedItems)).toBe('中南大学-软件工程')
  })

  it('确定前校验：选项 2/3 失败、其余通过，等待 2 秒', () => {
    expect(PICKER_BEFORE_CONFIRM_DELAY).toBe(2000)
    expect(isPickerBeforeConfirmRejected(['选项2'])).toBe(true)
    expect(isPickerBeforeConfirmRejected(['选项3'])).toBe(true)
    expect(isPickerBeforeConfirmRejected(['选项1'])).toBe(false)
    expect(isPickerBeforeConfirmRejected([])).toBe(false)
  })

  it('级联数据为北京/广东三级结构，保留西城区初值', () => {
    const demo = createPickerDemo()
    const columns = demo.cascadeColumns as Array<Record<string, unknown>>
    expect(columns).toHaveLength(2)
    expect(columns[0].label).toBe('北京')
    expect(columns[1].label).toBe('广东省')
    const beijingChildren = columns[0].children as Array<Record<string, unknown>>
    expect(beijingChildren[0].label).toBe('北京')
    const districts = (beijingChildren[0].children as Array<Record<string, unknown>>).map((item) => item.label)
    expect(districts).toContain('西城区')
  })
})

describe('Picker Demo 页面结构与属性映射（仅逻辑，不证明原生渲染）', () => {
  it('保持旧分组与八个示例顺序', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['基础用法', '内容形态', '组件样式', '特殊交互'])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '单列选项',
      '多列',
      '多级联动',
      '文案标题',
      '大小',
      '值靠右显示',
      '分隔符',
      '确定前校验'
    ])
  })

  it('八个 Picker 的初值与页面顺序一致', async () => {
    const wrapper = mountPage()
    await settle()
    const pickers = wrapper.findAllComponents(WdPicker)
    expect(pickers).toHaveLength(8)
    expect(pickers.map((picker) => picker.props('modelValue'))).toEqual(expectedValues)
  })

  it('属性映射：级联、标题、大小、确定前校验', async () => {
    const wrapper = mountPage()
    await settle()
    const pickers = wrapper.findAllComponents(WdPicker)
    expect(pickers[2].props('cascade')).toBe(true)
    expect(pickers[3].props('title')).toBe('文案标题')
    expect(pickers[7].props('beforeConfirm')).toBeTypeOf('function')
    const largeCell = wrapper.findAllComponents(WdCell).filter((cell) => cell.props('size') === 'large')
    expect(largeCell).toHaveLength(1)
    expect(largeCell[0].props('title')).toBe('单列选项')
  })

  it('Cell 标题与初始展示值保持旧版', async () => {
    const wrapper = mountPage()
    await settle()
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells.map((cell) => cell.props('title'))).toEqual([
      '单列选项',
      '多列',
      '多级联动',
      '标题',
      '单列选项',
      '单列选项',
      '分隔符',
      'before-confirm'
    ])
    expect(wrapper.text()).toContain('北京 - 北京 - 西城区')
    expect(wrapper.text()).toContain('中南大学-软件工程')
  })

  it('多列示例可打开、滚动并确认，按旧格式回写 Cell 展示值', async () => {
    const wrapper = mountPage()
    await settle()
    const multiCell = wrapper.findAllComponents(WdCell).find((cell) => cell.props('title') === '多列')
    expect(multiCell).toBeTruthy()
    await multiCell!.trigger('click')
    await settle()

    const pickers = wrapper.findAllComponents(WdPicker)
    expect(pickers[1].props('visible')).toBe(true)
    const native = wrapper.findComponent(NativePickerView)
    expect(native.exists()).toBe(true)
    native.vm.$emit('change', { detail: { value: [1, 1] } })
    await settle()
    await pickers[1].get('.wd-picker__action--confirm').trigger('click')
    await settle()

    expect(pickers[1].emitted('confirm')).toBeTruthy()
    const updatedCell = wrapper.findAllComponents(WdCell).find((cell) => cell.props('title') === '多列')
    expect(updatedCell!.text()).toContain('中南大学, 软件工程')
  })

  it('分隔符示例保留页面侧格式化，不绑定无运行时能力的 display-format', async () => {
    const wrapper = mountPage()
    await settle()
    const picker = wrapper.findAllComponents(WdPicker)[6]
    expect(Object.prototype.hasOwnProperty.call(picker.props(), 'displayFormat')).toBe(false)
    expect(picker.vm.$attrs['display-format']).toBeUndefined()
  })

  it('确定前校验示例使用 2 秒异步 Toast：选项 2 失败、选项 1 通过', async () => {
    const wrapper = mountPage()
    await settle()
    const beforeConfirm = wrapper.findAllComponents(WdPicker)[7].props('beforeConfirm') as PickerBeforeConfirm
    vi.useFakeTimers()

    const rejected = beforeConfirm(['选项2'])
    await nextTick()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('处理中...')
    await vi.advanceTimersByTimeAsync(PICKER_BEFORE_CONFIRM_DELAY)
    await nextTick()
    await expect(rejected).resolves.toBe(false)
    expect(wrapper.find('.wd-toast__msg').text()).toBe('选项校验不通过，请重新选择')

    const accepted = beforeConfirm(['选项1'])
    await vi.advanceTimersByTimeAsync(PICKER_BEFORE_CONFIRM_DELAY)
    await expect(accepted).resolves.toBe(true)
    vi.useRealTimers()
  })
})

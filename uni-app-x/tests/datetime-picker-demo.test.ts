import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import DatetimePickerPage from '../pages/datetime-picker/index.uvue'
import DatetimePickerViewPage from '../pages/datetime-picker-view/index.uvue'
import {
  DATETIME_BEFORE_CONFIRM_DELAY,
  createDatetimePickerDemo,
  datetimeDisplayFormatTabLabel,
  datetimeFormatter,
  datetimeMinuteFilter,
  formatDatetimeDemoValue,
  formatDatetimeDisplay,
  formatDatetimeRange,
  isDatetimeBeforeConfirmRejected
} from '../pages/datetime-picker/demo-state'
import { createDatetimePickerViewDemo, datetimeViewFormatter, datetimeViewMinuteFilter } from '../pages/datetime-picker-view/demo-state'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import WdDatetimePicker from '../uni_modules/wot-ui-x/components/wd-datetime-picker/wd-datetime-picker.vue'
import WdDatetimePickerView from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/wd-datetime-picker-view.vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import type { DatetimePickerBeforeConfirm } from '../uni_modules/wot-ui-x/components/wd-datetime-picker/types'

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

const pickerPageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdCell,
    WdCellGroup,
    WdDatetimePicker,
    WdPortalHost,
    WdToast,
    'scroll-view': ScrollViewStub
  },
  stubs: { 'picker-view': NativePickerView, 'picker-view-column': NativePickerViewColumn }
}

const viewPageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdDatetimePickerView,
    WdPortalHost,
    WdToast,
    'scroll-view': ScrollViewStub
  },
  stubs: { 'picker-view': NativePickerView, 'picker-view-column': NativePickerViewColumn }
}

function mountPickerPage() {
  return mount(DatetimePickerPage, { global: pickerPageGlobal, attachTo: document.body })
}

function mountViewPage() {
  return mount(DatetimePickerViewPage, { global: viewPageGlobal, attachTo: document.body })
}

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

beforeEach(() => {
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('DatetimePicker Demo 状态与格式化（对齐旧 uni-app/src/subPages/datetimePicker/Index.vue）', () => {
  it('十四个示例初值逐项一致', () => {
    const demo = createDatetimePickerDemo()
    expect(demo.value1.value).toBe('')
    expect(typeof demo.value2.value).toBe('number')
    expect(typeof demo.value3.value).toBe('number')
    expect(demo.value4.value).toBe('09:20')
    expect(demo.value5.value).toBeTypeOf('number')
    expect(demo.value6.value).toBeTypeOf('number')
    expect(demo.value7.value).toBeTypeOf('number')
    expect(demo.value8.value).toBeTypeOf('number')
    expect(demo.value14.value).toEqual(['', ''])
    expect(demo.value15.value[0]).toBe('')
    expect(demo.value15.value[1]).toBeTypeOf('number')
    expect(demo.value16.value).toBeTypeOf('number')
    expect(demo.value17.value).toBeTypeOf('number')
    expect(demo.value18.value).toBeTypeOf('number')
    expect(demo.value19.value).toBe('09:20:26')
  })

  it('时间范围一年的 min/max 与旧版一致：今天到一年后的同月同日', () => {
    const demo = createDatetimePickerDemo()
    const now = new Date()
    expect(new Date(demo.minDate.value).getFullYear()).toBe(now.getFullYear())
    expect(new Date(demo.minDate.value).getMonth()).toBe(now.getMonth())
    expect(new Date(demo.minDate.value).getDate()).toBe(now.getDate())
    const maxDate = new Date(demo.maxDate.value)
    expect(maxDate.getFullYear()).toBe(now.getFullYear() + 1)
    expect(maxDate.getMonth()).toBe(now.getMonth())
    expect(maxDate.getDate()).toBe(now.getDate())
  })

  it('formatDate 覆盖各类型并使用本地时间', () => {
    const value = new Date(2024, 5, 5, 7, 8, 9).getTime()
    expect(formatDatetimeDemoValue('', 'datetime')).toBe('')
    expect(formatDatetimeDemoValue(value, 'date')).toBe('2024-06-05')
    expect(formatDatetimeDemoValue(value, 'year-month')).toBe('2024-06')
    expect(formatDatetimeDemoValue(value, 'year')).toBe('2024')
    expect(formatDatetimeDemoValue(value, 'datetime')).toBe('2024-06-05 07:08')
    expect(formatDatetimeDemoValue(value, 'datetime', true)).toBe('2024-06-05 07:08:09')
    expect(formatDatetimeDemoValue('09:20', 'time')).toBe('09:20')
    expect(formatDatetimeDemoValue(value, 'unknown')).toBe('')
  })

  it('formatRange 与 customDisplayFormat 保留旧输出', () => {
    const start = new Date(2024, 5, 5, 7, 8, 9).getTime()
    const end = new Date(2024, 6, 6, 8, 9, 10).getTime()
    expect(formatDatetimeRange(['', ''])).toBe('')
    expect(formatDatetimeRange([start, end])).toBe('2024-06-05 07:08:09 - 2024-07-06 08:09:10')
    expect(formatDatetimeRange(['', end])).toBe(' - 2024-07-06 08:09:10')
    expect(formatDatetimeDisplay(start)).toBe('2024年06月05日 07:08')
  })

  it('formatter/filter/标签格式化与旧版一致', () => {
    expect(datetimeFormatter('year', '2024')).toBe('2024年')
    expect(datetimeFormatter('month', '06')).toBe('06月')
    expect(datetimeFormatter('date', '05')).toBe('05日')
    expect(datetimeFormatter('hour', '07')).toBe('07时')
    expect(datetimeFormatter('minute', '08')).toBe('08分')
    expect(datetimeFormatter('second', '09')).toBe('09秒')
    expect(datetimeMinuteFilter({ type: 'minute', values: [0, 1, 2, 3, 4, 5] })).toEqual([0, 5])
    expect(datetimeMinuteFilter({ type: 'hour', values: [0, 1, 2] })).toEqual([0, 1, 2])
    expect(
      datetimeDisplayFormatTabLabel([
        { label: '2024', value: 2024 },
        { label: '06', value: 6 },
        { label: '05', value: 5 },
        { label: '07', value: 7 },
        { label: '08', value: 8 }
      ])
    ).toBe('2024年06月05日 07:08')
  })

  it('确定前校验：未来时间不通过、过去时间通过，等待固定 2 秒', () => {
    expect(DATETIME_BEFORE_CONFIRM_DELAY).toBe(2000)
    expect(isDatetimeBeforeConfirmRejected(Date.now() + 86400000)).toBe(true)
    expect(isDatetimeBeforeConfirmRejected(Date.now() - 86400000)).toBe(false)
    // 区间数组经 Number() 得 NaN，与旧版比较结果一致（不拦截）。
    expect(isDatetimeBeforeConfirmRejected([Date.now() + 86400000, Date.now() + 172800000])).toBe(false)
  })
})

describe('DatetimePicker Demo 页面结构与属性映射（仅逻辑，不证明原生渲染）', () => {
  it('保持旧分组与示例顺序', async () => {
    const wrapper = mountPickerPage()
    await settle()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['组件类型', '组件状态', '组件变体', '组件样式'])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '基本用法',
      'before-confirm',
      '日期类型',
      '区域选择',
      '展示格式与内部格式'
    ])
  })

  it('十四个 Picker 的初值与页面顺序一致', async () => {
    const wrapper = mountPickerPage()
    await settle()
    const pickers = wrapper.findAllComponents(WdDatetimePicker)
    expect(pickers).toHaveLength(14)
    const values = pickers.map((picker) => picker.props('modelValue'))
    expect(values[0]).toBe('')
    expect(values[3]).toBeTypeOf('number')
    expect(values[7]).toBe('09:20')
    expect(values[8]).toBe('09:20:26')
    expect(values[9]).toEqual(['', ''])
    const secondRange = values[10] as Array<string | number>
    expect(secondRange[0]).toBe('')
    expect(secondRange[1]).toBeTypeOf('number')
  })

  it('属性映射：类型、秒、区间标题、格式化与校验', async () => {
    const wrapper = mountPickerPage()
    await settle()
    const pickers = wrapper.findAllComponents(WdDatetimePicker)
    expect(pickers[0].props('type')).toBe('datetime')
    expect(pickers[1].props('minDate')).toBeTypeOf('number')
    expect(pickers[1].props('maxDate')).toBeTypeOf('number')
    expect(typeof pickers[2].props('beforeConfirm')).toBe('function')
    expect(pickers[3].props('useSecond')).toBe(true)
    expect(pickers[4].props('type')).toBe('date')
    expect(pickers[5].props('type')).toBe('year-month')
    expect(pickers[6].props('type')).toBe('year')
    expect(pickers[7].props('type')).toBe('time')
    expect(pickers[8].props('type')).toBe('time')
    expect(pickers[8].props('useSecond')).toBe(true)
    expect(pickers[9].props('title')).toBe('请选择区间')
    expect(pickers[9].props('useSecond')).toBe(true)
    expect(typeof pickers[10].props('displayFormatTabLabel')).toBe('function')
    expect(typeof pickers[12].props('formatter')).toBe('function')
    expect(typeof pickers[13].props('filter')).toBe('function')
  })

  it('Cell 文案、初值与旧版一致', async () => {
    const wrapper = mountPickerPage()
    await settle()
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells.map((cell) => cell.props('title'))).toEqual([
      '日期选择',
      '时间范围一年',
      'before-confirm',
      '日期选择（带秒）',
      '年月日',
      '年月',
      '年',
      '时分',
      '时间选择（带秒）',
      '日期选择',
      '日期选择',
      '展示格式',
      '内部格式',
      '过滤选项'
    ])
    expect(cells[0].props('titleWidth')).toBe('33%')
    expect(cells[0].props('valueAlign')).toBe('left')
    expect(cells[0].props('placeholder')).toBe('请选择')
    expect(cells[0].props('value')).toBe('')
    expect(wrapper.text()).toContain('09:20')
    expect(wrapper.text()).toContain('09:20:26')
  })

  it('点击单元格打开对应 Picker，确认后回写 v-model', async () => {
    const wrapper = mountPickerPage()
    await settle()
    const firstCell = wrapper.findAllComponents(WdCell)[0]
    await firstCell.trigger('click')
    await settle()
    const pickers = wrapper.findAllComponents(WdDatetimePicker)
    expect(pickers[0].props('visible')).toBe(true)

    await pickers[0].get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(typeof pickers[0].props('modelValue')).toBe('number')
    expect(pickers[0].emitted('confirm')).toBeTruthy()
  })

  it('区间示例打开后显示开始/结束标签并能切换', async () => {
    const wrapper = mountPickerPage()
    await settle()
    const regionCell = wrapper.findAllComponents(WdCell)[9]
    await regionCell.trigger('click')
    await settle()
    const pickers = wrapper.findAllComponents(WdDatetimePicker)
    const regionPicker = pickers[9]
    expect(regionPicker.props('visible')).toBe(true)

    const labels = regionPicker.findAll('.wd-datetime-picker__range-text')
    expect(labels).toHaveLength(2)
    expect(labels[0].text()).not.toBe('')
    expect(labels[1].text()).not.toBe('')

    const tabs = regionPicker.findAll('.wd-datetime-picker__range-item')
    await tabs[1].trigger('click')
    await settle()
    expect(regionPicker.emitted('toggle')).toBeTruthy()
  })

  it('before-confirm 示例使用 2 秒异步 Toast：未来时间失败', async () => {
    const wrapper = mountPickerPage()
    await settle()
    const beforeConfirm = wrapper.findAllComponents(WdDatetimePicker)[2].props('beforeConfirm') as DatetimePickerBeforeConfirm
    vi.useFakeTimers()
    const rejected = beforeConfirm(Date.now() + 86400000)
    await nextTick()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('处理中...')
    await vi.advanceTimersByTimeAsync(DATETIME_BEFORE_CONFIRM_DELAY)
    await nextTick()
    await expect(rejected).resolves.toBe(false)
    expect(wrapper.find('.wd-toast__msg').text()).toBe('不能选择大于今天的日期')

    const accepted = beforeConfirm(Date.now() - 86400000)
    await vi.advanceTimersByTimeAsync(DATETIME_BEFORE_CONFIRM_DELAY)
    await expect(accepted).resolves.toBe(true)
    vi.useRealTimers()
  })
})

describe('DatetimePickerView Demo（对齐旧 uni-app/src/subPages/datetimePickerView/Index.vue）', () => {
  it('九个示例初值逐项一致', () => {
    const demo = createDatetimePickerViewDemo()
    expect(demo.value1.value).toBe('')
    expect(demo.value2.value).toBeTypeOf('number')
    expect(demo.value3.value).toBeTypeOf('number')
    expect(demo.value4.value).toBe('11:12')
    expect(demo.value5.value).toBeTypeOf('number')
    expect(demo.value6.value).toBeTypeOf('number')
    expect(demo.value7.value).toBe('')
    expect(demo.value8.value).toBeTypeOf('number')
    expect(demo.value9.value).toBe('11:12:13')
  })

  it('保持旧分组、示例顺序与属性', async () => {
    const wrapper = mountViewPage()
    await settle()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(['组件类型', '组件变体', '组件样式'])
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual([
      '日期选择',
      '日期选择（带秒）',
      '年月日',
      '年月',
      '年',
      '时分',
      '时间选择（带秒）',
      '内部格式',
      '过滤选项'
    ])

    const views = wrapper.findAllComponents(WdDatetimePickerView)
    expect(views).toHaveLength(9)
    expect(views[0].props('type')).toBe('datetime')
    expect(views[0].props('useSecond')).toBe(false)
    expect(views[1].props('useSecond')).toBe(true)
    expect(views[2].props('type')).toBe('date')
    expect(views[3].props('type')).toBe('year-month')
    expect(views[4].props('type')).toBe('year')
    expect(views[5].props('type')).toBe('time')
    expect(views[6].props('type')).toBe('time')
    expect(views[6].props('useSecond')).toBe(true)
    expect(typeof views[7].props('formatter')).toBe('function')
    expect(typeof views[8].props('filter')).toBe('function')
  })

  it('空初值在挂载后被纠正为 min/max 边界内的值', async () => {
    const wrapper = mountViewPage()
    await settle()
    const views = wrapper.findAllComponents(WdDatetimePickerView)
    expect(typeof views[0].props('modelValue')).toBe('number')
    expect(typeof views[4].props('modelValue')).toBe('number')
    expect(views[5].props('modelValue')).toBe('11:12')
    expect(views[6].props('modelValue')).toBe('11:12:13')
  })

  it('第一个示例的 change 用 Toast 展示完整时间', async () => {
    const wrapper = mountViewPage()
    await settle()
    const views = wrapper.findAllComponents(WdDatetimePickerView)
    views[0].vm.$emit('change', { value: new Date(2024, 5, 5, 7, 8).getTime(), columns: [] })
    await settle()
    expect(wrapper.find('.wd-toast__msg').text()).toContain('选择了')
  })

  it('View Demo 的 formatter/filter 与旧版一致（未覆盖类型原样返回）', () => {
    expect(datetimeViewFormatter('year', '2024')).toBe('2024年')
    expect(datetimeViewFormatter('month', '06')).toBe('06月')
    expect(datetimeViewFormatter('date', '05')).toBe('05日')
    expect(datetimeViewFormatter('hour', '07')).toBe('07时')
    expect(datetimeViewFormatter('minute', '08')).toBe('08分')
    expect(datetimeViewFormatter('second', '09')).toBe('09')
    expect(datetimeViewMinuteFilter({ type: 'minute', values: [0, 1, 2, 3, 4, 5] })).toEqual([0, 5])
    expect(datetimeViewMinuteFilter({ type: 'hour', values: [0, 1, 2] })).toEqual([0, 1, 2])
  })

  it('九个 PickerView 都真实渲染滚轮列，不是占位', async () => {
    const wrapper = mountViewPage()
    await settle()
    expect(wrapper.findAll('.picker-view-stub').length).toBe(9)
    const first = wrapper.findAllComponents(WdDatetimePickerView)[0]
    expect(first.findAll('.wd-picker-view__column').length).toBe(5)
    expect(first.findAll('.wd-picker-view__column-item').length).toBeGreaterThan(5)
  })
})

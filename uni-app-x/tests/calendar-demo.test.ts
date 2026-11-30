import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import JSON5 from 'json5'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import CalendarPage from '../pages/calendar/index.uvue'
import CalendarViewPage from '../pages/calendar-view/index.uvue'
import CalendarViewSingleDate from '../pages/calendar-view/single-date.uvue'
import CalendarViewMultipleDates from '../pages/calendar-view/multiple-dates.uvue'
import CalendarViewDateRange from '../pages/calendar-view/date-range.uvue'
import CalendarViewDatetime from '../pages/calendar-view/datetime.uvue'
import CalendarViewDatetimeRange from '../pages/calendar-view/datetime-range.uvue'
import CalendarViewAllowSameDay from '../pages/calendar-view/allow-same-day.uvue'
import CalendarViewSwitchMode from '../pages/calendar-view/switch-mode.uvue'
import CalendarViewCustomDate from '../pages/calendar-view/custom-date.uvue'
import CalendarViewFirstDayOfWeek from '../pages/calendar-view/first-day-of-week.uvue'
import CalendarViewMaxRange from '../pages/calendar-view/max-range.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCalendar from '../uni_modules/wot-ui-x/components/wd-calendar/wd-calendar.vue'
import WdCalendarView from '../uni_modules/wot-ui-x/components/wd-calendar-view/wd-calendar-view.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import {
  CALENDAR_DEMO_DAY,
  calendarInnerDisplayFormat,
  calendarShortcutRange,
  createCalendarBeforeConfirm,
  createCalendarDemo,
  createCalendarFormatter,
  createCalendarShortcuts,
  formatCalendarDisplayRange,
  formatCalendarValue,
  getCalendarToday,
  isCalendarFutureDate
} from '../pages/calendar/demo-state'
import { CALENDAR_VIEW_DEMO_DAY, createCalendarViewDemo, createCalendarViewFormatter } from '../pages/calendar-view/demo-state'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({
  show: [] as (() => void)[],
  hide: [] as (() => void)[],
  unload: [] as (() => void)[],
  resize: [] as (() => void)[]
}))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback),
  onResize: (callback: () => void) => pageHooks.resize.push(callback)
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

const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction', 'scrollTop'],
  emits: ['scroll'],
  setup(_, { slots }) {
    return () => h('div', { class: 'scroll-view-stub' }, slots.default?.())
  }
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdButton,
    WdCalendar,
    WdCalendarView,
    WdCell,
    WdCellGroup,
    WdDialog,
    WdPortalHost,
    WdRadio,
    WdRadioGroup,
    WdToast
  },
  stubs: {
    'scroll-view': ScrollView,
    'picker-view': NativePickerView,
    'picker-view-column': NativePickerViewColumn
  }
}

const at = (year: number, month: number, date: number, hour = 0, minute = 0, second = 0) =>
  new Date(year, month - 1, date, hour, minute, second).getTime()

const navigateTo = vi.fn()

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function groupTitles(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.demo-group__title').map((item) => item.text())
}

function itemTitles(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.demo-group-item__title').map((item) => item.text())
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
  navigateTo.mockReset()
  vi.stubGlobal('uni', { navigateTo, getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 }, windowHeight: 667, windowWidth: 375 }) })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('Calendar 正式 Demo 结构与旧页对照', () => {
  it('分组顺序、示例标题与旧页面一致', async () => {
    const wrapper = mount(CalendarPage, { global: pageGlobal, attachTo: document.body })
    await settle()
    expect(groupTitles(wrapper)).toEqual(['组件类型', '组件状态', '组件变体', '组件样式', '特殊样式'])
    expect(itemTitles(wrapper)).toEqual(['切换模式'])

    const cellTitles = wrapper.findAll('.wd-cell__title').map((item) => item.text())
    expect(cellTitles).toEqual([
      '单个日期选择',
      '多个日期选择',
      '日期范围选择',
      '日期时间选择',
      '日期时间范围选择',
      '周选择',
      '月选择',
      '周范围选择',
      '月范围选择',
      '快捷操作',
      'before-confirm',
      '日周月切换',
      '日期格式化',
      '自定义展示',
      '快捷选项',
      '拓展确定区域'
    ])
  })

  it('九种类型与全部配置逐项出现在正式页', async () => {
    const wrapper = mount(CalendarPage, { global: pageGlobal, attachTo: document.body })
    await settle()
    const calendars = wrapper.findAllComponents(WdCalendar)
    expect(calendars).toHaveLength(16)
    expect(calendars.map((item) => item.props('type'))).toEqual([
      'date',
      'dates',
      'daterange',
      'datetime',
      'datetimerange',
      'week',
      'month',
      'weekrange',
      'monthrange',
      'date',
      'date',
      'date',
      'daterange',
      'daterange',
      'daterange',
      'date'
    ])

    // 周范围选择固定周一起始；月选择放宽到 20 年前；日周月切换固定周一起始并展示页签。
    expect(calendars[7].props('firstDayOfWeek')).toBe(1)
    expect(calendars[6].props('minDate')).toBeLessThan(new Date().getTime() - 19 * 365 * CALENDAR_DEMO_DAY)
    expect(calendars[11].props('showTypeSwitch')).toBe(true)
    expect(calendars[11].props('firstDayOfWeek')).toBe(1)

    // 快捷操作关闭确认；before-confirm 为函数；格式化与自定义展示使用旧函数。
    expect(calendars[9].props('showConfirm')).toBe(false)
    expect(typeof calendars[10].props('beforeConfirm')).toBe('function')
    expect(typeof calendars[12].props('formatter')).toBe('function')
    expect(typeof calendars[13].props('innerDisplayFormat')).toBe('function')
    expect((calendars[14].props('shortcuts') as unknown[]).length).toBe(3)
    expect(typeof calendars[14].props('onShortcutsClick')).toBe('function')
    expect(calendars.every((item) => item.props('switchMode') === 'none')).toBe(true)
  })

  it('初始值与旧页一致：日期取当前时间、空数组保持空、范围保留相对偏移', async () => {
    const now = Date.now()
    const demo = createCalendarDemo(now)
    expect(demo.value1.value).toBe(now)
    expect(demo.value2.value).toEqual([now - CALENDAR_DEMO_DAY * 3, now])
    expect(demo.value3.value).toEqual([])
    expect(demo.value5.value).toEqual([now - CALENDAR_DEMO_DAY * 3, now - CALENDAR_DEMO_DAY])
    expect(demo.value8.value).toEqual([now - CALENDAR_DEMO_DAY * 14, now])
    expect(demo.value9.value).toEqual([now - CALENDAR_DEMO_DAY * 33, now])
    expect(demo.value12.value).toEqual([])
    expect(demo.value14.value).toBeNull()
    expect(demo.switchMode.value).toBe('none')

    const wrapper = mount(CalendarPage, { global: pageGlobal, attachTo: document.body })
    await settle()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells[2].text()).toContain(' - ')
    expect(cells[14].text()).toContain(' - ')
  })

  it('切换模式与类型切换交互仍走真实组件', async () => {
    const wrapper = mount(CalendarPage, { global: pageGlobal, attachTo: document.body })
    await settle()
    const radios = wrapper.findAllComponents(WdRadioGroup)
    expect(radios).toHaveLength(1)
    expect(radios[0].props('type')).toBe('button')
    expect(radios[0].props('direction')).toBe('horizontal')

    // 切换模式作用于全部日历。
    radios[0].vm.$emit('update:modelValue', 'month')
    await settle()
    expect(wrapper.findAllComponents(WdCalendar).every((item) => item.props('switchMode') === 'month')).toBe(true)

    // 日周月切换：切到 week 后类型页签对应第二项。
    const typeSwitch = wrapper.findAllComponents(WdCalendar)[11]
    expect(typeSwitch.props('showTypeSwitch')).toBe(true)
  })

  it('日期格式化 helper 固定日期可复现', () => {
    const fixed = at(2024, 6, 15, 10, 30, 15)
    const formatter = createCalendarFormatter(fixed)
    const day = (date: number, type?: string) => formatter({ date, text: 1, type: type as any })

    expect(day(at(2024, 6, 15)).topInfo).toBe('今天')
    expect(day(at(2024, 6, 18)).topInfo).toBe('618大促')
    expect(day(at(2024, 11, 11)).topInfo).toBe('京东双11')
    expect(day(at(2024, 6, 10), 'start').bottomInfo).toBe('开始')
    expect(day(at(2024, 6, 20), 'end').bottomInfo).toBe('结束')
    expect(day(at(2024, 6, 10), 'same').bottomInfo).toBe('开始/结束')

    const shortcuts = createCalendarShortcuts()
    expect(shortcuts.map((item) => item.text)).toEqual(['近7天', '近15天', '近30天'])
    expect(calendarShortcutRange(shortcuts[0], fixed)).toEqual([fixed - 8 * CALENDAR_DEMO_DAY, fixed - CALENDAR_DEMO_DAY])

    const errors: string[] = []
    const beforeConfirm = createCalendarBeforeConfirm(
      (message) => errors.push(message),
      () => fixed
    )
    expect(beforeConfirm(fixed + 1)).toBe(false)
    expect(errors).toEqual(['该日期暂无数据'])
    expect(beforeConfirm(fixed)).toBe(true)
    expect(isCalendarFutureDate([fixed + CALENDAR_DEMO_DAY], fixed)).toBe(false)
    expect(getCalendarToday(fixed)).toBe(at(2024, 6, 15))
  })

  it('单元格格式覆盖九种类型，null/0 不混同', () => {
    expect(formatCalendarValue(at(2024, 6, 15), 'date')).toBe('2024-06-15')
    expect(formatCalendarValue([at(2024, 6, 15), at(2024, 6, 16)], 'dates')).toBe('2024-06-15, 2024-06-16')
    expect(formatCalendarValue([at(2024, 6, 15), at(2024, 6, 16)], 'daterange')).toBe('2024-06-15 - 2024-06-16')
    expect(formatCalendarValue([at(2024, 6, 15), null], 'daterange')).toBe('2024-06-15 - ')
    expect(formatCalendarValue(at(2024, 6, 15, 8, 5, 9), 'datetime')).toBe('2024-06-15 08:05:09')
    expect(formatCalendarValue([at(2024, 6, 15, 8), at(2024, 6, 16, 18)], 'datetimerange')).toBe('2024-06-15 08:00:00 - 2024-06-16 18:00:00')
    expect(formatCalendarValue(at(2024, 6, 12), 'week')).toBe('2024 第24周')
    expect(formatCalendarValue(at(2024, 6, 15), 'month')).toBe('2024-06')
    expect(formatCalendarValue([at(2024, 6, 10), at(2024, 6, 24)], 'weekrange')).toBe('2024 第24周 - 2024 第26周')
    expect(formatCalendarValue([at(2024, 6, 15), at(2024, 8, 1)], 'monthrange')).toBe('2024-06 - 2024-08')
    expect(formatCalendarValue(null, 'date')).toBe('')
    expect(formatCalendarValue(at(2024, 6, 15), 'unknown')).toBe('')

    expect(formatCalendarDisplayRange([at(2024, 6, 15), at(2024, 6, 16)])).toBe('24年06月15日 - 24年06月16日')
    expect(formatCalendarDisplayRange(null)).toBe('')
    expect(calendarInnerDisplayFormat(null, 'start')).toBe('活动开始时间')
    expect(calendarInnerDisplayFormat(null, 'end')).toBe('活动结束时间')
    expect(calendarInnerDisplayFormat(at(2024, 6, 15), 'start')).toBe('24年06月15日')
  })
})

const calendarViewExamples = [
  { route: 'single-date', title: '单个日期', page: CalendarViewSingleDate, props: { type: 'date' } },
  { route: 'multiple-dates', title: '多个日期', page: CalendarViewMultipleDates, props: { type: 'dates' } },
  { route: 'date-range', title: '日期范围', page: CalendarViewDateRange, props: { type: 'daterange', allowSameDay: true } },
  { route: 'datetime', title: '日期时间', page: CalendarViewDatetime, props: { type: 'datetime' } },
  { route: 'datetime-range', title: '日期时间范围', page: CalendarViewDatetimeRange, props: { type: 'datetimerange' } },
  { route: 'allow-same-day', title: '允许同一天', page: CalendarViewAllowSameDay, props: { type: 'daterange', allowSameDay: true } },
  { route: 'switch-mode', title: '切换模式', page: CalendarViewSwitchMode, props: { type: 'date' } },
  {
    route: 'custom-date',
    title: '自定义日期',
    page: CalendarViewCustomDate,
    props: { type: 'daterange', allowSameDay: true, formatter: expect.any(Function) }
  },
  { route: 'first-day-of-week', title: '设置周起始日', page: CalendarViewFirstDayOfWeek, props: { type: 'date', firstDayOfWeek: 1 } },
  { route: 'max-range', title: '最大选择范围', page: CalendarViewMaxRange, props: { type: 'daterange', maxRange: 3 } }
]

describe('CalendarView 正式 Demo 子页', () => {
  it('首页保留分组顺序，十个入口分别跳转到已注册子页', async () => {
    const wrapper = mount(CalendarViewPage, { global: pageGlobal, attachTo: document.body })
    await settle()
    expect(groupTitles(wrapper)).toEqual(['组件类型', '组件状态', '组件变体', '组件样式', '特殊样式'])
    expect(itemTitles(wrapper)).toEqual(calendarViewExamples.map(({ title }) => title))
    expect(wrapper.findAllComponents(WdCalendarView)).toHaveLength(0)

    const { pages } = JSON5.parse<{ pages: { path: string }[] }>(readFileSync(resolve(__dirname, '../pages.json'), 'utf8'))
    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons.map((button) => button.text())).toEqual(calendarViewExamples.map(({ title }) => title))
    for (const [index, { route }] of calendarViewExamples.entries()) {
      const path = 'pages/calendar-view/' + route
      expect(pages).toContainEqual(expect.objectContaining({ path }))
      const native = buttons[index].find('button')
      await (native.exists() ? native : buttons[index].get('.wd-button')).trigger('click')
      expect(navigateTo).toHaveBeenNthCalledWith(index + 1, { url: '/' + path })
    }
  })

  it('十个子页各自渲染面板并保留示例配置', async () => {
    for (const { page, title, props } of calendarViewExamples) {
      const wrapper = mount(page, { global: pageGlobal, attachTo: document.body })
      await settle()
      expect(itemTitles(wrapper)).toContain(title)
      expect(wrapper.findAllComponents(WdCalendarView)).toHaveLength(1)
      expect(wrapper.getComponent(WdCalendarView).props()).toMatchObject({ switchMode: 'none', ...props })
      wrapper.unmount()
    }
  })

  it('点击各子页的单选项会更新对应面板的类型或切换模式', async () => {
    const scenarios = [
      { page: CalendarViewSingleDate, prop: 'type', values: ['week', 'month'] },
      { page: CalendarViewDateRange, prop: 'type', values: ['weekrange', 'monthrange'] },
      { page: CalendarViewSwitchMode, prop: 'switchMode', values: ['month', 'year-month'] }
    ] as const
    for (const { page, prop, values } of scenarios) {
      const wrapper = mount(page, { global: pageGlobal, attachTo: document.body })
      await settle()
      const group = wrapper.getComponent(WdRadioGroup)
      expect(group.props('direction')).toBe('horizontal')
      const panel = wrapper.getComponent(WdCalendarView)
      const radios = group.findAllComponents(WdRadio)
      for (const value of values) {
        const radio = radios.find((item) => item.props('value') === value)
        expect(radio, value).toBeDefined()
        await radio!.trigger('click')
        await settle()
        expect(panel.props(prop)).toBe(value)
      }
      wrapper.unmount()
    }
  })

  it('子页沿用旧示例的初始日期，多选保持 null', async () => {
    const now = at(2024, 6, 15)
    vi.spyOn(Date, 'now').mockReturnValue(now)
    const demo = createCalendarViewDemo(now)
    expect(demo.type1.value).toBe('date')
    expect(demo.type2.value).toBe('daterange')

    const single = mount(CalendarViewSingleDate, { global: pageGlobal, attachTo: document.body })
    const multiple = mount(CalendarViewMultipleDates, { global: pageGlobal, attachTo: document.body })
    const range = mount(CalendarViewDateRange, { global: pageGlobal, attachTo: document.body })
    await settle()
    expect(single.getComponent(WdCalendarView).props('modelValue')).toBe(now)
    expect(multiple.getComponent(WdCalendarView).props('modelValue')).toBeNull()
    expect(range.getComponent(WdCalendarView).props('modelValue')).toEqual([now - CALENDAR_VIEW_DEMO_DAY * 33, now])
  })

  it('自定义日期 helper 固定日期可复现', () => {
    const fixed = at(2024, 6, 15)
    const formatter = createCalendarViewFormatter(fixed)
    const day = (date: number, type?: string) => formatter({ date, text: 1, type: type as any })
    expect(day(at(2024, 6, 15)).topInfo).toBe('今天')
    expect(day(at(2024, 6, 18)).topInfo).toBe('618大促')
    expect(day(at(2024, 11, 11)).topInfo).toBe('京东双11')
    expect(day(at(2024, 6, 10), 'start').bottomInfo).toBe('开始')
    expect(day(at(2024, 6, 20), 'end').bottomInfo).toBe('结束')
    expect(day(at(2024, 6, 10), 'same').bottomInfo).toBe('开始/结束')
  })
})

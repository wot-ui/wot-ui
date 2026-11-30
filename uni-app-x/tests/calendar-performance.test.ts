import { acknowledgeCalendarScroll } from './calendar-native-scroll-helper'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import CalendarView from '../uni_modules/wot-ui-x/components/wd-calendar-view/wd-calendar-view.vue'
import Month from '../uni_modules/wot-ui-x/components/wd-calendar-view/month/month.vue'
import Year from '../uni_modules/wot-ui-x/components/wd-calendar-view/year/year.vue'
import ConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import * as tokens from '../uni_modules/wot-ui-x/components/wd-calendar-view/local-tokens'
import * as styles from '../uni_modules/wot-ui-x/common/props'
import * as data from '../uni_modules/wot-ui-x/components/wd-calendar-view/calendar-data'
import type { CalendarDayItem, CalendarViewExpose } from '../uni_modules/wot-ui-x/components/wd-calendar-view/types'

enableAutoUnmount(afterEach)
const at = (year: number, month: number, day: number) => new Date(year, month - 1, day).getTime()
const minimum = at(2024, 1, 1)
const selected = at(2024, 6, 15)
const listeners = new Set<() => void>()
const ScrollView = defineComponent({
  props: ['scrollTop'],
  emits: ['scroll'],
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  }
})
const global = { stubs: { 'scroll-view': ScrollView } }
const settle = async () => {
  for (let i = 0; i < 8; i++) await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(selected))
  listeners.clear()
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667, safeAreaInsets: { bottom: 0 } }),
    onWindowResize: (fn: () => void) => listeners.add(fn),
    offWindowResize: (fn: () => void) => listeners.delete(fn)
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Calendar 性能固定输入与结构诊断', () => {
  it('固定默认等长跨度、单月及跨年范围夹具', async () => {
    const single = mount(CalendarView, { props: { minDate: at(2024, 6, 1), maxDate: at(2024, 6, 30), modelValue: selected }, global })
    // 默认值在模块加载时生成；性能输入显式固定为前后半年，避免执行日期影响对照。
    const defaultRange = mount(CalendarView, { props: { modelValue: selected, minDate: at(2023, 12, 15), maxDate: at(2024, 12, 15) }, global })
    const range = mount(CalendarView, {
      props: { type: 'daterange', minDate: minimum, maxDate: at(2026, 1, 1) - 1, modelValue: [at(2024, 12, 30), at(2025, 1, 2)] },
      global
    })
    await settle()
    expect(single.findAllComponents(Month)).toHaveLength(1)
    expect(single.findAll('.wd-month__day')).toHaveLength(30)
    expect(defaultRange.findAllComponents(Month).length).toBeLessThanOrEqual(7)
    expect(defaultRange.props('minDate')).toBe(at(2023, 12, 15))
    expect(defaultRange.props('maxDate')).toBe(at(2024, 12, 15))
    expect(range.findAll('.wd-month__day.is-start')).toHaveLength(1)
    expect(range.findAll('.wd-month__day.is-middle')).toHaveLength(2)
    expect(range.findAll('.wd-month__day.is-end')).toHaveLength(1)
  })

  it.each([1, 5, 10])('%i 年普通路径与 formatter 路径独立计数', async (years) => {
    const props = { minDate: minimum, maxDate: at(2024 + years, 1, 1) - 1, modelValue: selected }
    const resolve = vi.spyOn(tokens, 'resolveCalendarViewTokens')
    const wrapper = mount(CalendarView, { props, global })
    await settle()
    const normal = {
      months: wrapper.findAllComponents(Month).length,
      days: wrapper.findAll('.wd-month__day').length,
      listeners: listeners.size,
      tokenResolutions: resolve.mock.calls.length
    }
    expect(normal.listeners).toBe(1)
    expect(normal.tokenResolutions).toBe(1)
    expect(normal.months).toBeLessThanOrEqual(7)
    expect(normal.days).toBeLessThanOrEqual(217)
    await wrapper.setProps({ modelValue: at(2024, 6, 16) })
    await settle()
    expect(wrapper.findAll('.wd-month__day.is-selected')).toHaveLength(1)
    wrapper.unmount()
    expect(listeners.size).toBe(0)

    const formatter = vi.fn((item: CalendarDayItem) => item)
    const custom = mount(CalendarView, { props: { ...props, formatter }, global })
    await settle()
    const total = [366, 1827, 3653][[1, 5, 10].indexOf(years)]
    expect(custom.findAll('.wd-month__day')).toHaveLength(total)
    expect(formatter).toHaveBeenCalledTimes(total)
    formatter.mockClear()
    await custom.setProps({ modelValue: at(2024, 6, 16) })
    await settle()
    expect(formatter).toHaveBeenCalledTimes(total)
    if (process.env.WOT_CALENDAR_PROFILE) console.log(JSON.stringify({ years, normal, formatterUpdateCalls: formatter.mock.calls.length }))
  })

  it('十年 formatter 全量执行，选择更新复用未被覆盖的日期格布局', async () => {
    const serialize = vi.spyOn(styles, 'styleToString')
    const formatter = vi.fn((item: CalendarDayItem) => ({ ...item, topInfo: item.type === 'selected' ? '选中' : '' }))
    const wrapper = mount(CalendarView, { props: { minDate: minimum, maxDate: at(2034, 1, 1) - 1, modelValue: selected, formatter }, global })
    await settle()
    for (const value of [at(2024, 6, 16), at(2024, 6, 17), selected]) {
      formatter.mockClear()
      serialize.mockClear()
      await wrapper.setProps({ modelValue: value })
      await settle()
      expect(formatter).toHaveBeenCalledTimes(3653)
      expect(serialize.mock.calls.length).toBe(3653 * 3)
      expect(wrapper.findAll('.wd-month__day.is-selected')).toHaveLength(1)
      expect(wrapper.find('.wd-month__day.is-selected .wd-month__day-text').text()).toBe(`${new Date(value).getDate()}`)
      expect(wrapper.findAll('.wd-month__day-top-text').map((node) => node.text())).toEqual(['选中'])
      if (process.env.WOT_CALENDAR_PROFILE)
        console.log(JSON.stringify({ formatterCalls: formatter.mock.calls.length, selectionStyleSerializations: serialize.mock.calls.length }))
    }
  })

  it('布局复用保留 formatter 状态、末行覆盖和外部依赖，并响应主题变化', async () => {
    const label = ref('第一版')
    const disabled = ref(false)
    const lastRow = ref(false)
    const selectedType = ref<CalendarDayItem['type']>('start')
    const formatter = (item: CalendarDayItem) => ({
      ...item,
      topInfo: label.value,
      type: selectedType.value,
      disabled: disabled.value,
      isLastRow: lastRow.value,
      customClass: 'formatted'
    })
    const wrapper = mount(ConfigProvider, {
      props: {
        themeVars: {
          calendarViewColorActive: '#123456',
          calendarViewColorSelected: '#ffffff',
          calendarViewColorDisabled: '#654321',
          calendarViewBorderRadiusActive: '8px',
          calendarViewItemMarginBottom: '9px'
        }
      },
      slots: { default: () => h(CalendarView, { modelValue: selected, minDate: at(2024, 6, 1), maxDate: at(2024, 6, 30), formatter }) },
      global
    })
    await settle()
    const first = () => wrapper.find('.wd-month__day')
    const container = () => (first().find('.wd-month__day-container').element as HTMLElement).style
    const text = () => (first().find('.wd-month__day-text').element as HTMLElement).style
    expect(container().backgroundColor).toBe('rgb(18, 52, 86)')
    expect(container().borderRadius).toBe('8px 0px 0px 8px')
    expect((first().element as HTMLElement).style.marginBottom).toBe('9px')
    selectedType.value = 'end'
    disabled.value = true
    lastRow.value = true
    label.value = '第二版'
    await settle()
    expect(container().borderRadius).toBe('0px 8px 8px 0px')
    expect(text().color).toBe('rgb(101, 67, 33)')
    expect((first().element as HTMLElement).style.marginBottom).toBe('0px')
    expect(first().classes()).toEqual(expect.arrayContaining(['is-disabled', 'is-last-row', 'formatted']))
    expect(first().find('.wd-month__day-top-text').text()).toBe('第二版')
    await wrapper.setProps({
      themeVars: { calendarViewColorActive: '#abcdef', calendarViewColorDisabled: '#112233', calendarViewBorderRadiusActive: '12px' }
    })
    await settle()
    expect(container().backgroundColor).toBe('rgb(171, 205, 239)')
    expect(container().borderRadius).toBe('0px 12px 12px 0px')
    expect(text().color).toBe('rgb(17, 34, 51)')
    disabled.value = false
    selectedType.value = 'start'
    await settle()
    expect(container().borderRadius).toBe('12px 0px 0px 12px')
    expect(first().classes()).not.toContain('is-disabled')
  })

  it('选择变化复用基础日期和布局，周起始日变化才重建', async () => {
    const build = vi.spyOn(data, 'buildMonthDays')
    const wrapper = mount(CalendarView, { props: { minDate: minimum, maxDate: at(2024, 12, 31), modelValue: selected }, global })
    await settle()
    const before = build.mock.calls.length
    const cell = wrapper.find('.wd-month__day')
    const style = cell.attributes('style')
    await wrapper.setProps({ modelValue: at(2024, 6, 16) })
    await settle()
    expect(build).toHaveBeenCalledTimes(before)
    expect(cell.attributes('style')).toBe(style)
    await wrapper.setProps({ firstDayOfWeek: 1 })
    await settle()
    expect(build.mock.calls.length).toBeGreaterThan(before)
  })

  it('本地日期集合归一化同日时间，保留零时间戳和跨夏令时日期', () => {
    const values = [0, at(2024, 3, 9), at(2024, 3, 10), at(2024, 3, 11), at(2024, 3, 10) + 3600000, at(2024, 2, 29)]
    const keys = data.buildSelectedDays(values)
    expect(keys.size).toBe(5)
    for (const value of values) expect(keys.has(data.localDayKey(value))).toBe(true)
    expect(values[0]).toBe(0)
  })

  it.each([100, 1000])('%i 项多选保持输入顺序与本地日期语义', async (count) => {
    const values = Array.from({ length: count }, (_, i) => at(2024, 1, i + 1))
    const wrapper = mount(CalendarView, { props: { type: 'dates', modelValue: values, minDate: minimum, maxDate: at(2034, 1, 1) - 1 }, global })
    await settle()
    const first = wrapper.find('.wd-month__day')
    await first.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([values.slice(1)])
  })

  it('十次首尾往返保持有界，手势不写入滚动命令，外部选择不自动跳转', async () => {
    const wrapper = mount(CalendarView, { props: { minDate: minimum, maxDate: at(2034, 1, 1) - 1, modelValue: selected }, global })
    await settle()
    const scroll = wrapper.findComponent(ScrollView)
    const command = scroll.props('scrollTop')
    for (let i = 0; i < 10; i++) {
      for (const top of [1e9, 0]) {
        scroll.vm.$emit('scroll', { detail: { scrollTop: top } })
        await settle()
        expect(wrapper.findAllComponents(Month).length).toBeLessThanOrEqual(7)
        expect(wrapper.findAll('.wd-month__day').length).toBeLessThanOrEqual(217)
        expect(listeners.size).toBe(1)
        const dates = wrapper.findAllComponents(Month).map((month) => month.props('date'))
        expect(new Set(dates).size).toBe(dates.length)
        expect(scroll.props('scrollTop')).toBe(command)
      }
    }
    expect(wrapper.findAllComponents(Month)[0].props('date')).toBe(minimum)
    expect(wrapper.findAllComponents(Month)[0].find('.wd-month__title').exists()).toBe(false)
    await wrapper.setProps({ modelValue: at(2032, 6, 15) })
    await settle()
    expect(wrapper.findAllComponents(Month)[0].props('date')).toBe(minimum)
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    await acknowledgeCalendarScroll(() => scroll.vm.$emit('scroll', { detail: { scrollTop: scroll.props('scrollTop') } }))
    await settle()
    expect(wrapper.findAllComponents(Month).some((month) => month.props('date') === at(2032, 6, 1))).toBe(true)
    expect(wrapper.findAllComponents(Month)[0].find('.wd-month__title').exists()).toBe(true)
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('pickstart')).toBeUndefined()
    expect(wrapper.emitted('pickend')).toBeUndefined()
  })

  it('formatter 动态增删保留位置，依赖更新和状态覆盖仍生效', async () => {
    const label = ref('第一版')
    const formatter = (item: CalendarDayItem) => ({ ...item, topInfo: label.value, disabled: item.type === 'selected' })
    const wrapper = mount(CalendarView, { props: { minDate: minimum, maxDate: at(2025, 1, 1) - 1, modelValue: selected }, global })
    await settle()
    const top = wrapper.findComponent(ScrollView).props('scrollTop')
    await wrapper.setProps({ formatter })
    await settle()
    expect(wrapper.findAllComponents(Month)).toHaveLength(12)
    expect(wrapper.find('.wd-month__day-top').text()).toBe('第一版')
    expect(wrapper.find('.wd-month__day.is-selected').classes()).toContain('is-disabled')
    label.value = '第二版'
    await settle()
    expect(wrapper.find('.wd-month__day-top').text()).toBe('第二版')
    await wrapper.setProps({ formatter: undefined })
    await settle()
    expect(wrapper.findAllComponents(Month).length).toBeLessThanOrEqual(7)
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(top)
    expect(wrapper.find('.wd-month__day-top').exists()).toBe(false)
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it.each(['date', 'month'] as const)('%s 重复定位仍能切换远端窗口并取消过期请求', async (type) => {
    const wrapper = mount(CalendarView, { props: { type, minDate: minimum, maxDate: at(2034, 1, 1) - 1, modelValue: selected }, global })
    await settle()
    const view = wrapper.vm as unknown as CalendarViewExpose
    const scroll = wrapper.findComponent(ScrollView)
    const initialTop = scroll.props('scrollTop')
    view.scrollIntoView()
    view.scrollIntoView()
    await settle()
    expect(scroll.props('scrollTop')).toBe(initialTop)
    await wrapper.setProps({ modelValue: at(2033, 10, 15) })
    view.scrollIntoView()
    view.scrollIntoView()
    await settle()
    const lastTop = scroll.props('scrollTop')
    expect(lastTop).toBeGreaterThan(initialTop)
    const dates =
      type === 'date'
        ? wrapper.findAllComponents(Month).map((month) => month.props('date'))
        : wrapper.findAllComponents(Year).map((year) => year.props('date'))
    expect(dates).toContain(type === 'date' ? at(2033, 10, 1) : at(2033, 1, 1))
    scroll.vm.$emit('scroll', { detail: { scrollTop: 0 } })
    await settle()
    view.scrollIntoView()
    view.scrollIntoView()
    await settle()
    expect(scroll.props('scrollTop')).toBe(lastTop)
    await wrapper.setProps({ modelValue: selected })
    view.scrollIntoView()
    wrapper.unmount()
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('范围缩小、空范围与固定模式互切都不留下负占位或过期月份', async () => {
    const wrapper = mount(CalendarView, { props: { minDate: minimum, maxDate: at(2034, 1, 1) - 1, modelValue: at(2030, 6, 15) }, global })
    await settle()
    await wrapper.setProps({ maxDate: at(2025, 1, 1) - 1 })
    await settle()
    expect(wrapper.findAllComponents(Month).every((month) => month.props('date') < at(2025, 1, 1))).toBe(true)
    await wrapper.setProps({ minDate: at(2026, 1, 1) })
    await settle()
    expect(wrapper.findAllComponents(Month)).toHaveLength(0)
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(0)
    await wrapper.setProps({ switchMode: 'month' })
    await settle()
    expect(wrapper.findAllComponents(Month)).toHaveLength(0)
    await wrapper.setProps({ maxDate: at(2034, 1, 1) - 1, switchMode: 'none' })
    await settle()
    expect(wrapper.findAllComponents(Month).some((month) => month.props('date') === at(2030, 6, 1))).toBe(true)
    for (const node of wrapper.findAll('.wd-month-panel__spacer')) expect((node.element as HTMLElement).style.height.startsWith('-')).toBe(false)
  })

  it('年份窗口与跨年范围状态独立于挂载的邻年', async () => {
    const wrapper = mount(CalendarView, {
      props: { type: 'monthrange', minDate: minimum, maxDate: at(2034, 1, 1) - 1, modelValue: [at(2024, 6, 1), at(2033, 10, 1)] },
      global
    })
    await settle()
    const scroll = wrapper.findComponent(ScrollView)
    expect(wrapper.findAllComponents(Year).length).toBeLessThanOrEqual(7)
    scroll.vm.$emit('scroll', { detail: { scrollTop: 1e9 } })
    await settle()
    const last = wrapper.findAllComponents(Year).find((year) => year.props('date') === at(2033, 1, 1))!
    expect(last.findAll('.wd-year__month')[0].classes()).toContain('is-middle')
    expect(last.findAll('.wd-year__month')[9].classes()).toContain('is-end')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('九实例独立主题，卸载释放所有面板监听', async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            'div',
            Array.from({ length: 9 }, (_, i) =>
              h(
                ConfigProvider,
                { themeVars: { calendarViewDayHeight: `${60 + i}px` } },
                { default: () => h(CalendarView, { modelValue: selected, minDate: minimum, maxDate: at(2034, 1, 1) - 1 }) }
              )
            )
          )
      }),
      { global }
    )
    await settle()
    expect(listeners.size).toBe(9)
    const panels = wrapper.findAllComponents(CalendarView)
    expect(panels).toHaveLength(9)
    const grids = panels.map((panel) => panel.find('.wd-month__grid').attributes('style'))
    expect(new Set(grids).size).toBe(9)
    wrapper.unmount()
    expect(listeners.size).toBe(0)
  })
})

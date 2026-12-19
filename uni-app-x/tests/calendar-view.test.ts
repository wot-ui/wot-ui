import { acknowledgeCalendarScroll } from './calendar-native-scroll-helper'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, onUpdated, ref, watch } from 'vue'
import WdCalendarView from '../uni_modules/wot-ui-x/components/wd-calendar-view/wd-calendar-view.vue'
import WdCalendarViewMonth from '../uni_modules/wot-ui-x/components/wd-calendar-view/month/month.vue'
import WdCalendarViewMonthPanel from '../uni_modules/wot-ui-x/components/wd-calendar-view/month-panel/month-panel.vue'
import WdCalendarViewYear from '../uni_modules/wot-ui-x/components/wd-calendar-view/year/year.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdDatetimePickerView from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/wd-datetime-picker-view.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import type { CalendarDayItem, CalendarFormatter, CalendarViewExpose } from '../uni_modules/wot-ui-x/components/wd-calendar-view/types'

const isMpWeixin = !process.env.WOT_X_TEST_PLATFORM || process.env.WOT_X_TEST_PLATFORM === 'mp-weixin'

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

type ScrollOffsetQuery = {
  in: () => ScrollOffsetQuery
  select: () => ScrollOffsetQuery
  fields: () => ScrollOffsetQuery
  exec: (callback: (result: { scrollTop: number }[]) => void) => void
}

const scrollWrites: number[] = []
const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction', 'scrollTop'],
  emits: ['scroll'],
  setup(_, { slots }) {
    watch(
      () => _.scrollTop,
      (value: number) => scrollWrites.push(value),
      { immediate: true, flush: 'sync' }
    )
    return () => h('div', { class: 'scroll-view-stub' }, slots.default?.())
  }
})

const global = {
  stubs: {
    'scroll-view': ScrollView,
    'picker-view': NativePickerView,
    'picker-view-column': NativePickerViewColumn
  }
}

const at = (year: number, month: number, date: number, hour = 0, minute = 0, second = 0) =>
  new Date(year, month - 1, date, hour, minute, second).getTime()

const MIN = at(2024, 1, 1)
const MAX = at(2024, 12, 31, 23, 59, 59)

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountView(props: Record<string, unknown> = {}, component: unknown = WdCalendarView) {
  return mount(component as typeof WdCalendarView, {
    props: { modelValue: at(2024, 6, 15), minDate: MIN, maxDate: MAX, ...props },
    global,
    attachTo: document.body
  })
}

function monthCards(wrapper: VueWrapper<any>) {
  return wrapper.findAllComponents(WdCalendarViewMonth)
}

/** 窗口只挂载部分月份，按真实日期找月份，不能以数组下标代表月份。 */
function monthCard(wrapper: VueWrapper<any>, month: number) {
  return monthCards(wrapper).find((card) => new Date(card.props('date')).getMonth() + 1 === month)!
}

function dayCells(wrapper: VueWrapper<any>, month: number) {
  return monthCard(wrapper, month).findAll('.wd-month__day')
}

function dayByText(wrapper: VueWrapper<any>, month: number, text: string) {
  return dayCells(wrapper, month).find((cell) => cell.find('.wd-month__day-text').text() === text)
}

function lastChange(wrapper: VueWrapper<any>, event = 'change') {
  const events = wrapper.emitted(event)
  return events ? events[events.length - 1][0] : undefined
}

function changeCount(wrapper: VueWrapper<any>) {
  return wrapper.emitted('change')?.length || 0
}

beforeEach(() => {
  scrollWrites.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 }, windowHeight: 667, windowWidth: 375 }) })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('CalendarView 默认值与九种类型共用契约', () => {
  it.skipIf(!isMpWeixin)('微信单月样式传输保持有界，动态主题与禁用色仍独立', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { calendarViewDayHeight: '88px', calendarViewDayFontSize: '23px' } },
      slots: { default: () => h(WdCalendarView, { modelValue: at(2024, 1, 20), minDate: at(2024, 1, 10), maxDate: at(2024, 1, 31) }) },
      global
    })
    await settle()
    const month = monthCards(wrapper)[0]
    const bytes = [month, ...month.findAll('[style]')].reduce(
      (size, node) => size + new TextEncoder().encode(node.attributes('style') || '').length,
      0
    )
    expect(bytes).toBeLessThan(12000)
    expect((month.element as HTMLElement).style.getPropertyValue('--wd-calendar-day-height')).toBe('88px')
    expect((month.element as HTMLElement).style.getPropertyValue('--wd-calendar-day-font-size')).toBe('23px')
    expect(dayByText(wrapper, 1, '1')!.find('.wd-month__day-text').attributes('style')).not.toBe(
      dayByText(wrapper, 1, '20')!.find('.wd-month__day-text').attributes('style')
    )
    await wrapper.setProps({ themeVars: { calendarViewDayHeight: '72px', calendarViewDayFontSize: '19px' } })
    await settle()
    expect((month.element as HTMLElement).style.getPropertyValue('--wd-calendar-day-height')).toBe('72px')
    expect((month.element as HTMLElement).style.getPropertyValue('--wd-calendar-day-font-size')).toBe('19px')
  })

  it('七列月份定位不依赖百分比 flex 换行，并响应周起始日', async () => {
    const wrapper = mountView({ modelValue: at(2026, 10, 31), minDate: at(2026, 10, 1), maxDate: at(2026, 10, 31) })
    await settle()
    const cells = () => monthCards(wrapper)[0].findAll('.wd-month__day')
    const style = (index: number) => (cells()[index].element as HTMLElement).style
    expect(style(0).position).toBe('absolute')
    expect(parseFloat(style(0).left)).toBeCloseTo(400 / 7)
    expect(parseFloat(style(30).left)).toBeCloseTo(600 / 7)
    expect(style(30).top).toBe(style(24).top)
    expect(parseFloat(style(3).top)).toBeGreaterThan(parseFloat(style(2).top))
    await wrapper.setProps({ firstDayOfWeek: 1 })
    await settle()
    expect(parseFloat(style(0).left)).toBeCloseTo(300 / 7)
    expect(parseFloat(style(30).left)).toBeCloseTo(500 / 7)
  })

  it('默认 props 与旧版一致', () => {
    const wrapper = mount(WdCalendarView, { props: { modelValue: null }, global, attachTo: document.body })
    const props = wrapper.props()
    expect(props.type).toBe('date')
    expect(props.firstDayOfWeek).toBe(0)
    expect(props.maxRange).toBeUndefined()
    expect(props.rangePrompt).toBeUndefined()
    expect(props.formatter).toBeUndefined()
    expect(props.timeFilter).toBeUndefined()
    expect(props.allowSameDay).toBe(false)
    expect(props.showPanelTitle).toBe(true)
    expect(props.defaultTime).toBe('00:00:00')
    expect(props.panelHeight).toBe(316)
    expect(props.timeItemHeight).toBe(44)
    expect(props.timeVisibleItemCount).toBe(3)
    expect(props.hideSecond).toBe(false)
    expect(props.immediateChange).toBe(false)
    expect(props.switchMode).toBe('none')
    const now = Date.now()
    const minDate = props.minDate as number
    const maxDate = props.maxDate as number
    // 默认区间为“当前日期 -6 个月 ~ +6 个月”，月末回滚由 Date 决定，不写死月份。
    expect(minDate).toBeLessThan(now)
    expect(maxDate).toBeGreaterThan(now)
    expect(now - minDate).toBeGreaterThan(170 * 24 * 60 * 60 * 1000)
    expect(now - minDate).toBeLessThan(190 * 24 * 60 * 60 * 1000)
    expect(typeof props.minDate).toBe('number')
    expect(new Date(props.maxDate as number).getHours()).toBe(23)
    expect(new Date(props.maxDate as number).getMinutes()).toBe(59)
  })

  it('date：平铺月份、首月无标题、选中/禁用/当前状态显式着色', async () => {
    const wrapper = mountView({ minDate: at(2024, 1, 10) })
    await settle()
    expect(monthCards(wrapper).length).toBeLessThanOrEqual(7)
    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 0 } })
    await settle()
    expect(monthCards(wrapper)[0].find('.wd-month__title').exists()).toBe(false)
    expect(monthCards(wrapper)[1].find('.wd-month__title').text()).toBe('2024年2月')

    expect(dayCells(wrapper, 1)).toHaveLength(31)
    const disabled = dayByText(wrapper, 1, '1')!
    expect(disabled.classes()).toContain('is-disabled')
    expect(disabled.find('.wd-month__day-text').attributes('style')).toContain('color:')
    expect(isMpWeixin ? monthCards(wrapper)[0].attributes('style') : disabled.find('.wd-month__day-text').attributes('style')).toMatch(/font-size:/)
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    const selected = dayCells(wrapper, 6).find((cell) => cell.classes().includes('is-selected'))!
    expect(selected.find('.wd-month__day-text').text()).toBe('15')
    expect(selected.find('.wd-month__day-container').attributes('style')).toContain('background-color:')
    expect(selected.find('.wd-month__day-text').attributes('style')).toContain('color:')
  })

  it('date：点击日期回写 modelValue/change，选中后重复点击不再发事件', async () => {
    const wrapper = mountView()
    await settle()
    await dayByText(wrapper, 6, '20')!.trigger('click')
    await settle()

    const value = at(2024, 6, 20)
    expect(lastChange(wrapper)).toEqual({ value })
    expect(wrapper.emitted('update:modelValue')?.pop()).toEqual([value])

    await wrapper.setProps({ modelValue: value })
    await settle()
    const count = changeCount(wrapper)
    await dayByText(wrapper, 6, '20')!.trigger('click')
    expect(changeCount(wrapper)).toBe(count)
  })

  it('date：默认时间写入时间戳并夹在可选区间内', async () => {
    const wrapper = mountView({ modelValue: null, defaultTime: '08:30:15' })
    await settle()
    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 0 } })
    await settle()
    await dayByText(wrapper, 1, '3')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: at(2024, 1, 3, 8, 30, 15) })

    const clamped = mountView({ modelValue: null, defaultTime: '23:59:59', maxDate: at(2024, 3, 31) })
    await settle()
    await dayByText(clamped, 3, '31')!.trigger('click')
    expect(lastChange(clamped)).toEqual({ value: at(2024, 3, 31) })
  })

  it('dates：多选追加/取消，跨月保留其余项并输出连接态', async () => {
    const wrapper = mountView({ type: 'dates', modelValue: [at(2024, 1, 5), at(2024, 2, 6)] })
    await settle()

    await dayByText(wrapper, 1, '9')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 1, 5), at(2024, 2, 6), at(2024, 1, 9)] })

    await wrapper.setProps({ modelValue: [at(2024, 1, 5), at(2024, 2, 6)] })
    await settle()
    await dayByText(wrapper, 1, '5')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 2, 6)] })

    await wrapper.setProps({ modelValue: [at(2024, 6, 10), at(2024, 6, 11), at(2024, 6, 12)] })
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    expect(dayByText(wrapper, 6, '10')!.classes()).toContain('is-start')
    expect(dayByText(wrapper, 6, '11')!.classes()).toContain('is-multiple-middle')
    expect(dayByText(wrapper, 6, '12')!.classes()).toContain('is-end')
  })

  it('dates：清除全部选中后回到空态', async () => {
    const wrapper = mountView({ type: 'dates', modelValue: [at(2024, 6, 15)] })
    await settle()
    await dayByText(wrapper, 6, '15')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [] })
  })

  it('daterange：起点半选背景与完整区间点击', async () => {
    const wrapper = mountView({ type: 'daterange', modelValue: [at(2024, 6, 10), null] })
    await settle()
    expect(dayByText(wrapper, 6, '10')!.classes()).toContain('is-start')
    expect(dayByText(wrapper, 6, '10')!.classes()).toContain('is-without-end')
    expect(dayByText(wrapper, 6, '10')!.findAll('.wd-month__day-half')).toHaveLength(0)

    await dayByText(wrapper, 6, '20')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 10), at(2024, 6, 20)] })

    await wrapper.setProps({ modelValue: [at(2024, 6, 10), at(2024, 6, 20)] })
    await settle()
    expect(dayByText(wrapper, 6, '10')!.findAll('.wd-month__day-half--start')).toHaveLength(1)
    expect(dayByText(wrapper, 6, '15')!.classes()).toContain('is-middle')
    expect(dayByText(wrapper, 6, '20')!.findAll('.wd-month__day-half--end')).toHaveLength(1)
  })

  it('daterange：不允许同日时点击起点无效，允许时得到 same 状态', async () => {
    const wrapper = mountView({ type: 'daterange', modelValue: [at(2024, 6, 10), null] })
    await settle()
    await dayByText(wrapper, 6, '10')!.trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()

    await wrapper.setProps({ allowSameDay: true })
    await settle()
    await dayByText(wrapper, 6, '10')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 10), at(2024, 6, 10)] })

    await wrapper.setProps({ modelValue: [at(2024, 6, 10), at(2024, 6, 10)] })
    await settle()
    expect(dayByText(wrapper, 6, '10')!.classes()).toContain('is-same')
  })

  it('daterange：点击早于起点的日期会重新开区间', async () => {
    const wrapper = mountView({ type: 'daterange', modelValue: [at(2024, 6, 20), null] })
    await settle()
    await dayByText(wrapper, 6, '5')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 5), null] })
  })

  it('daterange：最大范围截断并展示默认提示文案', async () => {
    const wrapper = mountView({ type: 'daterange', modelValue: [at(2024, 6, 10), null], maxRange: 3 })
    await settle()
    await dayByText(wrapper, 6, '20')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 10), at(2024, 6, 12)] })
    await settle()
    expect(document.body.textContent).toContain('选择天数不能超过3天')
  })

  it('daterange：自定义 rangePrompt 覆盖默认文案', async () => {
    const wrapper = mountView({ type: 'daterange', modelValue: [at(2024, 6, 10), null], maxRange: 2, rangePrompt: '最多两天' })
    await settle()
    await dayByText(wrapper, 6, '20')!.trigger('click')
    await settle()
    expect(document.body.textContent).toContain('最多两天')
  })

  it('datetimerange：已选满时点击起止日期只切换时间侧，不重复回写', async () => {
    const wrapper = mountView({ type: 'datetimerange', modelValue: [at(2024, 6, 10, 8), at(2024, 6, 20, 18)] })
    await settle()
    const label = () => wrapper.find('.wd-month-panel__time-text').text()
    expect(label()).toBe('开始')

    await dayByText(wrapper, 6, '10')!.trigger('click')
    expect(changeCount(wrapper)).toBe(0)
    expect(label()).toBe('开始')

    await dayByText(wrapper, 6, '20')!.trigger('click')
    expect(changeCount(wrapper)).toBe(0)
    expect(label()).toBe('结束')

    await dayByText(wrapper, 6, '15')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 15), null] })
  })

  it('datetime：展示时间滚轮并透传过滤、秒与可见项配置', async () => {
    const filter = (column: { type: string; values: number[] }) => (column.type === 'minute' ? [0, 30] : column.values)
    const wrapper = mountView({ type: 'datetime', modelValue: at(2024, 6, 15, 10, 30), timeFilter: filter, hideSecond: true })
    await settle()
    const picker = wrapper.findComponent(WdDatetimePickerView)
    expect(picker.exists()).toBe(true)
    expect(picker.props('type')).toBe('time')
    expect(picker.props('useSecond')).toBe(false)
    expect(picker.props('filter')).toBe(filter)
    expect(picker.props('visibleItemCount')).toBe(3)
    expect(picker.props('itemHeight')).toBe(44)
    expect(document.body.textContent).toContain('10时')
    expect(document.body.textContent).toContain('30分')

    const withSecond = mountView({ type: 'datetime', modelValue: at(2024, 6, 15, 10, 30, 15) })
    await settle()
    expect(withSecond.findComponent(WdDatetimePickerView).props('useSecond')).toBe(true)
    expect(document.body.textContent).toContain('15秒')
  })

  it('datetime：时间滚轮变化回写选中日期的时间', async () => {
    const wrapper = mountView({ type: 'datetime', modelValue: at(2024, 6, 15, 10, 30) })
    await settle()
    const picker = wrapper.findComponent(WdDatetimePickerView)
    picker.vm.$emit('change', { value: '18:45' })
    await settle()
    expect(lastChange(wrapper)).toEqual({ value: at(2024, 6, 15, 18, 45) })
  })

  it('week：按周起始天整周高亮，点击回写周一 + 1 天', async () => {
    const wrapper = mountView({ type: 'week', modelValue: at(2024, 6, 12), firstDayOfWeek: 1 })
    await settle()
    expect(dayByText(wrapper, 6, '10')!.classes()).toContain('is-start')
    expect(dayByText(wrapper, 6, '12')!.classes()).toContain('is-middle')
    expect(dayByText(wrapper, 6, '16')!.classes()).toContain('is-end')

    await dayByText(wrapper, 6, '12')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: at(2024, 6, 11) })
  })

  it('week：周起点为禁用日期时整周不可选', async () => {
    const wrapper = mountView({ type: 'week', modelValue: at(2024, 6, 12), firstDayOfWeek: 1, minDate: at(2024, 6, 11) })
    await settle()
    expect(monthCards(wrapper).length).toBeLessThanOrEqual(7)
    await dayByText(wrapper, 6, '12')!.trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('weekrange：起点后选择终点整周合并；不允许同周时重复点击无效', async () => {
    const wrapper = mountView({ type: 'weekrange', modelValue: [at(2024, 6, 11), null], firstDayOfWeek: 1 })
    await settle()
    await dayByText(wrapper, 6, '12')!.trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()

    await dayByText(wrapper, 6, '20')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 11), at(2024, 6, 18)] })
  })

  it('weekrange：半选值按整周展开（周一起始时高亮周一，而不是回写的周二）', async () => {
    const wrapper = mountView({ type: 'weekrange', modelValue: [at(2024, 6, 11), null], firstDayOfWeek: 1 })
    await settle()
    const classesOf = (text: string) => dayByText(wrapper, 6, text)!.classes()
    expect(classesOf('10')).toContain('is-start')
    expect(classesOf('10')).toContain('is-without-end')
    expect(classesOf('11')).not.toContain('is-start')
  })

  it('weekrange：allowSameDay 允许同周闭合', async () => {
    const wrapper = mountView({ type: 'weekrange', modelValue: [at(2024, 6, 11), null], firstDayOfWeek: 1, allowSameDay: true })
    await settle()
    await dayByText(wrapper, 6, '12')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 11), at(2024, 6, 11)] })
  })

  it('month：年面板 12 个月，点击回写当月首日', async () => {
    const wrapper = mountView({ type: 'month', modelValue: at(2024, 6, 15), minDate: at(2023, 1, 1), maxDate: at(2025, 12, 31) })
    await settle()
    const years = wrapper.findAllComponents(WdCalendarViewYear)
    expect(years).toHaveLength(3)
    const currentYear = years.find((year) => year.text().includes('2024年'))!
    const months = currentYear.findAll('.wd-year__month')
    expect(months).toHaveLength(12)
    expect(months[5].classes()).toContain('is-selected')
    expect(months[5].text()).toBe('6月')

    await months[6].trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: at(2024, 7, 1) })
  })

  it('month：禁用范围外的月份并允许 formatter 改文案', async () => {
    const formatter: CalendarFormatter = (day: CalendarDayItem) => {
      if (day.text === 3) day.topInfo = '活动'
      if (day.text === 4) day.bottomInfo = '满'
      return day
    }
    const wrapper = mountView({ type: 'month', modelValue: at(2024, 6, 15), formatter })
    await settle()
    const months = wrapper.findAllComponents(WdCalendarViewYear)[0].findAll('.wd-year__month')
    expect(months[2].find('.wd-year__month-top').text()).toBe('活动')
    expect(months[3].find('.wd-year__month-bottom').text()).toBe('满')
  })

  it('monthrange：半选、完整区间、超限与 allowSameDay', async () => {
    const wrapper = mountView({ type: 'monthrange', modelValue: [at(2024, 3, 1), null] })
    await settle()
    const cells = wrapper.findAllComponents(WdCalendarViewYear)[0].findAll('.wd-year__month')
    expect(cells[2].classes()).toContain('is-start')
    expect(cells[2].classes()).toContain('is-without-end')

    await cells[5].trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 3, 1), at(2024, 6, 1)] })

    const same = mountView({ type: 'monthrange', modelValue: [at(2024, 3, 1), null] })
    await settle()
    await same.findAllComponents(WdCalendarViewYear)[0].findAll('.wd-year__month')[2].trigger('click')
    expect(same.emitted('change')).toBeUndefined()

    await same.setProps({ allowSameDay: true })
    await settle()
    await same.findAllComponents(WdCalendarViewYear)[0].findAll('.wd-year__month')[2].trigger('click')
    expect(lastChange(same)).toEqual({ value: [at(2024, 3, 1), at(2024, 3, 1)] })

    const limited = mountView({ type: 'monthrange', modelValue: [at(2024, 1, 1), null], maxRange: 2 })
    await settle()
    await limited.findAllComponents(WdCalendarViewYear)[0].findAll('.wd-year__month')[8].trigger('click')
    expect(lastChange(limited)).toEqual({ value: [at(2024, 1, 1), at(2024, 2, 1)] })
    await settle()
    expect(document.body.textContent).toContain('选择月份不能超过2个月')
  })

  it('monthrange：默认时间沿用旧契约（起止都取 defaultTime[0]）', async () => {
    const wrapper = mountView({ type: 'monthrange', modelValue: null, defaultTime: ['08:00:00', '18:00:00'] })
    await settle()
    const cells = () => wrapper.findAllComponents(WdCalendarViewYear)[0].findAll('.wd-year__month')
    await cells()[0].trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 1, 1, 8), null] })
    await wrapper.setProps({ modelValue: [at(2024, 1, 1, 8), null] })
    await settle()
    await cells()[2].trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 1, 1, 8), at(2024, 3, 1, 8)] })
  })

  it('formatter：可改写 topInfo/bottomInfo/type/customClass/disabled', async () => {
    const formatter: CalendarFormatter = (day) => {
      if (day.text === 8) day.topInfo = '今天'
      if (day.text === 9) day.bottomInfo = '开始'
      if (day.text === 10) day.customClass = 'my-day'
      if (day.text === 12) day.disabled = true
      return day
    }
    const wrapper = mountView({ formatter })
    await settle()
    const cells = dayCells(wrapper, 6)
    expect(
      cells
        .find((cell) => cell.find('.wd-month__day-text').text() === '8')!
        .find('.wd-month__day-top')
        .text()
    ).toBe('今天')
    expect(
      cells
        .find((cell) => cell.find('.wd-month__day-text').text() === '9')!
        .find('.wd-month__day-bottom')
        .text()
    ).toBe('开始')
    expect(dayByText(wrapper, 6, '10')!.classes()).toContain('my-day')
    expect(dayByText(wrapper, 6, '12')!.classes()).toContain('is-disabled')

    await dayByText(wrapper, 6, '12')!.trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('switchMode=month：只渲染当前月，控制栏可前后切换', async () => {
    const wrapper = mountView({ switchMode: 'month' })
    await settle()
    expect(monthCards(wrapper)).toHaveLength(1)
    const title = () => wrapper.find('.wd-month-panel__controls-title').text()
    expect(title()).toBe('2024年6月')

    const icons = wrapper.findAllComponents(WdIcon)
    icons[icons.length - 1].vm.$emit('click')
    await settle()
    expect(title()).toBe('2024年7月')

    icons[0].vm.$emit('click')
    await settle()
    expect(title()).toBe('2024年6月')
  })

  it('switchMode=year-month：展示双箭头，可跨年切换并在边界禁用', async () => {
    const wrapper = mountView({ switchMode: 'year-month', modelValue: at(2024, 1, 5), maxDate: at(2025, 12, 31) })
    await settle()
    const icons = wrapper.findAllComponents(WdIcon)
    expect(icons).toHaveLength(4)
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2024年1月')

    icons[3].vm.$emit('click')
    await settle()
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2025年1月')

    // 超出 maxDate 年份后禁用，再点击不变。
    icons[3].vm.$emit('click')
    await settle()
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2025年1月')

    icons[2].vm.$emit('click')
    await settle()
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2025年2月')
  })

  it('showPanelTitle=false 时滚动模式不渲染标题', async () => {
    const wrapper = mountView({ showPanelTitle: false })
    await settle()
    expect(wrapper.find('.wd-month-panel__title').exists()).toBe(false)
  })

  it('当前日期回显为 current 状态，并显式设置文字颜色', async () => {
    const wrapper = mount(WdCalendarView, { props: { modelValue: null }, global, attachTo: document.body })
    await settle()
    const current = wrapper.find('.is-current')
    expect(current.exists()).toBe(true)
    const today = new Date()
    expect(current.find('.wd-month__day-text').text()).toBe(String(today.getDate()))
    expect(current.find('.wd-month__day-text').attributes('style')).toContain('color:')
  })

  it('scrollIntoView：暴露方法把选中月份滚动到可视区域', async () => {
    const wrapper = mountView()
    await settle()
    const scroll = wrapper.findComponent(ScrollView)
    expect(scroll.props('scrollTop')).toBeGreaterThan(0)
    const api = wrapper.vm as unknown as CalendarViewExpose
    api.scrollIntoView()
    await settle()
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBeGreaterThan(0)
  })

  it.each(['date', 'month'] as const)('首次渲染直接定位、重复定位不回顶：%s', async (type) => {
    const wrapper = mountView({ type, minDate: at(2022, 1, 1), maxDate: at(2026, 12, 31) })
    const target = wrapper.findComponent(ScrollView).props('scrollTop') as number
    expect(target).toBeGreaterThan(0)
    expect(scrollWrites).toEqual([target])
    await settle()
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    expect(scrollWrites).toEqual([target])
  })

  it.each(['date', 'month'] as const)('远距离定位提交覆盖指令位置并在原生确认后回收：%s', async (type) => {
    const frames: { top: number; padding: number }[] = []
    const ObservedScroll = defineComponent({
      props: ['scrollTop'],
      setup(props, { slots }) {
        const element = ref<HTMLElement | null>(null)
        onUpdated(() => {
          const spacer = element.value?.querySelector<HTMLElement>('[class$="__spacer"]')
          frames.push({ top: props.scrollTop as number, padding: parseFloat(spacer?.style.height || '0') })
        })
        return () => h('div', { ref: element }, slots.default?.())
      }
    })
    const wrapper = mount(WdCalendarView, {
      props: { type, modelValue: MIN, minDate: MIN, maxDate: at(2033, 12, 31), switchMode: 'none' },
      global: { stubs: { ...global.stubs, 'scroll-view': ObservedScroll } },
      attachTo: document.body
    })
    await settle()
    await wrapper.setProps({ modelValue: at(2033, 12, 31) })
    await settle()
    frames.length = 0
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    const nativeScroll = wrapper.findComponent(ObservedScroll)
    await acknowledgeCalendarScroll(() => nativeScroll.vm.$emit('scroll', { detail: { scrollTop: nativeScroll.props('scrollTop') } }))
    await settle()
    expect(frames.some((frame) => frame.padding > 0)).toBe(true)
    // 每次渲染提交均须覆盖指令位置，不能先移走旧窗口、下一批才滚动。
    expect(frames.every((frame) => frame.padding <= frame.top)).toBe(true)
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it.each(['date', 'month'] as const)('手动滚动后同目标定位从实际位置恢复：%s', async (type) => {
    const wrapper = mountView({ type, minDate: at(2022, 1, 1), maxDate: at(2026, 12, 31) })
    await settle()
    const scroll = wrapper.findComponent(ScrollView)
    const target = scroll.props('scrollTop') as number
    scroll.vm.$emit('scroll', { detail: { scrollTop: 100 } })
    await settle()
    scrollWrites.length = 0
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    expect(scrollWrites).toEqual([100, target])
    expect(scrollWrites.every((top) => top > 0)).toBe(true)
  })

  it.skipIf(process.env.WOT_X_TEST_UTS_PLATFORM !== 'app-android')('原生空布局回报保留月份实例，重开从已观测的零位置恢复选中日期', async () => {
    const wrapper = mountView({ minDate: MIN, maxDate: at(2033, 12, 31), switchMode: 'none' })
    await settle()
    const scroll = wrapper.findComponent(ScrollView)
    const target = scroll.props('scrollTop') as number
    await acknowledgeCalendarScroll(() => scroll.vm.$emit('scroll', { detail: { scrollTop: target, scrollHeight: 48000 } }))
    const cards = monthCards(wrapper).map((card) => card.element)
    scrollWrites.length = 0
    scroll.vm.$emit('scroll', { detail: { scrollTop: 0, scrollHeight: 0 } })
    await settle()
    expect(monthCards(wrapper).length).toBe(cards.length)
    expect(monthCards(wrapper).every((card, index) => card.element === cards[index])).toBe(true)
    expect(scrollWrites).toEqual([0])
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    expect(scrollWrites).toEqual([0, target])
    expect(monthCards(wrapper).length).toBe(cards.length)
    expect(monthCards(wrapper).every((card, index) => card.element === cards[index])).toBe(true)
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('有内容高度的回顶事件仍更新月份窗口', async () => {
    const wrapper = mountView({ minDate: MIN, maxDate: at(2033, 12, 31), switchMode: 'none' })
    await settle()
    const scroll = wrapper.findComponent(ScrollView)
    scroll.vm.$emit('scroll', { detail: { scrollTop: 0, scrollHeight: 48000 } })
    await settle()
    expect(monthCards(wrapper)[0].props('date')).toBe(MIN)
    expect(monthCards(wrapper).length).toBeLessThanOrEqual(7)
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it.skipIf(!isMpWeixin).each(['date', 'month'] as const)('微信隐藏挂载丢失滚动命令后按真实偏移恢复：%s', async (type) => {
    let nativeOffset = 0
    const query: ScrollOffsetQuery = {
      in: vi.fn(() => query),
      select: vi.fn(() => query),
      fields: vi.fn(() => query),
      exec: (callback: (result: { scrollTop: number }[]) => void) => callback([{ scrollTop: nativeOffset }])
    }
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 }, windowHeight: 667, windowWidth: 375 }),
      createSelectorQuery: () => query
    })
    const wrapper = mountView({ type, minDate: at(2022, 1, 1), maxDate: at(2026, 12, 31) })
    const target = wrapper.findComponent(ScrollView).props('scrollTop') as number
    await settle(16)
    // 0 是查询到的真实原生偏移；不是为了触发滚动而构造的回顶命令。
    expect(scrollWrites).toEqual([target, 0, target])
    expect(query.in).toHaveBeenCalled()
    nativeOffset = target
    scrollWrites.length = 0
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle(16)
    expect(scrollWrites).toEqual([])
    nativeOffset = 128
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle(16)
    expect(scrollWrites).toEqual([128, target])
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it.skipIf(!isMpWeixin).each(['date', 'month'] as const)('微信卸载后迟到的偏移查询不再下发滚动：%s', async (type) => {
    const pending: ((result: { scrollTop: number }[]) => void)[] = []
    const query: ScrollOffsetQuery = {
      in: () => query,
      select: () => query,
      fields: () => query,
      exec: (callback: (result: { scrollTop: number }[]) => void) => pending.push(callback)
    }
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 }, windowHeight: 667, windowWidth: 375 }),
      createSelectorQuery: () => query
    })
    const wrapper = mountView({ type, minDate: at(2022, 1, 1), maxDate: at(2026, 12, 31) })
    await settle()
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    expect(pending.length).toBeGreaterThan(0)
    wrapper.unmount()
    scrollWrites.length = 0
    pending.reverse().forEach((resolve) => resolve([{ scrollTop: 0 }]))
    await settle(16)
    expect(scrollWrites).toEqual([])
  })

  it('固定月份首帧使用选中月，定位只计算月内行高', async () => {
    const formatter = vi.fn((item: CalendarDayItem) => item)
    const wrapper = mountView({ switchMode: 'month', formatter })
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2024年6月')
    expect(formatter).toHaveBeenCalledTimes(30)
    await settle()
    expect(formatter).toHaveBeenCalledTimes(30)
    // 6 月 15 日位于第三行，只累计两行的高度与间距。
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(128)
  })

  it('固定年份首帧使用选中年，不累计之前年份的高度', async () => {
    const wrapper = mountView({ type: 'month', switchMode: 'year-month', minDate: at(2022, 1, 1), maxDate: at(2026, 12, 31) })
    expect(wrapper.find('.wd-year-panel__controls-title').text()).toBe('2024年')
    await settle()
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(0)
  })

  it('month 类型走年面板，scrollIntoView 定位到对应年份', async () => {
    const wrapper = mountView({ type: 'month', modelValue: at(2024, 6, 15), minDate: at(2022, 1, 1), maxDate: at(2026, 12, 31) })
    await settle()
    const scroll = wrapper.findComponent(ScrollView)
    // 2022 年高 188，2023 年高 228，2024 年夜标题 40：188 + 228 + 40。
    expect(scroll.props('scrollTop')).toBe(456)
    const api = wrapper.vm as unknown as CalendarViewExpose
    api.scrollIntoView()
    await settle()
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(456)
  })

  it('modelValue 为 null/0 与动态 type 切换', async () => {
    const wrapper = mountView({ modelValue: null })
    await settle()
    expect(wrapper.findAll('.is-selected')).toHaveLength(0)

    await wrapper.setProps({ type: 'datetime', modelValue: 0, minDate: 0, maxDate: at(1970, 3, 31) })
    await settle()
    expect(wrapper.findComponent(WdCalendarViewMonthPanel).exists()).toBe(true)
    const nativeScroll = wrapper.findComponent(ScrollView)
    await acknowledgeCalendarScroll(() => nativeScroll.vm.$emit('scroll', { detail: { scrollTop: nativeScroll.props('scrollTop') } }))
    await settle()
    expect(wrapper.findAllComponents(WdCalendarViewMonth)).toHaveLength(3)
    expect(wrapper.find('.is-selected').find('.wd-month__day-text').text()).toBe('1')

    await wrapper.setProps({ type: 'month', modelValue: null })
    await settle()
    expect(wrapper.findAllComponents(WdCalendarViewYear).length).toBe(1)
  })

  it('switchMode 运行中切换：定位到选中月份，scrollIntoView 回到选中值', async () => {
    const wrapper = mountView()
    await settle()
    expect(monthCards(wrapper).length).toBeLessThanOrEqual(7)

    await wrapper.setProps({ switchMode: 'month' })
    await settle()
    expect(monthCards(wrapper)).toHaveLength(1)
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2024年6月')

    const icons = wrapper.findAllComponents(WdIcon)
    icons[1].vm.$emit('click')
    await settle()
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2024年7月')
    ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
    await settle()
    expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2024年6月')
  })

  it('month 类型运行中切换 switchMode 时定位到选中年份', async () => {
    const wrapper = mountView({ type: 'month', modelValue: at(2024, 6, 15), minDate: at(2022, 1, 1), maxDate: at(2026, 12, 31) })
    await settle()
    expect(wrapper.findAllComponents(WdCalendarViewYear)).toHaveLength(5)

    await wrapper.setProps({ switchMode: 'year-month' })
    await settle()
    expect(wrapper.findAllComponents(WdCalendarViewYear)).toHaveLength(1)
    expect(wrapper.find('.wd-year-panel__controls-title').text()).toBe('2024年')
  })

  it('时间类型切换到非时间类型后收起时间滚轮', async () => {
    const wrapper = mountView({ type: 'datetime', modelValue: at(2024, 6, 15, 10, 30) })
    await settle()
    expect(wrapper.find('.wd-month-panel__time').exists()).toBe(true)

    await wrapper.setProps({ type: 'week', modelValue: at(2024, 6, 12) })
    await settle()
    expect(wrapper.find('.wd-month-panel__time').exists()).toBe(false)
  })

  describe('日期面板越界滚动目标', () => {
    const today = at(2024, 6, 15)
    const before = at(2023, 1, 1)
    const after = at(2025, 1, 1)

    async function readScrollTop(options: Record<string, unknown> = {}) {
      const wrapper = mountView(options)
      await settle()
      const top = wrapper.findComponent(ScrollView).props('scrollTop')
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
      return top
    }

    it('越界、空值及非有限值回到今天，数组忽略无效项且不改变用户选择', async () => {
      vi.spyOn(Date, 'now').mockReturnValue(today)
      const target = await readScrollTop()
      expect(target).toBeGreaterThan(0)
      expect(target).not.toBe(await readScrollTop({ modelValue: MIN }))
      expect(target).not.toBe(await readScrollTop({ modelValue: MAX }))

      for (const modelValue of [undefined, null, NaN, Infinity, -Infinity, before, after, [], [after, before]]) {
        expect(await readScrollTop({ modelValue, type: Array.isArray(modelValue) ? 'daterange' : 'date' })).toBe(target)
      }

      const selected = [at(2024, 9, 10), today]
      expect(await readScrollTop({ modelValue: selected, type: 'dates' })).toBe(target)
      expect(selected).toEqual([at(2024, 9, 10), today])
      expect(await readScrollTop({ modelValue: [null, NaN, Infinity, today], type: 'dates' })).toBe(target)
      expect(await readScrollTop({ modelValue: 0, minDate: 0, maxDate: at(1970, 3, 31) })).toBe(0)
    })

    it.each(['date', 'dates', 'datetime', 'week', 'daterange', 'datetimerange', 'weekrange'])('%s 不因滚动回写用户选择', async (type) => {
      vi.spyOn(Date, 'now').mockReturnValue(today)
      const isArrayType = type === 'dates' || type.includes('range')
      const target = await readScrollTop({ type, modelValue: isArrayType ? [today, today] : today })
      expect(await readScrollTop({ type, modelValue: isArrayType ? [before, after] : before })).toBe(target)
    })

    it.each([before, after])('今天在范围外时夹取今天，系统时间 %s', async (now) => {
      vi.spyOn(Date, 'now').mockReturnValue(now)
      const boundary = now < MIN ? MIN : MAX
      const target = await readScrollTop({ modelValue: boundary })
      for (const modelValue of [null, NaN, Infinity, before, after, [after, before]]) {
        expect(await readScrollTop({ modelValue })).toBe(target)
      }
    })

    it('范围缩小后通过公开方法按最新边界重定位，恢复范围后回到选中日期', async () => {
      vi.spyOn(Date, 'now').mockReturnValue(today)
      const wrapper = mountView()
      await settle()
      const scroll = wrapper.findComponent(ScrollView)
      const original = scroll.props('scrollTop')
      await wrapper.setProps({ minDate: at(2024, 9, 1), maxDate: at(2024, 10, 31) })
      ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
      await settle()
      expect(scroll.props('scrollTop')).toBe(0)
      await wrapper.setProps({ minDate: MIN, maxDate: MAX })
      ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
      await settle()
      expect(scroll.props('scrollTop')).toBe(original)
      expect(wrapper.props('modelValue')).toBe(today)
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it.each(['month', 'year-month'])('固定模式 %s 使用同一回退月份', async (switchMode) => {
      vi.spyOn(Date, 'now').mockReturnValue(today)
      const wrapper = mountView({ modelValue: before, switchMode })
      await settle()
      expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2024年6月')
      expect(monthCards(wrapper)).toHaveLength(1)
      expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(128)
    })

    it.each([
      { minDate: MAX, maxDate: MIN },
      { minDate: NaN, maxDate: MAX },
      { minDate: MIN, maxDate: Infinity },
      { minDate: -Infinity, maxDate: MAX }
    ])('非法范围 %j 不生成月份或触发值变更', async (range) => {
      const wrapper = mountView(range)
      await settle()
      expect(monthCards(wrapper)).toHaveLength(0)
      expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(0)
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })
  })

  it('rpx 主题在窗口变化后同步更新七列坐标和滚动定位，并清理监听', async () => {
    let width = 375
    const listeners = new Set<() => void>()
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: width, windowHeight: 667 }),
      rpx2px: (value: number) => (value * width) / 750,
      onWindowResize: (callback: () => void) => listeners.add(callback),
      offWindowResize: (callback: () => void) => listeners.delete(callback)
    })
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { calendarViewDayHeight: '120rpx', calendarViewItemMarginBottom: '8rpx', calendarViewItemPadding: '10px 16px' } },
      slots: { default: () => h(WdCalendarView, { modelValue: at(2024, 2, 8), minDate: at(2024, 1, 1), maxDate: at(2024, 2, 29) }) },
      global
    })
    await settle()
    expect((dayCells(wrapper, 2)[7].element as HTMLElement).style.top).toBe('64px')
    // 一月五行 316 + 上下 padding 20 + 二月标题 40 + 顶 padding 10 + 第二行 64。
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(450)
    // 实际容器将 450 钳制到内容末尾 396；放大后保留该日期锚点。
    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 396 } })
    width = 750
    listeners.forEach((listener) => listener())
    await settle()
    expect(
      isMpWeixin
        ? (monthCards(wrapper)[1].element as HTMLElement).style.getPropertyValue('--wd-calendar-day-height')
        : (dayCells(wrapper, 2)[7].element as HTMLElement).style.height
    ).toBe('120px')
    expect((dayCells(wrapper, 2)[7].element as HTMLElement).style.top).toBe('128px')
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(722)
    wrapper.unmount()
    expect(listeners.size).toBe(0)
  })

  it('月选择的年份滚动采用 monthHeight，不受 dayHeight 覆盖干扰', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { calendarViewDayHeight: '120px', calendarViewMonthHeight: '70px', calendarViewItemPadding: '10px 16px' } },
      slots: { default: () => h(WdCalendarView, { type: 'month', modelValue: at(2024, 6, 1), minDate: at(2023, 1, 1), maxDate: at(2025, 12, 31) }) },
      global
    })
    await settle()
    // 2023 年 3*70 + 2*4 + padding20，再加 2024 标题40。
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(278)
    expect((wrapper.find('.wd-year__month').element as HTMLElement).style.height).toBe('70px')
  })

  it('主题令牌覆盖会作用到选中态颜色（ConfigProvider）', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { primary6: '#FF0000' } },
      slots: { default: () => h(WdCalendarView, { modelValue: at(2024, 6, 15), minDate: MIN, maxDate: MAX }) },
      global,
      attachTo: document.body
    })
    await settle()
    const selected = wrapper.find('.is-selected .wd-month__day-container')
    expect(selected.attributes('style')).toContain('rgb(255, 0, 0)')
  })

  it('pickstart/pickend 从时间滚轮透传到 view', async () => {
    const wrapper = mountView({ type: 'datetime', modelValue: at(2024, 6, 15, 10, 30) })
    await settle()
    const picker = wrapper.findComponent(WdDatetimePickerView)
    picker.vm.$emit('pickstart')
    picker.vm.$emit('pickend')
    expect(wrapper.emitted('pickstart')).toHaveLength(1)
    expect(wrapper.emitted('pickend')).toHaveLength(1)
  })

  it('滚动模式滚动时更新面板标题索引', async () => {
    const wrapper = mountView()
    await settle()
    expect(wrapper.find('.wd-month-panel__title-text').text()).toBe('2024年6月')

    // 1 月高 316，2 月高 356；350 落在第二个月。
    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 350 } })
    await settle()
    expect(wrapper.find('.wd-month-panel__title-text').text()).toBe('2024年2月')

    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 700 } })
    await settle()
    expect(wrapper.find('.wd-month-panel__title-text').text()).toBe('2024年3月')
  })

  it('点击日期后冒泡值不夹带内部 type 字段（与旧 view 契约一致）', async () => {
    const wrapper = mountView({ type: 'daterange', modelValue: [at(2024, 6, 10), null] })
    await settle()
    await dayByText(wrapper, 6, '20')!.trigger('click')
    expect(lastChange(wrapper)).toEqual({ value: [at(2024, 6, 10), at(2024, 6, 20)] })
    expect(Object.keys(lastChange(wrapper) as object)).toEqual(['value'])
  })
})

describe('Month 内部契约：type 载荷与超限事件', () => {
  function mountMonth(props: Record<string, unknown> = {}) {
    return mount(WdCalendarViewMonth, {
      props: { type: 'daterange', date: at(2024, 6, 1), value: null, minDate: MIN, maxDate: MAX, firstDayOfWeek: 0, ...props },
      global,
      attachTo: document.body
    })
  }

  it('范围点击携带 start/end 侧标记', async () => {
    const wrapper = mountMonth({ value: [at(2024, 6, 10), null] })
    await settle()
    const cell = (text: string) => wrapper.findAll('.wd-month__day').find((item) => item.find('.wd-month__day-text').text() === text)!
    await cell('20').trigger('click')
    expect(wrapper.emitted('change')?.pop()).toEqual([{ value: [at(2024, 6, 10), at(2024, 6, 20)], type: 'end' }])

    await wrapper.setProps({ value: [] })
    await settle()
    await cell('20').trigger('click')
    expect(wrapper.emitted('change')?.pop()).toEqual([{ value: [at(2024, 6, 20), null], type: 'start' }])
  })

  it('超出最大范围时发送 range-limit 事件，文案可用 rangePrompt 覆盖', async () => {
    const wrapper = mountMonth({ value: [at(2024, 6, 10), null], maxRange: 3 })
    await settle()
    const cell = (text: string) => wrapper.findAll('.wd-month__day').find((item) => item.find('.wd-month__day-text').text() === text)!
    await cell('20').trigger('click')
    expect(wrapper.emitted('range-limit')?.pop()).toEqual(['选择天数不能超过3天'])

    await wrapper.setProps({ value: [at(2024, 6, 10), null], rangePrompt: '自定义' })
    await settle()
    await cell('20').trigger('click')
    expect(wrapper.emitted('range-limit')?.pop()).toEqual(['自定义'])
  })

  it('formatter 抛错不阻断渲染，非函数仅提示一次', async () => {
    const wrapper = mountMonth({ formatter: 'not-a-function' })
    await settle()
    expect(wrapper.findAll('.wd-month__day')).toHaveLength(30)
    expect(console.error).toHaveBeenCalled()
  })
})

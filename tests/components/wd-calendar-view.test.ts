import { config, mount } from '@vue/test-utils'
import WdCalendarView from '@/uni_modules/wot-ui/components/wd-calendar-view/wd-calendar-view.vue'
import monthPanel from '@/uni_modules/wot-ui/components/wd-calendar-view/monthPanel/month-panel.vue'
import yearPanel from '@/uni_modules/wot-ui/components/wd-calendar-view/yearPanel/year-panel.vue'
import year from '@/uni_modules/wot-ui/components/wd-calendar-view/year/year.vue'
import month from '@/uni_modules/wot-ui/components/wd-calendar-view/month/month.vue'

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { nextTick, watch } from 'vue'
import { type CalendarFormatter, type CalendarTimeFilter, type CalendarViewExpose } from '@/uni_modules/wot-ui/components/wd-calendar-view/types'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'
config.global.components = { monthPanel, yearPanel, year, month, WdIcon }
describe('WdCalendarView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('基本渲染', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: Date.now()
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.classes()).toContain('wd-calendar-view')
    expect(wrapper.findComponent(monthPanel).exists()).toBe(true)
  })

  test('日期多选', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: [],
        type: 'dates'
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('type')).toBe('dates')
    expect(wrapper.findComponent(monthPanel).exists()).toBe(true)
  })

  test('日期范围选择', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: [],
        type: 'daterange',
        allowSameDay: true
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('type')).toBe('daterange')
    expect(wrapper.props('allowSameDay')).toBe(true)
    expect(wrapper.findComponent(monthPanel).exists()).toBe(true)
  })

  test('周范围选择', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: [],
        type: 'weekrange',
        firstDayOfWeek: 1
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('type')).toBe('weekrange')
    expect(wrapper.props('firstDayOfWeek')).toBe(1)
    expect(wrapper.findComponent(monthPanel).exists()).toBe(true)
  })

  test('月范围选择', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: [],
        type: 'monthrange'
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('type')).toBe('monthrange')
    expect(wrapper.findComponent(yearPanel).exists()).toBe(true)
  })

  test('月选择', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: Date.now(),
        type: 'month'
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('type')).toBe('month')
    expect(wrapper.findComponent(yearPanel).exists()).toBe(true)
  })

  test('日期时间选择', async () => {
    const timeFilter: CalendarTimeFilter = ({ type, values }) => {
      if (type === 'minute') {
        return values.filter((item) => item % 10 === 0)
      }
      return values
    }

    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: Date.now(),
        type: 'datetime',
        hideSecond: true,
        timeFilter
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('type')).toBe('datetime')
    expect(wrapper.props('hideSecond')).toBe(true)
    expect(wrapper.props('timeFilter')).toBeTruthy()
    expect(wrapper.findComponent(monthPanel).exists()).toBe(true)
  })

  test('最大范围限制', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: [],
        type: 'daterange',
        maxRange: 3
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('maxRange')).toBe(3)
  })

  test('自定义格式化', async () => {
    const formatter: CalendarFormatter = (day) => {
      if (day.type === 'start') {
        day.bottomInfo = '开始'
      }
      if (day.type === 'end') {
        day.bottomInfo = '结束'
      }
      return day
    }

    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: [],
        type: 'daterange',
        formatter
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('formatter')).toBeTruthy()
  })

  test('change事件', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: Date.now(),
        type: 'date'
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    const monthPanelWrapper = wrapper.findComponent(monthPanel)

    monthPanelWrapper.vm.$emit('change', { value: Date.now() + 86400000 })

    // 验证事件被触发
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  test('pickstart 和 pickend 事件', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: [],
        type: 'daterange'
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    const monthPanelWrapper = wrapper.findComponent(monthPanel)

    // 模拟月面板的 pickstart 事件
    monthPanelWrapper.vm.$emit('pickstart')

    // 验证 pickstart 事件被触发
    expect(wrapper.emitted('pickstart')).toBeTruthy()

    // 模拟月面板的 pickend 事件
    monthPanelWrapper.vm.$emit('pickend')

    // 验证 pickend 事件被触发
    expect(wrapper.emitted('pickend')).toBeTruthy()
  })

  test('scrollIntoView 方法', async () => {
    // 测试月类型
    const monthWrapper = mount(WdCalendarView, {
      props: {
        modelValue: Date.now(),
        type: 'month'
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    // 调用 scrollIntoView 方法
    monthWrapper.vm.scrollIntoView()

    // 测试日期类型
    const dateWrapper = mount(WdCalendarView, {
      props: {
        modelValue: Date.now(),
        type: 'date'
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    // 调用 scrollIntoView 方法
    dateWrapper.vm.scrollIntoView()
  })

  test('immediateChange 属性', async () => {
    const wrapper = mount(WdCalendarView, {
      props: {
        modelValue: Date.now(),
        type: 'date',
        immediateChange: true
      },
      global: {
        components: {
          monthPanel,
          yearPanel,
          year,
          month
        }
      }
    })

    await nextTick()

    expect(wrapper.props('immediateChange')).toBe(true)
  })
})

describe('Calendar SubComponents', () => {
  const baseDate = new Date(2026, 2, 1).getTime()
  const minDate = new Date(2026, 0, 1).getTime()
  const maxDate = new Date(2026, 11, 31).getTime()

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  test('month: daterange 超过 maxRange 时按上限截断并触发 change', async () => {
    const start = new Date(2026, 2, 1).getTime()
    const wrapper = mount(month as any, {
      props: {
        type: 'daterange',
        date: baseDate,
        value: [start, null],
        minDate,
        maxDate,
        firstDayOfWeek: 0,
        maxRange: 3,
        allowSameDay: true
      }
    })

    await nextTick()
    await wrapper.findAll('.wd-month__day')[9].trigger('click')

    const change = wrapper.emitted('change') as any[]
    expect(change).toBeTruthy()
    expect(change[0][0].value[0]).toBe(start)
    expect(change[0][0].value[1]).toBe(new Date(2026, 2, 3).getTime())
    expect(change[0][0].type).toBe('end')
  })

  test('month: daterange 且不允许同天时点击同一天不触发 change', async () => {
    const start = new Date(2026, 2, 1).getTime()
    const wrapper = mount(month as any, {
      props: {
        type: 'daterange',
        date: baseDate,
        value: [start, null],
        minDate,
        maxDate,
        firstDayOfWeek: 0,
        allowSameDay: false
      }
    })

    await nextTick()
    await wrapper.findAll('.wd-month__day')[0].trigger('click')

    expect(wrapper.emitted('change')).toBeFalsy()
  })

  test('month: week 类型点击日期触发周变更', async () => {
    const wrapper = mount(month as any, {
      props: {
        type: 'week',
        date: baseDate,
        value: new Date(2026, 2, 8).getTime(),
        minDate,
        maxDate,
        firstDayOfWeek: 1,
        allowSameDay: true
      }
    })

    await nextTick()
    await wrapper.findAll('.wd-month__day')[10].trigger('click')

    const change = wrapper.emitted('change') as any[]
    expect(change).toBeTruthy()
    expect(change[0][0].value).toBeTypeOf('number')
  })

  test('month: weekrange 不允许同周时点击同周不触发 change', async () => {
    const start = new Date(2026, 2, 2).getTime()
    const wrapper = mount(month as any, {
      props: {
        type: 'weekrange',
        date: baseDate,
        value: [start, null],
        minDate,
        maxDate,
        firstDayOfWeek: 1,
        allowSameDay: false
      }
    })

    await nextTick()
    await wrapper.findAll('.wd-month__day')[1].trigger('click')
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  test('month: formatter 非函数时输出错误', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mount(month as any, {
      props: {
        type: 'date',
        date: baseDate,
        value: baseDate,
        minDate,
        maxDate,
        firstDayOfWeek: 0,
        formatter: 'invalid'
      }
    })
    expect(errorSpy).toHaveBeenCalledWith('[wot-design] error(wd-calendar-view): the formatter prop of wd-calendar-view should be a function')
    errorSpy.mockRestore()
  })

  test('year: monthrange 超过 maxRange 时按上限截断', async () => {
    const start = new Date(2026, 0, 1).getTime()
    const wrapper = mount(year as any, {
      props: {
        type: 'monthrange',
        date: new Date(2026, 0, 1).getTime(),
        value: [start, null],
        minDate,
        maxDate,
        maxRange: 2,
        allowSameDay: true
      }
    })

    await nextTick()
    await wrapper.findAll('.wd-year__month')[4].trigger('click')

    const change = wrapper.emitted('change') as any[]
    expect(change).toBeTruthy()
    expect(change[0][0].value[0]).toBe(start)
    expect(change[0][0].value[1]).toBe(new Date(2026, 1, 1).getTime())
  })

  test('year: monthrange 且不允许同月时点击同月不触发 change', async () => {
    const start = new Date(2026, 0, 1).getTime()
    const wrapper = mount(year as any, {
      props: {
        type: 'monthrange',
        date: new Date(2026, 0, 1).getTime(),
        value: [start, null],
        minDate,
        maxDate,
        allowSameDay: false
      }
    })

    await nextTick()
    await wrapper.findAll('.wd-year__month')[0].trigger('click')

    expect(wrapper.emitted('change')).toBeFalsy()
  })

  test('month-panel: year-month 模式在边界月份时按钮禁用', async () => {
    const fixedMonth = new Date(2026, 2, 1).getTime()
    const wrapper = mount(monthPanel as any, {
      props: {
        type: 'date',
        value: fixedMonth,
        minDate: fixedMonth,
        maxDate: fixedMonth,
        switchMode: 'year-month'
      }
    })

    await nextTick()
    vi.runAllTimers()
    await nextTick()

    const disabledIcons = wrapper.findAll('.wd-month-panel__control-icon.is-disabled')
    expect(disabledIcons.length).toBeGreaterThanOrEqual(4)
  })

  test('year-panel: year-month 模式在边界年份时按钮禁用', async () => {
    const fixedYear = new Date(2026, 0, 1).getTime()
    const wrapper = mount(yearPanel as any, {
      props: {
        type: 'month',
        value: fixedYear,
        minDate: fixedYear,
        maxDate: fixedYear,
        panelHeight: 320,
        switchMode: 'year-month'
      }
    })

    await nextTick()
    vi.runAllTimers()
    await nextTick()

    const disabledIcons = wrapper.findAll('.wd-year-panel__control-icon.is-disabled')
    expect(disabledIcons.length).toBe(2)
  })

  test('month-panel: datetime 类型 handleTimeChange 触发 change', async () => {
    const value = new Date(2026, 2, 10, 8, 0, 0).getTime()
    const wrapper = mount(monthPanel as any, {
      props: {
        type: 'datetime',
        value,
        minDate,
        maxDate
      }
    })

    await nextTick()
    ;(wrapper.vm as any).handleTimeChange({ value: '12:30:00' })
    vi.advanceTimersByTime(60)
    await nextTick()

    const change = wrapper.emitted('change') as any[]
    expect(change).toBeTruthy()
    expect(change[0][0].value).toBeTypeOf('number')
  })

  test('month-panel: 滚动模式滚动时更新标题索引', async () => {
    const wrapper = mount(monthPanel as any, {
      props: {
        type: 'date',
        value: baseDate,
        minDate: new Date(2026, 0, 1).getTime(),
        maxDate: new Date(2026, 5, 30).getTime(),
        showPanelTitle: true,
        switchMode: 'none'
      }
    })

    await nextTick()
    vi.runAllTimers()
    await nextTick()

    const beforeTitle = wrapper.find('.wd-month-panel__title').text()
    await wrapper.find('.wd-month-panel__container').trigger('scroll', { detail: { scrollTop: 1200 } })
    await nextTick()
    const afterTitle = wrapper.find('.wd-month-panel__title').text()

    expect(beforeTitle).not.toBe('')
    expect(afterTitle).not.toBe('')
  })

  describe('month-panel: 越界滚动目标', () => {
    const today = new Date(2026, 5, 15, 12).getTime()
    const before = new Date(2025, 0, 1).getTime()
    const after = new Date(2027, 0, 1).getTime()

    async function settleScroll() {
      await nextTick()
      await vi.runAllTimersAsync()
      await nextTick()
    }

    function mountView(options: Record<string, unknown> = {}) {
      return mount(WdCalendarView, { props: { modelValue: today, minDate, maxDate, ...options } })
    }

    async function readScrollTop(options: Record<string, unknown> = {}) {
      const wrapper = mountView(options)
      await settleScroll()
      const top = wrapper.findComponent({ name: 'uni-scroll-view' }).props('scrollTop')
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
      return top
    }

    test('越界、空值及非有限值回到今天，数组忽略无效项且不改变用户选择', async () => {
      vi.setSystemTime(today)
      const target = await readScrollTop()
      expect(target).toBeGreaterThan(0)
      expect(target).not.toBe(await readScrollTop({ modelValue: minDate }))
      expect(target).not.toBe(await readScrollTop({ modelValue: maxDate }))

      for (const modelValue of [undefined, null, NaN, Infinity, -Infinity, before, after, [], [after, before]]) {
        expect(await readScrollTop({ modelValue, type: Array.isArray(modelValue) ? 'daterange' : 'date' })).toBe(target)
      }

      const selected = [new Date(2026, 8, 10).getTime(), today]
      expect(await readScrollTop({ modelValue: selected, type: 'dates' })).toBe(target)
      expect(selected).toEqual([new Date(2026, 8, 10).getTime(), today])
      expect(await readScrollTop({ modelValue: [null, NaN, Infinity, today], type: 'dates' })).toBe(target)
      expect(await readScrollTop({ modelValue: 0, minDate: 0, maxDate: new Date(1970, 2, 31).getTime() })).toBe(0)
    })

    test.each(['date', 'dates', 'datetime', 'week', 'daterange', 'datetimerange', 'weekrange'])('%s 不因滚动回写用户选择', async (type) => {
      vi.setSystemTime(today)
      const isArrayType = type === 'dates' || type.includes('range')
      const target = await readScrollTop({ type, modelValue: isArrayType ? [today, today] : today })
      expect(await readScrollTop({ type, modelValue: isArrayType ? [before, after] : before })).toBe(target)
    })

    test.each([before, after])('今天在范围外时夹取今天，系统时间 %s', async (now) => {
      vi.setSystemTime(now)
      const boundary = now < minDate ? minDate : maxDate
      const target = await readScrollTop({ modelValue: boundary })
      for (const modelValue of [null, NaN, Infinity, before, after, [after, before]]) {
        expect(await readScrollTop({ modelValue })).toBe(target)
      }
    })

    test('滚离最小边界后重复定位会重新下发零偏移，且不滚到负值或回写选择', async () => {
      const wrapper = mountView({ modelValue: minDate })
      const scroll = wrapper.findComponent({ name: 'uni-scroll-view' })
      const commands: number[] = []
      const stop = watch(
        () => scroll.props('scrollTop') as number,
        (top) => commands.push(top)
      )
      await settleScroll()
      expect(scroll.props('scrollTop')).toBe(0)
      for (const offset of [3507, 450, 960]) {
        commands.length = 0
        scroll.vm.$emit('scroll', { detail: { scrollTop: offset } })
        ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
        await settleScroll()
        expect(commands).toEqual([offset, 0])
        scroll.vm.$emit('scroll', { detail: { scrollTop: 0 } })
      }
      expect(wrapper.props('modelValue')).toBe(minDate)
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      stop()
      wrapper.unmount()
    })

    test('范围缩小后通过公开方法按最新边界重定位，恢复范围后回到选中日期', async () => {
      vi.setSystemTime(today)
      const wrapper = mountView()
      await settleScroll()
      const scroll = wrapper.findComponent({ name: 'uni-scroll-view' })
      const original = scroll.props('scrollTop')
      await scroll.trigger('scroll', { detail: { scrollTop: 4000 } })
      const nextMin = new Date(2026, 8, 1).getTime()
      await wrapper.setProps({ minDate: nextMin, maxDate: new Date(2026, 9, 31).getTime() })
      ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
      await settleScroll()
      expect(scroll.props('scrollTop')).toBe(0)
      await wrapper.setProps({ minDate, maxDate })
      ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
      await settleScroll()
      expect(scroll.props('scrollTop')).toBe(original)
      expect(wrapper.props('modelValue')).toBe(today)
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
    })

    test('恢复范围时即使未收到最终滚动事件也同步标题，手动滚动仍更新标题', async () => {
      vi.setSystemTime(today)
      const wrapper = mountView({ modelValue: before, maxDate: new Date(2026, 3, 1).getTime() })
      await settleScroll()
      const scroll = wrapper.findComponent({ name: 'uni-scroll-view' })
      const title = () => wrapper.get('.wd-month-panel__title').text()
      await wrapper.setProps({ maxDate })
      scroll.vm.$emit('scroll', { detail: { scrollTop: 0 } })
      ;(wrapper.vm as unknown as CalendarViewExpose).scrollIntoView()
      await settleScroll()
      expect(scroll.props('scrollTop')).toBeGreaterThan(0)
      expect(title()).toBe('2026年6月')
      scroll.vm.$emit('scroll', { detail: { scrollTop: 0 } })
      await nextTick()
      expect(title()).toBe('2026年1月')
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
    })

    test.each(['month', 'year-month'])('固定模式 %s 使用同一回退月份', async (switchMode) => {
      vi.setSystemTime(today)
      const wrapper = mountView({ modelValue: before, switchMode })
      await settleScroll()
      expect(wrapper.find('.wd-month-panel__controls-title').text()).toBe('2026年6月')
      expect(wrapper.findAllComponents(month)).toHaveLength(1)
      expect(wrapper.findComponent({ name: 'uni-scroll-view' }).props('scrollTop')).toBe(128)
      wrapper.unmount()
    })

    test.each([
      { minDate: maxDate, maxDate: minDate },
      { minDate: NaN, maxDate },
      { minDate, maxDate: Infinity },
      { minDate: -Infinity, maxDate }
    ])('非法范围 %j 不生成月份或触发值变更', async (range) => {
      const wrapper = mountView(range)
      await settleScroll()
      expect(wrapper.findAllComponents(month)).toHaveLength(0)
      expect(wrapper.findComponent({ name: 'uni-scroll-view' }).props('scrollTop')).toBe(0)
      expect(wrapper.emitted('change')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
    })
  })
})

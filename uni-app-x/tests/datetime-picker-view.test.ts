import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdDatetimePickerView from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/wd-datetime-picker-view.vue'
import WdPickerView from '../uni_modules/wot-ui-x/components/wd-picker-view/wd-picker-view.vue'
import {
  clampNumber,
  correctValue,
  formatOriginColumns,
  getBoundary,
  getColumnTypes,
  getMonthEndDay,
  getOriginColumns,
  getPickerValue,
  getRanges,
  padZero,
  times,
  updateInnerValue,
  type DatetimeValueOptions
} from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/util'
import type { DatetimePickerViewColumn, DatetimePickerViewOption } from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/types'
import type { PickerOption } from '../uni_modules/wot-ui-x/components/wd-picker-view/types'

enableAutoUnmount(afterEach)

/** 原生 picker-view 的测试替身：保留属性、事件与默认插槽，不模拟原生滚动。 */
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

const globalStubs = { stubs: { 'picker-view': NativePickerView, 'picker-view-column': NativePickerViewColumn } }

/** 本地时间构造，禁止用 `Date.UTC` 或字符串解析，避免时区偏移掩盖错误。 */
const at = (year: number, month: number, date: number, hour = 0, minute = 0, second = 0) =>
  new Date(year, month - 1, date, hour, minute, second).getTime()

const MIN_2020 = at(2020, 1, 1)
const MAX_2030 = at(2030, 12, 31, 23, 59, 59)
const JUNE_2024 = at(2024, 6, 15, 10, 30, 20)

function options(overrides: Partial<DatetimeValueOptions> = {}): DatetimeValueOptions {
  return {
    type: 'datetime',
    minDate: MIN_2020,
    maxDate: MAX_2030,
    minHour: 0,
    maxHour: 23,
    minMinute: 0,
    maxMinute: 59,
    minSecond: 0,
    maxSecond: 59,
    useSecond: false,
    ...overrides
  }
}

function mountView(props: Record<string, unknown> = {}) {
  return mount(WdDatetimePickerView, { props: { modelValue: JUNE_2024, ...props }, global: globalStubs })
}

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function innerPicker(wrapper: ReturnType<typeof mountView>) {
  return wrapper.getComponent(WdPickerView)
}

function nativePicker(wrapper: ReturnType<typeof mountView>) {
  return wrapper.findComponent(NativePickerView)
}

function columnsOf(wrapper: ReturnType<typeof mountView>): DatetimePickerViewOption[][] {
  return innerPicker(wrapper).props('columns') as DatetimePickerViewOption[][]
}

/** 用「值」滚动：先按当前列把目标值换算成原生下标，再触发 change。 */
async function scrollTo(wrapper: ReturnType<typeof mountView>, values: Array<string | number>) {
  const indexes = values.map((value, columnIndex) => {
    const column = columnsOf(wrapper)[columnIndex] || []
    const index = column.findIndex((option) => String(option.value) === String(value))
    expect(index).toBeGreaterThanOrEqual(0)
    return index
  })
  nativePicker(wrapper).vm.$emit('change', { detail: { value: indexes } })
  await settle()
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('日期纯函数：闰年与月末', () => {
  it('getMonthEndDay 覆盖闰年、平年与世纪年', () => {
    expect(getMonthEndDay(2024, 2)).toBe(29)
    expect(getMonthEndDay(2023, 2)).toBe(28)
    expect(getMonthEndDay(2000, 2)).toBe(29)
    expect(getMonthEndDay(1900, 2)).toBe(28)
    expect(getMonthEndDay(2024, 4)).toBe(30)
    expect(getMonthEndDay(2024, 12)).toBe(31)
  })

  it('1 月 31 日切到 2 月时按当年天数纠正到 29/28 日', () => {
    const leap = updateInnerValue([2024, 2, 31, 0, 0], options({ type: 'date' }))
    expect(leap).toBe(at(2024, 2, 29))
    const plain = updateInnerValue([2023, 2, 31, 0, 0], options({ type: 'date' }))
    expect(plain).toBe(at(2023, 2, 28))
  })

  it('日期列在 2 月的候选天数来自真实月末，而不是固定 31 天', () => {
    const leapRanges = getRanges(options({ type: 'date', minDate: at(2024, 1, 1), maxDate: at(2024, 12, 31) }), at(2024, 2, 10))
    const leapDate = leapRanges.find((item) => item.type === 'date')
    expect(leapDate).toEqual({ type: 'date', range: [1, 29] })

    const plainRanges = getRanges(options({ type: 'date', minDate: at(2023, 1, 1), maxDate: at(2023, 12, 31) }), at(2023, 2, 10))
    expect(plainRanges.find((item) => item.type === 'date')).toEqual({ type: 'date', range: [1, 28] })
  })
})

describe('日期纯函数：范围、跨年月与同一天边界', () => {
  it('跨年月时年列覆盖两端年份，月列在两端收紧', () => {
    const ranges = getRanges(options({ type: 'year-month', minDate: at(2023, 6, 1), maxDate: at(2025, 3, 31) }), at(2024, 6, 1))
    expect(ranges).toEqual([
      { type: 'year', range: [2023, 2025] },
      { type: 'month', range: [1, 12] }
    ])

    // 落在最小年份时，月列下界收紧到 6 月。
    const atMinYear = getRanges(options({ type: 'year-month', minDate: at(2023, 6, 1), maxDate: at(2025, 3, 31) }), at(2023, 6, 1))
    expect(atMinYear[1]).toEqual({ type: 'month', range: [6, 12] })

    // 落在最大年份时，月列上界收紧到 3 月。
    const atMaxYear = getRanges(options({ type: 'year-month', minDate: at(2023, 6, 1), maxDate: at(2025, 3, 31) }), at(2025, 1, 1))
    expect(atMaxYear[1]).toEqual({ type: 'month', range: [1, 3] })
  })

  it('上下界同一天时小时列收紧到当天区间', () => {
    const minDate = at(2024, 6, 15, 9, 0, 0)
    const maxDate = at(2024, 6, 15, 18, 45, 0)
    const ranges = getRanges(options({ minDate, maxDate }), at(2024, 6, 15, 12, 0))
    expect(ranges.find((item) => item.type === 'date')).toEqual({ type: 'date', range: [15, 15] })
    expect(ranges.find((item) => item.type === 'hour')).toEqual({ type: 'hour', range: [9, 18] })

    // 选中小时正好落在上界时，分钟列才收紧。
    const atMaxHour = getRanges(options({ minDate, maxDate }), at(2024, 6, 15, 18, 0))
    expect(atMaxHour.find((item) => item.type === 'minute')).toEqual({ type: 'minute', range: [0, 45] })
  })

  it('getBoundary 在年/月/日/时/分逐级命中时才收紧', () => {
    const boundary = getBoundary('max', at(2024, 12, 31, 23, 59), at(2026, 12, 31, 23, 59, 59))
    expect(boundary).toEqual({ year: 2026, month: 12, date: 31, hour: 23, minute: 59, second: 59 })
    expect(getBoundary('min', at(2024, 6, 1), at(2024, 1, 1, 8, 30, 15))).toEqual({
      year: 2024,
      month: 1,
      date: 1,
      hour: 0,
      minute: 0,
      second: 0
    })
  })
})

describe('日期纯函数：0 时间戳与 00:00:00', () => {
  it('0 是合法时间戳，不被当成空值', () => {
    expect(correctValue(0, options({ minDate: 0, maxDate: MAX_2030 }))).toBe(0)
    expect(getPickerValue(0, 'datetime')).toEqual([1970, 1, 1, new Date(0).getHours(), new Date(0).getMinutes()])
    expect(getPickerValue(0, 'date')).toEqual([1970, 1, 1])
  })

  it('time 类型空值回退到 minHour 整点，0 点整不被判为缺失', () => {
    const base = options({ type: 'time', minDate: 0, maxDate: MAX_2030 })
    expect(correctValue('', base)).toBe('00:00')
    expect(correctValue('00:00', base)).toBe('00:00')
    expect(correctValue('', options({ type: 'time', useSecond: true, minHour: 9 }))).toBe('09:00:00')
    expect(correctValue('00:00:00', options({ type: 'time', useSecond: true }))).toBe('00:00:00')
    expect(getPickerValue('00:00:00', 'time', true)).toEqual([0, 0, 0])
  })
})

describe('日期纯函数：秒与越界纠正', () => {
  it('datetime + useSecond 追加秒列，time + useSecond 追加秒列', () => {
    const seconds = getRanges(options({ useSecond: true }), JUNE_2024)
    expect(seconds.map((item) => item.type)).toEqual(['year', 'month', 'date', 'hour', 'minute', 'second'])
    expect(getRanges(options({ type: 'time', useSecond: true }), 0).map((item) => item.type)).toEqual(['hour', 'minute', 'second'])
    expect(getRanges(options({ type: 'date', useSecond: true }), JUNE_2024).map((item) => item.type)).toEqual(['year', 'month', 'date'])

    expect(getPickerValue(at(2024, 6, 15, 10, 30, 20), 'datetime', true)).toEqual([2024, 6, 15, 10, 30, 20])
    expect(updateInnerValue([2024, 6, 15, 10, 30, 20], options({ useSecond: true }))).toBe(at(2024, 6, 15, 10, 30, 20))
  })

  it('typo 越界值夹紧到 min/max，time 各段夹紧并补零', () => {
    expect(correctValue(at(1990, 1, 1), options())).toBe(MIN_2020)
    expect(correctValue(at(2040, 1, 1), options())).toBe(MAX_2030)
    expect(correctValue('25:70', options({ type: 'time' }))).toBe('23:59')
    expect(correctValue('7:5', options({ type: 'time' }))).toBe('07:05')
    expect(correctValue('25:70:70', options({ type: 'time', useSecond: true }))).toBe('23:59:59')
  })

  it('updateInnerValue 越界后同样被夹紧', () => {
    expect(updateInnerValue([2040, 6, 15, 10, 30], options())).toBe(MAX_2030)
    expect(updateInnerValue([1990, 6, 15, 10, 30], options())).toBe(MIN_2020)
  })

  it('padZero/clamp/times 保留旧版语义（0 与负数）', () => {
    expect(padZero(0)).toBe('00')
    expect(padZero('7')).toBe('07')
    expect(padZero('123', 4)).toBe('0123')
    expect(clampNumber(5, 0, 3)).toBe(3)
    expect(times(3, (index) => index + 1)).toEqual([1, 2, 3])
    expect(times(-1, (index) => index)).toEqual([])
  })
})

describe('日期纯函数：列生成与格式化', () => {
  it('getOriginColumns 按范围生成，filter 可裁剪；空列保留为空数组', () => {
    const ranges = [
      { type: 'year' as const, range: [2024, 2026] },
      { type: 'minute' as const, range: [0, 4] }
    ]
    const columns = getOriginColumns(ranges)
    expect(columns[0].values).toEqual([2024, 2025, 2026])
    expect(columns[1].values).toEqual([0, 1, 2, 3, 4])

    const filtered = getOriginColumns(ranges, ({ type, values }) => (type === 'minute' ? values.filter((value) => value % 2 === 0) : values))
    expect(filtered[1].values).toEqual([0, 2, 4])
    expect(getOriginColumns([{ type: 'date', range: [1, 0] }])[0].values).toEqual([])
  })

  it('formatOriginColumns 先 formatter 再 columnFormatter，label 与 value 分离', () => {
    const columns: DatetimePickerViewColumn[] = [
      { type: 'year', values: [2024] },
      { type: 'month', values: [6] }
    ]
    const formatted = formatOriginColumns(columns, (type, value) => `${value}${type === 'year' ? '年' : '月'}`)
    expect(formatted).toEqual([[{ label: '2024年', value: 2024 }], [{ label: '06月', value: 6 }]])

    const withDisabled = formatOriginColumns(columns, undefined, (all) =>
      all.map((column) => column.map((option) => ({ ...option, disabled: option.value > 2023 })))
    )
    expect(withDisabled[0][0]).toMatchObject({ label: '2024', value: 2024, disabled: true })
    expect(withDisabled[1][0]).toMatchObject({ label: '06', value: 6, disabled: false })
  })

  it('默认 label 补零但 value 保留数字，避免展示与回写混淆', () => {
    expect(formatOriginColumns([{ type: 'hour', values: [7, 12] }])[0]).toEqual([
      { label: '07', value: 7 },
      { label: '12', value: 12 }
    ])
  })

  it('getColumnTypes 各类型列顺序固定', () => {
    expect(getColumnTypes('datetime', false)).toEqual(['year', 'month', 'date', 'hour', 'minute'])
    expect(getColumnTypes('datetime', true)).toEqual(['year', 'month', 'date', 'hour', 'minute', 'second'])
    expect(getColumnTypes('time', false)).toEqual(['hour', 'minute'])
    expect(getColumnTypes('time', true)).toEqual(['hour', 'minute', 'second'])
    expect(getColumnTypes('date', false)).toEqual(['year', 'month', 'date'])
    expect(getColumnTypes('year-month', false)).toEqual(['year', 'month'])
    expect(getColumnTypes('year', false)).toEqual(['year'])
  })
})

describe('DatetimePickerView 公共 API', () => {
  it('公开原始列可修改而不污染后续结果，filter 仍逐次调用', async () => {
    const wrapper = mountView({ type: 'time', modelValue: '09:01' })
    const first = wrapper.vm.getOriginColumns()
    first[0].values.length = 0
    expect(wrapper.vm.getOriginColumns()[0].values).not.toHaveLength(0)
    await wrapper.setProps({ modelValue: '10:02' })
    expect(wrapper.vm.getOriginColumns()[0].values).toEqual(Array.from({ length: 24 }, (_, index) => index))
    const filter = vi.fn(({ values }: { values: number[] }) => values)
    await wrapper.setProps({ filter })
    filter.mockClear()
    wrapper.vm.getOriginColumns()
    wrapper.vm.getOriginColumns()
    expect(filter).toHaveBeenCalledTimes(4)
  })
  it('默认值与旧版一致', async () => {
    const wrapper = mountView()
    await settle()
    expect(wrapper.props()).toMatchObject({
      customClass: '',
      customStyle: '',
      itemHeight: 44,
      visibleItemCount: 6,
      valueKey: 'value',
      labelKey: 'label',
      type: 'datetime',
      minHour: 0,
      maxHour: 23,
      minMinute: 0,
      maxMinute: 59,
      useSecond: false,
      minSecond: 0,
      maxSecond: 59,
      immediateChange: false
    })
    expect(wrapper.props('filter')).toBeUndefined()
    expect(wrapper.props('formatter')).toBeUndefined()
    expect(wrapper.props('columnFormatter')).toBeUndefined()
    expect(wrapper.props('boundaryMinDate')).toBeUndefined()
    expect(wrapper.props('boundaryMaxDate')).toBeUndefined()

    const minDate = wrapper.props('minDate') as number
    expect(new Date(minDate).getFullYear()).toBe(new Date().getFullYear() - 10)
    expect(new Date(minDate).getMonth()).toBe(0)
    expect(new Date(minDate).getDate()).toBe(1)
    const maxDate = wrapper.props('maxDate') as number
    expect(new Date(maxDate).getFullYear()).toBe(new Date().getFullYear() + 10)
    expect(new Date(maxDate).getMonth()).toBe(11)
    expect(new Date(maxDate).getDate()).toBe(31)

    expect(typeof (wrapper.vm as unknown as Record<string, unknown>).correctValue).toBe('function')
    expect(typeof (wrapper.vm as unknown as Record<string, unknown>).getOriginColumns).toBe('function')
    expect(typeof (wrapper.vm as unknown as Record<string, unknown>).getSelectedOptions).toBe('function')
  })

  it('customClass/customStyle 透传给 PickerView，itemHeight/visibleItemCount 生效', async () => {
    const wrapper = mountView({ customClass: 'my-dt-view', customStyle: 'margin-top:6px;', itemHeight: 50, visibleItemCount: 4 })
    await settle()
    const inner = innerPicker(wrapper)
    expect(inner.props('customClass')).toBe('my-dt-view')
    expect(inner.props('customStyle')).toBe('margin-top:6px;')
    expect(inner.props('itemHeight')).toBe(50)
    expect(inner.props('visibleItemCount')).toBe(4)
  })

  it('各类型列数与旧版一致', async () => {
    const cases: Array<[Record<string, unknown>, number]> = [
      [{ type: 'datetime', modelValue: JUNE_2024 }, 5],
      [{ type: 'datetime', modelValue: JUNE_2024, useSecond: true }, 6],
      [{ type: 'date', modelValue: JUNE_2024 }, 3],
      [{ type: 'year-month', modelValue: JUNE_2024 }, 2],
      [{ type: 'year', modelValue: JUNE_2024 }, 1],
      [{ type: 'time', modelValue: '10:30' }, 2],
      [{ type: 'time', modelValue: '10:30:20', useSecond: true }, 3]
    ]
    for (const [props, count] of cases) {
      const wrapper = mountView(props)
      await settle()
      expect(columnsOf(wrapper).length).toBe(count)
    }
  })

  it('默认 label 为两位补零文本，value 保持数字', async () => {
    const wrapper = mountView({ modelValue: at(2024, 6, 5, 7, 8) })
    await settle()
    const columns = columnsOf(wrapper)
    const labels = columns.map((column, index) => column.find((option) => String(option.value) === String([2024, 6, 5, 7, 8][index]))!.label)
    expect(labels).toEqual(['2024', '06', '05', '07', '08'])
    expect(wrapper.vm.getSelectedOptions()).toEqual([
      { label: '2024', value: 2024 },
      { label: '06', value: 6 },
      { label: '05', value: 5 },
      { label: '07', value: 7 },
      { label: '08', value: 8 }
    ])
  })

  it('formatter 按列类型改 label，不改 value', async () => {
    const formatter = (type: string, value: string) => `${value}${type === 'month' ? '月' : ''}`
    const wrapper = mountView({ modelValue: at(2024, 6, 5, 7, 8), formatter })
    await settle()
    expect(columnsOf(wrapper)[1].find((option) => option.value === 6)).toEqual({ label: '06月', value: 6 })
    expect(wrapper.vm.getSelectedOptions()).toEqual([
      { label: '2024', value: 2024 },
      { label: '06月', value: 6 },
      { label: '05', value: 5 },
      { label: '07', value: 7 },
      { label: '08', value: 8 }
    ])
  })

  it('filter 裁剪列，空列不伪造占位项', async () => {
    const wrapper = mountView({
      modelValue: at(2024, 6, 5, 7, 10),
      filter: ({ type, values }: { type: string; values: number[] }) => (type === 'minute' ? values.filter((value) => value % 5 === 0) : values)
    })
    await settle()
    expect(columnsOf(wrapper)[4].map((option) => option.value)).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])

    const empty = mountView({
      modelValue: at(2024, 6, 5, 7, 10),
      filter: ({ type, values }: { type: string; values: number[] }) => (type === 'date' ? [] : values)
    })
    await settle()
    expect(columnsOf(empty)[2]).toEqual([])
    expect(empty.findAll('.wd-picker-view__column').length).toBe(4)
  })

  it('filter 剔除当前项后由 PickerView 回退到首个可用项', async () => {
    const wrapper = mountView({
      modelValue: at(2024, 6, 5, 7, 3),
      filter: ({ type, values }: { type: string; values: number[] }) => (type === 'minute' ? values.filter((value) => value >= 10) : values)
    })
    await settle()
    expect(columnsOf(wrapper)[4][0].value).toBe(10)
    expect(wrapper.vm.getSelectedOptions()).toEqual([
      { label: '2024', value: 2024 },
      { label: '06', value: 6 },
      { label: '05', value: 5 },
      { label: '07', value: 7 },
      { label: '10', value: 10 }
    ])
  })

  it('自定义 valueKey/labelKey 同时写入自定义键，滚轮可渲染且按自定义键取值', async () => {
    const wrapper = mountView({ modelValue: JUNE_2024, valueKey: 'v', labelKey: 'l' })
    await settle()
    const yearOption = columnsOf(wrapper)[0].find((option) => option.value === 2024)!
    expect(yearOption).toMatchObject({ value: 2024, label: '2024', v: 2024, l: '2024' })
    expect(innerPicker(wrapper).props('valueKey')).toBe('v')
    expect(innerPicker(wrapper).props('labelKey')).toBe('l')
    expect(wrapper.vm.getSelectedOptions()).toEqual([
      { value: 2024, label: '2024', v: 2024, l: '2024' },
      { value: 6, label: '06', v: 6, l: '06' },
      { value: 15, label: '15', v: 15, l: '15' },
      { value: 10, label: '10', v: 10, l: '10' },
      { value: 30, label: '30', v: 30, l: '30' }
    ])
  })

  it('columnFormatter 改写整列（可写入 disabled），不影响内部值', async () => {
    const columnFormatter = (columns: DatetimePickerViewOption[][]) =>
      columns.map((column, index) => column.map((option) => ({ ...option, disabled: index === 0 && option.value > 2025 })))
    const wrapper = mountView({ modelValue: at(2024, 6, 5, 7, 8), columnFormatter })
    await settle()
    const yearColumn = columnsOf(wrapper)[0]
    expect(yearColumn.find((option) => option.value === 2024)!.disabled).toBe(false)
    expect(yearColumn.find((option) => option.value === 2030)!.disabled).toBe(true)
  })
})

describe('DatetimePickerView 初始化与变更', () => {
  it('空字符串初值纠正为 minDate，并发出一次 update:modelValue 与 change', async () => {
    const wrapper = mountView({ modelValue: '', minDate: MIN_2020, maxDate: MAX_2030 })
    await settle()
    const updates = wrapper.emitted('update:modelValue')!
    const changes = wrapper.emitted('change')!
    // 旧版 immediate watch + onBeforeMount 会初始化两次；这里只保留一次。
    expect(updates).toHaveLength(1)
    expect(changes).toHaveLength(1)
    expect(updates[0][0]).toBe(MIN_2020)
    expect(changes[0][0]).toMatchObject({ value: MIN_2020 })
    expect((changes[0][0] as { columns: DatetimePickerViewColumn[] }).columns.map((column) => column.type)).toEqual([
      'year',
      'month',
      'date',
      'hour',
      'minute'
    ])
  })

  it('合法初值不产生初始化事件', async () => {
    const wrapper = mountView({ modelValue: JUNE_2024 })
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('滚动后先 update:modelValue 再 change，值按列构造', async () => {
    const log: string[] = []
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(WdDatetimePickerView, {
              modelValue: JUNE_2024,
              minDate: MIN_2020,
              maxDate: MAX_2030,
              'onUpdate:modelValue': (value: string | number) => log.push(`update:${value}`),
              onChange: (payload: { value: string | number }) => log.push(`change:${payload.value}`)
            })
        }
      }),
      { global: globalStubs }
    )
    await settle()
    const indexes = [2, 4, 8, 12, 20]
    wrapper.findComponent(NativePickerView).vm.$emit('change', { detail: { value: indexes } })
    await settle()
    const expected = at(2022, 5, 9, 12, 20)
    expect(log).toEqual([`update:${expected}`, `change:${expected}`])
  })

  it('切换月份后日期列按当月天数收缩，选中日不越界', async () => {
    const wrapper = mountView({ modelValue: at(2024, 1, 31), minDate: at(2024, 1, 1), maxDate: at(2024, 12, 31) })
    await settle()
    await scrollTo(wrapper, [2024, 2, 31])
    expect(wrapper.emitted('update:modelValue')!.at(-1)![0]).toBe(at(2024, 2, 29))
    expect(columnsOf(wrapper)[2].map((option) => option.value)).toContain(29)
    expect(columnsOf(wrapper)[2].map((option) => option.value)).not.toContain(30)
  })

  it('切换年份跨到闰年 2 月时日期列同步变化', async () => {
    const wrapper = mountView({ modelValue: at(2023, 2, 28), minDate: at(2020, 1, 1), maxDate: at(2030, 12, 31) })
    await settle()
    expect(columnsOf(wrapper)[2].map((option) => option.value)).toContain(28)
    expect(columnsOf(wrapper)[2].map((option) => option.value)).not.toContain(29)

    await scrollTo(wrapper, [2024, 2, 28])
    expect(columnsOf(wrapper)[2].map((option) => option.value)).toContain(29)
  })

  it('time 类型滚动后串联 HH:mm:ss，并在 useSecond 下更新秒', async () => {
    const wrapper = mountView({ modelValue: '10:30:20', type: 'time', useSecond: true })
    await settle()
    await scrollTo(wrapper, [8, 5, 3])
    expect(wrapper.emitted('update:modelValue')!.at(-1)![0]).toBe('08:05:03')
  })

  it('外部 modelValue 更新后重新生成列并同步选中', async () => {
    const wrapper = mountView({ modelValue: at(2024, 6, 15, 10, 30) })
    await settle()
    await wrapper.setProps({ modelValue: at(2025, 3, 8, 9, 5) })
    await settle()
    expect(wrapper.vm.getSelectedOptions()).toEqual([
      { label: '2025', value: 2025 },
      { label: '03', value: 3 },
      { label: '08', value: 8 },
      { label: '09', value: 9 },
      { label: '05', value: 5 }
    ])
  })

  it('动态切换 type 与 useSecond 立即重建列', async () => {
    const wrapper = mountView({ modelValue: at(2024, 6, 15, 10, 30) })
    await settle()
    expect(columnsOf(wrapper).length).toBe(5)

    await wrapper.setProps({ type: 'date' })
    await settle()
    expect(columnsOf(wrapper).length).toBe(3)

    await wrapper.setProps({ type: 'datetime', useSecond: true })
    await settle()
    expect(columnsOf(wrapper).length).toBe(6)

    await wrapper.setProps({ type: 'time', useSecond: false, modelValue: '10:30' })
    await settle()
    expect(columnsOf(wrapper).length).toBe(2)
  })

  it('pickerstart/pickend 原样透传，无载荷', async () => {
    const wrapper = mountView()
    await settle()
    nativePicker(wrapper).vm.$emit('pickstart')
    nativePicker(wrapper).vm.$emit('pickend')
    await settle()
    expect(wrapper.emitted('pickstart')).toEqual([[]])
    expect(wrapper.emitted('pickend')).toEqual([[]])
  })

  it('correctValue/getOriginColumns/getSelectedOptions 公开方法可用', async () => {
    const wrapper = mountView({ modelValue: JUNE_2024, minDate: MIN_2020, maxDate: MAX_2030 })
    await settle()
    expect(wrapper.vm.correctValue(at(2040, 1, 1))).toBe(MAX_2030)
    const origin = wrapper.vm.getOriginColumns()
    expect(origin.map((column: DatetimePickerViewColumn) => column.type)).toEqual(['year', 'month', 'date', 'hour', 'minute'])
    expect(origin[0].values).toContain(2024)
    const selected = wrapper.vm.getSelectedOptions() as PickerOption[]
    expect(selected.map((option) => option.value)).toEqual([2024, 6, 15, 10, 30])
  })
})

describe('DatetimePickerView 验收回归', () => {
  it('非法日期和缺失分钟有确定的有效回退', () => {
    expect(correctValue('bad-date', options())).toBe(MIN_2020)
    expect(correctValue('bad:time', options({ type: 'time', minHour: 8, minMinute: 10 }))).toBe('08:10')
    expect(times(Number.NaN, (i) => i)).toEqual([])
    expect(getPickerValue(JUNE_2024, 'year')).toEqual([2024])
  })

  it('动态缩紧日期边界同步修正模型与滚轮，载荷使用最终列', async () => {
    const wrapper = mountView()
    await settle()
    const minimum = at(2025, 3, 10)
    await wrapper.setProps({ minDate: minimum })
    await settle()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([minimum])
    expect(innerPicker(wrapper).props('modelValue')).toEqual([2025, 3, 10, 0, 0])
    const change = wrapper.emitted('change')?.at(-1)?.[0] as { columns: DatetimePickerViewColumn[] }
    expect(change.columns[0].values[0]).toBe(2025)
    expect(change.columns[1].values[0]).toBe(3)
  })

  it('filter 移除当前分钟时对外模型也选择可用值', async () => {
    const wrapper = mountView({ modelValue: at(2024, 6, 15, 10, 32) })
    await settle()
    await wrapper.setProps({
      filter: ({ type, values }: DatetimePickerViewColumn) => (type === 'minute' ? values.filter((v) => v % 5 === 0) : values)
    })
    await settle()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([at(2024, 6, 15, 10, 30)])
    expect(innerPicker(wrapper).props('modelValue')).toEqual([2024, 6, 15, 10, 30])
  })

  it('boundaryMinDate 和 boundaryMaxDate 与日期范围取交集', async () => {
    const wrapper = mountView({ modelValue: at(2024, 1, 1), boundaryMinDate: at(2024, 5, 1), boundaryMaxDate: at(2024, 6, 1) })
    await settle()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([at(2024, 5, 1)])
    expect(columnsOf(wrapper)[1].map((option) => option.value)).toEqual([5, 6])
  })
})

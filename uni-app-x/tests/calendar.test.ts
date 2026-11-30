import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, watch } from 'vue'
import WdCalendar from '../uni_modules/wot-ui-x/components/wd-calendar/wd-calendar.vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCalendarView from '../uni_modules/wot-ui-x/components/wd-calendar-view/wd-calendar-view.vue'
import WdDatetimePickerView from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/wd-datetime-picker-view.vue'
import WdTabs from '../uni_modules/wot-ui-x/components/wd-tabs/wd-tabs.vue'
import WdTag from '../uni_modules/wot-ui-x/components/wd-tag/wd-tag.vue'
import type { CalendarExpose } from '../uni_modules/wot-ui-x/components/wd-calendar/types'
import type { CalendarFormatValue } from '../uni_modules/wot-ui-x/components/wd-calendar-view/types'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({
  show: [] as (() => void)[],
  hide: [] as (() => void)[],
  resize: [] as (() => void)[],
  unload: [] as (() => void)[]
}))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onResize: (callback: () => void) => pageHooks.resize.push(callback),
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

async function settle(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountCalendar(props: Record<string, unknown> = {}) {
  return mount(WdCalendar, {
    props: { modelValue: at(2024, 6, 15), minDate: MIN, maxDate: MAX, ...props },
    global,
    attachTo: document.body
  })
}

async function openCalendar(wrapper: VueWrapper<any>) {
  const api = wrapper.vm as unknown as CalendarExpose
  api.open()
  await settle()
}

function sheet(wrapper: VueWrapper<any>) {
  return wrapper.findComponent(WdActionSheet)
}

function view(wrapper: VueWrapper<any>) {
  return wrapper.findComponent(WdCalendarView)
}

function confirmButton(wrapper: VueWrapper<any>) {
  return wrapper.find('.wd-calendar__confirm-btn-wrapper').findComponent(WdButton)
}

function rangeTexts(wrapper: VueWrapper<any>) {
  return wrapper.findAll('.wd-calendar__range-text').map((item) => item.text())
}

async function clickConfirm(wrapper: VueWrapper<any>) {
  confirmButton(wrapper).vm.$emit('click')
  await settle()
}

async function cancelBySheet(wrapper: VueWrapper<any>, triggerAfterLeave = true) {
  sheet(wrapper).vm.$emit('update:modelValue', false)
  await settle()
  if (triggerAfterLeave) {
    sheet(wrapper).vm.$emit('after-leave')
    await settle()
  }
}

function lastEvent(wrapper: VueWrapper<any>, event: string) {
  const events = wrapper.emitted(event)
  return events ? events[events.length - 1][0] : undefined
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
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

describe('Calendar 默认值与弹层契约', () => {
  it('动画结束不把已定位的月份回顶，重开仍恢复选中日期', async () => {
    const wrapper = mountCalendar({ rootPortal: false })
    await openCalendar(wrapper)
    const scroll = wrapper.findComponent(ScrollView)
    const target = scroll.props('scrollTop') as number
    expect(target).toBeGreaterThan(0)
    expect(scrollWrites).toEqual([target])
    sheet(wrapper).vm.$emit('after-enter')
    await settle()
    expect(scrollWrites).toEqual([target])

    scroll.vm.$emit('scroll', { detail: { scrollTop: 800 } })
    await settle()
    await cancelBySheet(wrapper)
    scrollWrites.length = 0
    await openCalendar(wrapper)
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(target)
    expect(scrollWrites.every((top) => top === 800 || top === target)).toBe(true)
    sheet(wrapper).vm.$emit('after-enter')
    await settle()
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(target)
    expect(scrollWrites).not.toContain(-1)
    expect(scrollWrites).not.toContain(0)
  })

  it('默认 props 与旧版一致，中文标题/确认文案', async () => {
    const wrapper = mountCalendar()
    await settle()
    const props = wrapper.props()
    expect(props.type).toBe('date')
    expect(props.firstDayOfWeek).toBe(0)
    expect(props.closeOnClickModal).toBe(true)
    expect(props.zIndex).toBe(15)
    expect(props.showConfirm).toBe(true)
    expect(props.ellipsis).toBe(false)
    expect(props.showTypeSwitch).toBe(false)
    expect(props.shortcuts).toEqual([])
    expect(props.safeAreaInsetBottom).toBe(true)
    expect(props.customViewClass).toBe('')
    expect(props.immediateChange).toBe(false)
    expect(props.rootPortal).toBe(false)
    expect(props.visible).toBe(false)
    expect(props.panelHeight).toBe(316)
    expect(props.showPanelTitle).toBe(true)
    expect(props.switchMode).toBe('none')
    expect(props.duration).toBe(200)
    expect(props.title).toBeUndefined()
    expect(props.confirmText).toBeUndefined()
    expect(props.defaultTime).toBeUndefined()
    expect(props.innerDisplayFormat).toBeUndefined()
    expect(props.onShortcutsClick).toBeUndefined()
    expect(props.beforeConfirm).toBeUndefined()
    expect(sheet(wrapper).props('title')).toBe('选择日期')

    await openCalendar(wrapper)
    expect(confirmButton(wrapper).text()).toBe('确定')
    expect(sheet(wrapper).props('zIndex')).toBe(15)
    expect(sheet(wrapper).props('safeAreaInsetBottom')).toBe(true)
    expect(sheet(wrapper).props('closeOnClickModal')).toBe(true)
    expect(sheet(wrapper).props('rootPortal')).toBe(false)
    expect(sheet(wrapper).props('duration')).toBe(200)
  })

  it('visible 双向：外部打开/关闭同步 update:visible、open 与 cancel', async () => {
    const wrapper = mountCalendar()
    await settle()
    expect(sheet(wrapper).props('modelValue')).toBe(false)
    expect(wrapper.find('.wd-calendar__view').exists()).toBe(false)

    await wrapper.setProps({ visible: true })
    await settle()
    expect(sheet(wrapper).props('modelValue')).toBe(true)
    expect(wrapper.emitted('open')).toHaveLength(1)
    expect(wrapper.emitted('update:visible')?.pop()).toEqual([true])
    expect(wrapper.find('.wd-calendar__view').exists()).toBe(true)

    await wrapper.setProps({ visible: false })
    await settle()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:visible')?.pop()).toEqual([false])
  })

  it('初始 visible=true 也能完成打开流程并派发 open', async () => {
    const wrapper = mountCalendar({ visible: true })
    await settle()
    expect(wrapper.emitted('open')).toHaveLength(1)
    expect(wrapper.emitted('update:visible')?.pop()).toEqual([true])
    expect(wrapper.find('.wd-calendar__view').exists()).toBe(true)
    expect(sheet(wrapper).props('modelValue')).toBe(true)
  })

  it('open/close 方法与 visible 状态只发一次 update:visible', async () => {
    const wrapper = mountCalendar()
    await settle()
    const api = wrapper.vm as unknown as CalendarExpose
    api.open()
    await settle()
    expect(sheet(wrapper).props('modelValue')).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.close()
    await settle()
    expect(sheet(wrapper).props('modelValue')).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('确认：回写 modelValue 与 confirm{value,type}，并触发 update:visible', async () => {
    const wrapper = mountCalendar({ type: 'datetime', modelValue: at(2024, 6, 15, 10, 30) })
    await openCalendar(wrapper)
    await clickConfirm(wrapper)

    const expected = at(2024, 6, 15, 10, 30)
    expect(lastEvent(wrapper, 'confirm')).toEqual({ value: expected, type: 'datetime' })
    expect(wrapper.emitted('update:modelValue')?.pop()).toEqual([expected])
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(sheet(wrapper).props('modelValue')).toBe(false)

    // after-leave 只清理确认标记，不再恢复快照。
    sheet(wrapper).vm.$emit('after-leave')
    await settle()
    expect(wrapper.emitted('cancel')).toBeUndefined()
  })

  it('确认按钮置灰：空值、范围未选满、多选为空；0 仍是有效值', async () => {
    const single = mountCalendar({ modelValue: null })
    await openCalendar(single)
    expect(confirmButton(single).props('disabled')).toBe(true)

    const zero = mountCalendar({ modelValue: 0, minDate: 0, maxDate: at(1970, 3, 31) })
    await openCalendar(zero)
    expect(confirmButton(zero).props('disabled')).toBe(false)

    const range = mountCalendar({ type: 'daterange', modelValue: [at(2024, 6, 10), null] })
    await openCalendar(range)
    expect(confirmButton(range).props('disabled')).toBe(true)

    const dates = mountCalendar({ type: 'dates', modelValue: [] })
    await openCalendar(dates)
    expect(confirmButton(dates).props('disabled')).toBe(true)

    await dates.setProps({ modelValue: [at(2024, 6, 15)] })
    await settle()
    expect(confirmButton(dates).props('disabled')).toBe(false)
  })

  it('取消恢复草稿：未确认的变更在 after-leave 后回滚', async () => {
    const wrapper = mountCalendar({ type: 'daterange', modelValue: [at(2024, 6, 10), at(2024, 6, 20)] })
    await openCalendar(wrapper)
    expect(rangeTexts(wrapper)).toEqual(['2024年06月10日', '2024年06月20日'])

    await view(wrapper).vm.$emit('change', { value: [at(2024, 6, 1), at(2024, 6, 2)] })
    await settle()
    expect(rangeTexts(wrapper)).toEqual(['2024年06月01日', '2024年06月02日'])
    expect(wrapper.emitted('change')?.pop()).toEqual([{ value: [at(2024, 6, 1), at(2024, 6, 2)] }])

    await cancelBySheet(wrapper)
    expect(rangeTexts(wrapper)).toEqual(['2024年06月10日', '2024年06月20日'])
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await openCalendar(wrapper)
    expect(rangeTexts(wrapper)).toEqual(['2024年06月10日', '2024年06月20日'])
  })

  it('show-confirm=false：有效变更立即确认，无效变更不确认', async () => {
    const wrapper = mountCalendar({ showConfirm: false })
    await openCalendar(wrapper)
    expect(wrapper.find('.wd-calendar__confirm').exists()).toBe(false)

    await view(wrapper).vm.$emit('change', { value: at(2024, 6, 18) })
    await settle()
    expect(lastEvent(wrapper, 'confirm')).toEqual({ value: at(2024, 6, 18), type: 'date' })

    const invalid = mountCalendar({ type: 'daterange', showConfirm: false, modelValue: [at(2024, 6, 10), null] })
    await openCalendar(invalid)
    await view(invalid).vm.$emit('change', { value: [at(2024, 6, 10), null] })
    await settle()
    expect(invalid.emitted('confirm')).toBeUndefined()
  })

  it('滚轮中确认：确认后迟到的 change 不污染草稿或重复提交', async () => {
    const wrapper = mountCalendar({ type: 'datetime', modelValue: at(2024, 6, 15, 10, 30) })
    await openCalendar(wrapper)
    const picker = wrapper.findComponent(WdDatetimePickerView)
    picker.vm.$emit('pickstart')
    await settle()
    await clickConfirm(wrapper)
    expect(wrapper.emitted('confirm')).toHaveLength(1)

    picker.vm.$emit('change', { value: '18:45' })
    picker.vm.$emit('pickend')
    await settle()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(lastEvent(wrapper, 'confirm')).toEqual({ value: at(2024, 6, 15, 10, 30), type: 'datetime' })
  })

  it('beforeConfirm：true 确认，false 保持打开，throw/reject 也保持打开', async () => {
    const truthy = mountCalendar({ beforeConfirm: () => true })
    await openCalendar(truthy)
    await clickConfirm(truthy)
    expect(truthy.emitted('confirm')).toHaveLength(1)

    const falsy = mountCalendar({ beforeConfirm: () => false })
    await openCalendar(falsy)
    await clickConfirm(falsy)
    expect(falsy.emitted('confirm')).toBeUndefined()
    expect(sheet(falsy).props('modelValue')).toBe(true)

    const throwing = mountCalendar({
      beforeConfirm: () => {
        throw new Error('boom')
      }
    })
    await openCalendar(throwing)
    await clickConfirm(throwing)
    expect(throwing.emitted('confirm')).toBeUndefined()
    expect(sheet(throwing).props('modelValue')).toBe(true)
    expect(console.error).toHaveBeenCalled()

    const rejected = mountCalendar({ beforeConfirm: () => Promise.reject(new Error('nope')) })
    await openCalendar(rejected)
    await clickConfirm(rejected)
    await settle()
    expect(rejected.emitted('confirm')).toBeUndefined()
    expect(sheet(rejected).props('modelValue')).toBe(true)
  })

  it('beforeConfirm：异步通过后关闭；重复点击只提交一次', async () => {
    const gate = deferred<boolean>()
    const wrapper = mountCalendar({ beforeConfirm: () => gate.promise })
    await openCalendar(wrapper)
    await clickConfirm(wrapper)
    await clickConfirm(wrapper)
    expect(sheet(wrapper).props('modelValue')).toBe(true)

    gate.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(sheet(wrapper).props('modelValue')).toBe(false)
  })

  it('beforeConfirm：关闭/重开后迟到的 true 不再提交', async () => {
    const gate = deferred<boolean>()
    const wrapper = mountCalendar({ beforeConfirm: () => gate.promise })
    await openCalendar(wrapper)
    await clickConfirm(wrapper)
    await cancelBySheet(wrapper)

    await openCalendar(wrapper)
    gate.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(sheet(wrapper).props('modelValue')).toBe(true)
  })

  it('beforeConfirm：卸载后迟到的 true 不提交也不报错', async () => {
    const gate = deferred<boolean>()
    const wrapper = mountCalendar({ beforeConfirm: () => gate.promise })
    await openCalendar(wrapper)
    await clickConfirm(wrapper)
    wrapper.unmount()
    gate.resolve(true)
    await settle()
    expect(console.error).not.toHaveBeenCalled()
  })

  it('快捷项：同步返回值写入草稿，show-confirm=false 时自动确认', async () => {
    const onShortcutsClick = () => [at(2024, 6, 1), at(2024, 6, 7)]
    const wrapper = mountCalendar({
      type: 'daterange',
      modelValue: [],
      shortcuts: [{ text: '近 7 天', id: 7 }],
      onShortcutsClick
    })
    await openCalendar(wrapper)
    expect(wrapper.findAllComponents(WdTag)).toHaveLength(1)

    wrapper.findAllComponents(WdTag)[0].vm.$emit('click')
    await settle()
    expect(rangeTexts(wrapper)).toEqual(['2024年06月01日', '2024年06月07日'])
    expect(wrapper.emitted('confirm')).toBeUndefined()

    const auto = mountCalendar({
      type: 'daterange',
      modelValue: [],
      showConfirm: false,
      shortcuts: [{ text: '近 7 天', id: 7 }],
      onShortcutsClick
    })
    await openCalendar(auto)
    auto.findAllComponents(WdTag)[0].vm.$emit('click')
    await settle()
    expect(lastEvent(auto, 'confirm')).toEqual({ value: [at(2024, 6, 1), at(2024, 6, 7)], type: 'daterange' })

    const noHandler = mountCalendar({ modelValue: at(2024, 6, 15), showConfirm: false, shortcuts: [{ text: '今天' }] })
    await openCalendar(noHandler)
    noHandler.findAllComponents(WdTag)[0].vm.$emit('click')
    await settle()
    expect(lastEvent(noHandler, 'confirm')).toEqual({ value: at(2024, 6, 15), type: 'date' })
  })

  it('快捷项：异步返回值解析后写入；关闭后迟到结果丢弃', async () => {
    const gate = deferred<CalendarFormatValue>()
    const wrapper = mountCalendar({
      type: 'daterange',
      modelValue: [],
      shortcuts: [{ text: '异步' }],
      onShortcutsClick: () => gate.promise
    })
    await openCalendar(wrapper)
    wrapper.findAllComponents(WdTag)[0].vm.$emit('click')
    await settle()
    expect(rangeTexts(wrapper)).toEqual(['开始时间', '结束时间'])

    gate.resolve([at(2024, 6, 1), at(2024, 6, 7)])
    await settle()
    expect(rangeTexts(wrapper)).toEqual(['2024年06月01日', '2024年06月07日'])

    const late = deferred<CalendarFormatValue>()
    const stale = mountCalendar({
      type: 'daterange',
      modelValue: [],
      shortcuts: [{ text: '异步' }],
      onShortcutsClick: () => late.promise
    })
    await openCalendar(stale)
    stale.findAllComponents(WdTag)[0].vm.$emit('click')
    await cancelBySheet(stale)
    late.resolve([at(2024, 6, 1), at(2024, 6, 7)])
    await settle()
    expect(rangeTexts(stale)).toEqual(['开始时间', '结束时间'])
  })

  it('快捷项：抛错/异步 reject 只记录错误，不修改草稿', async () => {
    const wrapper = mountCalendar({
      shortcuts: [{ text: '坏快捷项' }],
      onShortcutsClick: () => {
        throw new Error('bad')
      }
    })
    await openCalendar(wrapper)
    wrapper.findAllComponents(WdTag)[0].vm.$emit('click')
    await settle()
    expect(console.error).toHaveBeenCalled()
    expect(wrapper.emitted('change')).toBeUndefined()

    const rejected = mountCalendar({ shortcuts: [{ text: '坏快捷项' }], onShortcutsClick: () => Promise.reject(new Error('bad')) })
    await openCalendar(rejected)
    rejected.findAllComponents(WdTag)[0].vm.$emit('click')
    await settle()
    expect(rejected.emitted('change')).toBeUndefined()
  })

  it('show-type-switch：三页签切换类型，确认回传当前类型', async () => {
    const wrapper = mountCalendar({ type: 'daterange', modelValue: [at(2024, 6, 1), at(2024, 6, 30)], showTypeSwitch: true })
    await openCalendar(wrapper)
    const tabs = wrapper.findComponent(WdTabs)
    expect(tabs.exists()).toBe(true)
    expect(tabs.props('modelValue')).toBe(0)

    tabs.vm.$emit('change', { index: 1, name: '周' })
    await settle()
    expect(view(wrapper).props('type')).toBe('weekrange')

    tabs.vm.$emit('change', { index: 2, name: '月' })
    await settle()
    expect(view(wrapper).props('type')).toBe('monthrange')

    await clickConfirm(wrapper)
    expect(lastEvent(wrapper, 'confirm')).toMatchObject({ type: 'monthrange' })
  })

  it('show-type-switch：非日周月类型回退首个页签（旧实现为 -1）', async () => {
    const wrapper = mountCalendar({ type: 'datetime', showTypeSwitch: true })
    await openCalendar(wrapper)
    expect(wrapper.findComponent(WdTabs).props('modelValue')).toBe(0)
    expect(view(wrapper).props('type')).toBe('datetime')

    wrapper.findComponent(WdTabs).vm.$emit('change', { index: 1, name: '周' })
    await settle()
    expect(view(wrapper).props('type')).toBe('week')
  })

  it('类型切换后取消：页签、类型与草稿一起回滚', async () => {
    const wrapper = mountCalendar({ type: 'daterange', modelValue: [at(2024, 6, 1), at(2024, 6, 30)], showTypeSwitch: true })
    await openCalendar(wrapper)
    const tabs = wrapper.findComponent(WdTabs)
    tabs.vm.$emit('change', { index: 2, name: '月' })
    await settle()
    expect(view(wrapper).props('type')).toBe('monthrange')

    await cancelBySheet(wrapper)
    expect(view(wrapper).props('type')).toBe('daterange')
    expect(wrapper.findComponent(WdTabs).props('modelValue')).toBe(0)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(confirmButton(wrapper).props('disabled')).toBe(false)
  })

  it('innerDisplayFormat 覆盖范围回显，ellipsis 追加省略样式', async () => {
    const innerDisplayFormat = (value: number | null | undefined, rangeType: 'start' | 'end') =>
      value ? `${rangeType === 'start' ? '起' : '止'}${value}` : rangeType === 'start' ? '请选择开始' : '请选择结束'

    const wrapper = mountCalendar({ type: 'daterange', modelValue: [], innerDisplayFormat })
    await openCalendar(wrapper)
    expect(rangeTexts(wrapper)).toEqual(['请选择开始', '请选择结束'])

    await wrapper.setProps({ modelValue: [at(2024, 6, 10), at(2024, 6, 20)] })
    await settle()
    expect(rangeTexts(wrapper)).toEqual([`起${at(2024, 6, 10)}`, `止${at(2024, 6, 20)}`])
    expect(wrapper.find('.wd-calendar__range-text').attributes('style')).not.toContain('text-overflow')

    await wrapper.setProps({ ellipsis: true })
    await settle()
    expect(wrapper.find('.wd-calendar__range-text').attributes('style')).toContain('text-overflow')
  })

  it('范围占位文案区分周/月类型', async () => {
    const week = mountCalendar({ type: 'weekrange', modelValue: [] })
    await openCalendar(week)
    expect(rangeTexts(week)).toEqual(['开始周', '结束周'])

    const month = mountCalendar({ type: 'monthrange', modelValue: [], minDate: at(2023, 1, 1), maxDate: at(2025, 12, 31) })
    await openCalendar(month)
    expect(rangeTexts(month)).toEqual(['开始月', '结束月'])
  })

  it('范围回显格式按类型区分日期/时间/周/月', async () => {
    const dateTime = mountCalendar({ type: 'datetimerange', modelValue: [at(2024, 6, 10, 8, 5, 3), at(2024, 6, 20, 18, 30, 0)] })
    await openCalendar(dateTime)
    expect(rangeTexts(dateTime)).toEqual(['24年06月10日 08:05:03', '24年06月20日 18:30:00'])

    const week = mountCalendar({ type: 'weekrange', modelValue: [at(2024, 6, 10), at(2024, 6, 24)] })
    await openCalendar(week)
    expect(rangeTexts(week)).toEqual(['2024 第 24 周', '2024 第 26 周'])

    const month = mountCalendar({ type: 'monthrange', modelValue: [at(2024, 6, 1), at(2024, 8, 1)] })
    await openCalendar(month)
    expect(rangeTexts(month)).toEqual(['2024年06月', '2024年08月'])
  })

  it('透传面板 props：formatter/defaultTime/timeFilter/hideSecond/switchMode/customViewClass', async () => {
    const formatter = (day: any) => day
    const timeFilter = () => [0]
    const wrapper = mountCalendar({
      type: 'datetime',
      defaultTime: '08:30:00',
      hideSecond: true,
      timeFilter,
      formatter,
      switchMode: 'month',
      customViewClass: 'my-view',
      panelHeight: 400,
      showPanelTitle: false,
      maxRange: 5,
      rangePrompt: '提示',
      allowSameDay: true,
      immediateChange: true,
      firstDayOfWeek: 1
    })
    await openCalendar(wrapper)
    const props = view(wrapper).props()
    expect(props.defaultTime).toBe('08:30:00')
    expect(props.hideSecond).toBe(true)
    expect(props.timeFilter).toBe(timeFilter)
    expect(props.formatter).toBe(formatter)
    expect(props.switchMode).toBe('month')
    expect(props.customClass).toBe('my-view')
    expect(props.panelHeight).toBe(400)
    expect(props.showPanelTitle).toBe(false)
    expect(props.maxRange).toBe(5)
    expect(props.rangePrompt).toBe('提示')
    expect(props.allowSameDay).toBe(true)
    expect(props.immediateChange).toBe(true)
    expect(props.firstDayOfWeek).toBe(1)
  })

  it('自定义标题/确认文案与插槽', async () => {
    const wrapper = mountCalendar({ title: '选择活动日期', confirmText: '提交' })
    await openCalendar(wrapper)
    expect(sheet(wrapper).props('title')).toBe('选择活动日期')
    expect(confirmButton(wrapper).text()).toBe('提交')
    expect(wrapper.find('.wd-calendar__confirm').exists()).toBe(true)
  })
})

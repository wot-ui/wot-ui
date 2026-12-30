import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdDatetimePicker from '../uni_modules/wot-ui-x/components/wd-datetime-picker/wd-datetime-picker.vue'
import WdDatetimePickerView from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/wd-datetime-picker-view.vue'
import WdPickerView from '../uni_modules/wot-ui-x/components/wd-picker-view/wd-picker-view.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import type { DatetimePickerBeforeConfirm, DatetimePickerValue } from '../uni_modules/wot-ui-x/components/wd-datetime-picker/types'
import type { DatetimePickerViewOption } from '../uni_modules/wot-ui-x/components/wd-datetime-picker-view/types'

const lifecycleHooks = vi.hoisted(() => ({ hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@dcloudio/uni-app')>()),
  onHide: (callback: () => void) => lifecycleHooks.hide.push(callback)
}))

enableAutoUnmount(afterEach)

/** 原生 picker-view 替身：保留属性、事件与默认插槽，不模拟原生滚动。 */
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

/** 本地时间构造；断言同样使用本地时间，避免 UTC 偏移。 */
const at = (year: number, month: number, date: number, hour = 0, minute = 0, second = 0) =>
  new Date(year, month - 1, date, hour, minute, second).getTime()

const MIN = at(2020, 1, 1)
const MAX = at(2030, 12, 31, 23, 59, 59)
const BASE = at(2024, 6, 15, 10, 30)

function mountPicker(props: Record<string, unknown> = {}) {
  return mount(WdDatetimePicker, {
    props: { modelValue: BASE, minDate: MIN, maxDate: MAX, ...props },
    global: globalStubs,
    attachTo: document.body
  })
}

async function settle(times = 16) {
  for (let index = 0; index < times; index++) await nextTick()
}

function views(wrapper: ReturnType<typeof mountPicker>) {
  return wrapper.findAllComponents(WdDatetimePickerView)
}

function viewAt(wrapper: ReturnType<typeof mountPicker>, side = 0) {
  return views(wrapper)[side]
}

function innerPickerAt(wrapper: ReturnType<typeof mountPicker>, side = 0) {
  return viewAt(wrapper, side).findComponent(WdPickerView)
}

function columnsAt(wrapper: ReturnType<typeof mountPicker>, side = 0): DatetimePickerViewOption[][] {
  return innerPickerAt(wrapper, side).props('columns') as DatetimePickerViewOption[][]
}

function nativeAt(wrapper: ReturnType<typeof mountPicker>, side = 0) {
  return wrapper.findAllComponents(NativePickerView)[side]
}

/** 按「值」滚动：把目标值换算成该列下标后触发原生 change。 */
async function wheel(wrapper: ReturnType<typeof mountPicker>, values: Array<string | number>, side = 0) {
  const columns = columnsAt(wrapper, side)
  const indexes = values.map((value, columnIndex) => {
    const column = columns[columnIndex] || []
    const index = column.findIndex((option) => String(option.value) === String(value))
    expect(index).toBeGreaterThanOrEqual(0)
    return index
  })
  nativeAt(wrapper, side).vm.$emit('change', { detail: { value: indexes } })
  await settle()
}

function deferred() {
  let resolve!: (value: boolean) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<boolean>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  lifecycleHooks.hide.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('DatetimePicker 公共 API', () => {
  it('默认值与旧版一致，暴露 open/close', async () => {
    const wrapper = mount(WdDatetimePicker, { props: { modelValue: BASE }, global: globalStubs, attachTo: document.body })
    await settle()
    expect(wrapper.props()).toMatchObject({
      customClass: '',
      customStyle: '',
      itemHeight: 44,
      visibleItemCount: 6,
      valueKey: 'value',
      labelKey: 'label',
      type: 'datetime',
      closeOnClickModal: true,
      safeAreaInsetBottom: true,
      zIndex: 15,
      customViewClass: '',
      immediateChange: false,
      rootPortal: false,
      visible: false,
      minHour: 0,
      maxHour: 23,
      minMinute: 0,
      maxMinute: 59,
      useSecond: false,
      minSecond: 0,
      maxSecond: 59
    })
    expect(wrapper.props('title')).toBeUndefined()
    expect(wrapper.props('cancelButtonText')).toBeUndefined()
    expect(wrapper.props('confirmButtonText')).toBeUndefined()
    expect(wrapper.props('beforeConfirm')).toBeUndefined()
    expect(wrapper.props('formatter')).toBeUndefined()
    expect(wrapper.props('filter')).toBeUndefined()
    expect(wrapper.props('displayFormatTabLabel')).toBeUndefined()

    const minDate = wrapper.props('minDate') as number
    expect(new Date(minDate).getFullYear()).toBe(new Date().getFullYear() - 10)
    expect(new Date(minDate).getMonth()).toBe(0)
    expect(new Date(minDate).getDate()).toBe(1)
    const maxDate = wrapper.props('maxDate') as number
    expect(new Date(maxDate).getFullYear()).toBe(new Date().getFullYear() + 10)
    expect(new Date(maxDate).getMonth()).toBe(11)
    expect(new Date(maxDate).getDate()).toBe(31)
    expect(new Date(maxDate).getHours()).toBe(23)
    expect(new Date(maxDate).getMinutes()).toBe(59)
    expect(new Date(maxDate).getSeconds()).toBe(59)

    expect(typeof (wrapper.vm as unknown as { open: () => void; close: () => void }).open).toBe('function')
    expect(typeof (wrapper.vm as unknown as { open: () => void; close: () => void }).close).toBe('function')
  })

  it('customClass/customStyle 落到根节点，customViewClass 传给两侧 View', async () => {
    const wrapper = mountPicker({
      modelValue: [BASE, at(2024, 6, 20)],
      visible: true,
      customClass: 'my-dt',
      customStyle: 'margin-top:6px;',
      customViewClass: 'my-view'
    })
    await settle()
    const root = wrapper.get('.wd-datetime-picker')
    expect(root.classes()).toContain('my-dt')
    expect((root.element as HTMLElement).style.marginTop).toBe('6px')
    expect(views(wrapper)).toHaveLength(2)
    expect(views(wrapper)[0].props('customClass')).toBe('my-view')
    expect(views(wrapper)[1].props('customClass')).toBe('my-view')
  })

  it('Popup 配置：底部、层级、遮罩关闭、外移', async () => {
    const wrapper = mountPicker({
      modelValue: [BASE, at(2024, 6, 20)],
      visible: true,
      closeOnClickModal: false,
      zIndex: 200,
      rootPortal: true
    })
    await settle()
    const popup = wrapper.getComponent(WdPopup)
    expect(popup.props('position')).toBe('bottom')
    expect(popup.props('closeOnClickModal')).toBe(false)
    expect(popup.props('zIndex')).toBe(200)
    expect(popup.props('rootPortal')).toBe(true)
    expect(popup.props('modelValue')).toBe(true)
    // App 的百分比离场位移不能代替最终隐藏，关闭后直接销毁内容。
    expect(popup.props('hideWhenClose')).toBe(true)
  })

  it('按钮文案默认取旧 locale（取消/完成），可覆盖；无标题时不渲染标题', async () => {
    const plain = mountPicker({ visible: true })
    await settle()
    expect(plain.get('.wd-datetime-picker__action--cancel').text()).toBe('取消')
    expect(plain.get('.wd-datetime-picker__action--confirm').text()).toBe('完成')
    expect(plain.find('.wd-datetime-picker__title-main').exists()).toBe(false)

    const custom = mountPicker({ visible: true, title: '选择时间', cancelButtonText: '算了', confirmButtonText: '好了' })
    await settle()
    expect(custom.get('.wd-datetime-picker__title-text').text()).toBe('选择时间')
    expect(custom.get('.wd-datetime-picker__action--cancel').text()).toBe('算了')
    expect(custom.get('.wd-datetime-picker__action--confirm').text()).toBe('好了')
  })

  it('底部安全区由组件自己补齐，false 时为 0', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 34 } }) })
    const safe = mountPicker({ visible: true })
    await settle()
    expect((safe.get('.wd-datetime-picker__wraper').element as HTMLElement).style.paddingBottom).toBe('34px')

    const unsafe = mountPicker({ visible: true, safeAreaInsetBottom: false })
    await settle()
    expect((unsafe.get('.wd-datetime-picker__wraper').element as HTMLElement).style.paddingBottom).toBe('0px')
  })

  it('区间模式渲染开始/结束两侧，单值模式只渲染开始侧', async () => {
    const single = mountPicker({ visible: true })
    await settle()
    expect(views(single)).toHaveLength(1)
    expect(single.findAll('.wd-datetime-picker__range').length).toBe(0)

    const region = mountPicker({ modelValue: [BASE, at(2024, 6, 20)], visible: true })
    await settle()
    expect(views(region)).toHaveLength(2)
    expect(region.findAll('.wd-datetime-picker__range').length).toBe(1)
  })
})

describe('DatetimePicker 打开与草稿', () => {
  it('visible=true 打开：发 open 与 update:visible，并从 props 重置草稿', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    expect(wrapper.emitted('open')).toEqual([[]])
    expect(wrapper.emitted('update:visible')![0]).toEqual([true])
    expect(innerPickerAt(wrapper).props('modelValue')).toEqual([2024, 6, 15, 10, 30])
  })

  it('open() 从当前 props 重新读取草稿', async () => {
    const wrapper = mountPicker({ visible: false })
    await settle()
    await wrapper.setProps({ modelValue: at(2025, 3, 8, 9, 5) })
    ;(wrapper.vm as unknown as { open: () => void; close: () => void }).open()
    await settle()
    expect(wrapper.emitted('open')).toEqual([[]])
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(true)
    expect(innerPickerAt(wrapper).props('modelValue')).toEqual([2025, 3, 8, 9, 5])
  })

  it('滚动只改草稿，不提交；取消不发 update:modelValue', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(innerPickerAt(wrapper).props('modelValue')).toEqual([2025, 3, 8, 9, 5])

    await wrapper.get('.wd-datetime-picker__action--cancel').trigger('click')
    await settle()
    expect(wrapper.emitted('cancel')).toEqual([[]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])
  })

  it('取消后重新打开恢复 props 值，而不是上次草稿', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    await wrapper.get('.wd-datetime-picker__action--cancel').trigger('click')
    await settle()
    ;(wrapper.vm as unknown as { open: () => void; close: () => void }).open()
    await settle()
    expect(innerPickerAt(wrapper).props('modelValue')).toEqual([2024, 6, 15, 10, 30])
  })

  it('外部 visible=false 仅隐藏不发 cancel；close() 走取消', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    await wrapper.setProps({ visible: false })
    await settle()
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(false)
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])

    await wrapper.setProps({ visible: true })
    await settle()
    ;(wrapper.vm as unknown as { open: () => void; close: () => void }).close()
    await settle()
    expect(wrapper.emitted('cancel')).toEqual([[]])
  })

  it('Popup 自身关闭只补发一次 cancel', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    const popup = wrapper.getComponent(WdPopup)
    popup.vm.$emit('close')
    await settle()
    expect(wrapper.emitted('cancel')).toEqual([[]])
    popup.vm.$emit('close')
    await settle()
    expect(wrapper.emitted('cancel')).toEqual([[]])
  })
})

describe('DatetimePicker 确认提交', () => {
  it('单值确认：先 update:modelValue 再 confirm({value})，并关闭弹窗', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    const expected = at(2025, 3, 8, 9, 5)
    expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: expected }]])
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(false)
    expect(wrapper.emitted('cancel')).toBeUndefined()
  })

  it('time 类型确认提交 HH:mm 字符串，带秒时提交 HH:mm:ss', async () => {
    const plain = mountPicker({ modelValue: '09:20', type: 'time', visible: true })
    await settle()
    await wheel(plain, [8, 5])
    await plain.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(plain.emitted('confirm')![0][0]).toEqual({ value: '08:05' })

    const seconds = mountPicker({ modelValue: '09:20:26', type: 'time', useSecond: true, visible: true })
    await settle()
    await wheel(seconds, [8, 5, 3])
    await seconds.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(seconds.emitted('confirm')![0][0]).toEqual({ value: '08:05:03' })
  })

  it('区间确认提交 [开始, 结束]，顺序固定', async () => {
    const start = at(2024, 6, 15, 10, 0)
    const end = at(2024, 6, 20, 18, 30)
    const wrapper = mountPicker({ modelValue: [start, end], visible: true })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: [start, end] })
  })

  it('弹窗已关闭时确认不提交；关闭动画期间重复点击只提交一次', async () => {
    const closed = mountPicker({ visible: true })
    await settle()
    await closed.setProps({ visible: false })
    await settle()
    await closed.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(closed.emitted('confirm')).toBeUndefined()

    const wrapper = mountPicker({ visible: true })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')!.length).toBe(1)
  })
})

describe('DatetimePicker 区间联动', () => {
  const start = at(2024, 6, 15, 10, 0)
  const end = at(2024, 6, 20, 18, 30)

  it('开始侧滚到结束日之后时被禁用项纠正到结束日，change 为纠正后的区间', async () => {
    const wrapper = mountPicker({ modelValue: [start, end], visible: true })
    await settle()
    await wheel(wrapper, [2024, 6, 25, 10, 0], 0)
    expect(wrapper.emitted('change')!.at(-1)![0]).toEqual({ value: [at(2024, 6, 20, 10, 0), end] })
    expect(innerPickerAt(wrapper, 0).props('modelValue')).toEqual([2024, 6, 20, 10, 0])
  })

  it('结束侧滚到开始日之前时被禁用项纠正到开始日', async () => {
    const wrapper = mountPicker({ modelValue: [start, end], visible: true })
    await settle()
    await wheel(wrapper, [2024, 6, 10, 18, 30], 1)
    expect(wrapper.emitted('change')!.at(-1)![0]).toEqual({ value: [start, at(2024, 6, 15, 18, 30)] })
    expect(innerPickerAt(wrapper, 1).props('modelValue')).toEqual([2024, 6, 15, 18, 30])
  })

  it('越过边界的 change（禁用项被过滤等竞态）整体回退到另一侧', async () => {
    const wrapper = mountPicker({ modelValue: [start, end], visible: true })
    await settle()
    // 直接模拟 view 抛出的越界值：真实滚轮会先被禁用项纠正，这里验证兜底回退。
    const columns = (viewAt(wrapper, 0).vm as unknown as { getOriginColumns: () => unknown }).getOriginColumns()
    viewAt(wrapper, 0).vm.$emit('change', { value: at(2024, 6, 25, 10, 0), columns })
    await settle()
    expect(wrapper.emitted('change')!.at(-1)![0]).toEqual({ value: [end, end] })
    expect(innerPickerAt(wrapper, 0).props('modelValue')).toEqual([2024, 6, 20, 18, 30])

    const endColumns = (viewAt(wrapper, 1).vm as unknown as { getOriginColumns: () => unknown }).getOriginColumns()
    viewAt(wrapper, 1).vm.$emit('change', { value: at(2024, 6, 10, 18, 30), columns: endColumns })
    await settle()
    expect(wrapper.emitted('change')!.at(-1)![0]).toEqual({ value: [end, end] })
    expect(innerPickerAt(wrapper, 1).props('modelValue')).toEqual([2024, 6, 20, 18, 30])
  })

  it('区间内的变化正常保留，change 为完整区间', async () => {
    const wrapper = mountPicker({ modelValue: [start, end], visible: true })
    await settle()
    await wheel(wrapper, [2024, 6, 18, 9, 0], 0)
    expect(wrapper.emitted('change')!.at(-1)![0]).toEqual({ value: [at(2024, 6, 18, 9, 0), end] })
  })

  it('同一天内越过结束小时时被禁用项纠正到结束小时', async () => {
    const sameDayStart = at(2024, 6, 15, 9, 30, 0)
    const sameDayEnd = at(2024, 6, 15, 18, 30, 0)
    const wrapper = mountPicker({ modelValue: [sameDayStart, sameDayEnd], visible: true })
    await settle()
    await wheel(wrapper, [2024, 6, 15, 20, 0], 0)
    expect(wrapper.emitted('change')!.at(-1)![0]).toEqual({ value: [at(2024, 6, 15, 18, 0), sameDayEnd] })
  })

  it('区间联动通过禁用选项提示另一侧边界', async () => {
    const wrapper = mountPicker({ modelValue: [start, end], visible: true })
    await settle()
    const startDayColumn = columnsAt(wrapper, 0)[2]
    expect(startDayColumn.find((option) => option.value === 20)!.disabled).toBe(false)
    expect(startDayColumn.find((option) => option.value === 21)!.disabled).toBe(true)
    const endDayColumn = columnsAt(wrapper, 1)[2]
    expect(endDayColumn.find((option) => option.value === 15)!.disabled).toBe(false)
    expect(endDayColumn.find((option) => option.value === 14)!.disabled).toBe(true)
  })

  it('标签切换发 toggle 并切换活跃侧；默认标签为格式化后的日期', async () => {
    const wrapper = mountPicker({ modelValue: [start, end], visible: true })
    await settle()
    const labels = wrapper.findAll('.wd-datetime-picker__range-text').map((node) => node.text())
    expect(labels).toEqual(['2024-06-15 10:00', '2024-06-20 18:30'])
    expect(wrapper.findAll('.wd-datetime-picker__range-item')[0].classes()).toContain('wd-datetime-picker__range-item--active')

    await wrapper.findAll('.wd-datetime-picker__range-item')[1].trigger('click')
    await settle()
    expect(wrapper.emitted('toggle')).toEqual([[end]])
    expect(wrapper.findAll('.wd-datetime-picker__range-item')[1].classes()).toContain('wd-datetime-picker__range-item--active')
    expect(innerPickerAt(wrapper, 1).props('customClass')).toBe('')

    await wrapper.findAll('.wd-datetime-picker__range-item')[1].trigger('click')
    await settle()
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })

  it('displayFormatTabLabel 覆盖标签文案，开始/结束默认文案仅在无值时兜底', async () => {
    const wrapper = mountPicker({
      modelValue: [start, end],
      visible: true,
      displayFormatTabLabel: (items: Array<Record<string, any>>) =>
        `${items[0].label}年${items[1].label}月${items[2].label}日 ${items[3].label}:${items[4].label}`
    })
    await settle()
    expect(wrapper.findAll('.wd-datetime-picker__range-text').map((node) => node.text())).toEqual(['2024年06月15日 10:00', '2024年06月20日 18:30'])
  })
})

describe('DatetimePicker beforeConfirm', () => {
  it('无钩子直接确认；同步 true/false 分别通过/拦截', async () => {
    const noHook = mountPicker({ visible: true })
    await settle()
    await noHook.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(noHook.emitted('confirm')!.length).toBe(1)

    const pass = mountPicker({ visible: true, beforeConfirm: () => true })
    await settle()
    await pass.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(pass.emitted('confirm')!.length).toBe(1)

    const block = mountPicker({ visible: true, beforeConfirm: () => false })
    await settle()
    await block.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(block.emitted('confirm')).toBeUndefined()
    expect(block.getComponent(WdPopup).props('modelValue')).toBe(true)
  })

  it('入参与旧版一致：单值传标量，区间传 [开始, 结束]', async () => {
    const single = vi.fn((value: DatetimePickerValue) => value !== undefined)
    const wrapper = mountPicker({ visible: true, beforeConfirm: single })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(single).toHaveBeenCalledTimes(1)
    expect(single.mock.calls[0][0]).toBe(BASE)

    const regionHook = vi.fn((value: DatetimePickerValue) => value !== undefined)
    const region = mountPicker({ modelValue: [BASE, at(2024, 6, 20)], visible: true, beforeConfirm: regionHook })
    await settle()
    await region.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(regionHook.mock.calls[0][0]).toEqual([BASE, at(2024, 6, 20)])
  })

  it('Promise<true> 通过，Promise<false>/reject 不提交', async () => {
    const yes = deferred()
    const pass = mountPicker({ visible: true, beforeConfirm: () => yes.promise })
    await settle()
    await pass.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(pass.emitted('confirm')).toBeUndefined()
    yes.resolve(true)
    await settle()
    expect(pass.emitted('confirm')!.length).toBe(1)

    const no = deferred()
    const block = mountPicker({ visible: true, beforeConfirm: () => no.promise })
    await settle()
    await block.get('.wd-datetime-picker__action--confirm').trigger('click')
    no.resolve(false)
    await settle()
    expect(block.emitted('confirm')).toBeUndefined()
    expect(block.getComponent(WdPopup).props('modelValue')).toBe(true)

    const failed = deferred()
    const rejected = mountPicker({ visible: true, beforeConfirm: () => failed.promise })
    await settle()
    await rejected.get('.wd-datetime-picker__action--confirm').trigger('click')
    failed.reject(new Error('校验失败'))
    await settle()
    expect(rejected.emitted('confirm')).toBeUndefined()
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('beforeConfirm 异步校验失败'))
  })

  it('同步 throw 不提交并告警，弹窗保持打开', async () => {
    const wrapper = mountPicker({
      visible: true,
      beforeConfirm: () => {
        throw new Error('boom')
      }
    })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(true)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('beforeConfirm 执行失败'))
  })

  it('校验期间滚动废弃旧结果，避免提交与当前滚轮不一致的值', async () => {
    const pending = deferred()
    const wrapper = mountPicker({ visible: true, beforeConfirm: () => pending.promise })
    await settle()
    await wheel(wrapper, [2024, 6, 16, 11, 0])
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(true)
  })

  it('beforeConfirm 修改入参不影响最终提交值（区间副本）', async () => {
    const end = at(2024, 6, 20, 18, 30)
    const wrapper = mountPicker({
      modelValue: [BASE, end],
      visible: true,
      beforeConfirm: (value: DatetimePickerValue) => {
        if (Array.isArray(value)) value.push('注入')
        return true
      }
    })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: [BASE, end] })
  })

  it('重复点击合并为一次校验与一次提交', async () => {
    const first = deferred()
    const second = deferred()
    let call = 0
    const wrapper = mountPicker({
      visible: true,
      beforeConfirm: () => {
        call++
        return call === 1 ? first.promise : second.promise
      }
    })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(call).toBe(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    first.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')!.length).toBe(1)
  })

  it('取消、重开、卸载后旧 Promise 失效', async () => {
    const cancelled = deferred()
    const wrapper = mountPicker({ visible: true, beforeConfirm: () => cancelled.promise })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.get('.wd-datetime-picker__action--cancel').trigger('click')
    await settle()
    cancelled.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()

    const reopened = deferred()
    const reopenPicker = mountPicker({ visible: true, beforeConfirm: () => reopened.promise })
    await settle()
    await reopenPicker.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    await reopenPicker.setProps({ visible: false })
    await settle()
    await reopenPicker.setProps({ visible: true })
    await settle()
    reopened.resolve(true)
    await settle()
    expect(reopenPicker.emitted('confirm')).toBeUndefined()

    const log: string[] = []
    const unmounted = deferred()
    const host = mount(
      defineComponent({
        setup() {
          return () =>
            h(WdDatetimePicker, {
              modelValue: BASE,
              visible: true,
              beforeConfirm: () => unmounted.promise,
              onConfirm: () => log.push('confirm')
            })
        }
      }),
      { global: globalStubs, attachTo: document.body }
    )
    await settle()
    const picker = host.findComponent(WdDatetimePicker)
    await picker.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    host.unmount()
    unmounted.resolve(true)
    await settle()
    expect(log).toEqual([])
  })
})

describe('DatetimePicker 确认时序', () => {
  const target = at(2025, 3, 8, 9, 5)
  const start = at(2024, 6, 15, 10, 0)
  const end = at(2024, 6, 20, 18, 30)
  const confirm = (wrapper: ReturnType<typeof mountPicker>) => wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
  function check(wrapper: ReturnType<typeof mountPicker>, value: DatetimePickerValue, changed = true) {
    expect.soft(wrapper.emitted('change')).toEqual(changed ? [[{ value }]] : undefined)
    expect.soft(wrapper.emitted('update:modelValue')).toEqual([[value]])
    expect.soft(wrapper.emitted('confirm')).toEqual([[{ value }]])
  }

  it.each(['无滚动信号', '结束后首次点击', '结束后重复点击', '结束前点击', '先收到 change'])('单值 %s 只校验并提交最终值', async (mode) => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    const native = nativeAt(wrapper)
    if (mode !== '无滚动信号') native.vm.$emit('pickstart')
    if (mode === '结束后重复点击' || mode === '结束前点击' || mode === '先收到 change') await confirm(wrapper)
    if (mode === '先收到 change') {
      await wheel(wrapper, [2025, 3, 8, 9, 5])
      expect(beforeConfirm).not.toHaveBeenCalled()
      native.vm.$emit('pickend')
    } else {
      if (mode !== '无滚动信号') native.vm.$emit('pickend')
      const changing = wheel(wrapper, [2025, 3, 8, 9, 5])
      if (mode !== '结束前点击') await confirm(wrapper)
      await changing
    }
    await settle()
    expect.soft(beforeConfirm.mock.calls).toEqual([[target]])
    check(wrapper, target)
  })

  it.each([0, 1])('区间侧 %i 无钩子时应提交禁用纠偏后的日期', async (side) => {
    const wrapper = mountPicker({ visible: true, modelValue: [start, end] })
    await settle()
    await wrapper.findAll('.wd-datetime-picker__range-item')[side].trigger('click')
    const native = nativeAt(wrapper, side)
    native.vm.$emit('pickstart')
    await confirm(wrapper)
    native.vm.$emit('pickend')
    await wheel(wrapper, side ? [2024, 6, 10, 18, 30] : [2024, 6, 25, 10, 0], side)
    check(wrapper, side ? [start, at(2024, 6, 15, 18, 30)] : [at(2024, 6, 20, 10, 0), end])
  })

  it('区间两侧交替滚动时开始侧结束不能代替结束侧结束', async () => {
    const beforeConfirm = vi.fn(async () => true)
    const wrapper = mountPicker({ visible: true, modelValue: [start, end], beforeConfirm })
    await settle()
    nativeAt(wrapper).vm.$emit('pickstart')
    await wrapper.findAll('.wd-datetime-picker__range-item')[1].trigger('click')
    const right = nativeAt(wrapper, 1)
    right.vm.$emit('pickstart')
    await confirm(wrapper)
    nativeAt(wrapper).vm.$emit('pickend')
    await settle()
    expect.soft(beforeConfirm).not.toHaveBeenCalled()
    expect.soft(wrapper.emitted('confirm')).toBeUndefined()
    expect.soft(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wheel(wrapper, [2024, 6, 10, 18, 30], 1)
    right.vm.$emit('pickend')
    await settle()
    const corrected = [start, at(2024, 6, 15, 18, 30)]
    expect.soft(beforeConfirm.mock.calls).toEqual([[corrected]])
    check(wrapper, corrected)
  })

  it('第一轮排队的确认不能抢在第二轮纠偏之前', async () => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    const native = nativeAt(wrapper)
    native.vm.$emit('pickstart')
    await confirm(wrapper)
    native.vm.$emit('pickend')
    native.vm.$emit('pickstart')
    await nextTick()
    expect(beforeConfirm).not.toHaveBeenCalled()
    native.vm.$emit('pickend')
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    expect.soft(beforeConfirm.mock.calls).toEqual([[target]])
    check(wrapper, target)
  })

  it('连续滚动期间未结束则不提交，无移动后正常确认一次', async () => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    const native = nativeAt(wrapper)
    native.vm.$emit('pickstart')
    await confirm(wrapper)
    native.vm.$emit('pickend')
    native.vm.$emit('pickstart')
    await settle()
    expect(beforeConfirm).not.toHaveBeenCalled()
    native.vm.$emit('pickend')
    await settle()
    expect(beforeConfirm.mock.calls).toEqual([[BASE]])
    check(wrapper, BASE, false)
  })

  it('直接确认排队后又开始滚动时等待结束', async () => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    const native = nativeAt(wrapper)
    const request = confirm(wrapper)
    native.vm.$emit('pickstart')
    await request
    await settle()
    expect.soft(beforeConfirm).not.toHaveBeenCalled()
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    native.vm.$emit('pickend')
    await settle()
    expect.soft(beforeConfirm.mock.calls).toEqual([[target]])
    check(wrapper, target)
  })

  it('同栈双击同步放行只提交一次', async () => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    await Promise.all([confirm(wrapper), confirm(wrapper)])
    await settle()
    expect(beforeConfirm.mock.calls).toEqual([[BASE]])
    check(wrapper, BASE, false)
  })

  it('同栈双击同步拒绝只校验一次，下一次点击仍可通过', async () => {
    const beforeConfirm = vi.fn(() => true).mockReturnValueOnce(false)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    await Promise.all([confirm(wrapper), confirm(wrapper)])
    await settle()
    expect.soft(beforeConfirm.mock.calls).toEqual([[BASE]])
    expect.soft(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect.soft(wrapper.emitted('confirm')).toBeUndefined()
    await confirm(wrapper)
    await settle()
    expect(beforeConfirm.mock.calls).toEqual([[BASE], [BASE]])
    check(wrapper, BASE, false)
  })

  it('无校验时结束后再点完成也只提交最终值', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    const native = nativeAt(wrapper)
    native.vm.$emit('pickstart')
    await confirm(wrapper)
    native.vm.$emit('pickend')
    const changing = wheel(wrapper, [2025, 3, 8, 9, 5])
    await confirm(wrapper)
    await changing
    check(wrapper, target)
  })

  it('结束侧先结束时仍需等待开始侧结束', async () => {
    const wrapper = mountPicker({ visible: true, modelValue: [start, end] })
    await settle()
    const tabs = wrapper.findAll('.wd-datetime-picker__range-item')
    await tabs[1].trigger('click')
    nativeAt(wrapper, 1).vm.$emit('pickstart')
    await tabs[0].trigger('click')
    nativeAt(wrapper).vm.$emit('pickstart')
    await confirm(wrapper)
    nativeAt(wrapper, 1).vm.$emit('pickend')
    await settle()
    expect.soft(wrapper.emitted('confirm')).toBeUndefined()
    expect.soft(wrapper.emitted('update:modelValue')).toBeUndefined()
    nativeAt(wrapper).vm.$emit('pickend')
    await settle()
    check(wrapper, [start, end], false)
  })

  it('结束侧滚动时切成单值可重新确认', async () => {
    const wrapper = mountPicker({ visible: true, modelValue: [start, end] })
    await settle()
    await wrapper.findAll('.wd-datetime-picker__range-item')[1].trigger('click')
    nativeAt(wrapper, 1).vm.$emit('pickstart')
    await confirm(wrapper)
    await wrapper.setProps({ modelValue: BASE })
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    await confirm(wrapper)
    await settle()
    check(wrapper, BASE, false)
  })

  it('取消前排队的兜底不消费重开后的确认', async () => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    const native = nativeAt(wrapper)
    native.vm.$emit('pickstart')
    await confirm(wrapper)
    native.vm.$emit('pickend')
    const cancel = wrapper.get('.wd-datetime-picker__action--cancel').trigger('click')
    ;(wrapper.vm as unknown as { open: () => void }).open()
    native.vm.$emit('pickstart')
    const request = confirm(wrapper)
    await cancel
    await request
    native.vm.$emit('pickend')
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    expect(wrapper.emitted('cancel')).toEqual([[]])
    expect.soft(beforeConfirm.mock.calls).toEqual([[target]])
    check(wrapper, target)
  })

  it('取消并重开后旧校验不污染新会话', async () => {
    const gate = deferred()
    const beforeConfirm = vi.fn((): boolean | Promise<boolean> => true).mockReturnValueOnce(gate.promise)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    await confirm(wrapper)
    await settle()
    await wrapper.get('.wd-datetime-picker__action--cancel').trigger('click')
    await settle()
    ;(wrapper.vm as unknown as { open: () => void }).open()
    await settle()
    gate.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    await confirm(wrapper)
    await settle()
    expect(beforeConfirm.mock.calls).toEqual([[BASE], [target]])
    check(wrapper, target)
  })
})

describe('DatetimePicker 滚动中确认', () => {
  it('pickstart 后确认先挂起，pickend 与 change 纠偏落地后提交最终值', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    nativeAt(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()

    await wheel(wrapper, [2025, 3, 8, 9, 5])
    nativeAt(wrapper).vm.$emit('pickend')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: at(2025, 3, 8, 9, 5) })
  })

  it('同一轮中 pickend 先于原生 change 时校验和提交最终值', async () => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    nativeAt(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(beforeConfirm).not.toHaveBeenCalled()

    // wheel 会同步派发原生 change，两次事件之间不能等待 nextTick。
    nativeAt(wrapper).vm.$emit('pickend')
    await wheel(wrapper, [2025, 3, 8, 9, 5])

    const value = at(2025, 3, 8, 9, 5)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(value)
    expect(wrapper.emitted('update:modelValue')).toEqual([[value]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value }]])
  })

  it('区间结束侧 pickend 先到时等待禁用项纠偏，再异步校验和提交', async () => {
    const start = at(2024, 6, 15, 10, 0)
    const end = at(2024, 6, 20, 18, 30)
    const pending = deferred()
    const beforeConfirm = vi.fn(() => pending.promise)
    const wrapper = mountPicker({ modelValue: [start, end], visible: true, beforeConfirm })
    await settle()
    await wrapper.findAll('.wd-datetime-picker__range-item')[1].trigger('click')
    await settle()
    nativeAt(wrapper, 1).vm.$emit('pickstart')
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    nativeAt(wrapper, 1).vm.$emit('pickend')
    await wheel(wrapper, [2024, 6, 10, 18, 30], 1)

    const value = [start, at(2024, 6, 15, 18, 30)]
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(value)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()

    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([[value]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value }]])
  })

  it('滚动中确认也经过 beforeConfirm，且只调用一次', async () => {
    const beforeConfirm = vi.fn((value: DatetimePickerValue) => value !== undefined)
    const wrapper = mountPicker({ visible: true, beforeConfirm })
    await settle()
    nativeAt(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(beforeConfirm).not.toHaveBeenCalled()
    await wheel(wrapper, [2025, 3, 8, 9, 5])
    nativeAt(wrapper).vm.$emit('pickend')
    await settle()
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm.mock.calls[0][0]).toBe(at(2025, 3, 8, 9, 5))
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('滚动中确认但未产生 change 时使用当前草稿提交', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    nativeAt(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    nativeAt(wrapper).vm.$emit('pickend')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: BASE })
  })
})

describe('DatetimePicker 动态 props 与双实例', () => {
  it('外部 modelValue 更新后打开会使用新值', async () => {
    const wrapper = mountPicker({ visible: false })
    await settle()
    await wrapper.setProps({ modelValue: [at(2024, 1, 5), at(2024, 2, 6)] })
    await settle()
    ;(wrapper.vm as unknown as { open: () => void; close: () => void }).open()
    await settle()
    expect(innerPickerAt(wrapper, 0).props('modelValue')).toEqual([2024, 1, 5, 0, 0])
    expect(innerPickerAt(wrapper, 1).props('modelValue')).toEqual([2024, 2, 6, 0, 0])
  })

  it('区间切换为单值后不再显示区间标签', async () => {
    const wrapper = mountPicker({ modelValue: [BASE, at(2024, 6, 20)], visible: true })
    await settle()
    expect(wrapper.findAll('.wd-datetime-picker__range').length).toBe(1)
    await wrapper.setProps({ modelValue: BASE })
    await settle()
    expect(wrapper.findAll('.wd-datetime-picker__range').length).toBe(0)
    expect(views(wrapper)).toHaveLength(1)
  })

  it('透传 itemHeight/visibleItemCount/valueKey/labelKey 与 immediateChange 到两侧 View', async () => {
    const wrapper = mountPicker({
      modelValue: [BASE, at(2024, 6, 20)],
      visible: true,
      itemHeight: 50,
      visibleItemCount: 4,
      valueKey: 'v',
      labelKey: 'l',
      immediateChange: true
    })
    await settle()
    for (const view of views(wrapper)) {
      expect(view.props()).toMatchObject({ itemHeight: 50, visibleItemCount: 4, valueKey: 'v', labelKey: 'l', immediateChange: true })
    }
  })

  it('外部 visible=false 会作废在途的 beforeConfirm', async () => {
    const pending = deferred()
    const wrapper = mountPicker({ visible: true, beforeConfirm: () => pending.promise })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.setProps({ visible: false })
    await settle()
    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('time 区间默认上界沿用旧版 HH:mm（即使 useSecond 也只到 23:59:00）', async () => {
    const wrapper = mountPicker({ modelValue: ['', ''], type: 'time', useSecond: true, visible: true })
    await settle()
    expect(viewAt(wrapper, 0).props('modelValue')).toBe('00:00:00')
    expect(viewAt(wrapper, 1).props('modelValue')).toBe('23:59:00')
    // 标签在秒回填前按空串拼接，不抛错。
    expect(wrapper.findAll('.wd-datetime-picker__range-text').map((node) => node.text())).toEqual(['00:00:00', '23:59:00'])
  })

  it('动态修改 minDate/maxDate 后列范围随之变化', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    expect(columnsAt(wrapper)[0].map((option) => option.value)).toContain(2020)
    await wrapper.setProps({ minDate: at(2023, 1, 1) })
    await settle()
    expect(columnsAt(wrapper)[0].map((option) => option.value)).not.toContain(2020)
    expect(columnsAt(wrapper)[0].map((option) => option.value)).toContain(2023)
  })

  it('两个实例各自提交，不串值', async () => {
    const host = mount(
      defineComponent({
        setup() {
          return () =>
            h('div', [
              h(WdDatetimePicker, { modelValue: BASE, minDate: MIN, maxDate: MAX, visible: true, class: 'first' }),
              h(WdDatetimePicker, { modelValue: at(2025, 1, 2, 3, 4), minDate: MIN, maxDate: MAX, visible: true, class: 'second' })
            ])
        }
      }),
      { global: globalStubs, attachTo: document.body }
    )
    await settle()
    const pickers = host.findAllComponents(WdDatetimePicker)
    expect(pickers).toHaveLength(2)
    await pickers[0].get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    expect(pickers[0].emitted('confirm')![0][0]).toEqual({ value: BASE })
    expect(pickers[1].emitted('confirm')).toBeUndefined()
    expect(views(pickers[1])[0].findComponent(WdPickerView).props('modelValue')).toEqual([2025, 1, 2, 3, 4])
  })

  it('隐藏后卸载不会留下迟到回调', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    nativeAt(wrapper).vm.$emit('change', { detail: { value: [4, 2, 7, 9, 5] } })
    wrapper.unmount()
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })
})

describe('DatetimePicker 验收回归', () => {
  it('外部模型更新使正在等待的确认失效', async () => {
    const pending = deferred()
    const wrapper = mountPicker({ visible: true, beforeConfirm: () => pending.promise })
    await settle()
    await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.setProps({ modelValue: at(2025, 2, 3) })
    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it('Popup 先更新 modelValue 再发 close 时仍只取消一次', async () => {
    const wrapper = mountPicker({ visible: true })
    await settle()
    const popup = wrapper.getComponent(WdPopup)
    popup.vm.$emit('update:modelValue', false)
    popup.vm.$emit('close')
    popup.vm.$emit('close')
    await settle()
    expect(wrapper.emitted('cancel')).toEqual([[]])
  })
})

it('页面隐藏使旧确认失效，恢复不会迟到提交', async () => {
  const pending = deferred()
  const wrapper = mountPicker({ visible: true, beforeConfirm: () => pending.promise })
  await settle()
  await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
  await settle()
  lifecycleHooks.hide.forEach((callback) => callback())
  pending.resolve(true)
  await settle()
  expect(wrapper.emitted('confirm')).toBeUndefined()
})

it('区间零时间戳与自定义 labelKey 保留有效展示和提交值', async () => {
  const wrapper = mountPicker({ modelValue: [0, BASE], minDate: 0, visible: true, valueKey: 'id', labelKey: 'title' })
  await settle()
  const labels = wrapper.findAll('.wd-datetime-picker__range-text')
  expect(labels[0].text()).toContain('1970')
  expect(labels[0].text()).not.toContain('undefined')
  await wrapper.get('.wd-datetime-picker__action--confirm').trigger('click')
  await settle()
  expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual({ value: [0, BASE] })
})

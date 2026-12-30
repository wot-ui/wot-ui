import { flushPromises, mount } from '@vue/test-utils'
import WdDatetimePicker from '@/uni_modules/wot-ui/components/wd-datetime-picker/wd-datetime-picker.vue'
import { describe, expect, test, vi } from 'vitest'
import { nextTick } from 'vue'
import WdPopup from '@/uni_modules/wot-ui/components/wd-popup/wd-popup.vue'
import WdDatetimePickerView from '@/uni_modules/wot-ui/components/wd-datetime-picker-view/wd-datetime-picker-view.vue'
import type { DatetimePickerProps } from '@/uni_modules/wot-ui/components/wd-datetime-picker/types'

const globalConfig = {
  components: {
    WdPopup,
    WdDatetimePickerView
  },
  stubs: {
    WdTransition: {
      template: '<div><slot /></div>'
    }
  }
}

describe('WdDatetimePicker 日期时间选择器', () => {
  test('基本渲染', async () => {
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()
    await nextTick()

    // 检查是否渲染了 popup
    expect(wrapper.findComponent(WdPopup).exists()).toBe(true)
    // 检查是否渲染了 wraper
    expect(wrapper.find('.wd-datetime-picker__wraper').exists()).toBe(true)
    // 检查是否渲染了 view
    expect(wrapper.findComponent(WdDatetimePickerView).exists()).toBe(true)
  })

  test('标题和按钮文案', async () => {
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        title: '选择时间',
        cancelButtonText: '放弃',
        confirmButtonText: '确定',
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()
    await nextTick()

    const title = wrapper.find('.wd-datetime-picker__title-text')
    expect(title.exists()).toBe(true)
    expect(title.text()).toBe('选择时间')

    // 取消和确定按鈕都在 wd-datetime-picker__title 内的 wd-datetime-picker__action
    const actions = wrapper.findAll('.wd-datetime-picker__action')
    expect(actions[0].text()).toBe('放弃')
    expect(actions[1].text()).toBe('确定')
  })

  test('cancel 事件', async () => {
    const onCancel = vi.fn()
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        onCancel,
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()

    // 点击取消按鈕（第一个 action）
    await wrapper.findAll('.wd-datetime-picker__action')[0].trigger('click')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  test('confirm 事件', async () => {
    const onConfirm = vi.fn()
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        onConfirm,
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()

    // 点击确定按钮
    const confirmBtn = wrapper.findAll('.wd-datetime-picker__action')[1]
    await confirmBtn.trigger('click')

    expect(wrapper.emitted('confirm')).toBeTruthy()
    const emitEvent = wrapper.emitted('confirm') as any[]
    expect(emitEvent[0][0]).toHaveProperty('value')
  })

  test('空日期取消后重新打开，不滑动直接确认应回填滚轮选中的日期', async () => {
    const minDate = new Date(2024, 4, 17).getTime()
    // 保留真实过渡组件，覆盖 H5 首开懒渲染、取消后复用滚轮的过程。
    const wrapper = mount(WdDatetimePicker, { props: { type: 'date', modelValue: '', minDate } })
    const actions = () => wrapper.findAll('.wd-datetime-picker__action')

    await wrapper.setProps({ visible: true })
    await vi.waitFor(() => expect(actions()).toHaveLength(2))
    // 保留滚轮首次挂载时的 change，确认本身不应再触发选中值变化。
    expect(wrapper.emitted('change')).toContainEqual([{ value: minDate }])
    await actions()[0].trigger('click')
    await wrapper.setProps({ visible: false })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()

    await wrapper.setProps({ visible: true })
    const changeCount = wrapper.emitted('change')?.length
    await actions()[1].trigger('click')
    expect(wrapper.emitted('change')?.length).toBe(changeCount)
    expect(wrapper.emitted('update:modelValue')).toEqual([[minDate]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: minDate }]])
    wrapper.unmount()
  })

  const minDate = new Date(2024, 0, 1).getTime()
  const maxDate = new Date(2025, 0, 1).getTime()
  const beforeEpoch = new Date(1960, 0, 1).getTime()
  test.each<{ name: string; props: Partial<DatetimePickerProps>; expected: string | number }>([
    { name: '空日期', props: { modelValue: '' }, expected: minDate },
    { name: '早于最小日期的 0', props: { modelValue: 0 }, expected: minDate },
    { name: '晚于最大日期', props: { modelValue: maxDate + 1 }, expected: maxDate },
    { name: '空日期且滚轮选中时间戳 0', props: { modelValue: '', minDate: beforeEpoch }, expected: 0 },
    { name: '范围内的时间戳 0', props: { modelValue: 0, minDate: beforeEpoch }, expected: 0 },
    { name: '空时间', props: { type: 'time', modelValue: '', minHour: 8, minMinute: 5 }, expected: '08:05' },
    { name: '带秒的空时间', props: { type: 'time', modelValue: '', useSecond: true, minSecond: 3 }, expected: '00:00:03' }
  ])('滚轮已挂载时首次直接确认，$name 的校验和回填值一致', async ({ props, expected }) => {
    const beforeConfirm = vi.fn(() => true)
    // 同步渲染插槽，模拟微信小程序在弹窗打开前已经挂载滚轮。
    const wrapper = mount(WdDatetimePicker, {
      props: { type: 'date', modelValue: '', minDate, maxDate, beforeConfirm, ...props },
      global: globalConfig
    })
    await nextTick()
    expect(wrapper.findComponent(WdDatetimePickerView).exists()).toBe(true)
    await wrapper.setProps({ visible: true })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.findAll('.wd-datetime-picker__action')[1].trigger('click')

    expect(beforeConfirm).toHaveBeenCalledWith(expected)
    expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: expected }]])
    wrapper.unmount()
  })

  test('update:visible 事件', async () => {
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()

    // 初始可能触发 true
    expect(wrapper.emitted('update:visible')).toBeTruthy()

    // 触发 close
    const popup = wrapper.findComponent(WdPopup)
    popup.vm.$emit('close')
    await nextTick()

    const events = wrapper.emitted('update:visible') as any[]
    // 检查最后一次是 false
    expect(events[events.length - 1]).toEqual([false])
  })

  test('Loading 状态', async () => {
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()

    // 组件显示时包含内部 datetime-picker-view
    const view = wrapper.findComponent(WdDatetimePickerView)
    expect(view.exists()).toBe(true)
  })

  test('内部视图集成与值同步', async () => {
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: new Date(2024, 0, 1).getTime(),
        type: 'date',
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()

    const view = wrapper.findComponent(WdDatetimePickerView)
    const newDate = new Date(2024, 5, 1).getTime()

    // 模拟视图 change
    view.vm.$emit('change', { value: newDate, columns: [] })
    await nextTick()

    // 点击确定
    const confirmBtn = wrapper.findAll('.wd-datetime-picker__action')[1]
    await confirmBtn.trigger('click')

    expect(wrapper.emitted('confirm')).toBeTruthy()
    const confirmPayload: any = wrapper.emitted('confirm')?.[0][0]
    expect(confirmPayload?.value).toBe(newDate)

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const updateEvents = wrapper.emitted('update:modelValue') as any[]
    expect(updateEvents[updateEvents.length - 1][0]).toBe(newDate)
  })

  test('beforeConfirm 钩子', async () => {
    const beforeConfirm = vi.fn(() => {
      return false // 阻止确认
    })

    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        beforeConfirm,
        rootPortal: false
      },
      global: globalConfig
    })
    await wrapper.vm.$nextTick()

    // 点击确定
    await wrapper.findAll('.wd-datetime-picker__action')[1].trigger('click')

    expect(beforeConfirm).toHaveBeenCalled()
    expect(wrapper.emitted('confirm')).toBeFalsy() // 不应触发 confirm
  })

  test('异步校验期间修改最小分钟，确认时仍提交已校验的时间', async () => {
    let resolveConfirm!: (allowed: boolean) => void
    const validation = new Promise<boolean>((resolve) => {
      resolveConfirm = resolve
    })
    const beforeConfirm = vi.fn(() => validation)
    const wrapper = mount(WdDatetimePicker, {
      props: { type: 'time', modelValue: '08:03', minMinute: 3, beforeConfirm },
      global: globalConfig
    })

    await wrapper.setProps({ visible: true })
    await wrapper.findAll('.wd-datetime-picker__action')[1].trigger('click')
    expect(beforeConfirm).toHaveBeenCalledWith('08:03')

    // 校验尚未结束时，父组件将可选的最小分钟从 3 改为 10。
    await wrapper.setProps({ minMinute: 10 })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    resolveConfirm(true)
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')).toEqual([['08:03']])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: '08:03' }]])
    wrapper.unmount()
  })

  test('region 模式下展示范围切换并触发 toggle', async () => {
    const start = new Date(2024, 0, 1).getTime()
    const end = new Date(2024, 0, 3).getTime()
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: [start, end],
        type: 'date',
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })

    await nextTick()

    expect(wrapper.find('.wd-datetime-picker__range').exists()).toBe(true)
    await wrapper.findAll('.wd-datetime-picker__range-item')[1].trigger('click')

    const toggleEvents = wrapper.emitted('toggle') as any[]
    expect(toggleEvents).toBeTruthy()
    expect(toggleEvents[toggleEvents.length - 1][0]).toBe(end)
  })

  test('onChangeStart 在区间模式下超过结束值时会被校正', async () => {
    const start = new Date(2024, 0, 1).getTime()
    const end = new Date(2024, 0, 2).getTime()
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: [start, end],
        type: 'date',
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })

    await nextTick()
    ;(wrapper.vm as any).onChangeStart({
      value: new Date(2024, 0, 5).getTime(),
      columns: [{ type: 'year' }, { type: 'month' }, { type: 'date' }]
    })

    await nextTick()
    const changeEvents = wrapper.emitted('change') as any[]
    expect(changeEvents).toBeTruthy()
    const value = changeEvents[changeEvents.length - 1][0].value
    expect(value[0]).toBe(value[1])
  })

  test('onChangeEnd 在区间模式下早于开始值时会被校正', async () => {
    const start = new Date(2024, 0, 5).getTime()
    const end = new Date(2024, 0, 6).getTime()
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: [start, end],
        type: 'date',
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })

    await nextTick()
    ;(wrapper.vm as any).onChangeEnd({
      value: new Date(2024, 0, 1).getTime(),
      columns: [{ type: 'year' }, { type: 'month' }, { type: 'date' }]
    })

    await nextTick()
    const changeEvents = wrapper.emitted('change') as any[]
    expect(changeEvents).toBeTruthy()
    const value = changeEvents[changeEvents.length - 1][0].value
    expect(value[0]).toBe(value[1])
  })

  test('pickstart 后 confirm 会延迟到 pickend 再触发', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: true,
        rootPortal: false
      },
      global: globalConfig
    })

    await nextTick()
    ;(wrapper.vm as any).onPickStart()
    ;(wrapper.vm as any).onConfirm()
    expect(wrapper.emitted('confirm')).toBeFalsy()
    ;(wrapper.vm as any).onPickEnd()
    vi.advanceTimersByTime(60)
    await nextTick()

    expect(wrapper.emitted('confirm')).toBeTruthy()
    vi.useRealTimers()
  })

  test('expose open/close 可控制弹窗显隐', async () => {
    const wrapper = mount(WdDatetimePicker, {
      props: {
        modelValue: Date.now(),
        visible: false,
        rootPortal: false
      },
      global: globalConfig
    })

    ;(wrapper.vm as any).open()
    await nextTick()
    expect(wrapper.emitted('open')).toBeTruthy()
    ;(wrapper.vm as any).close()
    await nextTick()
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })
})

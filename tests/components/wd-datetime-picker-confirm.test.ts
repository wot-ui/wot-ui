import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdDatetimePicker from '@/uni_modules/wot-ui/components/wd-datetime-picker/wd-datetime-picker.vue'
import WdDatetimePickerView from '@/uni_modules/wot-ui/components/wd-datetime-picker-view/wd-datetime-picker-view.vue'
import WdPopup from '@/uni_modules/wot-ui/components/wd-popup/wd-popup.vue'
import type { DatetimePickerProps } from '@/uni_modules/wot-ui/components/wd-datetime-picker/types'

const wrappers: ReturnType<typeof mount>[] = []

function mountPicker(props: Partial<DatetimePickerProps> = {}) {
  const pending: Array<(allowed: boolean) => void> = []
  const beforeConfirm = vi.fn(
    () =>
      new Promise<boolean>((resolve) => {
        pending.push(resolve)
      })
  )
  const wrapper = mount(WdDatetimePicker, {
    props: { type: 'time', modelValue: '08:03', visible: true, beforeConfirm, ...props },
    global: { stubs: { WdTransition: { template: '<div><slot /></div>' } } }
  })
  wrappers.push(wrapper)
  const confirm = () => wrapper.findAll('.wd-datetime-picker__action')[1].trigger('click')
  const cancel = () => wrapper.findAll('.wd-datetime-picker__action')[0].trigger('click')
  const view = () => wrapper.findComponent(WdDatetimePickerView)
  const isOpen = () => wrapper.findComponent(WdPopup).props('modelValue')
  return { wrapper, pending, beforeConfirm, confirm, cancel, view, isOpen }
}

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.useRealTimers()
})

describe('WdDatetimePicker 异步确认有效期', () => {
  test.each(['取消按钮', '外部关闭', '遮罩关闭', '暴露 close', '卸载'] as const)('%s 后旧校验通过也不提交', async (action) => {
    const { wrapper, confirm, cancel, pending } = mountPicker()
    await nextTick()
    await confirm()
    expect(pending).toHaveLength(1)
    if (action === '取消按钮') await cancel()
    if (action === '外部关闭') await wrapper.setProps({ visible: false })
    if (action === '遮罩关闭') wrapper.findComponent(WdPopup).vm.$emit('close')
    if (action === '暴露 close') wrapper.vm.close()
    if (action === '卸载') wrapper.unmount()
    pending[0](true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  test.each(['旧确认先完成', '新确认先完成'] as const)('取消后重开，%s 只允许新确认提交', async (order) => {
    const { wrapper, confirm, cancel, pending, isOpen } = mountPicker()
    await nextTick()
    await confirm()
    await cancel()
    await wrapper.setProps({ visible: false, modelValue: '09:30' })
    await wrapper.setProps({ visible: true })
    await confirm()
    expect(pending).toHaveLength(2)
    if (order === '旧确认先完成') {
      pending[0](true)
      await flushPromises()
      expect(isOpen()).toBe(true)
      expect(wrapper.emitted('confirm')).toBeUndefined()
      pending[1](true)
    } else {
      pending[1](true)
      await flushPromises()
      pending[0](true)
    }
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([['09:30']])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: '09:30' }]])
    expect(isOpen()).toBe(false)
  })

  test.each([true, false])('快速重复完成后以最新校验为准，最新结果为 %s', async (allowed) => {
    const { wrapper, confirm, pending, isOpen } = mountPicker()
    await nextTick()
    await confirm()
    await confirm()
    expect(pending).toHaveLength(2)
    pending[1](allowed)
    await flushPromises()
    pending[0](true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual(allowed ? [['08:03']] : [])
    expect(wrapper.emitted('confirm') ?? []).toEqual(allowed ? [[{ value: '08:03' }]] : [])
    expect(isOpen()).toBe(!allowed)
  })

  test.each([
    ['同值草稿', '08:18', true],
    ['不同值草稿', '09:30', false]
  ] as const)('父级回写%s，只有仍有效的校验可以提交', async (_, external, allowed) => {
    const { wrapper, confirm, view, pending, isOpen } = mountPicker()
    await nextTick()
    view().vm.$emit('update:modelValue', '08:18')
    view().vm.$emit('change', { value: '08:18', columns: [] })
    await nextTick()
    await confirm()
    await wrapper.setProps({ modelValue: external })
    pending[0](true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual(allowed ? [['08:18']] : [])
    expect(wrapper.emitted('confirm') ?? []).toEqual(allowed ? [[{ value: '08:18' }]] : [])
    expect(isOpen()).toBe(!allowed)
  })

  test('校验期间滚轮变更后，旧校验不能提交，重新确认使用新值', async () => {
    const { wrapper, confirm, view, pending, isOpen } = mountPicker()
    await nextTick()
    await confirm()
    view().vm.$emit('update:modelValue', '08:18')
    view().vm.$emit('change', { value: '08:18', columns: [] })
    await nextTick()
    pending[0](true)
    await flushPromises()
    expect(isOpen()).toBe(true)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    await confirm()
    pending[1](true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([['08:18']])
  })

  test('校验期间重新开始滑动，即使值尚未回传也不能提交旧确认', async () => {
    const { wrapper, confirm, view, pending, isOpen } = mountPicker()
    await nextTick()
    await confirm()
    view().vm.$emit('pickstart')
    pending[0](true)
    await flushPromises()
    expect(isOpen()).toBe(true)
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  test.each([{ type: 'datetime' as const }, { useSecond: true }])('校验期间改变值的解释方式 %j 后废弃旧确认', async (props) => {
    const initial = 'type' in props ? { type: 'date' as const, modelValue: new Date(2024, 0, 1).getTime() } : {}
    const { wrapper, confirm, pending, isOpen } = mountPicker(initial)
    await nextTick()
    await confirm()
    await wrapper.setProps(props)
    pending[0](true)
    await flushPromises()
    expect(isOpen()).toBe(true)
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  test.each(['', 0, null])('空值或 0 输入 %s 直接完成仍回填日期边界', async (modelValue) => {
    const minDate = new Date(2024, 0, 1).getTime()
    // null 是既有运行时输入，不扩展公开 prop 类型。
    const { wrapper, confirm, beforeConfirm, pending } = mountPicker({ type: 'date', modelValue: modelValue as string | number, minDate })
    await nextTick()
    await confirm()
    expect(beforeConfirm).toHaveBeenCalledWith(minDate)
    pending[0](true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([[minDate]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: minDate }]])
  })

  test('区间草稿变化后逆序通过，只提交最新区间', async () => {
    const { wrapper, confirm, view, pending } = mountPicker({ modelValue: ['08:03', '09:30'] })
    await nextTick()
    await confirm()
    view().vm.$emit('update:modelValue', '08:18')
    view().vm.$emit('change', { value: '08:18', columns: [] })
    await nextTick()
    await confirm()
    pending[1](true)
    await flushPromises()
    pending[0](true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['08:18', '09:30']]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: ['08:18', '09:30'] }]])
  })

  test('滚动结束后取消重开，旧延时任务不确认新弹窗', async () => {
    vi.useFakeTimers()
    const { wrapper, confirm, cancel, view, beforeConfirm, isOpen } = mountPicker()
    await nextTick()
    view().vm.$emit('pickstart')
    await confirm()
    view().vm.$emit('pickend')
    await cancel()
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    await vi.advanceTimersByTimeAsync(60)
    expect(beforeConfirm).not.toHaveBeenCalled()
    expect(isOpen()).toBe(true)
    await confirm()
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
  })

  test('pickend 后的 change 仍在延时确认前生效', async () => {
    vi.useFakeTimers()
    const { wrapper, confirm, view, beforeConfirm, pending } = mountPicker()
    await nextTick()
    view().vm.$emit('pickstart')
    await confirm()
    view().vm.$emit('pickend')
    view().vm.$emit('update:modelValue', '08:18')
    view().vm.$emit('change', { value: '08:18', columns: [] })
    await vi.advanceTimersByTimeAsync(60)
    expect(beforeConfirm).toHaveBeenCalledWith('08:18')
    pending[0](true)
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.emitted('confirm')).toEqual([[{ value: '08:18' }]])
  })

  test('滚动中父级更新 modelValue 后，新的完成操作仍等待 pickend', async () => {
    vi.useFakeTimers()
    const { wrapper, confirm, view, beforeConfirm } = mountPicker()
    await nextTick()
    view().vm.$emit('pickstart')
    await wrapper.setProps({ modelValue: '09:30' })
    await confirm()
    expect(beforeConfirm).not.toHaveBeenCalled()
    view().vm.$emit('pickend')
    await vi.advanceTimersByTimeAsync(60)
    expect(beforeConfirm).toHaveBeenCalledWith('09:30')
  })

  test('受控 v-model 更新在 confirm 前完成且只提交一次', async () => {
    const model = ref<string | number>('08:03')
    const visible = ref(true)
    const events: string[] = []
    let accept!: (allowed: boolean) => void
    const beforeConfirm = vi.fn(() => new Promise<boolean>((resolve) => (accept = resolve)))
    const host = mount(
      defineComponent(
        () => () =>
          h(WdDatetimePicker, {
            type: 'time',
            modelValue: model.value,
            visible: visible.value,
            beforeConfirm,
            'onUpdate:modelValue': (value: string | number) => {
              events.push('update')
              model.value = value
            },
            'onUpdate:visible': (value: boolean) => (visible.value = value),
            onConfirm: () => events.push(`confirm ${model.value}`)
          })
      ),
      { global: { stubs: { WdTransition: { template: '<div><slot /></div>' } } } }
    )
    wrappers.push(host)
    await nextTick()
    const picker = host.findComponent(WdDatetimePicker)
    const view = picker.findComponent(WdDatetimePickerView)
    view.vm.$emit('update:modelValue', '08:18')
    view.vm.$emit('change', { value: '08:18', columns: [] })
    await picker.findAll('.wd-datetime-picker__action')[1].trigger('click')
    accept(true)
    await flushPromises()
    expect(model.value).toBe('08:18')
    expect(visible.value).toBe(false)
    expect(events).toEqual(['update', 'confirm 08:18'])
  })
})

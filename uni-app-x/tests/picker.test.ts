import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdPicker from '../uni_modules/wot-ui-x/components/wd-picker/wd-picker.vue'
import WdPickerView from '../uni_modules/wot-ui-x/components/wd-picker-view/wd-picker-view.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import type { PickerBeforeConfirm, PickerConfirmPayload } from '../uni_modules/wot-ui-x/components/wd-picker/types'
import type { PickerOption } from '../uni_modules/wot-ui-x/components/wd-picker-view/types'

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

const globalStubs = { stubs: { 'picker-view': NativePickerView, 'picker-view-column': NativePickerViewColumn } }

const columns: PickerOption[] = [
  { value: '选项1', label: '选项1' },
  { value: '选项2', label: '选项2' },
  { value: '选项3', label: '选项3' }
]

function mountPicker(props: Record<string, unknown> = {}) {
  return mount(WdPicker, { props, global: globalStubs, attachTo: document.body })
}

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function pickerView(wrapper: ReturnType<typeof mountPicker>) {
  return wrapper.findComponent(WdPickerView)
}

function nativePicker(wrapper: ReturnType<typeof mountPicker>) {
  return wrapper.findComponent(NativePickerView)
}

async function wheel(wrapper: ReturnType<typeof mountPicker>, value: number[]) {
  nativePicker(wrapper).vm.$emit('change', { detail: { value } })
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
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('Picker 公共 API', () => {
  it('默认值与旧版一致，暴露 open/close，title 等保持无默认值', async () => {
    const wrapper = mountPicker()
    await settle()
    expect(wrapper.props()).toMatchObject({
      customClass: '',
      customStyle: '',
      customViewClass: '',
      closeOnClickModal: true,
      safeAreaInsetBottom: true,
      itemHeight: 44,
      visibleItemCount: 6,
      valueKey: 'value',
      labelKey: 'label',
      cascade: false,
      childrenKey: 'children',
      modelValue: [],
      columns: [],
      zIndex: 15,
      immediateChange: false,
      rootPortal: false,
      visible: false
    })
    expect(wrapper.props('title')).toBeUndefined()
    expect(wrapper.props('cancelButtonText')).toBeUndefined()
    expect(wrapper.props('confirmButtonText')).toBeUndefined()
    expect(typeof (wrapper.vm as Record<string, unknown>).open).toBe('function')
    expect(typeof (wrapper.vm as Record<string, unknown>).close).toBe('function')
  })

  it('customClass/customStyle 落到根节点，customViewClass 传给 PickerView', async () => {
    const wrapper = mountPicker({
      columns,
      modelValue: ['选项1'],
      visible: true,
      customClass: 'my-picker',
      customStyle: 'margin-top:6px;',
      customViewClass: 'my-view'
    })
    await settle()
    const root = wrapper.get('.wd-picker')
    expect(root.classes()).toContain('my-picker')
    expect((root.element as HTMLElement).style.marginTop).toBe('6px')
    expect(pickerView(wrapper).props('customClass')).toBe('my-view')
  })

  it('所有透传 props 到达 Popup 与 PickerView', async () => {
    const keyedColumns = [
      { id: 'a', text: 'A', value: 'a', label: 'A' },
      { id: 'b', text: 'B', value: 'b', label: 'B' }
    ]
    const wrapper = mountPicker({
      columns: keyedColumns,
      modelValue: ['a'],
      visible: true,
      title: '标题',
      cancelButtonText: '取 消',
      confirmButtonText: '确 定',
      closeOnClickModal: false,
      safeAreaInsetBottom: false,
      itemHeight: 50,
      visibleItemCount: 4,
      valueKey: 'id',
      labelKey: 'text',
      cascade: true,
      childrenKey: 'sub',
      immediateChange: true,
      zIndex: 200
    })
    await settle()
    const popup = wrapper.getComponent(WdPopup)
    expect(popup.props('position')).toBe('bottom')
    expect(popup.props('closeOnClickModal')).toBe(false)
    expect(popup.props('zIndex')).toBe(200)
    expect(popup.props('rootPortal')).toBe(false)
    // App 的百分比离场位移不能代替最终隐藏，关闭后仍保留组件实例。
    expect(popup.props('hideWhenClose')).toBe(true)
    expect(popup.props('modelValue')).toBe(true)

    const view = pickerView(wrapper)
    expect(view.props()).toMatchObject({
      itemHeight: 50,
      visibleItemCount: 4,
      valueKey: 'id',
      labelKey: 'text',
      cascade: true,
      childrenKey: 'sub',
      immediateChange: true
    })

    // rootPortal 只透传给 Popup；外移需要页面宿主，不在本用例伪造。
    const portal = mountPicker({ columns, modelValue: ['选项1'], visible: true, rootPortal: true })
    await settle()
    expect(portal.getComponent(WdPopup).props('rootPortal')).toBe(true)
  })

  it('标题与按钮文案：默认中文，传入值覆盖，无标题时不渲染标题', async () => {
    const plain = mountPicker({ columns, visible: true })
    await settle()
    expect(plain.get('.wd-picker__action--cancel').text()).toBe('取消')
    expect(plain.get('.wd-picker__action--confirm').text()).toBe('完成')
    expect(plain.find('.wd-picker__title').exists()).toBe(false)

    const custom = mountPicker({ columns, visible: true, title: '选择', cancelButtonText: '取消吧', confirmButtonText: '确定吧' })
    await settle()
    expect(custom.get('.wd-picker__title').text()).toBe('选择')
    expect(custom.get('.wd-picker__action--cancel').text()).toBe('取消吧')
    expect(custom.get('.wd-picker__action--confirm').text()).toBe('确定吧')
  })

  it('底部安全区由 Picker 自己补齐，safeAreaInsetBottom=false 时为 0', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 34 } }) })
    const safe = mountPicker({ columns, visible: true })
    await settle()
    expect((safe.get('.wd-picker__wraper').element as HTMLElement).style.paddingBottom).toBe('34px')

    const unsafe = mountPicker({ columns, visible: true, safeAreaInsetBottom: false })
    await settle()
    expect((unsafe.get('.wd-picker__wraper').element as HTMLElement).style.paddingBottom).toBe('0px')
  })
})

describe('Picker 打开与草稿', () => {
  it('visible=true 打开：发 open 与 update:visible，并从 props 重置草稿', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项2'], visible: true })
    await settle()
    expect(wrapper.emitted('open')).toEqual([[]])
    expect(wrapper.emitted('update:visible')![0]).toEqual([true])
    expect(pickerView(wrapper).props('modelValue')).toEqual(['选项2'])
  })

  it('open() 从当前 props 重置草稿与列', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: false })
    await settle()
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(false)
    await wrapper.setProps({ modelValue: ['选项3'] })
    wrapper.vm.open()
    await settle()
    expect(wrapper.emitted('open')).toEqual([[]])
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(true)
    expect(pickerView(wrapper).props('modelValue')).toEqual(['选项3'])
  })

  it('滚轮只改草稿，不提交；取消不发 update:modelValue', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    await wheel(wrapper, [1])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(pickerView(wrapper).props('modelValue')).toEqual(['选项2'])

    await wrapper.get('.wd-picker__action--cancel').trigger('click')
    await settle()
    expect(wrapper.emitted('cancel')).toEqual([[]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])
  })

  it('取消后重新打开恢复 props 值，而不是上次草稿', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    await wheel(wrapper, [2])
    await wrapper.get('.wd-picker__action--cancel').trigger('click')
    await settle()
    await wrapper.setProps({ visible: false })
    await settle()
    await wrapper.setProps({ visible: true })
    await settle()
    expect(pickerView(wrapper).props('modelValue')).toEqual(['选项1'])
  })

  it('外部 visible=false 仅隐藏，不发 cancel；close() 走 cancel', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    await wrapper.setProps({ visible: false })
    await settle()
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(false)
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])

    await wrapper.setProps({ visible: true })
    await settle()
    wrapper.vm.close()
    await settle()
    expect(wrapper.emitted('cancel')).toEqual([[]])
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])
  })

  it('Popup 自身关闭只补发一次 cancel', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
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

describe('Picker 确认提交', () => {
  it('确认提交 update:modelValue 再 confirm({value, selectedItems})，并关闭弹窗', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    await wheel(wrapper, [1])
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['选项2']]])
    expect(wrapper.emitted('confirm')![0][0]).toEqual({
      value: ['选项2'],
      selectedItems: [{ value: '选项2', label: '选项2' }]
    })
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(false)
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])
    expect(wrapper.emitted('cancel')).toBeUndefined()
  })

  it('未滚动时确认提交当前选中值', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项3'], visible: true })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({ value: ['选项3'] })
  })

  it('弹窗关闭后确认不再提交', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    await wrapper.setProps({ visible: false })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('关闭动画期间（Popup modelValue 已 false）再次确认仍不提交', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')!.length).toBe(1)
  })
})

describe('Picker beforeConfirm', () => {
  it('无钩子直接确认；同步 true/false 分别通过/拦截', async () => {
    const noHook = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    await noHook.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(noHook.emitted('confirm')!.length).toBe(1)

    const pass = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => true })
    await settle()
    await pass.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(pass.emitted('confirm')!.length).toBe(1)

    const block = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => false })
    await settle()
    await block.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(block.emitted('confirm')).toBeUndefined()
    expect(block.findComponent(WdPopup).props('modelValue')).toBe(true)
  })

  it('Promise<true> 通过，Promise<false>/reject 不提交', async () => {
    const yes = deferred()
    const pass = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => yes.promise })
    await settle()
    await pass.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(pass.emitted('confirm')).toBeUndefined()
    yes.resolve(true)
    await settle()
    expect(pass.emitted('confirm')!.length).toBe(1)

    const no = deferred()
    const block = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => no.promise })
    await settle()
    await block.get('.wd-picker__action--confirm').trigger('click')
    no.resolve(false)
    await settle()
    expect(block.emitted('confirm')).toBeUndefined()

    const failed = deferred()
    const rejected = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => failed.promise })
    await settle()
    await rejected.get('.wd-picker__action--confirm').trigger('click')
    failed.reject(new Error('校验失败'))
    await settle()
    expect(rejected.emitted('confirm')).toBeUndefined()
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('beforeConfirm 异步校验失败'))
  })

  it('同步 throw 不提交并告警，弹窗保持打开', async () => {
    const wrapper = mountPicker({
      columns,
      modelValue: ['选项1'],
      visible: true,
      beforeConfirm: () => {
        throw new Error('boom')
      }
    })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.findComponent(WdPopup).props('modelValue')).toBe(true)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('beforeConfirm 执行失败'))
  })

  it('校验与最终提交使用同一值快照：等待期间滚轮变化不影响已校验值', async () => {
    const pending = deferred()
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => pending.promise })
    await settle()
    await wheel(wrapper, [1])
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    await wheel(wrapper, [2])
    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({
      value: ['选项2'],
      selectedItems: [{ value: '选项2', label: '选项2' }]
    })
  })

  it('beforeConfirm 修改入参不影响最终提交值', async () => {
    const wrapper = mountPicker({
      columns,
      modelValue: ['选项1'],
      visible: true,
      beforeConfirm: (value: Parameters<PickerBeforeConfirm>[0]) => {
        value.push('注入')
        return true
      }
    })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({ value: ['选项1'] })
  })

  it('并发确认以后一次为准，晚到的旧结果不提交', async () => {
    const first = deferred()
    const second = deferred()
    let call = 0
    const wrapper = mountPicker({
      columns,
      modelValue: ['选项1'],
      visible: true,
      beforeConfirm: () => {
        call++
        return call === 1 ? first.promise : second.promise
      }
    })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    second.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')!.length).toBe(1)
    first.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')!.length).toBe(1)
  })

  it('取消、重开、卸载后旧 Promise 失效', async () => {
    const cancelled = deferred()
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => cancelled.promise })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    await wrapper.get('.wd-picker__action--cancel').trigger('click')
    await settle()
    cancelled.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()

    const reopened = deferred()
    const reopenPicker = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm: () => reopened.promise })
    await settle()
    await reopenPicker.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    reopenPicker.vm.open()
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
            h(WdPicker, {
              columns,
              modelValue: ['选项1'],
              visible: true,
              beforeConfirm: () => unmounted.promise,
              onConfirm: () => log.push('confirm')
            })
        }
      }),
      { global: globalStubs, attachTo: document.body }
    )
    await settle()
    const picker = host.findComponent(WdPicker)
    await picker.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    host.unmount()
    unmounted.resolve(true)
    await settle()
    expect(log).toEqual([])
  })
})

describe('Picker 滚动中确认', () => {
  it('pickstart 后确认先挂起，pickend 与 change 纠偏落地后提交最终值', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    nativePicker(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()

    await wheel(wrapper, [1])
    nativePicker(wrapper).vm.$emit('pickend')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({ value: ['选项2'] })
  })

  it('pickend 早于 change 时仍以最终值提交', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true })
    await settle()
    nativePicker(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    nativePicker(wrapper).vm.$emit('pickend')
    nativePicker(wrapper).vm.$emit('change', { detail: { value: [2] } })
    await settle()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({ value: ['选项3'] })
  })

  it('滚动中确认但未产生 change 时使用当前值提交', async () => {
    const wrapper = mountPicker({ columns, modelValue: ['选项2'], visible: true })
    await settle()
    nativePicker(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    nativePicker(wrapper).vm.$emit('pickend')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({ value: ['选项2'] })
  })

  it('滚动中确认也经过 beforeConfirm，且只调用一次', async () => {
    const beforeConfirm = vi.fn<Parameters<PickerBeforeConfirm>, ReturnType<PickerBeforeConfirm>>(() => true)
    const wrapper = mountPicker({ columns, modelValue: ['选项1'], visible: true, beforeConfirm })
    await settle()
    nativePicker(wrapper).vm.$emit('pickstart')
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(beforeConfirm).not.toHaveBeenCalled()
    await wheel(wrapper, [1])
    nativePicker(wrapper).vm.$emit('pickend')
    await settle()
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm.mock.calls[0][0]).toEqual(['选项2'])
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })
})

describe('Picker 级联与自定义键', () => {
  const cascadeColumns = [
    {
      label: '北京',
      value: '110000',
      children: [{ label: '北京', value: '110100', children: [{ label: '西城区', value: '110102' }] }]
    },
    { label: '广东省', value: '440000', children: [{ label: '广州市', value: '440100', children: [{ label: '荔湾区', value: '440103' }] }] }
  ]

  it('级联确认提交完整值数组与选中项', async () => {
    const wrapper = mountPicker({ columns: cascadeColumns, modelValue: ['110000', '110100', '110102'], cascade: true, visible: true })
    await settle()
    expect(pickerView(wrapper).props('cascade')).toBe(true)
    await wheel(wrapper, [1, 0, 0])
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toMatchObject({
      value: ['440000', '440100', '440103'],
      selectedItems: [{ label: '广东省' }, { label: '广州市' }, { label: '荔湾区' }]
    })
  })

  it('自定义 id/text 键确认提交自定义值', async () => {
    const wrapper = mountPicker({
      columns: [
        { id: 1, text: '选项一' },
        { id: 2, text: '选项二' }
      ],
      modelValue: [1],
      valueKey: 'id',
      labelKey: 'text',
      visible: true
    })
    await settle()
    await wheel(wrapper, [1])
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: [2], selectedItems: [{ id: 2, text: '选项二' }] })
  })

  it('空列确认提交空值快照，不伪造选项', async () => {
    const wrapper = mountPicker({ columns: [], modelValue: [], visible: true })
    await settle()
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: [], selectedItems: [] })
  })
})

describe('Picker 事件载荷', () => {
  it('confirm 载荷是稳定对象，后续滚轮变化不改写已提交快照', async () => {
    const payloads: PickerConfirmPayload[] = []
    const wrapper = mountPicker({
      columns,
      modelValue: ['选项1'],
      visible: true,
      onConfirm: (payload: PickerConfirmPayload) => payloads.push(payload)
    })
    await settle()
    await wheel(wrapper, [1])
    await wrapper.get('.wd-picker__action--confirm').trigger('click')
    await settle()
    expect(payloads[0].value).toEqual(['选项2'])
    wrapper.vm.open()
    await settle()
    await wheel(wrapper, [2])
    expect(payloads[0].value).toEqual(['选项2'])
  })
})

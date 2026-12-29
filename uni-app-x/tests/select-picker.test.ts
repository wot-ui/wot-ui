import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSelectPicker from '../uni_modules/wot-ui-x/components/wd-select-picker/wd-select-picker.vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdSearch from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import { providePagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'
import type {
  SelectPickerBeforeConfirm,
  SelectPickerExpose,
  SelectPickerOptionContentSlotProps,
  SelectPickerValue
} from '../uni_modules/wot-ui-x/components/wd-select-picker/types'

enableAutoUnmount(afterEach)
const rendersFullList =
  ['app-android', 'app-ios'].includes(process.env.WOT_X_TEST_UTS_PLATFORM || '') || (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
const columns = [
  { value: 0, label: '男装' },
  { value: false, label: '女装' },
  { value: 'last', label: '鞋靴', disabled: true }
]
const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction', 'scrollTop', 'scrollWithAnimation'],
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  }
})
const global = { stubs: { 'scroll-view': ScrollView } }
const settle = async () => {
  for (let index = 0; index < 12; index++) await nextTick()
}
const mountPicker = (props: Record<string, unknown> = {}) =>
  mount(WdSelectPicker, { props: { columns, visible: true, ...props }, global, attachTo: document.body })
const api = (wrapper: VueWrapper<any>) => wrapper.vm as unknown as SelectPickerExpose
const submit = async (wrapper: VueWrapper<any>) => {
  wrapper.findComponent(WdButton).vm.$emit('click')
  await settle()
}
const deferred = () => {
  let resolve!: (value: boolean) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<boolean>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('SelectPicker 可选 modelValue 契约（Vue/jsdom）', () => {
  it('公开 props 可省略 modelValue，运行时不转换为 false、不警告缺少必填值', async () => {
    const props: InstanceType<typeof WdSelectPicker>['$props'] = {}
    const wrapper = mount(WdSelectPicker, { props, global })
    await settle()
    expect(wrapper.props('modelValue')).toBeUndefined()
    expect(vi.mocked(console.warn).mock.calls.some(([message]) => String(message).includes('Missing required prop: "modelValue"'))).toBe(false)
    expectTypeOf<undefined>().toMatchTypeOf<Parameters<SelectPickerBeforeConfirm>[0]>()
  })

  it('radio 未选择直接确认提交 undefined 和缺失项结构', async () => {
    const wrapper = mountPicker({ type: 'radio', scrollIntoView: false })
    await settle()
    expect(wrapper.findAllComponents(WdRadio).every((radio) => !radio.classes().includes('is-checked'))).toBe(true)
    await submit(wrapper)
    expect(wrapper.emitted('update:modelValue')).toEqual([[undefined]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: undefined, selectedItems: { value: undefined, label: '' } }]])
    expect(wrapper.emitted('cancel')).toBeUndefined()
  })

  it.each(['sync', 'async'])('%s radio beforeConfirm 收到 undefined，允许后按自定义 key 返回缺失项', async (mode) => {
    const beforeConfirm = vi.fn((value: Parameters<SelectPickerBeforeConfirm>[0]) =>
      mode === 'async' ? Promise.resolve(value === undefined) : value === undefined
    )
    const wrapper = mountPicker({ type: 'radio', modelValue: undefined, valueKey: 'id', labelKey: 'text', columns: [], beforeConfirm })
    await settle()
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(undefined)
    expect(wrapper.emitted('confirm')).toEqual([[{ value: undefined, selectedItems: { id: undefined, text: '' } }]])
  })

  it.each(['sync', 'async'])('%s beforeConfirm 拦截未选中的 radio 时不提交、不关闭', async (mode) => {
    const beforeConfirm = vi.fn((value: Parameters<SelectPickerBeforeConfirm>[0]) =>
      mode === 'async' ? Promise.resolve(value !== undefined) : value !== undefined
    )
    const wrapper = mountPicker({ type: 'radio', beforeConfirm })
    await settle()
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(undefined)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
  })

  it.each([
    { label: 'undefined', modelValue: undefined },
    { label: '空数组', modelValue: [] }
  ])('checkbox 空值 $label 确认时拦截和提交均为 []', async ({ modelValue }) => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ modelValue, beforeConfirm })
    await settle()
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith([])
    expect(wrapper.emitted('update:modelValue')).toEqual([[[]]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: [], selectedItems: [] }]])
  })

  it.each(['radio', 'checkbox'] as const)('%s 未绑定值时取消不提交，重新打开恢复空值', async (type) => {
    const wrapper = mountPicker({ type })
    await settle()
    if (type === 'radio') await wrapper.findAllComponents(WdRadio)[0].trigger('click')
    else await wrapper.findAllComponents(WdCheckbox)[0].trigger('click')
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    api(wrapper).close()
    await settle()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    api(wrapper).open()
    await settle()
    await submit(wrapper)
    const expected = type === 'radio' ? [[undefined]] : [[[]]]
    expect(wrapper.emitted('update:modelValue')).toEqual(expected)
  })

  it.each(['radio', 'checkbox'] as const)('%s 空值异步校验期间取消，旧校验通过也不提交', async (type) => {
    const pending = deferred()
    const beforeConfirm = vi.fn(() => pending.promise)
    const wrapper = mountPicker({ type, beforeConfirm })
    await settle()
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledWith(type === 'radio' ? undefined : [])
    api(wrapper).close()
    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('radio 外部赋值区分 undefined、空字符串及同形不同类型，重置后可空确认', async () => {
    const wrapper = mountPicker({ type: 'radio', scrollIntoView: false })
    await settle()
    for (const modelValue of ['', undefined, 0, '0', false, 'false', undefined]) {
      await wrapper.setProps({ modelValue })
      await settle()
      await submit(wrapper)
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([modelValue])
      api(wrapper).open()
      await settle()
    }
  })

  it('checkbox 外部赋值区分空数组、边界、元素类型并可重置为 undefined', async () => {
    const wrapper = mountPicker({ scrollIntoView: false })
    await settle()
    for (const modelValue of [[''], [], ['a|b'], ['a', 'b'], [1], ['1'], [false], ['false'], undefined]) {
      await wrapper.setProps({ modelValue })
      await settle()
      await submit(wrapper)
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([modelValue ?? []])
      api(wrapper).open()
      await settle()
    }
  })

  it.each([0, false, ''])('radio 合法值 %j 确认保留类型及原选项', async (modelValue) => {
    const option = { value: modelValue, label: '合法选项', extra: '保留' }
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountPicker({ type: 'radio', modelValue, columns: [option], beforeConfirm })
    await settle()
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(modelValue)
    expect(wrapper.emitted('confirm')).toEqual([[{ value: modelValue, selectedItems: option }]])
  })
})

describe('SelectPicker 真实子组件组合契约（Vue/jsdom，不证明目标渲染）', () => {
  it.skipIf(rendersFullList)('万项窗口只挂载可见行，搜索后选择保留窗口外草稿与完整确认载荷', async () => {
    const options = Array.from({ length: 10000 }, (_, value) => ({ value, label: `选项${value}` }))
    const wrapper = mountPicker({
      columns: options,
      modelValue: [0, 7000],
      virtual: true,
      virtualItemHeight: 48,
      filterable: true,
      scrollIntoView: false
    })
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox).length).toBeLessThanOrEqual(13)
    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 4800 } })
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)[0].props('name')).toBe(98)
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '选项9999')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(1)
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(0)
    await wrapper.findComponent(WdCheckbox).trigger('click')
    await settle()
    expect(wrapper.emitted('change')?.at(-1)).toEqual([{ value: [0, 7000, 9999] }])
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox).length).toBeLessThanOrEqual(13)
    await submit(wrapper)
    expect(wrapper.emitted('confirm')?.at(-1)?.[0]).toMatchObject({
      value: [0, 7000, 9999],
      selectedItems: [options[0], options[7000], options[9999]]
    })
  })
  it.runIf(rendersFullList)('Android/iOS/微信固定行高完整渲染，滚动保留中间行，搜索与确认保留完整草稿', async () => {
    const options = Array.from({ length: 100 }, (_, value) => ({ value, label: `选项${value}` }))
    const wrapper = mountPicker({ columns: options, modelValue: [0, 70], virtual: true, filterable: true, scrollIntoView: false })
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(100)
    expect(wrapper.get('.wd-select-picker__item').attributes('style')).toContain('height: 48px')
    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 2400 } })
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox).map((box) => box.props('name'))).toEqual(options.map((option) => option.value))
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '选项99')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(1)
    await wrapper.findComponent(WdCheckbox).trigger('click')
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(100)
    await submit(wrapper)
    expect(wrapper.emitted('confirm')?.at(-1)?.[0]).toMatchObject({ value: [0, 70, 99], selectedItems: [options[0], options[70], options[99]] })
  })
  it('虚拟模式能定位到未挂载的选中项，非法行高回退完整列表', async () => {
    const options = Array.from({ length: 1000 }, (_, value) => ({ value, label: `选项${value}` }))
    const wrapper = mountPicker({ columns: options, modelValue: [900], virtual: true })
    await settle()
    wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox).some((box) => box.props('name') === 900)).toBe(true)
    await wrapper.setProps({ columns: options.slice(0, 20), virtualItemHeight: 0 })
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(20)
  })
  it('rootPortal 请求传递给真实弹层，缺少宿主时不伪装成页内挂载', async () => {
    const wrapper = mountPicker({ rootPortal: true })
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('rootPortal')).toBe(true)
    expect(wrapper.find('.wd-select-picker__viewport').exists()).toBe(false)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('missing-provider'))
  })
  it('默认关闭、中文文案；open/close 各只发送一次，外部 visible 同步不冒充方法事件', async () => {
    const wrapper = mountPicker({ visible: false })
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    api(wrapper).open()
    api(wrapper).open()
    await settle()
    expect(wrapper.emitted('open')).toHaveLength(1)
    expect(wrapper.text()).toContain('请选择')
    expect(wrapper.text()).toContain('确认')
    api(wrapper).close()
    api(wrapper).close()
    await settle()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
    await wrapper.setProps({ visible: true })
    await settle()
    expect(wrapper.emitted('open')).toHaveLength(1)
  })

  it('选择只改变草稿，确认严格保留 0/false，按旧事件顺序提交并返回原选项', async () => {
    const order: string[] = []
    const model: SelectPickerValue = []
    const wrapper = mountPicker({
      modelValue: model,
      onChange: () => order.push('change'),
      'onUpdate:visible': () => order.push('visible'),
      'onUpdate:modelValue': () => order.push('model'),
      onConfirm: () => order.push('confirm'),
      onClose: () => order.push('close')
    })
    await settle()
    await wrapper.findAllComponents(WdCheckbox)[0].trigger('click')
    await wrapper.findAllComponents(WdCheckbox)[1].trigger('click')
    expect(model).toEqual([])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await submit(wrapper)
    expect(order).toEqual(['change', 'change', 'visible', 'model', 'confirm', 'close'])
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: [0, false], selectedItems: columns.slice(0, 2) })
    expect(wrapper.emitted('cancel')).toBeUndefined()
  })

  it('取消恢复外部值，重新打开不泄漏草稿，禁用项不发 change', async () => {
    const wrapper = mountPicker({ modelValue: [0] })
    await settle()
    await wrapper.findAllComponents(WdCheckbox)[2].trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
    await wrapper.findAllComponents(WdCheckbox)[1].trigger('click')
    wrapper.findComponent(WdActionSheet).vm.$emit('close')
    await settle()
    api(wrapper).open()
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)[0].classes()).toContain('is-checked')
    expect(wrapper.findAllComponents(WdCheckbox)[1].classes()).not.toContain('is-checked')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('最小/最大数量通过 CheckboxGroup 生效，多选始终保留确认按钮', async () => {
    const wrapper = mountPicker({ modelValue: [0], min: 1, max: 1, showConfirm: false })
    await settle()
    await wrapper.findAllComponents(WdCheckbox)[0].trigger('click')
    await wrapper.findAllComponents(WdCheckbox)[1].trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.find('.wd-select-picker__footer').exists()).toBe(true)
  })

  it('loading 阻止选项与确认，遮罩和 scroll-view 为直接兄弟', async () => {
    const wrapper = mountPicker({ loading: true })
    await settle()
    await wrapper.findAllComponents(WdCheckbox)[0].trigger('click')
    await submit(wrapper)
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    const loading = wrapper.get('.wd-select-picker__loading').element
    const scroll = wrapper.get('.wd-select-picker__wrapper').element
    expect(loading.parentElement).toBe(scroll.parentElement)
    expect(wrapper.findComponent(ScrollView).props('direction')).toBe('none')
  })

  it('radio 自动完成在 change 后提交 false，confirm payload 为对象', async () => {
    const wrapper = mountPicker({ type: 'radio', modelValue: 0, showConfirm: false })
    await settle()
    expect(wrapper.find('.wd-select-picker__footer').exists()).toBe(false)
    await wrapper.findAllComponents(WdRadio)[1].trigger('click')
    await settle()
    expect(wrapper.emitted('change')![0][0]).toEqual({ value: false })
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: false, selectedItems: columns[1] })
  })

  it('外部 model 严格区分数字和字符串，同形字符串不会吞掉更新', async () => {
    const wrapper = mountPicker({
      type: 'radio',
      modelValue: 0,
      columns: [
        { value: 0, label: '数字' },
        { value: '0', label: '字符串' }
      ]
    })
    await settle()
    await wrapper.setProps({ modelValue: '0' })
    await settle()
    expect(wrapper.findAllComponents(WdRadio)[1].classes()).toContain('is-checked')
    await submit(wrapper)
    expect(wrapper.emitted('update:modelValue')![0]).toEqual(['0'])
  })

  it('类型动态切换时不保留不合法的数组/标量草稿', async () => {
    const wrapper = mountPicker({ modelValue: [0] })
    await settle()
    await wrapper.setProps({ type: 'radio', modelValue: false })
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(0)
    expect(wrapper.findAllComponents(WdRadio)[1].classes()).toContain('is-checked')
    await wrapper.setProps({ type: 'checkbox', modelValue: [false] })
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)[1].classes()).toContain('is-checked')
  })

  it('搜索筛选、高亮、跨筛选选中及确认原始文本；清空恢复全部', async () => {
    const wrapper = mountPicker({ filterable: true, modelValue: [0] })
    await settle()
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '女')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(1)
    expect(wrapper.text()).toContain('女装')
    await wrapper.findComponent(WdCheckbox).trigger('click')
    await submit(wrapper)
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: [0, false], selectedItems: columns.slice(0, 2) })
    api(wrapper).open()
    await settle()
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(3)
    expect(columns[1].label).toBe('女装')
  })

  it('搜索中替换 columns/custom keys 不留下旧选项，未找到值按旧约定返回空 label', async () => {
    const wrapper = mountPicker({ filterable: true, valueKey: 'id', labelKey: 'text', modelValue: ['missing'], columns: [{ id: 'a', text: '[a]' }] })
    await settle()
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '[')
    await settle()
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(1)
    await wrapper.setProps({ columns: [{ id: 'b', text: '[b]' }] })
    await settle()
    expect(wrapper.text()).toContain('[b]')
    expect(wrapper.text()).not.toContain('[a]')
    await submit(wrapper)
    expect(wrapper.emitted('confirm')![0][0]).toEqual({ value: ['missing'], selectedItems: [{ id: 'missing', text: '' }] })
  })

  it('自定义标题/按钮/占位/样式和弹层参数实际传递；不暴露空 selectSize', async () => {
    const wrapper = mountPicker({
      title: '分类',
      confirmButtonText: '选好了',
      filterPlaceholder: '找分类',
      filterable: true,
      customClass: 'my-picker',
      customStyle: 'margin:3px;',
      customContentClass: 'my-content',
      zIndex: 30,
      safeAreaInsetBottom: false,
      closeOnClickModal: false
    })
    await settle()
    expect(wrapper.classes()).toContain('my-picker')
    expect(wrapper.attributes('style')).toContain('margin: 3px')
    expect(wrapper.find('.my-content').exists()).toBe(true)
    expect(wrapper.text()).toContain('选好了')
    expect(wrapper.findComponent(WdSearch).props('placeholder')).toBe('找分类')
    expect(wrapper.findComponent(WdActionSheet).props()).toMatchObject({
      title: '分类',
      zIndex: 30,
      safeAreaInsetBottom: false,
      closeOnClickModal: false
    })
    expect(Object.keys(wrapper.props())).not.toContain('selectSize')
  })

  it('响应父级深色和基础色变化，文本高亮使用当前主题', async () => {
    const color = ref('#123456')
    const host = mount(
      defineComponent({
        setup: () => () =>
          h(WdConfigProvider, { theme: 'dark', themeVars: { primary6: color.value } }, () =>
            h(WdSelectPicker, { modelValue: [], columns, visible: true, filterable: true })
          )
      }),
      { global, attachTo: document.body }
    )
    await settle()
    const wrapper = host.findComponent(WdSelectPicker)
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '女')
    await settle()
    expect(wrapper.html()).toContain('#123456')
    color.value = '#654321'
    await settle()
    expect(wrapper.html()).toContain('#654321')
    expect(wrapper.findComponent(WdActionSheet).props('customStyle')).toContain('background-color:')
  })
})

describe('SelectPicker 生成主题集成', () => {
  it('Provider 组件覆盖优先于语义色，撤销覆盖后搜索高亮恢复', async () => {
    const override = ref(true)
    const host = mount(
      defineComponent({
        setup: () => () =>
          h(
            WdConfigProvider,
            {
              themeVars: override.value
                ? { primary6: '#123456', selectPickerTextActiveColor: '#abcdef', selectPickerBg: '#eeeeee' }
                : { primary6: '#123456' }
            },
            () => h(WdSelectPicker, { modelValue: [], columns, visible: true, filterable: true })
          )
      }),
      { global }
    )
    await settle()
    const picker = host.findComponent(WdSelectPicker)
    picker.findComponent(WdSearch).vm.$emit('update:modelValue', '女')
    await settle()
    expect(picker.html()).toContain('#abcdef')
    expect(picker.findComponent(WdActionSheet).props('customStyle')).toContain('#eeeeee')
    override.value = false
    await settle()
    expect(picker.html()).toContain('#123456')
    expect(picker.html()).not.toContain('#abcdef')
    expect(picker.findComponent(WdActionSheet).props('customStyle')).not.toContain('#eeeeee')
  })
})

describe('SelectPicker 异步确认与生命周期', () => {
  it.each([false, true])('beforeConfirm=%s 时保持/提交，callback 修改入参数组不污染确认值', async (allowed) => {
    const wrapper = mountPicker({
      modelValue: [0],
      beforeConfirm: (value: SelectPickerValue) => {
        ;(value as any[]).push('injected')
        return allowed
      }
    })
    await settle()
    await submit(wrapper)
    if (allowed) expect(wrapper.emitted('update:modelValue')![0]).toEqual([[0]])
    else {
      expect(wrapper.emitted('confirm')).toBeUndefined()
      expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    }
  })

  it.each(['throw', 'reject'])('%s 不提交，提示错误且可再次操作', async (mode) => {
    const wrapper = mountPicker({
      beforeConfirm: () => {
        if (mode === 'throw') throw Error('test')
        return Promise.reject(Error('test'))
      }
    })
    await settle()
    await submit(wrapper)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('beforeConfirm'), expect.any(Error))
    expect(wrapper.findComponent(WdButton).props('disabled')).toBe(false)
  })

  it.each(['cancel', 'visible', 'model', 'columns', 'loading', 'selection', 'reopen', 'portal', 'unmount'])('%s 使未完成校验失效', async (action) => {
    const pending = deferred()
    const wrapper = mountPicker({ beforeConfirm: () => pending.promise })
    await settle()
    await submit(wrapper)
    if (action === 'cancel') api(wrapper).close()
    if (action === 'visible') await wrapper.setProps({ visible: false })
    if (action === 'model') await wrapper.setProps({ modelValue: [false] })
    if (action === 'columns') await wrapper.setProps({ columns: [{ value: 1, label: '替换' }] })
    if (action === 'loading') await wrapper.setProps({ loading: true })
    if (action === 'portal') await wrapper.setProps({ rootPortal: true })
    if (action === 'selection') await wrapper.findAllComponents(WdCheckbox)[0].trigger('click')
    if (action === 'reopen') {
      api(wrapper).close()
      api(wrapper).open()
    }
    if (action === 'unmount') wrapper.unmount()
    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('连续确认只调用一次拦截，异步成功只提交一次', async () => {
    const pending = deferred()
    const beforeConfirm = vi.fn(() => pending.promise)
    const wrapper = mountPicker({ beforeConfirm })
    await settle()
    await submit(wrapper)
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    pending.resolve(true)
    await settle()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('页面隐藏后即使旧校验成功也不提交；恢复后可以发起新选择', async () => {
    let portal!: ReturnType<typeof providePagePortal>
    const pending = deferred()
    const host = mount(
      defineComponent({
        setup() {
          portal = providePagePortal()
          return () => h(WdSelectPicker, { modelValue: [], columns, visible: true, beforeConfirm: () => pending.promise })
        }
      }),
      { global, attachTo: document.body }
    )
    await settle()
    const picker = host.findComponent(WdSelectPicker)
    await submit(picker)
    portal.setActive(false)
    pending.resolve(true)
    await settle()
    expect(picker.emitted('confirm')).toBeUndefined()
    portal.setActive(true)
    await settle()
    await picker.findComponent(WdCheckbox).trigger('click')
    expect(picker.emitted('change')).toHaveLength(1)
  })
})

describe('SelectPicker option-content 插槽', () => {
  it('未传 option-content 插槽时保持默认文案与搜索高亮', async () => {
    const wrapper = mountPicker({ filterable: true, modelValue: [] })
    await settle()
    expect(wrapper.find('.wd-select-picker__option-content').exists()).toBe(false)
    expect(wrapper.text()).toContain('男装')
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '女')
    await settle()
    expect(wrapper.html()).toContain('女')
  })

  it('多选渲染在 view 容器内而非 text 内，提供原始 option、自定义字段、selected 和 disabled，且点击不双发', async () => {
    expectTypeOf<SelectPickerOptionContentSlotProps['option']>().toEqualTypeOf<Record<string, any>>()
    expectTypeOf<SelectPickerOptionContentSlotProps['index']>().toEqualTypeOf<number>()
    expectTypeOf<SelectPickerOptionContentSlotProps['selected']>().toEqualTypeOf<boolean>()
    expectTypeOf<SelectPickerOptionContentSlotProps['disabled']>().toEqualTypeOf<boolean>()

    const customColumns = [
      { id: 0, title: '标准版', desc: '基础功能', icon: 'goods', disabled: false },
      { id: false, title: '专业版', desc: '高级分析', icon: 'star' },
      { id: 'off', title: '已售罄', desc: '暂不可选', icon: 'warn-bold', disabled: true }
    ]
    const wrapper = mount(WdSelectPicker, {
      props: {
        columns: customColumns,
        visible: true,
        type: 'checkbox',
        valueKey: 'id',
        labelKey: 'title',
        modelValue: [0],
        min: 1,
        max: 2,
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option, index, selected, disabled }: SelectPickerOptionContentSlotProps) =>
          h('view', { class: 'custom-opt' }, `${option.icon}|${option.title}|${option.desc}|${index}|${selected}|${disabled}`)
      },
      global,
      attachTo: document.body
    })
    await settle()

    const contents = wrapper.findAll('.wd-select-picker__option-content')
    expect(contents).toHaveLength(3)
    expect(contents.map((node) => node.text())).toEqual([
      'goods|标准版|基础功能|0|true|false',
      'star|专业版|高级分析|1|false|false',
      'warn-bold|已售罄|暂不可选|2|false|true'
    ])
    // App Vapor 原生约束：自定义内容不能被包裹在 text 节点内
    let parent = contents[0].element.parentElement
    while (parent && !parent.classList.contains('wd-select-picker__item')) {
      expect(parent.tagName.toLowerCase()).not.toBe('text')
      parent = parent.parentElement
    }

    // 禁用项点击不触发 change
    await contents[2].trigger('click')
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()

    // 点击内容区恰好发一次 change
    await contents[1].trigger('click')
    await settle()
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('change')?.[0]).toEqual([{ value: [0, false] }])
    expect(wrapper.findAll('.wd-select-picker__option-content')[1].text()).toBe('star|专业版|高级分析|1|true|false')

    // 点击右侧控件也恰好发一次 change（不双发）
    await wrapper.findAllComponents(WdCheckbox)[1].trigger('click')
    await settle()
    expect(wrapper.emitted('change')).toHaveLength(2)
    expect(wrapper.emitted('change')?.[1]).toEqual([{ value: [0] }])

    // 再次选中并确认，返回原始选项对象
    await contents[1].trigger('click')
    await settle()
    await submit(wrapper)
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual({
      value: [0, false],
      selectedItems: [customColumns[0], customColumns[1]]
    })
  })

  it('单选支持 option-content、取消恢复和 showConfirm=false 自动提交', async () => {
    const customColumns = [
      { value: 'a', label: '普通', desc: 'T+1' },
      { value: 'b', label: '加急', desc: '当日达' }
    ]
    const wrapper = mount(WdSelectPicker, {
      props: {
        columns: customColumns,
        visible: true,
        type: 'radio',
        showConfirm: false,
        modelValue: 'a',
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option, index, selected, disabled }: SelectPickerOptionContentSlotProps) =>
          h('view', { class: 'custom-radio-opt' }, `${index}:${option.label}:${option.desc}:${selected}:${disabled}`)
      },
      global,
      attachTo: document.body
    })
    await settle()
    const items = wrapper.findAll('.wd-select-picker__option-content')
    expect(items.map((node) => node.text())).toEqual(['0:普通:T+1:true:false', '1:加急:当日达:false:false'])
    await items[1].trigger('click')
    await settle()
    expect(wrapper.emitted('change')).toEqual([[{ value: 'b' }]])
    expect(wrapper.emitted('update:modelValue')).toEqual([['b']])
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual({ value: 'b', selectedItems: customColumns[1] })
  })

  it('loading 态与 min/max 约束保持一致', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        columns: [
          { value: '1', label: '一' },
          { value: '2', label: '二' },
          { value: '3', label: '三' }
        ],
        visible: true,
        type: 'checkbox',
        min: 1,
        max: 2,
        modelValue: ['1'],
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option, selected, disabled }: SelectPickerOptionContentSlotProps) => h('view', `${option.label}:${selected}:${disabled}`)
      },
      global,
      attachTo: document.body
    })
    await settle()
    expect(wrapper.findAll('.wd-select-picker__option-content').map((node) => node.text())).toEqual([
      '一:true:true',
      '二:false:false',
      '三:false:false'
    ])
    await wrapper.findAll('.wd-select-picker__option-content')[1].trigger('click')
    await settle()
    expect(wrapper.findAll('.wd-select-picker__option-content').map((node) => node.text())).toEqual([
      '一:true:false',
      '二:true:false',
      '三:false:true'
    ])
    await wrapper.setProps({ loading: true })
    await settle()
    await wrapper.findAll('.wd-select-picker__option-content')[1].trigger('click')
    await settle()
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('filterable 搜索后 option 仍为原始对象，跨筛选选中与确认完整保留', async () => {
    const customColumns = [
      { id: '1', name: '苹果', desc: '红富士' },
      { id: '2', name: '香蕉', desc: '海南产' }
    ]
    const wrapper = mount(WdSelectPicker, {
      props: {
        columns: customColumns,
        visible: true,
        filterable: true,
        valueKey: 'id',
        labelKey: 'name',
        modelValue: ['1'],
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option, index, selected }: SelectPickerOptionContentSlotProps) =>
          h('view', `${index}:${typeof option.name}:${option.name}:${option.desc}:${selected}`)
      },
      global,
      attachTo: document.body
    })
    await settle()
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '香')
    await settle()
    const items = wrapper.findAll('.wd-select-picker__option-content')
    expect(items).toHaveLength(1)
    expect(items[0].text()).toBe('0:string:香蕉:海南产:false')
    await items[0].trigger('click')
    await settle()
    wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '')
    await settle()
    await submit(wrapper)
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual({ value: ['1', '2'], selectedItems: customColumns })
  })

  it('virtual 模式下启用 option-content 仍严格固定行高与 overflow:hidden，并传递筛选列表真实全局 index', async () => {
    const options = Array.from({ length: 1000 }, (_, value) => ({ value, label: `选项${value}`, desc: `描述${value}` }))
    const wrapper = mount(WdSelectPicker, {
      props: {
        columns: options,
        modelValue: [0],
        visible: true,
        virtual: true,
        virtualItemHeight: 60,
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option, index }: SelectPickerOptionContentSlotProps) => h('view', `${index}:${option.label}:${option.desc}`)
      },
      global,
      attachTo: document.body
    })
    await settle()
    const firstItem = wrapper.get('.wd-select-picker__item')
    expect(firstItem.attributes('style')).toContain('height: 60px')
    expect(firstItem.attributes('style')).toContain('overflow: hidden')

    if (!rendersFullList) {
      wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 6000 } })
      await settle()
      expect(wrapper.findAll('.wd-select-picker__option-content')[0].text()).toBe('98:选项98:描述98')
    } else {
      expect(wrapper.findAll('.wd-select-picker__option-content')[98].text()).toBe('98:选项98:描述98')
    }
  })

  it.each(['checkbox', 'radio'] as const)(
    'WdForm disabled 下 %s 自定义内容与默认分支/右侧控件均被禁用，option.disabled=false 不可解除',
    async (type) => {
      const formColumns = [
        { value: 'a', label: 'A', disabled: false },
        { value: 'b', label: 'B' }
      ]
      const modelValue = type === 'checkbox' ? ['b'] : 'b'

      // 默认分支对照
      const defaultHost = mount(
        defineComponent({
          setup: () => () =>
            h(
              WdForm,
              { model: {}, disabled: true },
              {
                default: () =>
                  h(WdSelectPicker, {
                    type,
                    columns: formColumns,
                    modelValue,
                    visible: true,
                    showConfirm: type === 'checkbox',
                    scrollIntoView: false
                  })
              }
            )
        }),
        { global, attachTo: document.body }
      )
      await settle()
      const defaultPicker = defaultHost.findComponent(WdSelectPicker)
      const defaultControls = type === 'checkbox' ? defaultPicker.findAllComponents(WdCheckbox) : defaultPicker.findAllComponents(WdRadio)
      await defaultControls[0].trigger('click')
      await settle()
      expect(defaultPicker.emitted('change')).toBeUndefined()
      expect(defaultPicker.emitted('confirm')).toBeUndefined()

      // 自定义 option-content 分支
      const customHost = mount(
        defineComponent({
          setup: () => () =>
            h(
              WdForm,
              { model: {}, disabled: true },
              {
                default: () =>
                  h(
                    WdSelectPicker,
                    {
                      type,
                      columns: formColumns,
                      modelValue,
                      visible: true,
                      showConfirm: type === 'checkbox',
                      scrollIntoView: false
                    },
                    {
                      'option-content': ({ option, disabled }: SelectPickerOptionContentSlotProps) => h('view', `${option.label}:${disabled}`)
                    }
                  )
              }
            )
        }),
        { global, attachTo: document.body }
      )
      await settle()
      const customPicker = customHost.findComponent(WdSelectPicker)
      const contents = customPicker.findAll('.wd-select-picker__option-content')
      expect(contents.map((node) => node.text())).toEqual(['A:true', 'B:true'])
      await contents[0].trigger('click')
      await settle()
      const rightControl = type === 'checkbox' ? customPicker.findAllComponents(WdCheckbox)[0] : customPicker.findAllComponents(WdRadio)[0]
      await rightControl.trigger('click')
      await settle()
      expect(customPicker.emitted('change')).toBeUndefined()
      expect(customPicker.emitted('confirm')).toBeUndefined()
      if (type === 'checkbox') {
        await submit(customPicker)
        expect(customPicker.emitted('confirm')?.[0]?.[0]).toEqual({ value: ['b'], selectedItems: [formColumns[1]] })
      }
    }
  )

  it.each([
    { formDisabled: true, itemDisabled: false, expected: ['A:false', 'B:false', 'C:true'], clickable: true },
    { formDisabled: false, itemDisabled: true, expected: ['A:true', 'B:true', 'C:true'], clickable: false }
  ])(
    'WdForm disabled=$formDisabled + WdFormItem disabled=$itemDisabled 优先级与点击一致',
    async ({ formDisabled, itemDisabled, expected, clickable }) => {
      const formColumns = [
        { value: 'a', label: 'A', disabled: false },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C', disabled: true }
      ]
      const host = mount(
        defineComponent({
          setup: () => () =>
            h(
              WdForm,
              { model: {}, disabled: formDisabled },
              {
                default: () =>
                  h(
                    WdFormItem,
                    { title: '选择', disabled: itemDisabled },
                    {
                      default: () =>
                        h(
                          WdSelectPicker,
                          {
                            type: 'checkbox',
                            columns: formColumns,
                            modelValue: [],
                            visible: true,
                            scrollIntoView: false
                          },
                          {
                            'option-content': ({ option, disabled }: SelectPickerOptionContentSlotProps) => h('view', `${option.label}:${disabled}`)
                          }
                        )
                    }
                  )
              }
            )
        }),
        { global, attachTo: document.body }
      )
      await settle()
      const picker = host.findComponent(WdSelectPicker)
      const contents = picker.findAll('.wd-select-picker__option-content')
      expect(contents.map((node) => node.text())).toEqual(expected)
      await contents[0].trigger('click')
      await settle()
      if (clickable) {
        expect(picker.emitted('change')).toEqual([[{ value: ['a'] }]])
        await submit(picker)
        expect(picker.emitted('confirm')?.[0]?.[0]).toEqual({ value: ['a'], selectedItems: [formColumns[0]] })
      } else {
        expect(picker.emitted('change')).toBeUndefined()
      }
    }
  )

  it('radio 自定义内容拒绝 undefined/null 选项值，与默认 wd-radio 行为一致', async () => {
    const nullableColumns = [{ label: '缺失值' }, { value: null, label: '空值' }, { value: 'ok', label: '正常' }]

    // 默认分支对照
    const defaultPicker = mount(WdSelectPicker, {
      props: {
        type: 'radio',
        showConfirm: false,
        columns: nullableColumns,
        modelValue: 'ok',
        visible: true,
        scrollIntoView: false
      },
      global,
      attachTo: document.body
    })
    await settle()
    const defaultRadios = defaultPicker.findAllComponents(WdRadio)
    await defaultRadios[0].trigger('click')
    await defaultRadios[1].trigger('click')
    await settle()
    expect(defaultPicker.emitted('change')).toBeUndefined()
    expect(defaultPicker.emitted('confirm')).toBeUndefined()
    expect(defaultPicker.findComponent(WdActionSheet).props('modelValue')).toBe(true)

    // 自定义 option-content 分支
    const customPicker = mount(WdSelectPicker, {
      props: {
        type: 'radio',
        showConfirm: false,
        columns: nullableColumns,
        modelValue: 'ok',
        visible: true,
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option }: SelectPickerOptionContentSlotProps) => h('view', String(option.label))
      },
      global,
      attachTo: document.body
    })
    await settle()
    const contents = customPicker.findAll('.wd-select-picker__option-content')
    await contents[0].trigger('click')
    await contents[1].trigger('click')
    await settle()
    expect(customPicker.emitted('change')).toBeUndefined()
    expect(customPicker.emitted('update:modelValue')).toBeUndefined()
    expect(customPicker.emitted('confirm')).toBeUndefined()
    expect(customPicker.findComponent(WdActionSheet).props('modelValue')).toBe(true)

    // 正常值仍可触发提交
    await contents[2].trigger('click')
    await settle()
    expect(customPicker.emitted('change')).toEqual([[{ value: 'ok' }]])
    expect(customPicker.emitted('confirm')?.[0]?.[0]).toEqual({ value: 'ok', selectedItems: nullableColumns[2] })
  })

  it.each([false, true])('动态条件添加/移除 option-content 插槽可正确切换（virtual=%s）', async (virtual) => {
    const useCustom = ref(false)
    const modelValue = ref<SelectPickerValue>(['a'])
    const hostColumns = [
      { value: 'a', label: '标准版', desc: '基础描述' },
      { value: 'b', label: '专业版', desc: '高级描述' }
    ]
    const host = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdSelectPicker,
              {
                type: 'checkbox',
                columns: hostColumns,
                modelValue: modelValue.value,
                visible: true,
                virtual,
                virtualItemHeight: 48,
                scrollIntoView: false
              },
              useCustom.value
                ? {
                    'option-content': ({ option, selected }: SelectPickerOptionContentSlotProps) =>
                      h('view', { class: 'dyn-opt' }, `${option.label}:${option.desc}:${selected}`)
                  }
                : {}
            )
        }
      }),
      { global, attachTo: document.body }
    )
    await settle()
    const picker = host.findComponent(WdSelectPicker)
    // 初始无插槽 → 默认文案
    expect(picker.findAll('.wd-select-picker__option-content')).toHaveLength(0)
    expect(picker.text()).toContain('标准版')

    // 动态添加插槽 → 切换自定义内容且点击可切换草稿
    useCustom.value = true
    await settle()
    const added = picker.findAll('.wd-select-picker__option-content')
    expect(added).toHaveLength(2)
    expect(added[0].text()).toBe('标准版:基础描述:true')
    await added[1].trigger('click')
    await settle()
    expect(picker.emitted('change')?.at(-1)).toEqual([{ value: ['a', 'b'] }])

    // 动态移除插槽 → 恢复默认文案且不留空白，控件仍可点击
    useCustom.value = false
    await settle()
    expect(picker.findAll('.wd-select-picker__option-content')).toHaveLength(0)
    expect(picker.text()).toContain('专业版')
    await picker.findAllComponents(WdCheckbox)[0].trigger('click')
    await settle()
    expect(picker.emitted('change')?.at(-1)).toEqual([{ value: ['b'] }])
  })

  it('初始存在 option-content 后动态移除可恢复默认文案', async () => {
    const useCustom = ref(true)
    const hostColumns = [
      { value: 'a', label: '甲', desc: '说明甲' },
      { value: 'b', label: '乙', desc: '说明乙' }
    ]
    const host = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdSelectPicker,
              {
                type: 'radio',
                columns: hostColumns,
                modelValue: 'a',
                visible: true,
                scrollIntoView: false
              },
              useCustom.value
                ? {
                    'option-content': ({ option }: SelectPickerOptionContentSlotProps) => h('view', `${option.label}:${option.desc}`)
                  }
                : {}
            )
        }
      }),
      { global, attachTo: document.body }
    )
    await settle()
    const picker = host.findComponent(WdSelectPicker)
    expect(picker.findAll('.wd-select-picker__option-content')).toHaveLength(2)
    useCustom.value = false
    await settle()
    expect(picker.findAll('.wd-select-picker__option-content')).toHaveLength(0)
    expect(picker.text()).toContain('甲')
    expect(picker.text()).toContain('乙')
  })

  it('显式 option.disabled=false 遵循历史 wd-checkbox 契约：min 可取消，max 绕过自动禁用但仍拦截新增', async () => {
    const boundaryColumns = [
      { value: 'a', label: 'A', disabled: false },
      { value: 'b', label: 'B' },
      { value: 'c', label: 'C', disabled: false }
    ]
    // min=1 场景：显式 false 项的槽参和右侧控件均不为 disabled，且允许取消
    const minPicker = mount(WdSelectPicker, {
      props: {
        type: 'checkbox',
        columns: boundaryColumns,
        modelValue: ['a'],
        min: 1,
        visible: true,
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option, disabled }: SelectPickerOptionContentSlotProps) => h('view', `${option.label}:${disabled}`)
      },
      global,
      attachTo: document.body
    })
    await settle()
    expect(minPicker.findAll('.wd-select-picker__option-content').map((n) => n.text())).toEqual(['A:false', 'B:false', 'C:false'])
    expect(minPicker.findAllComponents(WdCheckbox)[0].classes()).not.toContain('is-disabled')
    await minPicker.findAll('.wd-select-picker__option-content')[0].trigger('click')
    await settle()
    expect(minPicker.emitted('change')?.at(-1)).toEqual([{ value: [] }])

    // max=2 场景：显式 false 项槽参和右侧控件均非 is-disabled，但行点击与控件点击均被 max 守卫拒绝新增
    const maxPicker = mount(WdSelectPicker, {
      props: {
        type: 'checkbox',
        columns: boundaryColumns,
        modelValue: ['a', 'b'],
        max: 2,
        visible: true,
        scrollIntoView: false
      },
      slots: {
        'option-content': ({ option, disabled }: SelectPickerOptionContentSlotProps) => h('view', `${option.label}:${disabled}`)
      },
      global,
      attachTo: document.body
    })
    await settle()
    expect(maxPicker.findAll('.wd-select-picker__option-content').map((n) => n.text())).toEqual(['A:false', 'B:false', 'C:false'])
    expect(maxPicker.findAllComponents(WdCheckbox)[2].classes()).not.toContain('is-disabled')
    await maxPicker.findAll('.wd-select-picker__option-content')[2].trigger('click')
    await maxPicker.findAllComponents(WdCheckbox)[2].trigger('click')
    await settle()
    expect(maxPicker.emitted('change')).toBeUndefined()
  })
})

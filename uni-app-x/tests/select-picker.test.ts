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
import { providePagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'
import type { SelectPickerBeforeConfirm, SelectPickerExpose, SelectPickerValue } from '../uni_modules/wot-ui-x/components/wd-select-picker/types'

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
  it('默认关闭、中文文案；open/close 各只发送一次，外部 visible 打开触发 open、关闭保持静默', async () => {
    const wrapper = mountPicker({ visible: false })
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(wrapper.emitted('open')).toBeUndefined()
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
    expect(wrapper.emitted('open')).toHaveLength(2)
    await wrapper.setProps({ visible: false })
    await settle()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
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

describe('SelectPicker 统一 open 契约与受控重入（Vue/jsdom）', () => {
  const isNativeApp = ['app-android', 'app-ios'].includes(process.env.WOT_X_TEST_UTS_PLATFORM || '')

  function mountControlled(initialVisible = false) {
    const events: string[] = []
    const visible = ref(initialVisible)
    const modelValue = ref<SelectPickerValue>([0])
    const pickerRef = ref<SelectPickerExpose | null>(null)

    const Host = defineComponent({
      setup: () => () =>
        h(WdSelectPicker, {
          ref: pickerRef,
          columns,
          scrollIntoView: false,
          modelValue: modelValue.value,
          'onUpdate:modelValue': (val: SelectPickerValue) => {
            events.push('update:modelValue')
            modelValue.value = val
          },
          visible: visible.value,
          'onUpdate:visible': (val: boolean) => {
            events.push(`update:visible:${val}`)
            visible.value = val
          },
          onOpen: () => events.push('open'),
          onCancel: () => events.push('cancel'),
          onConfirm: () => events.push('confirm'),
          onClose: () => events.push('close')
        })
    })

    const wrapper = mount(Host, { global, attachTo: document.body })
    return { wrapper, visible, modelValue, pickerRef, events }
  }

  it('初始 visible=true 首帧弹层即为打开态且挂载后恰好触发一次 open', () => {
    const { wrapper, events } = mountControlled(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['open'])
  })

  it('外部 v-model:visible false→true 恰好触发一次 open，外部 false 静默关闭，ref.open() 不双发', async () => {
    const { wrapper, visible, pickerRef, events } = mountControlled(false)
    await settle()
    expect(events).toEqual([])

    visible.value = true
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['open'])

    visible.value = false
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['open'])

    events.length = 0
    pickerRef.value!.open()
    pickerRef.value!.open()
    await settle()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:true', 'open'])

    // 已关闭后重复 close() 幂等
    events.length = 0
    pickerRef.value!.close()
    pickerRef.value!.close()
    await settle()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close'])
  })

  it.skipIf(isNativeApp)('受控重入：ref.open() 的 @open 同步设 visible=false，父子收敛且可反复触发', async () => {
    const events: string[] = []
    const visible = ref(false)
    const pickerRef = ref<SelectPickerExpose | null>(null)
    let rejectOpen = true

    const Host = defineComponent({
      setup: () => () =>
        h(WdSelectPicker, {
          ref: pickerRef,
          columns,
          scrollIntoView: false,
          visible: visible.value,
          'onUpdate:visible': (val: boolean) => {
            events.push(`update:visible:${val}`)
            visible.value = val
          },
          onOpen: () => {
            events.push('open')
            if (rejectOpen) visible.value = false
          },
          onCancel: () => events.push('cancel'),
          onClose: () => events.push('close')
        })
    })

    const wrapper = mount(Host, { global, attachTo: document.body })
    await settle()

    // 第一次同 tick false -> true -> false
    pickerRef.value!.open()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:true', 'open'])

    // 第二次反复触发同样收敛
    pickerRef.value!.open()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:true', 'open', 'update:visible:true', 'open'])

    // 放行后正常打开
    rejectOpen = false
    pickerRef.value!.open()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:true', 'open', 'update:visible:true', 'open', 'update:visible:true', 'open'])
  })

  it.skipIf(isNativeApp)('受控重入：@confirm / @cancel / @close 同步设 visible=true，收敛且保留既有事件顺序', async () => {
    const events: string[] = []
    const visible = ref(true)
    const modelValue = ref<SelectPickerValue>([0])
    const pickerRef = ref<SelectPickerExpose | null>(null)
    let keepOpenOnConfirm = true
    let keepOpenOnCancel = false
    let keepOpenOnClose = false

    const Host = defineComponent({
      setup: () => () =>
        h(WdSelectPicker, {
          ref: pickerRef,
          columns,
          scrollIntoView: false,
          modelValue: modelValue.value,
          'onUpdate:modelValue': (val: SelectPickerValue) => {
            events.push('update:modelValue')
            modelValue.value = val
          },
          visible: visible.value,
          'onUpdate:visible': (val: boolean) => {
            events.push(`update:visible:${val}`)
            visible.value = val
          },
          onOpen: () => events.push('open'),
          onConfirm: () => {
            events.push('confirm')
            if (keepOpenOnConfirm) visible.value = true
          },
          onCancel: () => {
            events.push('cancel')
            if (keepOpenOnCancel) visible.value = true
          },
          onClose: () => {
            events.push('close')
            if (keepOpenOnClose) visible.value = true
          }
        })
    })

    const wrapper = mount(Host, { global, attachTo: document.body })
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['open'])
    await settle()

    // 第一次 @confirm 同步重开（true -> false -> true）
    events.length = 0
    await submit(wrapper)
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'update:modelValue', 'confirm', 'close', 'open'])

    // 第二次反复 @confirm 同步重开
    events.length = 0
    await submit(wrapper)
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'update:modelValue', 'confirm', 'close', 'open'])

    // @cancel 同步重开
    keepOpenOnConfirm = false
    keepOpenOnCancel = true
    events.length = 0
    pickerRef.value!.close()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close', 'open'])

    // @close 同步重开
    keepOpenOnCancel = false
    keepOpenOnClose = true
    events.length = 0
    pickerRef.value!.close()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close', 'open'])

    // 关闭重入后正常关闭
    keepOpenOnClose = false
    events.length = 0
    pickerRef.value!.close()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close'])
  })

  it('单向 :visible 与不受控 ref API 不受受控收敛破坏', async () => {
    // 1. 不受控 ref.open() / ref.close()
    const uncontrolled = mount(WdSelectPicker, { props: { columns, scrollIntoView: false }, global, attachTo: document.body })
    await settle()
    api(uncontrolled).open()
    await settle()
    expect(uncontrolled.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(uncontrolled.emitted('open')).toHaveLength(1)
    api(uncontrolled).close()
    await settle()
    expect(uncontrolled.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    uncontrolled.unmount()

    // 2. 单向 :visible=true（无 onUpdate:visible）关闭/确认后保持关闭，不强制回弹
    const oneWay = mountPicker({ visible: true, scrollIntoView: false })
    await settle()
    expect(oneWay.emitted('open')).toHaveLength(1)
    await submit(oneWay)
    expect(oneWay.props('visible')).toBe(true)
    expect(oneWay.findComponent(WdActionSheet).props('modelValue')).toBe(false)
  })

  it('初始 visible=true 与外部 visible=true 的 @open 同步设 visible=false 均收敛关闭', async () => {
    const initEvents: string[] = []
    const initVisible = ref(true)
    const InitHost = defineComponent({
      setup: () => () =>
        h(WdSelectPicker, {
          columns,
          scrollIntoView: false,
          visible: initVisible.value,
          'onUpdate:visible': (val: boolean) => (initVisible.value = val),
          onOpen: () => {
            initEvents.push('open')
            initVisible.value = false
          }
        })
    })
    const initWrapper = mount(InitHost, { global, attachTo: document.body })
    expect(initEvents).toEqual(['open'])
    await settle()
    expect(initVisible.value).toBe(false)
    expect(initWrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    initWrapper.unmount()

    const extEvents: string[] = []
    const extVisible = ref(false)
    const ExtHost = defineComponent({
      setup: () => () =>
        h(WdSelectPicker, {
          columns,
          scrollIntoView: false,
          visible: extVisible.value,
          'onUpdate:visible': (val: boolean) => (extVisible.value = val),
          onOpen: () => {
            extEvents.push('open')
            extVisible.value = false
          }
        })
    })
    const extWrapper = mount(ExtHost, { global, attachTo: document.body })
    await settle()
    extVisible.value = true
    await settle()
    expect(extEvents).toEqual(['open'])
    expect(extVisible.value).toBe(false)
    expect(extWrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
  })

  it('确认与打开期间同步回写 props.visible（模拟 App Vapor 实时 getter）收敛且保持 close 在 open 之前', async () => {
    const events: string[] = []
    let rejectOpen = false
    let keepOpenOnConfirm = true
    const wrapper = mount(WdSelectPicker, {
      props: {
        columns,
        visible: true,
        scrollIntoView: false,
        'onUpdate:visible': (val: boolean) => {
          events.push(`update:visible:${val}`)
          ;(wrapper.vm.$.props as Record<string, unknown>).visible = val
        },
        'onUpdate:modelValue': () => events.push('update:modelValue'),
        onConfirm: () => {
          events.push('confirm')
          if (keepOpenOnConfirm) (wrapper.vm.$.props as Record<string, unknown>).visible = true
        },
        onClose: () => events.push('close'),
        onOpen: () => {
          events.push('open')
          if (rejectOpen) (wrapper.vm.$.props as Record<string, unknown>).visible = false
        }
      },
      global,
      attachTo: document.body
    })
    expect(events).toEqual(['open'])
    await settle()

    // 1. 确认期间实时 getter 同步将 visible 写回 true：close 仍在 open 之前，且弹层保持打开
    events.length = 0
    await submit(wrapper)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'update:modelValue', 'confirm', 'close', 'open'])

    // 2. 放行关闭后，ref.open() 期间实时 getter 同步将 visible 写回 false：弹层收敛关闭且不发 cancel/close
    keepOpenOnConfirm = false
    await submit(wrapper)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)

    rejectOpen = true
    events.length = 0
    api(wrapper).open()
    await settle()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:true', 'open'])
  })
})

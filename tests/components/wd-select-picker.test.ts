import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import WdSelectPicker from '@/uni_modules/wot-ui/components/wd-select-picker/wd-select-picker.vue'
import { afterEach, describe, expect, expectTypeOf, test, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import WdSearch from '@/uni_modules/wot-ui/components/wd-search/wd-search.vue'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'
import WdActionSheet from '@/uni_modules/wot-ui/components/wd-action-sheet/wd-action-sheet.vue'
import type { SelectPickerBeforeConfirm } from '@/uni_modules/wot-ui/components/wd-select-picker/types'

enableAutoUnmount(afterEach)

const globalComponents = {
  WdSearch,
  WdIcon
}

const mountOptionalPicker = (props: InstanceType<typeof WdSelectPicker>['$props'] = {}) =>
  mount(WdSelectPicker, {
    props: { visible: true, scrollIntoView: false, columns: [{ value: '1', label: '选项1' }], ...props },
    global: { components: globalComponents }
  })
const submit = async (wrapper: ReturnType<typeof mountOptionalPicker>) => {
  await nextTick()
  ;(wrapper.vm as any).onConfirm()
  await flushPromises()
}
const draftOf = (wrapper: ReturnType<typeof mountOptionalPicker>) => (wrapper.vm as any).selectList

describe('WdSelectPicker 可选 modelValue 契约', () => {
  test('公开 props 可省略 modelValue，运行时保持 undefined 且不警告缺少必填值', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const props: InstanceType<typeof WdSelectPicker>['$props'] = {}
      const wrapper = mountOptionalPicker(props)
      expect(wrapper.props('modelValue')).toBeUndefined()
      expect(warn.mock.calls.some(([message]) => String(message).includes('Missing required prop: "modelValue"'))).toBe(false)
      expectTypeOf<undefined>().toMatchTypeOf<Parameters<SelectPickerBeforeConfirm>[0]>()
    } finally {
      warn.mockRestore()
    }
  })

  test('radio 未选择直接确认提交 undefined，selectedItems 保留缺失项结构', async () => {
    const wrapper = mountOptionalPicker({ type: 'radio' })
    await submit(wrapper)
    expect(wrapper.emitted('update:modelValue')).toEqual([[undefined]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: undefined, selectedItems: { value: undefined, label: '' } }]])
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
  })

  test.each(['sync', 'async'])('%s radio 的 beforeConfirm 收到 undefined，允许后按自定义 key 返回缺失项', async (mode) => {
    const beforeConfirm = vi.fn((value: Parameters<SelectPickerBeforeConfirm>[0]) =>
      mode === 'async' ? Promise.resolve(value === undefined) : value === undefined
    )
    const wrapper = mountOptionalPicker({ type: 'radio', modelValue: undefined, valueKey: 'id', labelKey: 'text', columns: [], beforeConfirm })
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(undefined)
    expect(wrapper.emitted('confirm')).toEqual([[{ value: undefined, selectedItems: { id: undefined, text: '' } }]])
  })

  test.each(['sync', 'async'])('%s beforeConfirm 拦截未选中的 radio 时不提交、不关闭', async (mode) => {
    const beforeConfirm = vi.fn((value: Parameters<SelectPickerBeforeConfirm>[0]) =>
      mode === 'async' ? Promise.resolve(value !== undefined) : value !== undefined
    )
    const wrapper = mountOptionalPicker({ type: 'radio', beforeConfirm })
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(undefined)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
  })

  test.each([
    { label: 'undefined', modelValue: undefined },
    { label: '空数组', modelValue: [] }
  ])('checkbox 空值 $label 确认时拦截和提交均为 []', async ({ modelValue }) => {
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountOptionalPicker({ modelValue, beforeConfirm })
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith([])
    expect(wrapper.emitted('update:modelValue')).toEqual([[[]]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: [], selectedItems: [] }]])
  })

  test('radio 外部赋值区分空值、空字符串和同形的数字、布尔值', async () => {
    const wrapper = mountOptionalPicker({ type: 'radio' })
    for (const modelValue of ['', undefined, 0, '0', false, 'false', undefined]) {
      await wrapper.setProps({ modelValue })
      expect(draftOf(wrapper)).toBe(modelValue)
    }
    await submit(wrapper)
    expect(wrapper.emitted('update:modelValue')).toEqual([[undefined]])
  })

  test('checkbox 外部赋值区分空数组、分隔符、数组边界和元素类型', async () => {
    const wrapper = mountOptionalPicker()
    for (const modelValue of [[''], [], ['a|b'], ['a', 'b'], [1], ['1'], [false], ['false'], undefined]) {
      await wrapper.setProps({ modelValue })
      expect(draftOf(wrapper)).toEqual(modelValue ?? [])
    }
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await submit(wrapper)
    expect(wrapper.emitted('confirm')).toEqual([[{ value: [], selectedItems: [] }]])
  })

  test('type 从 checkbox 切换为 radio 时按同一空值重建草稿', async () => {
    const wrapper = mountOptionalPicker()
    expect(draftOf(wrapper)).toEqual([])
    await wrapper.setProps({ type: 'radio' })
    expect(draftOf(wrapper)).toBeUndefined()
  })

  test.each(['radio', 'checkbox'] as const)('%s 未绑定值时取消不提交，重新打开恢复空值', async (type) => {
    const wrapper = mountOptionalPicker({ type })
    await nextTick()
    const draft = type === 'radio' ? '1' : ['1']
    ;(wrapper.vm as any).handleChange({ value: draft })
    await nextTick()
    expect(wrapper.emitted('change')).toEqual([[{ value: draft }]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(draftOf(wrapper)).toEqual(draft)
    wrapper.vm.close()
    await nextTick()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    const empty = type === 'radio' ? undefined : []
    expect(draftOf(wrapper)).toEqual(empty)
    wrapper.vm.open()
    await nextTick()
    expect(draftOf(wrapper)).toEqual(empty)
    await submit(wrapper)
    const expected = type === 'radio' ? [[undefined]] : [[[]]]
    expect(wrapper.emitted('update:modelValue')).toEqual(expected)
  })

  test('已确认后重新打开从最新外部值恢复，不沿用本次草稿', async () => {
    const wrapper = mountOptionalPicker({ type: 'radio' })
    await nextTick()
    ;(wrapper.vm as any).handleChange({ value: '1' })
    await nextTick()
    expect(draftOf(wrapper)).toBe('1')
    await submit(wrapper)
    expect(wrapper.emitted('update:modelValue')).toEqual([['1']])
    await wrapper.setProps({ modelValue: '外部值' })
    wrapper.vm.open()
    await nextTick()
    expect(draftOf(wrapper)).toBe('外部值')
  })

  test('外部值接受当前单选草稿后，取消仍恢复最新外部值', async () => {
    const wrapper = mountOptionalPicker({ type: 'radio' })
    await nextTick()
    ;(wrapper.vm as any).handleChange({ value: '1' })
    await wrapper.setProps({ modelValue: '1' })
    wrapper.vm.close()
    await nextTick()
    expect(draftOf(wrapper)).toBe('1')
    wrapper.vm.open()
    await nextTick()
    expect(draftOf(wrapper)).toBe('1')
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  test.each(['radio', 'checkbox'] as const)('%s 空值异步校验期间取消，旧校验完成也不提交', async (type) => {
    let resolve!: (allowed: boolean) => void
    const beforeConfirm = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    )
    const wrapper = mountOptionalPicker({ type, beforeConfirm })
    await submit(wrapper)
    wrapper.vm.close()
    expect(wrapper.emitted('update:visible')).toContainEqual([false])
    resolve(true)
    await flushPromises()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue') ?? []).not.toContainEqual([undefined])
    expect(wrapper.emitted('update:modelValue') ?? []).not.toContainEqual([[]])
    expect(wrapper.emitted('close')).toContainEqual([])
  })

  test.each(['radio', 'checkbox'] as const)('%s 已确认后外部重开再取消，不回写 visible 时旧校验不提交', async (type) => {
    let resolve!: (allowed: boolean) => void
    const beforeConfirm = vi.fn((): boolean | Promise<boolean> => true)
    const modelValue = type === 'radio' ? '1' : ['1']
    const draft = type === 'radio' ? '2' : ['2']
    const columns = [
      { value: '1', label: '选项1' },
      { value: '2', label: '选项2' }
    ]
    const wrapper = mountOptionalPicker({ type, modelValue, columns, beforeConfirm })
    await submit(wrapper)
    expect(wrapper.emitted('update:modelValue')).toEqual([[modelValue]])
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    beforeConfirm.mockImplementation(
      () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    )
    ;(wrapper.vm as any).handleChange({ value: draft })
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(2)
    expect(beforeConfirm).toHaveBeenLastCalledWith(draft)
    wrapper.vm.close()
    await nextTick()
    expect(wrapper.props('visible')).toBe(true)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(draftOf(wrapper)).toEqual(modelValue)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    resolve(true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([[modelValue]])
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(draftOf(wrapper)).toEqual(modelValue)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
  })

  test.each([
    ['同值', '1', true],
    ['类型不同', 1, false],
    ['值不同', '2', false]
  ] as const)('单选自动确认期间父级回写%s，只有当前选项能提交', async (_, external, confirmed) => {
    let resolve!: (allowed: boolean) => void
    const beforeConfirm = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    )
    const wrapper = mountOptionalPicker({ type: 'radio', showConfirm: false, beforeConfirm })
    ;(wrapper.vm as any).handleChange({ value: '1' })
    expect(wrapper.emitted('change')).toEqual([[{ value: '1' }]])
    expect(beforeConfirm).toHaveBeenCalledWith('1')
    await wrapper.setProps({ modelValue: external })
    resolve(true)
    await flushPromises()
    expect(wrapper.emitted('confirm') ?? []).toHaveLength(confirmed ? 1 : 0)
    expect(wrapper.emitted('update:modelValue') ?? []).toEqual(confirmed ? [['1']] : [])
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(!confirmed)
    expect(draftOf(wrapper)).toBe(external)
  })

  test('多选异步校验期间原地更新外部数组，旧校验不能提交新值', async () => {
    let resolve!: (allowed: boolean) => void
    const modelValue = reactive(['1'])
    const beforeConfirm = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    )
    const wrapper = mountOptionalPicker({ type: 'checkbox', modelValue, beforeConfirm })
    await submit(wrapper)
    modelValue.push('2')
    await nextTick()
    resolve(true)
    await flushPromises()
    expect(beforeConfirm).toHaveBeenCalledWith(['1'])
    expect(draftOf(wrapper)).toEqual(['1', '2'])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
  })

  test('选项从数字替换成同形字符串后，列表与确认结果使用新类型', async () => {
    const wrapper = mountOptionalPicker({ type: 'radio', modelValue: '1', columns: [{ value: 1, label: '选项1' }] })
    const option = { value: '1', label: '选项1' }
    await wrapper.setProps({ columns: [option] })
    const [displayed] = (wrapper.vm as any).filterColumns
    expect(displayed).toEqual(option)
    ;(wrapper.vm as any).handleChange({ value: displayed.value })
    await submit(wrapper)
    expect(wrapper.emitted('confirm')).toEqual([[{ value: '1', selectedItems: option }]])
  })

  test('单选待确认时变更草稿，旧校验通过也不提交新草稿', async () => {
    let resolve!: (allowed: boolean) => void
    const beforeConfirm = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    )
    const columns = [
      { value: 'A', label: '选项A' },
      { value: 'B', label: '选项B' }
    ]
    const wrapper = mountOptionalPicker({ type: 'radio', modelValue: 'A', columns, beforeConfirm })
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledWith('A')
    ;(wrapper.vm as any).handleChange({ value: 'B' })
    resolve(true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(draftOf(wrapper)).toBe('B')
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
  })

  test.each(['radio', 'checkbox'] as const)('%s 外部 visible false→true 恢复外部空值并触发 open，不派发 cancel/close', async (type) => {
    const wrapper = mountOptionalPicker({ type })
    await nextTick()
    const draft = type === 'radio' ? '1' : ['1']
    ;(wrapper.vm as any).handleChange({ value: draft })
    expect(draftOf(wrapper)).toEqual(draft)
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    const empty = type === 'radio' ? undefined : []
    expect(draftOf(wrapper)).toEqual(empty)
    expect(wrapper.emitted('open')).toHaveLength(2)
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(wrapper.emitted('close')).toBeUndefined()
    await submit(wrapper)
    expect(wrapper.emitted('update:modelValue')).toEqual([type === 'radio' ? [undefined] : [[]]])
  })

  test.each(['radio', 'checkbox'] as const)('%s 外部 visible false→true 使过期 beforeConfirm 失效', async (type) => {
    let resolve!: (allowed: boolean) => void
    const beforeConfirm = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    )
    const wrapper = mountOptionalPicker({ type, beforeConfirm })
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    resolve(true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(draftOf(wrapper)).toEqual(type === 'radio' ? undefined : [])
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
  })

  test.each([0, false, ''])('radio 合法值 %j 确认时保持类型及原选项', async (modelValue) => {
    const option = { value: modelValue, label: '合法选项', extra: '保留' }
    const beforeConfirm = vi.fn(() => true)
    const wrapper = mountOptionalPicker({ type: 'radio', modelValue, columns: [option], beforeConfirm })
    await submit(wrapper)
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith(modelValue)
    expect(wrapper.emitted('update:modelValue')).toEqual([[modelValue]])
    expect(wrapper.emitted('confirm')).toEqual([[{ value: modelValue, selectedItems: option }]])
  })

  test('checkbox 非空数组确认保持 0、false、空字符串及原选项', async () => {
    const columns = [0, false, ''].map((value) => ({ value, label: String(value) }))
    const wrapper = mountOptionalPicker({ modelValue: [0, false, ''], columns })
    await submit(wrapper)
    expect(wrapper.emitted('confirm')).toEqual([[{ value: [0, false, ''], selectedItems: columns }]])
  })
})

describe('WdSelectPicker', () => {
  test('基本渲染', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })
    expect(wrapper.classes()).toContain('wd-select-picker')
  })

  test('选择功能', async () => {
    const columns = [
      { value: '1', label: '选项1' },
      { value: '2', label: '选项2' },
      { value: '3', label: '选项3' }
    ]
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: '',
        columns
      },
      global: {
        components: globalComponents
      }
    })

    // 手动触发 open 事件
    wrapper.vm.$emit('open')

    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['open']).toBeTruthy()
  })

  test('中文 value 使用安全索引滚动定位', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: ['卡皮巴拉'],
        columns: [
          { value: '卡皮巴拉', label: '卡皮巴拉' },
          { value: '水豚', label: '水豚' }
        ],
        visible: true,
        scrollIntoView: false
      },
      global: {
        components: globalComponents
      }
    })

    const createSelectorQuery = vi.mocked(uni.createSelectorQuery)
    createSelectorQuery.mockClear()
    const scrollPromise = (wrapper.vm as any).setScrollIntoView()
    await vi.advanceTimersByTimeAsync(100)
    await scrollPromise

    const selectors = createSelectorQuery.mock.results.map((result) => {
      const query = result.value as any
      return query.select.mock.calls[0][0]
    })
    expect(selectors).toEqual(['.wd-select-picker__wrapper', '#wd-checkbox-group', '#check0'])
    vi.useRealTimers()
  })

  test('setScrollIntoView 在 pause 期间筛选变更时跳过查询且不报错', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: ['112'],
        filterable: true,
        columns: [
          { value: '101', label: '男装' },
          { value: '112', label: '电脑办公' }
        ],
        visible: true,
        scrollIntoView: false
      },
      global: {
        components: globalComponents
      }
    })

    const createSelectorQuery = vi.mocked(uni.createSelectorQuery)
    createSelectorQuery.mockClear()

    const scrollPromise = (wrapper.vm as any).setScrollIntoView()
    ;(wrapper.vm as any).handleFilterChange({ value: '男装' })
    await vi.advanceTimersByTimeAsync(100)
    await scrollPromise

    expect(createSelectorQuery).not.toHaveBeenCalled()
    expect((wrapper.vm as any).scrollTop).toBe(0)
    vi.useRealTimers()
  })

  test('setScrollIntoView 查询节点缺失时静默忽略而不产生未捕获拒绝', async () => {
    vi.useFakeTimers()
    const createSelectorQuery = vi.mocked(uni.createSelectorQuery)
    const originalImpl = createSelectorQuery.getMockImplementation()
    createSelectorQuery.mockImplementation(
      () =>
        ({
          in() {
            return this
          },
          select() {
            return this
          },
          boundingClientRect(cb: (rect: any) => void) {
            ;(this as any)._cb = cb
            return this
          },
          exec() {
            ;(this as any)._cb?.(null)
          }
        } as any)
    )

    try {
      const wrapper = mount(WdSelectPicker, {
        props: {
          modelValue: ['112'],
          columns: [{ value: '112', label: '电脑办公' }],
          visible: true,
          scrollIntoView: false
        },
        global: {
          components: globalComponents
        }
      })

      const scrollPromise = (wrapper.vm as any).setScrollIntoView()
      await vi.advanceTimersByTimeAsync(100)
      await expect(scrollPromise).resolves.toBeUndefined()
      expect((wrapper.vm as any).scrollTop).toBe(0)
    } finally {
      if (originalImpl) createSelectorQuery.mockImplementation(originalImpl)
      vi.useRealTimers()
    }
  })

  test.each([
    {
      name: '筛选条件变更（即使选中项仍在结果内）',
      mutate: async (wrapper: ReturnType<typeof mount>) => {
        ;(wrapper.vm as any).handleFilterChange({ value: '选项' })
      }
    },
    {
      name: '关闭后重新打开',
      mutate: async (wrapper: ReturnType<typeof mount>) => {
        ;(wrapper.vm as any).close()
        ;(wrapper.vm as any).open()
      }
    },
    {
      name: '用户变更选中项',
      mutate: async (wrapper: ReturnType<typeof mount>) => {
        ;(wrapper.vm as any).handleChange({ value: ['101'] })
      }
    },
    {
      name: '外部更新 columns',
      mutate: async (wrapper: ReturnType<typeof mount>) => {
        await wrapper.setProps({
          columns: [
            { value: '101', label: '新选项1' },
            { value: '112', label: '新选项2' }
          ]
        })
      }
    },
    {
      name: '外部切换 loading=true',
      mutate: async (wrapper: ReturnType<typeof mount>) => {
        await wrapper.setProps({ loading: true })
      }
    },
    {
      name: '用户手动滚动列表',
      mutate: async (wrapper: ReturnType<typeof mount>) => {
        const scrollView = wrapper.find('.wd-select-picker__wrapper')
        expect(scrollView.exists()).toBe(true)
        await scrollView.trigger('scroll', { detail: { scrollTop: 32 } })
      }
    },
    {
      name: '组件卸载',
      mutate: async (wrapper: ReturnType<typeof mount>) => {
        wrapper.unmount()
      }
    }
  ])('getRect 异步回调在$name后返回时，不会把旧滚动位置写回 scrollTop', async ({ mutate }) => {
    vi.useFakeTimers()
    const pending: Array<{ selector: string; cb: (rect: any) => void }> = []
    const createSelectorQuery = vi.mocked(uni.createSelectorQuery)
    const originalImpl = createSelectorQuery.getMockImplementation()
    createSelectorQuery.mockImplementation(() => {
      let selector = ''
      let cb: (rect: any) => void = () => {}
      const query: any = {
        in: () => query,
        select: (sel: string) => {
          selector = sel
          return query
        },
        boundingClientRect: (callback: (rect: any) => void) => {
          cb = callback
          return query
        },
        exec: () => {
          pending.push({ selector, cb })
        }
      }
      return query
    })

    try {
      const wrapper = mount(WdSelectPicker, {
        props: {
          modelValue: ['112'],
          filterable: true,
          columns: [
            { value: '101', label: '选项1' },
            { value: '112', label: '选项2' }
          ],
          visible: true,
          scrollIntoView: false
        },
        global: {
          components: globalComponents
        }
      })

      const scrollPromise = (wrapper.vm as any).setScrollIntoView()
      await vi.advanceTimersByTimeAsync(100)
      expect(pending).toHaveLength(3)

      await mutate(wrapper)

      for (const item of pending) {
        if (item.selector === '.wd-select-picker__wrapper') {
          item.cb({ top: 0, bottom: 200, height: 200 })
        } else if (item.selector === '#wd-checkbox-group') {
          item.cb({ top: 0, bottom: 600, height: 600 })
        } else {
          item.cb({ top: 500, bottom: 548, height: 48 })
        }
      }

      await scrollPromise
      await nextTick()
      expect((wrapper.vm as any).scrollTop).toBe(0)
    } finally {
      if (originalImpl) createSelectorQuery.mockImplementation(originalImpl)
      vi.useRealTimers()
    }
  })

  test('选中项在可视区外时正常滚动定位，重复打开同位置可再次触发滚动', async () => {
    vi.useFakeTimers()
    const createSelectorQuery = vi.mocked(uni.createSelectorQuery)
    const originalImpl = createSelectorQuery.getMockImplementation()
    createSelectorQuery.mockImplementation(() => {
      let selector = ''
      let cb: (rect: any) => void = () => {}
      const query: any = {
        in: () => query,
        select: (sel: string) => {
          selector = sel
          return query
        },
        boundingClientRect: (callback: (rect: any) => void) => {
          cb = callback
          return query
        },
        exec: () => {
          if (selector === '.wd-select-picker__wrapper') {
            cb({ top: 0, bottom: 200, height: 200 })
          } else if (selector === '#wd-checkbox-group') {
            cb({ top: 0, bottom: 600, height: 600 })
          } else {
            cb({ top: 500, bottom: 548, height: 48 })
          }
        }
      }
      return query
    })

    try {
      const wrapper = mount(WdSelectPicker, {
        props: {
          modelValue: ['112'],
          columns: [
            { value: '101', label: '选项1' },
            { value: '112', label: '选项2' }
          ],
          visible: true,
          scrollIntoView: false
        },
        global: {
          components: globalComponents
        }
      })

      const firstScroll = (wrapper.vm as any).setScrollIntoView()
      await vi.advanceTimersByTimeAsync(100)
      await firstScroll
      expect((wrapper.vm as any).scrollTop).toBe(400)

      // 再次触发同一目标位置时（scrollTop 已是 400），经 -1 -> nextTick -> 400 重新生效
      const secondScroll = (wrapper.vm as any).setScrollIntoView()
      await vi.advanceTimersByTimeAsync(100)
      await secondScroll
      expect((wrapper.vm as any).scrollTop).toBe(400)
    } finally {
      if (originalImpl) createSelectorQuery.mockImplementation(originalImpl)
      vi.useRealTimers()
    }
  })

  test('自定义标题', async () => {
    const title = '请选择'
    const wrapper = mount(WdSelectPicker, {
      props: {
        title,
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })

    // 检查 props 是否正确传递
    const vm = wrapper.vm as any
    expect(vm.title).toBe(title)
  })

  test('确认事件', async () => {
    const columns = [{ value: '1', label: '选项1' }]
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: '',
        columns
      },
      global: {
        components: globalComponents
      }
    })

    // 手动触发 confirm 事件
    wrapper.vm.$emit('confirm', { value: '1', label: '选项1' })

    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['confirm']).toBeTruthy()
  })

  test('取消事件', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })

    // 手动触发 cancel 事件
    wrapper.vm.$emit('cancel')

    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['cancel']).toBeTruthy()
  })

  test('加载状态', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        loading: true,
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })

    // 检查 props 是否正确传递
    const vm = wrapper.vm as any
    expect(vm.loading).toBe(true)
  })

  test('visible 属性控制弹窗显隐', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: '',
        visible: true
      },
      global: {
        components: globalComponents
      }
    })

    const vm = wrapper.vm as any
    expect(vm.visible).toBe(true)
  })

  test('open 和 close 方法', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: ''
      },
      global: {
        components: globalComponents
      }
    })

    const vm = wrapper.vm as any

    // 调用 open 方法
    vm.open()
    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['update:visible']).toBeTruthy()
    expect(emitted['update:visible'][0]).toEqual([true])
    expect(emitted['open']).toBeTruthy()

    // 调用 close 方法
    vm.close()
    expect(emitted['update:visible'][1]).toEqual([false])
    expect(emitted['close']).toBeTruthy()
  })

  test('radio 且 showConfirm=false 时 handleChange 自动确认', async () => {
    const columns = [
      { value: '1', label: '选项1' },
      { value: '2', label: '选项2' }
    ]
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: '',
        columns,
        type: 'radio',
        showConfirm: false
      },
      global: {
        components: globalComponents
      }
    })

    ;(wrapper.vm as any).open()
    ;(wrapper.vm as any).handleChange({ value: '2' })
    await nextTick()

    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['confirm']).toBeTruthy()
    expect(emitted['update:modelValue']).toBeTruthy()
    expect(emitted['update:modelValue'][0][0]).toBe('2')
  })

  test('loading=true 时 onConfirm 直接触发 confirm 并关闭', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: '',
        loading: true,
        columns: [{ value: '1', label: '选项1' }]
      },
      global: {
        components: globalComponents
      }
    })

    ;(wrapper.vm as any).open()
    ;(wrapper.vm as any).onConfirm()
    await nextTick()

    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['confirm']).toBeTruthy()
    expect(emitted['close']).toBeTruthy()
    expect(emitted['update:visible']).toBeTruthy()
  })

  test('filterable 模式下过滤列并展示高亮状态', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        modelValue: '',
        filterable: true,
        columns: [
          { value: '1', label: '苹果' },
          { value: '2', label: '香蕉' }
        ]
      },
      global: {
        components: globalComponents
      }
    })

    ;(wrapper.vm as any).handleFilterChange({ value: '苹' })
    await nextTick()

    expect((wrapper.vm as any).showHighlightText).toBe(true)
    expect((wrapper.vm as any).filterColumns.length).toBe(1)
    expect((wrapper.vm as any).filterColumns[0].value).toBe('1')
  })

  test('未确认关闭时回滚到上次选中值', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        type: 'radio',
        modelValue: '1',
        columns: [
          { value: '1', label: '选项1' },
          { value: '2', label: '选项2' }
        ]
      },
      global: {
        components: globalComponents
      }
    })

    ;(wrapper.vm as any).open()
    ;(wrapper.vm as any).handleChange({ value: '2' })
    expect((wrapper.vm as any).selectList).toBe('2')
    ;(wrapper.vm as any).close()
    await nextTick()
    expect((wrapper.vm as any).selectList).toBe('1')
  })

  test('checkbox 确认时返回 selectedItems 数组', async () => {
    const wrapper = mount(WdSelectPicker, {
      props: {
        type: 'checkbox',
        modelValue: ['1'],
        columns: [
          { value: '1', label: '选项1' },
          { value: '2', label: '选项2' }
        ]
      },
      global: {
        components: globalComponents
      }
    })

    ;(wrapper.vm as any).open()
    ;(wrapper.vm as any).selectList = ['1', '2']
    ;(wrapper.vm as any).handleConfirm()
    await nextTick()

    const emitted = wrapper.emitted('confirm') as any[]
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].value).toEqual(['1', '2'])
    expect(emitted[0][0].selectedItems.length).toBe(2)
  })
})

describe('WdSelectPicker open 事件契约', () => {
  const columns = [
    { value: '101', label: '男装', disabled: true },
    { value: '102', label: '奢侈品' },
    { value: '103', label: '女装' }
  ]

  function mountControlled(options: { initialVisible?: boolean; type?: 'checkbox' | 'radio'; showConfirm?: boolean } = {}) {
    const events: string[] = []
    const visible = ref(options.initialVisible ?? false)
    const modelValue = ref<any>(options.type === 'radio' ? '102' : ['102'])
    const pickerRef = ref<any>(null)

    const Host = defineComponent({
      setup() {
        return () =>
          h(WdSelectPicker, {
            ref: pickerRef,
            type: options.type ?? 'checkbox',
            showConfirm: options.showConfirm ?? true,
            columns,
            scrollIntoView: false,
            modelValue: modelValue.value,
            'onUpdate:modelValue': (val: any) => {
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
      }
    })

    const wrapper = mount(Host, { global: { components: globalComponents } })
    return { wrapper, visible, modelValue, pickerRef, events }
  }

  test('外部 v-model:visible false→true 恰好触发一次 open 且不重复发 update:visible', async () => {
    const { wrapper, visible, events } = mountControlled()
    await nextTick()
    expect(events).toEqual([])

    visible.value = true
    await nextTick()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['open'])
  })

  test('绑定 v-model:visible 时调用 ref.open() 恰好触发一次 open，重复调用不重发', async () => {
    const { wrapper, visible, pickerRef, events } = mountControlled()
    await nextTick()

    pickerRef.value.open()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:true', 'open'])

    pickerRef.value.open()
    await nextTick()
    expect(events).toEqual(['update:visible:true', 'open'])
  })

  test('初始 visible=true 时挂载后恰好触发一次 open，含禁用选项不受影响', async () => {
    const { wrapper, events } = mountControlled({ initialVisible: true })
    await nextTick()
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['open'])
  })

  test('内部取消、确认、外部关闭后重开，每次打开恰好触发一次 open 且保留既有事件顺序', async () => {
    const { wrapper, visible, pickerRef, events } = mountControlled()
    await nextTick()

    // 1. 外部 visible 打开 -> 内部 action-sheet 关闭（取消）
    visible.value = true
    await nextTick()
    expect(events).toEqual(['open'])

    wrapper.findComponent(WdActionSheet).vm.$emit('update:modelValue', false)
    wrapper.findComponent(WdActionSheet).vm.$emit('close')
    await nextTick()
    expect(visible.value).toBe(false)
    expect(events).toEqual(['open', 'update:visible:false', 'cancel', 'close'])

    // 2. ref.open() 重开 -> 确认提交
    events.length = 0
    pickerRef.value.open()
    await nextTick()
    expect(events).toEqual(['update:visible:true', 'open'])

    events.length = 0
    ;(wrapper.findComponent(WdSelectPicker).vm as any).onConfirm()
    await flushPromises()
    expect(visible.value).toBe(false)
    expect(events).toEqual(['update:visible:false', 'update:modelValue', 'confirm', 'close'])

    // 3. 确认后外部 visible 重开 -> 外部 visible=false 静默关闭 -> 再重开
    events.length = 0
    visible.value = true
    await nextTick()
    expect(events).toEqual(['open'])

    visible.value = false
    await nextTick()
    expect(events).toEqual(['open'])

    visible.value = true
    await nextTick()
    expect(events).toEqual(['open', 'open'])
  })

  test('快速切换 visible 与 ref 开关时 open 次数与实际打开严格一致', async () => {
    const { visible, pickerRef, events } = mountControlled()
    await nextTick()

    // 同 tick false -> true -> false 不打开
    visible.value = true
    visible.value = false
    await nextTick()
    expect(events).toEqual([])

    // 同 tick false -> true -> false -> true 只打开一次
    visible.value = true
    visible.value = false
    visible.value = true
    await nextTick()
    expect(events).toEqual(['open'])

    // 跨 tick 连续开关
    visible.value = false
    await nextTick()
    visible.value = true
    await nextTick()
    visible.value = false
    await nextTick()
    visible.value = true
    await nextTick()
    expect(events).toEqual(['open', 'open', 'open'])

    // 同步 ref close -> open -> close -> open
    events.length = 0
    pickerRef.value.close()
    pickerRef.value.open()
    pickerRef.value.close()
    pickerRef.value.open()
    await nextTick()
    expect(events.filter((e) => e === 'open')).toHaveLength(2)
    expect(events.filter((e) => e === 'cancel')).toHaveLength(2)
    expect(events.filter((e) => e === 'close')).toHaveLength(2)
  })

  test('初始 visible=true 时首帧弹层即为打开态且挂载后恰好触发一次 open', () => {
    const { wrapper, events } = mountControlled({ initialVisible: true })
    // 首帧（不等待 nextTick）action-sheet 即为 true，无 false→true 闪烁
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['open'])
  })

  test('对已关闭实例重复调用 close() 幂等，不派发多余 update:visible/cancel/close', async () => {
    const { wrapper, visible, pickerRef, events } = mountControlled()
    await nextTick()

    // 初始已关闭时调用 close()
    pickerRef.value.close()
    await nextTick()
    expect(events).toEqual([])
    expect(visible.value).toBe(false)

    // 打开后连续调用两次 close()，仅首次派发
    visible.value = true
    await nextTick()
    events.length = 0

    pickerRef.value.close()
    pickerRef.value.close()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close'])

    // action-sheet 连续触发两次 close 时也仅首次派发
    visible.value = true
    await nextTick()
    events.length = 0

    wrapper.findComponent(WdActionSheet).vm.$emit('update:modelValue', false)
    wrapper.findComponent(WdActionSheet).vm.$emit('close')
    wrapper.findComponent(WdActionSheet).vm.$emit('close')
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close'])
  })

  test('受控重入：ref.open() 的 @open 同步将 v-model:visible 置为 false，父子状态不失步且可反复触发', async () => {
    const events: string[] = []
    const visible = ref(false)
    const modelValue = ref<string[]>(['102'])
    const pickerRef = ref<any>(null)
    let rejectOpen = true

    const Host = defineComponent({
      setup() {
        return () =>
          h(WdSelectPicker, {
            ref: pickerRef,
            columns,
            scrollIntoView: false,
            modelValue: modelValue.value,
            'onUpdate:modelValue': (val: string[]) => (modelValue.value = val),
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
      }
    })

    const wrapper = mount(Host, { global: { components: globalComponents } })
    await nextTick()

    // 第一次：false -> true -> false 同 tick
    pickerRef.value.open()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:true', 'open'])

    // 第二次反复触发同样保持一致
    pickerRef.value.open()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:true', 'open', 'update:visible:true', 'open'])

    // 放行后可正常打开
    rejectOpen = false
    pickerRef.value.open()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:true', 'open', 'update:visible:true', 'open', 'update:visible:true', 'open'])

    // 外部 visible: false->true 时 @open 同步设 visible=false 也能同步收敛
    rejectOpen = true
    visible.value = false
    await nextTick()
    events.length = 0
    visible.value = true
    await nextTick()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['open'])
  })

  test('初始 visible=true 时 @open 同步将 v-model:visible 置为 false，挂载后收敛关闭', async () => {
    const events: string[] = []
    const visible = ref(true)
    const Host = defineComponent({
      setup: () => () =>
        h(WdSelectPicker, {
          columns,
          scrollIntoView: false,
          visible: visible.value,
          'onUpdate:visible': (val: boolean) => (visible.value = val),
          onOpen: () => {
            events.push('open')
            visible.value = false
          }
        })
    })
    const wrapper = mount(Host, { global: { components: globalComponents } })
    expect(events).toEqual(['open'])
    await nextTick()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
  })

  test('受控重入：@confirm / @cancel / @close 同步将 v-model:visible 置为 true，父子状态不失步且可反复触发', async () => {
    const events: string[] = []
    const visible = ref(true)
    const loading = ref(false)
    const modelValue = ref<string[]>(['102'])
    const pickerRef = ref<any>(null)
    let keepOpenOnConfirm = true
    let keepOpenOnCancel = false
    let keepOpenOnClose = false

    const Host = defineComponent({
      setup() {
        return () =>
          h(WdSelectPicker, {
            ref: pickerRef,
            columns,
            loading: loading.value,
            scrollIntoView: false,
            modelValue: modelValue.value,
            'onUpdate:modelValue': (val: string[]) => {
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
      }
    })

    const wrapper = mount(Host, { global: { components: globalComponents } })
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['open'])

    // 第一次 @confirm 同步设置 visible=true（true -> false -> true 同 tick）
    events.length = 0
    ;(wrapper.findComponent(WdSelectPicker).vm as any).onConfirm()
    await flushPromises()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'update:modelValue', 'confirm', 'close', 'open'])

    // 第二次反复触发 @confirm 同步设置 visible=true
    events.length = 0
    ;(wrapper.findComponent(WdSelectPicker).vm as any).onConfirm()
    await flushPromises()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'update:modelValue', 'confirm', 'close', 'open'])

    // loading=true 时 @confirm 同步设置 visible=true
    loading.value = true
    await nextTick()
    events.length = 0
    ;(wrapper.findComponent(WdSelectPicker).vm as any).onConfirm()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'confirm', 'close', 'open'])
    loading.value = false
    await nextTick()

    // @cancel 同步设置 visible=true（true -> false -> true 同 tick）
    keepOpenOnConfirm = false
    keepOpenOnCancel = true
    events.length = 0
    pickerRef.value.close()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close', 'open'])

    // @close 同步设置 visible=true（true -> false -> true 同 tick）
    keepOpenOnCancel = false
    keepOpenOnClose = true
    events.length = 0
    pickerRef.value.close()
    await nextTick()
    expect(visible.value).toBe(true)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(true)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close', 'open'])

    // 关闭重入拦截后正常关闭
    keepOpenOnClose = false
    events.length = 0
    pickerRef.value.close()
    await nextTick()
    expect(visible.value).toBe(false)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
    expect(events).toEqual(['update:visible:false', 'cancel', 'close'])
  })
})

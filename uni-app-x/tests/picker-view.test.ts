import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdPickerView from '../uni_modules/wot-ui-x/components/wd-picker-view/wd-picker-view.vue'
import type { PickerColumns, PickerOption } from '../uni_modules/wot-ui-x/components/wd-picker-view/types'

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
  setup(props, { slots }) {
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

function mountView(props: Record<string, unknown> = {}) {
  return mount(WdPickerView, { props, global: globalStubs })
}

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function nativeOf(wrapper: ReturnType<typeof mountView>) {
  return wrapper.findComponent(NativePickerView)
}

async function emitChange(wrapper: ReturnType<typeof mountView>, value: number[]) {
  nativeOf(wrapper).vm.$emit('change', { detail: { value } })
  await settle()
}

const single: PickerColumns = ['选项1', '选项2', '选项3']
const objects: PickerOption[] = [
  { value: '1', label: '选项1' },
  { value: '2', label: '选项2' },
  { value: '3', label: '选项3' }
]

const cascadeTree: PickerOption[] = [
  {
    label: '北京',
    value: '110000',
    children: [
      {
        label: '北京',
        value: '110100',
        children: [
          { label: '东城区', value: '110101' },
          { label: '西城区', value: '110102' }
        ]
      }
    ]
  },
  {
    label: '广东省',
    value: '440000',
    children: [
      { label: '广州市', value: '440100', children: [{ label: '荔湾区', value: '440103' }] },
      { label: '深圳市', value: '440300', children: [{ label: '罗湖区', value: '440303' }] }
    ]
  }
]

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('PickerView 公共 API 与旧版默认值', () => {
  it('默认值与旧版一致，暴露 8 个方法', async () => {
    const wrapper = mountView()
    await settle()
    expect(wrapper.props()).toMatchObject({
      customClass: '',
      customStyle: '',
      itemHeight: 44,
      visibleItemCount: 6,
      valueKey: 'value',
      labelKey: 'label',
      immediateChange: false,
      cascade: false,
      childrenKey: 'children',
      modelValue: [],
      columns: []
    })
    const methods = [
      'getSelectedOptions',
      'getSelectedValues',
      'getColumnsData',
      'getColumnData',
      'getColumnIndex',
      'getSelectedLabels',
      'getSelectedIndex',
      'resetColumns'
    ]
    methods.forEach((method) => expect(typeof (wrapper.vm as Record<string, unknown>)[method]).toBe('function'))
  })

  it('根节点应用 customClass/customStyle 与令牌背景、内边距', async () => {
    const wrapper = mountView({ columns: single, modelValue: ['选项1'], customClass: 'my-view', customStyle: 'margin-top:6px;' })
    await settle()
    const root = wrapper.get('.wd-picker-view')
    expect(root.classes()).toContain('my-view')
    expect((root.element as HTMLElement).style.marginTop).toBe('6px')
    expectThemeBackground((root.element as HTMLElement).style.backgroundColor, 'picker-view-bg', 'rgb(255, 255, 255)')
    expect((root.element as HTMLElement).style.padding).toContain('12px')
  })

  it('单列原始值渲染 view/text，选中项与禁用项类名正确', async () => {
    const wrapper = mountView({
      columns: [
        { value: 'a', label: '甲' },
        { value: 'b', label: '乙', disabled: true },
        { value: 'c', label: '丙' }
      ],
      modelValue: ['a']
    })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(1)
    const items = wrapper.findAll('.wd-picker-view__column-item')
    expect(items.length).toBe(3)
    expect(items[0].classes()).toContain('wd-picker-view__column-item--active')
    expect(items[1].classes()).toContain('wd-picker-view__column-item--disabled')
    expect(items[0].text()).toBe('甲')
    expect(wrapper.findAll('.wd-picker-view__column-item-text').length).toBe(3)
  })

  it('可见高度、行高与 indicator 行高同时由 itemHeight/visibleItemCount 推导', async () => {
    const wrapper = mountView({ columns: single, itemHeight: 50, visibleItemCount: 4 })
    await settle()
    const main = wrapper.get('.wd-picker-view__main')
    expect((main.element as HTMLElement).style.height).toBe('200px')
    expect(nativeOf(wrapper).props('indicatorStyle')).toContain('height:50px')
    expect((wrapper.get('.wd-picker-view__column-item').element as HTMLElement).style.height).toBe('50px')
    expect((wrapper.get('.wd-picker-view__column-item-text').element as HTMLElement).style.lineHeight).toBe('50px')
  })

  it('非法高度/数量回退 44/6，不输出 NaN', async () => {
    const wrapper = mountView({ columns: single, itemHeight: 0, visibleItemCount: -1 })
    await settle()
    expect((wrapper.get('.wd-picker-view__main').element as HTMLElement).style.height).toBe('264px')
    expect(nativeOf(wrapper).props('indicatorStyle')).toContain('height:44px')
  })

  it('immediateChange 原样绑定；Web/微信保留组合遮罩，App 只输出上下单层渐变', async () => {
    const wrapper = mountView({ columns: single, immediateChange: true })
    await settle()
    const native = nativeOf(wrapper)
    expect(native.props('immediateChange')).toBe(true)
    expect(native.props('maskTopStyle')).toContain('linear-gradient(to bottom,')
    expect(native.props('maskBottomStyle')).toContain('linear-gradient(to top,')
    const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
    if (platform === 'app' || platform === 'app-harmony') {
      expect(native.props('maskStyle')).toBe('')
    } else {
      expect(native.props('maskStyle')).toContain('background-position:top,bottom')
    }
  })

  it('Provider 动态修改遮罩两端颜色后，上下单层渐变使用当前颜色并保留平台遮罩路径', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { pickerViewMaskStartColor: '#123456', pickerViewMaskEndColor: '#abcdef' } },
      slots: { default: () => h(WdPickerView, { columns: single }) },
      global: globalStubs
    })
    const native = wrapper.findComponent(NativePickerView)
    const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
    const expectMasks = (start: string, end: string) => {
      expect(native.props('maskTopStyle')).toBe(`background-image:linear-gradient(to bottom,${start},${end});`)
      expect(native.props('maskBottomStyle')).toBe(`background-image:linear-gradient(to top,${start},${end});`)
      if (platform === 'app' || platform === 'app-harmony') {
        expect(native.props('maskStyle')).toBe('')
      } else {
        expect(native.props('maskStyle')).toContain(`linear-gradient(180deg, ${start}, ${end}), linear-gradient(0deg, ${start}, ${end})`)
        expect(native.props('maskStyle')).toContain('background-position:top,bottom')
      }
    }
    await settle()
    expectMasks('#123456', '#abcdef')
    await wrapper.setProps({ themeVars: { pickerViewMaskStartColor: '#654321', pickerViewMaskEndColor: '#fedcba' } })
    await settle()
    expectMasks('#654321', '#fedcba')
  })
})

describe('PickerView 选中映射与方法', () => {
  it('数字 0 作为合法 value，标签 0 正常显示', async () => {
    const wrapper = mountView({
      columns: [
        { value: 0, label: 0 },
        { value: 1, label: 1 }
      ],
      modelValue: [0]
    })
    await settle()
    expect(wrapper.vm.getSelectedIndex()).toEqual([0])
    expect(wrapper.vm.getSelectedValues()).toEqual([0])
    expect(wrapper.vm.getSelectedLabels()).toEqual(['0'])
    expect(wrapper.get('.wd-picker-view__column-item').text()).toBe('0')
  })

  it('value 按 toString 匹配，数字与字符串等价', async () => {
    const wrapper = mountView({
      columns: [
        { value: 1, label: '一' },
        { value: 2, label: '二' }
      ],
      modelValue: ['2']
    })
    await settle()
    expect(wrapper.vm.getSelectedIndex()).toEqual([1])
    expect(wrapper.vm.getSelectedValues()).toEqual([2])
    expect(wrapper.vm.getSelectedOptions()).toEqual([{ value: 2, label: '二' }])
    expect(wrapper.vm.getSelectedLabels()).toEqual(['二'])
  })

  it('对象单列、二维多列与部分值都保持列数一致', async () => {
    const wrapper = mountView({
      columns: [objects, ['a', 'b', 'c']],
      modelValue: ['2']
    })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(2)
    expect(wrapper.vm.getSelectedIndex()).toEqual([1, 0])
    expect(wrapper.vm.getSelectedValues()).toEqual(['2', 'a'])
    expect(wrapper.vm.getColumnIndex(0)).toBe(1)
    expect(wrapper.vm.getColumnIndex(1)).toBe(0)
  })

  it('getColumnData 返回指定列，越界返回空数组；getColumnsData 为深拷贝', async () => {
    const wrapper = mountView({ columns: [objects, ['a', 'b']], modelValue: ['1', 'a'] })
    await settle()
    expect(wrapper.vm.getColumnData(0)).toEqual(objects)
    expect(wrapper.vm.getColumnData(9)).toEqual([])
    expect(wrapper.vm.getColumnIndex(9)).toBe(-1)

    const first = wrapper.vm.getColumnsData()
    const second = wrapper.vm.getColumnsData()
    expect(first).not.toBe(second)
    expect(first).toEqual(second)
    first[0][0].label = '改动'
    expect(wrapper.vm.getColumnsData()[0][0].label).toBe('选项1')
  })

  it('空列不渲染、不伪造选项，后续传入数据可恢复', async () => {
    const wrapper = mountView({ columns: [], modelValue: [] })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(0)
    expect(wrapper.vm.getSelectedValues()).toEqual([])
    expect(wrapper.vm.getSelectedIndex()).toEqual([])

    await wrapper.setProps({ columns: [['a'], []], modelValue: ['a'] })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(1)
    expect(wrapper.vm.getSelectedValues()).toEqual(['a'])
  })
})

describe('PickerView 禁用纠偏', () => {
  it('初始值命中禁用项时向前回退，优先向前而非全局最近', async () => {
    const columns: PickerOption[] = [
      { value: 0, label: '0' },
      { value: 1, label: '1', disabled: true },
      { value: 2, label: '2', disabled: true },
      { value: 3, label: '3' }
    ]
    const wrapper = mountView({ columns, modelValue: [2] })
    await settle()
    expect(wrapper.vm.getSelectedIndex()).toEqual([0])
  })

  it('整列禁用保留当前行并告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountView({
      columns: [
        { value: 0, label: '0', disabled: true },
        { value: 1, label: '1', disabled: true }
      ],
      modelValue: [1]
    })
    await settle()
    expect(wrapper.vm.getSelectedIndex()).toEqual([1])
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('连续选择同一禁用项仍回弹，且不发 update/change', async () => {
    const wrapper = mountView({ columns: objects.map((item, index) => ({ ...item, disabled: index === 1 })), modelValue: ['1'] })
    await settle()
    await emitChange(wrapper, [1])
    expect(wrapper.vm.getSelectedIndex()).toEqual([0])
    expect(nativeOf(wrapper).props('value')).toEqual([0])
    await emitChange(wrapper, [1])
    expect(wrapper.vm.getSelectedIndex()).toEqual([0])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })
})

describe('PickerView change 事件契约', () => {
  it('先 update:modelValue，再在下一 tick 发稳定快照的 change', async () => {
    const log: string[] = []
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(WdPickerView, {
              columns: [objects, ['a', 'b']],
              modelValue: ['1', 'a'],
              'onUpdate:modelValue': (value: unknown[]) => log.push(`update:${value.join(',')}`),
              onChange: (payload: { columnIndex: number; selectedLabels: string[] }) =>
                log.push(`change:${payload.columnIndex}:${payload.selectedLabels.join('/')}`)
            })
        }
      }),
      { global: globalStubs }
    )
    await settle()
    wrapper.findComponent(NativePickerView).vm.$emit('change', { detail: { value: [0, 1] } })
    await settle()
    expect(log).toEqual(['update:1,b', 'change:1:选项1/b'])
    expect(wrapper.findComponent(WdPickerView).emitted('change')![0][0]).toMatchObject({
      selectedValues: ['1', 'b'],
      selectedIndexes: [0, 1],
      columnIndex: 1
    })
  })

  it('多列时 columnIndex 为第一个变化列，载荷为数组快照', async () => {
    const wrapper = mountView({ columns: [objects, ['a', 'b']], modelValue: ['1', 'a'] })
    await settle()
    await emitChange(wrapper, [1, 1])
    const payload = wrapper.emitted('change')![0][0] as Record<string, unknown>
    expect(payload).toMatchObject({
      selectedValues: ['2', 'b'],
      selectedLabels: ['选项2', 'b'],
      selectedIndexes: [1, 1],
      columnIndex: 0
    })
    expect(Array.isArray(payload.selectedOptions)).toBe(true)
  })

  it('值未变化时只做回弹，不发任何事件', async () => {
    const wrapper = mountView({ columns: single, modelValue: ['选项1'] })
    await settle()
    await emitChange(wrapper, [0])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('pickstart/pickend 无载荷', async () => {
    const wrapper = mountView({ columns: single })
    await settle()
    nativeOf(wrapper).vm.$emit('pickstart')
    nativeOf(wrapper).vm.$emit('pickend')
    await settle()
    expect(wrapper.emitted('pickstart')).toEqual([[]])
    expect(wrapper.emitted('pickend')).toEqual([[]])
  })
})

describe('PickerView 动态列与 key', () => {
  it('同引用深改列数据生效，不依赖 oldValue 比较', async () => {
    const columns: PickerOption[] = [{ value: 'a', label: '甲' }]
    const wrapper = mountView({ columns, modelValue: ['a'] })
    await settle()
    expect(wrapper.get('.wd-picker-view__column-item').text()).toBe('甲')
    const reactiveColumns = wrapper.props('columns') as PickerOption[]
    reactiveColumns[0].label = '甲改'
    reactiveColumns.push({ value: 'b', label: '乙' })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column-item').length).toBe(2)
    expect(wrapper.get('.wd-picker-view__column-item').text()).toBe('甲改')
  })

  it('异步换列后旧 nextTick 纠偏失效，不留旧事件', async () => {
    const wrapper = mountView({ columns: [objects, ['a', 'b']], modelValue: ['1', 'a'] })
    await settle()
    nativeOf(wrapper).vm.$emit('change', { detail: { value: [1, 1] } })
    // 不等纠偏，立即换列：revision 变化应让旧回调失效。
    wrapper.vm.resetColumns(['x', 'y'])
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.vm.getSelectedValues()).toEqual(['x'])
  })

  it('卸载后旧 nextTick 纠偏失效且不报错', async () => {
    const wrapper = mountView({ columns: [objects, ['a', 'b']], modelValue: ['1', 'a'] })
    await settle()
    nativeOf(wrapper).vm.$emit('change', { detail: { value: [1, 1] } })
    wrapper.unmount()
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('valueKey/labelKey 动态切换后立即重新格式化', async () => {
    const wrapper = mountView({
      columns: [
        { id: 1, text: '一', value: 'v1', label: 'L1' },
        { id: 2, text: '二', value: 'v2', label: 'L2' }
      ],
      modelValue: [1],
      valueKey: 'id',
      labelKey: 'text'
    })
    await settle()
    expect(wrapper.get('.wd-picker-view__column-item').text()).toBe('一')
    expect(wrapper.vm.getSelectedValues()).toEqual([1])

    await wrapper.setProps({ valueKey: 'value', labelKey: 'label' })
    await settle()
    expect(wrapper.vm.getSelectedLabels()).toEqual(['L1'])
    expect(wrapper.vm.getSelectedValues()).toEqual(['v1'])
  })

  it('自定义 key 的 value 与 label 正确渲染', async () => {
    const wrapper = mountView({
      columns: [
        { id: 1, text: '选项一' },
        { id: 2, text: '选项二' }
      ],
      modelValue: [2],
      valueKey: 'id',
      labelKey: 'text'
    })
    await settle()
    expect(wrapper.get('.wd-picker-view__column-item').text()).toBe('选项一')
    expect(wrapper.findAll('.wd-picker-view__column-item')[1].text()).toBe('选项二')
    expect(wrapper.vm.getSelectedValues()).toEqual([2])
    expect(wrapper.vm.getSelectedLabels()).toEqual(['选项二'])
  })
})

describe('PickerView 级联', () => {
  it('初始值展开三层并显示对应 label', async () => {
    const wrapper = mountView({ columns: cascadeTree, modelValue: ['110000', '110100', '110102'], cascade: true })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(3)
    expect(wrapper.vm.getSelectedLabels()).toEqual(['北京', '北京', '西城区'])
  })

  it('空值构建完整默认列；叶子停止扩展', async () => {
    const wrapper = mountView({ columns: cascadeTree, modelValue: [], cascade: true })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(3)
    expect(wrapper.vm.getSelectedValues()).toEqual(['110000', '110100', '110101'])

    await wrapper.setProps({ columns: [{ value: 'leaf', label: '叶子' }] })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(1)
    expect(wrapper.vm.getSelectedValues()).toEqual(['leaf'])
  })

  it('切换首列后重建后续列，事件列下标为 0', async () => {
    const wrapper = mountView({ columns: cascadeTree, modelValue: ['110000', '110100', '110102'], cascade: true })
    await settle()
    await emitChange(wrapper, [1, 0, 0])
    expect(wrapper.vm.getSelectedValues()).toEqual(['440000', '440100', '440103'])
    expect(wrapper.emitted('change')![0][0]).toMatchObject({ columnIndex: 0, selectedValues: ['440000', '440100', '440103'] })
  })

  it('切换第二列后后续列默认首个可用项；切到叶子截断列', async () => {
    const wrapper = mountView({ columns: cascadeTree, modelValue: ['440000', '440100', '440103'], cascade: true })
    await settle()
    await emitChange(wrapper, [1, 1, 0])
    expect(wrapper.vm.getSelectedValues()).toEqual(['440000', '440300', '440303'])

    await wrapper.setProps({ cascade: false })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(1)
  })

  it('cascade=true 但列为普通二维数组时按多列处理', async () => {
    const wrapper = mountView({ columns: [objects, ['a', 'b']], modelValue: ['1', 'a'], cascade: true })
    await settle()
    expect(wrapper.findAll('.wd-picker-view__column').length).toBe(2)
    expect(wrapper.vm.getSelectedValues()).toEqual(['1', 'a'])
  })
})

describe('PickerView resetColumns', () => {
  it('重置列并保留仍有效的当前选中，无匹配回退首个可用项', async () => {
    const wrapper = mountView({ columns: [objects, ['a', 'b']], modelValue: ['2', 'b'] })
    await settle()
    wrapper.vm.resetColumns([objects, ['a', 'b', 'c']])
    await settle()
    expect(wrapper.vm.getSelectedValues()).toEqual(['2', 'b'])
    wrapper.vm.resetColumns(['x', 'y'])
    await settle()
    expect(wrapper.vm.getSelectedValues()).toEqual(['x'])
  })

  it('resetColumns 后选中值不再命中禁用项', async () => {
    const wrapper = mountView({ columns: single, modelValue: ['选项3'] })
    await settle()
    wrapper.vm.resetColumns([
      { value: '选项3', label: '选项3', disabled: true },
      { value: '选项1', label: '选项1' }
    ])
    await settle()
    expect(wrapper.vm.getSelectedValues()).toEqual(['选项1'])
  })
})

it('原生指示器透明，背景放在滚轮下层避免遮挡选中文字', () => {
  const wrapper = mountView({ columns: single })
  expect(nativeOf(wrapper).props('indicatorStyle')).toContain('background-color:transparent')
  expect(wrapper.find('.wd-picker-view__stage').find('.wd-picker-view__roller').exists()).toBe(true)
  expect(wrapper.find('.wd-picker-view__roller').attributes('style')).toContain('pointer-events: none')
})

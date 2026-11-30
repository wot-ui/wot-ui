import { describe, expect, it, vi, afterEach } from 'vitest'
import { nextTick } from 'vue'
import {
  clonePickerOptions,
  correctPickerIndex,
  findPickerValueIndex,
  formatPickerColumns,
  isCascadeTree,
  isSamePickerValues,
  normalizeCascadeTree,
  normalizePickerOption,
  resolveCascadeColumns,
  updateCascadeSelection,
  usePickerSelection
} from '../uni_modules/wot-ui-x/components/wd-picker-view/selection'
import type { PickerColumns, PickerOption } from '../uni_modules/wot-ui-x/components/wd-picker-view/types'

afterEach(() => {
  vi.restoreAllMocks()
})

const tree: PickerOption[] = [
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
    children: [{ label: '广州市', value: '440100', children: [{ label: '荔湾区', value: '440103' }] }]
  }
]

describe('PickerSelection 列格式化（纯逻辑）', () => {
  it('原始值单列包装为 value/label，且不修改外部数据', () => {
    const columns = ['甲', '乙']
    expect(formatPickerColumns(columns, 'value', 'label')).toEqual([
      [
        { value: '甲', label: '甲' },
        { value: '乙', label: '乙' }
      ]
    ])
    expect(columns).toEqual(['甲', '乙'])
  })

  it('对象列只补缺失的 value/label，返回副本并保留自定义字段', () => {
    const option: PickerOption = { id: 1, value: 'v', extra: 'keep' }
    const result = formatPickerColumns([option], 'value', 'label')
    expect(result[0][0]).toEqual({ id: 1, value: 'v', extra: 'keep', label: 'v' })
    expect(result[0][0]).not.toBe(option)
    expect(option.label).toBeUndefined()
  })

  it('二维多列保留列顺序；空列与空数组被跳过，不伪造选项', () => {
    expect(formatPickerColumns([['a'], [], ['b', 'c']], 'value', 'label')).toEqual([
      [{ value: 'a', label: 'a' }],
      [
        { value: 'b', label: 'b' },
        { value: 'c', label: 'c' }
      ]
    ])
    expect(formatPickerColumns([], 'value', 'label')).toEqual([])
    expect(formatPickerColumns([[]], 'value', 'label')).toEqual([])
  })

  it('一维混用原始值与对象、对象缺少双 key、二维混入非数组都会明确报错', () => {
    expect(() => formatPickerColumns(['a', { value: 'b', label: 'B' }] as PickerColumns, 'value', 'label')).toThrow('不能混用')
    expect(() => formatPickerColumns([{ id: 1 }] as PickerColumns, 'value', 'label')).toThrow('缺少 value 与 label')
    expect(() => formatPickerColumns([['a'], 'b'] as PickerColumns, 'value', 'label')).toThrow('二维列必须全部是数组')
  })

  it('normalizePickerOption 不改写传入对象', () => {
    const option: PickerOption = { value: 1 }
    expect(normalizePickerOption(option, 'value', 'label')).toEqual({ value: 1, label: 1 })
    expect(option).toEqual({ value: 1 })
  })
})

describe('PickerSelection 级联树识别与复制', () => {
  it('任一对象根节点含 children 即视为树，首项为叶子也能识别', () => {
    expect(isCascadeTree(tree, 'children')).toBe(true)
    expect(isCascadeTree([{ label: '叶子', value: 1 }, ...tree], 'children')).toBe(true)
    expect(isCascadeTree(['a', 'b'], 'children')).toBe(false)
    expect(isCascadeTree([['a']], 'children')).toBe(false)
    expect(isCascadeTree([], 'children')).toBe(false)
  })

  it('递归复制并补齐 value/label，childrenKey 自定义生效，原树不被修改', () => {
    const custom: PickerOption[] = [{ id: 'p', text: '省', sub: [{ id: 'c', text: '市' }] }]
    const normalized = normalizeCascadeTree(custom, 'id', 'text', 'sub')
    expect(normalized).toEqual([
      {
        id: 'p',
        text: '省',
        sub: [{ id: 'c', text: '市' }]
      }
    ])
    expect(normalized[0]).not.toBe(custom[0])
    expect(custom[0].sub[0]).toEqual({ id: 'c', text: '市' })
  })
})

describe('PickerSelection 匹配与禁用纠偏', () => {
  it('value 通过 toString 匹配，1 与 "1" 等价', () => {
    const column: PickerOption[] = [
      { value: 1, label: '一' },
      { value: 2, label: '二' }
    ]
    expect(findPickerValueIndex(column, '1', 'value')).toBe(0)
    expect(findPickerValueIndex(column, 2, 'value')).toBe(1)
    expect(findPickerValueIndex(column, 3, 'value')).toBe(-1)
  })

  it('禁用项优先向前、再向后，不是全局最近距离', () => {
    const column: PickerOption[] = [
      { value: 0, label: '0' },
      { value: 1, label: '1', disabled: true },
      { value: 2, label: '2', disabled: true },
      { value: 3, label: '3' },
      { value: 4, label: '4' }
    ]
    // 下标 2 的向前最近可选项是 0（距离 2），向后最近是 3（距离 1）；旧规则取向前。
    expect(correctPickerIndex(column, 2, 0)).toBe(0)
  })

  it('向前没有可选项时向后；越界下标先裁剪到列范围', () => {
    const column: PickerOption[] = [
      { value: 0, label: '0', disabled: true },
      { value: 1, label: '1' },
      { value: 2, label: '2' }
    ]
    expect(correctPickerIndex(column, 0, 0)).toBe(1)
    expect(correctPickerIndex(column, 99, 0)).toBe(2)
    expect(correctPickerIndex(column, -5, 0)).toBe(1)
  })

  it('整列禁用保留当前行并告警；空列返回 -1', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const column: PickerOption[] = [
      { value: 0, label: '0', disabled: true },
      { value: 1, label: '1', disabled: true }
    ]
    expect(correctPickerIndex(column, 1, 2)).toBe(1)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('第 2 列所有选项均被禁用'))
    expect(correctPickerIndex([], 0)).toBe(-1)
  })

  it('isSamePickerValues 按 toString 比较', () => {
    expect(isSamePickerValues([1, 'a'], ['1', 'a'])).toBe(true)
    expect(isSamePickerValues([1], [1, 2])).toBe(false)
    expect(isSamePickerValues([], [])).toBe(true)
  })
})

describe('PickerSelection 级联展开', () => {
  it('完整值展开三层；缺失值/无匹配回退首个可用项并继续展开', () => {
    const exact = resolveCascadeColumns(tree, ['110000', '110100', '110102'], 'value', 'children')
    expect(exact.columns.map((column) => column.length)).toEqual([2, 1, 2])
    expect(exact.index).toEqual([0, 0, 1])

    const empty = resolveCascadeColumns(tree, [], 'value', 'children')
    expect(empty.columns.map((column) => column.length)).toEqual([2, 1, 2])
    expect(empty.index).toEqual([0, 0, 0])

    const unknown = resolveCascadeColumns(tree, ['nope', 'nope'], 'value', 'children')
    expect(unknown.index).toEqual([0, 0, 0])
  })

  it('叶子节点停止展开，不补空列；childrenKey 自定义生效', () => {
    const custom: PickerOption[] = [
      { id: 'a', text: 'A', sub: [{ id: 'a1', text: 'A1' }] },
      { id: 'b', text: 'B' }
    ]
    const resolution = resolveCascadeColumns(custom, ['b'], 'id', 'sub')
    expect(resolution.columns.length).toBe(1)
    expect(resolution.index).toEqual([1])
  })

  it('变更列沿用当前下标，后续列回到首个可用项；无子级时截断列', () => {
    const changed = updateCascadeSelection(tree, 0, [1, 0, 0], 'children')
    expect(changed.index).toEqual([1, 0, 0])
    expect(changed.columns.map((column) => column.length)).toEqual([2, 1, 1])

    const leaf = updateCascadeSelection(tree, 1, [1, 0, 0], 'children')
    expect(leaf.index).toEqual([1, 0, 0])
    expect(leaf.columns.map((column) => column.length)).toEqual([2, 1, 1])
  })

  it('deep clone 与源数据互不影响', () => {
    const normalized = formatPickerColumns(tree, 'value', 'label')
    const clone = clonePickerOptions(normalized)
    clone[0][0].label = '改动'
    expect(normalized[0][0].label).toBe('北京')
    expect(clone[0][0]).not.toBe(normalized[0][0])
  })
})

describe('usePickerSelection 状态管理', () => {
  function createSelection(overrides: Partial<{ valueKey: string; labelKey: string; childrenKey: string; cascade: boolean }> = {}) {
    const state = {
      valueKey: overrides.valueKey ?? 'value',
      labelKey: overrides.labelKey ?? 'label',
      childrenKey: overrides.childrenKey ?? 'children',
      cascade: overrides.cascade ?? false
    }
    const selection = usePickerSelection({
      getValueKey: () => state.valueKey,
      getLabelKey: () => state.labelKey,
      getChildrenKey: () => state.childrenKey,
      getCascade: () => state.cascade
    })
    return { state, selection }
  }

  it('空列保持空状态，不越界；后续列变化可恢复', async () => {
    const { selection } = createSelection()
    selection.syncColumns([], [])
    expect(selection.formatColumns.value).toEqual([])
    expect(selection.selectedIndex.value).toEqual([])
    expect(selection.selectedValues.value).toEqual([])
    expect(selection.selectedOptions.value).toEqual([])
    expect(selection.getColumnData(0)).toEqual([])
    expect(selection.getColumnIndex(0)).toBe(-1)

    selection.syncColumns(['a', 'b'], [])
    await nextTick()
    expect(selection.selectedIndex.value).toEqual([0])
    expect(selection.selectedValues.value).toEqual(['a'])
  })

  it('部分值、无匹配与数字/字符串混用时保持列数一致', () => {
    const { selection } = createSelection()
    selection.syncColumns(
      [
        [
          { value: 1, label: '一' },
          { value: 2, label: '二' }
        ],
        ['a', 'b'],
        ['x', 'y', 'z']
      ],
      ['2']
    )
    expect(selection.selectedIndex.value).toEqual([1, 0, 0])
    expect(selection.selectedValues.value).toEqual([2, 'a', 'x'])

    selection.selectWithValue(['1', 'b'])
    expect(selection.selectedIndex.value).toEqual([0, 1, 0])
  })

  it('禁用项初值回退到向前首个可用项', () => {
    const { selection } = createSelection()
    selection.syncColumns(
      [
        [
          { value: 1, label: '一' },
          { value: 2, label: '二', disabled: true },
          { value: 3, label: '三' }
        ]
      ],
      ['2']
    )
    expect(selection.selectedValues.value).toEqual([1])
  })

  it('key 与 cascade 通过 getter 动态生效，不捕获初值', () => {
    const { state, selection } = createSelection()
    selection.syncColumns(
      [
        { id: 1, text: '一', value: 1, label: '一' },
        { id: 2, text: '二', value: 2, label: '二' }
      ],
      [2]
    )
    expect(selection.selectedLabels.value).toEqual(['二'])

    // 修改 getter 返回值后再次同步：自定义 key 必须立即生效。
    state.valueKey = 'id'
    state.labelKey = 'text'
    selection.syncColumns(
      [
        { id: 1, text: '一', value: 1, label: '一' },
        { id: 2, text: '二', value: 2, label: '二' }
      ],
      [1]
    )
    expect(selection.selectedValues.value).toEqual([1])
    expect(selection.selectedLabels.value).toEqual(['一'])

    state.valueKey = 'value'
    state.labelKey = 'label'
    state.cascade = true
    selection.syncColumns(tree, ['110000', '110100', '110102'])
    expect(selection.formatColumns.value.length).toBe(3)
    state.cascade = false
    selection.syncColumns(tree, [])
    expect(selection.formatColumns.value.length).toBe(1)
  })

  it('级联 change 重建后续列；resetColumns 深拷贝且保留有效选中', () => {
    const { selection } = createSelection({ cascade: true })
    selection.syncColumns(tree, ['110000', '110100', '110102'])
    expect(selection.selectedLabels.value).toEqual(['北京', '北京', '西城区'])

    selection.updateCascadeColumns(0, [1, 0, 0])
    expect(selection.selectedValues.value).toEqual(['440000', '440100', '440103'])

    selection.resetColumns(tree)
    expect(selection.selectedValues.value).toEqual(['440000', '440100', '440103'])

    const data = selection.getColumnsData()
    data[0][0].label = '改动'
    expect(selection.formatColumns.value[0][0].label).toBe('北京')
  })

  it('树级联空值构建完整默认列，叶子停止扩展', () => {
    const { selection } = createSelection({ cascade: true })
    selection.syncColumns(tree, [])
    expect(selection.formatColumns.value.length).toBe(3)
    expect(selection.selectedIndex.value).toEqual([0, 0, 0])

    selection.syncColumns([{ value: 'leaf', label: '叶子' }], [])
    expect(selection.formatColumns.value.length).toBe(1)
    expect(selection.selectedValues.value).toEqual(['leaf'])
  })
})

import { describe, expect, it } from 'vitest'
import {
  clampSpan,
  cumulativeOffsets,
  normalizeSpanResult,
  resolveBuffer,
  resolveColumnWidth,
  resolveColumnWidths,
  resolveFixedPosition,
  resolveFixedTransform,
  resolveLength,
  resolveRowHeight,
  resolveRowHeights,
  resolveTableColumns,
  resolveVirtualWindow,
  spanHeight,
  spanWidth
} from '../uni_modules/wot-ui-x/components/wd-table/layout'
import type { TableColumnData } from '../uni_modules/wot-ui-x/components/wd-table/types'

describe('列宽解析（只接受有基准的输入）', () => {
  it.each([
    [100, 100],
    ['120', 120],
    ['120px', 120],
    ['50%', 200],
    ['100rpx', 50],
    ['calc(100% - 220px)', 180],
    ['calc(50% + 10px)', 210],
    ['calc(100% - 10rpx)', 395]
  ])('%s -> %s', (value, expected) => {
    expect(resolveColumnWidth(value as string | number, 400, 375)).toBeCloseTo(expected as number)
  })

  it.each(['auto', '10vw', 'calc(50% - 2em)', 'calc(20% + 10%)', '-20px', ''])('%s 无法解析', (value) => {
    expect(resolveColumnWidth(value, 400, 375)).toBeNull()
  })

  it('无法解析的列回退 100px 并保留索引/原值，不静默吞掉', () => {
    const result = resolveColumnWidths([100, 'auto', '50%'], 400, 375)
    expect(result.widths).toEqual([100, 100, 200])
    expect(result.contentWidth).toBe(400)
    expect(result.invalid).toEqual([{ index: 1, value: 'auto' }])
  })

  it('height/rowHeight 支持 number、数字字符串、px、rpx，百分比无基准时返回 null', () => {
    expect(resolveLength(400, 0, 375)).toBe(400)
    expect(resolveLength('400', 0, 375)).toBe(400)
    expect(resolveLength('400px', 0, 375)).toBe(400)
    expect(resolveLength('200rpx', 0, 375)).toBe(100)
    expect(resolveLength('50%', 400, 375)).toBe(200)
    expect(resolveLength('50%', 0, 375)).toBeNull()
    expect(resolveLength('50vh', 400, 375)).toBeNull()
    expect(resolveLength(-1, 400, 375)).toBeNull()
    expect(resolveRowHeight('50')).toBe(50)
    expect(resolveRowHeight('50px')).toBe(50)
    expect(resolveRowHeight(0)).toBe(44)
    expect(resolveRowHeight('abc')).toBe(44)
    expect(resolveRowHeight(-8)).toBe(44)
  })
})

describe('虚拟窗口与 buffer 边界', () => {
  const base = { total: 100, scrollTop: 500, viewportHeight: 400, rowHeight: 50 }

  it.each([
    [0, 10, 18, 10],
    [0.25, 10, 18, 10],
    [1.75, 9, 19, 12],
    [-3, 10, 18, 10],
    [NaN, 5, 23, 20],
    [Infinity, 5, 23, 20],
    [10000, 0, 99, 100]
  ])('buffer=%s -> start=%s end=%s slotCount=%s', (buffer, start, end, slotCount) => {
    const window = resolveVirtualWindow({ ...base, buffer })
    expect(window).toEqual({ start, end, slotCount })
  })

  it('末尾、空数据和零行高回退', () => {
    expect(resolveVirtualWindow({ ...base, scrollTop: 5000, buffer: 2 })).toEqual({ start: 98, end: 99, slotCount: 14 })
    expect(resolveVirtualWindow({ ...base, total: 0, buffer: 5 })).toEqual({ start: 0, end: -1, slotCount: 0 })
    expect(resolveVirtualWindow({ ...base, total: 3, scrollTop: 500, buffer: 2 })).toEqual({ start: 2, end: 2, slotCount: 3 })
    expect(resolveVirtualWindow({ ...base, rowHeight: 0, buffer: 0 })).toEqual({ start: 11, end: 21, slotCount: 12 })
    expect(resolveVirtualWindow({ ...base, rowHeight: '50', buffer: '2' })).toEqual({ start: 8, end: 20, slotCount: 14 })
    expect(resolveVirtualWindow({ ...base, scrollTop: -50, buffer: 5 })).toEqual({ start: 0, end: 13, slotCount: 20 })
  })

  it('buffer 取值夹在 0..total 且取整', () => {
    expect(resolveBuffer(undefined, 100)).toBe(5)
    expect(resolveBuffer('2.9', 100)).toBe(2)
    expect(resolveBuffer(-2, 100)).toBe(0)
    expect(resolveBuffer(Infinity, 100)).toBe(5)
    expect(resolveBuffer(500, 3)).toBe(3)
  })
})

describe('合并结果标准化与边界', () => {
  it('void、0、负数、小数与非有限值', () => {
    expect(normalizeSpanResult(undefined)).toEqual({ rowspan: 1, colspan: 1 })
    expect(normalizeSpanResult({ rowspan: 0, colspan: 0 })).toEqual({ rowspan: 0, colspan: 0 })
    expect(normalizeSpanResult({ rowspan: 2.9, colspan: 3.2 })).toEqual({ rowspan: 2, colspan: 3 })
    expect(normalizeSpanResult({ rowspan: -1, colspan: NaN })).toEqual({ rowspan: 1, colspan: 1 })
  })

  it('跨度不越过表格边界，0 保留为隐藏', () => {
    expect(clampSpan({ rowspan: 9, colspan: 9 }, 2, 2, 4, 4)).toEqual({ rowspan: 2, colspan: 2 })
    expect(clampSpan({ rowspan: 0, colspan: 3 }, 0, 0, 4, 4)).toEqual({ rowspan: 0, colspan: 0 })
    expect(clampSpan({ rowspan: 2, colspan: 1 }, 3, 0, 4, 4)).toEqual({ rowspan: 1, colspan: 1 })
  })

  it('像素跨度与累计偏移', () => {
    expect(cumulativeOffsets([100, 50, 80])).toEqual([0, 100, 150])
    expect(spanWidth([100, 50, 80], 1, 2)).toBe(130)
    expect(spanWidth([100, 50, 80], 2, 5)).toBe(80)
    expect(spanHeight([44, 60, 70], 1, 2)).toBe(130)
    expect(spanHeight([44, 60, 70], 2, 5)).toBe(70)
  })
})

describe('非虚拟内容测高', () => {
  it('普通行取内容高度，且不低于最小行高', () => {
    expect(
      resolveRowHeights(
        [
          { row: 0, rowspan: 1, height: 30 },
          { row: 1, rowspan: 1, height: 70 },
          { row: 1, rowspan: 1, height: 55 }
        ],
        3,
        44
      )
    ).toEqual([44, 70, 44])
  })

  it('跨行单元格不足高度均摊到覆盖行，隐藏行也有最小高度', () => {
    expect(resolveRowHeights([{ row: 0, rowspan: 2, height: 120 }], 4, 44)).toEqual([60, 60, 44, 44])
    expect(resolveRowHeights([{ row: 1, rowspan: 3, height: 200 }], 4, 44)).toEqual([44, 67, 67, 67])
  })

  it('空数据、越界行和非法高度不产生负值/NaN', () => {
    expect(resolveRowHeights([], 0, 44)).toEqual([])
    expect(resolveRowHeights([{ row: 99, rowspan: 2, height: 80 }], 3, 44)).toEqual([44, 44, 44])
    expect(resolveRowHeights([{ row: 0, rowspan: 1, height: NaN }], 1, 0)).toEqual([44])
  })
})

describe('列布局与稳定身份', () => {
  const columns: TableColumnData[] = [
    { id: 'a', prop: 'name', label: '姓名', width: 100, sortable: true, fixed: true, align: 'left' },
    { id: 'b', prop: 'name', label: '姓名副本', width: '50%', sortable: false, fixed: true, align: 'center' },
    { id: 'c', prop: 'grade', label: '分数', width: 'calc(100% - 220px)', sortable: false, fixed: false, align: 'right' }
  ]

  it('宽度、左偏移、最后固定列与排序方向', () => {
    const result = resolveTableColumns(columns, 400, 375, { a: 1, c: -1 })
    expect(result.contentWidth).toBe(480)
    expect(result.columns.map((column) => column.pixelWidth)).toEqual([100, 200, 180])
    expect(result.columns.map((column) => column.left)).toEqual([0, 100, 300])
    expect(result.columns.map((column) => column.isLastFixed)).toEqual([false, true, false])
    expect(result.columns.map((column) => column.isLast)).toEqual([false, false, true])
    expect(result.columns.map((column) => column.sortDirection)).toEqual([1, 0, -1])
  })

  it('重复 prop 不改变固定列身份', () => {
    const result = resolveTableColumns(columns, 400, 375, {})
    expect(result.columns.filter((column) => column.isLastFixed).map((column) => column.id)).toEqual(['b'])
  })

  it('无法解析的宽度记录在 invalid 中，布局仍可继续', () => {
    const result = resolveTableColumns([columns[0], { ...columns[1], width: 'auto' }], 400, 375, {})
    expect(result.invalid).toEqual([{ index: 1, value: 'auto' }])
    expect(result.contentWidth).toBe(200)
  })

  it('左右固定方向归一化与多右固定列边界计算', () => {
    expect(resolveFixedPosition(true)).toBe('left')
    expect(resolveFixedPosition('left')).toBe('left')
    expect(resolveFixedPosition('right')).toBe('right')
    expect(resolveFixedPosition(false)).toBe(false)
    expect(resolveFixedPosition(undefined)).toBe(false)

    expect(resolveFixedTransform('left', 80, 200)).toBe(80)
    expect(resolveFixedTransform('right', 0, 200)).toBe(-200)
    expect(resolveFixedTransform('right', 80, 200)).toBe(-120)
    expect(resolveFixedTransform('right', 200, 200)).toBe(0)
    expect(resolveFixedTransform('right', 220, 200)).toBe(0)
    expect(resolveFixedTransform('right', 0, 0)).toBe(0)
    expect(resolveFixedTransform(false, 80, 200)).toBe(0)

    const mixed: TableColumnData[] = [
      { id: 'c1', prop: 'name', label: '姓名', width: 90, sortable: false, fixed: 'left', align: 'left' },
      { id: 'c2', prop: 'city', label: '城市', width: 200, sortable: false, fixed: false, align: 'left' },
      { id: 'c3', prop: 'score', label: '分数', width: 80, sortable: true, fixed: 'right', align: 'center' },
      { id: 'c4', prop: 'action', label: '操作', width: 100, sortable: false, fixed: 'right', align: 'center' }
    ]
    const result = resolveTableColumns(mixed, 375, 375, {})
    expect(result.contentWidth).toBe(470)
    expect(result.columns.map((c) => c.fixedPosition)).toEqual(['left', false, 'right', 'right'])
    expect(result.columns.map((c) => c.right)).toEqual([380, 180, 100, 0])
    expect(result.columns.map((c) => c.isLastFixed)).toEqual([true, false, false, false])
    expect(result.columns.map((c) => c.isFirstFixedRight)).toEqual([false, false, true, false])
  })
})

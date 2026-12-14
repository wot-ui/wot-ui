import { describe, expect, it } from 'vitest'
import { copySelectValue, getSelectItems, getSelectRows, splitSelectLabel } from '../uni_modules/wot-ui-x/components/wd-select-picker/selection'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

describe('SelectPicker 搜索与值契约', () => {
  it('正则符号作为普通文本，重复命中与空查询都保持原文字', () => {
    expect(splitSelectLabel('a.*b.*', '.*')).toEqual([
      { label: 'a', active: false },
      { label: '.*', active: true },
      { label: 'b', active: false },
      { label: '.*', active: true }
    ])
    expect(splitSelectLabel('[a]', '[')).toEqual([
      { label: '[', active: true },
      { label: 'a]', active: false }
    ])
    expect(splitSelectLabel('ABC', '')).toEqual([{ label: 'ABC', active: false }])
    expect(getSelectRows([{ value: 1, label: 'Abc' }], 'abc', 'value', 'label')).toEqual([])
  })
  it('自定义键、空文本和数值文本安全过滤，原始选项不变', () => {
    const columns = Object.freeze([Object.freeze({ id: 0, text: 123 }), Object.freeze({ id: false }), Object.freeze({ id: '', text: '[x]' })])
    const rows = getSelectRows([...columns], '2', 'id', 'text')
    expect(rows).toHaveLength(1)
    expect(rows[0].value).toBe(0)
    expect(rows[0].parts).toContainEqual({ label: '2', active: true })
    expect(columns[0]).toEqual({ id: 0, text: 123 })
  })
  it('选择数组复制隔离，合法 false/0 不归空', () => {
    const value = [false, 0, '0']
    const copied = copySelectValue(value, 'checkbox') as typeof value
    copied.push('new')
    expect(value).toEqual([false, 0, '0'])
    expect(copySelectValue(false, 'radio')).toBe(false)
    expect(copySelectValue(0, 'radio')).toBe(0)
    expect(copySelectValue(0, 'checkbox')).toEqual([])
  })
  it('未赋值的 radio 保留 undefined，checkbox 归为空数组；空字符串是有效值', () => {
    expect(copySelectValue(undefined, 'radio')).toBeUndefined()
    expect(copySelectValue(undefined, 'checkbox')).toEqual([])
    expect(copySelectValue('', 'radio')).toBe('')
    expect(getSelectItems(undefined, [], 'value', 'label')).toEqual({ value: undefined, label: '' })
    expect(getSelectItems(undefined, [], 'id', 'text')).toEqual({ id: undefined, text: '' })
    expect(getSelectItems([], [], 'value', 'label')).toEqual([])
  })
  it('重复 key 沿用 Map 最后一项，缺失值保留原始类型', () => {
    const columns = [
      { id: 0, text: '旧' },
      { id: 0, text: '新' },
      { id: '0', text: '字符串' }
    ]
    expect(getSelectItems([0, false, '0'], columns, 'id', 'text')).toEqual([
      { id: 0, text: '新' },
      { id: false, text: '' },
      { id: '0', text: '字符串' }
    ])
  })
  it('生成令牌跟随基础主题，列表高度保留 Schema 默认值', () => {
    const light = resolveTheme('light', { primary6: '#123456' })
    const dark = resolveTheme('dark')
    expect(light['select-picker-text-active-color']).toBe('#123456')
    expect(light['select-picker-wrapper-max-height']).toBe('375px')
    expect(light['select-picker-bg']).not.toBe(dark['select-picker-bg'])
    expect(Object.values(light).join('')).not.toMatch(/var\(|\$/)
  })
})

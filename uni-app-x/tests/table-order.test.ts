import { describe, expect, it } from 'vitest'
import { readElementOrder, type TableColumnElement } from '../uni_modules/wot-ui-x/components/wd-table/order'

describe('Table 列锚点查询', () => {
  it('穿过包装层读取列顺序，不进入单元格及嵌套表格内容', () => {
    let contentReads = 0
    const column: TableColumnElement = {
      id: 'wot-table-column-x-b',
      get children() {
        contentReads++
        return [{ id: 'wot-table-column-x-nested', children: [] }]
      }
    }
    const root: TableColumnElement = {
      children: [{ children: [column] }, { children: [{ id: 'wot-table-column-x-a', children: [] }] }]
    }
    expect(readElementOrder(root)).toEqual(['wot-table-column-x-b', 'wot-table-column-x-a'])
    expect(contentReads).toBe(0)
    root.children = Array.from(root.children).reverse()
    expect(readElementOrder(root)).toEqual(['wot-table-column-x-a', 'wot-table-column-x-b'])
    expect(contentReads).toBe(0)
  })

  it('未挂载的根仍返回失败，空表体返回空列集合', () => {
    expect(readElementOrder(null)).toBeNull()
    expect(readElementOrder({ children: [] })).toEqual([])
  })
})

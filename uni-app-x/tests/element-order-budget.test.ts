import { describe, expect, it } from 'vitest'
import { readElementOrder as readTabsOrder, type TabElement } from '../uni_modules/wot-ui-x/components/wd-tabs/order'
import { readElementOrder as readCheckboxOrder } from '../uni_modules/wot-ui-x/components/wd-checkbox-group/order'

describe.each([
  ['Tabs', readTabsOrder],
  ['CheckboxGroup', readCheckboxOrder]
] as const)('%s 原生元素顺序读取预算', (_name, readOrder) => {
  it('千项子集合桥接保持线性，下一次读取仍反映重排及替换', () => {
    let reads = 0
    let copiedChildren = 0
    function node(id: string, children: () => TabElement[]): TabElement {
      return {
        id,
        get children() {
          reads++
          const current = children()
          copiedChildren += current.length
          // 模拟每次读取原生 children 都返回新的集合包装。
          return current.slice()
        }
      }
    }
    let children = Array.from({ length: 1000 }, (_, index) => node(String(index), () => []))
    const root = node('', () => children)
    expect(readOrder(root)).toEqual(children.map((child) => child.id))
    expect(reads).toBe(1001)
    expect(copiedChildren).toBe(1000)

    children = [node('new', () => []), ...children.slice(0, 999).reverse()]
    expect(readOrder(root)).toEqual(children.map((child) => child.id))
    expect(reads).toBe(2002)
    expect(copiedChildren).toBe(2000)
  })

  it('不可用的子集合仍返回 null，不冒充已确认空顺序', () => {
    expect(readOrder(null)).toBeNull()
    expect(readOrder({ children: undefined } as unknown as TabElement)).toBeNull()
    expect(readOrder({ children: [] })).toEqual([])
  })
})

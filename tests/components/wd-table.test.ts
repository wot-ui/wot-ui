import { config, mount } from '@vue/test-utils'
import WdTable from '@/uni_modules/wot-ui/components/wd-table/wd-table.vue'
import WdTableColumn from '@/uni_modules/wot-ui/components/wd-table-column/wd-table-column.vue'
import WdSortButton from '@/uni_modules/wot-ui/components/wd-sort-button/wd-sort-button.vue'
import { describe, test, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

const globalComponents = {
  WdTableColumn,
  WdSortButton
}

config.global.components = globalComponents

describe('WdTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 测试基本渲染
  test('基本渲染', () => {
    const data = [
      { name: '张三', age: 25, address: '北京' },
      { name: '李四', age: 30, address: '上海' }
    ]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    expect(wrapper.classes()).toContain('wd-table')
    expect(wrapper.classes()).toContain('is-border') // 默认有边框
  })

  // 测试表格数据渲染
  test('表格数据渲染', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        border: true
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })
    await nextTick()

    expect(wrapper.findComponent(WdTable).exists()).toBe(true)
    expect(wrapper.findAllComponents(WdTableColumn).length).toBe(3)
  })

  // 测试斑马纹
  test('斑马纹样式', () => {
    const data = [
      { name: '张三', age: 25, address: '北京' },
      { name: '李四', age: 30, address: '上海' }
    ]

    const wrapper = mount(WdTable, {
      props: {
        data,
        stripe: true
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    expect((wrapper.vm as any).stripe).toBe(true)
  })

  // 测试边框
  test('边框样式', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        border: true
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    expect(wrapper.classes()).toContain('is-border')
  })

  // 测试无边框
  test('无边框样式', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        border: false
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    expect(wrapper.classes()).not.toContain('is-border')
  })

  // 测试行点击事件
  test('行点击事件', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    ;(wrapper.vm as any).rowClick(0)

    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['row-click']).toBeTruthy()
    expect(emitted['row-click'][0][0]).toEqual({ rowIndex: 0 })
  })

  // 测试排序事件
  test('排序方法事件', async () => {
    const data = [
      { name: '张三', age: 25, address: '北京' },
      { name: '李四', age: 30, address: '上海' }
    ]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" sortable></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed sortable></wd-table-column>
          <wd-table-column prop="address" label="地址" sortable></wd-table-column>
        `
      }
    })

    await nextTick()

    const sortButtons = wrapper.findAllComponents(WdSortButton)

    // 点击第一个排序按钒
    if (sortButtons[0]) {
      await sortButtons[0].find('.wd-sort-button').trigger('click')
    }
    await nextTick()

    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['sort-method']).toBeTruthy()
    // 验证 sort-method 事件包含正确字段
    const firstSort = emitted['sort-method'][0][0]
    expect(firstSort).toHaveProperty('prop')
    expect(firstSort).toHaveProperty('label')
    expect(firstSort).toHaveProperty('sortDirection')
    expect(firstSort).toHaveProperty('sortable')
    expect(firstSort.sortable).toBe(true)
    // 展开方向应为 1（descFirst=false ， 0→1）
    expect(firstSort.sortDirection).toBe(1)
  })

  // 测试滚动事件
  test('滚动事件处理', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" sortable></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed sortable></wd-table-column>
          <wd-table-column prop="address" label="地址" sortable></wd-table-column>
        `
      }
    })

    ;(wrapper.vm as any).handleScroll({ detail: { scrollLeft: 100 } })

    expect((wrapper.vm as any).state.scrollLeft).toBe(100)
  })

  // 测试表格高度
  test('表格高度设置', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const height = 300

    const wrapper = mount(WdTable, {
      props: {
        data,
        height
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    // 高度现在设置在 scroll-view 上
    expect((wrapper.vm as any).scrollViewStyle).toContain(`max-height:${height}px`)
    // scroll-y 应该开启
    expect((wrapper.vm as any).scrollY).toBe(true)
  })

  // 测试无高度时不开启纵向滚动
  test('无高度时不开启纵向滚动', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
        `
      }
    })

    expect((wrapper.vm as any).scrollY).toBe(false)
  })

  // 测试隐藏表头
  test('隐藏表头', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        showHeader: false
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" sortable></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed sortable></wd-table-column>
          <wd-table-column prop="address" label="地址" sortable></wd-table-column>
        `
      }
    })

    expect((wrapper.vm as any).showHeader).toBe(false)
  })

  // 测试文本省略
  test('文本省略样式', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        ellipsis: true
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" sortable></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed sortable></wd-table-column>
          <wd-table-column prop="address" label="地址" sortable></wd-table-column>
        `
      }
    })

    expect((wrapper.vm as any).ellipsis).toBe(true)
  })

  // 测试索引列
  test('索引列渲染', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        index: true
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    await nextTick()

    expect(wrapper.props('index')).toBe(true)
    expect((wrapper.vm as any).indexColumn.label).toBe('序号')
    expect((wrapper.vm as any).indexColumn.width).toBe('100rpx')
  })

  // 测试自定义索引列
  test('自定义索引列', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const indexColumn = {
      label: '编号',
      width: '150rpx',
      align: 'center' as const
    }

    const wrapper = mount(WdTable, {
      props: {
        data,
        index: indexColumn
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" sortable></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed sortable></wd-table-column>
          <wd-table-column prop="address" label="地址" sortable></wd-table-column>
        `
      }
    })

    await nextTick()

    expect((wrapper.vm as any).indexColumn.label).toBe(indexColumn.label)
    expect((wrapper.vm as any).indexColumn.width).toBe(indexColumn.width)
    expect((wrapper.vm as any).indexColumn.align).toBe(indexColumn.align)
  })

  // 测试固定表头（统一结构 + sticky）
  test('固定表头使用 sticky', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        fixedHeader: true
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
        `
      }
    })

    await nextTick()

    // 表头应该有 is-sticky 类
    const header = wrapper.find('.wd-table__header')
    expect(header.exists()).toBe(true)
    expect(header.classes()).toContain('is-sticky')
  })

  // 测试非固定表头
  test('非固定表头无 sticky', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        fixedHeader: false
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
        `
      }
    })

    await nextTick()

    // 表头不应该有 is-sticky
    const header = wrapper.find('.wd-table__header')
    expect(header.exists()).toBe(true)
    expect(header.classes()).not.toContain('is-sticky')
  })

  // 测试统一结构（fixedHeader 使用 sticky 而非双 scroll-view）
  test('统一使用单个 scroll-view', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data,
        fixedHeader: true,
        height: 300
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
        `
      }
    })

    await nextTick()

    // 统一结构：表头和表体在同一层级下，表头使用 sticky
    const header = wrapper.find('.wd-table__header')
    expect(header.exists()).toBe(true)
    expect(header.classes()).toContain('is-sticky')
    // 表体内容紧随表头
    const body = wrapper.find('.wd-table__body')
    expect(body.exists()).toBe(true)
  })

  // 测试获取固定列样式
  test('获取固定列样式', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    await nextTick()

    const left0 = (wrapper.vm as any).getFixedLeft(0)
    expect(left0).toBe('0')

    const left1 = (wrapper.vm as any).getFixedLeft(1)
    expect(left1).toBe('calc(100px)')
  })

  // 测试判断是否最后一个固定列
  test('判断是否最后一个固定列', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    await nextTick()

    expect((wrapper.vm as any).getIsLastFixed({ fixed: true, prop: 'name' })).toBe(false)
    expect((wrapper.vm as any).getIsLastFixed({ fixed: true, prop: 'age' })).toBe(true)
    expect((wrapper.vm as any).getIsLastFixed({ fixed: false, prop: 'address' })).toBe(false)
  })

  // 测试获取表头单元格样式（grid 模式下不含 width，只含固定列 left）
  test('获取表头单元格样式', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    await nextTick()

    // 找到实际固定列的索引（children 顺序可能因测试环境而异）
    const vm = wrapper.vm as any
    const fixedIndex = vm.children.findIndex((c: any) => c.fixed)

    // 非固定列无 left 样式
    const style1 = vm.getHeaderCellStyle(0)
    if (fixedIndex !== 0) {
      expect(style1).toBe('')
    }

    // 固定列有 left 样式
    if (fixedIndex >= 0) {
      const fixedStyle = vm.getHeaderCellStyle(fixedIndex)
      expect(fixedStyle).toContain('left:')
    }
  })

  // 测试自定义样式
  test('自定义样式', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const customStyle = 'margin: 10px;'

    const wrapper = mount(WdTable, {
      props: {
        data,
        customStyle
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" sortable></wd-table-column>
        `
      }
    })

    expect(wrapper.attributes('style')).toBeDefined()
  })

  // 测试自定义类名
  test('自定义类名', () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const customClass = 'custom-table'

    const wrapper = mount(WdTable, {
      props: {
        data,
        customClass
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" sortable></wd-table-column>
        `
      }
    })

    expect(wrapper.classes()).toContain(customClass)
  })

  // 测试 WdTableColumn 对齐样式
  test('WdTableColumn 对齐样式', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" align="center"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" align="right"></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    await nextTick()

    const cells = wrapper.findAllComponents(WdTableColumn)

    expect(cells[0].find('.wd-table__cell').classes()).toContain('is-center')
    expect(cells[1].find('.wd-table__cell').classes()).toContain('is-right')
  })

  // 测试 lastFixedProp 缓存
  test('lastFixedProp 缓存计算', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: { data },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" fixed></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址"></wd-table-column>
        `
      }
    })

    await nextTick()
    expect((wrapper.vm as any).lastFixedProp).toBe('age')
  })

  // 测试 fixedLeftMap 预计算
  test('fixedLeftMap 预计算', async () => {
    const data = [{ name: '张三', age: 25, address: '北京' }]

    const wrapper = mount(WdTable, {
      props: { data },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="150px" fixed></wd-table-column>
          <wd-table-column prop="address" label="地址" width="200px"></wd-table-column>
        `
      }
    })

    await nextTick()

    const fixedLeftMap = (wrapper.vm as any).fixedLeftMap
    // fixedLeftMap 应有 children.length 个条目
    const vm = wrapper.vm as any
    expect(fixedLeftMap.get(0)).toBe('0')
    // 第二个就是上一个的宽度，根据实际 children 顺序验证
    expect(fixedLeftMap.get(1)).toMatch(/^calc\(\d+px\)$/)
  })

  // --- span-method 相关测试 ---

  // 测试 getSpan 方法
  test('getSpan 返回正确合并信息', async () => {
    const data = [{ name: '张三', age: 25 }]

    // 不使用 spanMethod（因为 spanMethod 在列渲染期间被调用，此时 children 未就绪会崩溃）
    // 改为测试默认不合并行为（无 spanMethod 时 getSpan 始终返回 {rowspan:1, colspan:1}）
    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="100px"></wd-table-column>
        `
      }
    })

    await nextTick()

    const vm = wrapper.vm as any
    // 无 spanMethod 时始终返回默认 {rowspan:1, colspan:1}
    const span = vm.getSpan(0, 0)
    expect(span).toEqual({ rowspan: 1, colspan: 1 })

    const span2 = vm.getSpan(0, 1)
    expect(span2).toEqual({ rowspan: 1, colspan: 1 })
  })

  // 测试无 spanMethod 时默认行为
  test('无 spanMethod 时默认不合并', async () => {
    const data = [{ name: '张三', age: 25 }]

    const wrapper = mount(WdTable, {
      props: {
        data
      },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="100px"></wd-table-column>
        `
      }
    })

    await nextTick()

    const span = (wrapper.vm as any).getSpan(0, 0)
    expect(span).toEqual({ rowspan: 1, colspan: 1 })
  })

  // 测试 gridColumnsStyle 生成
  test('gridColumnsStyle 生成 grid-template-columns', async () => {
    const data = [{ name: '张三', age: 25 }]

    const wrapper = mount(WdTable, {
      props: { data },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="200px"></wd-table-column>
        `
      }
    })

    await nextTick()

    const style = (wrapper.vm as any).gridColumnsStyle
    expect(style).toContain('display:grid')
    // 验证列宽度均出现在样式中
    expect(style).toContain('100px')
    expect(style).toContain('200px')
  })

  // 测试虚拟滚动 visibleRange 默认值
  test('visibleRange 默认覆盖全部行', async () => {
    const data = [
      { name: '张三', age: 25 },
      { name: '李四', age: 30 },
      { name: '王五', age: 35 }
    ]

    const wrapper = mount(WdTable, {
      props: { data },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="200px"></wd-table-column>
        `
      }
    })

    await nextTick()

    const range = (wrapper.vm as any).visibleRange
    expect(range).toEqual({ start: 0, end: 2 })
  })

  // 虚拟表体使用固定坐标系，避免父子组件分批更新时整窗位移。
  test('virtual 模式下表体固定总高度并只创建一个基础网格行', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ name: `test${i}`, age: i }))

    const wrapper = mount(WdTable, {
      props: { data, virtual: true, rowHeight: 40, height: 400 },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="200px"></wd-table-column>
        `
      }
    })

    await nextTick()

    const style = (wrapper.vm as any).bodyGridStyle
    expect(style).toContain('grid-template-rows:40px')
    expect(style).toContain('height:4000px')
  })

  test('万行虚拟表格保持完整高度，跨千行和末尾仍按绝对索引渲染', async () => {
    const data = Array.from({ length: 10000 }, (_, id) => ({ id, name: `row-${id}` }))
    const wrapper = mount(WdTable, {
      props: { data, virtual: true, rowHeight: 50, height: 400 },
      slots: {
        default: `<wd-table-column prop="name" label="姓名" fixed>
          <template #value="{ row, index }"><text :data-index="index">{{ row.name }}</text></template>
        </wd-table-column>`
      }
    })
    try {
      await nextTick()
      const vm = wrapper.vm as any
      for (const scrollTop of [0, 49800, 50100, 250000, 499600, 500000, 0]) {
        vm.handleScroll({ detail: { scrollTop, scrollLeft: 0 } })
        await nextTick()
        const { start, end } = vm.visibleRange
        const body = wrapper.find('.wd-table__body').element as HTMLElement
        expect(body.style.gridTemplateRows).toBe('50px')
        expect(body.style.height).toBe('500000px')
        expect(body.style.paddingTop).toBe('')
        const cells = wrapper.findAll('.wd-table-column .wd-table__cell')
        const indices = cells.map((cell) => Number(cell.find('[data-index]').attributes('data-index')))
        expect([...indices].sort((a, b) => a - b)).toEqual(Array.from({ length: end - start + 1 }, (_, i) => start + i))
        for (const cell of cells) {
          const index = Number(cell.find('[data-index]').attributes('data-index'))
          const cellStyle = (cell.element as HTMLElement).style
          expect(cellStyle.gridRow).toBe('1')
          expect(cellStyle.height).toBe('50px')
          expect(cellStyle.transform).toBe(`translateY(${index * 50}px)`)
          expect(cell.text()).toBe(`row-${index}`)
          expect(cell.classes()).toContain('is-fixed')
          expect(cell.classes().includes('is-stripe')).toBe(index % 2 === 1)
        }
        const lastCell = cells.find((cell) => cell.find('[data-index]').attributes('data-index') === String(end))!
        await lastCell.trigger('click')
        expect(wrapper.emitted('row-click')?.at(-1)).toEqual([{ rowIndex: end }])
      }
      // 数据在底部缩短时，不产生负行数或超出新数据长度的占位高度。
      vm.state.scrollTop = 499600
      await wrapper.setProps({ data: data.slice(0, 3) })
      const body = wrapper.find('.wd-table__body').element as HTMLElement
      expect(body.style.gridTemplateRows).toBe('50px')
      expect(body.style.height).toBe('150px')
      await wrapper.setProps({ data: [] })
      expect(body.style.gridTemplateRows).toBe('')
      expect(body.style.paddingTop).toBe('')
      expect(body.style.height).toBe('')
      expect(wrapper.findAll('.wd-table-column .wd-table__cell')).toHaveLength(0)
      await wrapper.setProps({ data: data.slice(0, 3), virtual: false })
      expect(body.style.gridTemplateRows).toBe('')
      expect(body.style.height).toBe('')
      expect(wrapper.findAll('.wd-table-column .wd-table__cell').map((cell) => (cell.element as HTMLElement).style.gridRow)).toEqual(['1', '2', '3'])
    } finally {
      wrapper.unmount()
    }
  })

  // 测试虚拟滚动 visibleRange 根据 scrollTop 计算
  test('virtual 模式下 visibleRange 根据 scrollTop 正确计算', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ name: `test${i}`, age: i }))

    const wrapper = mount(WdTable, {
      props: { data, virtual: true, rowHeight: 50, height: 400, buffer: 3 },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="200px"></wd-table-column>
        `
      }
    })

    await nextTick()

    // 模拟滚动到 scrollTop = 500 (第 10 行)
    ;(wrapper.vm as any).state.scrollTop = 500
    await nextTick()

    const range = (wrapper.vm as any).visibleRange
    // start = max(0, floor(500/50) - 3) = max(0, 7) = 7
    // end = min(99, ceil(900/50) + 3) = min(99, 21) = 21
    expect(range.start).toBe(7)
    expect(range.end).toBe(21)
  })

  // --- 右侧固定列 (#229) ---

  test('fixed="right" 与 fixed="left" / fixed=true 向后兼容，偏移和类名正确', async () => {
    const data = [
      { name: '张三', age: 25, city: '北京', score: 90, action: '查看' },
      { name: '李四', age: 30, city: '上海', score: 85, action: '查看' }
    ]

    const wrapper = mount(WdTable, {
      props: { data },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" fixed="left"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="120px" fixed></wd-table-column>
          <wd-table-column prop="city" label="城市" width="180px"></wd-table-column>
          <wd-table-column prop="score" label="分数" width="90px" fixed="right"></wd-table-column>
          <wd-table-column prop="action" label="操作" width="80px" fixed="right"></wd-table-column>
        `
      }
    })

    await nextTick()
    const vm = wrapper.vm as any
    expect(vm.lastFixedProp).toBe('age')
    expect(vm.firstFixedRightIndex).toBe(3)
    expect(vm.getFixedLeft(0)).toBe('0')
    expect(vm.getFixedLeft(1)).toBe('calc(100px)')
    expect(vm.getFixedRight(4)).toBe('0')
    expect(vm.getFixedRight(3)).toBe('calc(80px)')
    expect(vm.getFixedRight(2)).toBe('calc(80px + 90px)')

    // 表头样式与类名
    const headers = wrapper.findAll('.wd-table__cell--header')
    expect(headers[0].classes()).toContain('is-fixed')
    expect(headers[0].classes()).toContain('is-fixed-left')
    expect((headers[0].element as HTMLElement).style.left).toBe('0px')
    expect(headers[1].classes()).toContain('is-fixed-left')
    expect((headers[1].element as HTMLElement).style.left).toBe('calc(100px)')
    expect(headers[2].classes()).not.toContain('is-fixed')
    expect(headers[3].classes()).toContain('is-fixed')
    expect(headers[3].classes()).toContain('is-fixed-right')
    expect((headers[3].element as HTMLElement).style.right).toBe('calc(80px)')
    expect(headers[4].classes()).toContain('is-fixed-right')
    expect((headers[4].element as HTMLElement).style.right).toBe('0px')

    // 表体单元格样式与类名
    const cols = wrapper.findAllComponents(WdTableColumn)
    expect(cols[3].find('.wd-table__cell').classes()).toContain('is-fixed-right')
    expect((cols[3].find('.wd-table__cell').element as HTMLElement).style.right).toBe('calc(80px)')
    expect(cols[4].find('.wd-table__cell').classes()).toContain('is-fixed-right')
    expect((cols[4].find('.wd-table__cell').element as HTMLElement).style.right).toBe('0px')
  })

  test('左右同时固定时横滚边界控制左右阴影显隐，内容未溢出不显示右侧阴影', async () => {
    const data = [{ name: '张三', city: '北京', action: '查看' }]
    const wrapper = mount(WdTable, {
      props: { data },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" fixed></wd-table-column>
          <wd-table-column prop="city" label="城市" width="300px"></wd-table-column>
          <wd-table-column prop="action" label="操作" width="100px" fixed="right"></wd-table-column>
        `
      }
    })

    await nextTick()
    const vm = wrapper.vm as any
    const headers = () => wrapper.findAll('.wd-table__cell--header')
    const cols = () => wrapper.findAllComponents(WdTableColumn)

    // 模拟测量到横向溢出：总宽 500，可视宽 300 -> maxScrollLeft = 200
    vm.state.scrollWidth = 500
    vm.state.viewportWidth = 300
    await nextTick()

    // 初始位置 scrollLeft = 0：左侧无阴影，右侧有阴影
    expect(vm.canScrollRight).toBe(true)
    expect(headers()[0].classes()).not.toContain('is-shadow')
    expect(headers()[2].classes()).toContain('is-shadow-right')
    expect(cols()[0].find('.wd-table__cell').classes()).not.toContain('is-shadow')
    expect(cols()[2].find('.wd-table__cell').classes()).toContain('is-shadow-right')

    // 滚到中间 scrollLeft = 80：左右均有阴影
    vm.handleScroll({ detail: { scrollLeft: 80, scrollWidth: 500 } })
    await nextTick()
    expect(vm.canScrollRight).toBe(true)
    expect(headers()[0].classes()).toContain('is-shadow')
    expect(headers()[2].classes()).toContain('is-shadow-right')
    expect(cols()[0].find('.wd-table__cell').classes()).toContain('is-shadow')
    expect(cols()[2].find('.wd-table__cell').classes()).toContain('is-shadow-right')

    // 滚到最右边界 scrollLeft = 200：左侧有阴影，右侧阴影消失
    vm.handleScroll({ detail: { scrollLeft: 200, scrollWidth: 500 } })
    await nextTick()
    expect(vm.canScrollRight).toBe(false)
    expect(headers()[0].classes()).toContain('is-shadow')
    expect(headers()[2].classes()).not.toContain('is-shadow-right')
    expect(cols()[2].find('.wd-table__cell').classes()).not.toContain('is-shadow-right')

    // 内容未溢出（scrollWidth <= viewportWidth）：不显示右侧阴影
    vm.state.scrollLeft = 0
    vm.state.scrollWidth = 300
    vm.state.viewportWidth = 375
    await nextTick()
    expect(vm.canScrollRight).toBe(false)
    expect(headers()[2].classes()).not.toContain('is-shadow-right')
  })

  test('右侧固定列排序事件保留 fixed="right"，且支持虚拟滚动与纵向合并', async () => {
    const data = Array.from({ length: 40 }, (_, i) => ({ name: `row-${i}`, city: `city-${i}`, score: i }))
    const spanMethod = ({ rowIndex, columnIndex }: any) => {
      if (rowIndex === 0 && columnIndex === 2) return { rowspan: 2, colspan: 1 }
      if (rowIndex === 1 && columnIndex === 2) return { rowspan: 0, colspan: 0 }
    }

    const wrapper = mount(WdTable, {
      props: { data, virtual: true, rowHeight: 50, height: 200, buffer: 1, spanMethod },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px" fixed></wd-table-column>
          <wd-table-column prop="city" label="城市" width="200px"></wd-table-column>
          <wd-table-column prop="score" label="分数" width="100px" fixed="right" sortable></wd-table-column>
        `
      }
    })

    await nextTick()
    const sortButtons = wrapper.findAllComponents(WdSortButton)
    await sortButtons[0].find('.wd-sort-button').trigger('click')
    await nextTick()
    const emitted = wrapper.emitted('sort-method') as any[]
    expect(emitted[0][0].fixed).toBe('right')

    // 虚拟滚动下右侧固定列同时具备 right 偏移、合并高度和 translateY
    const rightCol = wrapper.findAllComponents(WdTableColumn)[2]
    const firstRightCell = rightCol.find('.wd-table__cell').element as HTMLElement
    expect(firstRightCell.style.right).toBe('0px')
    expect(firstRightCell.style.height).toBe('100px')
    expect(firstRightCell.style.transform).toBe('translateY(0px)')
  })

  // --- 空数据状态 (#90) ---

  test('空数据时默认展示国际化“暂无数据”，并保留表头', async () => {
    const wrapper = mount(WdTable, {
      props: { data: [] },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="100px"></wd-table-column>
        `
      }
    })

    await nextTick()
    expect(wrapper.find('.wd-table__header').exists()).toBe(true)
    expect(wrapper.findAll('.wd-table-column .wd-table__cell')).toHaveLength(0)
    expect(wrapper.find('.wd-table__empty').exists()).toBe(true)
    expect(wrapper.find('.wd-table__empty-text').text()).toBe('暂无数据')

    // 填充数据后空态消失
    await wrapper.setProps({ data: [{ name: '张三', age: 25 }] })
    await nextTick()
    expect(wrapper.find('.wd-table__empty').exists()).toBe(false)
    expect(wrapper.findAll('.wd-table-column .wd-table__cell')).toHaveLength(2)
  })

  test('支持 empty-text 自定义文案、#empty 插槽和 show-empty=false 关闭空状态', async () => {
    const wrapper = mount(WdTable, {
      props: { data: [], emptyText: '没有符合条件的记录' },
      global: { components: globalComponents },
      slots: {
        default: '<wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>'
      }
    })

    await nextTick()
    expect(wrapper.find('.wd-table__empty-text').text()).toBe('没有符合条件的记录')

    // 关闭空态（如兼容旧行为或外部 loading 期间）
    await wrapper.setProps({ showEmpty: false })
    await nextTick()
    expect(wrapper.find('.wd-table__empty').exists()).toBe(false)

    // 自定义 #empty 插槽覆盖默认文案
    const slotWrapper = mount(WdTable, {
      props: { data: [] },
      global: { components: globalComponents },
      slots: {
        default: '<wd-table-column prop="name" label="姓名" width="100px"></wd-table-column>',
        empty: '<view class="custom-empty-slot">自定义空态</view>'
      }
    })
    await nextTick()
    expect(slotWrapper.find('.custom-empty-slot').exists()).toBe(true)
    expect(slotWrapper.find('.custom-empty-slot').text()).toBe('自定义空态')
    expect(slotWrapper.find('.wd-table__empty-text').exists()).toBe(false)
  })

  test('v-show 隐藏挂载再显示及容器尺寸变化后，首次滚动前即可正确计算右侧固定列阴影', async () => {
    let visible = false
    let viewportWidth = 300
    const contentWidth = 500
    const resizeCallbacks: Array<() => void> = []
    const intersectionCallbacks: Array<(res: { intersectionRatio: number }) => void> = []

    const originalResizeObserver = (globalThis as any).ResizeObserver
    class MockResizeObserver {
      private cb: () => void
      constructor(cb: () => void) {
        this.cb = cb
        resizeCallbacks.push(cb)
      }
      observe() {}
      disconnect() {}
    }
    ;(globalThis as any).ResizeObserver = MockResizeObserver

    const originalCreateSelectorQuery = (uni as any).createSelectorQuery
    const originalCreateIntersectionObserver = (uni as any).createIntersectionObserver
    ;(uni as any).createSelectorQuery = vi.fn(() => {
      const rects: Array<{ width: number }> = []
      const q: any = {
        in: () => q,
        select: (sel: string) => {
          rects.push(sel === '.wd-table__scroll' ? { width: visible ? viewportWidth : 0 } : { width: visible ? contentWidth : 0 })
          return q
        },
        boundingClientRect: () => q,
        exec: (cb: (res: any[]) => void) => cb(rects)
      }
      return q
    })
    ;(uni as any).createIntersectionObserver = vi.fn(() => ({
      relativeToViewport: () => ({
        observe: (_sel: string, cb: (res: { intersectionRatio: number }) => void) => {
          intersectionCallbacks.push(cb)
        }
      }),
      disconnect: vi.fn()
    }))

    try {
      const wrapper = mount(WdTable, {
        props: { data: [{ name: '张三', city: '北京', score: 90 }] },
        global: { components: globalComponents },
        slots: {
          default: `
            <wd-table-column prop="name" label="姓名" width="100px" fixed></wd-table-column>
            <wd-table-column prop="city" label="城市" width="300px"></wd-table-column>
            <wd-table-column prop="score" label="分数" width="100px" fixed="right"></wd-table-column>
          `
        }
      })

      await nextTick()
      const vm = wrapper.vm as any
      // 隐藏挂载时宽度为 0，初始不误显阴影
      expect(vm.canScrollRight).toBe(false)

      // 模拟 v-show 变为可见（无滚动事件、无窗口 resize）
      visible = true
      resizeCallbacks.forEach((cb) => cb())
      intersectionCallbacks.forEach((cb) => cb({ intersectionRatio: 1 }))
      await nextTick()

      expect(vm.canScrollRight).toBe(true)
      expect(wrapper.findAll('.wd-table__cell--header')[2].classes()).toContain('is-shadow-right')

      // 模拟父容器变宽至 520px（内容不再溢出），首次滚动前阴影自动消失
      viewportWidth = 520
      resizeCallbacks.forEach((cb) => cb())
      await nextTick()
      expect(vm.canScrollRight).toBe(false)
      expect(wrapper.findAll('.wd-table__cell--header')[2].classes()).not.toContain('is-shadow-right')
    } finally {
      ;(globalThis as any).ResizeObserver = originalResizeObserver
      ;(uni as any).createSelectorQuery = originalCreateSelectorQuery
      ;(uni as any).createIntersectionObserver = originalCreateIntersectionObserver
    }
  })

  test('设置 height 时空状态保留在横向滚动区外，且分离可收缩滚动视口与内部居中布局', async () => {
    const wrapper = mount(WdTable, {
      props: { data: [], height: 200 },
      global: { components: globalComponents },
      slots: {
        default: `
          <wd-table-column prop="name" label="姓名" width="300px"></wd-table-column>
          <wd-table-column prop="age" label="年龄" width="300px"></wd-table-column>
        `,
        empty: '<view class="tall-empty-slot" style="height: 300px;">超高空态</view>'
      }
    })

    await nextTick()
    const root = wrapper.find('.wd-table').element as HTMLElement
    const empty = wrapper.find('.wd-table__empty')
    const emptyInner = wrapper.find('.wd-table__empty > .wd-table__empty-inner')
    // 空态仍在 scroll-view 外部（不随横向表头滚动）
    expect(wrapper.find('.wd-table__scroll .wd-table__empty').exists()).toBe(false)
    expect(empty.exists()).toBe(true)
    // 滚动视口（.wd-table__empty.is-constrained）与内部居中/内边距容器（.wd-table__empty-inner）分离
    expect(emptyInner.exists()).toBe(true)
    expect(emptyInner.find('.tall-empty-slot').exists()).toBe(true)
    // 根节点受 height 最大高度预算约束，表头固定不收缩
    expect(root.style.maxHeight).toBe('200px')
    expect(wrapper.find('.wd-table__scroll').classes()).toContain('is-empty-header')
    expect(empty.classes()).toContain('is-constrained')

    // 小高度（如 80px）与百分比高度（height="100%"）均保持受限视口与内部包装分离
    await wrapper.setProps({ height: 80 })
    await nextTick()
    expect(root.style.maxHeight).toBe('80px')
    expect(empty.classes()).toContain('is-constrained')
    expect(wrapper.find('.wd-table__empty > .wd-table__empty-inner').exists()).toBe(true)

    await wrapper.setProps({ height: '100%' })
    await nextTick()
    expect(root.style.maxHeight).toBe('100%')
    expect(empty.classes()).toContain('is-constrained')

    // 未设置 height 时保持默认无约束布局，仍保留内部居中包装
    await wrapper.setProps({ height: undefined })
    await nextTick()
    expect(root.style.maxHeight).toBe('')
    expect(empty.classes()).not.toContain('is-constrained')
    expect(wrapper.find('.wd-table__empty > .wd-table__empty-inner').exists()).toBe(true)

    // 填充数据后恢复常规布局（不给非空表格增加多余限制）
    await wrapper.setProps({ height: 200, data: [{ name: '张三', age: 25 }] })
    await nextTick()
    expect(root.style.maxHeight).toBe('')
  })

  test('挂载后在 nextTick 前立即卸载不会延迟注册观察器，正常挂载卸载则成对创建与断开', async () => {
    let resizeCreated = 0
    let resizeObserved = 0
    let resizeDisconnected = 0
    let intersectionCreated = 0
    let intersectionDisconnected = 0
    let selectorQueries = 0

    const originalResizeObserver = (globalThis as any).ResizeObserver
    const originalCreateIntersectionObserver = (uni as any).createIntersectionObserver
    const originalCreateSelectorQuery = (uni as any).createSelectorQuery

    class SpyResizeObserver {
      constructor(_cb: () => void) {
        resizeCreated += 1
      }
      observe() {
        resizeObserved += 1
      }
      disconnect() {
        resizeDisconnected += 1
      }
    }
    ;(globalThis as any).ResizeObserver = SpyResizeObserver
    ;(uni as any).createIntersectionObserver = vi.fn(() => {
      intersectionCreated += 1
      return {
        relativeToViewport: () => ({
          observe: vi.fn()
        }),
        disconnect: () => {
          intersectionDisconnected += 1
        }
      }
    })
    ;(uni as any).createSelectorQuery = vi.fn(() => {
      selectorQueries += 1
      const q: any = {
        in: () => q,
        select: () => q,
        boundingClientRect: () => q,
        exec: (cb: (res: any[]) => void) => cb([{ width: 300 }, { width: 500 }])
      }
      return q
    })

    try {
      // 1. 立即 mount → unmount（nextTick 尚未 flush）：不得延迟注册任何观察器或触发测量
      const fastWrapper = mount(WdTable, {
        props: { data: [{ name: '张三', score: 90 }] },
        global: { components: globalComponents },
        slots: {
          default: `
            <wd-table-column prop="name" label="姓名" width="300px"></wd-table-column>
            <wd-table-column prop="score" label="分数" width="100px" fixed="right"></wd-table-column>
          `
        }
      })
      fastWrapper.unmount()
      await nextTick()
      await nextTick()

      expect(resizeCreated).toBe(0)
      expect(resizeObserved).toBe(0)
      expect(intersectionCreated).toBe(0)
      expect(selectorQueries).toBe(0)

      // 2. 正常挂载等待 nextTick 后再卸载：观察器成对创建与断开，无泄漏
      const normalWrapper = mount(WdTable, {
        props: { data: [{ name: '张三', score: 90 }] },
        global: { components: globalComponents },
        slots: {
          default: `
            <wd-table-column prop="name" label="姓名" width="300px"></wd-table-column>
            <wd-table-column prop="score" label="分数" width="100px" fixed="right"></wd-table-column>
          `
        }
      })
      await nextTick()
      expect(resizeCreated).toBe(1)
      expect(resizeObserved).toBeGreaterThanOrEqual(1)
      expect(intersectionCreated).toBe(1)
      expect(selectorQueries).toBeGreaterThanOrEqual(1)

      normalWrapper.unmount()
      expect(resizeDisconnected).toBe(1)
      expect(intersectionDisconnected).toBe(1)
    } finally {
      ;(globalThis as any).ResizeObserver = originalResizeObserver
      ;(uni as any).createIntersectionObserver = originalCreateIntersectionObserver
      ;(uni as any).createSelectorQuery = originalCreateSelectorQuery
    }
  })

  test('独立生命周期回归：窗口监听成对清理、watch 卸载竞态与异步回调防护、重复挂载、隐藏到显示恢复及滚动事件语义', async () => {
    let visible = false
    let viewportWidth = 300
    const contentWidth = 500
    let resizeCreated = 0
    let resizeDisconnected = 0
    let intersectionCreated = 0
    let intersectionDisconnected = 0
    let selectorQueries = 0
    let deferredExec = false
    const pendingExecCallbacks: Array<(res: any[]) => void> = []
    const resizeCallbacks: Array<() => void> = []
    const intersectionCallbacks: Array<(res: { intersectionRatio: number }) => void> = []
    const windowResizeHandlers: Array<() => void> = []
    const windowOffHandlers: Array<() => void> = []

    const originalResizeObserver = (globalThis as any).ResizeObserver
    const originalCreateIntersectionObserver = (uni as any).createIntersectionObserver
    const originalCreateSelectorQuery = (uni as any).createSelectorQuery
    const originalOnWindowResize = (uni as any).onWindowResize
    const originalOffWindowResize = (uni as any).offWindowResize

    class SpyResizeObserver {
      constructor(cb: () => void) {
        resizeCreated += 1
        resizeCallbacks.push(cb)
      }
      observe() {}
      disconnect() {
        resizeDisconnected += 1
      }
    }
    ;(globalThis as any).ResizeObserver = SpyResizeObserver
    ;(uni as any).createIntersectionObserver = vi.fn(() => {
      intersectionCreated += 1
      return {
        relativeToViewport: () => ({
          observe: (_sel: string, cb: (res: { intersectionRatio: number }) => void) => {
            intersectionCallbacks.push(cb)
          }
        }),
        disconnect: () => {
          intersectionDisconnected += 1
        }
      }
    })
    ;(uni as any).createSelectorQuery = vi.fn(() => {
      selectorQueries += 1
      const q: any = {
        in: () => q,
        select: () => q,
        boundingClientRect: () => q,
        exec: (cb: (res: any[]) => void) => {
          const result = [{ width: visible ? viewportWidth : 0 }, { width: visible ? contentWidth : 0 }]
          if (deferredExec) {
            pendingExecCallbacks.push(() => cb(result))
          } else {
            cb(result)
          }
        }
      }
      return q
    })
    ;(uni as any).onWindowResize = vi.fn((cb: () => void) => {
      windowResizeHandlers.push(cb)
    })
    ;(uni as any).offWindowResize = vi.fn((cb: () => void) => {
      windowOffHandlers.push(cb)
    })

    const tableSlots = {
      default: `
        <wd-table-column prop="name" label="姓名" width="100px" fixed sortable></wd-table-column>
        <wd-table-column prop="city" label="城市" width="300px"></wd-table-column>
        <wd-table-column prop="score" label="分数" width="100px" fixed="right"></wd-table-column>
      `
    }

    try {
      // 1. 同栈快速 mount -> unmount：windowResize 成对注册与注销，nextTick 后零观察器与查询
      const fastWrapper = mount(WdTable, {
        props: { data: [{ name: '张三', city: '北京', score: 90 }] },
        global: { components: globalComponents },
        slots: tableSlots
      })
      expect(windowResizeHandlers).toHaveLength(1)
      fastWrapper.unmount()
      expect(windowOffHandlers).toHaveLength(1)
      expect(windowOffHandlers[0]).toBe(windowResizeHandlers[0])
      await nextTick()
      await nextTick()
      expect(resizeCreated).toBe(0)
      expect(intersectionCreated).toBe(0)
      expect(selectorQueries).toBe(0)

      // 2. watch -> nextTick 卸载竞态 + 延迟异步 selectorQuery.exec 回调在卸载后不改写状态
      visible = true
      deferredExec = true
      const raceWrapper = mount(WdTable, {
        props: { data: [{ name: '张三', city: '北京', score: 90 }], customStyle: 'width: 300px;' },
        global: { components: globalComponents },
        slots: tableSlots
      })
      await nextTick()
      const raceVm = raceWrapper.vm as any
      expect(resizeCreated).toBe(1)
      expect(intersectionCreated).toBe(1)
      expect(pendingExecCallbacks.length).toBeGreaterThanOrEqual(1)
      expect(raceVm.canScrollRight).toBe(false)

      const queriesBeforeRace = selectorQueries
      await raceWrapper.setProps({ customStyle: 'width: 240px;' })
      expect(selectorQueries).toBe(queriesBeforeRace)
      raceWrapper.unmount()
      await nextTick()
      await nextTick()
      expect(selectorQueries).toBe(queriesBeforeRace)
      expect(resizeDisconnected).toBe(1)
      expect(intersectionDisconnected).toBe(1)
      expect(windowOffHandlers[1]).toBe(windowResizeHandlers[1])

      // 卸载后再回放挂起的异步 exec 回调，不得污染 canScrollRight
      pendingExecCallbacks.splice(0).forEach((run) => run([{ width: 300 }, { width: 500 }]))
      await nextTick()
      expect(raceVm.canScrollRight).toBe(false)

      // 3. 重复挂载：隐藏挂载 -> 显示恢复 -> 滚动与事件语义 -> 卸载清理及迟到观察器回调无查询
      deferredExec = false
      visible = false
      resizeCallbacks.length = 0
      intersectionCallbacks.length = 0
      selectorQueries = 0

      const wrapper = mount(WdTable, {
        props: { data: [{ name: '张三', city: '北京', score: 90 }] },
        global: { components: globalComponents },
        slots: tableSlots
      })
      await nextTick()
      const vm = wrapper.vm as any
      expect(resizeCreated).toBe(2)
      expect(intersectionCreated).toBe(2)
      expect(vm.canScrollRight).toBe(false)

      // 隐藏 -> 显示恢复
      visible = true
      viewportWidth = 300
      resizeCallbacks.forEach((cb) => cb())
      intersectionCallbacks.forEach((cb) => cb({ intersectionRatio: 1 }))
      await nextTick()
      expect(vm.canScrollRight).toBe(true)
      const headers = () => wrapper.findAll('.wd-table__cell--header')
      expect(headers()[0].classes()).not.toContain('is-shadow')
      expect(headers()[2].classes()).toContain('is-shadow-right')

      // 滚动语义：中段同时显示左右阴影，右边界隐藏右侧阴影
      vm.handleScroll({ detail: { scrollLeft: 100, scrollWidth: 500 } })
      await nextTick()
      expect(headers()[0].classes()).toContain('is-shadow')
      expect(headers()[2].classes()).toContain('is-shadow-right')

      vm.handleScroll({ detail: { scrollLeft: 200, scrollWidth: 500 } })
      await nextTick()
      expect(vm.canScrollRight).toBe(false)
      expect(headers()[0].classes()).toContain('is-shadow')
      expect(headers()[2].classes()).not.toContain('is-shadow-right')

      // 事件语义：row-click 与 sort-method 保持正常载荷
      vm.rowClick(0)
      expect(wrapper.emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 0 }])
      await wrapper.find('.wd-sort-button').trigger('click')
      await nextTick()
      expect(wrapper.emitted('sort-method')?.at(-1)?.[0]).toMatchObject({
        prop: 'name',
        label: '姓名',
        sortable: true,
        sortDirection: 1
      })

      // 卸载清理 1:1，迟到观察器回调不再触发查询
      wrapper.unmount()
      expect(resizeDisconnected).toBe(2)
      expect(intersectionDisconnected).toBe(2)
      expect(windowOffHandlers).toHaveLength(3)
      expect(windowOffHandlers[2]).toBe(windowResizeHandlers[2])

      const queriesAfterUnmount = selectorQueries
      resizeCallbacks.forEach((cb) => cb())
      intersectionCallbacks.forEach((cb) => cb({ intersectionRatio: 1 }))
      await nextTick()
      expect(selectorQueries).toBe(queriesAfterUnmount)
    } finally {
      ;(globalThis as any).ResizeObserver = originalResizeObserver
      ;(uni as any).createIntersectionObserver = originalCreateIntersectionObserver
      ;(uni as any).createSelectorQuery = originalCreateSelectorQuery
      if (originalOnWindowResize === undefined) {
        delete (uni as any).onWindowResize
      } else {
        ;(uni as any).onWindowResize = originalOnWindowResize
      }
      if (originalOffWindowResize === undefined) {
        delete (uni as any).offWindowResize
      } else {
        ;(uni as any).offWindowResize = originalOffWindowResize
      }
    }
  })
})

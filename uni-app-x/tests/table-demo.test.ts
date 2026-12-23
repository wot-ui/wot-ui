import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import JSON5 from 'json5'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import Demo0 from '../pages/table/basic.uvue'
import Demo1 from '../pages/table/fixed-column.uvue'
import DemoFixedRight from '../pages/table/fixed-right.uvue'
import Demo2 from '../pages/table/index-column.uvue'
import Demo3 from '../pages/table/custom-column.uvue'
import Demo4 from '../pages/table/merge-cells.uvue'
import Demo5 from '../pages/table/merge-custom-column.uvue'
import Demo6 from '../pages/table/fixed-column-merge.uvue'
import Demo7 from '../pages/table/fixed-header-merge.uvue'
import Demo8 from '../pages/table/virtual.uvue'
import Demo9 from '../pages/table/virtual-custom-column.uvue'
import Demo10 from '../pages/table/no-border.uvue'
import Demo11 from '../pages/table/no-stripe.uvue'
import Demo12 from '../pages/table/no-header.uvue'
import DemoEmptyState from '../pages/table/empty-state.uvue'
import Demo13 from '../pages/table/pagination.uvue'
import TableDemo from '../pages/table/index.uvue'
import WdTable from '../uni_modules/wot-ui-x/components/wd-table/wd-table.vue'
import WdPagination from '../uni_modules/wot-ui-x/components/wd-pagination/wd-pagination.vue'

vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => {},
  onResize: () => {}
}))

enableAutoUnmount(afterEach)

const global = {
  components: { DemoGroup, DemoGroupItem },
  renderStubDefaultSlot: true,
  stubs: {
    'scroll-view': { template: '<view><slot /></view>' }
  }
}

async function flush() {
  for (let index = 0; index < 8; index++) await nextTick()
}

const demoPages = [
  Demo0,
  Demo1,
  DemoFixedRight,
  Demo2,
  Demo3,
  Demo4,
  Demo5,
  Demo6,
  Demo7,
  Demo8,
  Demo9,
  Demo10,
  Demo11,
  Demo12,
  DemoEmptyState,
  Demo13
]
const demoPaths = [
  'basic',
  'fixed-column',
  'fixed-right',
  'index-column',
  'custom-column',
  'merge-cells',
  'merge-custom-column',
  'fixed-column-merge',
  'fixed-header-merge',
  'virtual',
  'virtual-custom-column',
  'no-border',
  'no-stripe',
  'no-header',
  'empty-state',
  'pagination'
]

function mountDemoTables() {
  return demoPages.map((page) => shallowMount(page, { global }).findComponent(WdTable))
}

describe('Table 正式 Demo 对照', () => {
  it('保留三组、十六个示例及顺序/标题', async () => {
    const wrapper = shallowMount(TableDemo, { global })
    await flush()
    expect(wrapper.findAllComponents(DemoGroup).map((group) => group.props('title'))).toEqual(['组件类型', '组件状态', '特殊样式'])
    expect(wrapper.findAllComponents(DemoGroupItem).map((item) => item.props('title'))).toEqual([
      '基本用法',
      '固定列',
      '右侧固定列',
      '显示索引',
      '自定义列模板',
      '合并单元格',
      '合并单元格与自定义列模板',
      '固定列与合并单元格',
      '固定表头与合并单元格',
      '虚拟滚动',
      '虚拟滚动与自定义列模板',
      '无边框',
      '无斑马纹',
      '不展示表头',
      '空数据状态',
      '不固定表头结合分页器'
    ])
  })

  it('首页只提供入口，每个按钮打开已注册的对应独立页面', async () => {
    const navigateTo = vi.fn()
    vi.stubGlobal('uni', { navigateTo })
    try {
      const wrapper = shallowMount(TableDemo, { global })
      expect(wrapper.findAllComponents(WdTable)).toHaveLength(0)
      const buttons = wrapper.findAllComponents(WdButton)
      expect(buttons).toHaveLength(16)
      const manifest = JSON5.parse(readFileSync(resolve(__dirname, '../pages.json'), 'utf8'))
      for (let index = 0; index < buttons.length; index++) {
        buttons[index].vm.$emit('click')
        const path = 'pages/table/' + demoPaths[index]
        expect(navigateTo).toHaveBeenNthCalledWith(index + 1, { url: '/' + path })
        expect(manifest.pages.find((page: { path: string }) => page.path === path)?.style.navigationBarTitleText).toBe(buttons[index].text())
        const child = shallowMount(demoPages[index], { global })
        expect(child.findAllComponents(WdTable).length).toBeGreaterThanOrEqual(1)
        child.unmount()
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('各页排序状态独立，退出后重新进入恢复初始数据', async () => {
    const basic = shallowMount(Demo0, { global })
    const fixed = shallowMount(Demo1, { global })
    basic.findComponent(WdTable).vm.$emit('sort-method', {})
    await flush()
    expect(basic.findComponent(WdTable).props('data')[0].name).toBe('孔明')
    expect(fixed.findComponent(WdTable).props('data')[0].name).toBe('关羽')
    basic.unmount()
    const reopened = shallowMount(Demo0, { global })
    expect(reopened.findComponent(WdTable).props('data')[0].name).toBe('关羽')
  })

  it('表格实例数量、高度、虚拟规模、索引列和固定表头与旧页一致', async () => {
    const tables = mountDemoTables()
    await flush()
    expect(tables).toHaveLength(16)
    expect(tables[0].props('height')).toBe(400)
    expect(tables[0].props('data')).toHaveLength(15)
    expect(tables[0].props('fixedHeader')).toBe(true)
    expect(tables[0].props('index')).toBe(false)
    expect(tables[9].props('virtual')).toBe(true)
    expect(tables[9].props('rowHeight')).toBe(50)
    expect(tables[9].props('data')).toHaveLength(10000)
    expect(tables[10].props('virtual')).toBe(true)
    expect(tables[10].props('rowHeight')).toBe(64)
    expect(tables[10].props('data')).toHaveLength(200)
    expect(tables[10].props('index')).toEqual({ fixed: true, width: 60, align: 'center' })
    expect(tables[14].props('data')).toHaveLength(0)
    expect(tables[15].props('fixedHeader')).toBe(false)
    expect(tables[15].props('data')).toHaveLength(10)
  })

  it('基础数据、合并结果与旧页逐项一致', async () => {
    const tables = mountDemoTables()
    await flush()
    const rows = tables[0].props('data') as Array<Record<string, unknown>>
    expect(rows[0]).toEqual({
      name: '关羽',
      school: '武汉市阳逻绿豆学院',
      major: '计算机科学与技术专业',
      gender: '男',
      graduation: '2022年1月12日',
      grade: 66,
      compare: '48%',
      hobby: '颜良文丑，以吾观之，如土鸡瓦犬耳。'
    })
    expect(rows[14]).toMatchObject({ name: '孔明', school: '武汉市阳逻卧龙学院', grade: 99, hobby: '兴汉讨贼，克复中原' })

    const span = tables[5].props('spanMethod') as (params: any) => any
    expect(span({ rowIndex: 0, columnIndex: 0, row: rows[0], column: { prop: 'name', label: '姓名' } })).toEqual({ rowspan: 1, colspan: 2 })
    expect(span({ rowIndex: 0, columnIndex: 1, row: rows[0], column: { prop: 'grade', label: '分数' } })).toEqual({ rowspan: 0, colspan: 0 })
    expect(span({ rowIndex: 2, columnIndex: 0, row: rows[2], column: { prop: 'name', label: '姓名' } })).toEqual({ rowspan: 2, colspan: 1 })
    expect(span({ rowIndex: 3, columnIndex: 0, row: rows[3], column: { prop: 'name', label: '姓名' } })).toEqual({ rowspan: 0, colspan: 0 })
    const fixedSpan = tables[7].props('spanMethod') as (params: any) => any
    expect(fixedSpan({ rowIndex: 3, columnIndex: 3, row: rows[3], column: { prop: 'school', label: '求学之所' } })).toEqual({
      rowspan: 1,
      colspan: 2
    })
    const headerSpan = tables[8].props('spanMethod') as (params: any) => any
    expect(headerSpan({ rowIndex: 4, columnIndex: 3, row: rows[4], column: { prop: 'major', label: '专业' } })).toEqual({ rowspan: 2, colspan: 1 })
    const customSpan = tables[6].props('spanMethod') as (params: any) => any
    expect(customSpan({ rowIndex: 0, columnIndex: 0, row: rows[0], column: { prop: 'name', label: '姓名' } })).toEqual({ rowspan: 2, colspan: 1 })
  })

  it('排序只由 Demo 反向数据；分页保留总条数/首页十条', async () => {
    const tables = mountDemoTables()
    await flush()
    expect(tables[0].props('data')[0].name).toBe('关羽')
    tables[0].vm.$emit('sort-method', { prop: 'name', label: '姓名', width: '50%', sortable: false, align: 'center', sortDirection: 1, fixed: false })
    await flush()
    expect(tables[0].props('data')[0].name).toBe('孔明')
    const paginationWrapper = shallowMount(Demo13, { global })
    const pagination = paginationWrapper.findComponent(WdPagination)
    expect(pagination.props('modelValue')).toBe(1)
    expect(pagination.props('total')).toBe(15)
    pagination.vm.$emit('update:modelValue', 2)
    await flush()
    expect(paginationWrapper.findComponent(WdTable).props('data')).toHaveLength(5)
  })

  it('可编辑虚拟列保留稳定 key、数量初值和计算宽度', async () => {
    const tables = mountDemoTables()
    await flush()
    const editable = tables[10].props('data') as Array<{ id: number; quantity: number }>
    expect(editable[0]).toEqual({ id: 1, quantity: 0 })
    expect(editable[10]).toEqual({ id: 11, quantity: 0 })
    expect(editable[199]).toEqual({ id: 200, quantity: 9 })
    const columns = tables[10].findAllComponents({ name: 'wd-table-column' })
    expect(columns).toHaveLength(2)
    expect(columns[0].props('width')).toBe('calc(100% - 220px)')
    expect(columns[1].props('width')).toBe(160)
  })
})

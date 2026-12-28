import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdTable from '../uni_modules/wot-ui-x/components/wd-table/wd-table.vue'
import WdTableColumn from '../uni_modules/wot-ui-x/components/wd-table-column/wd-table-column.vue'
import WdSortButton from '../uni_modules/wot-ui-x/components/wd-sort-button/wd-sort-button.vue'

const pageShowCallbacks: Array<() => void> = []
const pageResizeCallbacks: Array<() => void> = []
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (cb: () => void) => {
    pageShowCallbacks.push(cb)
  },
  onResize: (cb: () => void) => {
    pageResizeCallbacks.push(cb)
  }
}))

enableAutoUnmount(afterEach)
afterEach(() => {
  pageShowCallbacks.length = 0
  pageResizeCallbacks.length = 0
})

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const native = platform === 'app' || platform === 'app-harmony'
const scrollStub = { template: '<view><slot /></view>' }
const mountOptions = { global: { stubs: { 'scroll-view': scrollStub } } }
const rows = [
  { name: '关羽', grade: 66 },
  { name: '刘备', grade: 68 },
  { name: '赵云', grade: 91 }
]

async function flush(rounds = 3) {
  for (let round = 0; round < rounds; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    for (let index = 0; index < 6; index++) await nextTick()
  }
}

function scrolled(element: Element, detail: { scrollLeft?: number; scrollTop?: number }) {
  element.dispatchEvent(new CustomEvent('scroll', { detail }))
}

function mountTable(component: ReturnType<typeof defineComponent>) {
  return mount(component, mountOptions)
}

describe('Table 列注册与基础渲染', () => {
  it('固定列阴影保留平台渐变格式，表头与表体使用同一边框宽度回退', async () => {
    const gradient = 'linear-gradient(270deg, red 0%, blue 100%)'
    const wrapper = mount(WdConfigProvider, {
      ...mountOptions,
      props: { themeVars: { tableBorderWidth: ' 2.5px ', tableShadowGradient: gradient } },
      slots: {
        default: () =>
          h(WdTable, { data: rows, height: 200, border: true }, () => [
            h(WdTableColumn, { prop: 'name', label: '姓名', width: 100, fixed: true }),
            h(WdTableColumn, { prop: 'grade', label: '分数', width: 300 })
          ])
      }
    })
    await flush()
    scrolled(wrapper.get('.wd-table__hscroll').element, { scrollLeft: 60 })
    await flush()

    const firstColumn = wrapper.findComponent(WdTableColumn)
    const shadow = firstColumn.get<HTMLElement>('.wd-table__cell-shadow')
    const expected = document.createElement('div').style
    expected.backgroundImage = native ? 'linear-gradient(to left, red, blue)' : gradient
    expect(expected.backgroundImage).not.toBe('')
    expect(shadow.element.style.backgroundImage).toBe(expected.backgroundImage)

    const borderWidths = () =>
      ['.wd-table', '.wd-table__header-cell', '.wd-table__cell'].map((selector) => wrapper.get<HTMLElement>(selector).element.style.borderBottomWidth)
    expect(borderWidths()).toEqual(['2.5px', '2.5px', '2.5px'])
    await wrapper.setProps({ themeVars: { tableBorderWidth: '2rpx', tableShadowGradient: gradient } })
    await flush()
    expect(borderWidths()).toEqual(['1px', '1px', '1px'])
  })

  it('同一虚拟窗口内滚动不重复执行合并回调，跨窗口仍正确更新', async () => {
    const data = Array.from({ length: 1000 }, (_, id) => ({ name: `row-${id}` }))
    const span = vi.fn(() => ({ rowspan: 1, colspan: 1 }))
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ data, span }),
        template:
          '<wd-table :data="data" virtual :height="200" :show-header="false" :row-height="50" :buffer="0" :span-method="span"><wd-table-column prop="name" /></wd-table>'
      })
    )
    await flush()
    const scroller = wrapper.find('.wd-table__vscroll')
    scrolled(scroller.element, { scrollTop: 1 })
    await flush()
    span.mockClear()
    for (const top of [2, 10, 20, 49]) {
      scrolled(scroller.element, { scrollTop: top })
      await flush(1)
    }
    expect(span).not.toHaveBeenCalled()
    scrolled(scroller.element, { scrollTop: 100 })
    await flush()
    expect(span).toHaveBeenCalled()
    expect(wrapper.text()).toContain('row-2')
    expect(wrapper.findAll('.wd-table__cell')).toHaveLength(5)
  })
  it('首屏在挂载后的渲染队列内确认列顺序，不依赖额外定时任务', async () => {
    vi.useFakeTimers()
    try {
      const wrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows }),
          template: `<wd-table :data="rows">
            <wd-table-column prop="name" label="姓名" />
            <wd-table-column prop="grade" label="分数" />
          </wd-table>`
        })
      )
      for (let index = 0; index < 12; index++) await nextTick()
      expect(wrapper.findAll('.wd-table__header-cell').map((cell) => cell.text())).toEqual(['姓名', '分数'])
      expect(wrapper.findAll('.wd-table__cell')).toHaveLength(6)
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })

  it.skipIf(!native)('App 首次列布局使用原生容器宽度，而非窗口宽度', async () => {
    const rect = vi.fn(() => ({ width: 320 }))
    const nativeScroll = defineComponent({
      setup(_props, { expose }) {
        expose({ getBoundingClientRect: rect })
      },
      template: '<view><slot /></view>'
    })
    try {
      const wrapper = mount(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows }),
          template: '<wd-table :data="rows"><wd-table-column prop="name" width="50%" /></wd-table>'
        }),
        { global: { stubs: { 'scroll-view': nativeScroll } } }
      )
      for (let index = 0; index < 12; index++) await nextTick()
      expect(wrapper.find('.wd-table__cell').attributes('style')).toContain('width: 160px')
      expect(rect).toHaveBeenCalled()
      wrapper.unmount()
    } finally {
      rect.mockReset()
    }
  })

  it('测高结果未改变时不重复计算单元格跨度与布局', async () => {
    vi.stubGlobal('uni', {
      createSelectorQuery: () => {
        let callback: (() => void) | undefined
        const query = {
          in: () => query,
          select: () => query,
          selectAll: () => query,
          boundingClientRect: (done: (value: unknown) => void) => {
            callback = () => done({ width: 375 })
            return query
          },
          fields: (_options: unknown, done: (value: unknown) => void) => {
            callback = () => done([{ dataset: { row: 0, rowspan: 1 }, height: 44 }])
            return query
          },
          exec: () => callback?.()
        }
        return query
      }
    })
    const data = ref([{ name: '关羽', note: '' }])
    const span = vi.fn(() => ({ rowspan: 1, colspan: 1 }))
    try {
      const wrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ data, span }),
          template: '<wd-table :data="data" :span-method="span"><wd-table-column prop="name" /></wd-table>'
        })
      )
      await flush()
      span.mockClear()
      // 数据深监听仍触发测高，但未显示字段的变化不应重做相同行高的布局。
      data.value[0].note = '仅业务备注变化'
      await flush()
      expect(wrapper.find('.wd-table__cell').text()).toBe('关羽')
      expect(span).not.toHaveBeenCalled()
      wrapper.unmount()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('内容自然高度决定合并行的累计高度，内容缩短后可重新收缩', async () => {
    let heights = [90, 60]
    vi.stubGlobal('uni', {
      createSelectorQuery: () => {
        let selector = ''
        let callback: (() => void) | undefined
        const query = {
          in: () => query,
          select: () => query,
          selectAll: (value: string) => {
            selector = value
            return query
          },
          boundingClientRect: (done: (value: unknown) => void) => {
            callback = () => done({ width: 375 })
            return query
          },
          fields: (_options: unknown, done: (value: unknown) => void) => {
            // 模拟原生端：外壳保留旧行高，独立内容层才能返回多行文字的自然高度。
            callback = () =>
              done(heights.map((height, row) => ({ dataset: { row, rowspan: 1 }, height: selector === '.wd-table__cell-content' ? height : 44 })))
            return query
          },
          exec: () => callback?.()
        }
        return query
      }
    })
    const data = ref([
      { name: '合并姓名', detail: '较长内容' },
      { name: '隐藏姓名', detail: '第二行' }
    ])
    try {
      const wrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({
            data,
            span: ({ rowIndex, columnIndex }: any) => (columnIndex === 0 ? { rowspan: rowIndex === 0 ? 2 : 0, colspan: 1 } : undefined)
          }),
          template: `<wd-table :data="data" :span-method="span">
          <wd-table-column prop="name" label="姓名" />
          <wd-table-column prop="detail" label="内容" />
        </wd-table>`
        })
      )
      await flush()
      const columns = wrapper.findAllComponents(WdTableColumn)
      expect((columns[0].find('.wd-table__cell').element as HTMLElement).style.height).toBe('150px')
      expect((columns[1].findAll('.wd-table__cell')[1].element as HTMLElement).style.top).toBe('90px')
      heights = [44, 44]
      data.value[0].detail = '短'
      await flush()
      expect((columns[0].find('.wd-table__cell').element as HTMLElement).style.height).toBe('88px')
      expect((columns[1].findAll('.wd-table__cell')[1].element as HTMLElement).style.top).toBe('44px')
      wrapper.unmount()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('非虚拟行接收超过 500ms 的渲染桥测高结果', async () => {
    let measuredHeight = 65
    const delayedRows = ref(rows.map((row) => ({ ...row })))
    vi.stubGlobal('uni', {
      createSelectorQuery: () => {
        let callback: (() => void) | undefined
        let delayed = false
        const query = {
          in: () => query,
          select: () => query,
          selectAll: () => query,
          boundingClientRect: (done: (value: unknown) => void) => {
            callback = () => done({ width: 375 })
            return query
          },
          fields: (_options: unknown, done: (value: unknown) => void) => {
            delayed = true
            callback = () => done(rows.map((_, row) => ({ dataset: { row, rowspan: 1 }, height: measuredHeight })))
            return query
          },
          exec: () => {
            if (callback) setTimeout(callback, delayed ? 650 : 0)
          }
        }
        return query
      }
    })
    try {
      const wrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows: delayedRows }),
          template: '<wd-table :data="rows"><wd-table-column prop="name" label="姓名" /></wd-table>'
        })
      )
      await flush()
      // 原生测量回调尚未返回时，已有单元格不能被隐藏或切为 auto 高度。
      expect((wrapper.find('.wd-table__body').element as HTMLElement).style.opacity).not.toBe('0')
      expect(wrapper.findAll('.wd-table__cell')).toHaveLength(rows.length)
      expect((wrapper.find('.wd-table__cell').element as HTMLElement).style.height).toBe('44px')
      await new Promise((resolve) => setTimeout(resolve, 750))
      await nextTick()
      expect((wrapper.find('.wd-table__cell').element as HTMLElement).style.height).toBe('65px')
      measuredHeight = 90
      delayedRows.value = rows.map((row) => ({ ...row, name: row.name + '更新' }))
      await flush()
      expect((wrapper.find('.wd-table__body').element as HTMLElement).style.opacity).not.toBe('0')
      expect((wrapper.find('.wd-table__cell').element as HTMLElement).style.height).toBe('65px')
      expect(wrapper.text()).toContain('关羽更新')
      await new Promise((resolve) => setTimeout(resolve, 750))
      await nextTick()
      expect((wrapper.find('.wd-table__cell').element as HTMLElement).style.height).toBe('90px')
      wrapper.unmount()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('只写子组件即可渲染表头和表体，不要求 columns 属性', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" :height="200">
            <wd-table-column prop="name" label="姓名" :width="100" />
            <wd-table-column prop="grade" label="分数" :width="100" />
          </wd-table>
        `
      })
    )
    await flush()
    expect(wrapper.findAll('.wd-table__header-cell').map((cell) => cell.text())).toEqual(['姓名', '分数'])
    expect(wrapper.findAll('.wd-table__cell')).toHaveLength(6)
    expect(wrapper.text()).toContain('关羽')
    expect(wrapper.text()).toContain('91')
    expect(wrapper.find('.wd-table__vscroll').exists()).toBe(true)
  })

  it('固定表头在纵向滚动外，关闭 fixed-header 时随内容滚动', async () => {
    const fixed = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" :height="200">
            <wd-table-column prop="name" label="姓名" />
          </wd-table>
        `
      })
    )
    await flush()
    expect(fixed.find('.wd-table__header-scroll').exists()).toBe(true)
    expect(fixed.find('.wd-table__vscroll .wd-table__header').exists()).toBe(false)
    const loose = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" :height="200" :fixed-header="false">
            <wd-table-column prop="name" label="姓名" />
          </wd-table>
        `
      })
    )
    await flush()
    expect(loose.find('.wd-table__header-scroll').exists()).toBe(false)
    expect(loose.find('.wd-table__vscroll .wd-table__header').exists()).toBe(true)
  })

  it('默认行高 44、索引列默认 100rpx（375 宽下 50px）', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" virtual :index="true" :height="200" :buffer="0">
            <wd-table-column prop="name" label="姓名" />
          </wd-table>
        `
      })
    )
    await flush()
    const headers = wrapper.findAll('.wd-table__header-cell')
    expect((headers[0].element as HTMLElement).style.width).toBe('50px')
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 44 })
    await flush(1)
    const cells = wrapper.findAllComponents(WdTableColumn)[0].findAll('.wd-table__cell')
    expect((cells[0].element as HTMLElement).style.top).toBe('44px')
  })

  it('表头与表体单元格按解析后的宽度和左偏移对齐', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows">
            <wd-table-column prop="name" label="姓名" :width="120" />
            <wd-table-column prop="grade" label="分数" :width="80" />
          </wd-table>
        `
      })
    )
    await flush()
    const headers = wrapper.findAll('.wd-table__header-cell')
    expect((headers[0].element as HTMLElement).style.width).toBe('120px')
    expect((headers[1].element as HTMLElement).style.width).toBe('80px')
    expect((headers[1].element as HTMLElement).style.left).toBe('120px')
    const columns = wrapper.findAllComponents(WdTableColumn)
    const firstColumnCells = columns[0].findAll('.wd-table__cell')
    expect((firstColumnCells[0].element as HTMLElement).style.left).toBe('0px')
    expect((firstColumnCells[0].element as HTMLElement).style.width).toBe('120px')
    const secondColumnCells = columns[1].findAll('.wd-table__cell')
    expect((columns[1].element as HTMLElement).style.left).toBe('120px')
    expect((secondColumnCells[0].element as HTMLElement).style.left).toBe('0px')
  })

  it('边框、斑马纹、省略和隐藏表头按 props 生效', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" :border="false" :stripe="false" ellipsis :show-header="false" :height="200">
            <wd-table-column prop="name" label="姓名" />
          </wd-table>
        `
      })
    )
    await flush()
    expect(wrapper.find('.wd-table__header').exists()).toBe(false)
    expect((wrapper.find('.wd-table').element as HTMLElement).style.border).toBe('')
    const cells = wrapper.findAll('.wd-table__cell')
    expect(cells.some((cell) => cell.classes().includes('is-stripe'))).toBe(false)
    expect(cells[0].find('text').attributes('max-lines')).toBe('2')
  })

  it('空数据不产生单元格，也不抛错', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows: [] as typeof rows }),
        template: `
          <wd-table :data="rows" :height="200">
            <wd-table-column prop="name" label="姓名" />
          </wd-table>
        `
      })
    )
    await flush()
    expect(wrapper.findAll('.wd-table__cell')).toHaveLength(0)
    expect(wrapper.find('.wd-table__header').exists()).toBe(true)
  })
})

describe('Table 事件、索引与合并', () => {
  it('排序事件携带原始宽度并重置其他列方向，数据顺序不被组件改动', async () => {
    const data = ref(rows.map((row) => ({ ...row })))
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ data }),
        template: `
          <wd-table :data="data">
            <wd-table-column prop="name" label="姓名" width="50%" sortable />
            <wd-table-column prop="grade" label="分数" :width="100" sortable />
          </wd-table>
        `
      })
    )
    await flush()
    const table = wrapper.findComponent(WdTable)
    const buttons = wrapper.findAllComponents(WdSortButton)
    await buttons[0].trigger('click')
    await flush(2)
    expect(table.emitted('sort-method')?.at(-1)?.[0]).toEqual({
      prop: 'name',
      label: '姓名',
      width: '50%',
      sortable: true,
      align: 'left',
      sortDirection: 1,
      fixed: false
    })
    expect(buttons[1].props('modelValue')).toBe(0)
    expect(data.value.map((row) => row.name)).toEqual(['关羽', '刘备', '赵云'])

    await buttons[1].trigger('click')
    await flush(2)
    const column = wrapper.findAllComponents(WdTableColumn)[0]
    ;(column.vm as unknown as { sortDirection: number }).sortDirection = -1
    await nextTick()
    expect(buttons[0].props('modelValue')).toBe(-1)
    ;(column.vm as unknown as { sortDirection: number }).sortDirection = 0
    await nextTick()
    expect(buttons[0].props('modelValue')).toBe(0)
    expect(table.emitted('sort-method')?.at(-1)?.[0]).toMatchObject({ prop: 'grade', sortDirection: 1 })
  })

  it('行点击使用绝对行号，与列顺序无关', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows">
            <wd-table-column prop="name" label="姓名" />
            <wd-table-column prop="grade" label="分数" />
          </wd-table>
        `
      })
    )
    await flush()
    await wrapper.findAll('.wd-table__cell')[1].trigger('click')
    expect(wrapper.findComponent(WdTable).emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 1 }])
  })

  it('索引列支持布尔与对象配置，并参与 span-method 的绝对列下标', async () => {
    const calls: Array<{ rowIndex: number; columnIndex: number; prop: string }> = []
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({
          rows,
          span: ({ rowIndex, columnIndex, column }: any) => {
            calls.push({ rowIndex, columnIndex, prop: column.prop })
          }
        }),
        template: `
          <wd-table :data="rows" :index="{ label: '编号', width: 80, fixed: true, align: 'center' }" :span-method="span">
            <wd-table-column prop="name" label="姓名" />
            <wd-table-column prop="grade" label="分数" />
          </wd-table>
        `
      })
    )
    await flush()
    const headers = wrapper.findAll('.wd-table__header-cell')
    expect(headers).toHaveLength(3)
    expect(headers[0].text()).toBe('编号')
    expect((headers[0].element as HTMLElement).style.width).toBe('80px')
    expect(
      wrapper
        .findAll('.wd-table__cell')
        .slice(0, 3)
        .map((cell) => cell.text())
    ).toEqual(['1', '2', '3'])
    expect(calls.some((call) => call.rowIndex === 0 && call.columnIndex === 0)).toBe(true)
    expect(calls.some((call) => call.rowIndex === 0 && call.columnIndex === 1 && call.prop === 'name')).toBe(true)
    expect(calls.some((call) => call.rowIndex === 0 && call.columnIndex === 2 && call.prop === 'grade')).toBe(true)
  })

  it('跨列/跨行合并按像素宽度与高度定位，隐藏单元格不产生行点击', async () => {
    const data = [
      { name: 'A', grade: 1 },
      { name: 'B', grade: 2 },
      { name: 'C', grade: 3 },
      { name: 'D', grade: 4 }
    ]
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({
          data,
          span: ({ rowIndex, columnIndex }: any) => {
            if (rowIndex === 0 && columnIndex === 0) return { rowspan: 1, colspan: 2 }
            if (rowIndex === 0 && columnIndex === 1) return { rowspan: 0, colspan: 0 }
            if (rowIndex === 2 && columnIndex === 0) return { rowspan: 2, colspan: 1 }
            if (rowIndex === 3 && columnIndex === 0) return { rowspan: 0, colspan: 0 }
          }
        }),
        template: `
          <wd-table :data="data" :span-method="span">
            <wd-table-column prop="name" label="姓名" :width="100" />
            <wd-table-column prop="grade" label="分数" :width="100" />
          </wd-table>
        `
      })
    )
    await flush()
    const columns = wrapper.findAllComponents(WdTableColumn)
    const first = columns[0].findAll('.wd-table__cell')
    expect(first).toHaveLength(3)
    expect((first[0].element as HTMLElement).style.width).toBe('200px')
    expect((first[0].element as HTMLElement).style.height).toBe('44px')
    expect((first[2].element as HTMLElement).style.height).toBe('88px')
    expect(first[2].classes()).toContain('is-last-row')
    const second = columns[1].findAll('.wd-table__cell')
    expect(second).toHaveLength(3)
    await first[2].trigger('click')
    expect(wrapper.findComponent(WdTable).emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 2 }])
  })
})

describe('Table 固定列、宽度与动态列', () => {
  it.skipIf(!native)('初始零偏移不重复写原生样式，横滑后更新与归零仍同步', async () => {
    const writeStyle = vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty')
    const width = ref(100)
    try {
      const wrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows, width }),
          template: `<wd-table :data="rows"><wd-table-column prop="name" :width="width" fixed />
            <wd-table-column prop="grade" :width="300" /></wd-table>`
        })
      )
      await flush()
      // jsdom 解析模板 cssText 时会携带第三个 priority 参数；这里只统计直接同步写入。
      expect(writeStyle.mock.calls.filter((args) => args[0] === 'transform' && args.length === 2)).toHaveLength(0)
      const scroll = wrapper.find('.wd-table__hscroll').element
      const fixedColumn = () => wrapper.find('.wd-table-column').element as HTMLElement
      const fixedHeader = () => wrapper.find('.wd-table__header-cell').element as HTMLElement
      scrolled(scroll, { scrollLeft: 60 })
      await flush()
      expect(fixedColumn().style.transform).toBe('translateX(60px)')
      expect(fixedHeader().style.transform).toBe('translateX(60px)')
      width.value = 120
      await flush()
      expect(fixedColumn().style.transform).toBe('translateX(60px)')
      expect(fixedHeader().style.transform).toBe('translateX(60px)')
      scrolled(scroll, { scrollLeft: 0 })
      await flush()
      expect(fixedColumn().style.transform).toBe('translateX(0px)')
      expect(fixedHeader().style.transform).toBe('translateX(0px)')
      wrapper.unmount()
    } finally {
      writeStyle.mockRestore()
    }
  })

  it('横向滚动后固定列按 scrollLeft 抵消并显示最后固定列阴影', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" :height="200">
            <wd-table-column prop="name" label="姓名" :width="100" fixed />
            <wd-table-column prop="grade" label="分数" :width="200" fixed />
            <wd-table-column prop="name" label="说明" :width="100" />
          </wd-table>
        `
      })
    )
    await flush()
    scrolled(wrapper.find('.wd-table__hscroll').element, { scrollLeft: 60 })
    await flush()
    const headers = wrapper.findAll('.wd-table__header-cell')
    expect((headers[0].element as HTMLElement).style.left).toBe('0px')
    expect((headers[1].element as HTMLElement).style.left).toBe('100px')
    expect((headers[0].element as HTMLElement).style.transform).toBe('translateX(60px)')
    expect((headers[1].element as HTMLElement).style.transform).toBe('translateX(60px)')
    expect((headers[2].element as HTMLElement).style.transform).toBe('translateX(0px)')
    expect((headers[2].element as HTMLElement).style.left).toBe('300px')
    expect(headers[1].findAll('.wd-table__cell-shadow')).toHaveLength(1)
    const columns = wrapper.findAllComponents(WdTableColumn)
    expect((columns[0].element as HTMLElement).style.left).toBe('0px')
    expect((columns[0].element as HTMLElement).style.zIndex).toBe('2')
    expect((columns[0].element as HTMLElement).style.transform).toBe('translateX(60px)')
    expect((columns[0].find('.wd-table__cell').element as HTMLElement).style.left).toBe('0px')
    expect((columns[2].element as HTMLElement).style.left).toBe('300px')
    expect((columns[2].element as HTMLElement).style.transform).toBe('translateX(0px)')
    expect((columns[2].find('.wd-table__cell').element as HTMLElement).style.left).toBe('0px')
    expect(columns[1].find('.wd-table__cell-shadow').exists()).toBe(true)
  })

  it('表头与表体共用横向容器，连续横滑不重算行跨度、不回写滚动位置', async () => {
    const spanMethod = vi.fn(() => ({ rowspan: 1, colspan: 1 }))
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows, spanMethod }),
        template: `
        <wd-table :data="rows" :height="120" :span-method="spanMethod">
          <wd-table-column prop="name" label="姓名" :width="100" fixed />
          <wd-table-column prop="grade" label="分数" :width="500" />
        </wd-table>`
      })
    )
    await flush()
    const horizontal = wrapper.find('.wd-table__hscroll')
    expect(wrapper.findAll('[direction="horizontal"]')).toHaveLength(1)
    expect(horizontal.find('.wd-table__header-scroll').exists()).toBe(true)
    expect(horizontal.find('.wd-table__vscroll').exists()).toBe(true)
    expect(horizontal.attributes('scroll-left')).toBeUndefined()
    expect((horizontal.element as HTMLElement).style.height).toBe('120px')
    const columns = wrapper.findAllComponents(WdTableColumn)
    expect((columns[0].element as HTMLElement).style.width).toBe('100px')
    expect((columns[0].element as HTMLElement).style.pointerEvents).toBe(native ? 'auto' : 'none')
    const beforeStyle = columns[0].find('.wd-table__cell').attributes('style')
    spanMethod.mockClear()
    for (const scrollLeft of [40, 90, 160, 30, 0]) {
      scrolled(horizontal.element, { scrollLeft })
      if (native) {
        // App 必须在 scroll 回调返回前更新表头和表体，不能等 Vue 下一次渲染。
        expect((columns[0].element as HTMLElement).style.transform).toBe(`translateX(${scrollLeft}px)`)
        expect((wrapper.find('.wd-table__header-cell').element as HTMLElement).style.transform).toBe(`translateX(${scrollLeft}px)`)
      }
      await nextTick()
      expect((columns[0].element as HTMLElement).style.transform).toBe(`translateX(${scrollLeft}px)`)
      expect((wrapper.find('.wd-table__header-cell').element as HTMLElement).style.transform).toBe(
        (columns[0].element as HTMLElement).style.transform
      )
      expect(columns[0].find('.wd-table__cell').attributes('style')).toBe(beforeStyle)
      expect(horizontal.attributes('scroll-left')).toBeUndefined()
    }
    expect(spanMethod).not.toHaveBeenCalled()
    expect(columns[0].find('.wd-table__cell-shadow').exists()).toBe(false)
    await columns[0].findAll('.wd-table__cell')[1].trigger('click')
    expect(wrapper.findComponent(WdTable).emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 1 }])
  })

  it('滚动后重排或切换固定列，表头与表体保持当前补偿位置', async () => {
    const fixed = ref(true)
    const width = ref(100)
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows, fixed, width }),
        template: `<wd-table :data="rows" :height="120">
        <wd-table-column prop="name" label="姓名" :width="width" :fixed="fixed" />
        <wd-table-column prop="grade" label="分数" :width="500" />
      </wd-table>`
      })
    )
    await flush()
    scrolled(wrapper.find('.wd-table__hscroll').element, { scrollLeft: 80 })
    // 列顺序查询会在横滑结束后延迟 120ms，等待真实的滚动静止窗口。
    await new Promise((resolve) => setTimeout(resolve, 140))
    await flush()
    for (const value of [false, true]) {
      fixed.value = value
      width.value += 10
      await flush()
      const expected = `translateX(${value ? 80 : 0}px)`
      expect((wrapper.findComponent(WdTableColumn).element as HTMLElement).style.transform).toBe(expected)
      expect((wrapper.find('.wd-table__header-cell').element as HTMLElement).style.transform).toBe(expected)
    }
  })

  it('动态宽度更新表头、单元格和后续列偏移', async () => {
    const widths = ref([100, 100])
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows, widths }),
        template: `
          <wd-table :data="rows">
            <wd-table-column prop="name" label="姓名" :width="widths[0]" />
            <wd-table-column prop="grade" label="分数" :width="widths[1]" />
          </wd-table>
        `
      })
    )
    await flush()
    widths.value = [150, 100]
    await flush()
    const headers = wrapper.findAll('.wd-table__header-cell')
    expect((headers[0].element as HTMLElement).style.width).toBe('150px')
    expect((headers[1].element as HTMLElement).style.left).toBe('150px')
  })

  it('动态插入/移除列后表头、表体和合并列索引同步', async () => {
    const columns = ref([
      { id: 'name', prop: 'name', label: '姓名', width: 100 },
      { id: 'grade', prop: 'grade', label: '分数', width: 100 }
    ])
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows, columns }),
        template: `
          <wd-table :data="rows">
            <wd-table-column v-for="column in columns" :key="column.id" :prop="column.prop" :label="column.label" :width="column.width" />
          </wd-table>
        `
      })
    )
    await flush()
    expect(wrapper.findAll('.wd-table__header-cell').map((cell) => cell.text())).toEqual(['姓名', '分数'])
    columns.value = [
      { id: 'name', prop: 'name', label: '姓名', width: 100 },
      { id: 'grade', prop: 'grade', label: '分数', width: 100 },
      { id: 'extra', prop: 'name', label: '附加', width: 60 }
    ]
    await flush()
    expect(wrapper.findAll('.wd-table__header-cell').map((cell) => cell.text())).toEqual(['姓名', '分数', '附加'])
    expect(wrapper.findAll('.wd-table__cell')).toHaveLength(9)
    columns.value = columns.value.slice(1)
    await flush()
    expect(wrapper.findAll('.wd-table__header-cell').map((cell) => cell.text())).toEqual(['分数', '附加'])
    expect(wrapper.findAll('.wd-table__cell')[0].text()).toBe('66')
  })

  it.skipIf(platform !== 'h5')('Web VNode 顺序跟随纯 key 重排', async () => {
    const columns = ref([
      { id: 'name', prop: 'name', label: '姓名', width: 100 },
      { id: 'grade', prop: 'grade', label: '分数', width: 100 }
    ])
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows, columns }),
        template: `
          <wd-table :data="rows">
            <wd-table-column v-for="column in columns" :key="column.id" :prop="column.prop" :label="column.label" :width="column.width" />
          </wd-table>
        `
      })
    )
    await flush()
    columns.value = [columns.value[1], columns.value[0]]
    await nextTick()
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 300))
    await flush()
    await new Promise((resolve) => setTimeout(resolve, 50))
    await flush()
    expect(wrapper.findAll('.wd-table__header-cell').map((cell) => cell.text())).toEqual(['分数', '姓名'])
  })

  it('重复 prop 的两列读取同一数据，但固定列身份按实例区分', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" :height="200">
            <wd-table-column prop="name" label="姓名" :width="100" fixed />
            <wd-table-column prop="name" label="姓名副本" :width="100" fixed />
            <wd-table-column prop="grade" label="分数" :width="100" />
          </wd-table>
        `
      })
    )
    await flush()
    scrolled(wrapper.find('.wd-table__hscroll').element, { scrollLeft: 40 })
    await flush()
    const columns = wrapper.findAllComponents(WdTableColumn)
    expect(columns[0].findAll('.wd-table__cell-shadow')).toHaveLength(0)
    expect(columns[1].findAll('.wd-table__cell-shadow')).toHaveLength(3)
    expect(columns[0].text()).toContain('关羽')
    expect(columns[1].text()).toContain('关羽')
  })

  it('嵌套表格的就近注册互不串列，外层顺序不吸收内层列', async () => {
    const outerRows = [{ name: 'outer' }]
    const innerRows = [{ value: 'inner' }]
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ outerRows, innerRows }),
        template: `
          <wd-table :data="outerRows" :height="200">
            <wd-table-column prop="name" label="外">
              <template #value="{ row }">
                <wd-table :data="innerRows" :height="120">
                  <wd-table-column prop="value" label="内" sortable />
                </wd-table>
                <text>{{ row.name }}</text>
              </template>
            </wd-table-column>
          </wd-table>
        `
      })
    )
    await flush()
    const tables = wrapper.findAllComponents(WdTable)
    expect(tables).toHaveLength(2)
    const outerHeaders = tables[0].find('.wd-table__header-scroll').findAll('.wd-table__header-cell')
    expect(outerHeaders).toHaveLength(1)
    expect(outerHeaders[0].text()).toBe('外')
    expect(tables[1].findAll('.wd-table__header-cell')[0].text()).toContain('内')
    await tables[1].findAllComponents(WdSortButton)[0].trigger('click')
    await flush(2)
    expect(tables[1].findAllComponents(WdSortButton)[0].props('modelValue')).toBe(1)
    expect(tables[0].find('.wd-table__header-scroll').findAllComponents(WdSortButton)).toHaveLength(0)
  })

  it('多个表格实例的排序、固定偏移和行点击互不影响', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <view>
            <wd-table class="first" :data="rows">
              <wd-table-column prop="name" label="姓名" sortable />
            </wd-table>
            <wd-table class="second" :data="rows">
              <wd-table-column prop="grade" label="分数" sortable fixed />
            </wd-table>
          </view>
        `
      })
    )
    await flush()
    const tables = wrapper.findAllComponents(WdTable)
    const firstButtons = tables[0].findAllComponents(WdSortButton)
    const secondButtons = tables[1].findAllComponents(WdSortButton)
    await firstButtons[0].trigger('click')
    await flush(2)
    expect(firstButtons[0].props('modelValue')).toBe(1)
    expect(secondButtons[0].props('modelValue')).toBe(0)
    await tables[1].findAll('.wd-table__cell')[1].trigger('click')
    expect(tables[1].emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 1 }])
    expect(tables[0].emitted('row-click')).toBeFalsy()
  })
})

describe('Table 右侧固定列 (#229) 与空数据状态 (#90)', () => {
  it('多个右侧固定列与左右同时固定按 maxScrollLeft 补偿，左右阴影随边界显隐且横滑不重算合并', async () => {
    const spanMethod = vi.fn(() => ({ rowspan: 1, colspan: 1 }))
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows, spanMethod }),
        template: `
          <wd-table :data="rows" :height="200" :span-method="spanMethod">
            <wd-table-column prop="name" label="姓名" :width="100" fixed="left" />
            <wd-table-column prop="name" label="说明" :width="275" />
            <wd-table-column prop="grade" label="分数" :width="80" fixed="right" sortable />
            <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
          </wd-table>
        `
      })
    )
    await flush()
    // 默认 viewportWidth = 375，总宽 = 555 -> maxScrollLeft = 180
    const headers = () => wrapper.findAll('.wd-table__header-cell')
    const columns = () => wrapper.findAllComponents(WdTableColumn)
    const horizontal = wrapper.find('.wd-table__hscroll').element

    // 初始位置 scrollLeft = 0：左固定 0px 无左阴影；右固定 -180px 且第一个右固定列显示右阴影
    expect((headers()[0].element as HTMLElement).style.transform).toBe('translateX(0px)')
    expect((headers()[2].element as HTMLElement).style.transform).toBe('translateX(-180px)')
    expect((headers()[3].element as HTMLElement).style.transform).toBe('translateX(-180px)')
    expect((headers()[2].element as HTMLElement).style.zIndex).toBe('2')
    expect((headers()[3].element as HTMLElement).style.zIndex).toBe('2')
    expect(headers()[0].findAll('.wd-table__cell-shadow')).toHaveLength(0)
    expect(headers()[2].findAll('.wd-table__cell-shadow--right')).toHaveLength(1)
    expect(headers()[3].findAll('.wd-table__cell-shadow--right')).toHaveLength(0)
    expect((columns()[2].element as HTMLElement).style.transform).toBe('translateX(-180px)')
    expect((columns()[3].element as HTMLElement).style.transform).toBe('translateX(-180px)')
    expect(columns()[2].findAll('.wd-table__cell-shadow--right')).toHaveLength(rows.length)
    expect(columns()[3].findAll('.wd-table__cell-shadow--right')).toHaveLength(0)

    spanMethod.mockClear()

    // 滚动到中间 scrollLeft = 80：左固定 +80px 显示左阴影；右固定 -100px 保持右阴影
    scrolled(horizontal, { scrollLeft: 80 })
    if (native) {
      expect((columns()[0].element as HTMLElement).style.transform).toBe('translateX(80px)')
      expect((columns()[2].element as HTMLElement).style.transform).toBe('translateX(-100px)')
      expect((headers()[2].element as HTMLElement).style.transform).toBe('translateX(-100px)')
    }
    await flush(1)
    expect((headers()[0].element as HTMLElement).style.transform).toBe('translateX(80px)')
    expect((headers()[2].element as HTMLElement).style.transform).toBe('translateX(-100px)')
    expect((headers()[3].element as HTMLElement).style.transform).toBe('translateX(-100px)')
    expect(headers()[0].findAll('.wd-table__cell-shadow--header')).toHaveLength(1)
    expect(headers()[2].findAll('.wd-table__cell-shadow--right')).toHaveLength(1)

    // 滚动到右边界 scrollLeft = 180：左固定 +180px 显示左阴影；右固定 0px 隐藏右阴影
    scrolled(horizontal, { scrollLeft: 180 })
    await flush(1)
    expect((headers()[0].element as HTMLElement).style.transform).toBe('translateX(180px)')
    expect((headers()[2].element as HTMLElement).style.transform).toBe('translateX(0px)')
    expect((headers()[3].element as HTMLElement).style.transform).toBe('translateX(0px)')
    expect((columns()[2].element as HTMLElement).style.transform).toBe('translateX(0px)')
    expect(headers()[2].findAll('.wd-table__cell-shadow--right')).toHaveLength(0)
    expect(columns()[2].findAll('.wd-table__cell-shadow--right')).toHaveLength(0)

    // 横滑全程不重算 spanMethod
    expect(spanMethod).not.toHaveBeenCalled()

    // 排序事件保留 fixed="right"
    await wrapper.findAllComponents(WdSortButton)[0].trigger('click')
    await flush(2)
    expect(wrapper.findComponent(WdTable).emitted('sort-method')?.at(-1)?.[0]).toMatchObject({
      prop: 'grade',
      fixed: 'right',
      sortDirection: 1
    })
  })

  it('内容总宽未超出可视宽度时右侧固定列零偏移且不显示右侧阴影', async () => {
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ rows }),
        template: `
          <wd-table :data="rows" :height="200">
            <wd-table-column prop="name" label="姓名" :width="100" />
            <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
          </wd-table>
        `
      })
    )
    await flush()
    const headers = wrapper.findAll('.wd-table__header-cell')
    expect((headers[1].element as HTMLElement).style.transform).toBe('translateX(0px)')
    expect(headers[1].findAll('.wd-table__cell-shadow--right')).toHaveLength(0)
  })

  it('右侧固定列与虚拟滚动和纵向合并兼容', async () => {
    const data = Array.from({ length: 40 }, (_, i) => ({ name: `row-${i}`, grade: i }))
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({
          data,
          span: ({ rowIndex, columnIndex }: any) => {
            if (rowIndex === 0 && columnIndex === 1) return { rowspan: 2, colspan: 1 }
            if (rowIndex === 1 && columnIndex === 1) return { rowspan: 0, colspan: 0 }
          }
        }),
        template: `
          <wd-table :data="data" :height="200" virtual :row-height="50" :buffer="0" :span-method="span">
            <wd-table-column prop="name" label="姓名" :width="350" />
            <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
          </wd-table>
        `
      })
    )
    await flush()
    const rightColumn = wrapper.findAllComponents(WdTableColumn)[1]
    expect((rightColumn.element as HTMLElement).style.transform).toBe('translateX(-75px)')
    const firstCell = rightColumn.find('.wd-table__cell').element as HTMLElement
    expect(firstCell.style.height).toBe('100px')
  })

  it('空数据默认展示国际化“暂无数据”，支持 empty-text、#empty 插槽与 show-empty=false', async () => {
    const data = ref<typeof rows>([])
    const emptyText = ref('')
    const showEmpty = ref(true)
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ data, emptyText, showEmpty }),
        template: `
          <wd-table :data="data" :empty-text="emptyText" :show-empty="showEmpty" :height="200">
            <wd-table-column prop="name" label="姓名" :width="100" />
            <wd-table-column prop="grade" label="分数" :width="100" />
          </wd-table>
        `
      })
    )
    await flush()
    expect(wrapper.find('.wd-table__header').exists()).toBe(true)
    expect(wrapper.find('.wd-table__empty').exists()).toBe(true)
    expect(wrapper.find('.wd-table__empty-text').text()).toBe('暂无数据')

    emptyText.value = '没有记录'
    await flush(1)
    expect(wrapper.find('.wd-table__empty-text').text()).toBe('没有记录')

    showEmpty.value = false
    await flush(1)
    expect(wrapper.find('.wd-table__empty').exists()).toBe(false)

    showEmpty.value = true
    data.value = rows
    await flush()
    expect(wrapper.find('.wd-table__empty').exists()).toBe(false)
    expect(wrapper.findAll('.wd-table__cell')).toHaveLength(6)

    const slotWrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ data: [] as typeof rows }),
        template: `
          <wd-table :data="data">
            <wd-table-column prop="name" label="姓名" :width="100" />
            <template #empty>
              <text class="custom-x-empty">自定义空态插槽</text>
            </template>
          </wd-table>
        `
      })
    )
    await flush()
    expect(slotWrapper.find('.custom-x-empty').exists()).toBe(true)
    expect(slotWrapper.find('.custom-x-empty').text()).toBe('自定义空态插槽')
    expect(slotWrapper.find('.wd-table__empty-text').exists()).toBe(false)
  })

  it('空数据配合百分比高度（如 height="100%"）不会产生 400px 空白表体占位', async () => {
    const fixedHeader = ref(true)
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ fixedHeader }),
        template: `
          <wd-table :data="[]" height="100%" :fixed-header="fixedHeader">
            <wd-table-column prop="name" label="姓名" width="50%" />
            <wd-table-column prop="grade" label="分数" width="50%" />
          </wd-table>
        `
      })
    )
    await flush()
    const vscroll = wrapper.find('.wd-table__vscroll').element as HTMLElement
    const hscroll = wrapper.find('.wd-table__hscroll').element as HTMLElement
    expect(vscroll.style.height).toBe('0px')
    expect(hscroll.style.height).toBe('44px')
    expect(wrapper.find('.wd-table__empty').exists()).toBe(true)

    fixedHeader.value = false
    await flush(1)
    expect(vscroll.style.height).toBe('44px')
    expect(hscroll.style.height).toBe('44px')
  })

  it('customStyle 宽度或父容器尺寸变化后，重测 viewportWidth 并更新右固定列偏移', async () => {
    let measuredWidth = 300
    const resizeCallbacks: Array<(entries: Array<{ contentRect: { width: number } }>) => void> = []
    class MockResizeObserver {
      constructor(cb: (entries: Array<{ contentRect: { width: number } }>) => void) {
        resizeCallbacks.push(cb)
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver)
    vi.stubGlobal('uni', {
      createSelectorQuery: () => {
        let selector = ''
        let callback: ((rect: any) => void) | undefined
        const query = {
          in: () => query,
          select: (value: string) => {
            selector = value
            return query
          },
          selectAll: (value: string) => {
            selector = value
            return query
          },
          boundingClientRect: (cb: (rect: any) => void) => {
            callback = cb
            return query
          },
          exec: () => {
            if (selector === '.wd-table__hscroll') {
              callback?.({ width: measuredWidth })
            } else {
              callback?.([])
            }
          }
        }
        return query
      }
    })

    try {
      const customStyle = ref('width: 300px;')
      const wrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows, customStyle }),
          template: `
            <wd-table :data="rows" :height="200" :custom-style="customStyle">
              <wd-table-column prop="name" label="说明" :width="500" />
              <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
            </wd-table>
          `
        })
      )
      await flush()
      const rightHeader = () => wrapper.findAll('.wd-table__header-cell')[1].element as HTMLElement
      const rightCol = () => wrapper.findAllComponents(WdTableColumn)[1].element as HTMLElement
      if (native) {
        const hscroll = wrapper.find('.wd-table__hscroll').element as any
        hscroll.getBoundingClientRect = () => ({ width: measuredWidth })
      }
      // 初始宽 300、总宽 600 -> maxScrollLeft = 300 -> translateX(-300px)
      expect(rightHeader().style.transform).toBe('translateX(-300px)')
      expect(rightCol().style.transform).toBe('translateX(-300px)')

      // 修改 customStyle 缩小容器到 200px -> maxScrollLeft = 400 -> translateX(-400px)
      measuredWidth = 200
      customStyle.value = 'width: 200px;'
      await flush()
      expect(rightHeader().style.transform).toBe('translateX(-400px)')
      expect(rightCol().style.transform).toBe('translateX(-400px)')

      // Web 端父容器尺寸变化（无 prop 变更）通过 ResizeObserver 实时重测到 250px -> translateX(-350px)
      if (platform === 'h5') {
        measuredWidth = 250
        resizeCallbacks.forEach((cb) => cb([{ contentRect: { width: 250 } }]))
        await flush(1)
        expect(rightHeader().style.transform).toBe('translateX(-350px)')
        expect(rightCol().style.transform).toBe('translateX(-350px)')
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('空数据设置固定 height 时将表头与空态纳入总高度预算，空态仍在横向滚动区外且支持纵向滚动', async () => {
    const height = ref<number | string>(100)
    const wrapper = mountTable(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ height }),
        template: `
          <wd-table :data="[]" :height="height" :border="true">
            <wd-table-column prop="name" label="姓名" :width="260" />
            <wd-table-column prop="grade" label="分数" :width="260" fixed="right" />
            <template #empty>
              <view class="tall-x-empty" style="height: 300px;">超高空态</view>
            </template>
          </wd-table>
        `
      })
    )
    await flush()
    const root = wrapper.find('.wd-table').element as HTMLElement
    // 空态必须仍在 .wd-table__hscroll 外部，避免随横向表头滚动
    expect(wrapper.find('.wd-table__hscroll .wd-table__empty').exists()).toBe(false)
    expect(wrapper.find('.wd-table__empty').exists()).toBe(true)
    expect(wrapper.find('.wd-table__empty-scroll .wd-table__empty .tall-x-empty').exists()).toBe(true)
    // 总高度受 100px 预算限制，空态滚动视口按剩余高度（100 - 44 header - 2 border = 54px）约束
    expect(root.style.maxHeight).toBe('100px')
    const emptyScroll = wrapper.find('.wd-table__empty-scroll')
    expect(emptyScroll.exists()).toBe(true)
    expect((emptyScroll.element as HTMLElement).style.maxHeight).toBe('54px')

    // 百分比高度（height="100%"）配合超高空态保持总高约束且表头高度不塌陷
    height.value = '100%'
    await flush(1)
    expect(root.style.maxHeight).toBe('100%')
    expect((wrapper.find('.wd-table__hscroll').element as HTMLElement).style.height).toBe('44px')
    expect(wrapper.find('.wd-table__empty-scroll').exists()).toBe(true)
  })

  it('卸载后取消延迟视口测量与回退定时器，且 onResize 与 ResizeObserver 迟到回调不再触发查询', async () => {
    vi.useFakeTimers()
    let selectorQueryCalls = 0
    let resizeCreated = 0
    let resizeDisconnected = 0
    let mutationCreated = 0
    let mutationDisconnected = 0
    const resizeCallbacks: Array<(entries: Array<{ contentRect: { width: number } }>) => void> = []
    const getWindowInfo = vi.fn(() => ({ windowWidth: 375 }))

    class SpyResizeObserver {
      constructor(cb: (entries: Array<{ contentRect: { width: number } }>) => void) {
        resizeCreated += 1
        resizeCallbacks.push(cb)
      }
      observe() {}
      disconnect() {
        resizeDisconnected += 1
      }
    }
    class SpyMutationObserver {
      constructor(_cb: () => void) {
        mutationCreated += 1
      }
      observe() {}
      disconnect() {
        mutationDisconnected += 1
      }
    }

    vi.stubGlobal('ResizeObserver', SpyResizeObserver)
    vi.stubGlobal('MutationObserver', SpyMutationObserver)
    vi.stubGlobal('uni', {
      getWindowInfo,
      createSelectorQuery: () => {
        selectorQueryCalls += 1
        let isCellMeasure = false
        let fieldsCb: ((result: unknown) => void) | undefined
        const query = {
          in: () => query,
          select: () => {
            isCellMeasure = false
            return query
          },
          selectAll: (sel: string) => {
            isCellMeasure = sel === '.wd-table__cell-content'
            return query
          },
          fields: (_opts: unknown, cb: (result: unknown) => void) => {
            fieldsCb = cb
            return query
          },
          boundingClientRect: () => query,
          exec: () => {
            if (isCellMeasure) {
              // 仅隔离非 PR #278 范围的列测高查询；保留 .wd-table__hscroll 异步挂起以验证视口回退定时器清理
              fieldsCb?.([])
            }
          }
        }
        return query
      }
    })

    const flushTicks = async (count = 6) => {
      for (let i = 0; i < count; i += 1) {
        await nextTick()
      }
    }

    try {
      // 1. 同栈快速 mount -> unmount：观察器成对断开，无残留 500ms 视口回退定时器
      const fastWrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows }),
          template: `
            <wd-table :data="rows" :height="200">
              <wd-table-column prop="name" label="说明" :width="500" />
              <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
            </wd-table>
          `
        })
      )
      fastWrapper.unmount()
      if (platform === 'h5') {
        expect(resizeDisconnected).toBe(resizeCreated)
        expect(mutationDisconnected).toBe(mutationCreated)
      }
      getWindowInfo.mockClear()
      expect(vi.getTimerCount()).toBe(0)
      vi.advanceTimersByTime(600)
      await flushTicks()
      expect(getWindowInfo).not.toHaveBeenCalled()

      // 2. watch -> nextTick(measureViewport) 竞态：卸载前变更 customStyle，卸载后不得再发起查询或启动定时器
      const customStyle = ref('width: 300px;')
      const raceWrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows, customStyle }),
          template: `
            <wd-table :data="rows" :height="200" :custom-style="customStyle">
              <wd-table-column prop="name" label="说明" :width="500" />
              <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
            </wd-table>
          `
        })
      )
      await flushTicks()
      selectorQueryCalls = 0
      getWindowInfo.mockClear()
      customStyle.value = 'width: 200px;'
      await nextTick()
      expect(selectorQueryCalls).toBe(0)
      raceWrapper.unmount()
      await flushTicks()
      vi.advanceTimersByTime(600)
      await flushTicks()
      expect(selectorQueryCalls).toBe(0)
      expect(vi.getTimerCount()).toBe(0)
      expect(getWindowInfo).not.toHaveBeenCalled()

      // 3. 卸载后触发 onResize 与 ResizeObserver 迟到回调：不得再调用 createSelectorQuery 或启动定时器
      selectorQueryCalls = 0
      getWindowInfo.mockClear()
      pageResizeCallbacks.forEach((cb) => cb())
      resizeCallbacks.forEach((cb) => {
        cb([{ contentRect: { width: 0 } }])
        cb([{ contentRect: { width: 240 } }])
      })
      await flushTicks()
      expect(selectorQueryCalls).toBe(0)
      expect(vi.getTimerCount()).toBe(0)
      expect(getWindowInfo).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })

  it('正常挂载清理、重复挂载、隐藏到显示恢复及滚动与事件语义保持完整', async () => {
    let measuredWidth = 0
    let resizeCreated = 0
    let resizeDisconnected = 0
    let mutationCreated = 0
    let mutationDisconnected = 0
    const resizeCallbacks: Array<(entries: Array<{ contentRect: { width: number } }>) => void> = []

    class SpyResizeObserver {
      constructor(cb: (entries: Array<{ contentRect: { width: number } }>) => void) {
        resizeCreated += 1
        resizeCallbacks.push(cb)
      }
      observe() {}
      disconnect() {
        resizeDisconnected += 1
      }
    }
    class SpyMutationObserver {
      constructor(_cb: () => void) {
        mutationCreated += 1
      }
      observe() {}
      disconnect() {
        mutationDisconnected += 1
      }
    }

    vi.stubGlobal('ResizeObserver', SpyResizeObserver)
    vi.stubGlobal('MutationObserver', SpyMutationObserver)
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: 375 }),
      createSelectorQuery: () => {
        let selector = ''
        let callback: ((rect: any) => void) | undefined
        const query = {
          in: () => query,
          select: (value: string) => {
            selector = value
            return query
          },
          selectAll: (value: string) => {
            selector = value
            return query
          },
          fields: () => query,
          boundingClientRect: (cb: (rect: any) => void) => {
            callback = cb
            return query
          },
          exec: () => {
            if (selector === '.wd-table__hscroll') {
              callback?.({ width: measuredWidth })
            } else {
              callback?.([])
            }
          }
        }
        return query
      }
    })

    const tableTemplate = `
      <wd-table :data="rows" :height="200">
        <wd-table-column prop="name" label="说明" :width="500" sortable />
        <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
      </wd-table>
    `

    try {
      // 第一次挂载（隐藏状态：measuredWidth = 0）
      const wrapper1 = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows }),
          template: tableTemplate
        })
      )
      await flush()
      if (platform === 'h5') {
        expect(resizeCreated).toBe(1)
        expect(mutationCreated).toBe(1)
      }

      // 隐藏 -> 显示恢复（measuredWidth = 250，总宽 600 -> maxScrollLeft = 350）
      measuredWidth = 250
      if (native) {
        const hscroll = wrapper1.find('.wd-table__hscroll').element as any
        hscroll.getBoundingClientRect = () => ({ width: measuredWidth })
      }
      if (platform === 'h5') {
        resizeCallbacks.forEach((cb) => cb([{ contentRect: { width: 250 } }]))
      } else {
        pageShowCallbacks.forEach((cb) => cb())
      }
      await flush(2)

      const rightHeader1 = () => wrapper1.findAll('.wd-table__header-cell')[1].element as HTMLElement
      const rightCol1 = () => wrapper1.findAllComponents(WdTableColumn)[1].element as HTMLElement
      expect(rightHeader1().style.transform).toBe('translateX(-350px)')
      expect(rightCol1().style.transform).toBe('translateX(-350px)')

      // 滚动与阴影语义：中段显示右阴影，抵达右边界隐藏右阴影
      const hscroll1 = wrapper1.get('.wd-table__hscroll').element
      scrolled(hscroll1, { scrollLeft: 100 })
      await flush(1)
      expect(wrapper1.findAll('.wd-table__header-cell')[1].find('.wd-table__cell-shadow--right').exists()).toBe(true)
      scrolled(hscroll1, { scrollLeft: 350 })
      await flush(1)
      expect(wrapper1.findAll('.wd-table__header-cell')[1].find('.wd-table__cell-shadow--right').exists()).toBe(false)

      // 事件语义：row-click 与 sort-method 保持正常
      const table1 = wrapper1.findComponent(WdTable)
      await wrapper1.findAll('.wd-table__cell')[0].trigger('click')
      expect(table1.emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 0 }])
      await wrapper1.findComponent(WdSortButton).trigger('click')
      await flush(1)
      expect(table1.emitted('sort-method')?.at(-1)?.[0]).toMatchObject({
        prop: 'name',
        label: '说明',
        sortable: true,
        sortDirection: 1
      })

      wrapper1.unmount()
      if (platform === 'h5') {
        expect(resizeDisconnected).toBe(1)
        expect(mutationDisconnected).toBe(1)
      }

      // 第二次重复挂载（measuredWidth = 300 -> maxScrollLeft = 300）
      measuredWidth = 300
      const wrapper2 = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows }),
          template: tableTemplate
        })
      )
      await flush()
      if (native) {
        const hscroll = wrapper2.find('.wd-table__hscroll').element as any
        hscroll.getBoundingClientRect = () => ({ width: measuredWidth })
        pageShowCallbacks.forEach((cb) => cb())
        await flush(1)
      }
      if (platform === 'h5') {
        expect(resizeCreated).toBe(2)
        expect(mutationCreated).toBe(2)
      }
      const rightHeader2 = () => wrapper2.findAll('.wd-table__header-cell')[1].element as HTMLElement
      const rightCol2 = () => wrapper2.findAllComponents(WdTableColumn)[1].element as HTMLElement
      expect(rightHeader2().style.transform).toBe('translateX(-300px)')
      expect(rightCol2().style.transform).toBe('translateX(-300px)')

      wrapper2.unmount()
      if (platform === 'h5') {
        expect(resizeDisconnected).toBe(2)
        expect(mutationDisconnected).toBe(2)
      }
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it.skipIf(platform !== 'h5')('ResizeObserver 接受有效宽度后立即失效旧视口查询与 500ms 回退定时器，避免迟到结果覆盖最新宽度', async () => {
    vi.useFakeTimers()
    let resizeCreated = 0
    let resizeDisconnected = 0
    const resizeCallbacks: Array<(entries: Array<{ contentRect: { width: number } }>) => void> = []
    const pendingViewportCallbacks: Array<(rect: { width: number }) => void> = []

    class SpyResizeObserver {
      constructor(cb: (entries: Array<{ contentRect: { width: number } }>) => void) {
        resizeCreated += 1
        resizeCallbacks.push(cb)
      }
      observe() {}
      disconnect() {
        resizeDisconnected += 1
      }
    }

    vi.stubGlobal('ResizeObserver', SpyResizeObserver)
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: 375 }),
      createSelectorQuery: () => {
        let isCellMeasure = false
        let fieldsCb: ((result: unknown) => void) | undefined
        let rectCb: ((rect: { width: number }) => void) | undefined
        const query = {
          in: () => query,
          select: () => {
            isCellMeasure = false
            return query
          },
          selectAll: (sel: string) => {
            isCellMeasure = sel === '.wd-table__cell-content'
            return query
          },
          fields: (_opts: unknown, cb: (result: unknown) => void) => {
            fieldsCb = cb
            return query
          },
          boundingClientRect: (cb: (rect: { width: number }) => void) => {
            rectCb = cb
            return query
          },
          exec: () => {
            if (isCellMeasure) {
              fieldsCb?.([])
            } else if (rectCb) {
              pendingViewportCallbacks.push(rectCb)
            }
          }
        }
        return query
      }
    })

    const flushTicks = async (count = 6) => {
      for (let i = 0; i < count; i += 1) {
        await nextTick()
      }
    }

    try {
      const wrapper = mountTable(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows }),
          template: `
              <wd-table :data="rows" :height="200">
                <wd-table-column prop="name" label="说明" :width="500" sortable />
                <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
              </wd-table>
            `
        })
      )
      await flushTicks()
      const rightHeader = () => wrapper.findAll('.wd-table__header-cell')[1].element as HTMLElement
      const rightCol = () => wrapper.findAllComponents(WdTableColumn)[1].element as HTMLElement

      // 1. 第 1 代查询在途且 500ms 回退已武装，ResizeObserver 接受新宽度 250px
      expect(pendingViewportCallbacks).toHaveLength(1)
      expect(vi.getTimerCount()).toBe(1)

      resizeCallbacks.forEach((cb) => cb([{ contentRect: { width: 250 } }]))
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')
      expect(vi.getTimerCount()).toBe(0)

      // 推进超时时间及回放迟到的第 1 代查询（300px），均不得覆盖 250px
      vi.advanceTimersByTime(600)
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')

      pendingViewportCallbacks[0]({ width: 300 })
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')

      // 2. 隐藏 -> 显示且观察器回到相同数值 250px：仍须失效第 2 代查询与 500ms 回退定时器
      resizeCallbacks.forEach((cb) => cb([{ contentRect: { width: 0 } }]))
      await flushTicks()
      expect(pendingViewportCallbacks).toHaveLength(2)
      expect(vi.getTimerCount()).toBe(1)

      resizeCallbacks.forEach((cb) => cb([{ contentRect: { width: 250 } }]))
      await flushTicks()
      expect(vi.getTimerCount()).toBe(0)

      vi.advanceTimersByTime(600)
      pendingViewportCallbacks[1]({ width: 320 })
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')

      // 3. 后续正常 resize（280px）、滚动/阴影与 row-click/sort-method 语义及卸载清理
      resizeCallbacks.forEach((cb) => cb([{ contentRect: { width: 280 } }]))
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-320px)')
      expect(rightCol().style.transform).toBe('translateX(-320px)')

      const hscroll = wrapper.get('.wd-table__hscroll').element
      scrolled(hscroll, { scrollLeft: 100 })
      await flushTicks()
      expect(wrapper.findAll('.wd-table__header-cell')[1].find('.wd-table__cell-shadow--right').exists()).toBe(true)
      scrolled(hscroll, { scrollLeft: 320 })
      await flushTicks()
      expect(wrapper.findAll('.wd-table__header-cell')[1].find('.wd-table__cell-shadow--right').exists()).toBe(false)

      const table = wrapper.findComponent(WdTable)
      await wrapper.findAll('.wd-table__cell')[0].trigger('click')
      expect(table.emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 0 }])
      await wrapper.findComponent(WdSortButton).trigger('click')
      await flushTicks()
      expect(table.emitted('sort-method')?.at(-1)?.[0]).toMatchObject({
        prop: 'name',
        sortDirection: 1
      })

      wrapper.unmount()
      expect(resizeDisconnected).toBe(resizeCreated)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })

  it.skipIf(!native)('App onUpdated 采纳有效容器宽度时失效旧视口查询与 500ms 回退定时器（含相同宽度与隐藏恢复）', async () => {
    vi.useFakeTimers()
    let rectWidth = 0
    const rect = vi.fn(() => ({ width: rectWidth }))
    const pendingViewportCallbacks: Array<(info: { width: number }) => void> = []
    const nativeScroll = defineComponent({
      setup(_props, { expose }) {
        expose({ getBoundingClientRect: rect })
      },
      template: '<view><slot /></view>'
    })

    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: 375 }),
      createSelectorQuery: () => {
        let isCellMeasure = false
        let fieldsCb: ((result: unknown) => void) | undefined
        let rectCb: ((info: { width: number }) => void) | undefined
        const query = {
          in: () => query,
          select: () => {
            isCellMeasure = false
            return query
          },
          selectAll: (sel: string) => {
            isCellMeasure = sel === '.wd-table__cell-content'
            return query
          },
          fields: (_opts: unknown, cb: (result: unknown) => void) => {
            fieldsCb = cb
            return query
          },
          boundingClientRect: (cb: (info: { width: number }) => void) => {
            rectCb = cb
            return query
          },
          exec: () => {
            if (isCellMeasure) {
              fieldsCb?.([])
            } else if (rectCb) {
              pendingViewportCallbacks.push(rectCb)
            }
          }
        }
        return query
      }
    })

    const flushTicks = async (count = 6) => {
      for (let i = 0; i < count; i += 1) {
        await nextTick()
      }
    }

    try {
      const stripe = ref(true)
      const wrapper = mount(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ rows, stripe }),
          template: `
            <wd-table :data="rows" :height="200" :stripe="stripe">
              <wd-table-column prop="name" label="说明" :width="500" />
              <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
            </wd-table>
          `
        }),
        { global: { stubs: { 'scroll-view': nativeScroll } } }
      )
      await flushTicks()
      const rightHeader = () => wrapper.findAll('.wd-table__header-cell')[1].element as HTMLElement
      const rightCol = () => wrapper.findAllComponents(WdTableColumn)[1].element as HTMLElement

      // A. 挂载时同步宽度为 0，第 1 代查询在途且 500ms 回退已武装；onUpdated 采纳新宽度 250px
      expect(pendingViewportCallbacks).toHaveLength(1)
      vi.advanceTimersByTime(250)
      await flushTicks()
      expect(vi.getTimerCount()).toBe(1)

      rectWidth = 250
      stripe.value = false
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')

      // 推进超时（覆盖剩余 250ms 与 500ms 回退）并回放旧第 1 代查询（300px），均不得覆盖 250px
      vi.advanceTimersByTime(350)
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')
      expect(vi.getTimerCount()).toBe(0)

      pendingViewportCallbacks[0]({ width: 300 })
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')

      // B. 隐藏 -> 显示回到相同数值 250px（第 2 代查询在途）：仍须失效旧查询与 500ms 回退定时器
      rectWidth = 0
      pageShowCallbacks.forEach((cb) => cb())
      await flushTicks()
      expect(pendingViewportCallbacks).toHaveLength(2)
      vi.advanceTimersByTime(250)
      await flushTicks()
      expect(vi.getTimerCount()).toBe(1)

      rectWidth = 250
      stripe.value = true
      await flushTicks()

      vi.advanceTimersByTime(350)
      pendingViewportCallbacks[1]({ width: 320 })
      await flushTicks()
      expect(rightHeader().style.transform).toBe('translateX(-350px)')
      expect(rightCol().style.transform).toBe('translateX(-350px)')
      expect(vi.getTimerCount()).toBe(0)

      wrapper.unmount()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })

  it.skipIf(!native)('App 120ms 滚动保护期间跳过布局读取后，在滚动停止后单次合并补测并支持连续滚动延后与卸载清理', async () => {
    vi.useFakeTimers()
    let rectWidth = 300
    const rect = vi.fn(() => ({ width: rectWidth }))
    const nativeScroll = defineComponent({
      setup(_props, { expose }) {
        expose({ getBoundingClientRect: rect })
      },
      template: '<view><slot /></view>'
    })

    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: 375 }),
      createSelectorQuery: () => {
        let isCellMeasure = false
        let fieldsCb: ((result: unknown) => void) | undefined
        const query = {
          in: () => query,
          select: () => {
            isCellMeasure = false
            return query
          },
          selectAll: (sel: string) => {
            isCellMeasure = sel === '.wd-table__cell-content'
            return query
          },
          fields: (_opts: unknown, cb: (result: unknown) => void) => {
            fieldsCb = cb
            return query
          },
          boundingClientRect: () => query,
          exec: () => {
            if (isCellMeasure) fieldsCb?.([])
          }
        }
        return query
      }
    })

    const flushTicks = async (count = 6) => {
      for (let i = 0; i < count; i += 1) {
        await nextTick()
      }
    }

    try {
      const stripe = ref(true)
      const data = ref(rows)
      const wrapper = mount(
        defineComponent({
          components: { WdTable, WdTableColumn },
          setup: () => ({ data, stripe }),
          template: `
            <wd-table :data="data" :height="200" :stripe="stripe">
              <wd-table-column prop="name" label="说明" :width="500" sortable />
              <wd-table-column prop="grade" label="操作" :width="100" fixed="right" />
            </wd-table>
          `
        }),
        { global: { stubs: { 'scroll-view': nativeScroll } } }
      )
      await flushTicks()
      vi.advanceTimersByTime(300)
      await flushTicks()

      const rightHeader = () => wrapper.findAll('.wd-table__header-cell')[1].element as HTMLElement
      const rightCol = () => wrapper.findAllComponents(WdTableColumn)[1].element as HTMLElement
      const hscroll = wrapper.get('.wd-table__hscroll').element
      expect(rightCol().style.transform).toBe('translateX(-300px)')

      // A. 滚动保护期内跳过同步读取，连续滚动延后补测，窗口结束后仅单次补测更新宽度
      rect.mockClear()
      scrolled(hscroll, { scrollLeft: 60 })
      await flushTicks()
      expect(rightCol().style.transform).toBe('translateX(-240px)')

      vi.advanceTimersByTime(30)
      rectWidth = 250
      stripe.value = false
      await flushTicks()
      vi.advanceTimersByTime(30)
      stripe.value = true
      await flushTicks()
      expect(rect).toHaveBeenCalledTimes(0)
      expect(rightCol().style.transform).toBe('translateX(-240px)')

      // 第 2 次滚动延长 120ms 保护窗口
      scrolled(hscroll, { scrollLeft: 80 })
      vi.advanceTimersByTime(70)
      await flushTicks()
      expect(rect).toHaveBeenCalledTimes(0)

      vi.advanceTimersByTime(60)
      await flushTicks()
      expect(rect).toHaveBeenCalledTimes(1)
      expect(rightHeader().style.transform).toBe('translateX(-270px)')
      expect(rightCol().style.transform).toBe('translateX(-270px)')

      // B. 保持固定列阴影、空表、row-click 与 sort-method 语义完整
      scrolled(hscroll, { scrollLeft: 350 })
      await flushTicks()
      expect(wrapper.findAll('.wd-table__header-cell')[1].find('.wd-table__cell-shadow--right').exists()).toBe(false)
      scrolled(hscroll, { scrollLeft: 80 })
      await flushTicks()
      expect(wrapper.findAll('.wd-table__header-cell')[1].find('.wd-table__cell-shadow--right').exists()).toBe(true)

      const table = wrapper.findComponent(WdTable)
      await wrapper.findAll('.wd-table__cell')[0].trigger('click')
      expect(table.emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 0 }])
      await wrapper.findComponent(WdSortButton).trigger('click')
      await flushTicks()
      expect(table.emitted('sort-method')?.at(-1)?.[0]).toMatchObject({
        prop: 'name',
        sortDirection: 1
      })

      data.value = []
      await flushTicks()
      expect(wrapper.find('.wd-table__empty').exists()).toBe(true)

      // C. 滚动保护期内卸载应立即取消待执行补测定时器
      data.value = rows
      await flushTicks()
      vi.advanceTimersByTime(300)
      await flushTicks()

      scrolled(hscroll, { scrollLeft: 40 })
      vi.advanceTimersByTime(20)
      rectWidth = 220
      stripe.value = !stripe.value
      await flushTicks()
      rect.mockClear()

      wrapper.unmount()
      expect(vi.getTimerCount()).toBe(0)
      vi.advanceTimersByTime(300)
      await flushTicks()
      expect(rect).toHaveBeenCalledTimes(0)
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })
})

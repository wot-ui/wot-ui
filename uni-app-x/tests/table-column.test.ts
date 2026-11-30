import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, nextTick, ref, watch } from 'vue'
import WdTable from '../uni_modules/wot-ui-x/components/wd-table/wd-table.vue'
import WdTableColumn from '../uni_modules/wot-ui-x/components/wd-table-column/wd-table-column.vue'

vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => {},
  onResize: () => {}
}))

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const mountOptions = { global: { stubs: { 'scroll-view': { template: '<view><slot /></view>' } } } }

async function flush(rounds = 3) {
  for (let round = 0; round < rounds; round++) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    for (let index = 0; index < 6; index++) await nextTick()
  }
}

function scrolled(element: Element, detail: { scrollLeft?: number; scrollTop?: number }) {
  element.dispatchEvent(new CustomEvent('scroll', { detail }))
}

function mountVirtual(input: {
  data: ReturnType<typeof ref<any[]>>
  virtual?: boolean
  rowHeight?: string | number
  buffer?: string | number
  height?: number
  editing?: boolean
  scrollWrites?: number[]
}) {
  return mount(
    defineComponent({
      components: { WdTable, WdTableColumn },
      setup() {
        function edit(row: any, event: Event) {
          row.quantity = Number((event.target as HTMLInputElement).value)
        }
        return {
          data: input.data,
          virtual: input.virtual ?? true,
          rowHeight: input.rowHeight ?? 50,
          buffer: input.buffer ?? 0,
          height: input.height ?? 200,
          editing: input.editing ?? false,
          edit
        }
      },
      template: `
        <wd-table :data="data" :height="height" :virtual="virtual" :row-height="rowHeight" :buffer="buffer">
          <wd-table-column prop="name" label="名称" :width="120" fixed>
            <template #value="{ row, index }">
              <text class="cell-text" :data-index="index" :data-id="row.id">{{ index }}:{{ row.name }}</text>
            </template>
          </wd-table-column>
          <wd-table-column prop="quantity" label="数量" :width="120" align="center">
            <template #value="{ row }">
              <input v-if="editing" :data-id="row.id" :value="row.quantity" @input="edit(row, $event)" />
              <text v-else class="quantity">{{ row.quantity }}</text>
            </template>
          </wd-table-column>
        </wd-table>
      `
    }),
    input.scrollWrites
      ? {
          global: {
            stubs: {
              'scroll-view': defineComponent({
                props: { scrollTop: Number },
                setup(props) {
                  watch(
                    () => props.scrollTop,
                    (value) => {
                      if (value !== undefined) input.scrollWrites?.push(value)
                    },
                    { immediate: true, flush: 'sync' }
                  )
                },
                template: '<view><slot /></view>'
              })
            }
          }
        }
      : mountOptions
  )
}

function visibleRows(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('.cell-text')
    .map((cell) => Number(cell.attributes('data-index')))
    .sort((left, right) => left - right)
}

describe('虚拟滚动绝对行身份', () => {
  it('手势只更新虚拟窗口，数据缩短仍可重复命令原生容器回到零点', async () => {
    const makeRows = () => Array.from({ length: 100 }, (_, id) => ({ id, name: 'row-' + id, quantity: id }))
    const data = ref(makeRows())
    const scrollWrites: number[] = []
    const wrapper = mountVirtual({ data, scrollWrites })
    await flush()
    expect(scrollWrites).toEqual([0])
    const scroller = wrapper.find('.wd-table__vscroll')
    for (const scrollTop of [500, 900, 4900]) {
      scrolled(scroller.element, { scrollTop })
      await flush(1)
    }
    expect(visibleRows(wrapper)).toEqual([98, 99])
    expect(scrollWrites).toEqual([0])
    data.value = data.value.slice(0, 3)
    await flush()
    expect(visibleRows(wrapper)).toEqual([0, 1, 2])
    expect(scrollWrites.slice(-2)).toEqual([4900, 0])
    data.value = makeRows()
    await flush()
    scrolled(scroller.element, { scrollTop: 900 })
    await flush(1)
    data.value = data.value.slice(0, 3)
    await flush()
    expect(scrollWrites.slice(-2)).toEqual([900, 0])
    expect(visibleRows(wrapper)).toEqual([0, 1, 2])
  })

  it('窗口平移只命中绝对行号，slot row/index 与滚动位置一致', async () => {
    const data = ref(Array.from({ length: 10000 }, (_, id) => ({ id, name: 'row-' + id, quantity: 0 })))
    const wrapper = mountVirtual({ data })
    await flush()
    const table = wrapper.findComponent(WdTable)
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 500 })
    await flush(1)
    expect(visibleRows(wrapper)).toEqual([10, 11, 12, 13, 14])
    expect(
      wrapper
        .findAll('.cell-text')
        .map((cell) => cell.text())
        .sort()
    ).toEqual(['10:row-10', '11:row-11', '12:row-12', '13:row-13', '14:row-14'])
    expect((wrapper.find('.wd-table__body').element as HTMLElement).style.height).toBe('500000px')
    expect((wrapper.find('[data-row="10"]').element as HTMLElement).style.top).toBe('500px')

    const overlap = wrapper.find('.cell-text[data-index="12"]').element
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 550 })
    await flush(1)
    expect(visibleRows(wrapper)).toEqual([11, 12, 13, 14, 15])
    expect(wrapper.find('.cell-text[data-index="12"]').element).toBe(overlap)
    expect((wrapper.find('[data-row="12"]').element as HTMLElement).style.top).toBe('600px')
    await wrapper.find('[data-row="15"]').trigger('click')
    expect(table.emitted('row-click')?.at(-1)).toEqual([{ rowIndex: 15 }])
  })

  it('rowHeight 数字字符串与默认 buffer 5 共同决定窗口，末尾不越界', async () => {
    const data = ref(Array.from({ length: 100 }, (_, id) => ({ id, name: 'row-' + id, quantity: id })))
    const wrapper = mountVirtual({ data, rowHeight: '50', buffer: 5 })
    await flush()
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 500 })
    await flush(1)
    expect(visibleRows(wrapper)).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19])
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 4975 })
    await flush(1)
    expect(visibleRows(wrapper)).toEqual([94, 95, 96, 97, 98, 99])
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 5000 })
    await flush(1)
    expect(visibleRows(wrapper)).toEqual([95, 96, 97, 98, 99])
  })

  it.each([
    { buffer: 0, expected: [10, 11, 12, 13, 14], capacity: 6 },
    { buffer: 0.25, expected: [10, 11, 12, 13, 14], capacity: 6 },
    { buffer: 1.75, expected: [9, 10, 11, 12, 13, 14, 15], capacity: 8 },
    { buffer: -3, expected: [10, 11, 12, 13, 14], capacity: 6 },
    { buffer: NaN, expected: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], capacity: 16 }
  ])('buffer=$buffer 只渲染整数绝对行且槽位有界', async ({ buffer, expected, capacity }) => {
    const data = ref(Array.from({ length: 100 }, (_, id) => ({ id, name: 'row-' + id, quantity: id })))
    const wrapper = mountVirtual({ data, buffer })
    await flush()
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 500 })
    await flush(1)
    expect(visibleRows(wrapper)).toEqual(expected)
    if (platform === 'mp-weixin') {
      const columns = wrapper.findAllComponents(WdTableColumn)
      expect(columns[0].findAll('.wd-table__cell').length + columns[0].findAll('.wd-table-column__slot-placeholder').length).toBe(capacity)
    }
  })

  it('数据缩短/清空时回到新数据边界，旧行不残留', async () => {
    const data = ref(Array.from({ length: 100 }, (_, id) => ({ id, name: 'row-' + id, quantity: id })))
    const wrapper = mountVirtual({ data })
    await flush()
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 4900 })
    await flush(1)
    expect(visibleRows(wrapper)).toEqual([98, 99])
    data.value = data.value.slice(0, 3)
    await flush()
    expect(visibleRows(wrapper)).toEqual([0, 1, 2])
    expect((wrapper.find('.wd-table__body').element as HTMLElement).style.height).toBe('150px')
    data.value = []
    await flush()
    expect(wrapper.findAll('.wd-table__cell')).toHaveLength(0)
    expect((wrapper.find('.wd-table__body').element as HTMLElement).style.height).toBe('0px')
    data.value = Array.from({ length: 20 }, (_, id) => ({ id, name: 'new-' + id, quantity: id }))
    await flush()
    expect(visibleRows(wrapper)).toEqual([0, 1, 2, 3, 4])
  })

  it('关闭 virtual 后按全部数据渲染且不再按滚动裁剪', async () => {
    const data = ref(Array.from({ length: 20 }, (_, id) => ({ id, name: 'row-' + id, quantity: id })))
    const virtual = ref(true)
    const wrapper = mount(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ data, virtual }),
        template: `
          <wd-table :data="data" :height="200" :virtual="virtual" :row-height="50">
            <wd-table-column prop="name" label="名称" :width="120" />
          </wd-table>
        `
      }),
      mountOptions
    )
    await flush()
    expect(wrapper.findAll('.wd-table__cell').length).toBeLessThan(20)
    virtual.value = false
    await flush()
    expect(wrapper.findAll('.wd-table__cell')).toHaveLength(20)
  })
})

describe('虚拟滚动中的编辑不串行', () => {
  it('输入写回对应行数据，快速移动后不落到相邻行', async () => {
    const data = ref(Array.from({ length: 200 }, (_, id) => ({ id, name: 'row-' + id, quantity: id % 10 })))
    const wrapper = mountVirtual({ data, editing: true, buffer: 2 })
    await flush()
    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 500 })
    await flush(1)
    await wrapper.find('input[data-id="12"]').setValue('7')
    expect(data.value[12].quantity).toBe(7)
    expect(data.value[13].quantity).toBe(3)

    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 800 })
    await flush(1)
    await wrapper.find('input[data-id="18"]').setValue('4')
    expect(data.value[18].quantity).toBe(4)
    expect(data.value[19].quantity).toBe(9)

    scrolled(wrapper.find('.wd-table__vscroll').element, { scrollTop: 600 })
    await flush(1)
    expect((wrapper.find('input[data-id="12"]').element as HTMLInputElement).value).toBe('7')
    expect((wrapper.find('input[data-id="18"]').element as HTMLInputElement).value).toBe('4')
    expect((wrapper.find('input[data-id="13"]').element as HTMLInputElement).value).toBe('3')
  })
})
describe('非虚拟内容测高', () => {
  it('列在自己的作用域测量内容高度，表格按最大高度更新行', async () => {
    const cells = [
      { dataset: { row: 0, rowspan: 1 }, height: 80 },
      { dataset: { row: 1, rowspan: 1 }, height: 30 },
      { dataset: { row: 2, rowspan: 1 }, height: 100 }
    ]
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: 375 }),
      createSelectorQuery() {
        const query: any = {
          in: () => query,
          select: () => ({
            boundingClientRect: (callback: (rect: { width: number }) => void) => {
              callback({ width: 351 })
              return query
            }
          }),
          selectAll: () => ({
            fields: (_fields: unknown, callback: (result: unknown) => void) => {
              callback(cells)
              return query
            }
          }),
          exec: () => {}
        }
        return query
      }
    })
    const data = ref([
      { id: 0, name: 'a', quantity: 0 },
      { id: 1, name: 'b', quantity: 1 },
      { id: 2, name: 'c', quantity: 2 }
    ])
    const wrapper = mount(
      defineComponent({
        components: { WdTable, WdTableColumn },
        setup: () => ({ data }),
        template: `
          <wd-table :data="data">
            <wd-table-column prop="name" label="名称" :width="120" />
            <wd-table-column prop="quantity" label="数量" :width="120" />
          </wd-table>
        `
      }),
      mountOptions
    )
    await flush(5)
    expect((wrapper.find('.wd-table__body').element as HTMLElement).style.height).toBe('224px')
    expect((wrapper.find('.wd-table__body').element as HTMLElement).style.opacity).not.toBe('0')
    const firstColumn = wrapper.findAllComponents(WdTableColumn)[0].findAll('.wd-table__cell')
    expect(firstColumn.map((cell) => (cell.element as HTMLElement).style.height)).toEqual(['80px', '44px', '100px'])
  })
})

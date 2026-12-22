import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { h, nextTick } from 'vue'
import WdWaterfall from '@/uni_modules/wot-ui/components/wd-waterfall/wd-waterfall.vue'
import {
  buildEntries,
  computeDiffPlan,
  findShortestColumnIndex,
  isZeroGapValue,
  normalizeAddTime,
  normalizeColumnCount,
  normalizeSections,
  resolveNumericGap
} from '@/uni_modules/wot-ui/components/wd-waterfall/engine'
import type { WaterfallExpose, WaterfallItem } from '@/uni_modules/wot-ui/components/wd-waterfall/types'

interface MockWaterfallQuery {
  in: () => MockWaterfallQuery
  select: () => { boundingClientRect: () => MockWaterfallQuery }
  selectAll: () => { boundingClientRect: () => MockWaterfallQuery }
  exec: (callback: (result: unknown) => void) => void
}

function createSlot() {
  return {
    default: ({
      item,
      index,
      columnIndex,
      itemIndex,
      loadToken
    }: {
      item: WaterfallItem
      index: number
      columnIndex: number
      itemIndex: number
      loadToken: string
    }) =>
      h(
        'div',
        {
          class: 'test-card',
          'data-id': String(item.id ?? index),
          'data-index': String(index),
          'data-col': String(columnIndex),
          'data-item-index': String(itemIndex),
          'data-load-token': loadToken
        },
        String(item.title ?? '')
      )
  }
}

function getColumnCardIds(wrapper: ReturnType<typeof mount>): string[][] {
  return wrapper.findAll('.wd-waterfall__column').map((col) => col.findAll('.test-card').map((card) => card.attributes('data-id') ?? ''))
}

function tokenFor(wrapper: ReturnType<typeof mount>, id: string): string {
  const token = wrapper.get(`[data-id="${id}"]`).attributes('data-load-token')
  if (!token) throw new Error(`Missing loadToken for item ${id}`)
  return token
}

describe('WdWaterfall', () => {
  const originalCreateSelectorQuery = (globalThis as any).uni?.createSelectorQuery
  const originalOnWindowResize = (globalThis as any).uni?.onWindowResize
  const originalOffWindowResize = (globalThis as any).uni?.offWindowResize

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
    if ((globalThis as any).uni) {
      ;(globalThis as any).uni.createSelectorQuery = originalCreateSelectorQuery
      ;(globalThis as any).uni.onWindowResize = originalOnWindowResize
      ;(globalThis as any).uni.offWindowResize = originalOffWindowResize
    }
  })

  test('基本渲染与默认两列结构', () => {
    const wrapper = mount(WdWaterfall, {
      props: {
        customClass: 'my-waterfall',
        customStyle: 'padding: 10px;',
        customColumnClass: 'my-col',
        customItemClass: 'my-item'
      },
      slots: createSlot()
    })

    expect(wrapper.classes()).toContain('wd-waterfall')
    expect(wrapper.classes()).toContain('my-waterfall')
    expect(wrapper.attributes('style')).toContain('padding: 10px')
    const cols = wrapper.findAll('.wd-waterfall__column')
    expect(cols).toHaveLength(2)
    expect(cols[0].classes()).toContain('my-col')
    expect(cols[0].attributes('style') ?? '').toBe('')
    expect(cols[1].attributes('style')).toContain('margin-left: 8px')
  })

  test('支持自定义列数、间距单位以及非法列数归一化', async () => {
    const list = [
      { id: 1, title: 'A', height: 100 },
      { id: 2, title: 'B', height: 100 },
      { id: 3, title: 'C', height: 100 },
      { id: 4, title: 'D', height: 100 }
    ]
    const wrapper = mount(WdWaterfall, {
      props: {
        list,
        column: 3,
        columnGap: '1.5rem',
        rowGap: 16,
        heightKey: 'height'
      },
      slots: createSlot()
    })

    const cols = wrapper.findAll('.wd-waterfall__column')
    expect(cols).toHaveLength(3)
    expect(cols[1].attributes('style')).toContain('margin-left: 1.5rem')
    const itemsInCol0 = cols[0].findAll('.wd-waterfall__item')
    expect(itemsInCol0).toHaveLength(2)
    expect(itemsInCol0[0].attributes('style') ?? '').toBe('')
    expect(itemsInCol0[1].attributes('style')).toContain('margin-top: 16px')

    await wrapper.setProps({ column: 0 })
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(1)

    await wrapper.setProps({ column: Number.NaN })
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)
  })

  test('mode="order" 按索引轮询同步分栏', () => {
    const list = [
      { id: 1, title: '1' },
      { id: 2, title: '2' },
      { id: 3, title: '3' },
      { id: 4, title: '4' },
      { id: 5, title: '5' }
    ]
    const wrapper = mount(WdWaterfall, {
      props: { list, column: 2, mode: 'order' },
      slots: createSlot()
    })

    expect(getColumnCardIds(wrapper)).toEqual([
      ['1', '3', '5'],
      ['2', '4']
    ])
    expect(wrapper.emitted('load-start')).toHaveLength(1)
    expect(wrapper.emitted('load-end')?.[0]?.[0]).toMatchObject({ total: 5, columnCount: 2 })
  })

  test('auto 模式下使用 heightKey、widthKey 与 estimateHeight 按最短列同步分栏', () => {
    const list = [
      { id: 1, title: 'Tall', height: 300 },
      { id: 2, title: 'Short1', height: 100 },
      { id: 3, title: 'Short2', height: 100 },
      { id: 4, title: 'Short3', height: 100 }
    ]
    const wrapper = mount(WdWaterfall, {
      props: { list, column: 2, rowGap: 10, heightKey: 'height' },
      slots: createSlot()
    })

    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2', '3', '4']])
    const vm = wrapper.vm as unknown as WaterfallExpose
    expect(vm.getColumnHeights()).toEqual([300, 320])

    const ratioWrapper = mount(WdWaterfall, {
      props: {
        list: [
          { id: 1, title: 'Portrait', width: 200, height: 600 },
          { id: 2, title: 'Landscape', width: 400, height: 200 },
          { id: 3, title: 'Square', width: 300, height: 300 }
        ],
        column: 2,
        widthKey: 'width',
        heightKey: 'height'
      },
      slots: createSlot()
    })
    expect(getColumnCardIds(ratioWrapper)).toEqual([['1'], ['2', '3']])

    const customWrapper = mount(WdWaterfall, {
      props: {
        list: [
          { id: 1, title: 'A', weight: 500 },
          { id: 2, title: 'B', weight: 100 },
          { id: 3, title: 'C', weight: 100 }
        ],
        column: 2,
        estimateHeight: (item: WaterfallItem) => Number(item.weight)
      },
      slots: createSlot()
    })
    expect(getColumnCardIds(customWrapper)).toEqual([['1'], ['2', '3']])
  })

  test('支持 spanKey 通栏跨列分段渲染、点击事件与删除', async () => {
    const list = [
      { id: 1, title: 'Top1', height: 120 },
      { id: 2, title: 'Top2', height: 100 },
      { id: 3, title: 'Banner', height: 80, fullWidth: true },
      { id: 4, title: 'Bottom1', height: 110 },
      { id: 5, title: 'Bottom2', height: 130 }
    ]
    const wrapper = mount(WdWaterfall, {
      props: { list, column: 2, heightKey: 'height', spanKey: 'fullWidth' },
      slots: {
        ...createSlot(),
        span: ({ item }: { item: WaterfallItem }) => h('div', { class: 'test-banner', 'data-id': String(item.id) }, String(item.title))
      }
    })

    const sections = wrapper.findAll('.wd-waterfall__section')
    expect(sections).toHaveLength(3)
    expect(wrapper.find('.test-banner').text()).toBe('Banner')

    await wrapper.find('.wd-waterfall__span').trigger('click')
    expect(wrapper.emitted('item-click')?.[0]?.[0]).toEqual({
      item: list[2],
      index: 2,
      columnIndex: 0,
      itemIndex: 0,
      isSpan: true
    })

    const vm = wrapper.vm as unknown as WaterfallExpose
    expect(vm.remove(3)).toBe(true)
    await nextTick()
    expect(wrapper.find('.test-banner').exists()).toBe(false)
    // 删除通栏分段后，前后两个多列分段自动合并为连续的 1 个分段，避免出现横向断层
    expect(wrapper.findAll('.wd-waterfall__section')).toHaveLength(1)
    expect(getColumnCardIds(wrapper)).toEqual([
      ['1', '4'],
      ['2', '5']
    ])

    // 删除某个多列分段的全部项后，空分段被清理，后续通栏项变为首段且无多余顶部间距
    const topEmptyWrapper = mount(WdWaterfall, {
      props: {
        list: [
          { id: 1, title: 'Top1', height: 100 },
          { id: 2, title: 'Banner', height: 80, fullWidth: true },
          { id: 3, title: 'Bottom1', height: 100 }
        ],
        column: 2,
        rowGap: 12,
        heightKey: 'height',
        spanKey: 'fullWidth'
      },
      slots: {
        ...createSlot(),
        span: ({ item }: { item: WaterfallItem }) => h('div', { class: 'test-banner' }, String(item.title))
      }
    })
    expect(topEmptyWrapper.findAll('.wd-waterfall__section')).toHaveLength(3)
    const topVm = topEmptyWrapper.vm as unknown as WaterfallExpose
    expect(topVm.remove(1)).toBe(true)
    await nextTick()
    const remainingSections = topEmptyWrapper.findAll('.wd-waterfall__section')
    expect(remainingSections).toHaveLength(2)
    expect(remainingSections[0].attributes('style') ?? '').toBe('')
  })

  test('支持 useColumnSlot 的 #left / #right 与 3 列 #column 具名插槽', () => {
    const list = [
      { id: 1, title: 'A', height: 200 },
      { id: 2, title: 'B', height: 100 },
      { id: 3, title: 'C', height: 100 }
    ]
    const twoCol = mount(WdWaterfall, {
      props: { list, column: 2, useColumnSlot: true, heightKey: 'height' },
      slots: {
        left: ({ list: col }: { list: WaterfallItem[] }) => h('div', { class: 'slot-left' }, col.map((i) => i.title).join(',')),
        right: ({ list: col }: { list: WaterfallItem[] }) => h('div', { class: 'slot-right' }, col.map((i) => i.title).join(','))
      }
    })
    expect(twoCol.find('.slot-left').text()).toBe('A')
    expect(twoCol.find('.slot-right').text()).toBe('B,C')

    const threeCol = mount(WdWaterfall, {
      props: { list, column: 3, useColumnSlot: true, heightKey: 'height' },
      slots: {
        column: ({ list: col, columnIndex }: { list: WaterfallItem[]; columnIndex: number }) =>
          h('div', { class: `slot-col-${columnIndex}` }, col.map((i) => i.title).join(','))
      }
    })
    expect(threeCol.find('.slot-col-0').text()).toBe('A')
    expect(threeCol.find('.slot-col-1').text()).toBe('B')
    expect(threeCol.find('.slot-col-2').text()).toBe('C')
  })

  test('支持响应式断点列数与窗口尺寸变化防抖自动重排', async () => {
    vi.useFakeTimers()
    let currentWidth = 375
    const resizeHandlers: (() => void)[] = []
    let queryCount = 0

    ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
      queryCount++
      const query: MockWaterfallQuery = {
        in: vi.fn(() => query),
        select: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        selectAll: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        exec: vi.fn((cb: (res: unknown) => void) => {
          cb([{ width: currentWidth }])
        })
      }
      return query
    })
    ;(globalThis as any).uni.onWindowResize = vi.fn((fn: () => void) => {
      resizeHandlers.push(fn)
    })
    ;(globalThis as any).uni.offWindowResize = vi.fn()

    const list = [
      { id: 1, title: '1', height: 100 },
      { id: 2, title: '2', height: 100 },
      { id: 3, title: '3', height: 100 },
      { id: 4, title: '4', height: 100 }
    ]

    const wrapper = mount(WdWaterfall, {
      props: {
        list,
        column: { 0: 2, 600: 3, 900: 4 },
        heightKey: 'height'
      },
      slots: createSlot()
    })

    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)
    const initialQueries = queryCount

    // 连续高频触发 resize 应防抖合并为单次容器宽度测量
    currentWidth = 720
    resizeHandlers.at(-1)?.()
    resizeHandlers.at(-1)?.()
    resizeHandlers.at(-1)?.()
    expect(queryCount).toBe(initialQueries)

    await vi.advanceTimersByTimeAsync(120)
    await nextTick()
    await nextTick()
    expect(queryCount).toBe(initialQueries + 1)
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(3)

    wrapper.unmount()
    expect((globalThis as any).uni.offWindowResize).toHaveBeenCalled()
  })

  test('增量追加、局部删除、原地更新与整体替换均能正确处理', async () => {
    const initial = [
      { id: 1, title: 'A', height: 200 },
      { id: 2, title: 'B', height: 100 },
      { id: 3, title: 'C', height: 100 }
    ]
    const wrapper = mount(WdWaterfall, {
      props: { list: initial, column: 2, heightKey: 'height' },
      slots: createSlot()
    })

    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2', '3']])

    await wrapper.setProps({
      list: [...initial, { id: 4, title: 'D', height: 80 }]
    })
    expect(getColumnCardIds(wrapper)).toEqual([
      ['1', '4'],
      ['2', '3']
    ])

    await wrapper.setProps({
      list: [
        { id: 1, title: 'A-Updated', height: 200 },
        { id: 2, title: 'B', height: 100 },
        { id: 3, title: 'C', height: 100 },
        { id: 4, title: 'D', height: 80 }
      ]
    })
    expect(wrapper.find('[data-id="1"]').text()).toBe('A-Updated')

    await wrapper.setProps({
      list: [
        { id: 1, title: 'A-Updated', height: 200 },
        { id: 3, title: 'C', height: 100 },
        { id: 4, title: 'D', height: 80 }
      ]
    })
    expect(getColumnCardIds(wrapper)).toEqual([['1', '4'], ['3']])

    await wrapper.setProps({
      list: [
        { id: 10, title: 'New1', height: 100 },
        { id: 11, title: 'New2', height: 200 }
      ]
    })
    expect(getColumnCardIds(wrapper)).toEqual([['10'], ['11']])

    await wrapper.setProps({ list: [] })
    expect(getColumnCardIds(wrapper)).toEqual([[], []])
  })

  test('mode="height" + waitLoad 需收齐首批 notifyLoad 才推进，支持早到通知与超时兜底', async () => {
    vi.useFakeTimers()
    let callCount = 0
    const mockHeightsSequence = [
      [{ height: 320 }, { height: 120 }],
      [{ height: 320 }, { height: 380 }]
    ]

    ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
      const query: MockWaterfallQuery = {
        in: vi.fn(() => query),
        select: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        selectAll: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        exec: vi.fn((cb: (res: unknown) => void) => {
          const heights = mockHeightsSequence[callCount] ?? [{ height: 320 }, { height: 380 }]
          callCount++
          cb([heights])
        })
      }
      return query
    })

    const list = [
      { id: 1, title: '1' },
      { id: 2, title: '2' },
      { id: 3, title: '3' },
      { id: 4, title: '4' }
    ]
    const wrapper = mount(WdWaterfall, {
      props: { list, column: 2, mode: 'height', waitLoad: true, maxWait: 1000 },
      slots: createSlot()
    })

    // 首批 2 项直接落位
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2']])
    await nextTick()

    const vm = wrapper.vm as unknown as WaterfallExpose
    // 仅通知 1 次时不应提前推进（需等待首批 2 项均就绪）
    const firstToken = tokenFor(wrapper, '1')
    vm.notifyLoad(firstToken)
    vm.notifyLoad(firstToken)
    await Promise.resolve()
    await nextTick()
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2']])

    // 第 2 次 notifyLoad 到达后立刻推进第 3 项，不必等待 1000ms
    const secondToken = tokenFor(wrapper, '2')
    vm.notifyLoad(secondToken)
    await vi.advanceTimersByTimeAsync(0)
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2', '3']])

    // 第 4 项验证 maxWait 超时兜底不中断排版
    // 首批迟到或重复通知不能放行正在等待的第 3 项。
    vm.notifyLoad(secondToken)
    await vi.advanceTimersByTimeAsync(0)
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2', '3']])

    await vi.advanceTimersByTimeAsync(1100)
    await nextTick()
    expect(getColumnCardIds(wrapper)).toEqual([
      ['1', '4'],
      ['2', '3']
    ])
    expect(wrapper.emitted('load-end')?.at(-1)?.[0]).toMatchObject({ total: 4 })

    // 验证同步早到 notifyLoad（在 waitForStep 挂起前触发）不会被丢弃
    callCount = 0
    const earlyWrapper = mount(WdWaterfall, {
      props: {
        list: [
          { id: 1, title: '1' },
          { id: 2, title: '2' },
          { id: 3, title: '3' }
        ],
        column: 2,
        mode: 'height',
        waitLoad: true,
        maxWait: 5000
      },
      slots: createSlot()
    })
    const earlyVm = earlyWrapper.vm as unknown as WaterfallExpose
    // 在 nextTick 进入 waitForStep 之前就同步触发 2 次 notifyLoad
    earlyVm.notifyLoad(tokenFor(earlyWrapper, '1'))
    earlyVm.notifyLoad(tokenFor(earlyWrapper, '2'))
    await vi.advanceTimersByTimeAsync(0)
    expect(getColumnCardIds(earlyWrapper)).toEqual([['1'], ['2', '3']])
  })

  test('点击子项事件与实例方法 remove / clear / relayout 行为正确', async () => {
    const list = [
      { id: 'a', title: 'Alpha', height: 120 },
      { id: 'b', title: 'Beta', height: 100 },
      { id: 'c', title: 'Gamma', height: 80 }
    ]
    const wrapper = mount(WdWaterfall, {
      props: { list, column: 2, heightKey: 'height' },
      slots: createSlot()
    })

    const col1Items = wrapper.findAll('.wd-waterfall__column')[1].findAll('.wd-waterfall__item')
    await col1Items[1].trigger('click')
    expect(wrapper.emitted('item-click')?.[0]?.[0]).toEqual({
      item: list[2],
      index: 2,
      columnIndex: 1,
      itemIndex: 1,
      isSpan: false
    })

    const vm = wrapper.vm as unknown as WaterfallExpose
    expect(vm.remove('missing')).toBe(false)
    expect(vm.remove('b')).toBe(true)
    await nextTick()
    expect(getColumnCardIds(wrapper)).toEqual([['a'], ['c']])

    // remove() 后即使外部未同步删减 list，继续追加新项也不会导致已删项复活
    await wrapper.setProps({
      list: [...list, { id: 'd', title: 'Delta', height: 90 }]
    })
    expect(getColumnCardIds(wrapper)).toEqual([['a'], ['c', 'd']])

    vm.clear()
    await nextTick()
    expect(getColumnCardIds(wrapper)).toEqual([[], []])

    vm.relayout()
    await nextTick()
    expect(getColumnCardIds(wrapper)).toEqual([
      ['a', 'd'],
      ['b', 'c']
    ])
  })

  test('间距为 0 时不输出冗余的 0px 内联 margin 样式', () => {
    const wrapper = mount(WdWaterfall, {
      props: {
        list: [
          { id: 1, title: 'A', height: 100 },
          { id: 2, title: 'B', height: 100 },
          { id: 3, title: 'C', height: 100 }
        ],
        column: 2,
        columnGap: 0,
        rowGap: '0px',
        heightKey: 'height'
      },
      slots: createSlot()
    })
    const cols = wrapper.findAll('.wd-waterfall__column')
    expect(cols[1].attributes('style') ?? '').toBe('')
    const col0Items = cols[0].findAll('.wd-waterfall__item')
    expect(col0Items[1].attributes('style') ?? '').toBe('')
  })

  test('首批超时后的迟到通知不能为下一张卡片放行', async () => {
    vi.useFakeTimers()
    const uniHost = globalThis as typeof globalThis & { uni: unknown }
    uniHost.uni = {
      ...(typeof uniHost.uni === 'object' && uniHost.uni !== null ? uniHost.uni : {}),
      createSelectorQuery: () => {
        const query = {
          in: () => query,
          selectAll: () => ({ boundingClientRect: () => query }),
          exec: (callback: (result: unknown) => void) => callback([[{ height: 20 }, { height: 100 }]])
        }
        return query
      }
    }
    const wrapper = mount(WdWaterfall, {
      props: { list: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }], mode: 'height', waitLoad: true, maxWait: 100 },
      slots: createSlot()
    })
    const vm = wrapper.vm as unknown as WaterfallExpose
    const slowToken = tokenFor(wrapper, '1')
    vm.notifyLoad(tokenFor(wrapper, '2'))
    await vi.advanceTimersByTimeAsync(100)
    const thirdToken = tokenFor(wrapper, '3')
    vm.notifyLoad(slowToken)
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.find('[data-id="4"]').exists()).toBe(false)
    vm.notifyLoad(thirdToken)
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.find('[data-id="4"]').exists()).toBe(true)
    wrapper.unmount()
  })

  test('auto 模式下带预估高度的新条目不能插到待排通栏之前', async () => {
    vi.useFakeTimers()
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'banner', wide: true }]
    const wrapper = mount(WdWaterfall, {
      props: { list, spanKey: 'wide', heightKey: 'height', waitLoad: true, maxWait: 100 },
      slots: { ...createSlot(), span: () => h('div', { 'data-id': 'banner' }) }
    })
    await wrapper.setProps({ list: [...list, { id: 'd', height: 70 }] })
    expect(wrapper.find('[data-id="d"]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(2000)
    const sections = wrapper.findAll('.wd-waterfall__section')
    expect(sections).toHaveLength(3)
    expect(sections[1]?.find('[data-id="banner"]').exists()).toBe(true)
    expect(sections[2]?.find('[data-id="d"]').exists()).toBe(true)
    wrapper.unmount()
  })

  test('相同 ID 切换通栏标识时双向更新分段和插槽', async () => {
    const list = [{ id: 'a' }, { id: 'b', wide: false }, { id: 'c' }]
    const wrapper = mount(WdWaterfall, {
      props: { list, mode: 'order', spanKey: 'wide' },
      slots: { ...createSlot(), span: () => h('div', { class: 'test-banner' }) }
    })
    expect(wrapper.find('.test-banner').exists()).toBe(false)
    await wrapper.setProps({ list: [{ id: 'a' }, { id: 'b', wide: true }, { id: 'c' }] })
    expect(wrapper.findAll('.wd-waterfall__section')).toHaveLength(3)
    expect(wrapper.find('.test-banner').exists()).toBe(true)
    expect(wrapper.find('[data-id="b"]').exists()).toBe(false)
    await wrapper.setProps({ list: [{ id: 'a' }, { id: 'b', wide: false }, { id: 'c' }] })
    expect(wrapper.findAll('.wd-waterfall__section')).toHaveLength(1)
    expect(wrapper.find('.test-banner').exists()).toBe(false)
    expect(wrapper.find('[data-id="b"]').exists()).toBe(true)
    wrapper.unmount()
  })

  test('原地更新数据项时触发 change 事件，且同步模式不生成 waitLoad 令牌', async () => {
    const tokens: string[] = []
    const wrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        mode: 'order',
        waitLoad: true,
        list: [
          { id: 1, title: 'A' },
          { id: 2, title: 'B' }
        ]
      },
      slots: {
        default: ({ item, loadToken }: { item: WaterfallItem; loadToken: string }) => {
          tokens.push(loadToken)
          return h('div', { class: 'test-card', 'data-id': String(item.id) }, String(item.title))
        }
      }
    })
    expect(tokens.every((t) => t === '')).toBe(true)

    const changeBefore = wrapper.emitted('change')?.length ?? 0
    await wrapper.setProps({
      list: [
        { id: 1, title: 'A-Next' },
        { id: 2, title: 'B' }
      ]
    })
    expect(wrapper.find('[data-id="1"]').text()).toBe('A-Next')
    expect(wrapper.emitted('change')?.length).toBe(changeBefore + 1)
    wrapper.unmount()
  })

  test('mode="height" 批次结束前会刷新最终列高，且 waitLoad 末批 notifyLoad 归零后再次刷新列高缓存', async () => {
    vi.useFakeTimers()
    let currentHeights = [{ height: 210 }, { height: 145 }]
    ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
      const query: MockWaterfallQuery = {
        in: vi.fn(() => query),
        select: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        selectAll: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        exec: vi.fn((cb: (res: unknown) => void) => {
          cb([currentHeights])
        })
      }
      return query
    })

    const wrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        mode: 'height',
        waitLoad: true,
        maxWait: 1000,
        list: [
          { id: 1, title: 'A' },
          { id: 2, title: 'B' }
        ]
      },
      slots: createSlot()
    })

    await nextTick()
    await nextTick()

    const vm = wrapper.vm as unknown as WaterfallExpose
    expect(wrapper.emitted('load-end')?.length).toBe(1)
    expect(vm.getColumnHeights()).toEqual([210, 145])

    // 模拟队列结束后，最后两张图片陆续加载完成并触发 notifyLoad
    currentHeights = [{ height: 360 }, { height: 290 }]
    vm.notifyLoad(tokenFor(wrapper, '1'))
    await vi.advanceTimersByTimeAsync(0)
    expect(vm.getColumnHeights()).toEqual([210, 145])

    vm.notifyLoad(tokenFor(wrapper, '2'))
    await vi.advanceTimersByTimeAsync(0)
    expect(vm.getColumnHeights()).toEqual([360, 290])
    wrapper.unmount()

    // 验证同步估算策略接管后，未返回的空闲测量不会覆盖新的估算列高
    const deferredCallbacks: ((res: unknown) => void)[] = []
    let queryStep = 0
    ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
      const query: MockWaterfallQuery = {
        in: vi.fn(() => query),
        select: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        selectAll: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        exec: vi.fn((cb: (res: unknown) => void) => {
          queryStep++
          if (queryStep === 1) {
            cb([[{ height: 10 }, { height: 1000 }]])
          } else {
            deferredCallbacks.push(cb)
          }
        })
      }
      return query
    })

    const switchWrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        mode: 'auto',
        heightKey: 'height',
        waitLoad: true,
        maxWait: 1000,
        list: [
          { id: 'a', title: 'A' },
          { id: 'b', title: 'B' }
        ]
      },
      slots: createSlot()
    })
    await vi.advanceTimersByTimeAsync(0)

    const switchVm = switchWrapper.vm as unknown as WaterfallExpose
    switchVm.notifyLoad(tokenFor(switchWrapper, 'a'))
    switchVm.notifyLoad(tokenFor(switchWrapper, 'b'))
    await vi.advanceTimersByTimeAsync(0)
    expect(deferredCallbacks).toHaveLength(1)

    await switchWrapper.setProps({
      list: [
        { id: 'a', title: 'A' },
        { id: 'b', title: 'B' },
        { id: 'd', title: 'D', height: 400 }
      ]
    })
    const estimatedAfterD = switchVm.getColumnHeights()
    expect(estimatedAfterD).toEqual([508, 100])

    // 旧的在途测量此时才返回，不应覆盖同步估算缓存
    deferredCallbacks[0]?.([[{ height: 10 }, { height: 1000 }]])
    await vi.advanceTimersByTimeAsync(0)
    expect(switchVm.getColumnHeights()).toEqual([508, 100])

    await switchWrapper.setProps({
      list: [
        { id: 'a', title: 'A' },
        { id: 'b', title: 'B' },
        { id: 'd', title: 'D', height: 400 },
        { id: 'e', title: 'E', height: 100 }
      ]
    })
    expect(getColumnCardIds(switchWrapper)).toEqual([
      ['a', 'd'],
      ['b', 'e']
    ])
    switchWrapper.unmount()
  })

  test('order / estimate 增量追加不会取消在途响应式宽度查询（显式 hold/release 回调）', async () => {
    vi.useFakeTimers()

    async function verifyAppendPreservesInFlightWidth(mode: 'order' | 'auto') {
      const resizeHandlers: (() => void)[] = []
      const heldWidthCallbacks: ((res: unknown) => void)[] = []
      let widthQueryCount = 0

      ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
        let queryKind: 'width' | 'columns' = 'width'
        const query: MockWaterfallQuery = {
          in: vi.fn(() => query),
          select: vi.fn(() => {
            queryKind = 'width'
            return { boundingClientRect: vi.fn(() => query) }
          }),
          selectAll: vi.fn(() => {
            queryKind = 'columns'
            return { boundingClientRect: vi.fn(() => query) }
          }),
          exec: vi.fn((cb: (res: unknown) => void) => {
            if (queryKind === 'width') {
              widthQueryCount++
              if (widthQueryCount === 1) {
                cb([{ width: 390 }])
              } else {
                heldWidthCallbacks.push(cb)
              }
              return
            }
            cb([[{ height: 100 }, { height: 100 }]])
          })
        }
        return query
      })
      ;(globalThis as any).uni.onWindowResize = vi.fn((fn: () => void) => {
        resizeHandlers.push(fn)
      })
      ;(globalThis as any).uni.offWindowResize = vi.fn()

      const initialList = [
        { id: 1, title: 'A', height: 120 },
        { id: 2, title: 'B', height: 140 },
        { id: 3, title: 'C', height: 110 }
      ]
      const wrapper = mount(WdWaterfall, {
        props: {
          column: { 0: 2, 600: 3 },
          mode,
          heightKey: mode === 'auto' ? 'height' : '',
          list: initialList
        },
        slots: createSlot()
      })
      await vi.advanceTimersByTimeAsync(0)
      expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)

      // 触发 resize 并卡住在途容器宽度回调
      resizeHandlers.at(-1)?.()
      await vi.advanceTimersByTimeAsync(120)
      expect(heldWidthCallbacks).toHaveLength(1)

      // 在宽度查询在途时同步增量追加普通项
      await wrapper.setProps({
        list: [...initialList, { id: 4, title: 'D', height: 130 }]
      })
      expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)

      // 交付 390 -> 800 的容器宽度，应切换为 3 列并包含全部 4 项
      heldWidthCallbacks[0]?.([{ width: 800 }])
      await vi.advanceTimersByTimeAsync(0)
      await nextTick()
      expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(3)
      expect(getColumnCardIds(wrapper).flat().sort()).toEqual(['1', '2', '3', '4'])

      wrapper.unmount()
    }

    await verifyAppendPreservesInFlightWidth('order')
    await verifyAppendPreservesInFlightWidth('auto')
  })

  test('最后一张图片在最终列高测量在途时 notifyLoad，退出处理后补测一次且不重复发 load-end', async () => {
    vi.useFakeTimers()
    const heldMeasureCallbacks: ((res: unknown) => void)[] = []

    ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
      const query: MockWaterfallQuery = {
        in: vi.fn(() => query),
        select: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        selectAll: vi.fn(() => ({
          boundingClientRect: vi.fn(() => query)
        })),
        exec: vi.fn((cb: (res: unknown) => void) => {
          heldMeasureCallbacks.push(cb)
        })
      }
      return query
    })

    const wrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        mode: 'height',
        waitLoad: true,
        maxWait: 1000,
        list: [
          { id: 1, title: 'A' },
          { id: 2, title: 'B' }
        ]
      },
      slots: createSlot()
    })

    // 推进至最终列高测量进入在途状态（回调尚未返回）
    await vi.advanceTimersByTimeAsync(0)
    expect(heldMeasureCallbacks).toHaveLength(1)
    expect(wrapper.emitted('load-end')).toBeUndefined()

    const vm = wrapper.vm as unknown as WaterfallExpose
    // 在最终列高测量回调尚未返回时，全部图片触发 notifyLoad 使挂起令牌归零
    vm.notifyLoad(tokenFor(wrapper, '1'))
    vm.notifyLoad(tokenFor(wrapper, '2'))

    // 释放本轮最终列高测量（返回图片加载前旧高度），应触发一次 load-end 并安排一次空闲补测
    heldMeasureCallbacks[0]?.([[{ height: 210 }, { height: 145 }]])
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.emitted('load-end')).toHaveLength(1)
    expect(vm.getColumnHeights()).toEqual([210, 145])
    expect(heldMeasureCallbacks).toHaveLength(2)

    // 释放补测回调（返回图片加载后真实高度），缓存更新且不重复发 load-end
    heldMeasureCallbacks[1]?.([[{ height: 360 }, { height: 290 }]])
    await vi.advanceTimersByTimeAsync(0)
    expect(vm.getColumnHeights()).toEqual([360, 290])
    expect(wrapper.emitted('load-end')).toHaveLength(1)

    // 若补测期间发生 relayout（generation 变更），过期补测返回不得覆盖新布局缓存
    heldMeasureCallbacks.length = 0
    await wrapper.setProps({
      list: [
        { id: 10, title: 'X' },
        { id: 11, title: 'Y' }
      ]
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(heldMeasureCallbacks).toHaveLength(1)
    vm.notifyLoad(tokenFor(wrapper, '10'))
    vm.notifyLoad(tokenFor(wrapper, '11'))
    heldMeasureCallbacks[0]?.([[{ height: 180 }, { height: 160 }]])
    await vi.advanceTimersByTimeAsync(0)
    expect(heldMeasureCallbacks).toHaveLength(2)

    // 在补测返回前整体切换为预估策略并重置数据
    await wrapper.setProps({
      mode: 'auto',
      heightKey: 'height',
      list: [
        { id: 20, title: 'New1', height: 220 },
        { id: 21, title: 'New2', height: 120 }
      ]
    })
    expect(vm.getColumnHeights()).toEqual([220, 120])

    // 过期补测迟到返回，不得覆盖新布局的 [220, 120]
    heldMeasureCallbacks[1]?.([[{ height: 999 }, { height: 888 }]])
    await vi.advanceTimersByTimeAsync(0)
    expect(vm.getColumnHeights()).toEqual([220, 120])

    wrapper.unmount()

    // 若记录了在途补测意图后立即卸载，释放旧测量回调不得再触发补测
    heldMeasureCallbacks.length = 0
    const teardownWrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        mode: 'height',
        waitLoad: true,
        maxWait: 1000,
        list: [
          { id: 30, title: 'T1' },
          { id: 31, title: 'T2' }
        ]
      },
      slots: createSlot()
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(heldMeasureCallbacks).toHaveLength(1)
    const teardownVm = teardownWrapper.vm as unknown as WaterfallExpose
    teardownVm.notifyLoad(tokenFor(teardownWrapper, '30'))
    teardownVm.notifyLoad(tokenFor(teardownWrapper, '31'))
    teardownWrapper.unmount()
    heldMeasureCallbacks[0]?.([[{ height: 210 }, { height: 145 }]])
    await vi.advanceTimersByTimeAsync(0)
    expect(heldMeasureCallbacks).toHaveLength(1)
  })

  test('响应式宽度查询乱序返回（B→A / A→B）、最新请求失败、切固定列数与卸载均不受旧回调污染', async () => {
    vi.useFakeTimers()
    const resizeHandlers: (() => void)[] = []
    const heldWidthCallbacks: ((res: unknown) => void)[] = []
    let widthQueryCount = 0

    ;(globalThis as any).uni.createSelectorQuery = vi.fn(() => {
      let queryKind: 'width' | 'columns' = 'width'
      const query: MockWaterfallQuery = {
        in: vi.fn(() => query),
        select: vi.fn(() => {
          queryKind = 'width'
          return { boundingClientRect: vi.fn(() => query) }
        }),
        selectAll: vi.fn(() => {
          queryKind = 'columns'
          return { boundingClientRect: vi.fn(() => query) }
        }),
        exec: vi.fn((cb: (res: unknown) => void) => {
          if (queryKind === 'width') {
            widthQueryCount++
            if (widthQueryCount === 1) {
              cb([{ width: 390 }])
            } else {
              heldWidthCallbacks.push(cb)
            }
            return
          }
          cb([[{ height: 100 }, { height: 100 }]])
        })
      }
      return query
    })
    ;(globalThis as any).uni.onWindowResize = vi.fn((fn: () => void) => {
      resizeHandlers.push(fn)
    })
    ;(globalThis as any).uni.offWindowResize = vi.fn()

    const list = [
      { id: 1, title: 'A', height: 120 },
      { id: 2, title: 'B', height: 140 },
      { id: 3, title: 'C', height: 110 },
      { id: 4, title: 'D', height: 130 }
    ]
    const wrapper = mount(WdWaterfall, {
      props: {
        column: { 0: 2, 600: 3 },
        heightKey: 'height',
        list
      },
      slots: createSlot()
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)

    // 1. 乱序 B→A：先发 A，再发 B；B 先返回 800 切为 3 列，旧 A 后返回 450 不得回退 2 列
    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    expect(heldWidthCallbacks).toHaveLength(2)

    const [cbA1, cbB1] = heldWidthCallbacks.splice(0, 2)
    cbB1?.([{ width: 800 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(3)

    cbA1?.([{ width: 450 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(3)

    // 2. 顺序 A→B（A 已被 B 取代）：先回到 390（2 列），再发 A、B；旧 A 先返回 800 不得提前切列，新 B 返回 800 才切为 3 列
    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    heldWidthCallbacks.shift()?.([{ width: 390 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)

    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    expect(heldWidthCallbacks).toHaveLength(2)

    const [cbA2, cbB2] = heldWidthCallbacks.splice(0, 2)
    cbA2?.([{ width: 800 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)

    cbB2?.([{ width: 800 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(3)

    // 3. 最新请求 B 失败（返回 null），旧 A 返回 450 不得覆盖当前有效 3 列
    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    expect(heldWidthCallbacks).toHaveLength(2)

    const [cbA3, cbB3] = heldWidthCallbacks.splice(0, 2)
    cbB3?.([null])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(3)

    cbA3?.([{ width: 450 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(3)

    // 4. 在途宽度查询期间切为固定列数 4，释放旧回调不得影响固定列数
    resizeHandlers.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    expect(heldWidthCallbacks).toHaveLength(1)
    const cbFixed = heldWidthCallbacks.shift()
    await wrapper.setProps({ column: 4 })
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(4)
    cbFixed?.([{ width: 390 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(4)

    // 5. 卸载期间释放仍在途的宽度回调无异常
    await wrapper.setProps({ column: { 0: 2, 600: 3 } })
    await vi.advanceTimersByTimeAsync(0)
    expect(heldWidthCallbacks).toHaveLength(1)
    const cbTeardown = heldWidthCallbacks.shift()
    wrapper.unmount()
    expect(() => cbTeardown?.([{ width: 800 }])).not.toThrow()
    await vi.advanceTimersByTimeAsync(0)
  })

  test('引擎辅助函数覆盖边界输入', () => {
    expect(normalizeColumnCount(2.9)).toBe(2)
    expect(normalizeColumnCount(-3)).toBe(1)
    expect(normalizeColumnCount(Infinity)).toBe(2)
    expect(normalizeColumnCount({ 0: 2, 600: 3, 960: 4 }, 650)).toBe(3)
    expect(normalizeColumnCount({}, 800)).toBe(2)

    expect(normalizeAddTime(-10)).toBe(0)
    expect(normalizeAddTime(Number.NaN)).toBe(0)
    expect(normalizeAddTime(50)).toBe(50)

    expect(resolveNumericGap('16rpx')).toBe(16)
    expect(resolveNumericGap('invalid')).toBe(0)
    expect(resolveNumericGap(-5)).toBe(0)

    expect(isZeroGapValue('')).toBe(true)
    expect(isZeroGapValue('0')).toBe(true)
    expect(isZeroGapValue('0px')).toBe(true)
    expect(isZeroGapValue('0.0rpx')).toBe(true)
    expect(isZeroGapValue('8px')).toBe(false)
    expect(isZeroGapValue('var(--gap)')).toBe(false)

    expect(findShortestColumnIndex([])).toBe(0)
    expect(findShortestColumnIndex([20, 10, 10])).toBe(1)

    const entries = buildEntries([{ id: 1 }, { id: 1 }, { title: 'no-id', fullWidth: true }], 'id', 'fullWidth')
    expect(entries.map((e) => e.key)).toEqual(['id:1', 'id:1#1', '__idx_2'])
    expect(entries[2].isSpan).toBe(true)

    expect(computeDiffPlan([], entries).type).toBe('reset')
    expect(computeDiffPlan(['id:1', 'id:2'], []).type).toBe('empty')

    const merged = normalizeSections(
      [
        { type: 'masonry', key: 'm0', columns: [[], []] },
        { type: 'masonry', key: 'm1', columns: [[entries[0]], []] },
        { type: 'masonry', key: 'm2', columns: [[], [entries[1]]] }
      ],
      2
    )
    expect(merged).toHaveLength(1)
    expect(merged[0].key).toBe('m1')
    expect(merged[0].columns[0].map((e) => e.key)).toEqual(['id:1'])
    expect(merged[0].columns[1].map((e) => e.key)).toEqual(['id:1#1'])
  })
})

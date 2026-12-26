import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdWaterfall from '../uni_modules/wot-ui-x/components/wd-waterfall/wd-waterfall.vue'
import {
  buildEntries,
  computeDiffPlan,
  findShortestColumnIndex,
  isZeroGapValue,
  normalizeAddTime,
  normalizeColumnCount,
  normalizeSections,
  resolveNumericGap
} from '../uni_modules/wot-ui-x/components/wd-waterfall/engine'
import type { WaterfallExpose, WaterfallItem } from '../uni_modules/wot-ui-x/components/wd-waterfall/types'

const originalUni = Object.getOwnPropertyDescriptor(globalThis, 'uni')

afterEach(() => {
  vi.useRealTimers()
  if (originalUni) Object.defineProperty(globalThis, 'uni', originalUni)
  else Reflect.deleteProperty(globalThis, 'uni')
})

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
          class: 'x-card',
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

function getColumnCardIds(wrapper: VueWrapper): string[][] {
  return wrapper.findAll('.wd-waterfall__column').map((col) => col.findAll('.x-card').map((card) => card.attributes('data-id') ?? ''))
}

function tokenFor(wrapper: ReturnType<typeof mount>, id: string): string {
  const token = wrapper.get(`[data-id="${id}"]`).attributes('data-load-token')
  if (!token) throw new Error(`Missing loadToken for item ${id}`)
  return token
}

describe('WdWaterfall (Wot UI X Vapor)', () => {
  // 先在内层卸载组件，保证取消窗口监听时仍能访问当前用例的 uni。
  enableAutoUnmount(afterEach)

  it('默认渲染两列并正确应用间距与外部样式类', () => {
    const wrapper = mount(WdWaterfall, {
      props: {
        customClass: 'x-waterfall-root',
        customStyle: 'padding: 12px;',
        customColumnClass: 'x-col',
        customItemClass: 'x-item',
        columnGap: 12,
        rowGap: 10,
        heightKey: 'height',
        list: [
          { id: 1, title: 'A', height: 100 },
          { id: 2, title: 'B', height: 100 },
          { id: 3, title: 'C', height: 100 }
        ]
      },
      slots: createSlot()
    })

    expect(wrapper.classes()).toContain('wd-waterfall')
    expect(wrapper.classes()).toContain('x-waterfall-root')
    expect(wrapper.attributes('style')).toContain('padding: 12px')

    const cols = wrapper.findAll('.wd-waterfall__column')
    expect(cols).toHaveLength(2)
    expect(cols[0]?.classes()).toContain('x-col')
    expect(cols[0]?.attributes('style') ?? '').toBe('')
    expect(cols[1]?.attributes('style')).toContain('margin-left: 12px')

    const col0Items = cols[0]?.findAll('.wd-waterfall__item') ?? []
    expect(col0Items).toHaveLength(2)
    expect(col0Items[0]?.classes()).toContain('x-item')
    expect(col0Items[0]?.attributes('style') ?? '').toBe('')
    expect(col0Items[1]?.attributes('style')).toContain('margin-top: 10px')
  })

  it('支持 auto 预估高度、宽高比、order 顺序模式与响应式断点防抖', async ({ onTestFinished }) => {
    vi.useFakeTimers()
    let width = 390
    const resizeCallbacks: (() => void)[] = []
    const offWindowResize = vi.fn()
    onTestFinished(() => {
      expect(offWindowResize).toHaveBeenCalledTimes(1)
      expect(offWindowResize).toHaveBeenCalledWith(resizeCallbacks[0])
    })
    let queryCount = 0
    ;(globalThis as Record<string, unknown>).uni = {
      createSelectorQuery: vi.fn(() => {
        queryCount++
        const query: {
          in: () => typeof query
          select: () => { boundingClientRect: () => typeof query }
          selectAll: () => { boundingClientRect: () => typeof query }
          exec: (cb: (res: unknown) => void) => void
        } = {
          in: vi.fn(() => query),
          select: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
          selectAll: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
          exec: vi.fn((cb: (res: unknown) => void) => cb([{ width }]))
        }
        return query
      }),
      onWindowResize: vi.fn((cb: () => void) => {
        resizeCallbacks.push(cb)
      }),
      offWindowResize
    }

    const ratioWrapper = mount(WdWaterfall, {
      props: {
        column: { 0: 2, 600: 3 },
        widthKey: 'width',
        heightKey: 'height',
        list: [
          { id: 1, title: 'Tall', width: 200, height: 600 },
          { id: 2, title: 'Wide', width: 400, height: 200 },
          { id: 3, title: 'Square', width: 300, height: 300 }
        ]
      },
      slots: createSlot()
    })
    await nextTick()
    expect(getColumnCardIds(ratioWrapper)).toEqual([['1'], ['2', '3']])
    expect(resizeCallbacks).toHaveLength(1)
    const initialQueries = queryCount

    width = 680
    resizeCallbacks.forEach((cb) => cb())
    resizeCallbacks.forEach((cb) => cb())
    expect(queryCount).toBe(initialQueries)
    await vi.advanceTimersByTimeAsync(120)
    await nextTick()
    await nextTick()
    expect(queryCount).toBe(initialQueries + 1)
    expect(ratioWrapper.findAll('.wd-waterfall__column')).toHaveLength(3)

    const orderWrapper = mount(WdWaterfall, {
      props: {
        column: 3,
        mode: 'order',
        list: [
          { id: 1, title: '1' },
          { id: 2, title: '2' },
          { id: 3, title: '3' },
          { id: 4, title: '4' }
        ]
      },
      slots: createSlot()
    })
    expect(getColumnCardIds(orderWrapper)).toEqual([['1', '4'], ['2'], ['3']])
  })

  it('支持 spanKey 通栏跨列分段与 useColumnSlot 按列插槽', async () => {
    const list = [
      { id: 1, title: 'Top1', height: 120 },
      { id: 2, title: 'Top2', height: 100 },
      { id: 3, title: 'Banner', height: 80, fullWidth: true },
      { id: 4, title: 'Bottom1', height: 110 }
    ]
    const spanWrapper = mount(WdWaterfall, {
      props: { list, column: 2, heightKey: 'height', spanKey: 'fullWidth' },
      slots: {
        ...createSlot(),
        span: ({ item }: { item: WaterfallItem }) => h('div', { class: 'x-banner' }, String(item.title))
      }
    })
    expect(spanWrapper.findAll('.wd-waterfall__section')).toHaveLength(3)
    expect(spanWrapper.find('.x-banner').text()).toBe('Banner')
    await spanWrapper.find('.wd-waterfall__span').trigger('click')
    expect(spanWrapper.emitted('item-click')?.[0]?.[0]).toMatchObject({ isSpan: true, index: 2 })

    // 删除通栏项后前后多列分段自动合并，且追加新项不复活已删通栏项
    const spanVm = spanWrapper.vm as unknown as WaterfallExpose
    expect(spanVm.remove(3)).toBe(true)
    await nextTick()
    expect(spanWrapper.findAll('.wd-waterfall__section')).toHaveLength(1)
    expect(getColumnCardIds(spanWrapper)).toEqual([['1', '4'], ['2']])

    await spanWrapper.setProps({
      list: [...list, { id: 5, title: 'Bottom2', height: 90 }]
    })
    expect(spanWrapper.find('.x-banner').exists()).toBe(false)
    expect(getColumnCardIds(spanWrapper)).toEqual([
      ['1', '4'],
      ['2', '5']
    ])

    const slotWrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        useColumnSlot: true,
        heightKey: 'height',
        list: [
          { id: 1, title: 'L1', height: 200 },
          { id: 2, title: 'R1', height: 100 },
          { id: 3, title: 'R2', height: 100 }
        ]
      },
      slots: {
        left: ({ list: items }: { list: WaterfallItem[] }) => h('div', { class: 'x-left' }, items.map((i) => i.title).join(',')),
        right: ({ list: items }: { list: WaterfallItem[] }) => h('div', { class: 'x-right' }, items.map((i) => i.title).join(','))
      }
    })
    expect(slotWrapper.find('.x-left').text()).toBe('L1')
    expect(slotWrapper.find('.x-right').text()).toBe('R1,R2')
  })

  it('支持增量追加、局部删除、全量替换及动态列数切换', async () => {
    const wrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        heightKey: 'height',
        list: [
          { id: 1, title: 'A', height: 240 },
          { id: 2, title: 'B', height: 100 },
          { id: 3, title: 'C', height: 100 }
        ]
      },
      slots: createSlot()
    })

    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2', '3']])

    await wrapper.setProps({
      list: [
        { id: 1, title: 'A', height: 240 },
        { id: 2, title: 'B', height: 100 },
        { id: 3, title: 'C', height: 100 },
        { id: 4, title: 'D', height: 120 }
      ]
    })
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2', '3', '4']])

    await wrapper.setProps({
      list: [
        { id: 1, title: 'A', height: 240 },
        { id: 3, title: 'C', height: 100 },
        { id: 4, title: 'D', height: 120 }
      ]
    })
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['3', '4']])

    await wrapper.setProps({ column: 3 })
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['3'], ['4']])
  })

  it('mode="height" + waitLoad 通过公开 createSelectorQuery 与 notifyLoad 联动测量', async () => {
    vi.useFakeTimers()
    let step = 0
    const responses = [
      [{ height: 280 }, { height: 110 }],
      [{ height: 280 }, { height: 340 }]
    ]

    ;(globalThis as Record<string, unknown>).uni = {
      createSelectorQuery: vi.fn(() => {
        const query: {
          in: () => typeof query
          select: () => { boundingClientRect: () => typeof query }
          selectAll: () => { boundingClientRect: () => typeof query }
          exec: (cb: (res: unknown) => void) => void
        } = {
          in: vi.fn(() => query),
          select: vi.fn(() => ({
            boundingClientRect: vi.fn(() => query)
          })),
          selectAll: vi.fn(() => ({
            boundingClientRect: vi.fn(() => query)
          })),
          exec: vi.fn((cb: (res: unknown) => void) => {
            cb([responses[step++] ?? [{ height: 280 }, { height: 340 }]])
          })
        }
        return query
      })
    }

    const wrapper = mount(WdWaterfall, {
      props: {
        column: 2,
        mode: 'height',
        waitLoad: true,
        maxWait: 1000,
        list: [
          { id: 1, title: '1' },
          { id: 2, title: '2' },
          { id: 3, title: '3' },
          { id: 4, title: '4' }
        ]
      },
      slots: createSlot()
    })

    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2']])
    await nextTick()

    const vm = wrapper.vm as unknown as WaterfallExpose
    // 首批 2 项需 2 次 notifyLoad 才推进
    const firstToken = tokenFor(wrapper, '1')
    vm.notifyLoad(firstToken)
    vm.notifyLoad(firstToken)
    await Promise.resolve()
    await nextTick()
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2']])

    const secondToken = tokenFor(wrapper, '2')
    vm.notifyLoad(secondToken)
    await vi.advanceTimersByTimeAsync(0)
    expect(getColumnCardIds(wrapper)).toEqual([['1'], ['2', '3']])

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
  })

  it('首批超时后的迟到通知不能为下一张卡片放行', async () => {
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

  it('auto 模式下带预估高度的新条目不能插到待排通栏之前', async () => {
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

  it('相同 ID 切换通栏标识时双向更新分段和插槽', async () => {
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

  it('同步分栏模式下开启 waitLoad 不生成孤儿令牌，且原地更新触发 change', async () => {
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
          return h('div', { class: 'x-card', 'data-id': String(item.id) }, String(item.title))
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

  it('mode="height" 批次结束前会刷新最终列高，且 waitLoad 末批 notifyLoad 归零后再次刷新列高缓存', async () => {
    vi.useFakeTimers()
    let currentHeights = [{ height: 210 }, { height: 145 }]
    ;(globalThis as Record<string, unknown>).uni = {
      createSelectorQuery: vi.fn(() => {
        const query: {
          in: () => typeof query
          select: () => { boundingClientRect: () => typeof query }
          selectAll: () => { boundingClientRect: () => typeof query }
          exec: (cb: (res: unknown) => void) => void
        } = {
          in: vi.fn(() => query),
          select: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
          selectAll: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
          exec: vi.fn((cb: (res: unknown) => void) => cb([currentHeights]))
        }
        return query
      })
    }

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
    ;(globalThis as Record<string, unknown>).uni = {
      createSelectorQuery: vi.fn(() => {
        const query: {
          in: () => typeof query
          select: () => { boundingClientRect: () => typeof query }
          selectAll: () => { boundingClientRect: () => typeof query }
          exec: (cb: (res: unknown) => void) => void
        } = {
          in: vi.fn(() => query),
          select: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
          selectAll: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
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
    }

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
    expect(switchVm.getColumnHeights()).toEqual([508, 100])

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

  it('order / estimate 增量追加不会取消在途响应式宽度查询（显式 hold/release 回调）', async () => {
    vi.useFakeTimers()

    async function verifyAppendPreservesInFlightWidth(mode: 'order' | 'auto') {
      const resizeCallbacks: (() => void)[] = []
      const heldWidthCallbacks: ((res: unknown) => void)[] = []
      let widthQueryCount = 0

      ;(globalThis as Record<string, unknown>).uni = {
        createSelectorQuery: vi.fn(() => {
          let queryKind: 'width' | 'columns' = 'width'
          const query: {
            in: () => typeof query
            select: () => { boundingClientRect: () => typeof query }
            selectAll: () => { boundingClientRect: () => typeof query }
            exec: (cb: (res: unknown) => void) => void
          } = {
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
        }),
        onWindowResize: vi.fn((cb: () => void) => {
          resizeCallbacks.push(cb)
        }),
        offWindowResize: vi.fn()
      }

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
      resizeCallbacks.at(-1)?.()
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

  it('最后一张图片在最终列高测量在途时 notifyLoad，退出处理后补测一次且不重复发 load-end', async () => {
    vi.useFakeTimers()
    const heldMeasureCallbacks: ((res: unknown) => void)[] = []

    ;(globalThis as Record<string, unknown>).uni = {
      createSelectorQuery: vi.fn(() => {
        const query: {
          in: () => typeof query
          select: () => { boundingClientRect: () => typeof query }
          selectAll: () => { boundingClientRect: () => typeof query }
          exec: (cb: (res: unknown) => void) => void
        } = {
          in: vi.fn(() => query),
          select: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
          selectAll: vi.fn(() => ({ boundingClientRect: vi.fn(() => query) })),
          exec: vi.fn((cb: (res: unknown) => void) => {
            heldMeasureCallbacks.push(cb)
          })
        }
        return query
      })
    }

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

    // 若补测期间发生策略切换/重置（generation 变更），过期补测返回不得覆盖新布局缓存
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

    await wrapper.setProps({
      mode: 'auto',
      heightKey: 'height',
      list: [
        { id: 20, title: 'New1', height: 220 },
        { id: 21, title: 'New2', height: 120 }
      ]
    })
    expect(vm.getColumnHeights()).toEqual([220, 120])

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

  it('响应式宽度查询乱序返回（B→A / A→B）、最新请求失败、切固定列数与卸载均不受旧回调污染', async () => {
    vi.useFakeTimers()
    const resizeCallbacks: (() => void)[] = []
    const heldWidthCallbacks: ((res: unknown) => void)[] = []
    let widthQueryCount = 0

    ;(globalThis as Record<string, unknown>).uni = {
      createSelectorQuery: vi.fn(() => {
        let queryKind: 'width' | 'columns' = 'width'
        const query: {
          in: () => typeof query
          select: () => { boundingClientRect: () => typeof query }
          selectAll: () => { boundingClientRect: () => typeof query }
          exec: (cb: (res: unknown) => void) => void
        } = {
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
      }),
      onWindowResize: vi.fn((cb: () => void) => {
        resizeCallbacks.push(cb)
      }),
      offWindowResize: vi.fn()
    }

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
    resizeCallbacks.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    resizeCallbacks.at(-1)?.()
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
    resizeCallbacks.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    heldWidthCallbacks.shift()?.([{ width: 390 }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(wrapper.findAll('.wd-waterfall__column')).toHaveLength(2)

    resizeCallbacks.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    resizeCallbacks.at(-1)?.()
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
    resizeCallbacks.at(-1)?.()
    await vi.advanceTimersByTimeAsync(120)
    resizeCallbacks.at(-1)?.()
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
    resizeCallbacks.at(-1)?.()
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

  it('引擎辅助函数满足边界条件', () => {
    expect(normalizeColumnCount(0)).toBe(1)
    expect(normalizeColumnCount(Number.NaN)).toBe(2)
    expect(normalizeColumnCount({ 0: 2, 768: 4 }, 800)).toBe(4)
    expect(normalizeAddTime(-1)).toBe(0)
    expect(resolveNumericGap('12px')).toBe(12)
    expect(isZeroGapValue('0px')).toBe(true)
    expect(isZeroGapValue('8px')).toBe(false)
    expect(findShortestColumnIndex([50, 20, 20])).toBe(1)
    const entries = buildEntries([{ id: 1 }, { id: 1 }, { fullWidth: true }], 'id', 'fullWidth')
    expect(entries.map((e) => e.key)).toEqual(['id:1', 'id:1#1', '__idx_2'])
    expect(computeDiffPlan(['id:1'], []).type).toBe('empty')
    const merged = normalizeSections(
      [
        { type: 'masonry', key: 'm0', columns: [[], []] },
        { type: 'masonry', key: 'm1', columns: [[entries[0]!], []] },
        { type: 'masonry', key: 'm2', columns: [[], [entries[1]!]] }
      ],
      2
    )
    expect(merged).toHaveLength(1)
  })
})

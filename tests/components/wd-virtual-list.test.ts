import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdVirtualList from '@/uni_modules/wot-ui/components/wd-virtual-list/wd-virtual-list.vue'
import {
  buildCircularSlots,
  buildVisibleItems,
  clampScrollTop,
  computeScrollTargetForIndex,
  computeVirtualWindow,
  DEFAULT_BUFFER,
  DEFAULT_ITEM_HEIGHT,
  parseLengthPx,
  resolveBuffer,
  resolveItemHeight,
  resolveItemKey,
  resolveItemType
} from '@/uni_modules/wot-ui/components/wd-virtual-list/engine'

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  props: {
    scrollTop: { type: Number, default: 0 },
    scrollY: { type: Boolean, default: true },
    scrollWithAnimation: { type: Boolean, default: false },
    upperThreshold: { type: Number, default: 50 },
    lowerThreshold: { type: Number, default: 50 },
    showScrollbar: { type: Boolean, default: true },
    bounces: { type: Boolean, default: true }
  },
  emits: ['scroll', 'scrolltoupper', 'scrolltolower'],
  template: '<div class="wd-virtual-list__scroll" :data-scroll-top="scrollTop"><slot /></div>'
})

const StatefulBadge = defineComponent({
  name: 'StatefulBadge',
  props: {
    itemId: { type: String, required: true }
  },
  setup(props) {
    const localCount = ref(0)
    return () =>
      h(
        'button',
        {
          class: 'stateful-badge',
          'data-item-id': props.itemId,
          'data-local-count': String(localCount.value),
          onClick: () => {
            localCount.value += 1
          }
        },
        `${props.itemId}:${localCount.value}`
      )
  }
})

describe('wd-virtual-list pure engine', () => {
  test('parseLengthPx & resolveItemHeight 支持 number / px / rpx 及非法值回退', () => {
    expect(parseLengthPx(64)).toBe(64)
    expect(parseLengthPx('80px')).toBe(80)
    expect(parseLengthPx('100rpx', 375)).toBe(50)
    expect(parseLengthPx('100rpx', 750)).toBe(100)
    expect(parseLengthPx('100%')).toBeNull()
    expect(parseLengthPx('60vh')).toBeNull()
    expect(parseLengthPx(-10)).toBeNull()
    expect(parseLengthPx(Number.NaN)).toBeNull()

    expect(resolveItemHeight(60)).toBe(60)
    expect(resolveItemHeight('72px')).toBe(72)
    expect(resolveItemHeight(0)).toBe(DEFAULT_ITEM_HEIGHT)
    expect(resolveItemHeight(-20)).toBe(DEFAULT_ITEM_HEIGHT)
    expect(resolveItemHeight('auto')).toBe(DEFAULT_ITEM_HEIGHT)
  })

  test('resolveBuffer 支持 0、小数向下取整、负数归零与非有限回退', () => {
    expect(resolveBuffer(0, 100)).toBe(0)
    expect(resolveBuffer(3.9, 100)).toBe(3)
    expect(resolveBuffer(-5, 100)).toBe(0)
    expect(resolveBuffer('4', 100)).toBe(4)
    expect(resolveBuffer(Number.NaN, 100)).toBe(DEFAULT_BUFFER)
    expect(resolveBuffer(20, 8)).toBe(8)
  })

  test('resolveItemKey 与 resolveItemType 保留 0 与稳定键，空值回退索引', () => {
    expect(resolveItemKey({ id: 0 }, 5, 'id')).toBe(0)
    expect(resolveItemKey({ id: 'k-1' }, 2, 'id')).toBe('k-1')
    expect(resolveItemKey({ id: '' }, 2, 'id')).toBe(2)
    expect(resolveItemKey({ id: null }, 3, 'id')).toBe(3)
    expect(resolveItemKey({ code: 'A9' }, 1, (item) => item.code)).toBe('A9')
    expect(resolveItemKey('plain', 4)).toBe(4)

    expect(resolveItemType({ kind: 2 }, 0, (item) => item.kind)).toBe(2)
    expect(resolveItemType({}, 0, 'card')).toBe('card')
    expect(resolveItemType({}, 0)).toBe(0)
  })

  test('computeVirtualWindow 对 10000 项在任意位置保持有界渲染与无槽位冲突', () => {
    const total = 10000
    const itemHeight = 60
    const viewportHeight = 300
    const buffer = 5
    const maxScrollTop = total * itemHeight - viewportHeight

    const positions = [0, 1, 59, 60, 125, 12345, 299999, maxScrollTop - 1, maxScrollTop, maxScrollTop + 5000]
    for (const pos of positions) {
      const win = computeVirtualWindow({ total, scrollTop: pos, viewportHeight, itemHeight, buffer })
      expect(win.totalHeight).toBe(600000)
      expect(win.renderedCount).toBeLessThanOrEqual(win.slotCount)
      expect(win.renderedCount).toBeLessThanOrEqual(17)
      expect(win.startIndex).toBeGreaterThanOrEqual(0)
      expect(win.endIndex).toBeLessThan(total)
      expect(win.clampedScrollTop).toBe(clampScrollTop(pos, 600000, viewportHeight))

      const items = buildVisibleItems(
        Array.from({ length: total }, (_, i) => ({ id: `k-${i}` })),
        win.startIndex,
        win.endIndex,
        itemHeight,
        'id'
      )
      const circular = buildCircularSlots(items, win.slotCount)
      expect(circular.length).toBe(win.slotCount)
      expect(circular.map((s) => s.renderKey)).toEqual(Array.from({ length: win.slotCount }, (_, idx) => idx))
      const activeCount = circular.filter((s) => s.active).length
      expect(activeCount).toBe(items.length)
    }

    // 反转重排后微信循环槽位的 renderKey 保持固定槽位下标，同时保留稳定业务 key，避免微信同名作用域插槽碰撞丢项
    const reversedVisible = buildVisibleItems(Array.from({ length: 6 }, (_, i) => ({ id: `m-${i}` })).reverse(), 0, 5, itemHeight, 'id')
    const reversedCircular = buildCircularSlots(reversedVisible, 6)
    expect(reversedCircular.map((s) => s.renderKey)).toEqual([0, 1, 2, 3, 4, 5])
    expect(reversedCircular.map((s) => s.key)).toEqual(['m-5', 'm-4', 'm-3', 'm-2', 'm-1', 'm-0'])
  })

  test('computeScrollTargetForIndex 精确支持 start / center / end / nearest', () => {
    const base = { total: 100, itemHeight: 50, viewportHeight: 200 }
    expect(computeScrollTargetForIndex({ ...base, index: 10, align: 'start' })).toBe(500)
    expect(computeScrollTargetForIndex({ ...base, index: 10, align: 'center' })).toBe(425)
    expect(computeScrollTargetForIndex({ ...base, index: 10, align: 'end' })).toBe(350)
    // 目标项已在视口内（scrollTop=400 覆盖 400..600，index=10 位于 500..550）
    expect(computeScrollTargetForIndex({ ...base, index: 10, currentScrollTop: 400, align: 'nearest' })).toBe(400)
    // 目标项在视口上方
    expect(computeScrollTargetForIndex({ ...base, index: 5, currentScrollTop: 400, align: 'nearest' })).toBe(250)
    // 目标项在视口下方
    expect(computeScrollTargetForIndex({ ...base, index: 20, currentScrollTop: 400, align: 'nearest' })).toBe(850)
    // 越界索引自动夹紧到首尾
    expect(computeScrollTargetForIndex({ ...base, index: -10, align: 'start' })).toBe(0)
    expect(computeScrollTargetForIndex({ ...base, index: 9999, align: 'start' })).toBe(4800)
  })
})

function mockSelectorQueryHeight(height: number) {
  return vi.spyOn(uni, 'createSelectorQuery').mockImplementation(() => {
    let cb: ((rect: any) => void) | null = null
    const query: any = {
      in: vi.fn(() => query),
      select: vi.fn(() => query),
      boundingClientRect: vi.fn((fn: (rect: any) => void) => {
        cb = fn
        return query
      }),
      exec: vi.fn(() => {
        cb?.({ height })
      })
    }
    return query
  })
}

describe('WdVirtualList 组件契约', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSelectorQueryHeight(0)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('10000 项初始渲染节点有界且总占位高度精确', async () => {
    const data = Array.from({ length: 10000 }, (_, i) => ({ id: `row-${i}`, title: `Row ${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 64, height: 320, buffer: 5, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item, index }: { item: { id: string; title: string }; index: number }) =>
          h('div', { class: 'row-content', 'data-id': item.id }, `${index}:${item.title}`)
      }
    })
    await nextTick()

    const phantom = wrapper.get('.wd-virtual-list__phantom')
    expect(phantom.attributes('style')).toContain('height: 640000px')

    const rendered = wrapper.findAll('.row-content')
    expect(rendered.length).toBe(10)
    expect(rendered[0].text()).toBe('0:Row 0')
    expect(rendered[rendered.length - 1].text()).toBe('9:Row 9')
  })

  test('反复快速滚动与 scrollToIndex / scrollToTop / scrollToBottom 精确定位', async () => {
    const data = Array.from({ length: 10000 }, (_, i) => ({ id: `row-${i}`, title: `Row ${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 250, buffer: 4, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('div', { class: 'row-content' }, item.title)
      }
    })
    await nextTick()
    const vm = wrapper.vm as any

    const midOffset = vm.scrollToIndex(5000, { align: 'start' })
    await nextTick()
    expect(midOffset).toBe(250000)
    expect(vm.getScrollOffset()).toBe(250000)
    expect(wrapper.findAll('.row-content').length).toBeLessThanOrEqual(15)
    expect(wrapper.findAll('.row-content').some((n) => n.text() === 'Row 5000')).toBe(true)

    const bottomOffset = vm.scrollToBottom()
    await nextTick()
    expect(bottomOffset).toBe(10000 * 50 - 250)
    expect(wrapper.findAll('.row-content').some((n) => n.text() === 'Row 9999')).toBe(true)

    // 模拟用户手动滚动后再两次调用 scrollToTop，均能驱动 scrollTopTarget 复位到 0
    wrapper.findComponent(scrollViewStub).vm.$emit('scroll', { detail: { scrollTop: 12000 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(12000)
    expect(vm.scrollToTop()).toBe(0)
    await nextTick()
    await nextTick()
    expect(vm.getScrollOffset()).toBe(0)
    expect(wrapper.findComponent(scrollViewStub).props('scrollTop')).toBe(0)
    expect(wrapper.findAll('.row-content')[0].text()).toBe('Row 0')
  })

  test('数据缩短时自动夹紧 scrollTop 不产生空白视口，空列表渲染 empty 插槽', async () => {
    const data = ref(Array.from({ length: 200 }, (_, i) => ({ id: `k-${i}`, title: `Item ${i}` })))
    const wrapper = mount(WdVirtualList, {
      props: { data: data.value, itemHeight: 50, height: 250, buffer: 2, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('div', { class: 'row-content' }, item.title),
        empty: () => h('div', { class: 'custom-empty' }, 'Empty List')
      }
    })
    await nextTick()
    const vm = wrapper.vm as any

    vm.scrollToIndex(150)
    await nextTick()
    expect(vm.getScrollOffset()).toBe(7500)

    // 缩短到仅 4 项（总高 200 < 视口 250），scrollTop 必须夹紧至 0 且 4 项均可见
    await wrapper.setProps({ data: data.value.slice(0, 4) })
    await nextTick()
    await nextTick()
    expect(vm.getScrollOffset()).toBe(0)
    expect(wrapper.findAll('.row-content').length).toBe(4)
    expect(wrapper.findAll('.row-content')[0].text()).toBe('Item 0')

    // 清空展示 empty 插槽
    await wrapper.setProps({ data: [] })
    await nextTick()
    expect(wrapper.find('.custom-empty').exists()).toBe(true)
    expect(wrapper.findAll('.row-content').length).toBe(0)
  })

  test('重排与滚出回滚时同一业务 key 不串状态，子组件交互与外部数据保持一致', async () => {
    const list = ref(Array.from({ length: 60 }, (_, i) => ({ id: `biz-${i}`, qty: i })))
    const wrapper = mount(WdVirtualList, {
      props: { data: list.value, itemHeight: 50, height: 200, buffer: 2, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item, itemKey }: { item: { id: string; qty: number }; itemKey: string | number }) =>
          h(StatefulBadge, process.env.UNI_PLATFORM === 'mp-weixin' ? { key: itemKey, itemId: item.id } : { itemId: item.id })
      }
    })
    await nextTick()

    // 给 biz-0 点击 2 次本地状态
    const biz0Before = wrapper.get('[data-item-id="biz-0"]')
    await biz0Before.trigger('click')
    await biz0Before.trigger('click')
    expect(biz0Before.attributes('data-local-count')).toBe('2')

    // 在头部插入新项 biz-new：biz-0 移动到下标 1，biz-new 绝不继承 biz-0 的本地状态；非微信循环缓冲下 biz-0 保留本地计数
    const nextList = [{ id: 'biz-new', qty: 999 }, ...list.value]
    await wrapper.setProps({ data: nextList })
    await nextTick()
    expect(wrapper.get('[data-item-id="biz-new"]').attributes('data-local-count')).toBe('0')
    if (process.env.UNI_PLATFORM === 'mp-weixin') {
      expect(wrapper.find('[data-item-id="biz-0"]').exists()).toBe(true)
    } else {
      expect(wrapper.get('[data-item-id="biz-0"]').attributes('data-local-count')).toBe('2')
    }

    // 滚出视口再回滚，不崩溃且数据准确渲染
    const vm = wrapper.vm as any
    vm.scrollToIndex(50)
    await nextTick()
    expect(wrapper.find('[data-item-id="biz-0"]').exists()).toBe(false)
    vm.scrollToTop()
    await nextTick()
    expect(wrapper.find('[data-item-id="biz-0"]').exists()).toBe(true)
  })

  test('容器高度变化触发 resize 并更新渲染窗口，事件回调完整触发', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `r-${i}`, title: `R${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 150, buffer: 1, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('div', { class: 'row-content' }, item.title)
      }
    })
    await nextTick()
    expect(wrapper.findAll('.row-content').length).toBe(4) // 150/50 = 3 visible + 1 bottom buffer

    await wrapper.setProps({ height: 350 })
    await nextTick()
    await (wrapper.vm as any).resize()
    await nextTick()
    expect(wrapper.findAll('.row-content').length).toBe(8) // 350/50 = 7 visible + 1 bottom buffer

    await wrapper.find('.wd-virtual-list__item').trigger('click')
    expect(wrapper.emitted('item-click')?.[0]?.[0]).toEqual({
      item: data[0],
      index: 0,
      itemKey: 'r-0'
    })

    wrapper.findComponent(scrollViewStub).vm.$emit('scrolltoupper', { detail: {} })
    wrapper.findComponent(scrollViewStub).vm.$emit('scrolltolower', { detail: {} })
    expect(wrapper.emitted('scrolltoupper')?.length).toBe(1)
    expect(wrapper.emitted('scrolltolower')?.length).toBe(1)
  })

  test('重复跳转同一索引时屏蔽中间态异步回写，空列表与非空往返恢复正常', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `s-${i}`, title: `S${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 200, buffer: 2, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('div', { class: 'row-content' }, item.title),
        empty: () => h('div', { class: 'custom-empty' }, 'Empty')
      }
    })
    await nextTick()
    const vm = wrapper.vm as any

    // 首次跳转到索引 20（scrollTopTarget = 1000）
    expect(vm.scrollToIndex(20)).toBe(1000)
    await nextTick()
    // 模拟用户手动滚离至 300
    wrapper.findComponent(scrollViewStub).vm.$emit('scroll', { detail: { scrollTop: 300 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(300)

    // 再次跳转到同一索引 20（二段同步：300 -> nextTick -> 1000）
    expect(vm.scrollToIndex(20)).toBe(1000)
    await nextTick()
    // 模拟中间态异步触发的陈旧 scroll(300)，不应把逻辑偏移拉回 300
    wrapper.findComponent(scrollViewStub).vm.$emit('scroll', { detail: { scrollTop: 300 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(1000)
    expect(wrapper.findComponent(scrollViewStub).props('scrollTop')).toBe(1000)

    // 目标到达后的正常手动滚动恢复响应
    wrapper.findComponent(scrollViewStub).vm.$emit('scroll', { detail: { scrollTop: 1000 } })
    wrapper.findComponent(scrollViewStub).vm.$emit('scroll', { detail: { scrollTop: 600 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(600)

    // 空态 -> 非空态往返
    await wrapper.setProps({ data: [] })
    await nextTick()
    expect(wrapper.find('.custom-empty').exists()).toBe(true)
    expect(vm.getScrollOffset()).toBe(0)
    await wrapper.setProps({ data: data.slice(0, 10) })
    await nextTick()
    expect(wrapper.find('.custom-empty').exists()).toBe(false)
    expect(wrapper.findAll('.row-content')[0].text()).toBe('S0')
  })

  test('重复定位待 nextTick 提交前清空列表，恢复数据后逻辑偏移与滚动目标均保持为 0', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `c-${i}`, title: `C${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 200, buffer: 2, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('div', { class: 'row-content' }, item.title),
        empty: () => h('div', { class: 'custom-empty' }, 'Empty')
      }
    })
    await nextTick()
    const vm = wrapper.vm as any

    expect(vm.scrollToIndex(20)).toBe(1000)
    await nextTick()
    wrapper.findComponent(scrollViewStub).vm.$emit('scroll', { detail: { scrollTop: 300 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(300)

    // 触发二段重复定位（挂起 nextTick 提交 1000），在提交前同一 tick 清空列表
    expect(vm.scrollToIndex(20)).toBe(1000)
    const clearPromise = wrapper.setProps({ data: [] })
    await clearPromise
    await nextTick()
    expect(vm.getScrollOffset()).toBe(0)
    expect(wrapper.find('.custom-empty').exists()).toBe(true)

    // 恢复数据后，新建 scroll-view 不得被旧待提交目标回写为 1000
    await wrapper.setProps({ data })
    await nextTick()
    await nextTick()
    expect(vm.getScrollOffset()).toBe(0)
    expect(wrapper.findComponent(scrollViewStub).props('scrollTop')).toBe(0)
    expect(wrapper.findAll('.row-content')[0].text()).toBe('C0')
  })

  test('显式 height 被 customStyle 覆盖时以有效实测视口高度优先，测量不可用时回退显式高度', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `m-${i}`, title: `M${i}` }))
    let measured = 400
    const isH5 = process.env.UNI_PLATFORM !== 'mp-weixin'

    let rectSpy: { mockRestore: () => void } | null = null
    const observerState: {
      callback: ((entries: Array<{ contentRect: { height: number } }>) => void) | null
    } = { callback: null }
    const originalResizeObserver = globalThis.ResizeObserver

    if (isH5) {
      ;(globalThis as any).ResizeObserver = class MockResizeObserver {
        constructor(cb: (entries: Array<{ contentRect: { height: number } }>) => void) {
          observerState.callback = cb
        }
        observe() {}
        disconnect() {}
      }
      rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const hVal = this.classList?.contains('wd-virtual-list__scroll') ? measured : 0
        return {
          x: 0,
          y: 0,
          top: 0,
          left: 0,
          right: 375,
          bottom: hVal,
          width: 375,
          height: hVal,
          toJSON: () => ({})
        } as DOMRect
      })
    } else {
      vi.spyOn(uni, 'createSelectorQuery').mockImplementation(() => {
        let cb: ((rect: any) => void) | null = null
        const query: any = {
          in: vi.fn(() => query),
          select: vi.fn(() => query),
          boundingClientRect: vi.fn((fn: (rect: any) => void) => {
            cb = fn
            return query
          }),
          exec: vi.fn(() => {
            cb?.({ height: measured })
          })
        }
        return query
      })
    }

    try {
      const wrapper = mount(WdVirtualList, {
        props: { data, itemHeight: 50, height: 200, customStyle: 'height: 400px;', buffer: 0, itemKey: 'id' },
        global: { stubs: { 'scroll-view': scrollViewStub } },
        slots: {
          default: ({ item }: { item: { id: string; title: string } }) => h('div', { class: 'row-content' }, item.title)
        }
      })
      await nextTick()
      const vm = wrapper.vm as any
      await vm.resize()
      await nextTick()

      // 真实视口 400px / itemHeight 50px + buffer 0 => 8 行，不能停留在显式 height 200 对应的 4 行
      expect(vm.getVisibleRange().renderedCount).toBe(8)
      expect(wrapper.findAll('.row-content').length).toBe(8)

      // H5 下 ResizeObserver 回调写入新高度时也优先采用实测值（必须先断言观察器已注册，防止静默跳过）
      if (isH5) {
        expect(observerState.callback).not.toBeNull()
        observerState.callback!([{ contentRect: { height: 450 } }])
        await nextTick()
        expect(vm.getVisibleRange().renderedCount).toBe(9)
        expect(wrapper.findAll('.row-content').length).toBe(9)
      }

      // 样式覆盖变化时动态跟随实测高度
      measured = 350
      await wrapper.setProps({ customStyle: 'height: 350px;' })
      await nextTick()
      await nextTick()
      expect(vm.getVisibleRange().renderedCount).toBe(7)
      expect(wrapper.findAll('.row-content').length).toBe(7)

      // 测量不可用（高度为 0）时回退显式 height=200 => 4 行
      measured = 0
      await vm.resize()
      await nextTick()
      expect(vm.getVisibleRange().renderedCount).toBe(4)
      expect(wrapper.findAll('.row-content').length).toBe(4)
    } finally {
      rectSpy?.mockRestore()
      ;(globalThis as any).ResizeObserver = originalResizeObserver
    }
  })

  test('显式 height 切换后待异步重测返回前，scrollToBottom 立即采用新显式高度而非旧实测值', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `p-${i}`, title: `P${i}` }))
    const pendingState: { cb: ((rect: any) => void) | null } = { cb: null }
    let syncMeasure = true

    vi.spyOn(uni, 'createSelectorQuery').mockImplementation(() => {
      let cb: ((rect: any) => void) | null = null
      const query: any = {
        in: vi.fn(() => query),
        select: vi.fn(() => query),
        boundingClientRect: vi.fn((fn: (rect: any) => void) => {
          cb = fn
          return query
        }),
        exec: vi.fn(() => {
          if (syncMeasure) {
            cb?.({ height: 400 })
          } else {
            pendingState.cb = cb
          }
        })
      }
      return query
    })

    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 400, buffer: 0, itemKey: 'id' },
      global: { stubs: { 'scroll-view': scrollViewStub } },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('div', { class: 'row-content' }, item.title)
      }
    })
    await nextTick()
    const vm = wrapper.vm as any
    await vm.resize()
    await nextTick()
    expect(vm.getVisibleRange().renderedCount).toBe(8)

    // 切换显式 height 400 -> 200，模拟异步测量尚未返回
    syncMeasure = false
    await wrapper.setProps({ height: 200 })
    // 待测期间立即调用 scrollToBottom，应按新显式高度 200 计算为 100*50 - 200 = 4800（非旧 4600）
    expect(vm.scrollToBottom()).toBe(4800)
    expect(vm.getScrollOffset()).toBe(4800)

    // 异步测量最终返回 200 后保持一致
    pendingState.cb?.({ height: 200 })
    await nextTick()
    expect(vm.getVisibleRange().renderedCount).toBe(4)
  })
})

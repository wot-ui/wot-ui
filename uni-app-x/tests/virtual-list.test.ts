import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdVirtualList from '../uni_modules/wot-ui-x/components/wd-virtual-list/wd-virtual-list.vue'
import {
  buildCircularSlots,
  buildVisibleItems,
  computeScrollTargetForIndex,
  computeVirtualWindow,
  parseLengthPx,
  resolveBuffer,
  resolveItemHeight,
  resolveItemKey,
  resolveItemType
} from '../uni_modules/wot-ui-x/components/wd-virtual-list/engine'

vi.mock('@dcloudio/uni-app', () => ({
  onResize: () => {}
}))

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const isApp = platform === 'app' || platform === 'app-harmony'

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  props: {
    direction: { type: String, default: 'vertical' },
    scrollTop: { type: Number, default: 0 },
    scrollWithAnimation: { type: Boolean, default: false },
    upperThreshold: { type: Number, default: 50 },
    lowerThreshold: { type: Number, default: 50 },
    showScrollbar: { type: Boolean, default: true },
    bounces: { type: Boolean, default: true }
  },
  emits: ['scroll', 'scrolltoupper', 'scrolltolower'],
  template: '<view class="wd-virtual-list__scroll" :data-scroll-top="scrollTop"><slot /></view>'
})

const listViewStub = defineComponent({
  name: 'list-view',
  props: {
    scrollTop: { type: Number, default: 0 },
    scrollWithAnimation: { type: Boolean, default: false },
    upperThreshold: { type: Number, default: 50 },
    lowerThreshold: { type: Number, default: 50 },
    showScrollbar: { type: Boolean, default: true },
    bounces: { type: Boolean, default: true }
  },
  emits: ['scroll', 'scrolltoupper', 'scrolltolower'],
  template: '<view class="wd-virtual-list__scroll wd-virtual-list__native-list" :data-scroll-top="scrollTop"><slot /></view>'
})

const listItemStub = defineComponent({
  name: 'list-item',
  props: {
    type: { type: [Number, String], default: 0 }
  },
  template: '<view class="wd-virtual-list__native-item" :data-type="String(type)"><slot /></view>'
})

const stubs = {
  'scroll-view': scrollViewStub,
  'list-view': listViewStub,
  'list-item': listItemStub
}

const StatefulBadge = defineComponent({
  name: 'StatefulBadge',
  props: { itemId: { type: String, required: true } },
  setup(props) {
    const count = ref(0)
    return () =>
      h(
        'button',
        {
          class: 'stateful-badge',
          'data-item-id': props.itemId,
          'data-count': String(count.value),
          onClick: () => {
            count.value += 1
          }
        },
        `${props.itemId}:${count.value}`
      )
  }
})

describe('wd-virtual-list (uni-app x) 纯函数引擎', () => {
  it('解析高度、缓冲区、稳定键与类型', () => {
    expect(parseLengthPx('120rpx', 375)).toBe(60)
    expect(resolveItemHeight('64px')).toBe(64)
    expect(resolveItemHeight(-1)).toBe(44)
    expect(resolveBuffer(0, 50)).toBe(0)
    expect(resolveBuffer(2.8, 50)).toBe(2)
    expect(resolveItemKey({ id: 0 }, 3, 'id')).toBe(0)
    expect(resolveItemKey({ id: 'x-1' }, 3, 'id')).toBe('x-1')
    expect(resolveItemType({ kind: 3 }, 0, (item) => item.kind)).toBe(3)
  })

  it('计算 10000 项窗口、定位与微信循环缓冲区无槽位冲突', () => {
    const win = computeVirtualWindow({ total: 10000, scrollTop: 320000, viewportHeight: 320, itemHeight: 64, buffer: 5 })
    expect(win.visibleStartIndex).toBe(5000)
    expect(win.visibleEndIndex).toBe(5004)
    expect(win.startIndex).toBe(4995)
    expect(win.endIndex).toBe(5009)
    expect(win.renderedCount).toBe(15)
    expect(win.renderedCount).toBeLessThanOrEqual(win.slotCount)

    const items = buildVisibleItems(
      Array.from({ length: 10000 }, (_, i) => ({ id: `u-${i}` })),
      win.startIndex,
      win.endIndex,
      64,
      'id'
    )
    const slots = buildCircularSlots(items, win.slotCount)
    expect(slots.map((s) => s.renderKey)).toEqual(Array.from({ length: win.slotCount }, (_, idx) => idx))
    expect(slots.filter((s) => s.active).length).toBe(15)

    // 反转重排后微信循环槽位的 renderKey 保持固定槽位下标，避免同名作用域插槽冲突被丢弃
    const reversedVisible = buildVisibleItems(Array.from({ length: 6 }, (_, i) => ({ id: `m-${i}` })).reverse(), 0, 5, 64, 'id')
    const reversedSlots = buildCircularSlots(reversedVisible, 6)
    expect(reversedSlots.map((s) => s.renderKey)).toEqual([0, 1, 2, 3, 4, 5])
    expect(reversedSlots.map((s) => s.key)).toEqual(['m-5', 'm-4', 'm-3', 'm-2', 'm-1', 'm-0'])

    expect(computeScrollTargetForIndex({ index: 100, total: 1000, itemHeight: 50, viewportHeight: 200, align: 'center' })).toBe(4925)
  })
})

describe(`WdVirtualList (uni-app x, platform=${platform})`, () => {
  it('按平台选择原生 list-view 回收或可视区窗口计算，且空列表渲染 sibling empty', async () => {
    const count = isApp ? 50 : 10000
    const data = Array.from({ length: count }, (_, i) => ({ id: `k-${i}`, title: `Row ${i}`, kind: i % 2 }))
    const wrapper = mount(WdVirtualList, {
      props: {
        data,
        itemHeight: 64,
        height: 320,
        buffer: 5,
        itemKey: 'id',
        itemType: (item: { kind: number }) => item.kind
      },
      global: { stubs },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('text', { class: 'row-title' }, item.title),
        empty: () => h('text', { class: 'empty-text' }, '暂无数据')
      }
    })
    await nextTick()

    if (isApp) {
      expect(wrapper.findComponent(listViewStub).exists()).toBe(true)
      expect(wrapper.findComponent(scrollViewStub).exists()).toBe(false)
      const nativeItems = wrapper.findAllComponents(listItemStub)
      expect(nativeItems.length).toBe(50)
      expect(nativeItems[0]?.props('type')).toBe(0)
      expect(nativeItems[1]?.props('type')).toBe(1)
    } else {
      expect(wrapper.findComponent(scrollViewStub).exists()).toBe(true)
      expect(wrapper.findComponent(listViewStub).exists()).toBe(false)
      const rendered = wrapper.findAll('.row-title')
      expect(rendered.length).toBe(10)
      expect(rendered.length).toBeLessThan(20)
    }

    await wrapper.setProps({ data: [] })
    await nextTick()
    expect(wrapper.find('.empty-text').exists()).toBe(true)
    expect(wrapper.findComponent(listViewStub).exists()).toBe(false)
    expect(wrapper.findComponent(scrollViewStub).exists()).toBe(false)
  })

  it('定位跳转、缩短夹紧、重排状态隔离与事件回调正确工作', async () => {
    const data = Array.from({ length: 80 }, (_, i) => ({ id: `id-${i}`, title: `Item ${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 200, buffer: 2, itemKey: 'id' },
      global: { stubs },
      slots: {
        default: ({ item, itemKey }: { item: { id: string; title: string }; itemKey: string | number }) =>
          h(StatefulBadge, process.env.WOT_X_TEST_PLATFORM === 'mp-weixin' ? { key: itemKey, itemId: item.id } : { itemId: item.id })
      }
    })
    await nextTick()
    const vm = wrapper.vm as any

    // 修改 id-0 局部状态后在头部插入新项，验证稳定 key 不串状态
    await wrapper.get('[data-item-id="id-0"]').trigger('click')
    expect(wrapper.get('[data-item-id="id-0"]').attributes('data-count')).toBe('1')

    await wrapper.setProps({ data: [{ id: 'id-new', title: 'New' }, ...data] })
    await nextTick()
    expect(wrapper.get('[data-item-id="id-new"]').attributes('data-count')).toBe('0')
    if (platform === 'mp-weixin') {
      expect(wrapper.find('[data-item-id="id-0"]').exists()).toBe(true)
    } else {
      expect(wrapper.get('[data-item-id="id-0"]').attributes('data-count')).toBe('1')
    }

    // 跳转到深处再缩短列表，scrollTop 夹紧至 0
    expect(vm.scrollToIndex(60)).toBe(3000)
    await nextTick()
    expect(vm.getScrollOffset()).toBe(3000)

    await wrapper.setProps({ data: data.slice(0, 3) })
    await nextTick()
    await nextTick()
    expect(vm.getScrollOffset()).toBe(0)
    expect(vm.getVisibleRange().total).toBe(3)

    // 点击事件
    const clickable = isApp ? wrapper.find('.wd-virtual-list__native-item') : wrapper.find('.wd-virtual-list__item')
    await clickable.trigger('click')
    expect(wrapper.emitted('item-click')?.[0]?.[0]).toEqual({
      item: data[0],
      index: 0,
      itemKey: 'id-0'
    })
  })

  it('重复跳转同一索引时屏蔽中间态陈旧滚动回写', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `k-${i}`, title: `Item ${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 200, buffer: 2, itemKey: 'id' },
      global: { stubs },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('text', { class: 'row-title' }, item.title)
      }
    })
    await nextTick()
    const vm = wrapper.vm as any
    const scroller = isApp ? wrapper.findComponent(listViewStub) : wrapper.findComponent(scrollViewStub)

    expect(vm.scrollToIndex(20)).toBe(1000)
    await nextTick()
    scroller.vm.$emit('scroll', { detail: { scrollTop: 300 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(300)

    expect(vm.scrollToIndex(20)).toBe(1000)
    await nextTick()
    if (platform === 'mp-weixin') {
      await new Promise((resolve) => setTimeout(resolve, 50))
      await nextTick()
    }
    scroller.vm.$emit('scroll', { detail: { scrollTop: 300 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(1000)
    expect((scroller.props() as Record<string, any>).scrollTop).toBe(1000)
  })

  it('重复定位延迟提交前清空列表，恢复数据后逻辑偏移与滚动目标均保持为 0', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `c-${i}`, title: `Item ${i}` }))
    const wrapper = mount(WdVirtualList, {
      props: { data, itemHeight: 50, height: 200, buffer: 2, itemKey: 'id' },
      global: { stubs },
      slots: {
        default: ({ item }: { item: { id: string; title: string } }) => h('text', { class: 'row-title' }, item.title),
        empty: () => h('text', { class: 'empty-text' }, 'Empty')
      }
    })
    await nextTick()
    const vm = wrapper.vm as any
    const scroller = isApp ? wrapper.findComponent(listViewStub) : wrapper.findComponent(scrollViewStub)

    expect(vm.scrollToIndex(20)).toBe(1000)
    await nextTick()
    scroller.vm.$emit('scroll', { detail: { scrollTop: 300 } })
    await nextTick()
    expect(vm.getScrollOffset()).toBe(300)

    // 再次定位到 1000，在 32ms（mp-weixin）或 nextTick（其他端）提交前清空数据
    expect(vm.scrollToIndex(20)).toBe(1000)
    const clearPromise = wrapper.setProps({ data: [] })
    await clearPromise
    if (platform === 'mp-weixin') {
      await new Promise((resolve) => setTimeout(resolve, 60))
    }
    await nextTick()
    expect(vm.getScrollOffset()).toBe(0)
    expect(wrapper.find('.empty-text').exists()).toBe(true)

    // 恢复数据后，新建滚动容器不得继承旧的 scrollTopTarget=1000
    await wrapper.setProps({ data })
    await nextTick()
    await nextTick()
    const restoredScroller = isApp ? wrapper.findComponent(listViewStub) : wrapper.findComponent(scrollViewStub)
    expect(vm.getScrollOffset()).toBe(0)
    expect((restoredScroller.props() as Record<string, any>).scrollTop).toBe(0)
  })

  it('显式 height 被 customStyle 覆盖时以有效实测高度优先，测量不可用时回退显式高度', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `h-${i}`, title: `Row ${i}` }))
    let measured = 400

    let rectSpy: { mockRestore: () => void } | null = null
    const observerState: {
      callback: ((entries: Array<{ contentRect: { height: number } }>) => void) | null
    } = { callback: null }
    const originalResizeObserver = globalThis.ResizeObserver
    const originalUni = (globalThis as any).uni

    if (platform === 'h5') {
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
      ;(globalThis as any).uni = {
        createSelectorQuery: () => {
          let cb: ((rect: any) => void) | null = null
          const query: any = {
            in: () => query,
            select: () => query,
            boundingClientRect: (fn: (rect: any) => void) => {
              cb = fn
              return query
            },
            exec: () => {
              cb?.({ height: measured })
            }
          }
          return query
        }
      }
    }

    try {
      const wrapper = mount(WdVirtualList, {
        props: { data, itemHeight: 50, height: 200, customStyle: 'height: 400px;', buffer: 0, itemKey: 'id' },
        global: { stubs },
        slots: {
          default: ({ item }: { item: { id: string; title: string } }) => h('text', { class: 'row-title' }, item.title)
        }
      })
      await nextTick()
      const vm = wrapper.vm as any
      const resolvedHeight = await vm.resize()
      await nextTick()

      expect(resolvedHeight).toBe(400)
      expect(vm.getVisibleRange().renderedCount).toBe(8)
      if (isApp) {
        expect(wrapper.findComponent(listViewStub).exists()).toBe(true)
        expect(wrapper.findAllComponents(listItemStub).length).toBe(100)
      } else {
        expect(wrapper.findAll('.row-title').length).toBe(8)
      }

      // H5 下 ResizeObserver 写入新高度时也优先采用实测值（必须先断言观察器已注册，防止静默跳过）
      if (platform === 'h5') {
        expect(observerState.callback).not.toBeNull()
        observerState.callback!([{ contentRect: { height: 450 } }])
        await nextTick()
        expect(vm.getVisibleRange().renderedCount).toBe(9)
        expect(wrapper.findAll('.row-title').length).toBe(9)
      }

      // 动态更新 customStyle 时触发重测
      measured = 350
      await wrapper.setProps({ customStyle: 'height: 350px;' })
      await nextTick()
      await nextTick()
      expect(vm.getVisibleRange().renderedCount).toBe(7)
      if (!isApp) {
        expect(wrapper.findAll('.row-title').length).toBe(7)
      }

      // 测量不可用（高度为 0）时回退显式 height=200 => 4 行
      measured = 0
      const fallbackHeight = await vm.resize()
      await nextTick()
      expect(fallbackHeight).toBe(200)
      expect(vm.getVisibleRange().renderedCount).toBe(4)
      if (!isApp) {
        expect(wrapper.findAll('.row-title').length).toBe(4)
      }
    } finally {
      rectSpy?.mockRestore()
      ;(globalThis as any).ResizeObserver = originalResizeObserver
      ;(globalThis as any).uni = originalUni
    }
  })

  it('显式 height 切换后待异步重测返回前，scrollToBottom 立即采用新显式高度而非旧实测值', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ id: `p-${i}`, title: `P${i}` }))
    const pendingState: { cb: ((rect: any) => void) | null } = { cb: null }
    let syncMeasure = true
    const originalUni = (globalThis as any).uni

    ;(globalThis as any).uni = {
      createSelectorQuery: () => {
        let cb: ((rect: any) => void) | null = null
        const query: any = {
          in: () => query,
          select: () => query,
          boundingClientRect: (fn: (rect: any) => void) => {
            cb = fn
            return query
          },
          exec: () => {
            if (syncMeasure) {
              cb?.({ height: 400 })
            } else {
              pendingState.cb = cb
            }
          }
        }
        return query
      }
    }

    try {
      const wrapper = mount(WdVirtualList, {
        props: { data, itemHeight: 50, height: 400, buffer: 0, itemKey: 'id' },
        global: { stubs },
        slots: {
          default: ({ item }: { item: { id: string; title: string } }) => h('text', { class: 'row-title' }, item.title)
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

      pendingState.cb?.({ height: 200 })
      await nextTick()
      expect(vm.getVisibleRange().renderedCount).toBe(4)
    } finally {
      ;(globalThis as any).uni = originalUni
    }
  })
})

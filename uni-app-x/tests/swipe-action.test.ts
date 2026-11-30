import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, provide, ref } from 'vue'
import WdSwipeAction from '../uni_modules/wot-ui-x/components/wd-swipe-action/wd-swipe-action.vue'
import { createSwipeActionGroup, swipeActionGroupKey } from '../uni_modules/wot-ui-x/components/wd-swipe-action/group'
import type {
  SwipeActionBeforeClose,
  SwipeActionClickEvent,
  SwipeActionExpose,
  SwipeActionStatus
} from '../uni_modules/wot-ui-x/components/wd-swipe-action/types'

enableAutoUnmount(afterEach)

type Layout = { left: number; right: number; hidden: boolean; delay: boolean }

let layout: Layout
let pendingMeasurements: (() => void)[]
let currentPage: object
let pageSequence = 0

beforeEach(() => {
  layout = { left: 100, right: 100, hidden: false, delay: false }
  pendingMeasurements = []
  currentPage = { name: 'page-' + ++pageSequence }
  vi.stubGlobal('getCurrentPages', () => [currentPage])
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let scope: any
      let selectors: string[] = []
      const query: any = {
        in(value: any) {
          scope = value
          return query
        },
        select(value: string) {
          selectors.push(value)
          return query
        },
        boundingClientRect() {
          return query
        },
        exec(callback?: (rects: any[]) => void) {
          const current = selectors.slice()
          selectors = []
          const rects = current.map((selector) => {
            if (layout.hidden) return { width: 0, height: 0 }
            const node = scope?.$el?.querySelector?.(selector)
            if (!node) return null
            if (!node.firstElementChild && !(node.textContent || '').trim()) return { width: 0, height: 0 }
            return {
              width: selector.includes('-left-') ? layout.left : layout.right,
              height: 44
            }
          })
          if (!callback) return
          if (layout.delay) pendingMeasurements.push(() => callback(rects))
          else callback(rects)
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  pendingMeasurements = []
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function releaseMeasurement() {
  const next = pendingMeasurements.shift()
  next?.()
}

function fireTouch(element: Element, type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', x = 0, y = 0) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, {
    touches: type === 'touchend' || type === 'touchcancel' ? [] : [{ clientX: x, clientY: y }],
    changedTouches: [{ clientX: x, clientY: y }],
    preventDefault: vi.fn(),
    stopPropagation: vi.fn()
  })
  element.dispatchEvent(event)
  return event as any
}

async function drag(component: any, fromX: number, fromY: number, toX: number, toY: number, options: { cancel?: boolean } = {}) {
  const root = component.get('.wd-swipe-action').element
  const start = fireTouch(root, 'touchstart', fromX, fromY)
  await nextTick()
  fireTouch(root, 'touchmove', toX, toY)
  await settle()
  fireTouch(root, options.cancel ? 'touchcancel' : 'touchend', toX, toY)
  await settle()
  return start
}

function translate(component: any) {
  const style = component.find('.wd-swipe-action__wrapper').attributes('style') || ''
  const match = style.match(/translateX\((-?[\d.]+)px/)
  return match ? Number(match[1]) : 0
}

function slotFor(name: 'left' | 'right') {
  return () => h('view', { class: `wd-swipe-action__demo-${name}` }, [h('text', name === 'left' ? '左' : '右')])
}

function mountSwipe(props: Record<string, any> = {}, sides: ('left' | 'right')[] = ['left', 'right']) {
  const slots: Record<string, any> = {
    default: () => h('view', { class: 'swipe-content' }, [h('text', '内容')])
  }
  for (const side of sides) slots[side] = slotFor(side)
  return mount(WdSwipeAction, {
    props,
    slots,
    attachTo: document.body
  })
}

function swipeItem(key: string) {
  return h(
    WdSwipeAction,
    { key },
    {
      default: () => h('view', { class: `cell-${key}` }, [h('text', key)]),
      right: () => h('view', { class: `action-${key}` }, [h('text', '操作')])
    }
  )
}

function mountGroup(count = 2, withProvider = true) {
  const group = createSwipeActionGroup()
  const visible = ref(Array.from({ length: count }, () => true))
  const Host = defineComponent({
    setup() {
      if (withProvider) provide(swipeActionGroupKey, group)
      return () =>
        h(
          'view',
          { class: 'swipe-host' },
          Array.from({ length: count }, (_, index) => index)
            .filter((index) => visible.value[index])
            .map((index) => swipeItem('item-' + index))
        )
    }
  })
  const wrapper = mount(Host, { attachTo: document.body })
  return {
    wrapper,
    group,
    visible,
    items: () => wrapper.findAllComponents(WdSwipeAction)
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

describe('SwipeAction 迁移契约（Vue/jsdom，不代表 Vapor/原生手势）', () => {
  it('默认值、customClass/customStyle 与三侧插槽渲染', () => {
    const wrapper = mountSwipe({ customClass: 'custom-swipe', customStyle: 'margin-top: 4px;' })
    const root = wrapper.get('.wd-swipe-action')
    expect(root.classes()).toContain('wd-swipe-action')
    expect(root.classes()).toContain('custom-swipe')
    expect(root.attributes('style')).toContain('margin-top')
    expect(wrapper.props('modelValue')).toBe('close')
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.find('.wd-swipe-action__left').exists()).toBe(true)
    expect(wrapper.find('.wd-swipe-action__right').exists()).toBe(true)
    expect(wrapper.find('.wd-swipe-action__content').text()).toContain('内容')
  })

  it('受控 left/right/close 更新偏移，外部收起不伪造事件', async () => {
    const wrapper = mountSwipe()
    await settle()
    await wrapper.setProps({ modelValue: 'left' })
    await settle()
    expect(translate(wrapper)).toBe(100)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ modelValue: 'right' })
    await settle()
    expect(translate(wrapper)).toBe(-100)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ modelValue: 'close' })
    await settle()
    expect(translate(wrapper)).toBe(0)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ modelValue: 'close' })
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('缺失一侧插槽时不展开该侧', async () => {
    const wrapper = mountSwipe({}, ['right'])
    await settle()
    // 空容器保留以对齐旧版结构；真实布局宽度为 0，因此不可展开。
    expect(wrapper.find('.wd-swipe-action__left').exists()).toBe(true)

    await wrapper.setProps({ modelValue: 'left' })
    await settle()
    expect(translate(wrapper)).toBe(0)

    await drag(wrapper, 200, 100, 280, 100)
    expect(translate(wrapper)).toBe(0)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ modelValue: 'right' })
    await settle()
    expect(translate(wrapper)).toBe(-100)
  })

  it('0.3 展开阈值边界：30px 收起、31px 展开', async () => {
    const right30 = mountSwipe()
    await settle()
    await drag(right30, 200, 100, 170, 100)
    expect(translate(right30)).toBe(0)
    expect(right30.emitted('update:modelValue')).toBeUndefined()

    const right31 = mountSwipe()
    await settle()
    await drag(right31, 200, 100, 169, 100)
    expect(translate(right31)).toBe(-100)
    expect(right31.emitted('update:modelValue')).toEqual([['right']])

    const left30 = mountSwipe()
    await settle()
    await drag(left30, 200, 100, 230, 100)
    expect(translate(left30)).toBe(0)
    expect(left30.emitted('update:modelValue')).toBeUndefined()

    const left31 = mountSwipe()
    await settle()
    await drag(left31, 200, 100, 231, 100)
    expect(translate(left31)).toBe(100)
    expect(left31.emitted('update:modelValue')).toEqual([['left']])
  })

  it('已展开时回拖 29px 保持，30px 关闭', async () => {
    const wrapper = mountSwipe({ modelValue: 'right' })
    await settle()
    expect(translate(wrapper)).toBe(-100)

    await drag(wrapper, 200, 100, 229, 100)
    expect(translate(wrapper)).toBe(-100)
    expect(wrapper.emitted('update:modelValue')).toEqual([['right']])

    await drag(wrapper, 200, 100, 230, 100)
    expect(translate(wrapper)).toBe(0)
    expect((wrapper.emitted('update:modelValue') as any[]).at(-1)).toEqual(['close'])
  })

  it('纵向拖动不阻止默认行为且不移动；横向才阻止并跟手', async () => {
    const wrapper = mountSwipe()
    await settle()
    const root = wrapper.get('.wd-swipe-action').element

    fireTouch(root, 'touchstart', 100, 100)
    const vertical = fireTouch(root, 'touchmove', 105, 180)
    await settle()
    expect(vertical.preventDefault).not.toHaveBeenCalled()
    expect(vertical.stopPropagation).not.toHaveBeenCalled()
    expect(translate(wrapper)).toBe(0)

    const laterHorizontal = fireTouch(root, 'touchmove', 180, 180)
    expect(laterHorizontal.preventDefault).not.toHaveBeenCalled()
    expect(translate(wrapper)).toBe(0)
    fireTouch(root, 'touchend', 180, 180)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    fireTouch(root, 'touchstart', 100, 100)
    const horizontal = fireTouch(root, 'touchmove', 80, 102)
    await nextTick()
    expect(horizontal.preventDefault).toHaveBeenCalled()
    expect(horizontal.stopPropagation).toHaveBeenCalled()
    expect(translate(wrapper)).toBe(-20)
    fireTouch(root, 'touchend', 80, 102)
    await settle()
  })

  it('拖动尾随 click 被抑制，下一次触摸后操作区点击恢复', async () => {
    const beforeClose = vi.fn().mockReturnValue(true)
    const wrapper = mountSwipe({ beforeClose }, ['right'])
    await settle()
    await drag(wrapper, 200, 100, 20, 100)
    expect(translate(wrapper)).toBe(-100)

    await wrapper.get('.wd-swipe-action__content').trigger('click')
    await settle()
    expect(beforeClose).not.toHaveBeenCalled()
    expect(wrapper.emitted('click')).toBeUndefined()

    const root = wrapper.get('.wd-swipe-action').element
    fireTouch(root, 'touchstart', 60, 100)
    fireTouch(root, 'touchend', 60, 100)
    await settle()
    await wrapper.get('.wd-swipe-action__right').trigger('click')
    await settle()
    expect(beforeClose).toHaveBeenCalledWith('click', 'right')
    expect(wrapper.emitted('click')).toEqual([[{ value: 'right' }]])
    expect(translate(wrapper)).toBe(0)
  })

  it('beforeClose 允许时先 update:modelValue 再 click', async () => {
    const events: string[] = []
    const beforeClose = vi.fn().mockReturnValue(true)
    const wrapper = mountSwipe({
      modelValue: 'right',
      beforeClose,
      'onUpdate:modelValue': (value: SwipeActionStatus) => events.push('update:' + value),
      onClick: (payload: SwipeActionClickEvent) => events.push('click:' + payload.value)
    })
    await settle()
    await wrapper.get('.wd-swipe-action__right').trigger('click')
    await settle()
    expect(events).toEqual(['update:close', 'click:right'])
    expect(beforeClose).toHaveBeenCalledWith('click', 'right')
    expect(translate(wrapper)).toBe(0)
  })

  it.each([
    ['同步拒绝', () => false],
    [
      '同步抛错',
      () => {
        throw new Error('blocked')
      }
    ],
    ['异步拒绝', () => Promise.reject(new Error('blocked'))]
  ])('beforeClose %s 时保持展开且不触发 click', async (_name, beforeClose) => {
    const wrapper = mountSwipe({ modelValue: 'right', beforeClose: beforeClose as SwipeActionBeforeClose })
    await settle()
    await wrapper.get('.wd-swipe-action__right').trigger('click')
    await settle()
    expect(translate(wrapper)).toBe(-100)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('beforeClose 收到 click inside / swipe right / value right 的 reason 与 position', async () => {
    const clickSpy = vi.fn().mockReturnValue(false)
    const click = mountSwipe({ modelValue: 'right', beforeClose: clickSpy })
    await settle()
    await click.get('.wd-swipe-action__content').trigger('click')
    await settle()
    expect(clickSpy).toHaveBeenCalledWith('click', 'inside')
    expect(translate(click)).toBe(-100)

    const swipeSpy = vi.fn().mockReturnValue(true)
    const swipe = mountSwipe({ modelValue: 'right', beforeClose: swipeSpy })
    await settle()
    await drag(swipe, 200, 100, 300, 100)
    expect(swipeSpy).toHaveBeenCalledWith('swipe', 'right')
    expect(translate(swipe)).toBe(0)
    expect(swipe.emitted('update:modelValue')).toEqual([['close']])

    const valueSpy = vi.fn().mockReturnValue(true)
    const value = mountSwipe({ modelValue: 'right', beforeClose: valueSpy })
    await settle()
    await value.setProps({ modelValue: 'close' })
    await settle()
    expect(valueSpy).toHaveBeenCalledWith('value', 'right')
    expect(translate(value)).toBe(0)
  })

  it('beforeClose 等待期间重复点击只提交最后一次结果', async () => {
    const pending: ReturnType<typeof deferred<boolean>>[] = []
    const beforeClose = vi.fn(() => {
      const request = deferred<boolean>()
      pending.push(request)
      return request.promise
    })
    const wrapper = mountSwipe({ modelValue: 'right', beforeClose })
    await settle()

    await wrapper.get('.wd-swipe-action__right').trigger('click')
    await wrapper.get('.wd-swipe-action__right').trigger('click')
    expect(beforeClose).toHaveBeenCalledTimes(2)

    pending[0].resolve(true)
    await settle()
    expect(translate(wrapper)).toBe(-100)

    pending[1].resolve(true)
    await settle()
    expect(translate(wrapper)).toBe(0)
    expect(wrapper.emitted('update:modelValue')).toEqual([['close']])
    expect(wrapper.emitted('click')).toEqual([[{ value: 'right' }]])
  })

  it('beforeClose 等待期间受控值更新会取消旧关闭请求', async () => {
    const request = deferred<boolean>()
    const wrapper = mountSwipe({ modelValue: 'right', beforeClose: () => request.promise })
    await settle()

    await wrapper.get('.wd-swipe-action__right').trigger('click')
    await wrapper.setProps({ modelValue: 'left' })
    await settle()
    expect(translate(wrapper)).toBe(100)

    request.resolve(true)
    await settle()
    expect(translate(wrapper)).toBe(100)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('新的手势使晚到的关闭结果失效', async () => {
    const request = deferred<boolean>()
    const wrapper = mountSwipe({ modelValue: 'right', beforeClose: () => request.promise })
    await settle()
    await wrapper.get('.wd-swipe-action__right').trigger('click')
    fireTouch(wrapper.get('.wd-swipe-action').element, 'touchstart', 100, 100)
    request.resolve(true)
    await settle()
    expect(translate(wrapper)).toBe(-100)
    expect(wrapper.emitted('click')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
  it('beforeClose 等待期间卸载不提交事件', async () => {
    const request = deferred<boolean>()
    const wrapper = mountSwipe({ modelValue: 'right', beforeClose: () => request.promise })
    await settle()
    await wrapper.get('.wd-swipe-action__right').trigger('click')
    wrapper.unmount()
    request.resolve(true)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('点击位置区分 inside/left/right，收起状态不派发', async () => {
    const inside = mountSwipe({ modelValue: 'right' })
    await settle()
    await inside.get('.wd-swipe-action__content').trigger('click')
    await settle()
    expect(inside.emitted('click')).toEqual([[{ value: 'inside' }]])

    const left = mountSwipe({ modelValue: 'left' })
    await settle()
    await left.get('.wd-swipe-action__left').trigger('click')
    await settle()
    expect(left.emitted('click')).toEqual([[{ value: 'left' }]])

    const right = mountSwipe({ modelValue: 'right' })
    await settle()
    await right.get('.wd-swipe-action__right').trigger('click')
    await settle()
    expect(right.emitted('click')).toEqual([[{ value: 'right' }]])

    const closed = mountSwipe()
    await settle()
    await closed.get('.wd-swipe-action__content').trigger('click')
    await settle()
    expect(closed.emitted('click')).toBeUndefined()
    expect(closed.emitted('update:modelValue')).toBeUndefined()
  })

  it('disabled 忽略手势/值/点击，重新启用后恢复', async () => {
    const wrapper = mountSwipe({ disabled: true, modelValue: 'left' })
    await settle()
    expect(translate(wrapper)).toBe(0)

    await drag(wrapper, 200, 100, 20, 100)
    expect(translate(wrapper)).toBe(0)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.get('.wd-swipe-action__content').trigger('click')
    await settle()
    expect(wrapper.emitted('click')).toBeUndefined()

    await wrapper.setProps({ disabled: false })
    await settle()
    expect(translate(wrapper)).toBe(0)

    await wrapper.setProps({ modelValue: 'close' })
    await settle()
    await wrapper.setProps({ modelValue: 'left' })
    await settle()
    expect(translate(wrapper)).toBe(100)

    await wrapper.get('.wd-swipe-action__left').trigger('click')
    await settle()
    expect(wrapper.emitted('click')).toEqual([[{ value: 'left' }]])
    expect(translate(wrapper)).toBe(0)
  })

  it('拖动中切换 disabled 回到起始偏移且不提交', async () => {
    const wrapper = mountSwipe({ modelValue: 'right' })
    await settle()
    expect(translate(wrapper)).toBe(-100)

    const root = wrapper.get('.wd-swipe-action').element
    fireTouch(root, 'touchstart', 200, 100)
    fireTouch(root, 'touchmove', 230, 100)
    await settle()
    expect(translate(wrapper)).toBe(-70)

    await wrapper.setProps({ disabled: true })
    await settle()
    expect(translate(wrapper)).toBe(-100)

    fireTouch(root, 'touchend', 230, 100)
    await settle()
    expect(translate(wrapper)).toBe(-100)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('已展开项纵向滚动不重发状态，tap 后点击仍可关闭', async () => {
    const wrapper = mountSwipe({ modelValue: 'right' })
    await settle()
    const root = wrapper.get('.wd-swipe-action').element

    fireTouch(root, 'touchstart', 100, 100)
    fireTouch(root, 'touchmove', 105, 180)
    fireTouch(root, 'touchend', 105, 180)
    await settle()
    expect(translate(wrapper)).toBe(-100)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    fireTouch(root, 'touchstart', 60, 100)
    fireTouch(root, 'touchend', 60, 100)
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.get('.wd-swipe-action__content').trigger('click')
    await settle()
    expect(translate(wrapper)).toBe(0)
    expect(wrapper.emitted('update:modelValue')).toEqual([['close']])
    expect(wrapper.emitted('click')).toEqual([[{ value: 'inside' }]])
  })

  it('touchcancel 与 touchend 一样按旧版结算', async () => {
    const wrapper = mountSwipe({}, ['right'])
    await settle()
    await drag(wrapper, 200, 100, 150, 100, { cancel: true })
    expect(translate(wrapper)).toBe(-100)
    expect(wrapper.emitted('update:modelValue')).toEqual([['right']])
  })

  it('快速重测时旧测量结果不覆盖最新受控状态', async () => {
    layout.delay = true
    const wrapper = mountSwipe()
    await settle()
    expect(pendingMeasurements).toHaveLength(1)

    await wrapper.setProps({ modelValue: 'left' })
    await wrapper.setProps({ modelValue: 'right' })
    await settle()
    expect(pendingMeasurements.length).toBeGreaterThanOrEqual(3)

    releaseMeasurement()
    await settle()
    expect(translate(wrapper)).toBe(0)

    releaseMeasurement()
    await settle()
    expect(translate(wrapper)).toBe(0)

    releaseMeasurement()
    await settle()
    expect(translate(wrapper)).toBe(-100)
  })

  it('等待拖动结算时被关闭，旧测量不重新展开', async () => {
    layout.delay = true
    const wrapper = mountSwipe({}, ['right'])
    await settle()
    const root = wrapper.get('.wd-swipe-action').element

    fireTouch(root, 'touchstart', 200, 100)
    await nextTick()
    fireTouch(root, 'touchmove', 120, 100)
    await settle()
    fireTouch(root, 'touchend', 120, 100)
    await settle()
    ;(wrapper.vm as unknown as SwipeActionExpose).close()
    await settle()
    expect(translate(wrapper)).toBe(0)

    while (pendingMeasurements.length > 0) {
      releaseMeasurement()
      await settle()
    }
    expect(translate(wrapper)).toBe(0)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('隐藏布局的 0 宽不提交展开，卸载清理重试计时器', async () => {
    vi.useFakeTimers()
    layout.hidden = true
    const wrapper = mountSwipe({ modelValue: 'left' })
    await settle()
    expect(translate(wrapper)).toBe(0)

    await vi.advanceTimersByTimeAsync(200)
    expect(translate(wrapper)).toBe(0)

    wrapper.unmount()
    await settle()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('同组多个实例只保留最后展开项，卸载清理注册', async () => {
    const fixture = mountGroup(2)
    await settle()
    const first = fixture.items()[0]
    const second = fixture.items()[1]

    await drag(first, 200, 100, 20, 100)
    expect(translate(first)).toBe(-100)
    expect(fixture.group.size()).toBe(2)

    await drag(second, 200, 100, 20, 100)
    expect(translate(second)).toBe(-100)
    expect(translate(first)).toBe(0)

    fixture.visible.value[0] = false
    await settle()
    expect(fixture.group.size()).toBe(1)
    await drag(second, 200, 100, 20, 100)
    expect(translate(second)).toBe(-100)
    expect(second.emitted('update:modelValue')).toHaveLength(2)
  })

  it('页面级组隔离：不同页面实例互不关闭', async () => {
    const pageA = currentPage
    const firstPage = mountGroup(2, false)
    await settle()
    await drag(firstPage.items()[0], 200, 100, 20, 100)
    expect(translate(firstPage.items()[0])).toBe(-100)

    currentPage = { name: 'next-page' }
    const secondPage = mountGroup(1, false)
    await settle()
    await drag(secondPage.items()[0], 200, 100, 20, 100)
    expect(translate(secondPage.items()[0])).toBe(-100)
    expect(translate(firstPage.items()[0])).toBe(-100)

    currentPage = pageA
    await drag(firstPage.items()[1], 200, 100, 20, 100)
    expect(translate(firstPage.items()[0])).toBe(0)
    expect(translate(firstPage.items()[1])).toBe(-100)
  })

  it('暴露 close() 不经过 beforeClose，按旧版仅在需要时更新值', async () => {
    const beforeClose = vi.fn().mockReturnValue(false)
    const wrapper = mountSwipe({ modelValue: 'right', beforeClose })
    await settle()
    ;(wrapper.vm as unknown as SwipeActionExpose).close()
    await settle()
    expect(translate(wrapper)).toBe(0)
    expect(beforeClose).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toEqual([['close']])
  })
})

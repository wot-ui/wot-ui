import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, isRef, nextTick, ref, type Ref } from 'vue'
import WdIndexBar from '../uni_modules/wot-ui-x/components/wd-index-bar/wd-index-bar.vue'
import WdIndexAnchor from '../uni_modules/wot-ui-x/components/wd-index-anchor/wd-index-anchor.vue'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], resize: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onResize: (callback: () => void) => pageHooks.resize.push(callback)
}))

interface Selection {
  selector: string
  all: boolean
}

let scrollTop = 0
let defer = false
let pending: Array<() => void> = []

function anchorNodes(scope: Element): Element[] {
  return Array.from(scope.querySelectorAll('.wd-index-anchor'))
}

function anchorRect(node: Element) {
  const bar = node.closest('.wd-index-bar') ?? document.body
  const index = anchorNodes(bar).indexOf(node)
  return { top: 10 + index * 100 - scrollTop, left: 0, width: 300, height: 40 }
}

function rectFor(scope: unknown, selector: string) {
  const root = ((scope as { $el?: Element } | null)?.$el ?? document.body) as Element
  if (selector.startsWith('#')) {
    const id = selector.slice(1)
    if (root.id === id) {
      if (root.classList.contains('wd-index-anchor')) return anchorRect(root)
      return { top: 10, left: 0, width: 300, height: 400 }
    }
    const node = root.querySelector(selector)
    if (!node) return null
    if (node.classList.contains('wd-index-bar__body')) return { top: 0, left: 0, width: 300, height: 600 }
    if (node.classList.contains('wd-index-anchor')) return anchorRect(node)
    return { top: 0, left: 0, width: 300, height: 20 }
  }
  if (selector === '.wd-index-bar__sidebar') {
    const node = root.querySelector(selector)
    if (!node) return null
    return { top: 100, left: 0, width: 20, height: anchorNodes(root).length * 20 }
  }
  return null
}

function listFor(scope: unknown, selector: string) {
  const root = ((scope as { $el?: Element } | null)?.$el ?? document.body) as Element
  if (selector !== '.wd-index-bar__index') return []
  return Array.from(root.querySelectorAll(selector)).map(() => ({ top: 100, left: 0, width: 20, height: 20 }))
}

function build(scope: unknown, selections: Selection[]) {
  return selections.map((item) => (item.all ? listFor(scope, item.selector) : rectFor(scope, item.selector)))
}

beforeEach(() => {
  scrollTop = 0
  defer = false
  pending = []
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.resize.length = 0
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let scope: unknown = null
      const selections: Selection[] = []
      const query = {
        in(value: unknown) {
          scope = value
          return query
        },
        select(selector: string) {
          selections.push({ selector, all: false })
          return { boundingClientRect: () => query }
        },
        selectAll(selector: string) {
          selections.push({ selector, all: true })
          return { boundingClientRect: () => query }
        },
        exec(done: (result: unknown) => void) {
          const result = build(scope, selections)
          if (defer) pending.push(() => done(result))
          else done(result)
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
})

async function settle(times = 60) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function mountBar(names: string[] | Ref<string[]>, props: Record<string, unknown> = {}) {
  const items = isRef(names) ? names : ref(names)
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(WdIndexBar, props, { default: () => items.value.map((name) => h(WdIndexAnchor, { key: name, index: name })) })
    }),
    { attachTo: document.body }
  )
  return { wrapper, items }
}

function touch(element: Element, type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', points: Array<{ clientY?: number; pageY?: number }>) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, {
    touches: type === 'touchend' || type === 'touchcancel' ? [] : points,
    changedTouches: points,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn()
  })
  element.dispatchEvent(event)
}

function sidebar(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-index-bar__sidebar').element
}

function activeLabel(wrapper: ReturnType<typeof mount>) {
  const active = wrapper.findAll('.wd-index-bar__index').filter((item) => item.classes().includes('is-active'))
  return active.length ? active[0].text() : ''
}

function overlay(wrapper: ReturnType<typeof mount>) {
  const node = wrapper.find('.wd-index-bar__current-index')
  return node.exists() ? node.text() : null
}

function scrollAttribute(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-index-bar__content').attributes('scroll-top')
}

describe('IndexBar 侧栏手势', () => {
  it('手势滚动更新高亮但不把观测值回写 scroll-top，点击仍可滚回原目标', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    const target = scrollAttribute(wrapper)
    scrollTop = 120
    wrapper.find('.wd-index-bar__content').element.dispatchEvent(new CustomEvent('scroll', { detail: { scrollTop } }))
    await settle()
    expect(activeLabel(wrapper)).toBe('B')
    expect(scrollAttribute(wrapper)).toBe(target)
    await wrapper.findAll('.wd-index-bar__index')[0].trigger('click')
    await settle()
    expect(scrollAttribute(wrapper)).toBe('0')
  })
  it('按下显示中央提示，连续拖动跨多项并高亮，结束后恢复普通滚动', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C', 'D'])
    await settle()
    touch(sidebar(wrapper), 'touchstart', [{ clientY: 125 }])
    await settle(4)
    expect(overlay(wrapper)).toBe('A')

    touch(sidebar(wrapper), 'touchmove', [{ clientY: 165 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('D')
    expect(scrollAttribute(wrapper)).toBe('300')

    touch(sidebar(wrapper), 'touchend', [{ clientY: 165 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('D')
    await vi.advanceTimersByTimeAsync(60)
    await settle(4)
    expect(overlay(wrapper)).toBeNull()
  })

  it('上下越界 clamp 到首末项，不访问不存在的锚点', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    touch(sidebar(wrapper), 'touchstart', [{ clientY: 100 }])
    touch(sidebar(wrapper), 'touchmove', [{ clientY: -999 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('A')
    touch(sidebar(wrapper), 'touchmove', [{ clientY: 999 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('C')
    touch(sidebar(wrapper), 'touchend', [{ clientY: 130 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('B')
  })

  it('pageY 回退与仅 changedTouches 的 touchend 都能定位', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    touch(sidebar(wrapper), 'touchstart', [{ pageY: 140 }])
    touch(sidebar(wrapper), 'touchmove', [{ pageY: 160 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('C')
    touch(sidebar(wrapper), 'touchend', [{ pageY: 120 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('B')
  })

  it('touchend 缺少触点数据时保留最后选中的身份，不崩溃也不回退到起点', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    touch(sidebar(wrapper), 'touchstart', [{ clientY: 105 }])
    touch(sidebar(wrapper), 'touchmove', [{ clientY: 145 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('C')
    touch(sidebar(wrapper), 'touchend', [])
    await settle()
    expect(activeLabel(wrapper)).toBe('C')
    expect(scrollAttribute(wrapper)).toBe('200')
  })

  it('touchcancel 只结束手势：不按取消点改选，保留已发生的 move 结果', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C', 'D'])
    await settle()
    touch(sidebar(wrapper), 'touchstart', [{ clientY: 105 }])
    touch(sidebar(wrapper), 'touchmove', [{ clientY: 125 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('B')
    touch(sidebar(wrapper), 'touchcancel', [{ clientY: 165 }])
    await settle()
    expect(activeLabel(wrapper)).toBe('B')
    expect(scrollAttribute(wrapper)).toBe('100')
    await vi.advanceTimersByTimeAsync(60)
    await settle(4)
    expect(overlay(wrapper)).toBeNull()
  })

  it('空列表手势与点击无操作、无异常', async () => {
    const { wrapper } = mountBar([])
    await settle()
    expect(() => {
      touch(sidebar(wrapper), 'touchstart', [{ clientY: 120 }])
      touch(sidebar(wrapper), 'touchmove', [{ clientY: 220 }])
      touch(sidebar(wrapper), 'touchend', [{ clientY: 220 }])
    }).not.toThrow()
    await settle()
    expect(overlay(wrapper)).toBeNull()
    expect(wrapper.findAll('.wd-index-bar__index')).toHaveLength(0)
    expect(() => wrapper.find('.wd-index-bar__sidebar').trigger('click')).not.toThrow()
  })

  it('重复点击同一目标仍保持正确项与滚动位置', async () => {
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    const target = wrapper.findAll('.wd-index-bar__index')[1]
    await target.trigger('click')
    await settle()
    expect(activeLabel(wrapper)).toBe('B')
    expect(scrollAttribute(wrapper)).toBe('100')
    await target.trigger('click')
    await settle()
    expect(activeLabel(wrapper)).toBe('B')
    expect(scrollAttribute(wrapper)).toBe('100')
  })

  it('测量未完成时点击先挂起身份，测量完成后滚到对应锚点', async () => {
    defer = true
    const { wrapper } = mountBar(['A', 'B', 'C'])
    await settle()
    await wrapper.findAll('.wd-index-bar__index')[2].trigger('click')
    await settle()
    expect(activeLabel(wrapper)).toBe('C')
    for (let round = 0; round < 6; round++) {
      pending.splice(0).forEach((callback) => callback())
      await settle(10)
    }
    expect(scrollAttribute(wrapper)).toBe('200')
  })
})

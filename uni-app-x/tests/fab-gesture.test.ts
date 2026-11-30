import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdFab from '../uni_modules/wot-ui-x/components/wd-fab/wd-fab.vue'

enableAutoUnmount(afterEach)

let rect = { width: 60, height: 60 }
const currentPage = { name: 'fab-gesture-page' }

function stubUni() {
  vi.stubGlobal('getCurrentPages', () => [currentPage])
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667, windowTop: 0 }),
    createSelectorQuery() {
      const query: any = {
        in() {
          return query
        },
        select() {
          return query
        },
        boundingClientRect() {
          return query
        },
        exec(callback?: (rects: unknown) => void) {
          callback?.([{ width: rect.width, height: rect.height }])
        }
      }
      return query
    },
    onWindowResize: vi.fn(),
    offWindowResize: vi.fn()
  })
}

beforeEach(() => {
  rect = { width: 60, height: 60 }
  stubUni()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountFab(props: Record<string, unknown> = {}) {
  return mount(WdFab, { props, attachTo: document.body })
}

function rootOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-fab').element
}

function styleOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-fab').attributes('style') || ''
}

function positionOf(wrapper: ReturnType<typeof mount>) {
  const style = styleOf(wrapper)
  const top = /top:\s*(-?[\d.]+)px/.exec(style)
  const left = /left:\s*(-?[\d.]+)px/.exec(style)
  return { top: top ? Number(top[1]) : NaN, left: left ? Number(left[1]) : NaN }
}

function fireTouch(element: Element, type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', touches: [number, number][]) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, {
    touches: type === 'touchend' || type === 'touchcancel' ? [] : touches.map(([clientX, clientY]) => ({ clientX, clientY })),
    changedTouches: touches.map(([clientX, clientY]) => ({ clientX, clientY })),
    preventDefault: vi.fn(),
    stopPropagation: vi.fn()
  })
  element.dispatchEvent(event)
  return event as any
}

function clickTrigger(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-fab__trigger-wrap button').trigger('click')
}

describe('Fab 拖动、边界与吸边（jsdom 触摸契约，不证明原生手势）', () => {
  it('拖动位置被 gap 边界 clamp，不会出现负坐标', async () => {
    const wrapper = mountFab({ draggable: true, position: 'left-bottom' })
    await settle()

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    fireTouch(rootOf(wrapper), 'touchmove', [[-100, -100]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 16, left: 16 })

    fireTouch(rootOf(wrapper), 'touchmove', [[1000, 1000]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 299 })

    fireTouch(rootOf(wrapper), 'touchend', [[1000, 1000]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 299 })
  })

  it('松手按触发器中心吸左/吸右并改写方向', async () => {
    const wrapper = mountFab({ draggable: true, active: true, position: 'left-bottom', direction: 'top' })
    await settle()
    expect(wrapper.find('.wd-fab__actions').classes()).toContain('wd-fab__actions--top')

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    fireTouch(rootOf(wrapper), 'touchmove', [[30, 600]])
    fireTouch(rootOf(wrapper), 'touchend', [[30, 600]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 16 })
    expect(wrapper.find('.wd-fab__actions').classes()).toContain('wd-fab__actions--right')

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    fireTouch(rootOf(wrapper), 'touchmove', [[350, 600]])
    fireTouch(rootOf(wrapper), 'touchend', [[350, 600]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 299 })
    expect(wrapper.find('.wd-fab__actions').classes()).toContain('wd-fab__actions--left')
  })

  it('touchcancel 只结束手势：保留当前位置、不吸边、不改方向', async () => {
    const wrapper = mountFab({ draggable: true, active: true, position: 'left-bottom', direction: 'top' })
    await settle()

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    fireTouch(rootOf(wrapper), 'touchmove', [[120, 300]])
    fireTouch(rootOf(wrapper), 'touchcancel', [[120, 300]])
    await settle()

    const position = positionOf(wrapper)
    expect(position).toEqual({ top: 291, left: 116 })
    expect(wrapper.find('.wd-fab__actions').classes()).toContain('wd-fab__actions--top')
  })

  it('没有 touchstart 的 touchend 不吸边，普通点击仍可切换', async () => {
    const wrapper = mountFab({ draggable: true, position: 'left-bottom' })
    await settle()
    fireTouch(rootOf(wrapper), 'touchend', [[300, 600]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 16 })

    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('update:active')).toEqual([[true]])
  })

  it('多点触摸只取首个触点，后续 touchstart 不重置起点', async () => {
    const wrapper = mountFab({ draggable: true, position: 'left-top' })
    await settle()

    fireTouch(rootOf(wrapper), 'touchstart', [
      [100, 100],
      [300, 300]
    ])
    fireTouch(rootOf(wrapper), 'touchmove', [[120, 120]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 36, left: 36 })

    fireTouch(rootOf(wrapper), 'touchstart', [[300, 300]])
    fireTouch(rootOf(wrapper), 'touchmove', [[120, 120]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 36, left: 36 })

    fireTouch(rootOf(wrapper), 'touchend', [[120, 120]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 36, left: 16 })
  })

  it('拖动后的合成 click 不误展开，下一次普通点击仍有效', async () => {
    const wrapper = mountFab({ draggable: true, position: 'left-bottom' })
    await settle()

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    fireTouch(rootOf(wrapper), 'touchmove', [[80, 600]])
    fireTouch(rootOf(wrapper), 'touchend', [[80, 600]])
    await settle()
    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('update:active')).toBeFalsy()

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('update:active')).toEqual([[true]])
  })

  it('仅拖动时阻止默认/冒泡；draggable=false 不拦截页面滚动', async () => {
    const wrapper = mountFab({ draggable: true, position: 'left-bottom' })
    await settle()

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    const small = fireTouch(rootOf(wrapper), 'touchmove', [[21, 600]])
    expect(small.preventDefault).not.toHaveBeenCalled()
    const moved = fireTouch(rootOf(wrapper), 'touchmove', [[40, 600]])
    expect(moved.preventDefault).toHaveBeenCalledTimes(1)
    expect(moved.stopPropagation).toHaveBeenCalledTimes(1)

    const fixed = mountFab({ draggable: false, position: 'left-bottom' })
    await settle()
    fireTouch(rootOf(fixed), 'touchstart', [[20, 600]])
    const ignored = fireTouch(rootOf(fixed), 'touchmove', [[120, 300]])
    expect(ignored.preventDefault).not.toHaveBeenCalled()
    expect(positionOf(fixed)).toEqual({ top: 591, left: 16 })
  })

  it('disabled 不阻止拖动；只阻止默认 trigger 点击', async () => {
    const wrapper = mountFab({ draggable: true, disabled: true, position: 'left-bottom' })
    await settle()

    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    fireTouch(rootOf(wrapper), 'touchmove', [[120, 300]])
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 291, left: 116 })

    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('update:active')).toBeFalsy()
  })

  it('拖动中卸载不残留状态或定时器', async () => {
    vi.useFakeTimers()
    const wrapper = mountFab({ draggable: true, position: 'left-bottom' })
    await settle()
    fireTouch(rootOf(wrapper), 'touchstart', [[20, 600]])
    fireTouch(rootOf(wrapper), 'touchmove', [[120, 300]])
    await settle()
    expect(() => wrapper.unmount()).not.toThrow()
    expect(vi.getTimerCount()).toBe(0)
  })
})

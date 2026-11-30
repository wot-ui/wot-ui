import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { useWebMediaGesture } from '../uni_modules/wot-ui-x/components/wd-swiper/web-media-gesture'

const wrappers: ReturnType<typeof mount>[] = []
const roots: HTMLElement[] = []
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  roots.splice(0).forEach((root) => root.remove())
  vi.restoreAllMocks()
})
function create(vertical = false) {
  const root = document.createElement('div')
  root.innerHTML = '<div class="wd-swiper__track"><div class="wd-swiper__item"></div></div>'
  document.body.append(root)
  roots.push(root)
  const track = root.querySelector('.wd-swiper__track')!
  const item = root.querySelector('.wd-swiper__item')!
  const enabled = ref(true)
  const prepare = vi.fn()
  const itemRect = ref(new DOMRect(24, 24, 100, 60))
  const readViewport = vi.spyOn(track, 'getBoundingClientRect').mockImplementation(() => new DOMRect(24, 24, 600, 360))
  vi.spyOn(item, 'getBoundingClientRect').mockImplementation(() => itemRect.value)
  const wrapper = mount(
    defineComponent({
      setup() {
        useWebMediaGesture(
          () => root,
          () => enabled.value,
          () => vertical,
          () => 6,
          prepare
        )
        return () => h('div')
      }
    })
  )
  wrappers.push(wrapper)
  return { wrapper, track, enabled, prepare, itemRect, readViewport }
}
function touch(type: string, count: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'touches', { value: Array.from({ length: count }, () => ({})) })
  return event
}

describe('Web Swiper visible media during native gestures', () => {
  it('reads the moving public geometry without changing the input event', () => {
    const { track, prepare, itemRect } = create()
    track.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(prepare).toHaveBeenLastCalledWith(0, 0)
    itemRect.value = new DOMRect(-526, 24, 100, 60)
    const event = new MouseEvent('mousemove', { bubbles: true, cancelable: true })
    expect(document.dispatchEvent(event)).toBe(true)
    expect(event.defaultPrevented).toBe(false)
    expect(prepare).toHaveBeenLastCalledWith(5, 6)
    document.dispatchEvent(new MouseEvent('mouseup'))
    prepare.mockClear()
    document.dispatchEvent(new MouseEvent('mousemove'))
    expect(prepare).not.toHaveBeenCalled()
  })
  it('maps vertical and circular placements including partially visible items', async () => {
    const { track, prepare, itemRect } = create(true)
    itemRect.value = new DOMRect(24, 384, 100, 60)
    track.dispatchEvent(touch('touchstart', 1))
    expect(prepare).toHaveBeenLastCalledWith(-6, -6)
    itemRect.value = new DOMRect(24, 414, 100, 60)
    track.dispatchEvent(touch('touchmove', 1))
    await Promise.resolve()
    expect(prepare).toHaveBeenLastCalledWith(-7, -6)
  })
  it('ignores multi-touch movement and stops on cancellation or blur', async () => {
    const { track, prepare } = create()
    track.dispatchEvent(touch('touchstart', 1))
    prepare.mockClear()
    track.dispatchEvent(touch('touchmove', 2))
    expect(prepare).not.toHaveBeenCalled()
    track.dispatchEvent(touch('touchend', 1))
    track.dispatchEvent(touch('touchmove', 1))
    await Promise.resolve()
    expect(prepare).toHaveBeenCalledTimes(1)
    track.dispatchEvent(touch('touchcancel', 0))
    prepare.mockClear()
    track.dispatchEvent(touch('touchmove', 1))
    expect(prepare).not.toHaveBeenCalled()
    track.dispatchEvent(new MouseEvent('mousedown'))
    window.dispatchEvent(new Event('blur'))
    prepare.mockClear()
    document.dispatchEvent(new MouseEvent('mousemove'))
    expect(prepare).not.toHaveBeenCalled()
  })
  it('skips geometry for full loading and removes document listeners on unmount', () => {
    const { wrapper, track, enabled, prepare, readViewport } = create()
    enabled.value = false
    track.dispatchEvent(new MouseEvent('mousedown'))
    document.dispatchEvent(new MouseEvent('mousemove'))
    expect(readViewport).not.toHaveBeenCalled()
    enabled.value = true
    track.dispatchEvent(new MouseEvent('mousedown'))
    wrapper.unmount()
    prepare.mockClear()
    document.dispatchEvent(new MouseEvent('mousemove'))
    track.dispatchEvent(touch('touchstart', 1))
    expect(prepare).not.toHaveBeenCalled()
  })
  it('ignores a zero-size track item', () => {
    const { track, itemRect, prepare } = create()
    itemRect.value = new DOMRect(0, 0, 0, 0)
    track.dispatchEvent(new MouseEvent('mousedown'))
    expect(prepare).not.toHaveBeenCalled()
  })

  it('observes stopped child touch events after the native geometry update', async () => {
    const { track, itemRect, prepare } = create()
    const item = track.firstElementChild!
    item.addEventListener('touchmove', (event) => {
      itemRect.value = new DOMRect(-526, 24, 100, 60)
      event.stopPropagation()
    })
    item.dispatchEvent(touch('touchstart', 1))
    prepare.mockClear()
    item.dispatchEvent(touch('touchmove', 1))
    expect(prepare).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(prepare).toHaveBeenLastCalledWith(5, 6)
  })

  it('drops a queued touch observation after unmount', async () => {
    const { wrapper, track, prepare } = create()
    track.dispatchEvent(touch('touchstart', 1))
    prepare.mockClear()
    track.dispatchEvent(touch('touchmove', 1))
    wrapper.unmount()
    await Promise.resolve()
    expect(prepare).not.toHaveBeenCalled()
  })
})

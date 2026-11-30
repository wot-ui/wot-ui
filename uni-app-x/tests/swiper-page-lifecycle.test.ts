import { beforeEach, describe, expect, it, vi } from 'vitest'
const callbacks = vi.hoisted(() => ({ show: [] as Array<() => void>, hide: [] as Array<() => void>, dispose: [] as Array<() => void> }))
vi.mock('@dcloudio/uni-app', () => ({ onShow: (fn: () => void) => callbacks.show.push(fn), onHide: (fn: () => void) => callbacks.hide.push(fn) }))
vi.mock('vue', () => ({ onBeforeUnmount: (fn: () => void) => callbacks.dispose.push(fn) }))
import { useSwiperPageLifecycle } from '../uni_modules/wot-ui-x/components/wd-swiper/page-lifecycle'
beforeEach(() => {
  callbacks.show.length = 0
  callbacks.hide.length = 0
  callbacks.dispose.length = 0
})
describe('page lifecycle callback release', () => {
  it('forwards each visibility change while mounted', () => {
    const show = vi.fn(),
      hide = vi.fn()
    useSwiperPageLifecycle(show, hide)
    callbacks.show[0]()
    callbacks.hide[0]()
    callbacks.show[0]()
    expect(show).toHaveBeenCalledTimes(2)
    expect(hide).toHaveBeenCalledTimes(1)
  })
  it('retained page hooks cannot invoke unmounted child callbacks', () => {
    const show = vi.fn(),
      hide = vi.fn()
    useSwiperPageLifecycle(show, hide)
    callbacks.dispose[0]()
    callbacks.show[0]()
    callbacks.hide[0]()
    callbacks.dispose[0]()
    expect(show).not.toHaveBeenCalled()
    expect(hide).not.toHaveBeenCalled()
  })
  it('unmounting one subscriber preserves another on the same page', () => {
    const first = vi.fn(),
      second = vi.fn()
    useSwiperPageLifecycle(first, first)
    useSwiperPageLifecycle(second, second)
    callbacks.dispose[0]()
    callbacks.show.forEach((fn) => fn())
    callbacks.hide.forEach((fn) => fn())
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(2)
  })
})

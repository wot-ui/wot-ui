import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Gallery from '../uni_modules/wot-ui-x/components/wd-image-preview/preview-gallery.vue'
const hooks = vi.hoisted(() => ({
  show: [] as Array<() => void>,
  hide: [] as Array<() => void>,
  notify: undefined as (() => void) | undefined,
  disconnect: vi.fn()
}))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (fn: () => void) => {
    hooks.show.push(fn)
    fn()
  },
  onHide: (fn: () => void) => hooks.hide.push(fn)
}))
vi.mock('../uni_modules/wot-ui-x/components/wd-swiper/track-observer', () => ({
  createTrackResizeObserver: (_target: unknown, fn: () => void) => {
    hooks.notify = fn
    return { mode: 'uni', disconnect: hooks.disconnect }
  }
}))
enableAutoUnmount(afterEach)
let width = 300,
  height = 600,
  deferred = false
let pending: Array<(rows: unknown[]) => void> = []
const queries = vi.fn()
const rect = () => ({ top: 0, left: 0, width, height })
const settle = async () => {
  for (let i = 0; i < 6; i++) await nextTick()
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (cb: (n: number) => void) => setTimeout(() => cb(Date.now()), 16))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
  hooks.show = []
  hooks.hide = []
  hooks.notify = undefined
  hooks.disconnect.mockClear()
  queries.mockClear()
  width = 300
  height = 600
  deferred = false
  pending = []
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery: () => {
      const query: any = {
        in: () => query,
        select: () => query,
        boundingClientRect: () => query,
        exec: (done: (rows: unknown[]) => void) => {
          queries()
          if (deferred) pending.push(done)
          else done([document.querySelector('.wd-image-preview__native-swiper') ? rect() : null])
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
const create = () =>
  mount(Gallery, { attachTo: document.body, props: { images: ['a.png', 'b.png', 'c.png'], current: 1, loop: false, lazyLoad: false } })
const isRelativeLayout = process.env.WOT_X_TEST_PLATFORM === 'app-harmony'
const isAndroid = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'
describe.skipIf(!isRelativeLayout && !isAndroid)('Gallery mounted measurement lifecycle (Vue adapter)', () => {
  it.runIf(isAndroid)('Android keeps every image mounted for distant transitions and releases removed identities', async () => {
    const w = create()
    const images = Array.from({ length: 12 }, (_, index) => `image-${index}.png`)
    await w.setProps({ images, current: 11, lazyLoad: true })
    await settle()
    expect(w.findAll('image').map((image) => image.attributes('src'))).toEqual(images)
    await w.setProps({ images: ['replacement.png'], current: 0 })
    await settle()
    expect(w.findAll('image').map((image) => image.attributes('src'))).toEqual(['replacement.png'])
    w.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('eager page show waits for real mounted geometry and initializes all items in one query', async () => {
    const w = create()
    await settle()
    expect(queries).toHaveBeenCalledTimes(1)
    const items = w.findAll('.wd-image-preview__lane > view')
    expect(items).toHaveLength(3)
    for (const item of items) {
      expect(item.attributes('style')).toContain(isRelativeLayout ? 'width: 100%' : `width: ${width}px`)
      expect(item.attributes('style')).toContain(isRelativeLayout ? 'height: 100%' : `height: ${height}px`)
    }
    expect(w.find('.wd-image-preview__lane').attributes('style')).toContain(isRelativeLayout ? 'translateX(-400%)' : `translateX(${-4 * width}px)`)
  })
  it('observer size changes keep current item aligned and preserve all images', async () => {
    const w = create()
    await settle()
    width = 480
    height = 320
    hooks.notify?.()
    await settle()
    expect(queries).toHaveBeenCalledTimes(2)
    expect(w.findAll('image')).toHaveLength(3)
    const item = w.findAll('.wd-image-preview__lane > view')[1]
    expect(item.attributes('style')).toContain(isRelativeLayout ? 'left: 400%' : `left: ${4 * width}px`)
    expect(item.attributes('style')).toContain(isRelativeLayout ? 'width: 100%' : `width: ${width}px`)
    expect(item.attributes('style')).toContain(isRelativeLayout ? 'height: 100%' : `height: ${height}px`)
    expect(w.find('.wd-image-preview__lane').attributes('style')).toContain(isRelativeLayout ? 'translateX(-400%)' : `translateX(${-4 * width}px)`)
  })
  it('hidden and unmounted instances ignore late measurement and observer callbacks, then resume fresh', async () => {
    const w = create()
    await settle()
    deferred = true
    hooks.notify?.()
    expect(pending).toHaveLength(1)
    hooks.hide.forEach((fn) => fn())
    hooks.notify?.()
    expect(queries).toHaveBeenCalledTimes(2)
    deferred = false
    width = 420
    height = 720
    hooks.show.forEach((fn) => fn())
    await settle()
    expect(queries).toHaveBeenCalledTimes(3)
    pending[0]([{ top: 0, left: 0, width: 700, height: 200 }])
    await settle()
    const surface = w.find('.wd-image-preview__native-swiper')
    await surface.trigger('touchstart', { touches: [{ identifier: 1, clientX: 300, clientY: 100 }] })
    await surface.trigger('touchmove', { touches: [{ identifier: 1, clientX: 200, clientY: 100 }] })
    const transform = (w.find('.wd-image-preview__lane').attributes('style') || '').match(/translateX\(([-.0-9]+)(?:%|px)\)/)
    expect(transform).not.toBeNull()
    expect(Number(transform![1])).toBeCloseTo(isRelativeLayout ? -(4 + 100 / 420) * 100 : -(4 * 420 + 100), 4)
    await vi.advanceTimersByTimeAsync(1000)
    await surface.trigger('touchend', { touches: [] })
    await vi.advanceTimersByTimeAsync(600)
    expect(w.emitted('change')).toBeUndefined()
    const notify = hooks.notify
    w.unmount()
    notify?.()
    hooks.show.forEach((fn) => fn())
    expect(queries).toHaveBeenCalledTimes(3)
    expect(hooks.disconnect).toHaveBeenCalledTimes(2)
  })
})

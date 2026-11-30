import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdSwiper from '../uni_modules/wot-ui-x/components/wd-swiper/wd-swiper.vue'
vi.mock('@dcloudio/uni-app', () => ({ onShow: () => {}, onHide: () => {} }))
const nativeTrack =
  process.env.WOT_X_TEST_PLATFORM === 'app-harmony' || ['app-ios', 'app-android'].includes(process.env.WOT_X_TEST_UTS_PLATFORM || '')
const webTrack = process.env.WOT_X_TEST_PLATFORM === 'h5'
const nativeMediaPath = webTrack || process.env.WOT_X_TEST_PLATFORM === 'mp-weixin'
let wrappers: ReturnType<typeof mount>[] = []
beforeEach(() => {
  vi.useFakeTimers()
  wrappers = []
  vi.stubGlobal('requestAnimationFrame', (cb: (time: number) => void) => setTimeout(() => cb(Date.now()), 16))
  vi.stubGlobal('cancelAnimationFrame', (id: ReturnType<typeof setTimeout>) => clearTimeout(id))
  vi.stubGlobal('uni', {
    createSelectorQuery: () => {
      const query = {
        in: () => query,
        select: () => query,
        boundingClientRect: () => query,
        exec: (cb: (rows: unknown[]) => void) => cb([{ width: 320, height: 240, left: 0, top: 0 }])
      }
      return query
    }
  })
})
afterEach(() => {
  for (const w of wrappers) w.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
async function create(props: Record<string, unknown> = {}) {
  const w = mount(WdSwiper, {
    props: { list: Array.from({ length: 8 }, (_, i) => 'image-' + i + '.png'), autoplay: false, duration: 80, indicator: false, ...props }
  })
  wrappers.push(w)
  await nextTick()
  await vi.advanceTimersByTimeAsync(200)
  return w
}
const point = (x: number) => ({ identifier: 1, clientX: x, clientY: 100 })
it.skipIf(!nativeTrack)('real controller emits one touch change before one current update and finish', async () => {
  const order: string[] = []
  const w = await create({
    onChange: () => order.push('change'),
    'onUpdate:current': () => order.push('update'),
    onAnimationfinish: () => order.push('finish')
  })
  const root = w.get('.wd-swiper__track')
  await root.trigger('touchstart', { touches: [point(260)] })
  await root.trigger('touchmove', { touches: [point(40)] })
  await root.trigger('touchend', { touches: [] })
  await vi.advanceTimersByTimeAsync(200)
  expect(order).toEqual(['change', 'update', 'finish'])
  expect(w.emitted('change')).toEqual([[{ current: 1, source: 'touch' }]])
  expect(w.emitted('update:current')).toEqual([[1]])
})
it.skipIf(!nativeTrack && !nativeMediaPath)('far jumps prepare every traversed image before animation and retain visited identity', async () => {
  const w = await create({ list: Array.from({ length: 30 }, (_, i) => 'image-' + i + '.png'), lazyLoad: true, duration: 500 })
  const original = w.get('image[src="image-0.png"]').element
  expect(w.findAll('image')).toHaveLength(3)
  await w.setProps({ current: 15 })
  for (let i = 0; i <= 16; i++) expect(w.find(`image[src="image-${i}.png"]`).exists(), `traversed image ${i}`).toBe(true)
  expect(w.findAll('image')).toHaveLength(18)
  await vi.advanceTimersByTimeAsync(600)
  expect(w.get('image[src="image-0.png"]').element).toBe(original)
  expect(w.emitted('update:current')?.at(-1)).toEqual([15])
})
it.skipIf(!nativeTrack && !nativeMediaPath)('noncircular multiple-item paths and interrupted moves prepare their whole viewport', async () => {
  const w = await create({
    list: Array.from({ length: 30 }, (_, i) => 'image-' + i + '.png'),
    lazyLoad: true,
    loop: false,
    displayMultipleItems: 6,
    duration: 500
  })
  expect(w.findAll('image')).toHaveLength(7)
  await w.setProps({ current: 15 })
  for (let i = 0; i <= 21; i++) expect(w.find(`image[src="image-${i}.png"]`).exists(), `traversed image ${i}`).toBe(true)
  await vi.advanceTimersByTimeAsync(120)
  await w.setProps({ current: 24 })
  for (let i = 0; i < 30; i++) expect(w.find(`image[src="image-${i}.png"]`).exists(), `interrupted image ${i}`).toBe(true)
  await vi.advanceTimersByTimeAsync(600)
  expect(w.emitted('update:current')?.at(-1)).toEqual([24])
})
it.skipIf(!nativeTrack)('real controller normalizes full initial window and increased noncircular visibility', async () => {
  const full = await create({ list: ['a', 'b', 'c', 'd', 'e', 'f'], displayMultipleItems: 6, current: 5 })
  expect(full.emitted('update:current')?.at(-1)).toEqual([0])
  const w = await create({ loop: false, current: 6 })
  await w.setProps({ displayMultipleItems: 6 })
  await vi.advanceTimersByTimeAsync(200)
  expect(w.emitted('update:current')?.at(-1)).toEqual([2])
})
it.skipIf(!nativeTrack)('real controller and observer retries leave no scheduled work after unmount', async () => {
  const w = await create({ autoplay: true, interval: 500 })
  w.unmount()
  wrappers = []
  const before = JSON.stringify(w.emitted())
  await vi.advanceTimersByTimeAsync(2000)
  expect(JSON.stringify(w.emitted())).toBe(before)
  expect(vi.getTimerCount()).toBe(0)
})

it.skipIf(!nativeTrack && !nativeMediaPath)('instantaneous jumps only preload the target neighborhood', async () => {
  const w = await create({ list: Array.from({ length: 30 }, (_, i) => 'image-' + i + '.png'), lazyLoad: true, duration: 0 })
  expect(w.findAll('image')).toHaveLength(3)
  await w.setProps({ current: 15 })
  await vi.advanceTimersByTimeAsync(50)
  expect(
    w
      .findAll('image')
      .map((x) => x.attributes('src'))
      .sort()
  ).toEqual(['image-0.png', 'image-1.png', 'image-14.png', 'image-15.png', 'image-16.png', 'image-29.png'])
})

it.skipIf(!nativeMediaPath)('native circular paths stay local at the boundary and cover an interrupted reverse jump', async () => {
  const w = await create({ list: Array.from({ length: 30 }, (_, i) => 'image-' + i + '.png'), lazyLoad: true, duration: 500 })
  await w.setProps({ current: 29 })
  expect(
    w
      .findAll('image')
      .map((image) => image.attributes('src'))
      .sort()
  ).toEqual(['image-0.png', 'image-1.png', 'image-28.png', 'image-29.png'])
  await w.get('swiper').trigger('animationfinish', { detail: { current: 29, source: '' } })
  await w.setProps({ current: 15 })
  expect(w.findAll('image')).toHaveLength(18)
  for (let i = 14; i < 30; i++) expect(w.find(`image[src="image-${i}.png"]`).exists()).toBe(true)
  await w.setProps({ current: 1 })
  expect(w.findAll('image')).toHaveLength(30)
  await w.setProps({ list: Array.from({ length: 30 }, (_, i) => 'new-' + i + '.png') })
  expect(w.findAll('image').map((image) => image.attributes('src'))).toEqual(['new-0.png', 'new-1.png', 'new-2.png'])
})

it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin')('微信首次触摸预载全列表，换源后重新按需加载', async () => {
  const w = await create({ list: Array.from({ length: 30 }, (_, i) => 'image-' + i + '.png'), lazyLoad: true, displayMultipleItems: 3 })
  expect(w.findAll('image')).toHaveLength(5)
  await w.get('.wd-swiper__touch-host').trigger('touchstart')
  expect(w.findAll('image')).toHaveLength(30)
  await w.setProps({ list: Array.from({ length: 30 }, (_, i) => 'replacement-' + i + '.png') })
  expect(w.findAll('image')).toHaveLength(5)
})

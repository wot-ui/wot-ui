import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive, watchEffect } from 'vue'
import { useSwiperTrack, type TrackProps } from '../uni_modules/wot-ui-x/components/wd-swiper/track'
let wrappers: Array<ReturnType<typeof mount>> = []
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (cb: (n: number) => void) => setTimeout(() => cb(Date.now()), 16))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
function create(extra: Partial<TrackProps> = {}) {
  const props = reactive<TrackProps>({
    total: 3,
    multiple: 1,
    current: 0,
    vertical: false,
    loop: true,
    width: 0,
    height: 0,
    before: 0,
    after: 0,
    duration: 0,
    autoplay: false,
    interval: 5000,
    easing: 'default',
    active: true,
    relativeLayout: true,
    ...extra
  })
  let track!: ReturnType<typeof useSwiperTrack>,
    evaluations = 0
  const events: any[] = []
  const w = mount(
    defineComponent({
      setup() {
        track = useSwiperTrack(props, (type, detail) => events.push({ type, detail }))
        for (let i = 0; i < 3; i++)
          watchEffect(() => {
            track.itemStyle(i)
            evaluations++
          })
        return () => h('div')
      }
    })
  )
  wrappers.push(w)
  return { props, track, events, evaluations: () => evaluations }
}
describe.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'app-harmony')('Internal fixed-single relative layout', () => {
  it('lays out before measurement and keeps percentage styles stable through parent resize', async () => {
    const x = create()
    expect(x.track.itemStyle(0)).toContain('left:300%')
    expect(x.track.itemStyle(0)).toContain('width:100%;height:100%')
    expect(x.track.laneTransform.value).toBe('translateX(-300%)')
    const calls = x.evaluations()
    x.props.width = 420
    x.props.height = 720
    await nextTick()
    expect(x.evaluations()).toBe(calls)
    expect(x.track.laneTransform.value).toBe('translateX(-300%)')
    x.props.width = 240
    x.props.height = 320
    await nextTick()
    expect(x.evaluations()).toBe(calls)
    expect(x.track.itemStyle(0)).toContain('width:100%')
  })
  it('uses measured pixels for gesture distance while relative geometry follows the resulting position', async () => {
    const x = create({ width: 400, height: 600 })
    const event = (v: number) => ({ touches: [{ identifier: 1, clientX: v, clientY: 100 }], preventDefault: vi.fn(), stopPropagation: vi.fn() })
    x.track.touchStart(event(300))
    x.track.touchMove(event(100))
    x.track.touchEnd({ ...event(100), touches: [] })
    await nextTick()
    expect(x.track.read().current).toBe(1)
    expect(x.events.filter((e) => e.type === 'change').map((e) => e.detail)).toEqual([{ current: 1, source: 'touch' }])
    expect(x.track.laneTransform.value).toBe('translateX(-400%)')
  })
  it('retains pixel layout for ordinary Swiper and ineligible initial geometry', () => {
    const normal = create({ relativeLayout: undefined, width: 400, height: 600 })
    expect(normal.track.itemStyle(0)).toContain('left:1200px')
    expect(normal.track.itemStyle(0)).toContain('width:400px')
    const multiple = create({ multiple: 2, width: 400, height: 600 })
    expect(multiple.track.itemStyle(0)).toContain('width:200px')
    const margin = create({ width: 400, height: 600, before: 20, after: 20 })
    expect(margin.track.itemStyle(0)).toContain('width:360px')
  })
})

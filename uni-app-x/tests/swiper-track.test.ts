import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, watchEffect } from 'vue'
import Track from './fixtures/swiper-track.vue'
let wrappers: any[] = []
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (cb: (n: number) => void) => setTimeout(() => cb(Date.now()), 16))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
})
afterEach(() => {
  for (const w of wrappers) w.unmount()
  wrappers = []
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
function create(extra: any = {}) {
  const w = mount(Track, {
    props: { total: 8, multiple: 6, current: 0, vertical: false, loop: true, width: 320, height: 240, duration: 180, ...extra }
  })
  wrappers.push(w)
  return w
}
async function advance(n = 300) {
  await vi.advanceTimersByTimeAsync(n)
  await nextTick()
}
function pointer(x: number, y = 100, id = 1) {
  return { clientX: x, clientY: y, identifier: id }
}
function root(w: any) {
  return w.find('#track')
}
describe('Swiper 公开轨道控制器', () => {
  it('crosses circular boundary with a single completion', async () => {
    const w = create({ current: 7 })
    w.vm.move(0, 'touch')
    await advance()
    expect(w.vm.read().current).toBe(0)
    expect(w.emitted('animationfinish')).toEqual([[{ current: 0, source: 'touch' }]])
  })
  it('parent current echo preserves source and does not restart the move', async () => {
    const Parent = defineComponent({
      setup() {
        const current = ref(0)
        return () =>
          h(Track, {
            total: 8,
            multiple: 6,
            current: current.value,
            vertical: false,
            loop: true,
            width: 320,
            height: 240,
            duration: 180,
            onChange: (e: any) => (current.value = e.current)
          })
      }
    })
    const w = mount(Parent)
    wrappers.push(w)
    const child = w.findComponent(Track)
    child.vm.move(7, 'autoplay')
    await advance()
    expect(child.emitted('change')).toEqual([[{ current: 7, source: 'autoplay' }]])
    expect(child.emitted('animationfinish')).toEqual([[{ current: 7, source: 'autoplay' }]])
  })
  it('rapid reversal suppresses the cancelled completion', async () => {
    const w = create()
    w.vm.move(7, 'autoplay')
    await advance(48)
    w.vm.move(0, 'touch')
    await advance()
    expect(w.emitted('animationfinish')).toEqual([[{ current: 0, source: 'touch' }]])
  })
  it('dimension/multiple change cancels stale animation', async () => {
    const w = create()
    w.vm.move(7, 'touch')
    await advance(48)
    await w.setProps({ total: 3, multiple: 3 })
    await advance()
    expect(w.vm.read().current).toBe(0)
    expect(w.vm.read().moving).toBe(false)
    expect(w.emitted('animationfinish')).toBeUndefined()
  })
  it('unmount cancels frames and autoplay timers', async () => {
    const w = create({ autoplay: true, interval: 80 })
    await advance(100)
    w.unmount()
    const count = w.emitted('change')?.length
    await advance(1000)
    expect(w.emitted('change')?.length).toBe(count)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('unmount releases the last media range and cancelled frames cannot restore it', async () => {
    const w = create({ total: 30, multiple: 1 })
    const getMediaRange = w.vm.getMediaRange
    w.vm.move(15, 'touch')
    await advance(48)
    expect(getMediaRange()).toEqual([0, 15])
    w.unmount()
    expect(getMediaRange()).toBeUndefined()
    await advance(1000)
    expect(getMediaRange()).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('autoplay off prevents new moves after the active animation', async () => {
    const w = create({ autoplay: true, interval: 80 })
    await advance(100)
    await w.setProps({ autoplay: false })
    const count = w.emitted('change')?.length
    await advance(1000)
    expect(w.emitted('change')?.length).toBe(count)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('does not schedule a full or undersized window', async () => {
    const w = create({ total: 6, autoplay: true })
    await advance(1000)
    expect(w.emitted('change')).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('locks the main axis then advances only one item', async () => {
    const w = create()
    await root(w).trigger('touchstart', { touches: [pointer(250)] })
    await root(w).trigger('touchmove', { touches: [pointer(40)] })
    await root(w).trigger('touchend', { touches: [], changedTouches: [pointer(40)] })
    await advance()
    expect(w.vm.read().current).toBe(1)
    expect(w.emitted('change')).toEqual([[{ current: 1, source: 'touch' }]])
  })
  it('cross-axis gestures leave the carousel alone', async () => {
    const w = create()
    await root(w).trigger('touchstart', { touches: [pointer(200, 100)] })
    await root(w).trigger('touchmove', { touches: [pointer(202, 150)] })
    await root(w).trigger('touchend', { touches: [], changedTouches: [pointer(202, 150)] })
    await advance()
    expect(w.vm.read().current).toBe(0)
    expect(w.emitted('change')).toBeUndefined()
  })
  it('touchcancel restores start without a stale target', async () => {
    const w = create()
    await root(w).trigger('touchstart', { touches: [pointer(250)] })
    await root(w).trigger('touchmove', { touches: [pointer(40)] })
    await root(w).trigger('touchcancel', { touches: [] })
    await advance()
    expect(w.vm.read().current).toBe(0)
    expect(w.emitted('change')).toBeUndefined()
  })
  it('a second pointer cancels the active drag before it can choose a target', async () => {
    const w = create()
    await root(w).trigger('touchstart', { touches: [pointer(250)] })
    await root(w).trigger('touchmove', { touches: [pointer(40)] })
    await root(w).trigger('touchstart', { touches: [pointer(40), pointer(160, 100, 2)] })
    await root(w).trigger('touchend', { touches: [pointer(40)], changedTouches: [pointer(160, 100, 2)] })
    await advance()
    expect(w.vm.read().current).toBe(0)
    expect(w.emitted('change')).toBeUndefined()
  })
  it('non-circular autoplay restarts from the first page after the last full window', async () => {
    const w = create({ loop: false, current: 2, autoplay: true, interval: 80 })
    await advance(300)
    expect(w.vm.read().current).toBe(0)
    expect(w.emitted('change')?.[0]).toEqual([{ current: 0, source: 'autoplay' }])
  })
  it('cross-axis touch during animation resumes the selected target', async () => {
    const w = create()
    w.vm.move(1, 'autoplay')
    await advance(64)
    await root(w).trigger('touchstart', { touches: [pointer(200, 100)] })
    await root(w).trigger('touchmove', { touches: [pointer(202, 150)] })
    await root(w).trigger('touchend', { touches: [] })
    await advance()
    expect(w.vm.read().viewport).toBe(1)
    expect(w.emitted('change')).toHaveLength(1)
    expect(w.emitted('animationfinish')).toEqual([[{ current: 1, source: 'autoplay' }]])
  })
  it('a tap during animation does not leave a fractional viewport', async () => {
    const w = create()
    w.vm.move(1, 'autoplay')
    await advance(64)
    await root(w).trigger('touchstart', { touches: [pointer(200, 100)] })
    await root(w).trigger('touchend', { touches: [] })
    await advance()
    expect(w.vm.read().viewport).toBe(1)
    expect(w.emitted('change')).toHaveLength(1)
    expect(w.emitted('animationfinish')).toEqual([[{ current: 1, source: 'autoplay' }]])
  })
  it('inactive page cancels animation and timers and resumes autoplay only when shown', async () => {
    const w = create({ autoplay: true, interval: 80 })
    await advance(120)
    await w.setProps({ active: false })
    const changes = w.emitted('change')?.length
    await advance(1000)
    expect(w.emitted('change')?.length).toBe(changes)
    expect(w.vm.read().moving).toBe(false)
    expect(w.vm.read().viewport).toBe(w.vm.read().current)
    expect(vi.getTimerCount()).toBe(0)
    await w.setProps({ active: true })
    await advance(100)
    expect(w.emitted('change')?.length).toBe((changes ?? 0) + 1)
  })

  it('reports the static-window canonical index on initial full visibility', async () => {
    const w = create({ total: 6, multiple: 6, current: 5 })
    await nextTick()
    expect(w.vm.read().current).toBe(0)
    expect(w.emitted('change')).toEqual([[{ current: 0, source: '' }]])
  })
  it('reports normalization when non-circular current changes beyond the last full window', async () => {
    const w = create({ loop: false, current: 2 })
    await w.setProps({ current: 7 })
    expect(w.vm.read().current).toBe(2)
    expect(w.emitted('change')).toEqual([[{ current: 2, source: '' }]])
  })
  it('increasing visible count normalizes current and notifies the media owner', async () => {
    const w = create({ loop: false, multiple: 1, current: 6 })
    await w.setProps({ multiple: 6 })
    await nextTick()
    expect(w.vm.read().current).toBe(2)
    expect(w.emitted('change')).toEqual([[{ current: 2, source: '' }]])
  })
})

it('only the relocated stable item invalidates its style subscription on a one-step jump', async () => {
  const w = create({ duration: 0 }),
    counts = Array(8).fill(0)
  const stops = counts.map((_, i) =>
    watchEffect(() => {
      w.vm.itemStyle(i)
      counts[i]++
    })
  )
  w.vm.move(1, 'touch')
  await nextTick()
  await nextTick()
  expect(counts.filter((x) => x > 1)).toHaveLength(1)
  stops.forEach((stop) => stop())
})

// Differential geometry checks cover boundary relocation, reverse jumps and structural changes.
describe('track style differential geometry', () => {
  it('matches the full placement model across jumps and structural changes', async () => {
    const w = create({ total: 30, multiple: 1, duration: 0 })
    for (const props of [
      { current: 29 },
      { current: 15 },
      { current: 0 },
      { current: 17 },
      { current: 3 },
      { multiple: 6 },
      { current: 29 },
      { loop: false, current: 29 },
      { vertical: true, width: 400, height: 360 },
      { total: 3, multiple: 3, current: 2 },
      { loop: true, total: 8, multiple: 6, current: 7 },
      { current: 0 }
    ]) {
      await w.setProps(props)
      await advance(32)
      const state = w.vm.read(),
        p = w.props(),
        unit = (p.vertical ? p.height : p.width) / Math.max(1, p.multiple)
      state.placements.forEach((position: number, index: number) => {
        const style = w.vm.itemStyle(index)
        const match = style.match(p.vertical ? /top:([-\d.]+)px/ : /left:([-\d.]+)px/)
        expect(Number(match?.[1])).toBeCloseTo((position + p.total) * unit, 5)
      })
    }
  })
})

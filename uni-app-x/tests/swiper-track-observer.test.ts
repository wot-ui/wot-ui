import { beforeEach, afterEach, it, expect, vi } from 'vitest'
let callbacks: any[] = []
let instances: any[] = []
beforeEach(() => {
  vi.resetModules()
  callbacks = []
  instances = []
  vi.stubGlobal(
    'UniResizeObserver',
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
      constructor(cb: any) {
        callbacks.push(cb)
        instances.push(this)
      }
    }
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
})
async function create() {
  return (await import('../uni_modules/wot-ui-x/components/wd-swiper/track-observer')).createTrackResizeObserver
}
it('routes only changed element notifications', async () => {
  const make = await create(),
    a = {},
    b = {},
    one = vi.fn(),
    two = vi.fn()
  const x = make(a, one, 'a'),
    y = make(b, two, 'b')
  callbacks[0]([{ target: a }])
  expect(one).toHaveBeenCalledTimes(1)
  expect(two).not.toHaveBeenCalled()
  x!.disconnect()
  y!.disconnect()
})
it('reuses one native observer across one hundred complete lifecycles', async () => {
  const make = await create()
  for (let i = 0; i < 100; i++) {
    const x = make({}, () => {}, String(i))
    x!.disconnect()
  }
  expect(instances).toHaveLength(1)
  expect(instances[0].unobserve).toHaveBeenCalledTimes(100)
  expect(instances[0].disconnect).toHaveBeenCalledTimes(100)
})
it('releasing one target preserves the other live subscription', async () => {
  const make = await create(),
    a = {},
    b = {},
    one = vi.fn(),
    two = vi.fn()
  const x = make(a, one, 'a'),
    y = make(b, two, 'b')
  x!.disconnect()
  callbacks[0]([{ target: a }, { target: b }])
  expect(one).not.toHaveBeenCalled()
  expect(two).toHaveBeenCalledTimes(1)
  expect(instances[0].disconnect).not.toHaveBeenCalled()
  y!.disconnect()
})
it('retained native callback cannot notify an unmounted owner', async () => {
  const make = await create(),
    a = {},
    cb = vi.fn()
  const x = make(a, cb, 'a')
  x!.disconnect()
  x!.disconnect()
  callbacks[0]([{ target: a }])
  expect(cb).not.toHaveBeenCalled()
  expect(instances[0].unobserve).toHaveBeenCalledTimes(1)
})
it('deduplicates repeated entries from a single native callback', async () => {
  const make = await create(),
    a = {},
    cb = vi.fn()
  const x = make(a, cb, 'a')
  callbacks[0]([{ target: a }, { target: a }])
  expect(cb).toHaveBeenCalledTimes(1)
  x!.disconnect()
})

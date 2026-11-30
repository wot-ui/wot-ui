import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest'
const mock = vi.hoisted(() => ({ notify: undefined as (() => void) | undefined, disconnect: vi.fn(), fail: false }))
vi.mock('../uni_modules/wot-ui-x/components/wd-resize/observer', () => ({
  resolveResizeObserverTarget: (target: unknown) => target,
  createPublicResizeObserver: (_target: unknown, notify: () => void) => {
    mock.notify = notify
    return mock.fail ? null : { mode: 'uni', disconnect: mock.disconnect }
  }
}))
import { createTrackResizeObserver } from '../uni_modules/wot-ui-x/components/wd-swiper/track-observer'
beforeEach(() => {
  vi.stubGlobal('UniResizeObserver', undefined)
  mock.notify = undefined
  mock.fail = false
  mock.disconnect.mockReset()
})
describe('native observer callback scope release', () => {
  it('delivers notifications while connected and preserves disconnect', () => {
    const cb = vi.fn()
    const observer = createTrackResizeObserver({}, cb, 'track')
    mock.notify!()
    expect(cb).toHaveBeenCalledTimes(1)
    observer!.disconnect()
    expect(mock.disconnect).toHaveBeenCalledTimes(1)
  })
  it('retained native callback cannot reach component after disconnect', () => {
    const cb = vi.fn()
    const observer = createTrackResizeObserver({}, cb, 'track')
    const retained = mock.notify!
    observer!.disconnect()
    retained()
    expect(cb).not.toHaveBeenCalled()
  })
  it('failed observer setup also releases the notification target', () => {
    mock.fail = true
    const cb = vi.fn()
    expect(createTrackResizeObserver({}, cb, 'track')).toBeNull()
    mock.notify!()
    expect(cb).not.toHaveBeenCalled()
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

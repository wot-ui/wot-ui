import { beforeEach, describe, expect, it, vi } from 'vitest'
const hooks = vi.hoisted(() => ({
  show: [] as Array<() => void>,
  hide: [] as Array<() => void>,
  resize: [] as Array<() => void>,
  dispose: [] as Array<() => void>
}))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (fn: () => void) => hooks.show.push(fn),
  onHide: (fn: () => void) => hooks.hide.push(fn),
  onResize: (fn: () => void) => hooks.resize.push(fn)
}))
vi.mock('vue', () => ({ onBeforeUnmount: (fn: () => void) => hooks.dispose.push(fn) }))
import { usePageLifecycleRelay } from '../uni_modules/wot-ui-x/composables/use-page-lifecycle-relay'

beforeEach(() => {
  for (const list of Object.values(hooks)) list.length = 0
})
describe('detachable page lifecycle callbacks', () => {
  it('preserves show hide and resize order while mounted', () => {
    const calls: string[] = []
    usePageLifecycleRelay(
      () => calls.push('show'),
      () => calls.push('hide'),
      () => calls.push('resize')
    )
    hooks.show[0]()
    hooks.resize[0]()
    hooks.hide[0]()
    hooks.show[0]()
    expect(calls).toEqual(['show', 'resize', 'hide', 'show'])
  })
  it('retained page callbacks cannot reach disposed subscribers', () => {
    const callback = vi.fn()
    usePageLifecycleRelay(callback, callback, callback)
    hooks.dispose[0]()
    hooks.dispose[0]()
    hooks.show[0]()
    hooks.hide[0]()
    hooks.resize[0]()
    expect(callback).not.toHaveBeenCalled()
  })
  it('disposing one child preserves other children on the same page', () => {
    const first = vi.fn(),
      second = vi.fn()
    usePageLifecycleRelay(first, first, first)
    usePageLifecycleRelay(second, second, second)
    hooks.dispose[0]()
    for (const list of [hooks.show, hooks.hide, hooks.resize]) for (const callback of list) callback()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(3)
  })
  it('does not register resize when the subscriber has no resize behavior', () => {
    usePageLifecycleRelay(vi.fn(), vi.fn())
    expect(hooks.resize).toHaveLength(0)
    expect(hooks.dispose).toHaveLength(1)
  })
})

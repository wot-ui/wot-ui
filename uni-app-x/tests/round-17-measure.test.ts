import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFloatingMeasure } from '../uni_modules/wot-ui-x/components/wd-popover/measure'
import { createStickyMeasure } from '../uni_modules/wot-ui-x/components/wd-sticky-box/measure'
import { resolveFloatingAppearance } from '../uni_modules/wot-ui-x/components/wd-popover/appearance'
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
for (const [name, create] of [
  ['浮层', createFloatingMeasure],
  ['Sticky', createStickyMeasure]
] as const) {
  describe(name + ' 查询生命周期', () => {
    it('无回调查询超时并结算 null', async () => {
      vi.useFakeTimers()
      const query = {
        in() {
          return query
        },
        select() {
          return query
        },
        boundingClientRect() {
          return query
        },
        exec() {}
      }
      vi.stubGlobal('uni', { createSelectorQuery: () => query })
      const reader = create({}),
        result = reader.read('#target')
      await vi.advanceTimersByTimeAsync(500)
      expect(await result).toBeNull()
      expect(vi.getTimerCount()).toBe(0)
    })
    it('取消/卸载结算查询，迟到回调无效且不残留 timer', async () => {
      vi.useFakeTimers()
      let callback: (value: unknown) => void = () => {}
      const query = {
        in() {
          return query
        },
        select() {
          return query
        },
        boundingClientRect(fn: typeof callback) {
          callback = fn
          return query
        },
        exec() {}
      }
      vi.stubGlobal('uni', { createSelectorQuery: () => query })
      const reader = create({}),
        first = reader.read('#target')
      reader.cancel()
      expect(await first).toBeNull()
      const second = reader.read('#target')
      reader.dispose()
      callback({ top: 0, left: 0, right: 20, bottom: 10, width: 20, height: 10 })
      expect(await second).toBeNull()
      expect(await reader.read('#target')).toBeNull()
      expect(vi.getTimerCount()).toBe(0)
    })
    it('API 缺失/抛错返回失败而非伪造零尺寸', async () => {
      vi.stubGlobal('uni', {})
      expect(await create({}).read('#target')).toBeNull()
      vi.stubGlobal('uni', {
        createSelectorQuery() {
          throw new Error('scope unavailable')
        }
      })
      expect(await create({}).read('#target')).toBeNull()
    })
  })
}
it('组件令牌实际优先于语义覆盖；缺少生成键时沿用语义默认', () => {
  const semantic = resolveFloatingAppearance({ 'filled-oppo': '#111111', 'text-secondary': '#eeeeee', 'padding-loose': '20px' }, 'popover')
  expect(semantic.bg).toBe('#111111')
  expect(semantic.color).toBe('#eeeeee')
  expect(semantic.padding).toBe('20px')
  const overrides = resolveFloatingAppearance({ 'popover-bg': '#ff0000', 'filled-oppo': '#111111', 'popover-z-index': '0' }, 'popover')
  expect(overrides.bg).toBe('#ff0000')
  expect(overrides.zIndex).toBe('0')
})

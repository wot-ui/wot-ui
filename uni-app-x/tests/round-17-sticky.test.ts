import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Sticky from '../uni_modules/wot-ui-x/components/wd-sticky/wd-sticky.vue'
import { resolveStickyPosition } from '../uni_modules/wot-ui-x/components/wd-sticky/position'
import { STICKY_BOX_KEY } from '../uni_modules/wot-ui-x/components/wd-sticky-box/types'
const lifecycle = vi.hoisted(() => ({ hide: [] as (() => void)[], show: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({ onHide: (fn: () => void) => lifecycle.hide.push(fn), onShow: (fn: () => void) => lifecycle.show.push(fn) }))
enableAutoUnmount(afterEach)
let top = 100,
  left = 20,
  deferred = false
let pending: (() => void)[] = []
let queries = 0
beforeEach(() => {
  vi.useFakeTimers()
  top = 100
  left = 20
  queries = 0
  deferred = false
  pending = []
  lifecycle.hide = []
  lifecycle.show = []
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let callback: (rect: unknown) => void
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
        exec() {
          queries++
          const rect = { top, left, width: 100, height: 40, bottom: top + 40, right: left + 100 }
          if (deferred) pending.push(() => callback(rect))
          else callback(rect)
        }
      }
      return query
    }
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
async function settle() {
  for (let i = 0; i < 8; i++) await nextTick()
}
function fixture(box?: { top: number; bottom: number; height: number; width: number; left: number; right: number }) {
  return mount(Sticky, {
    slots: { default: '<text>吸顶内容</text>' },
    global: {
      stubs: {
        WdResize: {
          template: '<view><slot /></view>',
          mounted() {
            this.$emit('resize', { width: 100, height: 40 })
          }
        }
      },
      provide: box ? { [STICKY_BOX_KEY as symbol]: { read: () => Promise.resolve(box) } } : {}
    }
  })
}
describe('Sticky 边界', () => {
  it('普通 → 吸顶 → 脱离容器底边 → 回到普通', () => {
    const box = { top: 0, height: 120, bottom: 120 }
    expect(resolveStickyPosition(20, 40, 0, box).state).toBe('normal')
    expect(resolveStickyPosition(-20, 40, 0, box).position).toBe('fixed')
    expect(resolveStickyPosition(-100, 40, 0, { ...box, top: -100, bottom: 20 })).toEqual({
      position: 'absolute',
      top: 80,
      boxLeaved: true,
      state: 'sticky'
    })
    expect(resolveStickyPosition(20, 40, 0, box).top).toBe(0)
  })
  it('容器不比内容高时不吸顶；offset 与临界值生效', () => {
    expect(resolveStickyPosition(-100, 120, 50, { top: -100, bottom: 20, height: 120 }).state).toBe('normal')
    expect(resolveStickyPosition(50, 40, 50, null).position).toBe('fixed')
    expect(resolveStickyPosition(51, 40, 50, null).position).toBe('absolute')
  })
  it('保留尺寸占位、定期读取位置，水平位置响应更新', async () => {
    const wrapper = fixture()
    await settle()
    expect(wrapper.vm.stickyState.height).toBe(40)
    top = -10
    await vi.advanceTimersByTimeAsync(55)
    await settle()
    expect(wrapper.find('.wd-sticky').attributes('style')).toContain('position: fixed')
    left = 44
    await vi.advanceTimersByTimeAsync(55)
    await settle()
    expect(wrapper.find('.wd-sticky').attributes('style')).toContain('left: 44px')
  })
  it('最近容器的底边限制优先于顶边，offset 更新重测', async () => {
    top = -100
    const wrapper = fixture({ top: -100, bottom: 20, height: 120, width: 300, left: 0, right: 300 })
    await settle()
    expect(wrapper.vm.stickyState.boxLeaved).toBe(true)
    expect(wrapper.vm.stickyState.top).toBe(80)
    await wrapper.setProps({ offsetTop: 50 })
    await settle()
    expect(wrapper.vm.stickyState.boxLeaved).toBe(true)
  })
  it('隐藏时停采样；隐藏期间修改 offset 不恢复；显示后恢复', async () => {
    const wrapper = fixture()
    await settle()
    lifecycle.hide.forEach((fn) => fn())
    const before = queries
    await wrapper.setProps({ offsetTop: 25 })
    await vi.advanceTimersByTimeAsync(300)
    expect(queries).toBe(before)
    lifecycle.show.forEach((fn) => fn())
    await settle()
    expect(queries).toBeGreaterThan(before)
  })
  it('卸载时停止后续采样并丢弃迟到响应', async () => {
    deferred = true
    const wrapper = fixture()
    await settle()
    const state = wrapper.vm.stickyState
    wrapper.unmount()
    pending.forEach((fn) => fn())
    await settle()
    await vi.advanceTimersByTimeAsync(500)
    expect(queries).toBe(2)
    expect(state.position).toBe('relative')
  })
})

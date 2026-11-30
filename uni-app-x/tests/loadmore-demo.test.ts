import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { LOADMORE_MAX, createLoadmoreDemo, formatLoadmoreItem, useLoadmoreDemo } from '../pages/loadmore/demo-state'

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

/** 推进 fake timer；控制器只更新 ref，断言无需等待 Vue 渲染。 */
function tick(ms: number) {
  vi.advanceTimersByTime(ms)
}

describe('Loadmore Demo 页面状态机（fake timer，仅逻辑；不证明原生 scrolltolower 实际触发）', () => {
  it('完整流程 0→15→30→45→error→重试 60→下一次到底 finished', () => {
    const demo = createLoadmoreDemo()
    expect(demo.state.value).toBe('loading')
    expect(demo.num.value).toBe(0)
    expect(demo.max).toBe(LOADMORE_MAX)

    demo.start()
    expect(vi.getTimerCount()).toBe(1)
    tick(199)
    expect(demo.num.value).toBe(0)
    expect(demo.state.value).toBe('loading')
    tick(1)
    expect(demo.num.value).toBe(15)
    expect(demo.state.value).toBe('loading')
    expect(vi.getTimerCount()).toBe(0)

    demo.reachBottom()
    tick(200)
    expect(demo.num.value).toBe(30)

    demo.reachBottom()
    tick(200)
    expect(demo.num.value).toBe(45)

    // 45 条再次到底只显示 error，不自动请求。
    demo.reachBottom()
    expect(demo.state.value).toBe('error')
    expect(demo.num.value).toBe(45)
    expect(vi.getTimerCount()).toBe(0)
    tick(1000)
    expect(demo.num.value).toBe(45)

    // 错误态点击重试进入 200ms 请求，等待期间仍是 error，完成后回到 loading 并到 60。
    demo.reload()
    expect(demo.state.value).toBe('error')
    expect(vi.getTimerCount()).toBe(1)
    tick(200)
    expect(demo.num.value).toBe(60)
    expect(demo.state.value).toBe('loading')

    // 下一次到底才 finished；完成后不再增加，也不再发请求。
    demo.reachBottom()
    expect(demo.state.value).toBe('finished')
    expect(demo.num.value).toBe(60)
    expect(vi.getTimerCount()).toBe(0)
    demo.reachBottom()
    demo.reload()
    expect(demo.state.value).toBe('finished')
    expect(demo.num.value).toBe(60)
    expect(vi.getTimerCount()).toBe(0)
    demo.dispose()
  })

  it('200ms 内的重复 scrolltolower/reload 合并为一次请求，不超过 60', () => {
    const demo = createLoadmoreDemo()
    demo.start()
    demo.reachBottom()
    demo.reachBottom()
    expect(vi.getTimerCount()).toBe(1)
    tick(200)
    expect(demo.num.value).toBe(15)

    demo.reachBottom()
    demo.reachBottom()
    demo.reachBottom()
    expect(vi.getTimerCount()).toBe(1)
    tick(200)
    expect(demo.num.value).toBe(30)

    demo.reachBottom()
    tick(200)
    demo.reachBottom()
    demo.reachBottom()
    expect(demo.num.value).toBe(45)
    // 45 条时到底进入 error，不叠加请求。
    demo.reachBottom()
    expect(demo.state.value).toBe('error')
    expect(vi.getTimerCount()).toBe(0)

    demo.reload()
    demo.reload()
    demo.reachBottom()
    expect(vi.getTimerCount()).toBe(1)
    tick(200)
    expect(demo.num.value).toBe(60)
    expect(demo.num.value).toBeLessThanOrEqual(LOADMORE_MAX)
    demo.dispose()
  })

  it('dispose 取消计时器，晚回调不写状态', () => {
    const demo = createLoadmoreDemo()
    demo.start()
    expect(vi.getTimerCount()).toBe(1)
    demo.dispose()
    expect(vi.getTimerCount()).toBe(0)
    tick(1000)
    expect(demo.num.value).toBe(0)
    expect(demo.state.value).toBe('loading')
  })

  it('页面组合式入口在卸载时清理计时器', () => {
    const Host = defineComponent({
      setup() {
        const demo = useLoadmoreDemo()
        demo.start()
        return () => h('view', { class: 'demo-host' }, String(demo.num.value))
      }
    })
    const wrapper = mount(Host)
    expect(wrapper.get('.demo-host').text()).toBe('0')
    expect(vi.getTimerCount()).toBe(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    tick(1000)
  })

  it('旧列表文案表达式保持源码实际结果：这是一条测试11、151、451、601', () => {
    expect(formatLoadmoreItem(1)).toBe('这是一条测试11')
    expect(formatLoadmoreItem(15)).toBe('这是一条测试151')
    expect(formatLoadmoreItem(45)).toBe('这是一条测试451')
    expect(formatLoadmoreItem(60)).toBe('这是一条测试601')
  })
})

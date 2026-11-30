import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdFab from '../uni_modules/wot-ui-x/components/wd-fab/wd-fab.vue'
import {
  clampFabPosition,
  normalizeFabGap,
  reanchorFabValue,
  resolveFabBounds,
  resolveFabPosition,
  resolveFabSnap
} from '../uni_modules/wot-ui-x/components/wd-fab/geometry'
import { readFabTouch, stopFabTouch } from '../uni_modules/wot-ui-x/components/wd-fab/gesture'
import {
  createFabMeasurement,
  readFabTriggerSize,
  readFabWindow,
  resolveFabTriggerSize,
  subscribeFabWindowResize
} from '../uni_modules/wot-ui-x/components/wd-fab/measure'
import { createFabGroup, useFabGroup } from '../uni_modules/wot-ui-x/components/wd-fab/group'
import type { FabExpose, FabPosition } from '../uni_modules/wot-ui-x/components/wd-fab/types'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function settle() {
  for (let i = 0; i < 12; i++) await nextTick()
}

describe('Fab 非有限输入与宿主能力', () => {
  it('非法边距和窗口尺寸归一后仍有有效闭区间，不输出 NaN', () => {
    const gap = normalizeFabGap({ top: NaN, right: -5, bottom: Infinity, left: 0 })
    expect(gap).toEqual({ top: 16, right: 0, bottom: 16, left: 0 })
    const bounds = resolveFabBounds({ width: NaN, height: Infinity, top: -1 }, gap, { width: NaN, height: Infinity })
    expect(bounds).toEqual({ minTop: 16, maxTop: 16, minLeft: 0, maxLeft: 0 })
    expect(clampFabPosition(NaN, Infinity, bounds)).toEqual({ top: 16, left: 0 })
    expect(resolveFabPosition('unknown' as FabPosition, bounds)).toEqual({ top: 16, left: 0 })
    expect(reanchorFabValue(NaN, 10, 20, 5, 30)).toBe(5)
    expect(resolveFabSnap(NaN, Infinity, NaN, bounds)).toEqual({ left: 0, direction: 'left' })
  })

  it('touches/changedTouches 按阶段互相回退；空或非法坐标不进入手势', () => {
    const point = { clientX: 10, clientY: 20 }
    expect(readFabTouch({ changedTouches: [point] })).toBe(point)
    expect(readFabTouch({ touches: [point] }, true)).toBe(point)
    expect(readFabTouch({ changedTouches: [point] }, true)).toBe(point)
    expect(readFabTouch({})).toBeNull()
    expect(readFabTouch({ touches: [{ clientX: NaN, clientY: 0 }] })).toBeNull()
    expect(readFabTouch({ touches: [{ clientX: 0, clientY: Infinity }] })).toBeNull()
    expect(() => stopFabTouch({})).not.toThrow()
    const preventDefault = vi.fn(),
      stopPropagation = vi.fn()
    stopFabTouch({ preventDefault, stopPropagation })
    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(stopPropagation).toHaveBeenCalledTimes(1)
  })

  it('窗口 API 缺失/异常返回零尺寸；旧接口和 screen 尺寸兜底', () => {
    for (const api of [
      undefined,
      {},
      { getWindowInfo: () => undefined },
      {
        getWindowInfo: () => {
          throw new Error('不可用')
        }
      }
    ]) {
      vi.stubGlobal('uni', api)
      expect(readFabWindow(true)).toEqual({ width: 0, height: 0, top: 0 })
    }
    vi.stubGlobal('uni', { getSystemInfoSync: () => ({ windowWidth: -1, windowHeight: NaN, screenWidth: 400, screenHeight: 800, windowTop: 20 }) })
    expect(readFabWindow(true)).toEqual({ width: 400, height: 800, top: 20 })
    expect(readFabWindow(false).top).toBe(0)
  })

  it('不存在或抛错的查询明确失败；空数组/空节点/非法宽高都不能充当尺寸', () => {
    for (const api of [
      undefined,
      {},
      { createSelectorQuery: () => null },
      { createSelectorQuery: () => ({}) },
      {
        createSelectorQuery: () => {
          throw new Error('查询异常')
        }
      }
    ]) {
      vi.stubGlobal('uni', api)
      const done = vi.fn()
      readFabTriggerSize({}, 'trigger', done)
      expect(done).toHaveBeenCalledTimes(1)
      expect(done).toHaveBeenCalledWith(null)
    }
    for (const rects of [null, [], [null], [{ width: NaN, height: 10 }], [{ width: 10, height: 0 }]]) expect(resolveFabTriggerSize(rects)).toBeNull()
  })

  it('resize 能力缺失或订阅失败可安全清理；取消失败也只尝试一次且使用原回调', () => {
    const handler = vi.fn()
    for (const api of [
      undefined,
      {},
      {
        onWindowResize: () => {
          throw new Error('订阅失败')
        }
      }
    ]) {
      vi.stubGlobal('uni', api)
      expect(() => subscribeFabWindowResize(handler)()).not.toThrow()
    }
    const onWindowResize = vi.fn(),
      offWindowResize = vi.fn(() => {
        throw new Error('取消失败')
      })
    vi.stubGlobal('uni', { onWindowResize, offWindowResize })
    const stop = subscribeFabWindowResize(handler)
    stop()
    stop()
    expect(onWindowResize).toHaveBeenCalledWith(handler)
    expect(offWindowResize).toHaveBeenCalledTimes(1)
    expect(offWindowResize).toHaveBeenCalledWith(handler)
    vi.stubGlobal('uni', { onWindowResize })
    expect(() => subscribeFabWindowResize(handler)()).not.toThrow()
  })

  it('测量抛错结束等待，销毁后不启动新请求或接受迟到尺寸', async () => {
    vi.useFakeTimers()
    const throwing = createFabMeasurement(() => {
      throw new Error('查询失败')
    })
    await expect(throwing.measure()).resolves.toBeNull()
    throwing.dispose()
    let callback: (size: { width: number; height: number } | null) => void = () => {}
    const read = vi.fn((done) => {
      callback = done
    })
    const measurement = createFabMeasurement(read)
    const pending = measurement.measure()
    measurement.dispose()
    measurement.dispose()
    callback({ width: 100, height: 100 })
    await expect(pending).resolves.toBeNull()
    await expect(measurement.measure()).resolves.toBeNull()
    expect(read).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Fab 组与组件卸载边界', () => {
  it('重复注册不增加成员，dispose 后所有句柄成为安全空操作', () => {
    const group = createFabGroup()
    const handle = { close: vi.fn() }
    const remove = group.register(handle)
    group.register(handle)()
    expect(group.size()).toBe(1)
    group.dispose()
    remove()
    remove()
    group.register(handle)()
    group.closeAll()
    group.closeOthers({ close: vi.fn() })
    expect(group.size()).toBe(0)
    expect(handle.close).not.toHaveBeenCalled()
  })

  it('页面 API 缺失、异常或无有效页面时不建立跨页共享组', () => {
    for (const getPages of [
      undefined,
      () => [],
      () => ['route'],
      () => {
        throw new Error('无页面')
      }
    ]) {
      vi.stubGlobal('getCurrentPages', getPages)
      let group: ReturnType<typeof useFabGroup> = null
      const wrapper = mount(
        defineComponent({
          setup() {
            group = useFabGroup()
            return () => h('div')
          }
        })
      )
      expect(group).toBeNull()
      wrapper.unmount()
    }
  })

  it('无页面与测量能力仍可展开；展开中关闭 expandable 清理菜单，卸载后旧公开句柄无效', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('getCurrentPages', undefined)
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667 }) })
    const onUpdate = vi.fn()
    const wrapper = mount(WdFab, { props: { 'onUpdate:active': onUpdate }, slots: { default: () => h('text', '操作菜单') } })
    await settle()
    const api = wrapper.vm as unknown as FabExpose
    api.open()
    await settle()
    await vi.advanceTimersByTimeAsync(32)
    expect(wrapper.text()).toContain('操作菜单')
    await wrapper.setProps({ expandable: false, gap: { top: 0, left: 0 } })
    await settle()
    expect(wrapper.text()).not.toContain('操作菜单')
    expect(onUpdate).toHaveBeenCalledWith(true)
    const before = onUpdate.mock.calls.length
    wrapper.unmount()
    api.open()
    api.close()
    expect(onUpdate).toHaveBeenCalledTimes(before)
    await vi.runAllTimersAsync()
    expect(vi.getTimerCount()).toBe(0)
  })
})

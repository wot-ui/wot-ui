import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPublicResizeObserver, resolveResizeObserverTarget } from '../uni_modules/wot-ui-x/components/wd-resize/observer'
import { isResizeSensorScrollActionable, resolveResizeSensorPlan } from '../uni_modules/wot-ui-x/components/wd-resize/sensor'

class MockObserver {
  static instances: MockObserver[] = []
  static throwOnObserve = false
  observed: unknown[] = []
  disconnected = 0
  constructor(public callback: (entries?: unknown) => void) {
    MockObserver.instances.push(this)
  }
  observe(target: unknown) {
    if (MockObserver.throwOnObserve) throw new Error('observe failed')
    this.observed.push(target)
  }
  unobserve() {}
  disconnect() {
    this.disconnected++
  }
}

function resetMock() {
  MockObserver.instances = []
  MockObserver.throwOnObserve = false
}

beforeEach(() => {
  resetMock()
  vi.stubGlobal('UniResizeObserver', undefined)
  vi.stubGlobal('ResizeObserver', MockObserver)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  resetMock()
})

describe('App/Web 公开 observer 适配（contentRect 不参与坐标）', () => {
  it('App 优先 UniResizeObserver，并观察传入的公开元素', () => {
    vi.stubGlobal('UniResizeObserver', MockObserver)
    const target = { tag: 'UniElement' }
    const notify = vi.fn()
    const handle = createPublicResizeObserver(target, notify)
    expect(handle?.mode).toBe('uni')
    expect(MockObserver.instances).toHaveLength(1)
    expect(MockObserver.instances[0].observed).toEqual([target])

    MockObserver.instances[0].callback([{ contentRect: { top: 999, left: 999, width: 1, height: 1 } }])
    expect(notify).toHaveBeenCalledTimes(1)
    // 通知不携带 entry 数据，组件随后用 selector query 重新读取六字段。
    expect(notify.mock.calls[0]).toHaveLength(0)

    handle?.disconnect()
    expect(MockObserver.instances[0].disconnected).toBe(1)
  })

  it('缺少 UniResizeObserver 时 Web 使用浏览器 ResizeObserver', () => {
    const notify = vi.fn()
    const target = { nodeType: 1 }
    const handle = createPublicResizeObserver(target, notify)
    expect(handle?.mode).toBe('web')
    expect(MockObserver.instances[0].observed).toEqual([target])
    MockObserver.instances[0].callback()
    expect(notify).toHaveBeenCalledTimes(1)
    handle?.disconnect()
  })

  it('组件实例优先取 $el；缺失或非对象目标返回 null', () => {
    const element = { nodeType: 1 }
    expect(resolveResizeObserverTarget({ $el: element })).toBe(element)
    expect(resolveResizeObserverTarget(element)).toBe(element)
    expect(resolveResizeObserverTarget(null)).toBeNull()
    expect(resolveResizeObserverTarget('element')).toBeNull()
    expect(createPublicResizeObserver(null, () => {})).toBeNull()
  })

  it('Uni observe 失败时断开并回退 Web，双方都不可用返回 null', () => {
    let uniDisconnected = 0
    class ThrowingUniObserver {
      constructor() {}
      observe() {
        throw new Error('observe failed')
      }
      disconnect() {
        uniDisconnected++
      }
    }
    vi.stubGlobal('UniResizeObserver', ThrowingUniObserver)
    const handle = createPublicResizeObserver({ tag: 'element' }, () => {})
    expect(handle?.mode).toBe('web')
    expect(uniDisconnected).toBe(1)

    resetMock()
    vi.stubGlobal('UniResizeObserver', undefined)
    vi.stubGlobal('ResizeObserver', undefined)
    expect(createPublicResizeObserver({ tag: 'element' }, () => {})).toBeNull()
  })

  it('模板 ref 不可用时按容器 id 走公开 uni.getElementById', () => {
    const element = { tag: 'UniElement-by-id' }
    vi.stubGlobal('uni', { getElementById: (id: string) => (id === 'resize-node' ? element : null) })
    const notify = vi.fn()
    const handle = createPublicResizeObserver(null, notify, 'resize-node')
    expect(handle?.mode).toBe('web')
    expect(MockObserver.instances[0].observed).toEqual([element])
    MockObserver.instances[0].callback()
    expect(notify).toHaveBeenCalledTimes(1)
    handle?.disconnect()
    vi.unstubAllGlobals()
  })

  it('构造函数异常时返回 null，不抛出到组件', () => {
    class ThrowingObserver {
      constructor() {
        throw new Error('constructor failed')
      }
    }
    vi.stubGlobal('ResizeObserver', ThrowingObserver)
    expect(createPublicResizeObserver({ tag: 'element' }, () => {})).toBeNull()
  })
})

describe('微信局部滚动传感器（方向、重置反馈与命中隔离）', () => {
  it('按矩形计算四个方向请求值与夹紧预期值', () => {
    const plan = resolveResizeSensorPlan(100, 50)
    expect(plan.expandTop).toBe(100050)
    expect(plan.expandLeft).toBe(100100)
    expect(plan.shrinkTop).toBe(175)
    expect(plan.shrinkLeft).toBe(350)
    expect(plan.expandTopExpected).toBe(99950)
    expect(plan.expandLeftExpected).toBe(99900)
    expect(plan.shrinkTopExpected).toBe(75)
    expect(plan.shrinkLeftExpected).toBe(150)
  })

  it('零尺寸与非法尺寸不产生 NaN 或负数', () => {
    const plan = resolveResizeSensorPlan(0, Number.NaN)
    expect(plan.expandTop).toBe(100000)
    expect(plan.expandLeft).toBe(100000)
    expect(plan.shrinkTop).toBe(0)
    expect(plan.expandTopExpected).toBe(100000)
    expect(plan.shrinkLeftExpected).toBe(0)
  })

  it('当前/上一次的请求值与预期值都视为自身重置，返回不可动作', () => {
    const current = resolveResizeSensorPlan(100, 50)
    const previous = resolveResizeSensorPlan(80, 40)

    expect(isResizeSensorScrollActionable('expand-vertical', { scrollTop: current.expandTop }, current, previous)).toBe(false)
    expect(isResizeSensorScrollActionable('expand-vertical', { scrollTop: current.expandTopExpected }, current, previous)).toBe(false)
    expect(isResizeSensorScrollActionable('expand-vertical', { scrollTop: previous.expandTop }, current, previous)).toBe(false)
    expect(isResizeSensorScrollActionable('expand-vertical', { scrollTop: previous.expandTopExpected }, current, previous)).toBe(false)
    expect(isResizeSensorScrollActionable('shrink-horizontal', { scrollLeft: current.shrinkLeftExpected }, current, previous)).toBe(false)
  })

  it('明显不同的滚动位置才请求重新测量', () => {
    const current = resolveResizeSensorPlan(100, 50)
    expect(isResizeSensorScrollActionable('expand-vertical', { scrollTop: 12345 }, current, null)).toBe(true)
    expect(isResizeSensorScrollActionable('expand-horizontal', { scrollLeft: 54321 }, current, null)).toBe(true)
    expect(isResizeSensorScrollActionable('shrink-vertical', { scrollTop: 999 }, current, null)).toBe(true)
    expect(isResizeSensorScrollActionable('shrink-horizontal', { scrollLeft: 999 }, current, null)).toBe(true)
  })

  it('缺失方向值、NaN 与未布防状态都不触发', () => {
    const current = resolveResizeSensorPlan(100, 50)
    expect(isResizeSensorScrollActionable('expand-vertical', { scrollLeft: 5 }, current, null)).toBe(false)
    expect(isResizeSensorScrollActionable('expand-vertical', { scrollTop: Number.NaN }, current, null)).toBe(false)
    expect(isResizeSensorScrollActionable('expand-vertical', null, current, null)).toBe(false)
    expect(isResizeSensorScrollActionable('expand-vertical', { scrollTop: 100050 }, null, null)).toBe(false)
  })

  it('尺寸不变时反复收到重置滚动保持不可动作，不形成无限通知', () => {
    let plan = resolveResizeSensorPlan(100, 50)
    const events = [plan.expandTopExpected, plan.expandTop]
    for (let index = 0; index < 20; index++) {
      const actionable = isResizeSensorScrollActionable('expand-vertical', { scrollTop: events[index % events.length] }, plan, null)
      expect(actionable).toBe(false)
      plan = resolveResizeSensorPlan(100, 50)
    }
  })
})

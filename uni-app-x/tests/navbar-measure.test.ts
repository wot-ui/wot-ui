import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  NAVBAR_CAPSULE_GAP,
  onNavbarWindowResize,
  readNavbarCapsule,
  readNavbarWindowInfo,
  resolveNavbarHeights,
  resolveNavbarMetrics,
  resolveNavbarRightInset,
  type NavbarCapsuleRect
} from '../uni_modules/wot-ui-x/components/wd-navbar/device-info'
import { createNavbarMeasure, isValidNavbarRect, readNavbarRect, type NavbarRect } from '../uni_modules/wot-ui-x/components/wd-navbar/measure'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const capsule = (overrides: Partial<NavbarCapsuleRect> = {}): NavbarCapsuleRect => ({
  width: 87,
  height: 32,
  left: 281,
  right: 368,
  top: 24,
  bottom: 56,
  ...overrides
})

const rect = (height: number, width = 375): NavbarRect => ({ left: 0, top: 0, width, height })

describe('Navbar 窗口/胶囊信息与高度计算（纯函数）', () => {
  it('优先 getWindowInfo，statusBarHeight 缺失时按 safeAreaInsets → safeArea 回退；screen 与 window 分开保留', () => {
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({
        statusBarHeight: 20,
        windowWidth: 375,
        windowHeight: 700,
        screenWidth: 375,
        screenHeight: 812,
        safeAreaInsets: { top: 44 },
        safeArea: { top: 44 }
      })
    })
    expect(readNavbarWindowInfo()).toEqual({
      statusBarHeight: 20,
      safeAreaTop: 44,
      windowWidth: 375,
      windowHeight: 700,
      screenWidth: 375,
      screenHeight: 812
    })

    vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { top: 24 }, windowHeight: 690 }) })
    const insetOnly = readNavbarWindowInfo()
    expect(insetOnly?.statusBarHeight).toBe(24)
    expect(insetOnly?.windowHeight).toBe(690)

    vi.stubGlobal('uni', { getWindowInfo: () => ({ safeArea: { top: 18 } }) })
    expect(readNavbarWindowInfo()?.statusBarHeight).toBe(18)

    // 没有 getWindowInfo 时退回 getSystemInfoSync。
    vi.stubGlobal('uni', { getSystemInfoSync: () => ({ statusBarHeight: 26, windowWidth: 414 }) })
    expect(readNavbarWindowInfo()?.statusBarHeight).toBe(26)
    expect(readNavbarWindowInfo()?.windowWidth).toBe(414)
  })

  it('窗口 API 缺失、抛错或返回非对象时返回 null，不用屏幕高度猜测安全区', () => {
    expect(readNavbarWindowInfo()).toBeNull()
    vi.stubGlobal('uni', {
      getWindowInfo: () => {
        throw new Error('not ready')
      }
    })
    expect(readNavbarWindowInfo()).toBeNull()
    vi.stubGlobal('uni', { getWindowInfo: () => undefined })
    expect(readNavbarWindowInfo()).toBeNull()
  })

  it('胶囊只有真实可用区域才有效：全零、负尺寸、上下颠倒与越界都返回 null', () => {
    vi.stubGlobal('uni', { getMenuButtonBoundingClientRect: () => capsule() })
    expect(
      readNavbarCapsule({ statusBarHeight: 20, safeAreaTop: 44, windowWidth: 375, windowHeight: 700, screenWidth: 375, screenHeight: 812 })
    ).toEqual(capsule())

    vi.stubGlobal('uni', { getMenuButtonBoundingClientRect: () => ({ width: 0, height: 0, left: 0, right: 0, top: 0, bottom: 0 }) })
    expect(readNavbarCapsule(null)).toBeNull()

    vi.stubGlobal('uni', { getMenuButtonBoundingClientRect: () => capsule({ bottom: 10 }) })
    expect(readNavbarCapsule(null)).toBeNull()

    vi.stubGlobal('uni', { getMenuButtonBoundingClientRect: () => capsule({ right: 400 }) })
    expect(
      readNavbarCapsule({ statusBarHeight: 20, safeAreaTop: 44, windowWidth: 375, windowHeight: 700, screenWidth: 375, screenHeight: 812 })
    ).toBeNull()

    vi.stubGlobal('uni', {
      getMenuButtonBoundingClientRect: () => {
        throw new Error('not supported')
      }
    })
    expect(readNavbarCapsule(null)).toBeNull()

    vi.unstubAllGlobals()
    expect(readNavbarCapsule(null)).toBeNull()
  })

  it('有胶囊才用旧公式；无胶囊/非正结果回退主题高度，不再产生负数导航高度', () => {
    const windowInfo = { statusBarHeight: 20, safeAreaTop: 44, windowWidth: 375, windowHeight: 700, screenWidth: 375, screenHeight: 812 }
    expect(resolveNavbarMetrics(windowInfo, capsule(), 44)).toEqual({ statusBarHeight: 20, navBarHeight: 40 })
    expect(resolveNavbarMetrics(windowInfo, null, 44)).toEqual({ statusBarHeight: 20, navBarHeight: 44 })
    // 旧实现：10 + (0 - 20) * 2 = -30；x 回退 52 的主题值。
    expect(resolveNavbarMetrics(windowInfo, capsule({ height: 10, top: 0, bottom: 10 }), 52)).toEqual({ statusBarHeight: 20, navBarHeight: 52 })
    expect(resolveNavbarMetrics(null, null, Number.NaN)).toEqual({ statusBarHeight: 0, navBarHeight: 44 })
    // 没有窗口信息时不采用胶囊公式（状态栏未知），仍回退主题高度。
    expect(resolveNavbarMetrics(null, capsule(), 44)).toEqual({ statusBarHeight: 0, navBarHeight: 44 })
  })

  it('状态栏只在 safeAreaInsetTop 开启时计入一次', () => {
    const metrics = { statusBarHeight: 20, navBarHeight: 44 }
    expect(resolveNavbarHeights(metrics, true)).toEqual({ statusBarHeight: 20, navBarHeight: 44, topInset: 20, totalHeight: 64 })
    expect(resolveNavbarHeights(metrics, false)).toEqual({ statusBarHeight: 20, navBarHeight: 44, topInset: 0, totalHeight: 44 })
    // 只加一次；不是 navBarHeight + 2 * statusBarHeight。
    expect(resolveNavbarHeights(metrics, true).totalHeight).not.toBe(metrics.navBarHeight + metrics.statusBarHeight * 2)
    expect(resolveNavbarHeights({ statusBarHeight: 0, navBarHeight: 44 }, true).totalHeight).toBe(44)
    expect(resolveNavbarHeights({ statusBarHeight: 20, navBarHeight: Number.NaN }, false).totalHeight).toBe(44)
  })

  it('右侧避让距离只在胶囊有效且窗口宽度可用时为正数', () => {
    const windowInfo = { statusBarHeight: 20, safeAreaTop: 44, windowWidth: 375, windowHeight: 700, screenWidth: 375, screenHeight: 812 }
    expect(resolveNavbarRightInset(windowInfo, capsule())).toBe(375 - 281 + NAVBAR_CAPSULE_GAP)
    expect(resolveNavbarRightInset(windowInfo, null)).toBe(0)
    expect(resolveNavbarRightInset({ ...windowInfo, windowWidth: 0 }, capsule())).toBe(0)
    expect(resolveNavbarRightInset(null, capsule())).toBe(0)
  })

  it('窗口尺寸变化订阅在 API 缺失时返回空清理函数，可用时成对注册/取消', () => {
    const unsubscribeMissing = onNavbarWindowResize(() => {})
    expect(typeof unsubscribeMissing).toBe('function')
    unsubscribeMissing()

    const handler = vi.fn()
    const onWindowResize = vi.fn()
    const offWindowResize = vi.fn()
    vi.stubGlobal('uni', { onWindowResize, offWindowResize })
    const unsubscribe = onNavbarWindowResize(handler)
    expect(onWindowResize).toHaveBeenCalledWith(handler)
    unsubscribe()
    expect(offWindowResize).toHaveBeenCalledWith(handler)
  })
})

describe('Navbar 占位测量（节点查询与请求生命周期）', () => {
  it('rect 合法性拒绝 NaN 与零尺寸', () => {
    expect(isValidNavbarRect(rect(44))).toBe(true)
    expect(isValidNavbarRect(rect(0))).toBe(false)
    expect(isValidNavbarRect({ ...rect(44), width: 0 })).toBe(false)
    expect(isValidNavbarRect({ ...rect(44), top: Number.NaN })).toBe(false)
    expect(isValidNavbarRect(null)).toBe(false)
  })

  it('readNavbarRect 使用实例作用域与唯一节点选择器；空结果/异常/缺少 API 都回调 null', () => {
    const scope = { marker: 'instance' }
    let receivedScope: unknown
    const selectors: string[] = []
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in(value: unknown) {
            receivedScope = value
            return query
          },
          select(selector: string) {
            selectors.push(selector)
            return { boundingClientRect: () => query }
          },
          exec(callback: (value: unknown) => void) {
            callback([rect(64)])
          }
        }
        return query
      }
    })
    let value: NavbarRect | null | undefined
    readNavbarRect(scope, 'wd-navbar-1', (next) => (value = next))
    expect(receivedScope).toBe(scope)
    expect(selectors).toEqual(['#wd-navbar-1'])
    expect(value).toEqual(rect(64))

    // 单节点适配层直接返回对象也接受。
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in: () => query,
          select: () => ({ boundingClientRect: () => query }),
          exec: (callback: (value: unknown) => void) => callback(rect(68))
        }
        return query
      }
    })
    readNavbarRect(scope, 'wd-navbar-2', (next) => (value = next))
    expect(value).toEqual(rect(68))

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in: () => query,
          select: () => ({ boundingClientRect: () => query }),
          exec: (callback: (value: unknown) => void) => callback([])
        }
        return query
      }
    })
    readNavbarRect(scope, 'wd-navbar-3', (next) => (value = next))
    expect(value).toBeNull()

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        throw new Error('query failed')
      }
    })
    readNavbarRect(scope, 'wd-navbar-4', (next) => (value = next))
    expect(value).toBeNull()

    vi.unstubAllGlobals()
    readNavbarRect(scope, 'wd-navbar-5', (next) => (value = next))
    expect(value).toBeNull()
  })

  it('有效高度提交，零尺寸按失败处理', async () => {
    const commit = vi.fn()
    const controller = createNavbarMeasure((done) => done(rect(64)), 500)
    await expect(controller.measure()).resolves.toBe(64)
    expect(commit).not.toHaveBeenCalled()

    const zero = createNavbarMeasure((done) => done(rect(0)), 500)
    await expect(zero.measure()).resolves.toBeNull()
    controller.dispose()
    zero.dispose()
  })

  it('超时按失败结束；超时后的迟到回调不再提交', async () => {
    vi.useFakeTimers()
    const callbacks: ((value: NavbarRect | null) => void)[] = []
    const controller = createNavbarMeasure((done) => callbacks.push(done), 500)
    const pending = controller.measure()
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeNull()
    expect(vi.getTimerCount()).toBe(0)

    callbacks[0](rect(64))
    await Promise.resolve()
    controller.dispose()
  })

  it('新请求取消旧请求；旧回调即使晚到也不写占位', async () => {
    const callbacks: ((value: NavbarRect | null) => void)[] = []
    const controller = createNavbarMeasure((done) => callbacks.push(done), 500)
    const first = controller.measure()
    const second = controller.measure()
    callbacks[0](rect(60))
    await expect(first).resolves.toBeNull()
    callbacks[1](rect(72))
    await expect(second).resolves.toBe(72)
    controller.dispose()
  })

  it('cancel / dispose 让在途请求与后续请求都返回 null，且不残留计时器', async () => {
    vi.useFakeTimers()
    const callbacks: ((value: NavbarRect | null) => void)[] = []
    const controller = createNavbarMeasure((done) => callbacks.push(done), 500)
    const cancelled = controller.measure()
    controller.cancel()
    await expect(cancelled).resolves.toBeNull()
    await vi.advanceTimersByTimeAsync(600)
    expect(vi.getTimerCount()).toBe(0)

    const disposed = controller.measure()
    controller.dispose()
    await expect(disposed).resolves.toBeNull()
    callbacks[1](rect(90))
    await Promise.resolve()
    await expect(controller.measure()).resolves.toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })
})

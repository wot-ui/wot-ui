import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import {
  createSlideVerifyGeometry,
  createSlideVerifyMeasure,
  isSlideVerifyGeometryUsable,
  isValidSlideVerifyRect,
  readSlideVerifyRect,
  type SlideVerifyGeometry,
  type SlideVerifyRect
} from '../uni_modules/wot-ui-x/components/wd-slide-verify/measure'
import {
  SLIDE_VERIFY_RESET_DURATION,
  formatSlideVerifyPx,
  resolveSlideVerifyPx,
  roundSlideVerifyPx
} from '../uni_modules/wot-ui-x/components/wd-slide-verify/style-values'
import {
  SLIDE_VERIFY_DEFAULT_ICON_PREFIX,
  isSlideVerifyClassIconSupported,
  resolveSlideVerifyIconClasses,
  resolveSlideVerifyIconMode,
  resolveSlideVerifyIconSize
} from '../uni_modules/wot-ui-x/components/wd-slide-verify/icon'
import {
  findSlideVerifyTouch,
  isSlideVerifyTouchReleased,
  readSlideVerifyTouchPoint,
  stopSlideVerifyTouch
} from '../uni_modules/wot-ui-x/components/wd-slide-verify/gesture'

/**
 * wd-slide-verify 的纯逻辑契约：矩形校验、几何、测量请求生命周期、令牌映射、
 * 图标模式与触点读取。jsdom 不证明原生测量、真实手势或三端渲染，这些由 Codex 三端验收。
 */

const validRect: SlideVerifyRect = { left: 0, top: 0, width: 300, height: 40 }

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('矩形校验与几何', () => {
  it('有效矩形生成 maxPosition = max(0, width - height)', () => {
    expect(isValidSlideVerifyRect(validRect)).toBe(true)
    expect(createSlideVerifyGeometry(validRect)).toEqual({ width: 300, height: 40, maxPosition: 260 })
  })

  it('宽高相等时几何仍有效，但 maxPosition 为 0 且不可用于判定成功', () => {
    const geometry = createSlideVerifyGeometry({ left: 0, top: 0, width: 40, height: 40 })
    expect(geometry).toEqual({ width: 40, height: 40, maxPosition: 0 })
    expect(isSlideVerifyGeometryUsable(geometry)).toBe(false)
  })

  it('零尺寸、负数、NaN、Infinity 与 null 都视为无效', () => {
    expect(createSlideVerifyGeometry({ left: 0, top: 0, width: 0, height: 40 })).toBeNull()
    expect(createSlideVerifyGeometry({ left: 0, top: 0, width: 300, height: 0 })).toBeNull()
    expect(createSlideVerifyGeometry({ left: 0, top: 0, width: -1, height: 40 })).toBeNull()
    expect(createSlideVerifyGeometry({ left: 0, top: 0, width: Number.NaN, height: 40 })).toBeNull()
    expect(createSlideVerifyGeometry({ left: 0, top: 0, width: Number.POSITIVE_INFINITY, height: 40 })).toBeNull()
    expect(createSlideVerifyGeometry(null)).toBeNull()
    expect(isSlideVerifyGeometryUsable(null)).toBe(false)
  })
})

describe('公开 selector query 读取', () => {
  it('读取第一条 boundingClientRect 并回调矩形', () => {
    const done = vi.fn()
    let usedScope: unknown = 'none'
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in(scope: unknown) {
            usedScope = scope
            return query
          },
          select(selector: string) {
            expect(selector).toBe('#wd-slide-verify-test')
            return { boundingClientRect: () => query }
          },
          exec(callback: (rects: unknown) => void) {
            callback([{ left: 1, top: 2, width: 300, height: 40 }])
          }
        }
        return query
      }
    })
    readSlideVerifyRect('proxy', 'wd-slide-verify-test', done)
    expect(usedScope).toBe('proxy')
    expect(done).toHaveBeenCalledWith({ left: 1, top: 2, width: 300, height: 40 })
  })

  it('空结果、非对象结果、查询抛错与 API 缺失都回调 null', () => {
    const done = vi.fn()

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in: () => query,
          select: () => ({ boundingClientRect: () => query }),
          exec: (callback: (rects: unknown) => void) => callback([])
        }
        return query
      }
    })
    readSlideVerifyRect(undefined, 'id', done)
    expect(done).toHaveBeenLastCalledWith(null)

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in: () => query,
          select: () => ({ boundingClientRect: () => query }),
          exec: (callback: (rects: unknown) => void) => callback([null])
        }
        return query
      }
    })
    readSlideVerifyRect(undefined, 'id', done)
    expect(done).toHaveBeenLastCalledWith(null)

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        throw new Error('query failed')
      }
    })
    readSlideVerifyRect(undefined, 'id', done)
    expect(done).toHaveBeenLastCalledWith(null)

    vi.stubGlobal('uni', {})
    readSlideVerifyRect(undefined, 'id', done)
    expect(done).toHaveBeenLastCalledWith(null)

    vi.unstubAllGlobals()
    readSlideVerifyRect(undefined, 'id', done)
    expect(done).toHaveBeenLastCalledWith(null)
  })
})

describe('测量请求生命周期', () => {
  it('同步有效测量提交几何并结束 Promise', async () => {
    const commit = vi.fn<[geometry: SlideVerifyGeometry | null], void>()
    const controller = createSlideVerifyMeasure(
      (id, done) => {
        expect(id).toBe('root')
        done(validRect)
      },
      commit,
      'root'
    )
    await expect(controller.update()).resolves.toEqual({ width: 300, height: 40, maxPosition: 260 })
    expect(commit).toHaveBeenCalledWith({ width: 300, height: 40, maxPosition: 260 })
  })

  it('无效矩形提交 null，不把 0 尺寸当成可用几何', async () => {
    const commit = vi.fn<[geometry: SlideVerifyGeometry | null], void>()
    const controller = createSlideVerifyMeasure(
      (_id, done) => {
        done({ left: 0, top: 0, width: 0, height: 0 })
      },
      commit,
      'root'
    )
    await expect(controller.update()).resolves.toBeNull()
    expect(commit).toHaveBeenCalledWith(null)
  })

  it('读取器抛错时结束 Promise 并提交 null', async () => {
    const commit = vi.fn<[geometry: SlideVerifyGeometry | null], void>()
    const controller = createSlideVerifyMeasure(
      () => {
        throw new Error('boom')
      },
      commit,
      'root'
    )
    await expect(controller.update()).resolves.toBeNull()
    expect(commit).toHaveBeenCalledWith(null)
  })

  it('超时按失败处理，迟到结果不再提交', async () => {
    vi.useFakeTimers()
    const commit = vi.fn<[geometry: SlideVerifyGeometry | null], void>()
    let late: ((rect: SlideVerifyRect | null) => void) | undefined
    const controller = createSlideVerifyMeasure(
      (_id, done) => {
        late = done
      },
      commit,
      'root',
      500
    )
    const pending = controller.update()
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeNull()
    expect(commit).toHaveBeenCalledWith(null)
    late?.(validRect)
    await vi.advanceTimersByTimeAsync(0)
    expect(commit).toHaveBeenCalledTimes(1)
  })

  it('并发 update：旧请求被取消，只提交最新一次结果', async () => {
    const commit = vi.fn<[geometry: SlideVerifyGeometry | null], void>()
    const callbacks: Array<(rect: SlideVerifyRect | null) => void> = []
    const controller = createSlideVerifyMeasure(
      (_id, done) => {
        callbacks.push(done)
      },
      commit,
      'root'
    )
    const first = controller.update()
    const second = controller.update()
    await expect(first).resolves.toBeNull()
    callbacks[0](validRect)
    expect(commit).not.toHaveBeenCalled()
    callbacks[1]({ left: 0, top: 0, width: 200, height: 40 })
    await expect(second).resolves.toEqual({ width: 200, height: 40, maxPosition: 160 })
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenCalledWith({ width: 200, height: 40, maxPosition: 160 })
  })

  it('cancel 让在途 Promise 结束且不提交，迟到结果被丢弃', async () => {
    const commit = vi.fn<[geometry: SlideVerifyGeometry | null], void>()
    let late: ((rect: SlideVerifyRect | null) => void) | undefined
    const controller = createSlideVerifyMeasure(
      (_id, done) => {
        late = done
      },
      commit,
      'root'
    )
    const pending = controller.update()
    controller.cancel()
    await expect(pending).resolves.toBeNull()
    late?.(validRect)
    expect(commit).not.toHaveBeenCalled()
  })

  it('dispose 后 update 立即结束，晚到回调与后续请求都不再提交', async () => {
    const commit = vi.fn<[geometry: SlideVerifyGeometry | null], void>()
    let late: ((rect: SlideVerifyRect | null) => void) | undefined
    const controller = createSlideVerifyMeasure(
      (_id, done) => {
        late = done
      },
      commit,
      'root'
    )
    const pending = controller.update()
    controller.dispose()
    await expect(pending).resolves.toBeNull()
    late?.(validRect)
    await expect(controller.update()).resolves.toBeNull()
    expect(commit).not.toHaveBeenCalled()
  })
})

describe('令牌映射与像素工具', () => {
  it('浅色主题逐项映射到已生成的基础/语义令牌', () => {
    const theme = resolveTheme('light')
    expect(theme['slide-verify-height']).toBe('40px')
    expect(theme['slide-verify-bg']).toBe(theme['filled-bottom'])
    expect(theme['slide-verify-track-bg']).toBe(theme['success-main'])
    expect(theme['slide-verify-disabled-opacity']).toBe(theme['opacity-disabled'])
    expect(theme['slide-verify-radius']).toBe(theme['radius-large'])
    expect(theme['slide-verify-text-color']).toBe(theme['text-main'])
    expect(theme['slide-verify-success-text-color']).toBe(theme['text-white'])
    expect(theme['slide-verify-button-bg']).toBe(theme['filled-oppo'])
    expect(theme['slide-verify-button-color']).toBe(theme['icon-secondary'])
    expect(theme['slide-verify-button-success-color']).toBe(theme['success-main'])
    expect(theme['slide-verify-button-border-color']).toBe(theme['border-light'])
    expect(theme['slide-verify-success-icon-size']).toBe('20px')
  })

  it('暗色主题跟随基础令牌变化，不固定浅色值', () => {
    const light = resolveTheme('light')
    const dark = resolveTheme('dark')
    expect(dark['slide-verify-bg']).not.toBe(light['slide-verify-bg'])
    expect(dark['slide-verify-text-color']).not.toBe(light['slide-verify-text-color'])
  })

  it('像素格式化收敛浮点误差并拒绝 NaN', () => {
    expect(roundSlideVerifyPx(140.00000000000003)).toBe(140)
    expect(formatSlideVerifyPx(139.999)).toBe('140px')
    expect(formatSlideVerifyPx(Number.NaN)).toBe('0px')
    expect(formatSlideVerifyPx(Number.POSITIVE_INFINITY)).toBe('0px')
    expect(resolveSlideVerifyPx('40px', 40)).toBe(40)
    expect(resolveSlideVerifyPx(40, 20)).toBe(40)
    expect(resolveSlideVerifyPx(0, 40)).toBe(40)
    expect(resolveSlideVerifyPx('0px', 40)).toBe(40)
    expect(resolveSlideVerifyPx('2em', 40)).toBe(40)
    expect(resolveSlideVerifyPx(undefined, 40)).toBe(40)
    expect(SLIDE_VERIFY_RESET_DURATION).toBe(300)
  })
})

describe('图标模式', () => {
  it('内置图标名、默认前缀与图片路径走 wd-icon', () => {
    expect(resolveSlideVerifyIconMode({ name: 'double-right', cssIcon: false })).toBe('icon')
    expect(resolveSlideVerifyIconMode({ name: 'double-right', cssIcon: false, iconPrefix: SLIDE_VERIFY_DEFAULT_ICON_PREFIX })).toBe('icon')
    expect(resolveSlideVerifyIconMode({ name: '/static/icons/drag.png', cssIcon: false })).toBe('icon')
    expect(resolveSlideVerifyIconMode({ name: '/static/icons/drag.png', cssIcon: true })).toBe('icon')
    expect(resolveSlideVerifyIconClasses({ name: 'double-right', cssIcon: false })).toEqual([])
    expect(resolveSlideVerifyIconClasses({ name: 'double-right', cssIcon: false, iconPrefix: 'wd-icon' })).toEqual([])
  })

  it('cssIcon 与自定义 iconPrefix 生成旧版类名组合', () => {
    expect(resolveSlideVerifyIconMode({ name: 'i-carbon-arrow-right', cssIcon: true })).toBe('class')
    expect(resolveSlideVerifyIconClasses({ name: 'i-carbon-arrow-right', cssIcon: true })).toEqual(['wd-icon--css', 'i-carbon-arrow-right'])
    expect(resolveSlideVerifyIconMode({ name: 'i-carbon-arrow-right', cssIcon: 'fish-icon' })).toBe('class')
    expect(resolveSlideVerifyIconClasses({ name: 'i-carbon-arrow-right', cssIcon: 'fish-icon' })).toEqual(['wd-icon--css', 'fish-icon'])
    expect(resolveSlideVerifyIconMode({ name: 'arrow-right', cssIcon: false, iconPrefix: 'fish' })).toBe('class')
    expect(resolveSlideVerifyIconClasses({ name: 'arrow-right', cssIcon: false, iconPrefix: 'fish' })).toEqual(['fish', 'fish-arrow-right'])
  })

  it('类图标只在有 document 的运行时受支持（Web/H5），其余平台记录缺口', () => {
    expect(isSlideVerifyClassIconSupported(true)).toBe(true)
    expect(isSlideVerifyClassIconSupported(false)).toBe(false)
  })

  it('图标尺寸与旧 Icon 一致：0/负数/NaN 回落组件 20px，数字补 px', () => {
    expect(resolveSlideVerifyIconSize(undefined, '20px')).toBe('20px')
    expect(resolveSlideVerifyIconSize('', '20px')).toBe('20px')
    expect(resolveSlideVerifyIconSize(0, '20px')).toBe('20px')
    expect(resolveSlideVerifyIconSize(-2, '20px')).toBe('20px')
    expect(resolveSlideVerifyIconSize(Number.NaN, '20px')).toBe('20px')
    expect(resolveSlideVerifyIconSize(30, '20px')).toBe('30px')
    expect(resolveSlideVerifyIconSize('12', '20px')).toBe('12px')
    expect(resolveSlideVerifyIconSize('1.5em', '20px')).toBe('1.5em')
    expect(resolveSlideVerifyIconSize('abc', '20px')).toBe('20px')
  })
})

describe('触点读取与多指变化', () => {
  it('按 identifier 跟踪发起手指，忽略其它手指', () => {
    const event = {
      touches: [
        { clientX: 10, clientY: 12, identifier: 1 },
        { clientX: 100, clientY: 12, identifier: 0 }
      ]
    }
    expect(readSlideVerifyTouchPoint(event, 0)).toEqual({ clientX: 100, clientY: 12, identifier: 0 })
    expect(readSlideVerifyTouchPoint(event, 2)).toBeNull()
  })

  it('identifier 缺失时退回第一个触点，坐标非法则继续查找', () => {
    const event = {
      touches: [
        { clientX: Number.NaN, clientY: 12 },
        { clientX: 30, clientY: 12 }
      ]
    }
    expect(findSlideVerifyTouch(event.touches, null)).toEqual({ clientX: 30, clientY: 12, identifier: null })
    expect(readSlideVerifyTouchPoint(event, null)).toEqual({ clientX: 30, clientY: 12, identifier: null })
  })

  it('touchend 回退到 changedTouches；抬起判断区分发起手指与其它手指', () => {
    const endEvent = {
      touches: [{ clientX: 0, clientY: 12, identifier: 1 }],
      changedTouches: [{ clientX: 200, clientY: 12, identifier: 0 }]
    }
    expect(readSlideVerifyTouchPoint(endEvent, 0, true)).toEqual({ clientX: 200, clientY: 12, identifier: 0 })
    expect(isSlideVerifyTouchReleased(endEvent, 0)).toBe(true)
    expect(isSlideVerifyTouchReleased(endEvent, 1)).toBe(false)
    expect(isSlideVerifyTouchReleased(endEvent, null)).toBe(true)
    expect(isSlideVerifyTouchReleased(null, 0)).toBe(true)
    // 没有 changedTouches 的原生事件按本次触摸结束处理，避免拖动永久卡住。
    expect(isSlideVerifyTouchReleased({ touches: [] }, 0)).toBe(true)
  })

  it('阻止默认行为按能力调用，缺失方法时不抛错', () => {
    const preventDefault = vi.fn()
    const stopPropagation = vi.fn()
    stopSlideVerifyTouch({ preventDefault, stopPropagation })
    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(stopPropagation).toHaveBeenCalledTimes(1)
    expect(() => stopSlideVerifyTouch({})).not.toThrow()
    expect(() => stopSlideVerifyTouch(null)).not.toThrow()
  })
})

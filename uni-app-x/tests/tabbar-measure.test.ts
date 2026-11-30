import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTabbarMeasure, readTabbarRect, type TabbarRect } from '../uni_modules/wot-ui-x/components/wd-tabbar/tabbar-measure'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function stubQuery(result: unknown) {
  const query = {
    in: () => query,
    select: () => ({ boundingClientRect: () => query }),
    exec: (done: (rects: unknown) => void) => done(result)
  }
  vi.stubGlobal('uni', { createSelectorQuery: () => query })
}

describe('readTabbarRect', () => {
  it('查询不可用或同步抛错时回调 null', () => {
    const missing: (TabbarRect | null)[] = []
    readTabbarRect({}, '.wd-tabbar', (rect) => missing.push(rect))
    expect(missing).toEqual([null])

    vi.stubGlobal('uni', {
      createSelectorQuery: () => {
        throw new Error('no query')
      }
    })
    const thrown: (TabbarRect | null)[] = []
    readTabbarRect({}, '.wd-tabbar', (rect) => thrown.push(rect))
    expect(thrown).toEqual([null])
  })

  it('正常读取高度；空结果、非对象与零高度都判失败', () => {
    const heights: (TabbarRect | null)[] = []
    stubQuery([{ width: 320, height: 50 }])
    readTabbarRect({}, '.wd-tabbar', (rect) => heights.push(rect))
    expect(heights).toEqual([{ width: 320, height: 50 }])

    const empty: (TabbarRect | null)[] = []
    stubQuery([])
    readTabbarRect({}, '.wd-tabbar', (rect) => empty.push(rect))
    expect(empty).toEqual([null])

    const zero: (TabbarRect | null)[] = []
    stubQuery([{ width: 0, height: 0 }])
    readTabbarRect({}, '.wd-tabbar', (rect) => zero.push(rect))
    expect(zero).toEqual([null])
  })
})

describe('createTabbarMeasure', () => {
  it('只有最新一次测量可以提交，旧结果不覆盖新结果', async () => {
    const readers: Array<(rect: TabbarRect | null) => void> = []
    const controller = createTabbarMeasure((done) => readers.push(done))
    const first = controller.measure()
    const second = controller.measure()
    expect(await first).toBeNull()
    readers[1]({ width: 320, height: 60 })
    expect(await second).toBe(60)
    // 迟到的旧回调不再写回。
    readers[0]({ width: 320, height: 40 })
    expect(readers.length).toBe(2)
  })

  it('cancel 让在途请求返回 null，之后仍可重新测量', async () => {
    const readers: Array<(rect: TabbarRect | null) => void> = []
    const controller = createTabbarMeasure((done) => readers.push(done))
    const pending = controller.measure()
    controller.cancel()
    expect(await pending).toBeNull()
    const next = controller.measure()
    readers[1]({ width: 320, height: 64 })
    expect(await next).toBe(64)
  })

  it('dispose 后立即返回 null，迟到的回调被忽略', async () => {
    const readers: Array<(rect: TabbarRect | null) => void> = []
    const controller = createTabbarMeasure((done) => readers.push(done))
    const pending = controller.measure()
    controller.dispose()
    expect(await pending).toBeNull()
    readers[0]({ width: 320, height: 70 })
    expect(await controller.measure()).toBeNull()
  })

  it('零高度按失败处理，超时也返回 null', async () => {
    const zero = createTabbarMeasure((done) => done({ width: 320, height: 0 }))
    expect(await zero.measure()).toBeNull()

    vi.useFakeTimers()
    const hanging = createTabbarMeasure(() => {}, 20)
    const pending = hanging.measure()
    await vi.advanceTimersByTimeAsync(20)
    expect(await pending).toBeNull()
  })
})

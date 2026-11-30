import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useCalendarScrollCover } from '../uni_modules/wot-ui-x/components/wd-calendar-view/calendar-scroll-cover'

// 只验证生命周期与文件归属；图片是否覆盖原生空帧仍由模拟器录像验收。
describe('Calendar 大视口截图过渡', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  function setup() {
    vi.useFakeTimers()
    let sequence = 0
    const frames = new Map<number, FrameRequestCallback>()
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.set(++sequence, callback)
      return sequence
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
    const unlink = vi.fn()
    vi.stubGlobal('uni', { getFileSystemManager: () => ({ unlink }) })
    const scope = effectScope()
    const cover = scope.run(useCalendarScrollCover)!
    const requests: { success: (result: { tempFilePath: string }) => void; fail: () => void }[] = []
    cover.viewport.value = { takeSnapshot: (options) => requests.push(options) }
    const frame = () => {
      const batch = [...frames.values()]
      frames.clear()
      batch.forEach((callback) => callback(16))
    }
    return { scope, cover, requests, unlink, frames, frame }
  }
  it('图片加载呈现之后才提交滚动，到达目标后释放图片与临时文件', async () => {
    const { scope, cover, requests, unlink, frame } = setup()
    const pending = cover.capture(1e9)
    await nextTick()
    requests[0].success({ tempFilePath: '/cache/calendar-one.png' })
    expect(cover.ready.value).toBe(false)
    await cover.loaded()
    frame()
    frame()
    expect(await pending).toBe(true)
    cover.observe(0)
    frame()
    frame()
    expect(cover.source.value).toBe('/cache/calendar-one.png')
    cover.observe(3345.14, 3345.14)
    frame()
    expect(cover.ready.value).toBe(true)
    frame()
    await nextTick()
    expect(cover.source.value).toBe('')
    expect(unlink.mock.calls.map(([options]) => options.filePath)).toEqual(['/cache/calendar-one.png'])
    scope.stop()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('取消后返回的旧截图只清理自己的文件，旧失败回调不取消新定位', async () => {
    const { scope, cover, requests, unlink } = setup()
    const old = cover.capture(18000)
    await nextTick()
    const current = cover.capture(30000)
    await nextTick()
    expect(await old).toBe(false)
    requests[0].success({ tempFilePath: '/cache/old.png' })
    requests[0].fail()
    requests[1].success({ tempFilePath: '/cache/new.png' })
    expect(cover.source.value).toBe('/cache/new.png')
    expect(unlink.mock.calls.map(([options]) => options.filePath)).toEqual(['/cache/old.png'])
    scope.stop()
    await nextTick()
    expect(await current).toBe(false)
    expect(unlink.mock.calls.map(([options]) => options.filePath)).toEqual(['/cache/old.png', '/cache/new.png'])
  })
  it('截图失败、图片加载失败及超时不会留下遮挡或挂起请求', async () => {
    const { scope, cover, requests, frames } = setup()
    const failed = cover.capture(10000)
    await nextTick()
    requests[0].fail()
    expect(await failed).toBe(false)
    const imageFailed = cover.capture(20000)
    await nextTick()
    requests[1].success({ tempFilePath: '/cache/error.png' })
    cover.cancel()
    expect(await imageFailed).toBe(false)
    const timedOut = cover.capture(30000)
    await nextTick()
    vi.advanceTimersByTime(2000)
    expect(await timedOut).toBe(false)
    expect(cover.source.value).toBe('')
    expect(cover.ready.value).toBe(false)
    expect(frames.size).toBe(0)
    scope.stop()
  })
  it('卸载会取消等待呈现的帧任务；不支持截图的环境直接返回', async () => {
    const { scope, cover, requests, frames } = setup()
    const pending = cover.capture(20000)
    await nextTick()
    requests[0].success({ tempFilePath: '/cache/unmount.png' })
    await cover.loaded()
    expect(frames.size).toBe(1)
    scope.stop()
    expect(await pending).toBe(false)
    expect(frames.size).toBe(0)
    const unsupportedScope = effectScope()
    const unsupported = unsupportedScope.run(useCalendarScrollCover)!
    expect(await unsupported.capture(10000)).toBe(false)
    unsupportedScope.stop()
  })
  it('图片 load 回调等待布局期间卸载也不会注册新的帧任务', async () => {
    const { scope, cover, requests, frames } = setup()
    const pending = cover.capture(20000)
    await nextTick()
    requests[0].success({ tempFilePath: '/cache/early-unmount.png' })
    const loading = cover.loaded()
    scope.stop()
    await loading
    expect(await pending).toBe(false)
    expect(frames.size).toBe(0)
  })
})

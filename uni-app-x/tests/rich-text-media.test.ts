import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdRichText from '../uni_modules/wot-ui-x/components/wd-rich-text/wd-rich-text.vue'
import type { RichTextExpose } from '../uni_modules/wot-ui-x/components/wd-rich-text/types'

const pageLifecycle = vi.hoisted(() => ({ hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onHide: (callback: () => void) => pageLifecycle.hide.push(callback)
}))

/** 媒体控制契约：公开 createVideoContext / createInnerAudioContext 替身，不证明真实播放。 */
enableAutoUnmount(afterEach)
afterEach(() => {
  pageLifecycle.hide.length = 0
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const global = { stubs: { 'rich-text': true } }
const expose = (wrapper: ReturnType<typeof mount>) => wrapper.vm as unknown as RichTextExpose

interface ContextMock {
  play: ReturnType<typeof vi.fn>
  pause: ReturnType<typeof vi.fn>
  seek: ReturnType<typeof vi.fn>
}

function stubVideo() {
  const contexts: ContextMock[] = []
  const createVideoContext = vi.fn(() => {
    const context: ContextMock = { play: vi.fn(), pause: vi.fn(), seek: vi.fn() }
    contexts.push(context)
    return context
  })
  vi.stubGlobal('uni', { createVideoContext })
  return { contexts, createVideoContext }
}

interface AudioMock {
  src: string
  currentTime: number
  duration: number
  autoplay: boolean
  loop: boolean
  volume: number
  play: ReturnType<typeof vi.fn>
  pause: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  destroy: ReturnType<typeof vi.fn>
  seek: ReturnType<typeof vi.fn>
  onPlay: (callback: () => void) => void
  onPause: (callback: () => void) => void
  onEnded: (callback: () => void) => void
  onTimeUpdate: (callback: () => void) => void
  onError: (callback: (error: { errMsg?: string }) => void) => void
  offPlay: ReturnType<typeof vi.fn>
  offPause: ReturnType<typeof vi.fn>
  offEnded: ReturnType<typeof vi.fn>
  offTimeUpdate: ReturnType<typeof vi.fn>
  offError: ReturnType<typeof vi.fn>
}

function createAudioMock(): { api: AudioMock; callbacks: Record<string, (...args: unknown[]) => void> } {
  const callbacks: Record<string, (...args: unknown[]) => void> = {}
  const api: AudioMock = {
    src: '',
    currentTime: 3.25,
    duration: 18,
    autoplay: false,
    loop: false,
    volume: 1,
    play: vi.fn(),
    pause: vi.fn(),
    stop: vi.fn(),
    destroy: vi.fn(),
    seek: vi.fn(),
    onPlay: (callback) => {
      callbacks.play = callback
    },
    onPause: (callback) => {
      callbacks.pause = callback
    },
    onEnded: (callback) => {
      callbacks.ended = callback
    },
    onTimeUpdate: (callback) => {
      callbacks.time = callback
    },
    onError: (callback) => {
      callbacks.error = callback as (...args: unknown[]) => void
    },
    offPlay: vi.fn(),
    offPause: vi.fn(),
    offEnded: vi.fn(),
    offTimeUpdate: vi.fn(),
    offError: vi.fn()
  }
  return { api, callbacks }
}

describe('视频控制', () => {
  it('H5 使用页面上下文，App 与小程序保留组件作用域', () => {
    const { createVideoContext } = stubVideo()
    mount(WdRichText, { global, props: { content: '<video id="trip" src="/trip.mp4"></video>' } })
    const call = createVideoContext.mock.calls[0] as unknown[]
    expect(call[0]).toMatch(/^wd-rich-text-media-/)
    if (process.env.WOT_X_TEST_PLATFORM === 'h5') expect(call).toHaveLength(1)
    else expect(call[1]).toBeTruthy()
  })

  it('通过 HTML id 控制，平台事件确认播放并暂停其他媒体', async () => {
    const { contexts } = stubVideo()
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<video id="trip" src="/trip.mp4"></video><video id="lake" src="/lake.mp4"></video>' }
    })
    expect(contexts).toHaveLength(2)
    expect(expose(wrapper).playMedia('trip')).toBe(true)
    expect(contexts[0].play).toHaveBeenCalledOnce()
    expect(contexts[1].play).not.toHaveBeenCalled()
    expect(wrapper.emitted('media-play')).toBeUndefined()
    expect(expose(wrapper).seekMedia('lake', 5.5)).toBe(true)
    expect(contexts[1].seek).toHaveBeenCalledWith(5.5)
    expect(contexts[1].play).not.toHaveBeenCalled()
    await wrapper.findAll('video')[0].trigger('play')
    expect(wrapper.emitted('media-play')).toEqual([[{ id: 'trip', type: 'video', src: '/trip.mp4' }]])
    expect(contexts[1].pause).toHaveBeenCalledOnce()
    expect(expose(wrapper).pauseMedia('trip')).toBe(true)
    expect(contexts[0].pause).toHaveBeenCalledOnce()
    expect(expose(wrapper).pauseMedia()).toBe(true)
    expect(contexts[1].pause).toHaveBeenCalledTimes(2)
  })
  it('缺失、空、重复 ID 与非法进度不向平台发送指令', async () => {
    const { contexts } = stubVideo()
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<video id="same" src="/a.mp4"></video><video id="same" src="/b.mp4"></video>' }
    })
    for (const id of ['', 'missing', 'same']) {
      expect(expose(wrapper).playMedia(id)).toBe(false)
      expect(expose(wrapper).pauseMedia(id)).toBe(false)
      expect(expose(wrapper).seekMedia(id, 5)).toBe(false)
    }
    contexts.forEach((context) => {
      expect(context.play).not.toHaveBeenCalled()
      expect(context.seek).not.toHaveBeenCalled()
    })
    await wrapper.setProps({ content: '<video id="valid" src="/a.mp4"></video>' })
    for (const seconds of [-1, NaN, Infinity]) expect(expose(wrapper).seekMedia('valid', seconds)).toBe(false)
    expect(expose(wrapper).seekMedia('valid', 0)).toBe(true)
  })
  it('多来源切换、播放事件和最终错误只上报一次', async () => {
    const { contexts } = stubVideo()
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<video poster="/cover.png"><source src="javascript:bad"><source src="/one.mp4"><source src="/two.mp4"></video>' }
    })
    const video = wrapper.find('video')
    expect(video.attributes('src')).toBe('/one.mp4')
    await video.trigger('play')
    expect(wrapper.emitted('media-play')).toEqual([[{ id: '', type: 'video', src: '/one.mp4' }]])
    await video.trigger('error')
    await nextTick()
    expect(wrapper.find('video').attributes('src')).toBe('/two.mp4')
    expect(wrapper.emitted('error')).toBeUndefined()
    expect(contexts[0].play).toHaveBeenCalledOnce()
    await wrapper.find('video').trigger('error')
    expect(wrapper.emitted('error')).toEqual([[{ source: 'video', src: '/two.mp4', message: 'Media loading failed' }]])
    expect(wrapper.find('.wd-rich-text__media-error').exists()).toBe(true)
    expect(expose(wrapper).playMedia('')).toBe(false)
  })
  it('用户暂停后换源不恢复播放；主动暂停取消在途续播', async () => {
    const { contexts } = stubVideo()
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<video id="trip"><source src="/one.mp4"><source src="/two.mp4"></video>' }
    })
    await wrapper.find('video').trigger('play')
    await wrapper.find('video').trigger('pause')
    await wrapper.find('video').trigger('error')
    await nextTick()
    expect(wrapper.find('video').attributes('src')).toBe('/two.mp4')
    expect(contexts[0].play).not.toHaveBeenCalled()
    const switching = wrapper.find('video').trigger('error')
    expose(wrapper).pauseMedia('trip')
    await switching
    await nextTick()
    expect(contexts[0].play).not.toHaveBeenCalled()
  })
  it('缺失视频上下文时媒体保持可见，控制返回 false', () => {
    vi.stubGlobal('uni', {})
    const wrapper = mount(WdRichText, { global, props: { content: '<video id="trip" src="/trip.mp4"></video>' } })
    expect(wrapper.find('video').exists()).toBe(true)
    expect(expose(wrapper).playMedia('trip')).toBe(false)
    expect(expose(wrapper).pauseMedia('trip')).toBe(false)
  })
  it('视频上下文缺少对应方法时不报告指令已接受', () => {
    vi.stubGlobal('uni', { createVideoContext: () => ({}) })
    const wrapper = mount(WdRichText, { global, props: { content: '<video id="trip" src="/trip.mp4"></video>' } })
    expect(expose(wrapper).playMedia('trip')).toBe(false)
    expect(expose(wrapper).pauseMedia('trip')).toBe(false)
    expect(expose(wrapper).pauseMedia()).toBe(false)
    expect(expose(wrapper).seekMedia('trip', 5)).toBe(false)
  })
  it('被拒绝的播放请求不会在换源后意外续播', async () => {
    const player: { play?: () => void } = {}
    vi.stubGlobal('uni', { createVideoContext: () => player })
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<video id="trip"><source src="/one.mp4"><source src="/two.mp4"></video>' }
    })
    expect(expose(wrapper).playMedia('trip')).toBe(false)
    player.play = vi.fn()
    await wrapper.find('video').trigger('error')
    await nextTick()
    expect(wrapper.find('video').attributes('src')).toBe('/two.mp4')
    expect(player.play).not.toHaveBeenCalled()
  })
  it('无可用来源立即失败并上报音频/视频错误', async () => {
    vi.stubGlobal('uni', {})
    const wrapper = mount(WdRichText, { global, props: { content: '<video src="data:text/html,attack"></video>' } })
    await nextTick()
    expect(wrapper.emitted('error')).toEqual([[{ source: 'video', src: '', message: 'No playable source' }]])
    expect(wrapper.findAll('.wd-rich-text__media')).toHaveLength(1)
  })
})

describe('音频控制', () => {
  it('音频上下文缺少对应方法时不报告指令已接受', () => {
    vi.stubGlobal('uni', { createInnerAudioContext: () => ({ src: '' }) })
    const wrapper = mount(WdRichText, { global, props: { content: '<audio id="music" src="/music.mp3"></audio>' } })
    expect(expose(wrapper).playMedia('music')).toBe(false)
    expect(expose(wrapper).pauseMedia('music')).toBe(false)
    expect(expose(wrapper).seekMedia('music', 5)).toBe(false)
  })
  it('初始化选项、手动播放、进度上报与销毁', async () => {
    const { api, callbacks } = createAudioMock()
    vi.stubGlobal('uni', { createInnerAudioContext: vi.fn(() => api) })
    const wrapper = mount(WdRichText, {
      global,
      props: { content: '<audio id="music" title="旋律" loop muted src="/music.mp3"></audio>' }
    })
    expect(api.autoplay).toBe(false)
    expect(api.loop).toBe(true)
    expect(api.volume).toBe(0)
    expect(api.play).not.toHaveBeenCalled()
    await wrapper.find('.wd-rich-text__audio-control').trigger('click')
    expect(api.play).toHaveBeenCalledOnce()
    callbacks.play()
    expect(wrapper.emitted('media-play')?.[0]).toEqual([{ id: 'music', type: 'audio', src: '/music.mp3' }])
    expect(expose(wrapper).seekMedia('music', 5)).toBe(true)
    expect(api.seek).toHaveBeenCalledWith(5)
    callbacks.time()
    expect(wrapper.emitted('media-timeupdate')?.[0]).toEqual([{ id: 'music', type: 'audio', src: '/music.mp3', currentTime: 3.25, duration: 18 }])
    expose(wrapper).pauseMedia('music')
    expect(api.pause).toHaveBeenCalledOnce()
    callbacks.pause()
    callbacks.ended()
    expect(wrapper.emitted('media-pause')?.[0]).toMatchObject([{ id: 'music' }])
    expect(wrapper.emitted('media-ended')?.[0]).toMatchObject([{ id: 'music' }])
    await wrapper.setProps({ content: '' })
    expect(api.destroy).toHaveBeenCalledOnce()
    callbacks.time()
    expect(wrapper.emitted('media-timeupdate')).toHaveLength(1)
  })
  it('两段音频互斥暂停，重试切换到备用来源并保留播放意图', async () => {
    const first = createAudioMock()
    const second = createAudioMock()
    vi.stubGlobal('uni', {
      createInnerAudioContext: vi.fn().mockReturnValueOnce(first.api).mockReturnValueOnce(second.api)
    })
    const wrapper = mount(WdRichText, {
      global,
      props: {
        content: '<audio title="第一首"><source src="/one.mp3"><source src="/backup.mp3"></audio><audio title="第二首" src="/two.mp3"></audio>'
      }
    })
    await wrapper.findAll('.wd-rich-text__audio-control')[0].trigger('click')
    first.callbacks.play()
    expect(wrapper.emitted('media-play')?.[0]).toEqual([{ id: '', type: 'audio', src: '/one.mp3' }])
    await wrapper.findAll('.wd-rich-text__audio-control')[1].trigger('click')
    second.callbacks.play()
    expect(first.api.pause).toHaveBeenCalled()
    first.callbacks.play()
    first.callbacks.error({ errMsg: 'decode failed' })
    await nextTick()
    expect(first.api.src).toBe('/backup.mp3')
    expect(first.api.play).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('error')).toBeUndefined()
    first.callbacks.error({ errMsg: 'again' })
    expect(wrapper.emitted('error')).toEqual([[{ source: 'audio', src: '/backup.mp3', message: 'again' }]])
  })
  it('无音频能力时进入失败状态，标记为音频错误', async () => {
    vi.stubGlobal('uni', {})
    const wrapper = mount(WdRichText, { global, props: { content: '<audio title="旋律" src="/music.mp3"></audio>' } })
    await nextTick()
    expect(wrapper.emitted('error')).toEqual([[{ source: 'audio', src: '/music.mp3', message: 'Audio is unavailable on this platform' }]])
    expect(wrapper.find('.wd-rich-text__media-error').exists()).toBe(true)
  })
  it('卸载时移除监听、停止并销毁播放器，迟到回调不再上报', async () => {
    const { api, callbacks } = createAudioMock()
    vi.stubGlobal('uni', { createInnerAudioContext: vi.fn(() => api) })
    const wrapper = mount(WdRichText, { global, props: { content: '<audio id="music" src="/music.mp3"></audio>' } })
    wrapper.unmount()
    await flushPromises()
    expect(api.stop).toHaveBeenCalledOnce()
    expect(api.destroy).toHaveBeenCalledOnce()
    expect(api.pause).toHaveBeenCalledOnce()
    expect(api.offPlay).toHaveBeenCalledOnce()
    expect(api.offPlay).toHaveBeenCalledWith(callbacks.play)
    expect(api.offPause).toHaveBeenCalledWith(callbacks.pause)
    expect(api.offEnded).toHaveBeenCalledWith(callbacks.ended)
    expect(api.offTimeUpdate).toHaveBeenCalledOnce()
    expect(api.offTimeUpdate).toHaveBeenCalledWith(callbacks.time)
    expect(api.offError).toHaveBeenCalledWith(callbacks.error)
    callbacks.play()
    callbacks.time()
    expect(wrapper.emitted('media-play')).toBeUndefined()
    expect(wrapper.emitted('media-timeupdate')).toBeUndefined()
  })
  it('页面隐藏时暂停所有已注册音频，不依赖宿主页面手动调用实例方法', () => {
    const first = createAudioMock()
    const second = createAudioMock()
    vi.stubGlobal('uni', {
      createInnerAudioContext: vi.fn().mockReturnValueOnce(first.api).mockReturnValueOnce(second.api)
    })
    mount(WdRichText, {
      global,
      props: { content: '<audio src="/one.mp3"></audio><audio src="/two.mp3"></audio>' }
    })
    pageLifecycle.hide.forEach((callback) => callback())
    expect(first.api.pause).toHaveBeenCalledOnce()
    expect(second.api.pause).toHaveBeenCalledOnce()
  })
  it('非有限进度归零后再上报', async () => {
    const { api, callbacks } = createAudioMock()
    api.currentTime = Number.NaN
    api.duration = Number.POSITIVE_INFINITY
    vi.stubGlobal('uni', { createInnerAudioContext: vi.fn(() => api) })
    const wrapper = mount(WdRichText, { global, props: { content: '<audio id="music" src="/music.mp3"></audio>' } })
    callbacks.time()
    expect(wrapper.emitted('media-timeupdate')).toEqual([[{ id: 'music', type: 'audio', src: '/music.mp3', currentTime: 0, duration: 0 }]])
  })
})

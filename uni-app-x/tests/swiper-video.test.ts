import { rememberTrack, trackBinding } from './helpers/swiper-track-capture'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdSwiperNav from '../uni_modules/wot-ui-x/components/wd-swiper-nav/wd-swiper-nav.vue'
import WdSwiper from '../uni_modules/wot-ui-x/components/wd-swiper/wd-swiper.vue'
import { resolveMediaType } from '../uni_modules/wot-ui-x/components/wd-swiper/media'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as Array<() => void>, hide: [] as Array<() => void> }))

// 页面 show/hide 由组件内 onShow/onHide 注册；测试直接触发已登记的回调。
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

const SwiperStub = defineComponent({
  name: 'swiper',
  props: {
    autoplay: { type: Boolean, default: false },
    current: { type: Number, default: 0 },
    interval: { type: Number, default: 3000 },
    duration: { type: Number, default: 500 },
    circular: { type: Boolean, default: false },
    vertical: { type: Boolean, default: false },
    easingFunction: { type: String, default: 'default' },
    previousMargin: { type: String, default: '0px' },
    nextMargin: { type: String, default: '0px' },
    displayMultipleItems: { type: Number, default: 1 }
  },
  emits: ['change', 'animationfinish'],
  setup(_, { slots }) {
    return () => h('div', { class: 'swiper-stub' }, slots.default?.())
  }
})

const SwiperItemStub = defineComponent({
  name: 'swiper-item',
  setup(_, { slots }) {
    return () => h('div', { class: 'swiper-item-stub' }, slots.default?.())
  }
})

const globalStubs = {
  stubs: {
    swiper: SwiperStub,
    'swiper-item': SwiperItemStub
  }
}

interface VideoContextMock {
  id: string
  scope: unknown
  play: ReturnType<typeof vi.fn<[], void>>
  pause: ReturnType<typeof vi.fn<[], void>>
}

let contexts: VideoContextMock[] = []
let playThrows = false
const isApp = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || '')
let deferLayout = false
let layoutCallbacks: Array<(result: unknown[]) => void> = []
let layoutSelectors: string[] = []

function installUni(options: { supported?: boolean } = {}) {
  const supported = options.supported !== false
  vi.stubGlobal('uni', {
    createSelectorQuery: () => {
      let selector = ''
      function currentSelector(value: string) {
        selector = value
        if (!value.startsWith('#wd-swiper-track-')) layoutSelectors.push(value)
      }
      const query = {
        in: () => query,
        select: (selector: string) => {
          currentSelector(selector)
          return query
        },
        boundingClientRect: () => query,
        exec: (callback: (result: unknown[]) => void) => {
          if (selector.startsWith('#wd-swiper-track-')) callback([{ width: 300, height: 200 }])
          else if (deferLayout) layoutCallbacks.push(callback)
          else callback([{ width: 300, height: 200 }])
        }
      }
      return query
    },
    createVideoContext: supported
      ? (id: string, scope: unknown) => {
          const context: VideoContextMock = {
            id,
            scope,
            play: vi.fn(() => {
              if (playThrows) throw new Error('blocked by autoplay policy')
            }),
            pause: vi.fn()
          }
          contexts.push(context)
          return context
        }
      : undefined
  })
}

async function settle(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function mountSwiper(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdSwiper, { props, global: globalStubs })
  rememberTrack(wrapper)
  await settle()
  return wrapper
}

function swiperStub(wrapper: ReturnType<typeof mount>) {
  return trackBinding(wrapper, wrapper.findComponent(SwiperStub))
}

function videos(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('video')
}

function hasBooleanAttribute(wrapper: ReturnType<typeof mount>, index: number, name: string) {
  return videos(wrapper)[index].attributes(name) !== undefined
}

async function emitVideo(wrapper: ReturnType<typeof mount>, index: number, event: 'play' | 'pause' | 'ended' | 'error' | 'click') {
  await videos(wrapper)[index].trigger(event)
}

function emitChange(wrapper: ReturnType<typeof mount>, current: number, source = 'touch') {
  swiperStub(wrapper).vm.$emit('change', { detail: { current, source } })
}

const VIDEO_A = 'https://wot-ui.cn/assets/VID_115503.mp4'
const VIDEO_B = 'https://wot-ui.cn/assets/VID_150752.mp4'
const IMAGE = 'https://wot-ui.cn/assets/moon.jpg'

beforeEach(() => {
  contexts = []
  playThrows = false
  deferLayout = false
  layoutCallbacks = []
  layoutSelectors = []
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  installUni()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Swiper 媒体类型识别', () => {
  it('邻近加载跳转后保留已访问 video 节点，离开当前项仍暂停旧上下文', async () => {
    const list = Array.from({ length: 10 }, (_, index) => ({ value: `video-${index}.mp4`, type: 'video' }))
    const wrapper = await mountSwiper({ list, lazyLoad: true, loop: true })
    expect(videos(wrapper)).toHaveLength(3)
    const original = wrapper.get('video[src="video-0.mp4"]')
    const element = original.element
    await original.trigger('play')
    const context = contexts.find((item) => item.id === original.attributes('id'))!
    context.pause.mockClear()
    emitChange(wrapper, 5)
    await settle()
    expect(videos(wrapper)).toHaveLength(['h5', 'mp-weixin'].includes(process.env.WOT_X_TEST_PLATFORM || '') ? 8 : 6)
    expect(wrapper.get('video[src="video-0.mp4"]').element).toBe(element)
    expect(context.pause).toHaveBeenCalled()
    emitChange(wrapper, 0)
    await settle()
    expect(wrapper.get('video[src="video-0.mp4"]').element).toBe(element)
  })
  it('显式 type 优先于 URL：video 类型的 jpg 与 image 类型的 mp4', async () => {
    expect(resolveMediaType({ value: 'a.jpg', type: 'video' }, 'value')).toBe('video')
    expect(resolveMediaType({ value: 'a.mp4', type: 'image' }, 'value')).toBe('image')
    expect(resolveMediaType('a.mp4?x=1#t', 'value')).toBe('video')
    expect(resolveMediaType('a.jpg', 'value')).toBe('image')

    const wrapper = await mountSwiper({
      list: [
        { value: 'a.jpg', type: 'video' },
        { value: 'a.mp4', type: 'image' }
      ]
    })
    expect(videos(wrapper)).toHaveLength(1)
    expect(wrapper.findAll('image')).toHaveLength(1)
    expect(videos(wrapper)[0].attributes('src')).toBe('a.jpg')
  })

  it('视频默认 loop/muted 为 true，原生 autoplay 固定 false，封面与裁剪模式透传', async () => {
    const wrapper = await mountSwiper({ list: [{ value: VIDEO_A, poster: IMAGE }] })
    const video = videos(wrapper)[0]
    expect(video.attributes('loop')).toBeDefined()
    // muted 是 DOM 属性而非内容 attribute；Vue 直接设置属性。
    expect((video.element as HTMLVideoElement).muted).toBe(true)
    expect(video.attributes('autoplay')).toBeUndefined()
    expect(video.attributes('poster')).toBe(IMAGE)
    expect(video.attributes('object-fit')).toBe('cover')
    expect(video.attributes('enable-progress-gesture')).toBe('false')
  })

  it('videoLoop / muted 可关闭', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A], videoLoop: false, muted: false })
    expect(hasBooleanAttribute(wrapper, 0, 'loop')).toBe(false)
    expect((videos(wrapper)[0].element as HTMLVideoElement).muted).toBe(false)
  })

  it('点击视频发出 {index,item}', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await emitVideo(wrapper, 0, 'click')
    await settle()
    expect(wrapper.emitted('click')).toEqual([[{ index: 0, item: VIDEO_A }]])
  })
})

describe('Swiper 视频上下文 id、作用域与初始播放', () => {
  it('每个实例与索引使用唯一 id，并把公开组件实例作为作用域传入', async () => {
    const first = await mountSwiper({ list: [VIDEO_A] })
    const second = await mountSwiper({ list: [VIDEO_A] })
    await settle()

    const firstId = videos(first)[0].attributes('id')
    const secondId = videos(second)[0].attributes('id')
    expect(firstId).toMatch(/^wd-swiper-x-\d+-video-0-\d+$/)
    expect(secondId).toMatch(/^wd-swiper-x-\d+-video-0-\d+$/)
    expect(firstId).not.toBe(secondId)

    expect(contexts).toHaveLength(2)
    expect(contexts[0].id).toBe(firstId)
    expect(contexts[1].id).toBe(secondId)
    // 作用域必须是组件公开实例，而不是 undefined（顶层页面）。
    expect(contexts[0].scope).toBeTruthy()
    expect(contexts[1].scope).toBeTruthy()
  })

  it('两个实例的播放状态互不串控', async () => {
    const first = await mountSwiper({ list: [VIDEO_A], stopAutoplayWhenVideoPlay: true })
    const second = await mountSwiper({ list: [VIDEO_B], stopAutoplayWhenVideoPlay: true })
    await settle()
    expect(swiperStub(first).props('autoplay')).toBe(true)
    expect(swiperStub(second).props('autoplay')).toBe(true)

    await emitVideo(first, 0, 'play')
    await settle()
    expect(swiperStub(first).props('autoplay')).toBe(false)
    expect(swiperStub(second).props('autoplay')).toBe(true)

    await emitVideo(second, 0, 'play')
    await settle()
    expect(swiperStub(second).props('autoplay')).toBe(false)
    await emitVideo(first, 0, 'pause')
    await settle()
    expect(swiperStub(first).props('autoplay')).toBe(true)
    expect(swiperStub(second).props('autoplay')).toBe(false)
  })

  it('挂载时只给活动视频发 play 请求，非活动视频不创建上下文', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B, IMAGE] })
    await settle()
    expect(contexts.map((context) => context.id)).toEqual([videos(wrapper)[0].attributes('id')])
    expect(contexts[0].play).toHaveBeenCalledTimes(1)
  })

  it('活动项不是视频时不创建上下文', async () => {
    await mountSwiper({ list: [IMAGE, VIDEO_A] })
    await settle()
    expect(contexts).toHaveLength(0)
  })

  it('autoplayVideo 从 false 打开时立即请求活动视频播放，关闭不打断已播放视频', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A], autoplayVideo: false })
    await settle()
    expect(contexts).toHaveLength(0)

    await wrapper.setProps({ autoplayVideo: true })
    await settle()
    expect(contexts).toHaveLength(1)
    expect(contexts[0].play).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ autoplayVideo: false })
    await settle()
    expect(contexts[0].pause).not.toHaveBeenCalled()
  })
})

describe.skipIf(!isApp)('Swiper 原生节点就绪与迟到查询', () => {
  it('首次播放等待有效节点，复用已访问视频不重复查询布局', async () => {
    deferLayout = true
    const wrapper = await mountSwiper({ list: [VIDEO_A, IMAGE] })
    expect(contexts).toHaveLength(0)
    expect(layoutSelectors).toEqual(['#' + videos(wrapper)[0].attributes('id')])
    layoutCallbacks[0]([{ width: 300, height: 200 }])
    expect(contexts[0].play).toHaveBeenCalledOnce()
    emitChange(wrapper, 1)
    await settle()
    emitChange(wrapper, 0)
    await settle()
    expect(contexts[0].play).toHaveBeenCalledTimes(2)
    expect(layoutCallbacks).toHaveLength(1)
  })

  it('未找到节点时不创建上下文或冒充播放成功', async () => {
    deferLayout = true
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    layoutCallbacks[0]([null])
    expect(contexts).toHaveLength(0)
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })

  it('等待期间用户手动播放后暂停，不被迟到自动请求重新启动', async () => {
    deferLayout = true
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await emitVideo(wrapper, 0, 'play')
    await emitVideo(wrapper, 0, 'pause')
    expect(contexts).toHaveLength(1)
    layoutCallbacks[0]([{}])
    expect(contexts[0].play).not.toHaveBeenCalled()
  })

  it('连续切换只允许最后一次节点查询发起播放', async () => {
    deferLayout = true
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B] })
    await wrapper.setProps({ current: 1 })
    await settle()
    expect(layoutCallbacks).toHaveLength(2)
    layoutCallbacks[0]([{}])
    expect(contexts).toHaveLength(0)
    layoutCallbacks[1]([{}])
    expect(contexts.map((context) => context.id)).toEqual([videos(wrapper)[1].attributes('id')])
    expect(contexts[0].play).toHaveBeenCalledOnce()
  })

  it('同索引换源后旧节点查询不能播放新媒体', async () => {
    deferLayout = true
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    const oldId = videos(wrapper)[0].attributes('id')
    await wrapper.setProps({ list: [VIDEO_B] })
    await settle()
    layoutCallbacks[0]([{}])
    expect(contexts).toHaveLength(0)
    layoutCallbacks[1]([{}])
    expect(contexts[0].id).not.toBe(oldId)
    expect(contexts[0].play).toHaveBeenCalledOnce()
  })

  it('隐藏与恢复跨代查询不会重复启动视频', async () => {
    deferLayout = true
    await mountSwiper({ list: [VIDEO_A] })
    pageHooks.hide.at(-1)?.()
    layoutCallbacks[0]([{}])
    expect(contexts).toHaveLength(0)
    pageHooks.show.at(-1)?.()
    await settle()
    layoutCallbacks[0]([{}])
    expect(contexts).toHaveLength(0)
    layoutCallbacks[1]([{}])
    expect(contexts[0].play).toHaveBeenCalledOnce()
  })

  it('等待期间关闭自动播放或卸载，不执行迟到播放', async () => {
    deferLayout = true
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await wrapper.setProps({ autoplayVideo: false })
    layoutCallbacks[0]([{}])
    expect(contexts).toHaveLength(0)
    await wrapper.setProps({ autoplayVideo: true })
    await settle()
    wrapper.unmount()
    layoutCallbacks[1]([{}])
    expect(contexts).toHaveLength(0)
  })
})

describe('Swiper 视频切换、停止与轮播联动', () => {
  it('stopPreviousVideo=true：切走后暂停上一项并播放新项', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B] })
    await settle()
    expect(contexts).toHaveLength(1)
    const first = contexts[0]

    emitChange(wrapper, 1, 'touch')
    await settle()

    expect(first.pause).toHaveBeenCalledTimes(1)
    expect(contexts).toHaveLength(2)
    expect(contexts[1].id).toBe(videos(wrapper)[1].attributes('id'))
    expect(contexts[1].play).toHaveBeenCalledTimes(1)
  })

  it('stopPreviousVideo=false：保留上一项播放，同时请求新项播放', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B], stopPreviousVideo: false })
    await settle()
    const first = contexts[0]
    emitChange(wrapper, 1, 'touch')
    await settle()
    expect(first.pause).not.toHaveBeenCalled()
    expect(contexts[1].play).toHaveBeenCalledTimes(1)
  })

  it('切换到图片时不创建视频上下文，也不请求播放', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, IMAGE] })
    await settle()
    expect(contexts).toHaveLength(1)
    emitChange(wrapper, 1, 'autoplay')
    await settle()
    expect(contexts).toHaveLength(1)
    expect(contexts[0].pause).toHaveBeenCalledTimes(1)
  })

  it('stopAutoplayWhenVideoPlay：实际 play 事件暂停轮播，pause/ended/error 后恢复', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A], stopAutoplayWhenVideoPlay: true })
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)

    await emitVideo(wrapper, 0, 'play')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(false)

    await emitVideo(wrapper, 0, 'pause')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)

    await emitVideo(wrapper, 0, 'play')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(false)

    await emitVideo(wrapper, 0, 'ended')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)

    await emitVideo(wrapper, 0, 'play')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(false)

    await emitVideo(wrapper, 0, 'error')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })

  it('旧的迟到 pause 不会覆盖新视频的播放态', async () => {
    const wrapper = await mountSwiper({
      list: [VIDEO_A, VIDEO_B],
      stopPreviousVideo: false,
      stopAutoplayWhenVideoPlay: true
    })
    await settle()
    await emitVideo(wrapper, 0, 'play')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(false)

    emitChange(wrapper, 1, 'touch')
    await settle()
    await emitVideo(wrapper, 1, 'play')
    await settle()

    // 旧视频迟到 pause 只清自己的状态，新视频仍在播放。
    await emitVideo(wrapper, 0, 'pause')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(false)

    await emitVideo(wrapper, 1, 'pause')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })

  it('error 只告警一次，并保留失败状态而不冒充播放成功', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A], stopAutoplayWhenVideoPlay: true })
    await settle()
    await emitVideo(wrapper, 0, 'play')
    await settle()
    await emitVideo(wrapper, 0, 'error')
    await settle()
    await emitVideo(wrapper, 0, 'error')
    await settle()

    const own = vi.mocked(console.warn).mock.calls.filter((call) => String(call[0]).includes('wd-swiper:'))
    expect(own).toHaveLength(1)
    expect(String(own[0][0])).toContain('视频播放出错')
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })
})

describe('Swiper 页面隐藏、卸载与动态列表的视频清理', () => {
  it('页面隐藏停止所有视频并释放上下文，返回后重新请求活动项播放', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await settle()
    const first = contexts[0]
    await emitVideo(wrapper, 0, 'play')
    await settle()

    pageHooks.hide.at(-1)?.()
    await settle()
    expect(first.pause).toHaveBeenCalledTimes(1)
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)

    pageHooks.show.at(-1)?.()
    await settle()
    // 上下文已释放，重新创建后再请求播放。
    expect(contexts).toHaveLength(2)
    expect(contexts[1].play).toHaveBeenCalledTimes(1)
  })

  it('卸载时暂停所有已持有上下文', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B], stopPreviousVideo: false })
    await settle()
    emitChange(wrapper, 1, 'touch')
    await settle()
    const created = contexts.slice()
    expect(created).toHaveLength(2)

    wrapper.unmount()
    expect(created[0].pause).toHaveBeenCalledTimes(1)
    expect(created[1].pause).toHaveBeenCalledTimes(1)
  })

  it('动态删除视频项时先暂停再释放该索引上下文', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B, 'https://x.com/c.mp4'], current: 2 })
    await settle()
    expect(contexts).toHaveLength(1)
    const removed = contexts[0]

    await wrapper.setProps({ list: [VIDEO_A] })
    await settle()
    expect(removed.pause).toHaveBeenCalledTimes(1)
    expect(swiperStub(wrapper).props('current')).toBe(0)
  })

  it('视频项改为图片时释放上下文；新增活动视频时重新请求播放', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await settle()
    const first = contexts[0]
    await wrapper.setProps({ list: [{ value: VIDEO_A, type: 'image' }] })
    await settle()
    expect(first.pause).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ list: [VIDEO_B] })
    await settle()
    // 新的视频元素仍使用同一索引 id；释放后重新创建并请求播放。
    expect(contexts).toHaveLength(2)
    expect(contexts[1].play).toHaveBeenCalledTimes(1)
  })

  it('活动视频地址被替换时先暂停旧播放，再请求新地址播放', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await settle()
    const first = contexts[0]
    await emitVideo(wrapper, 0, 'play')
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)

    await wrapper.setProps({ list: ['https://x.com/next.mp4'] })
    await settle()
    expect(first.pause).toHaveBeenCalledTimes(1)
    expect(first.play).toHaveBeenCalledTimes(1)
    expect(contexts).toHaveLength(2)
    expect(contexts[1].play).toHaveBeenCalledTimes(1)
  })

  it('平台不支持 createVideoContext 时告警一次且不伪造播放', async () => {
    installUni({ supported: false })
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await settle()
    expect(contexts).toHaveLength(0)
    const own = vi.mocked(console.warn).mock.calls.filter((call) => String(call[0]).includes('wd-swiper:'))
    expect(own).toHaveLength(1)
    expect(String(own[0][0])).toContain('createVideoContext')
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })

  it('play() 抛错只告警，不把状态标记为播放中', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A] })
    await settle()
    playThrows = true
    // 切到图片再切回视频，触发一次新的播放请求。
    await wrapper.setProps({ list: [IMAGE] })
    await settle()
    await wrapper.setProps({ list: [VIDEO_A] })
    await settle()
    const own = vi.mocked(console.warn).mock.calls.filter((call) => String(call[0]).includes('wd-swiper:'))
    expect(own.some((call) => String(call[0]).includes('请求播放'))).toBe(true)
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })
})

describe('Swiper 交付审查回归', () => {
  it('props 和导航更新后切换视频一次，后续 native change 不重复播放', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B], indicator: { showControls: true } })
    const first = contexts[0]
    await wrapper.setProps({ current: 1 })
    await settle()
    expect(first.pause).toHaveBeenCalledTimes(1)
    expect(contexts[1].play).toHaveBeenCalledTimes(1)
    emitChange(wrapper, 1, '')
    await settle()
    expect(contexts[1].play).toHaveBeenCalledTimes(1)
    wrapper.findComponent(WdSwiperNav).vm.$emit('change', { dir: 'prev', source: 'nav' })
    await settle()
    expect(contexts[1].pause).toHaveBeenCalledTimes(1)
    expect(first.play).toHaveBeenCalledTimes(2)
  })

  it('手动播放的上下文在 hide 和 unmount 仍会被暂停', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A], autoplayVideo: false, stopPreviousVideo: false })
    await emitVideo(wrapper, 0, 'play')
    expect(contexts).toHaveLength(1)
    expect(contexts[0].play).not.toHaveBeenCalled()
    pageHooks.hide.at(-1)?.()
    expect(contexts[0].pause).toHaveBeenCalledTimes(1)
    pageHooks.show.at(-1)?.()
    await emitVideo(wrapper, 0, 'play')
    expect(contexts).toHaveLength(2)
    wrapper.unmount()
    expect(contexts[1].pause).toHaveBeenCalledTimes(1)
  })

  it('同索引换源重建节点，旧节点迟到 pause/error 不覆盖新播放', async () => {
    const listeners: { element: EventTarget; event: string; callback: EventListenerOrEventListenerObject }[] = []
    const nativeAdd = HTMLVideoElement.prototype.addEventListener
    vi.spyOn(HTMLVideoElement.prototype, 'addEventListener').mockImplementation(function (this: HTMLVideoElement, event, callback, options) {
      if (callback) listeners.push({ element: this, event, callback })
      nativeAdd.call(this, event, callback, options)
    })
    const wrapper = await mountSwiper({ list: [VIDEO_A], stopAutoplayWhenVideoPlay: true })
    const oldVideo = videos(wrapper)[0]
    const oldId = oldVideo.attributes('id')
    await emitVideo(wrapper, 0, 'play')
    await wrapper.setProps({ list: [VIDEO_B] })
    await settle()
    expect(videos(wrapper)[0].element).not.toBe(oldVideo.element)
    expect(videos(wrapper)[0].attributes('id')).not.toBe(oldId)
    await emitVideo(wrapper, 0, 'play')
    // 模拟原生层已经入队、即使旧节点卸载仍送达的回调，不能仅对已解绑 DOM dispatch。
    for (const entry of listeners.filter((item) => item.element === oldVideo.element && ['pause', 'error'].includes(item.event))) {
      if (typeof entry.callback === 'function') entry.callback.call(oldVideo.element, new Event(entry.event))
    }
    await settle()
    expect(swiperStub(wrapper).props('autoplay')).toBe(false)
  })

  it('隐藏后迟到 play 会被暂停且不阻止恢复后的自动轮播', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A], autoplayVideo: false, stopAutoplayWhenVideoPlay: true })
    pageHooks.hide.at(-1)?.()
    await emitVideo(wrapper, 0, 'play')
    expect(contexts[0].pause).toHaveBeenCalledTimes(1)
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })

  it('切走后旧项迟到 play 不能重新启动后台视频', async () => {
    const wrapper = await mountSwiper({ list: [VIDEO_A, VIDEO_B], autoplayVideo: false, stopAutoplayWhenVideoPlay: true })
    await emitVideo(wrapper, 0, 'play')
    emitChange(wrapper, 1)
    await settle()
    await emitVideo(wrapper, 0, 'play')
    expect(contexts[0].pause).toHaveBeenCalledTimes(2)
    expect(swiperStub(wrapper).props('autoplay')).toBe(true)
  })

  it('默认 slot 替换媒体时不请求不存在的 video 上下文', async () => {
    mount(WdSwiper, { props: { list: [VIDEO_A] }, slots: { default: () => h('span', 'custom') }, global: globalStubs })
    await settle()
    expect(contexts).toHaveLength(0)
  })
})

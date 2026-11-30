import { rememberTrack, trackBinding } from './helpers/swiper-track-capture'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import WdSwiper from '../uni_modules/wot-ui-x/components/wd-swiper/wd-swiper.vue'
import WdSwiperNav from '../uni_modules/wot-ui-x/components/wd-swiper-nav/wd-swiper-nav.vue'
import * as mediaWindow from '../uni_modules/wot-ui-x/composables/use-media-window'

enableAutoUnmount(afterEach)

// Swiper 在组件内注册页面 show/hide；jsdom 契约测试不需要真实页面生命周期。
vi.mock('@dcloudio/uni-app', () => ({ onShow: () => {}, onHide: () => {} }))

interface SwiperStubProps {
  autoplay?: boolean
  current?: number
  interval?: number
  duration?: number
  circular?: boolean
  vertical?: boolean
  easingFunction?: string
  previousMargin?: string
  nextMargin?: string
  displayMultipleItems?: number
}

/** 原生 swiper 的契约替身：只声明旧组件实际绑定的属性，便于断言绑定值。 */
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

const VideoStub = defineComponent({
  name: 'wd-video-stub',
  props: {
    id: { type: String, default: '' },
    src: { type: String, default: '' },
    poster: { type: String, default: '' },
    autoplay: { type: Boolean, default: true },
    loop: { type: Boolean, default: false },
    muted: { type: Boolean, default: false },
    objectFit: { type: String, default: 'contain' },
    controls: { type: Boolean, default: true },
    enableProgressGesture: { type: Boolean, default: true }
  },
  emits: ['play', 'pause', 'ended', 'error', 'click'],
  setup(_, { slots }) {
    return () => h('div', { class: 'video-stub' }, slots.default?.())
  }
})

const globalStubs = {
  stubs: {
    swiper: SwiperStub,
    'swiper-item': SwiperItemStub,
    video: VideoStub
  }
}

async function settle(times = 6) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function mountSwiper(props: Record<string, unknown> = {}, options: Record<string, unknown> = {}) {
  const wrapper = mount(WdSwiper, { props, global: globalStubs, ...options })
  rememberTrack(wrapper)
  await settle()
  return wrapper
}

function swiperStub(wrapper: ReturnType<typeof mount>) {
  return trackBinding(wrapper, wrapper.findComponent(SwiperStub))
}

function emitChange(wrapper: ReturnType<typeof mount>, current: number, source = 'touch') {
  swiperStub(wrapper).vm.$emit('change', { detail: { current, source } })
}

function emitAnimationfinish(wrapper: ReturnType<typeof mount>, current: number, source = 'touch') {
  swiperStub(wrapper).vm.$emit('animationfinish', { detail: { current, source } })
}

describe('Swiper 默认值与原生绑定', () => {
  it('卸载清空自有媒体身份与加载集合，不修改调用方列表', async () => {
    const useWindow = mediaWindow.useMediaWindow
    let readKeys: (() => readonly (string | number)[]) | undefined
    let readLoaded: (() => Set<string | number>) | undefined
    vi.spyOn(mediaWindow, 'useMediaWindow').mockImplementation((...args) => {
      readKeys = args[0]
      const loaded = useWindow(...args)
      readLoaded = () => loaded.value
      return loaded
    })
    const list = ['a.jpg', 'b.jpg', 'c.jpg']
    const wrapper = await mountSwiper({ list, lazyLoad: true, autoplay: false })
    const keys = readKeys!()
    const loaded = readLoaded!()
    expect(keys).toHaveLength(3)
    expect(loaded.size).toBe(3)
    wrapper.unmount()
    expect(keys).toHaveLength(0)
    expect(loaded.size).toBe(0)
    expect(list).toEqual(['a.jpg', 'b.jpg', 'c.jpg'])
  })
  it('lazyLoad 首次只加载当前和邻近媒体，已访问视频及自定义插槽保留', async () => {
    const list = Array.from({ length: 10 }, (_, i) => `image-${i}.jpg`)
    const wrapper = await mountSwiper({ list, lazyLoad: true, loop: true, autoplay: false })
    expect(wrapper.findAll('image')).toHaveLength(3)
    await wrapper.setProps({ current: 5 })
    await settle()
    expect(wrapper.findAll('image')).toHaveLength(['h5', 'mp-weixin'].includes(process.env.WOT_X_TEST_PLATFORM || '') ? 8 : 6)
    const custom = await mountSwiper({ list, lazyLoad: true, autoplay: false }, { slots: { default: '<div class="kept-slot">state</div>' } })
    expect(custom.findAll('.kept-slot')).toHaveLength(10)
    await custom.setProps({ current: 5 })
    expect(custom.findAll('.kept-slot')).toHaveLength(10)
  })
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('默认值按旧源码：autoplay/current/interval/duration/loop 与 192 高度', async () => {
    const wrapper = await mountSwiper({ list: ['https://a.com/a.jpg', 'https://a.com/b.png'] })
    expect(wrapper.classes()).toContain('wd-swiper')

    const swiper = swiperStub(wrapper)
    const bound = swiper.props() as SwiperStubProps
    expect(bound.autoplay).toBe(true)
    expect(bound.current).toBe(0)
    expect(bound.interval).toBe(5000)
    expect(bound.duration).toBe(300)
    expect(bound.circular).toBe(true)
    expect(bound.vertical).toBe(false)
    expect(bound.easingFunction).toBe('default')
    expect(bound.previousMargin).toBe('0px')
    expect(bound.nextMargin).toBe('0px')
    expect(bound.displayMultipleItems).toBe(1)

    const track = wrapper.get('.wd-swiper__track')
    expect(track.attributes('style')).toContain('height: 192px')
    expect(track.attributes('style')).toContain('border-radius: 0px')

    const images = wrapper.findAll('image')
    expect(images).toHaveLength(2)
    expect(images[0].attributes('src')).toBe('https://a.com/a.jpg')
    expect(images[0].attributes('mode')).toBe('aspectFill')
    expect(images[0].attributes('style')).toContain(
      process.env.WOT_X_TEST_PLATFORM === 'mp-weixin' || process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android' ? 'height: 100%' : 'height: 192px'
    )
  })

  it('height / radius / margins 接受数字与带单位字符串', async () => {
    const wrapper = await mountSwiper({
      list: ['a.jpg'],
      height: 100,
      radius: '8px',
      previousMargin: 24,
      nextMargin: '10px'
    })
    const swiper = swiperStub(wrapper)
    expect(swiper.props('previousMargin')).toBe('24px')
    expect(swiper.props('nextMargin')).toBe('10px')
    expect(wrapper.get('.wd-swiper__track').attributes('style')).toContain('height: 100px')
    expect(wrapper.get('.wd-swiper__track').attributes('style')).toContain('border-radius: 8px')
    expect(wrapper.get('image').attributes('style')).toContain(
      process.env.WOT_X_TEST_PLATFORM === 'mp-weixin' || process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android' ? 'height: 100%' : 'height: 100px'
    )
  })

  it('显式 radius=0 保留 0px，不被默认令牌覆盖', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg'], radius: 0 })
    expect(wrapper.get('.wd-swiper__track').attributes('style')).toContain('border-radius: 0px')
  })

  it('valueKey / textKey 读取对象字段，标题同时使用 class 与 style 钩子', async () => {
    const wrapper = await mountSwiper({
      list: [{ url: 'https://a.com/a.jpg', title: '小熊猫！' }],
      valueKey: 'url',
      textKey: 'title',
      customTextClass: 'my-title',
      customTextStyle: 'color:red;'
    })
    expect(wrapper.get('image').attributes('src')).toBe('https://a.com/a.jpg')
    const text = wrapper.get('.wd-swiper__text')
    expect(text.text()).toBe('小熊猫！')
    expect(text.classes()).toContain('my-title')
    expect(text.attributes('style')).toContain('color: red')
  })

  it('默认 slot 替换媒体与标题', async () => {
    const wrapper = await mountSwiper({ list: [{ value: 'a.jpg', text: '标题' }] }, { slots: { default: '<div class="slot-content">slot</div>' } })
    expect(wrapper.find('image').exists()).toBe(false)
    expect(wrapper.find('.wd-swiper__text').exists()).toBe(false)
    expect(wrapper.get('.slot-content').text()).toBe('slot')
    expect(wrapper.get('.wd-swiper__item').classes()).toContain('wd-swiper__item--slot')
  })

  it('showMenuByLongpress 只在微信分支透传；非微信分支不声明该属性', async () => {
    // 按本次真实条件编译分支断言，不能把微信预期套到 APP/H5。
    const wrapper = await mountSwiper({ list: ['a.jpg'], showMenuByLongpress: true })
    expect(wrapper.get('image').attributes('show-menu-by-longpress')).toBe(
      (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin' ? 'true' : undefined
    )
  })
})

describe('Swiper 受控 current、原生事件顺序与边界', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('外部 current 变化同步原生值与指示器，并回发 update:current', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg', 'b.jpg', 'c.jpg'] })
    await wrapper.setProps({ current: 2 })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(2)
    expect(wrapper.findAll('.wd-swiper-nav__item--dots')[2].classes()).toContain('is-active')
    expect(wrapper.emitted('update:current')).toEqual([[2]])
  })

  it('原生 change 先 change，再在不同值时 update:current', async () => {
    const order: string[] = []
    const wrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg', 'c.jpg'],
      onChange: () => {
        order.push('change')
        expect(wrapper.emitted('update:current')).toBeUndefined()
      },
      'onUpdate:current': () => order.push('update:current')
    })
    emitChange(wrapper, 1, 'touch')
    await settle()
    expect(order).toEqual(['change', 'update:current'])
    expect(wrapper.emitted('change')).toEqual([[{ current: 1, source: 'touch' }]])
    expect(wrapper.emitted('update:current')).toEqual([[1]])
  })

  it('原生 change 的 current 未变化时仍发 change，但不发 update:current', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg', 'b.jpg'], current: 1 })
    await settle()
    emitChange(wrapper, 1, 'autoplay')
    await settle()
    expect(wrapper.emitted('change')).toEqual([[{ current: 1, source: 'autoplay' }]])
    expect(wrapper.emitted('update:current')).toBeUndefined()
  })

  it('animationfinish 先补 update:current，再发 animationfinish', async () => {
    const order: string[] = []
    const wrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg', 'c.jpg'],
      onChange: () => order.push('change'),
      'onUpdate:current': () => order.push('update:current'),
      onAnimationfinish: () => order.push('animationfinish')
    })
    emitAnimationfinish(wrapper, 2, 'autoplay')
    await settle()
    expect(order).toEqual(['update:current', 'animationfinish'])
    expect(wrapper.emitted('update:current')).toEqual([[2]])
    expect(wrapper.emitted('animationfinish')).toEqual([[{ current: 2, source: 'autoplay' }]])
  })

  it('loop 越界环绕：负数到末项，超出到首项', async () => {
    const negative = await mountSwiper({ list: ['a.jpg', 'b.jpg', 'c.jpg'], current: -1, loop: true })
    expect(swiperStub(negative).props('current')).toBe(2)
    const overflow = await mountSwiper({ list: ['a.jpg', 'b.jpg', 'c.jpg'], current: 5, loop: true })
    expect(swiperStub(overflow).props('current')).toBe(0)
  })

  it('非 loop 越界收敛到边界', async () => {
    const negative = await mountSwiper({ list: ['a.jpg', 'b.jpg', 'c.jpg'], current: -1, loop: false })
    expect(swiperStub(negative).props('current')).toBe(0)
    const overflow = await mountSwiper({ list: ['a.jpg', 'b.jpg', 'c.jpg'], current: 9, loop: false })
    expect(swiperStub(overflow).props('current')).toBe(2)
  })

  it('单项列表正常渲染，指示器按 minShowNum=2 隐藏', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg'] })
    expect(wrapper.findAll('image')).toHaveLength(1)
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
    expect(swiperStub(wrapper).props('current')).toBe(0)
  })

  it('空列表不产生 NaN、不崩溃，指示器与原生 current 归零', async () => {
    const wrapper = await mountSwiper({ list: [] })
    expect(wrapper.findAll('image')).toHaveLength(0)
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
    expect(swiperStub(wrapper).props('current')).toBe(0)
    expect(wrapper.emitted('update:current')).toBeUndefined()
  })

  it('动态缩短列表：非 loop 收敛到末项并通知父级', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'], current: 4, loop: false })
    await wrapper.setProps({ list: ['a.jpg', 'b.jpg'] })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(1)
    expect(wrapper.emitted('update:current')?.at(-1)).toEqual([1])
    expect(wrapper.findAll('.wd-swiper-nav__item--dots')).toHaveLength(2)
  })

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'h5')('Web 非循环多项窗口限制末端起点并响应数量和列表变化', async () => {
    const wrapper = await mountSwiper({
      list: Array.from({ length: 30 }, (_, index) => `image-${index}.jpg`),
      current: 29,
      displayMultipleItems: 3,
      loop: false,
      autoplay: false,
      indicator: { showControls: true }
    })
    expect(swiperStub(wrapper).props('current')).toBe(27)
    await wrapper.get('.wd-swiper-nav__btn--next').trigger('click')
    await settle()
    expect(wrapper.emitted('update:current')).toBeUndefined()
    await wrapper.setProps({ displayMultipleItems: 6 })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(24)
    expect(wrapper.emitted('update:current')?.at(-1)).toEqual([24])
    await wrapper.setProps({ list: Array.from({ length: 10 }, (_, index) => `new-${index}.jpg`) })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(4)
    expect(wrapper.emitted('update:current')?.at(-1)).toEqual([4])
    await wrapper.setProps({ current: -1 })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(0)
  })

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'h5')('Web 全部可见时固定首项，恢复循环后允许末项起点', async () => {
    const wrapper = await mountSwiper({ list: ['a', 'b', 'c'], current: 2, displayMultipleItems: 3, loop: true, autoplay: false })
    expect(swiperStub(wrapper).props('current')).toBe(0)
    await wrapper.setProps({ displayMultipleItems: 1, current: 1 })
    await wrapper.setProps({ current: 2 })
    expect(swiperStub(wrapper).props('current')).toBe(2)
    await wrapper.setProps({ loop: false, displayMultipleItems: 2 })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(1)
  })

  it('动态缩短列表：loop 环绕到首项', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'], current: 4, loop: true })
    await wrapper.setProps({ list: ['a.jpg', 'b.jpg'] })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(0)
    expect(wrapper.emitted('update:current')?.at(-1)).toEqual([0])
  })

  it('列表删空后恢复：保持 0，不产生负索引或模 0', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg', 'b.jpg'], current: 1, loop: true })
    await wrapper.setProps({ list: [] })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(0)
    await wrapper.setProps({ list: ['a.jpg'] })
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(0)
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
  })

  it('导航按钮：loop 环绕，非 loop 不越界，空列表直接忽略', async () => {
    const loopWrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg', 'c.jpg'],
      current: 2,
      loop: true,
      indicator: { showControls: true }
    })
    await loopWrapper.get('.wd-swiper-nav__btn--next').trigger('click')
    await settle()
    expect(loopWrapper.emitted('update:current')?.at(-1)).toEqual([0])
    const clampWrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg', 'c.jpg'],
      current: 2,
      loop: false,
      indicator: { showControls: true }
    })
    await clampWrapper.get('.wd-swiper-nav__btn--next').trigger('click')
    await settle()
    expect(clampWrapper.emitted('update:current')).toBeUndefined()
    const emptyWrapper = await mountSwiper({ list: [], indicator: { showControls: true } })
    await emptyWrapper.get('.wd-swiper-nav__btn--prev').trigger('click')
    await settle()
    expect(emptyWrapper.emitted('update:current')).toBeUndefined()
  })
})

describe('Swiper 指示器配置与 slot', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('indicator 对象只消费 type / minShowNum / showControls', async () => {
    const wrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg', 'c.jpg'],
      indicator: { type: 'dots-bar', showControls: true, minShowNum: 5, indicatorPosition: 'top', direction: 'vertical' },
      indicatorPosition: 'bottom-left'
    })
    const nav = wrapper.findComponent(WdSwiperNav)
    expect(nav.props('type')).toBe('dots-bar')
    expect(nav.props('showControls')).toBe(true)
    expect(nav.props('minShowNum')).toBe(5)
    // 位置与方向始终来自 Swiper 自身属性，不从指示器对象读取。
    expect(nav.props('indicatorPosition')).toBe('bottom-left')
    expect(nav.props('direction')).toBe('horizontal')
    // total 3 < minShowNum 5：指示器隐藏，但控制按钮仍显示。
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
    expect(wrapper.findAll('.wd-swiper-nav__btn')).toHaveLength(2)
  })

  it('旧内嵌 minShowNum=0 被 ||2 覆盖为 2', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg'], indicator: { minShowNum: 0 } })
    expect(wrapper.findComponent(WdSwiperNav).props('minShowNum')).toBe(2)
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
  })

  it('indicator=false 隐藏内置指示器与指示器 slot', async () => {
    const wrapper = await mountSwiper(
      { list: ['a.jpg', 'b.jpg'], indicator: false },
      { slots: { indicator: '<div class="custom-indicator">x</div>' } }
    )
    expect(wrapper.findComponent(WdSwiperNav).exists()).toBe(false)
    expect(wrapper.find('.custom-indicator').exists()).toBe(false)
  })

  it('indicator slot 拿到 {current,total} 并替换内置指示器', async () => {
    const wrapper = await mountSwiper(
      { list: ['a.jpg', 'b.jpg', 'c.jpg'], current: 1 },
      {
        slots: {
          indicator: ({ current, total }: { current: number; total: number }) => h('div', { class: 'custom-indicator' }, `${current + 1}/${total}`)
        }
      }
    )
    expect(wrapper.get('.custom-indicator').text()).toBe('2/3')
    expect(wrapper.findComponent(WdSwiperNav).exists()).toBe(false)
  })

  it('customIndicatorClass 落到导航根节点，customClass/customStyle 落到 Swiper 根节点', async () => {
    const wrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg'],
      customClass: 'my-swiper',
      customStyle: 'margin-top:4px;',
      customIndicatorClass: 'my-indicator'
    })
    expect(wrapper.classes()).toContain('my-swiper')
    expect(wrapper.attributes('style')).toContain('margin-top: 4px')
    expect(wrapper.get('.wd-swiper-nav').classes()).toContain('my-indicator')
  })

  it('自定义媒体/前后项/标题类名与点击载荷', async () => {
    const wrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg', 'c.jpg'],
      current: 0,
      customImageClass: 'my-image',
      customItemClass: 'my-item',
      customNextClass: 'my-next',
      customPrevClass: 'my-prev',
      customTextClass: 'my-text'
    })
    const images = wrapper.findAll('image')
    expect(images[0].classes()).toEqual(expect.arrayContaining(['wd-swiper__image', 'my-image', 'my-item']))
    expect(images[0].classes()).not.toContain('my-next')
    expect(images[1].classes()).toContain('my-next')
    expect(images[2].classes()).toContain('my-prev')

    images[1].trigger('click')
    await settle()
    expect(wrapper.emitted('click')).toEqual([[{ index: 1, item: 'b.jpg' }]])
  })

  it('前后项类名同时命中时沿用旧版“后一项覆盖前一项”的优先级', async () => {
    const wrapper = await mountSwiper({
      list: ['a.jpg', 'b.jpg'],
      customNextClass: 'next-wins',
      customPrevClass: 'prev-loses'
    })
    const second = wrapper.findAll('image')[1]
    expect(second.classes()).toContain('next-wins')
    expect(second.classes()).not.toContain('prev-loses')
  })
})

describe('Swiper 不支持的原生属性与旧平台专属项', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('adjustHeight 默认 highest 不告警，也不绑定到原生 swiper', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = await mountSwiper({ list: ['a.jpg'] })
    const ownWarnings = warn.mock.calls.filter((call) => String(call[0]).includes('wd-swiper:'))
    expect(ownWarnings).toHaveLength(0)
    expect(wrapper.get('.wd-swiper__track').attributes('adjust-height')).toBeUndefined()
    expect(wrapper.get('.wd-swiper__track').attributes('adjust-vertical-height')).toBeUndefined()
    expect(wrapper.get('.wd-swiper__track').attributes('snap-to-edge')).toBeUndefined()
  })

  it('显式使用 adjustHeight / snapToEdge 时告警一次，不静默假装支持', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = await mountSwiper({ list: ['a.jpg'], adjustHeight: 'current', snapToEdge: true })
    await settle()
    const ownWarnings = warn.mock.calls.filter((call) => String(call[0]).includes('wd-swiper:'))
    expect(ownWarnings).toHaveLength(1)
    expect(String(ownWarnings[0][0])).toContain('adjustHeight')
    expect(wrapper.get('.wd-swiper__track').attributes('adjust-height')).toBeUndefined()
  })
})

describe('Swiper 交付审查边界与主题', () => {
  it('列表删空向父级同步 0，迟到原生事件不能恢复无效下标', async () => {
    const wrapper = await mountSwiper({ list: ['a.jpg', 'b.jpg'], current: 1 })
    await wrapper.setProps({ list: [] })
    expect(wrapper.emitted('update:current')?.at(-1)).toEqual([0])
    emitChange(wrapper, 1)
    emitAnimationfinish(wrapper, 1)
    await settle()
    expect(swiperStub(wrapper).props('current')).toBe(0)
    expect(wrapper.emitted('update:current')?.at(-1)).toEqual([0])
  })

  it('局部 camelCase 组件令牌实际传到媒体、标题、点与控制图标，并跟随暗色基础依赖', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        theme: 'dark',
        themeVars: {
          swiperBorderRadius: '13px',
          swiperItemPadding: '1px 2px 3px 4px',
          swiperItemTextColor: '#123456',
          swiperItemTextFontSize: '21px',
          swiperItemTextSpacing: '17px',
          swiperNavDotSize: '9px',
          swiperNavDotColorActive: '#abcdef',
          swiperNavBtnSize: '38px'
        }
      },
      slots: { default: () => h(WdSwiper, { list: [{ value: 'a.jpg', text: 'title' }, 'b.jpg'], indicator: { showControls: true } }) },
      global: globalStubs
    })
    await settle()
    expect(wrapper.get('.wd-swiper__track').attributes('style')).toContain('border-radius: 13px')
    expect(wrapper.get('.wd-swiper__item').attributes('style')).toContain('padding: 1px 2px 3px 4px')
    const text = wrapper.get('.wd-swiper__text').element as HTMLElement
    expect(text.style.color).toBe('rgb(18, 52, 86)')
    expect(text.style.fontSize).toBe('21px')
    expect(text.style.right).toBe('17px')
    const dots = wrapper.findAll('.wd-swiper-nav__item--dots')
    expect((dots[0].element as HTMLElement).style.width).toBe('9px')
    expect((dots[0].element as HTMLElement).style.backgroundColor).toBe('rgb(171, 205, 239)')
    const expected = document.createElement('div')
    expected.style.backgroundColor = resolveTheme('dark')['filled-extra-strong']
    expect((dots[1].element as HTMLElement).style.backgroundColor).toBe(expected.style.backgroundColor)
    expect(wrapper.get('.wd-swiper-nav__btn').attributes('style')).toContain('width: 38px')
  })
})

it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'mp-weixin' && process.env.WOT_X_TEST_UTS_PLATFORM !== 'app-android')(
  '媒体高度跟随子项，避免纵向多项裁剪',
  async () => {
    const wrapper = await mountSwiper({
      list: ['one.jpg', { value: 'two.mp4', type: 'video' }, 'three.jpg'],
      direction: 'vertical',
      displayMultipleItems: 3,
      height: 300,
      autoplay: false
    })
    for (const media of wrapper.findAll('image, video')) expect(media.attributes('style')).toContain('height: 100%')
    expect(wrapper.get('.wd-swiper__track').attributes('style')).toContain('height: 300px')
  }
)

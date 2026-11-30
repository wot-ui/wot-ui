import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import SwiperPage from '../pages/swiper/index.uvue'
import { createSwiperDemo, CUSTOM_SWIPER_LIST, SWIPER_LIST, VIDEO_LIST, VIDEO_LIFECYCLE_NOTE, slotImageSource } from '../pages/swiper/demo-state'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdSwiper from '../uni_modules/wot-ui-x/components/wd-swiper/wd-swiper.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'

enableAutoUnmount(afterEach)

vi.mock('@dcloudio/uni-app', () => ({ onShow: () => {}, onHide: () => {} }))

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

const ScrollViewStub = defineComponent({
  name: 'scroll-view-stub',
  setup(_, { slots }) {
    return () => h('div', { class: 'scroll-view-stub' }, slots.default?.())
  }
})

const pageGlobal = {
  stubs: {
    'scroll-view': ScrollViewStub,
    swiper: SwiperStub,
    'swiper-item': SwiperItemStub
  }
}

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function mountPage() {
  const wrapper = mount(SwiperPage, { global: pageGlobal })
  await settle()
  return wrapper
}

function swipers(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdSwiper)
}

beforeEach(() => {
  vi.stubGlobal('uni', {
    createVideoContext: () => ({ play: vi.fn(), pause: vi.fn() }),
    // App 分支等节点查询完成后才请求播放；此处仅模拟就绪，不证明原生布局。
    createSelectorQuery: () => {
      const query = {
        in: () => query,
        select: () => query,
        boundingClientRect: () => query,
        exec: (done: (rects: { width: number; height: number }[]) => void) => done([{ width: 100, height: 100 }])
      }
      return query
    }
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Swiper Demo 数据与初值', () => {
  it('图片、自定义字段与视频列表和旧页完全一致', () => {
    expect(SWIPER_LIST).toEqual([
      'https://wot-ui.cn/assets/redpanda.jpg',
      'https://wot-ui.cn/assets/capybara.jpg',
      'https://wot-ui.cn/assets/panda.jpg',
      'https://wot-ui.cn/assets/moon.jpg',
      'https://wot-ui.cn/assets/meng.jpg'
    ])
    expect(CUSTOM_SWIPER_LIST).toEqual([
      { url: 'https://wot-ui.cn/assets/redpanda.jpg', title: '小熊猫！' },
      { url: 'https://wot-ui.cn/assets/capybara.jpg', title: '卡！皮！巴！拉！' },
      { url: 'https://wot-ui.cn/assets/panda.jpg', title: '大熊猫！' },
      { url: 'https://wot-ui.cn/assets/moon.jpg', title: '诗画中国！' }
    ])
    expect(VIDEO_LIST).toEqual([
      'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_115503.mp4',
      'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_150752.mp4',
      'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_155516.mp4',
      'https://wot-ui.cn/assets/moon.jpg'
    ])
  })

  it('10 个 current 初值与 isLoop=false 与旧页一致', () => {
    const demo = createSwiperDemo()
    expect([
      demo.current.value,
      demo.current1.value,
      demo.current2.value,
      demo.current3.value,
      demo.current4.value,
      demo.current5.value,
      demo.current6.value,
      demo.current7.value,
      demo.current8.value,
      demo.current9.value
    ]).toEqual([0, 1, 2, 3, 4, 0, 0, 0, 0, 0])
    expect(demo.isLoop.value).toBe(false)
    expect(demo.current8Text.value).toBe('0')
    expect(demo.videoCurrentText.value).toBe('0')
    expect(demo.videoEvent.value).toBe('尚未切换')
  })

  it('prev/next 直接增减 current8，与旧页模板表达式一致', () => {
    const demo = createSwiperDemo()
    demo.handleNext()
    expect(demo.current8.value).toBe(1)
    expect(demo.current8Text.value).toBe('1')
    demo.handlePrev()
    demo.handlePrev()
    expect(demo.current8.value).toBe(-1)
  })

  it('视频事件记录 source 与 current', () => {
    const demo = createSwiperDemo()
    demo.handleVideoChange({ current: 2, source: 'touch' })
    expect(demo.videoCurrent.value).toBe(2)
    expect(demo.videoEvent.value).toBe('touch → 2')
  })

  it('默认插槽取值：字符串原样返回，对象读取 value', () => {
    expect(slotImageSource('a.jpg')).toBe('a.jpg')
    expect(slotImageSource({ value: 'b.jpg' })).toBe('b.jpg')
    expect(slotImageSource({})).toBe('')
  })
})

describe('Swiper Demo 页面结构与旧示例映射', () => {
  it('四个分组与 15 个条目标题保持旧页顺序', async () => {
    const wrapper = await mountPage()
    expect(wrapper.findAll('.demo-group__title').map((title) => title.text())).toEqual([
      '组件类型',
      '组件变体',
      '组件样式',
      '特殊样式',
      'uni-app x 扩展与验证'
    ])
    expect(wrapper.findAll('.demo-group-item__title').map((title) => title.text())).toEqual([
      '点状指示器',
      '点条状指示器',
      '数字指示器',
      '手动切换',
      '垂直方向',
      '指定valueKey和textKey',
      '卡片样式',
      '同时展示2个滑块',
      '自定义指示器',
      '视频轮播',
      '手动播放视频',
      '播放视频时停止轮播',
      '属性控制切换',
      '插槽用法',
      '视频生命周期验证'
    ])
    expect(swipers(wrapper)).toHaveLength(15)
  })

  it('类型示例：dots / dots-bar / fraction + bottom-right', async () => {
    const wrapper = await mountPage()
    const list = swipers(wrapper)
    expect(list[0].props('indicator')).toEqual({ type: 'dots' })
    expect(list[0].props('current')).toBe(0)
    expect(list[1].props('indicator')).toEqual({ type: 'dots-bar' })
    expect(list[1].props('current')).toBe(1)
    expect(list[2].props('indicator')).toEqual({ type: 'fraction' })
    expect(list[2].props('indicatorPosition')).toBe('bottom-right')
    expect(list[2].props('current')).toBe(2)
  })

  it('变体示例：手动切换(loop=false+controls)、竖向、valueKey/textKey', async () => {
    const wrapper = await mountPage()
    const list = swipers(wrapper)
    expect(list[3].props('autoplay')).toBe(false)
    expect(list[3].props('loop')).toBe(false)
    expect(list[3].props('indicator')).toEqual({ showControls: true })
    expect(list[3].props('current')).toBe(3)

    expect(list[4].props('direction')).toBe('vertical')
    expect(list[4].props('indicatorPosition')).toBe('right')
    expect(list[4].props('indicator')).toEqual({ type: 'dots-bar' })
    expect(list[4].props('current')).toBe(0)

    expect(list[5].props('valueKey')).toBe('url')
    expect(list[5].props('textKey')).toBe('title')
    expect(list[5].props('list')).toEqual(CUSTOM_SWIPER_LIST)
    expect(list[5].props('current')).toBe(0)
  })

  it('卡片：current4=4、两侧 24px、前后 168px 类名与圆角类名', async () => {
    const wrapper = await mountPage()
    const card = swipers(wrapper)[6]
    expect(card.props('current')).toBe(4)
    expect(card.props('autoplay')).toBe(true)
    expect(card.props('previousMargin')).toBe('24px')
    expect(card.props('nextMargin')).toBe('24px')
    expect(card.props('customImageClass')).toBe('page-swiper__image')
    expect(card.props('customPrevImageClass')).toBe('page-swiper__image-prev')
    expect(card.props('customNextImageClass')).toBe('page-swiper__image-prev')
    expect(card.props('customIndicatorClass')).toBe('page-swiper__indicator-class')
    expect(card.props('indicator')).toEqual({ type: 'dots' })

    const image = card.findAll('image')[0]
    expect(image.classes()).toEqual(expect.arrayContaining(['page-swiper__image', 'page-swiper__image-prev']))
    // 前后项类名通过 externalClasses 与页面样式配合，页面样式里以 important 覆盖 168px 高度。
    expect(wrapper.find('.page-swiper__image-prev').exists()).toBe(true)
  })

  it('多项：displayMultipleItems=2，current5=0', async () => {
    const wrapper = await mountPage()
    const multiple = swipers(wrapper)[7]
    expect(multiple.props('displayMultipleItems')).toBe(2)
    expect(multiple.props('current')).toBe(0)
    expect(multiple.props('previousMargin')).toBe('24px')
    expect(multiple.props('nextMargin')).toBe('24px')
  })

  it('自定义指示器 slot 在竖向示例中显示 1/5', async () => {
    const wrapper = await mountPage()
    expect(wrapper.findAll('.page-swiper__custom-indicator')).toHaveLength(1)
    expect(wrapper.get('.page-swiper__custom-indicator').text()).toBe('1/5')
    const custom = swipers(wrapper)[8]
    expect(custom.props('direction')).toBe('vertical')
    expect(custom.props('current')).toBe(0)
  })

  it('三个旧视频示例保持 fraction + top-right，且不再按平台条件编译', async () => {
    const wrapper = await mountPage()
    const list = swipers(wrapper)
    for (const index of [9, 10, 11]) {
      expect(list[index].props('list')).toEqual(VIDEO_LIST)
      expect(list[index].props('indicator')).toEqual({ type: 'fraction' })
      expect(list[index].props('indicatorPosition')).toBe('top-right')
    }
    expect(list[9].props('autoplay')).toBe(true)
    expect(list[9].props('autoplayVideo')).toBe(true)
    expect(list[10].props('autoplayVideo')).toBe(false)
    expect(list[11].props('stopAutoplayWhenVideoPlay')).toBe(true)
    expect(list[11].props('autoplayVideo')).toBe(false)
    // 视频实际渲染在 Demo 中，而不是被删除或换成静态占位。
    expect(wrapper.findAll('video').length).toBeGreaterThanOrEqual(3)
  })

  it('属性控制切换：loop 开关、current 单元格与 prev/next 按钮', async () => {
    const wrapper = await mountPage()
    const control = swipers(wrapper)[12]
    expect(control.props('loop')).toBe(false)
    expect(control.props('autoplay')).toBe(false)
    expect(control.props('current')).toBe(0)

    const currentCell = wrapper.findAllComponents(WdCell).find((cell) => cell.props('title') === 'current')
    expect(currentCell?.props('value')).toBe('0')

    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons).toHaveLength(2)
    await buttons[1].get('button').trigger('click')
    await settle()
    expect(
      wrapper
        .findAllComponents(WdCell)
        .find((cell) => cell.props('title') === 'current')
        ?.props('value')
    ).toBe('1')
  })

  it('插槽用法：默认 slot 渲染 5 张图片，首项为旧页红熊猫', async () => {
    const wrapper = await mountPage()
    const slotImages = wrapper.findAll('.page-swiper__slot-image')
    expect(slotImages).toHaveLength(5)
    expect(slotImages[0].attributes('src')).toBe('https://wot-ui.cn/assets/redpanda.jpg')
    expect(slotImages[0].attributes('mode')).toBe('aspectFill')
  })

  it('视频生命周期验证区互不串状态，并标注相较旧条件编译的扩展', async () => {
    const wrapper = await mountPage()
    const lifecycle = swipers(wrapper)[14]
    expect(lifecycle.props('list')).toEqual(VIDEO_LIST)
    expect(lifecycle.props('autoplay')).toBe(false)
    expect(lifecycle.props('autoplayVideo')).toBe(true)
    expect(lifecycle.props('stopPreviousVideo')).toBe(true)
    expect(wrapper.text()).toContain(VIDEO_LIFECYCLE_NOTE)
    expect(wrapper.text()).toContain('属于较旧版的扩展')
  })
})

it('卡片与多项示例使用局部组件令牌保留旧 24rpx 双侧 padding', async () => {
  const wrapper = await mountPage()
  const providers = wrapper.findAllComponents(WdConfigProvider)
  expect(providers).toHaveLength(2)
  for (const provider of providers) {
    expect(provider.props('themeVars')).toMatchObject({ swiperItemPadding: '0 24rpx' })
  }
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick, watch } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import IndexPage from '../pages/sidebar/index.uvue'
import Demo1Page from '../pages/sidebar/demo1.uvue'
import Demo2Page from '../pages/sidebar/demo2.uvue'
import Demo3Page from '../pages/sidebar/demo3.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import { iconCodepoints } from '../uni_modules/wot-ui-x/components/wd-icon/icons.generated'
import {
  createSidebarAnchor,
  readSidebarAnchorOffsets,
  resolveSidebarAnchorIndex,
  resolveSidebarAnchorOffsets,
  type SidebarAnchorRect
} from '../pages/sidebar/anchor'
import {
  createSidebarDemoCategories,
  createSidebarDemoItems,
  SIDEBAR_DEMO_ANCHOR_ICONS,
  SIDEBAR_DEMO_CATEGORY_LABELS,
  SIDEBAR_DEMO_CATEGORY_TITLES,
  SIDEBAR_DEMO_ITEM_COUNTS,
  SIDEBAR_DEMO_ITEM_LABEL,
  SIDEBAR_DEMO_ITEM_TITLE,
  SIDEBAR_DEMO_PAGE_ICON
} from '../pages/sidebar/demo-data'
import { createSidebarPageSwitch } from '../pages/sidebar/demo-state'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

let execCallbacks: ((result: unknown) => void)[] = []
let navigateTo: ReturnType<typeof vi.fn>

beforeEach(() => {
  execCallbacks = []
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  navigateTo = vi.fn()
  vi.stubGlobal('uni', {
    navigateTo,
    createSelectorQuery() {
      const query = {
        in: () => query,
        select: () => ({ boundingClientRect: () => query }),
        selectAll: () => ({ boundingClientRect: () => query }),
        exec: (done: (result: unknown) => void) => {
          execCallbacks.push(done)
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem }, config: { warnHandler: () => {} } }

function rect(top: number, height = 400): SidebarAnchorRect {
  return { left: 0, top, width: 300, height }
}

const container: SidebarAnchorRect = rect(0, 500)

/** 依次给出 categories 的 selectAll 矩形；container 固定 top=0。 */
function categories(tops: number[]): SidebarAnchorRect[] {
  return tops.map((top) => rect(top))
}

function resolveMeasure(result: unknown) {
  const callback = execCallbacks.shift()
  expect(callback).toBeTypeOf('function')
  callback!(result)
}

async function flush() {
  for (let index = 0; index < 6; index++) await nextTick()
}

function scrollTopAttribute(wrapper: ReturnType<typeof mount>, selector: string): string | undefined {
  return wrapper.find(selector).attributes('scroll-top')
}

function activeText(wrapper: ReturnType<typeof mount>): string[] {
  return wrapper.findAll('.wd-sidebar').flatMap((sidebar) =>
    sidebar
      .findAll('.wd-sidebar-item')
      .filter((item) => item.classes().includes('wd-sidebar-item--active'))
      .map((item) => item.find('.wd-sidebar-item__label').text())
  )
}

function scroll(wrapper: ReturnType<typeof mount>, selector: string, scrollTop: number) {
  wrapper.find(selector).element.dispatchEvent(new CustomEvent('scroll', { detail: { scrollTop } }))
}

/** 与 Toast 组件契约一致：进入/离场以 transition 的 opacity=1 判定可见。 */
function toastShown(wrapper: ReturnType<typeof mount>) {
  const transition = wrapper.find('.wd-transition')
  return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
}

describe('Sidebar Demo 数据与锚点纯逻辑', () => {
  it('七个分类的条目数、文案、图标与禁用状态与旧页一致', () => {
    const plain = createSidebarDemoCategories()
    expect(plain).toHaveLength(7)
    expect(plain.map((category) => category.label)).toEqual([...SIDEBAR_DEMO_CATEGORY_LABELS])
    expect(plain.map((category) => category.title)).toEqual([...SIDEBAR_DEMO_CATEGORY_TITLES])
    expect(plain.map((category) => category.items.length)).toEqual([...SIDEBAR_DEMO_ITEM_COUNTS])
    expect(plain.every((category) => category.disabled === false)).toBe(true)
    expect(plain[0].items[0]).toEqual({ title: SIDEBAR_DEMO_ITEM_TITLE, label: SIDEBAR_DEMO_ITEM_LABEL })
    expect(createSidebarDemoItems(3)).toHaveLength(3)

    const anchor = createSidebarDemoCategories({ icons: SIDEBAR_DEMO_ANCHOR_ICONS })
    expect(anchor.map((category) => category.icon)).toEqual([...SIDEBAR_DEMO_ANCHOR_ICONS])

    const page = createSidebarDemoCategories({ icons: SIDEBAR_DEMO_PAGE_ICON, disableLast: true })
    expect(page.every((category, index) => category.disabled === (index === 6))).toBe(true)
    expect(page.every((category) => category.icon === SIDEBAR_DEMO_PAGE_ICON)).toBe(true)
  })

  it('偏移相对滚动容器并计入 scrollTop，任一非法矩形整体拒绝', () => {
    const offsets = resolveSidebarAnchorOffsets({ left: 0, top: 100, width: 300, height: 500 }, [rect(100), rect(600), rect(1100)], 50)
    expect(offsets).toEqual([50, 550, 1050])
    expect(resolveSidebarAnchorOffsets(container, [rect(0)], 0)).toEqual([0])
    expect(resolveSidebarAnchorOffsets(null, [rect(0)], 0)).toBeNull()
    expect(resolveSidebarAnchorOffsets(container, [], 0)).toBeNull()
    expect(resolveSidebarAnchorOffsets(container, [rect(0), null], 0)).toBeNull()
    expect(resolveSidebarAnchorOffsets(container, [rect(0), rect(0, 0)], 0)).toBeNull()
    expect(resolveSidebarAnchorOffsets(container, [rect(Number.NaN)], 0)).toBeNull()
    expect(resolveSidebarAnchorOffsets({ left: 0, top: 0, width: 0, height: 100 }, [rect(0)], 0)).toBeNull()
  })

  it('反选取已到达或接近顶部的最后一个分类，向上滚动也成立', () => {
    const offsets = [0, 1000, 2000]
    expect(resolveSidebarAnchorIndex(offsets, 0)).toBe(0)
    expect(resolveSidebarAnchorIndex(offsets, 940)).toBe(0)
    expect(resolveSidebarAnchorIndex(offsets, 960)).toBe(1)
    expect(resolveSidebarAnchorIndex(offsets, 1500)).toBe(1)
    expect(resolveSidebarAnchorIndex(offsets, 1960)).toBe(2)
    expect(resolveSidebarAnchorIndex(offsets, 2600)).toBe(2)
    // 旧版只看 scrollTop 下方的下一个标题，向上滚动会误选下一分类；这里在 1500 仍为分类二。
    expect(resolveSidebarAnchorIndex(offsets, 1500)).toBe(1)
    expect(resolveSidebarAnchorIndex(offsets, -80)).toBe(0)
    expect(resolveSidebarAnchorIndex([], 0)).toBe(-1)
  })

  it('锚点控制器：首次测量定位初始项，点击使用已测量偏移，迟到结果被丢弃', async () => {
    const requests: ((offsets: number[] | null) => void)[] = []
    const applied: number[] = []
    const active: number[] = []
    let offsetsSnapshot: readonly number[] | null = null
    const controller = createSidebarAnchor({
      read: (_top, done) => requests.push(done),
      setOffsets: (next) => {
        offsetsSnapshot = next
      },
      setScrollTop: (value) => applied.push(value),
      setActive: (value) => active.push(value),
      initialIndex: 1
    })

    controller.measure(0, true)
    expect(requests).toHaveLength(1)
    requests[0]([0, 1000, 2000])
    expect(offsetsSnapshot).toEqual([0, 1000, 2000])
    expect(applied).toEqual([1000])

    controller.select(2)
    expect(applied).toEqual([1000, 2000])
    expect(active).toEqual([2])

    controller.handleScroll(1500)
    expect(active).toEqual([2, 1])
    expect(controller.offsets()).toEqual([0, 1000, 2000])

    // 新请求取消旧请求：先发出的结果晚到也不能覆盖。
    controller.measure(1500)
    controller.measure(1500)
    expect(requests).toHaveLength(3)
    requests[1]([0, 5000])
    expect(offsetsSnapshot).toEqual([0, 1000, 2000])
    requests[2]([1500, 2500, 3500])
    expect(offsetsSnapshot).toEqual([1500, 2500, 3500])

    controller.dispose()
    controller.handleScroll(0)
    expect(active).toEqual([2, 1])
  })

  it('偏移未知时点击先测量，结果到达后定位；成功前不写 scrollTop', () => {
    const requests: ((offsets: number[] | null) => void)[] = []
    const applied: number[] = []
    const active: number[] = []
    const controller = createSidebarAnchor({
      read: (_top, done) => requests.push(done),
      setScrollTop: (value) => applied.push(value),
      setActive: (value) => active.push(value)
    })

    controller.select(2)
    expect(active).toEqual([2])
    expect(applied).toEqual([])
    expect(requests).toHaveLength(1)
    requests[0]([10, 20, 30])
    expect(applied).toEqual([30])

    controller.select(1)
    expect(applied).toEqual([30, 20])
    controller.dispose()
    controller.measure(0)
    expect(requests).toHaveLength(1)
  })

  it('切页状态先写 -1 再写 0，保留旧版强制归零顺序', async () => {
    const { active, scrollTop, select } = createSidebarPageSwitch(1)
    const writes: number[] = []
    const stop = watch(scrollTop, (value) => writes.push(value), { flush: 'sync' })

    expect(active.value).toBe(1)
    const pending = select(2)
    expect(active.value).toBe(2)
    expect(writes).toEqual([-1])
    await pending
    expect(writes).toEqual([-1, 0])
    stop()
  })

  it('读取偏移的适配器在缺少 createSelectorQuery 或结构不符时返回 null', () => {
    vi.unstubAllGlobals()
    const unavailable: (number[] | null)[] = []
    readSidebarAnchorOffsets(undefined, '#container', '.item', 0, (offsets) => unavailable.push(offsets))
    expect(unavailable).toEqual([null])

    const factory = (payload: unknown) => {
      const query = {
        in: () => query,
        select: () => ({ boundingClientRect: () => query }),
        selectAll: () => ({ boundingClientRect: () => query }),
        exec: (done: (result: unknown) => void) => done(payload)
      }
      return query
    }
    const malformed: (number[] | null)[] = []
    vi.stubGlobal('uni', { createSelectorQuery: () => factory([container]) })
    readSidebarAnchorOffsets(undefined, '#container', '.item', 0, (offsets) => malformed.push(offsets))
    expect(malformed).toEqual([null])

    const valid: (number[] | null)[] = []
    vi.stubGlobal('uni', { createSelectorQuery: () => factory([container, [rect(10), rect(60)]]) })
    readSidebarAnchorOffsets(undefined, '#container', '.item', 0, (offsets) => valid.push(offsets))
    expect(valid).toEqual([[10, 60]])

    const throwing: (number[] | null)[] = []
    vi.stubGlobal('uni', {
      createSelectorQuery: () => {
        throw new Error('boom')
      }
    })
    readSidebarAnchorOffsets(undefined, '#container', '.item', 0, (offsets) => throwing.push(offsets))
    expect(throwing).toEqual([null])
  })
})

describe('Sidebar 首页 Demo', () => {
  it('保留三个分组、五个示例与三个跳转按钮', () => {
    const wrapper = mount(IndexPage, { global: pageGlobal })
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(['组件类型', '组件状态', '特殊样式'])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基础用法',
      '徽标与禁用',
      '锚点用法示例',
      '切换页面用法示例',
      '自定义图标示例'
    ])
    const sidebars = wrapper.findAll('.wd-sidebar')
    expect(sidebars).toHaveLength(3)
    expect(sidebars.map((sidebar) => sidebar.findAll('.wd-sidebar-item').length)).toEqual([3, 3, 3])

    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons.map((button) => button.text())).toEqual(['锚点用法', '切换页面', '自定义图标'])
  })

  it('第三个侧边栏初始选中 0，徽标与禁用状态与旧页一致', () => {
    const wrapper = mount(IndexPage, { global: pageGlobal })
    const sidebars = wrapper.findAll('.wd-sidebar')
    expect(sidebars[0].findAll('.wd-sidebar-item')[0].classes()).toContain('wd-sidebar-item--active')
    expect(sidebars[2].findAll('.wd-sidebar-item')[0].classes()).toContain('wd-sidebar-item--active')
    expect(sidebars[2].findAll('.wd-sidebar-item')[1].classes()).toContain('wd-sidebar-item--disabled')

    const badgeSidebar = sidebars[1]
    const badges = badgeSidebar.findAll('.wd-badge')
    expect(badges[0].find('.wd-badge__content').exists()).toBe(true)
    expect(badges[0].find('.wd-badge__text').exists()).toBe(false)
    expect(badges[1].find('.wd-badge__text').text()).toBe('5')
    expect(badges[2].find('.wd-badge__text').text()).toBe('55')
  })

  it('三个按钮分别跳转 demo1/demo2/demo3', async () => {
    const wrapper = mount(IndexPage, { global: pageGlobal })
    const buttons = wrapper.findAllComponents(WdButton)
    buttons[0].vm.$emit('click')
    buttons[1].vm.$emit('click')
    buttons[2].vm.$emit('click')
    expect(navigateTo.mock.calls.map((call) => call[0])).toEqual([
      { url: '/pages/sidebar/demo1' },
      { url: '/pages/sidebar/demo2' },
      { url: '/pages/sidebar/demo3' }
    ])
  })

  it('2000ms 异步拦截期间显示“切换中”loading Toast，完成后才切换并关闭反馈', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IndexPage, { global: pageGlobal })
    const sidebar = wrapper.findAll('.wd-sidebar')[2]
    await sidebar.findAll('.wd-sidebar-item')[2].trigger('click')
    await flush()
    expect(wrapper.find('.wd-toast__msg').text()).toBe('切换中')
    expect(toastShown(wrapper)).toBe(true)
    expect(sidebar.findAll('.wd-sidebar-item')[0].classes()).toContain('wd-sidebar-item--active')
    expect(sidebar.findAll('.wd-sidebar-item')[2].classes()).not.toContain('wd-sidebar-item--active')

    await vi.advanceTimersByTimeAsync(1999)
    await flush()
    expect(toastShown(wrapper)).toBe(true)
    expect(sidebar.findAll('.wd-sidebar-item')[2].classes()).not.toContain('wd-sidebar-item--active')

    await vi.advanceTimersByTimeAsync(1)
    await flush()
    expect(toastShown(wrapper)).toBe(false)
    expect(sidebar.findAll('.wd-sidebar-item')[2].classes()).toContain('wd-sidebar-item--active')

    // 离场动画 300ms 结束后不再残留计时器。
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('连续点击时“切换中”只在最新一次完成后收起，旧结果被代次丢弃', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IndexPage, { global: pageGlobal })
    const sidebar = wrapper.findAll('.wd-sidebar')[2]
    await sidebar.findAll('.wd-sidebar-item')[2].trigger('click')
    await flush()
    await vi.advanceTimersByTimeAsync(500)
    await sidebar.findAll('.wd-sidebar-item')[2].trigger('click')
    await flush()

    // 第一次计时器在 2000ms 到时是旧请求：不收起反馈、不提交。
    await vi.advanceTimersByTimeAsync(1500)
    await flush()
    expect(toastShown(wrapper)).toBe(true)
    expect(sidebar.findAll('.wd-sidebar-item')[2].classes()).not.toContain('wd-sidebar-item--active')

    // 第二次计时器在 2500ms 到时才提交并收起反馈。
    await vi.advanceTimersByTimeAsync(500)
    await flush()
    expect(toastShown(wrapper)).toBe(false)
    expect(sidebar.findAll('.wd-sidebar-item')[2].classes()).toContain('wd-sidebar-item--active')

    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('卸载时清理未完成的 2000ms 计时器与 Toast', async () => {
    vi.useFakeTimers()
    const wrapper = mount(IndexPage, { global: pageGlobal })
    const sidebar = wrapper.findAll('.wd-sidebar')[2]
    await sidebar.findAll('.wd-sidebar-item')[2].trigger('click')
    await flush()
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Sidebar 锚点 Demo（demo1 / demo3）', () => {
  it('demo1 保留七个分类与 153 个单元格，首屏定位到初始选中项', async () => {
    const wrapper = mount(Demo1Page, { global: pageGlobal })
    await flush()
    const categoryNodes = wrapper.findAll('.page-sidebar-demo1__category')
    expect(categoryNodes).toHaveLength(7)
    expect(categoryNodes.map((category) => category.findAll('.wd-cell').length)).toEqual([...SIDEBAR_DEMO_ITEM_COUNTS])
    expect(wrapper.findAll('.wd-cell')).toHaveLength(153)
    expect(wrapper.find('.wd-cell').text()).toContain('标题文字')
    expect(wrapper.find('.wd-cell').text()).toContain('这是描述这是描述')

    expect(execCallbacks).toHaveLength(1)
    resolveMeasure([container, categories([0, 1000, 2000, 3000, 4000, 5000, 6000])])
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo1__content')).toBe('1000')
    expect(activeText(wrapper)).toEqual(['分类二'])
  })

  it('点击分类定位到内容内偏移，滚动事件双向反选', async () => {
    const wrapper = mount(Demo1Page, { global: pageGlobal })
    await flush()
    resolveMeasure([container, categories([0, 1000, 2000, 3000, 4000, 5000, 6000])])
    await flush()

    const items = wrapper.findAll('.wd-sidebar-item')
    await items[3].trigger('click')
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo1__content')).toBe('3000')
    expect(activeText(wrapper)).toEqual(['分类四'])

    scroll(wrapper, '.page-sidebar-demo1__content', 2000)
    await flush()
    expect(activeText(wrapper)).toEqual(['分类三'])

    scroll(wrapper, '.page-sidebar-demo1__content', 500)
    await flush()
    expect(activeText(wrapper)).toEqual(['分类一'])

    // 向上滚动：1500 仍属于分类二，不会误选下一分类。
    scroll(wrapper, '.page-sidebar-demo1__content', 1500)
    await flush()
    expect(activeText(wrapper)).toEqual(['分类二'])
  })

  it('返回页面重测按当前 scrollTop 换算，旧请求结果不覆盖新结果', async () => {
    const wrapper = mount(Demo1Page, { global: pageGlobal })
    await flush()
    resolveMeasure([container, categories([0, 1000, 2000, 3000, 4000, 5000, 6000])])
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo1__content')).toBe('1000')

    scroll(wrapper, '.page-sidebar-demo1__content', 1000)
    await flush()
    // 两次页面显示各发起一次重测；先到的旧结果必须被丢弃。
    pageHooks.show.forEach((show) => show())
    pageHooks.show.forEach((show) => show())
    expect(execCallbacks).toHaveLength(2)
    resolveMeasure([container, categories([0, 5000, 6000, 7000, 8000, 9000, 10000])])
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo1__content')).toBe('1000')

    // 当前 scrollTop=1000，最新矩形的相对偏移为 [1000, 1300, 1400, ...]。
    resolveMeasure([container, categories([0, 300, 400, 500, 600, 700, 800])])
    await flush()
    await wrapper.findAll('.wd-sidebar-item')[1].trigger('click')
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo1__content')).toBe('1300')
  })

  it('页面卸载后迟到的测量结果不写状态', async () => {
    const wrapper = mount(Demo1Page, { global: pageGlobal })
    await flush()
    pageHooks.unload.forEach((unload) => unload())
    resolveMeasure([container, categories([0, 1000, 2000, 3000, 4000, 5000, 6000])])
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo1__content')).toBe('0')
  })

  it('demo3 每个分类使用旧版自定义图标，锚点行为与 demo1 一致', async () => {
    const wrapper = mount(Demo3Page, { global: pageGlobal })
    await flush()
    const items = wrapper.findAll('.wd-sidebar-item')
    expect(items).toHaveLength(7)
    const glyphs = items.map((item) => item.find('.wd-icon__glyph').text())
    expect(glyphs).toEqual(SIDEBAR_DEMO_ANCHOR_ICONS.map((name) => iconCodepoints[name]))
    expect(wrapper.findAll('.page-sidebar-demo3__category')).toHaveLength(7)

    resolveMeasure([container, categories([0, 1000, 2000, 3000, 4000, 5000, 6000])])
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo3__content')).toBe('1000')

    await items[4].trigger('click')
    await flush()
    expect(scrollTopAttribute(wrapper, '.page-sidebar-demo3__content')).toBe('4000')
    expect(activeText(wrapper)).toEqual(['分类五'])
  })
})

describe('Sidebar 切页 Demo（demo2）', () => {
  it('七个分类共用 thumb-up 图标，最后一类禁用，初始显示第二页', () => {
    const wrapper = mount(Demo2Page, { global: pageGlobal })
    const items = wrapper.findAll('.wd-sidebar-item')
    expect(items).toHaveLength(7)
    expect(items.map((item) => item.find('.wd-icon__glyph').text())).toEqual(new Array(7).fill(iconCodepoints[SIDEBAR_DEMO_PAGE_ICON]))
    expect(items[6].classes()).toContain('wd-sidebar-item--disabled')
    expect(wrapper.findAll('.page-sidebar-demo2__category')).toHaveLength(7)
    const content = wrapper.find('.page-sidebar-demo2__content')
    expect(content.attributes('style')).toContain('translateY(-100%)')
    expect(content.attributes('style')).toContain('300ms')
  })

  it('切换分类后内容平移一页，并保留每次切换归零滚动', async () => {
    const wrapper = mount(Demo2Page, { global: pageGlobal })
    await wrapper.findAll('.wd-sidebar-item')[2].trigger('click')
    await flush()
    expect(wrapper.find('.page-sidebar-demo2__content').attributes('style')).toContain('translateY(-200%)')
    expect(activeText(wrapper)).toEqual(['分类三'])
    const scrollTops = wrapper.findAll('.page-sidebar-demo2__category').map((category) => category.attributes('scroll-top'))
    expect(scrollTops).toEqual(new Array(7).fill('0'))
    expect(wrapper.findAll('.page-sidebar-demo2__category')[0].findAll('.wd-cell')).toHaveLength(24)
  })

  it('点击禁用分类不切换页面', async () => {
    const wrapper = mount(Demo2Page, { global: pageGlobal })
    await wrapper.findAll('.wd-sidebar-item')[6].trigger('click')
    await flush()
    expect(wrapper.find('.page-sidebar-demo2__content').attributes('style')).toContain('translateY(-100%)')
    expect(activeText(wrapper)).toEqual(['分类二'])
  })
})

it('review: returning after manual scroll measures from actual position', async () => {
  const wrapper = mount(Demo1Page, { global: pageGlobal })
  await flush()
  resolveMeasure([container, categories([0, 400, 800, 1200, 1600, 2000, 2400])])
  await flush()
  scroll(wrapper, '#page-sidebar-demo1-scroll', 600)
  await flush()
  pageHooks.show.forEach((callback) => callback())
  resolveMeasure([container, categories([-600, -200, 200, 600, 1000, 1400, 1800])])
  await flush()
  await wrapper.findAll('.wd-sidebar-item')[2].trigger('click')
  await flush()
  expect(scrollTopAttribute(wrapper, '#page-sidebar-demo1-scroll')).toBe('800')
})

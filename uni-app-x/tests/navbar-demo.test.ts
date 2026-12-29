import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import NavbarPage from '../pages/navbar/index.uvue'
import WdNavbar from '../uni_modules/wot-ui-x/components/wd-navbar/wd-navbar.vue'
import WdNavbarCapsule from '../uni_modules/wot-ui-x/components/wd-navbar-capsule/wd-navbar-capsule.vue'

vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => {},
  onHide: () => {},
  onResize: () => {}
}))

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub }
}

let navigateBack: ReturnType<typeof vi.fn>
let reLaunch: ReturnType<typeof vi.fn>

beforeEach(() => {
  navigateBack = vi.fn()
  reLaunch = vi.fn()
  vi.stubGlobal('uni', {
    navigateBack,
    reLaunch,
    getWindowInfo: () => ({ statusBarHeight: 20, windowWidth: 375, windowHeight: 760, screenWidth: 375, screenHeight: 812 })
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

function mountPage() {
  return mount(NavbarPage, { global: pageGlobal })
}

async function flush(rounds = 4) {
  for (let index = 0; index < rounds; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

/** 与 Toast 组件契约一致：进入/离场以 transition 的 opacity=1 判定可见。 */
function toastShown(wrapper: ReturnType<typeof mount>) {
  const transition = wrapper.find('.wd-transition')
  return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
}

describe('Navbar 正式 Demo 页面（jsdom 只验证结构与交互逻辑，不代表原生渲染与路由可达）', () => {
  it('保留旧版三个分组、七个示例与顺序', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(['组件类型', '组件状态', '内容形态'])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基础用法',
      '返回上级',
      '右侧按钮',
      '禁用按钮',
      '使用插槽',
      '胶囊样式',
      '带搜索栏'
    ])
    expect(wrapper.findAllComponents(WdNavbar)).toHaveLength(8)
  })

  it('页顶固定导航保留 fixed + placeholder + left-arrow + safeAreaInsetTop，并与内容为直接兄弟', () => {
    const wrapper = mountPage()
    const navbars = wrapper.findAllComponents(WdNavbar)
    const top = navbars[0]
    expect(top.props('fixed')).toBe(true)
    expect(top.props('placeholder')).toBe(true)
    expect(top.props('leftArrow')).toBe(true)
    expect(top.props('safeAreaInsetTop')).toBe(true)
    expect(top.props('title')).toBe('Navbar 导航条')

    const children = Array.from((wrapper.element as HTMLElement).children)
    expect(children[0].className).toContain('wd-navbar-root')
    expect(children[1].className).toContain('scroll-view-stub')
    expect(wrapper.find('.page-navbar__spacer').exists()).toBe(true)
  })

  it('左返回走 navigateBack；右侧按钮弹真实 Toast“按钮”', async () => {
    const wrapper = mountPage()
    const navbars = wrapper.findAllComponents(WdNavbar)
    await navbars[0].find('.wd-navbar__left').trigger('click')
    expect(navigateBack).toHaveBeenCalledTimes(1)

    expect(wrapper.find('.wd-toast__msg').exists()).toBe(false)
    await navbars[3].find('.wd-navbar__right').trigger('click')
    // App 的透明度随动画帧变化，单独刷新 Vue 微任务不会推进入场动画。
    await vi.waitFor(() => expect(toastShown(wrapper)).toBe(true))
    expect(wrapper.find('.wd-toast__msg').text()).toBe('按钮')
    expect(navigateBack).toHaveBeenCalledTimes(1)
  })

  it('禁用示例保持左右禁用且不绑定点击处理：点击不发事件、不改变反馈', async () => {
    const wrapper = mountPage()
    const disabled = wrapper.findAllComponents(WdNavbar)[4]
    expect(disabled.props('leftDisabled')).toBe(true)
    expect(disabled.props('rightDisabled')).toBe(true)
    await disabled.find('.wd-navbar__left').trigger('click')
    await disabled.find('.wd-navbar__right').trigger('click')
    await flush()
    expect(disabled.emitted('click-left')).toBeUndefined()
    expect(disabled.emitted('click-right')).toBeUndefined()
    expect(wrapper.find('.wd-toast__msg').exists()).toBe(false)
  })

  it('胶囊示例的 back 返回上页，back-home 回到真实 x 首页路由', async () => {
    const wrapper = mountPage()
    const capsule = wrapper.findAllComponents(WdNavbarCapsule)[0]
    await capsule.findAll('.wd-navbar-capsule__item')[0].trigger('click')
    expect(navigateBack).toHaveBeenCalledTimes(1)
    await capsule.findAll('.wd-navbar-capsule__item')[1].trigger('click')
    expect(reLaunch).toHaveBeenCalledWith({ url: '/pages/index/index' })
  })

  it('带搜索栏保留 title 插槽与 keyword 初值，接入正式 Search', async () => {
    const wrapper = mountPage()
    const searchNavbar = wrapper.findAllComponents(WdNavbar)[7]
    const input = searchNavbar.find('.wd-search__input')
    expect(input.exists()).toBe(true)
    expect(input.element.tagName).toBe('INPUT')
    expect((input.element as HTMLInputElement).placeholder).toBe('搜索')
    expect((input.element as HTMLInputElement).value).toBe('')
    // 正式组件接入与零 padding 局部主题。
    expect(wrapper.find('.wd-search').exists()).toBe(true)
    expect((wrapper.find('.wd-search').element as HTMLElement).style.padding).toBe('0px')

    await input.trigger('input', { detail: { value: '柚子' } })
    await flush()
    expect((searchNavbar.find('.wd-search__input').element as HTMLInputElement).value).toBe('柚子')
  })
})

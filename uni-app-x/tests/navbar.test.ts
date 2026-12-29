import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdNavbar from '../uni_modules/wot-ui-x/components/wd-navbar/wd-navbar.vue'
import WdNavbarCapsule from '../uni_modules/wot-ui-x/components/wd-navbar-capsule/wd-navbar-capsule.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { NavbarCapsuleRect, NavbarWindowInfo } from '../uni_modules/wot-ui-x/components/wd-navbar/device-info'

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

enableAutoUnmount(afterEach)

const light = resolveTheme()
const dark = resolveTheme('dark')

interface UniState {
  windowInfo: NavbarWindowInfo
  capsule: NavbarCapsuleRect | null
  mode: 'sync' | 'defer' | 'fail'
  defaultHeight: number
  leftWidth: number
  rightWidth: number
  barWidth?: number
  heightsByOrder: number[]
  selectorOrder: Map<string, number>
  selectors: string[]
  deferCallbacks: ((value: unknown) => void)[]
  queryCount: number
  resizeHandler: (() => void) | undefined
  offResize: ReturnType<typeof vi.fn>
  navigateBack: ReturnType<typeof vi.fn>
  reLaunch: ReturnType<typeof vi.fn>
}

let state: UniState

function resetState() {
  state = {
    windowInfo: { statusBarHeight: 20, safeAreaTop: 44, windowWidth: 375, windowHeight: 700, screenWidth: 375, screenHeight: 812 },
    capsule: null,
    mode: 'sync',
    defaultHeight: 44,
    leftWidth: 48,
    rightWidth: 52,
    barWidth: undefined,
    heightsByOrder: [],
    selectorOrder: new Map(),
    selectors: [],
    deferCallbacks: [],
    queryCount: 0,
    resizeHandler: undefined,
    offResize: vi.fn(),
    navigateBack: vi.fn(),
    reLaunch: vi.fn()
  }
  vi.stubGlobal('uni', {
    getWindowInfo: () => state.windowInfo,
    getMenuButtonBoundingClientRect: () => state.capsule,
    createSelectorQuery() {
      let selector = ''
      const query = {
        in: () => query,
        select(value: string) {
          selector = value
          state.selectors.push(value)
          if (!state.selectorOrder.has(value)) state.selectorOrder.set(value, state.selectorOrder.size)
          return { boundingClientRect: () => query }
        },
        exec(callback: (value: unknown) => void) {
          state.queryCount += 1
          const order = state.selectorOrder.get(selector) ?? 0
          const height = state.heightsByOrder[order] ?? state.defaultHeight
          const width = selector.endsWith('-left')
            ? state.leftWidth
            : selector.endsWith('-right')
            ? state.rightWidth
            : state.barWidth ?? state.windowInfo.windowWidth
          const payload = [height > 0 ? { left: 0, top: 0, width, height } : { left: 0, top: 0, width: 0, height: 0 }]
          if (state.mode === 'defer') {
            state.deferCallbacks.push(() => callback(payload))
            return
          }
          callback(state.mode === 'fail' ? null : payload)
        }
      }
      return query
    },
    onWindowResize: (handler: () => void) => {
      state.resizeHandler = handler
    },
    offWindowResize: state.offResize,
    navigateBack: state.navigateBack,
    reLaunch: state.reLaunch
  })
}

/** 组件在 nextTick 里排队测量，结果再经过一次 Promise，多轮刷新后取稳定 DOM。 */
async function flush(rounds = 8) {
  for (let index = 0; index < rounds; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function rootHeight(wrapper: ReturnType<typeof mount>) {
  return (wrapper.element as HTMLElement).style.height
}

function barOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-navbar')
}

/**
 * 依据当前内联样式推导居中标题盒子的水平区间 [left, right]（px）。
 * 注意：这是基于 CSS style 的几何边界推导，不等同于真实宿主字体排版或 DOM 实际测量。
 */
function resolveTitleBounds(wrapper: ReturnType<typeof mount>, barWidth: number): [number, number] {
  const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
  const baseWidth = title.width.endsWith('%') ? (barWidth * Number.parseFloat(title.width)) / 100 : Number.parseFloat(title.width || '0')
  const maxWidth = title.maxWidth ? Number.parseFloat(title.maxWidth) : Number.POSITIVE_INFINITY
  const effectiveWidth = Math.max(0, Math.min(baseWidth, maxWidth))
  const left = (barWidth - effectiveWidth) / 2
  return [left, left + effectiveWidth]
}

/**
 * 依据当前内联样式计算标题盒子在导航栏中的水平中心坐标。
 * 流式模式下标题位于左右占位之间（受单侧 padding-right 挤压）；
 * 绝对定位居中模式下标题相对整个内容区居中。
 */
function resolveTitleCenter(wrapper: ReturnType<typeof mount>, barWidth: number, leftWidth: number, rightWidth: number, hasRight: boolean) {
  const content = wrapper.get<HTMLElement>('.wd-navbar__content').element.style
  const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
  const paddingRight = Number.parseFloat(content.paddingRight || '0')
  const isFlow = title.flexGrow === '1'
  if (isFlow) {
    const start = leftWidth
    const end = barWidth - paddingRight - (hasRight ? rightWidth : 0)
    return (start + end) / 2
  }
  return (barWidth - paddingRight) / 2
}

beforeEach(() => {
  resetState()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  document.body.innerHTML = ''
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Navbar 渲染、插槽优先级与事件', () => {
  it('默认只渲染标题，左块存在但为空，右块在没有文字/插槽时不渲染', () => {
    const wrapper = mount(WdNavbar, { props: { title: '标题' } })
    expect(wrapper.classes()).toContain('wd-navbar-root')
    expect(wrapper.find('.wd-navbar').exists()).toBe(true)
    expect(wrapper.find('.wd-navbar__title-text').text()).toBe('标题')
    expect(wrapper.find('.wd-navbar__left').exists()).toBe(true)
    expect(wrapper.find('.wd-navbar__left').text()).toBe('')
    expect(wrapper.find('.wd-navbar__right').exists()).toBe(false)
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
  })

  it('leftArrow / leftText 渲染默认左侧，图标尺寸与颜色来自 navbar 令牌', () => {
    const wrapper = mount(WdNavbar, { props: { title: '标题', leftArrow: true, leftText: '返回' } })
    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('name')).toBe('left')
    expect(icon.props('size')).toBe(light['n-24'])
    expect(icon.props('color')).toBe(light['text-main'])
    expect(wrapper.find('.wd-navbar__left .wd-navbar__text').text()).toBe('返回')
  })

  it('左/右点击各发一次无载荷事件；禁用后不发事件', async () => {
    const wrapper = mount(WdNavbar, { props: { title: '标题', leftArrow: true, leftText: '返回', rightText: '按钮' } })
    await wrapper.find('.wd-navbar__left').trigger('click')
    await wrapper.find('.wd-navbar__right').trigger('click')
    expect(wrapper.emitted('click-left')).toEqual([[]])
    expect(wrapper.emitted('click-right')).toEqual([[]])

    await wrapper.setProps({ leftDisabled: true, rightDisabled: true })
    const leftStyle = (wrapper.find('.wd-navbar__left').element as HTMLElement).style.opacity
    expect(leftStyle).toBe('0.4')
    await wrapper.find('.wd-navbar__left').trigger('click')
    await wrapper.find('.wd-navbar__right').trigger('click')
    expect(wrapper.emitted('click-left')).toEqual([[]])
    expect(wrapper.emitted('click-right')).toEqual([[]])
  })

  it('capsule 优先于 left；left 插槽替换箭头+文字；title/right 插槽分别优先于属性', () => {
    const capsule = mount(WdNavbar, {
      props: { title: '标题', leftArrow: true, leftText: '返回' },
      slots: { capsule: () => h('text', '胶囊') }
    })
    expect(capsule.find('.wd-navbar__capsule').exists()).toBe(true)
    expect(capsule.find('.wd-navbar__left').exists()).toBe(false)

    const left = mount(WdNavbar, {
      props: { title: '标题', leftArrow: true, leftText: '返回', rightText: '按钮' },
      slots: { left: () => h('text', '插槽左侧'), title: () => h('text', '插槽标题'), right: () => h('text', '插槽右侧') }
    })
    expect(left.find('.wd-navbar__left').text()).toBe('插槽左侧')
    expect(left.find('.wd-navbar__left').findComponent(WdIcon).exists()).toBe(false)
    expect(left.find('.wd-navbar__title').text()).toBe('插槽标题')
    expect(left.text()).not.toContain('插槽标题标题')
    expect(left.find('.wd-navbar__right').text()).toBe('插槽右侧')
    expect(left.text()).not.toContain('按钮')
  })

  it('固定带胶囊的标题插槽参与弹性布局；移除插槽或退出固定后回到原样式', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    const show = ref(true)
    const fixed = ref(true)
    const Host = defineComponent({
      setup: () => () =>
        h(
          WdNavbar,
          { fixed: fixed.value, title: '普通标题', rightText: '设置' },
          show.value ? { title: () => h('input', { 'aria-label': '搜索' }) } : undefined
        )
    })
    const wrapper = mount(Host)
    const style = (cls: string) => (wrapper.find('.wd-navbar__' + cls).element as HTMLElement).style
    await flush()
    expect(style('content').paddingRight).toBe('102px')
    expect(style('title').flexGrow).toBe('1')
    expect(style('right').position).toBe('')
    fixed.value = false
    await flush()
    expect(style('content').paddingRight).toBe('')
    expect(style('title').width).toBe('60%')
    fixed.value = true
    await flush()
    show.value = false
    await flush()
    expect(style('content').paddingRight).toBe('')
    expect(style('right').right).toBe('102px')
    expect(wrapper.find('.wd-navbar__title-text').text()).toBe('普通标题')
  })

  it('leftDisabled 不屏蔽 capsule 自己的 back 事件', async () => {
    const wrapper = mount(WdNavbar, {
      props: { title: '标题', leftDisabled: true },
      slots: { capsule: () => h(WdNavbarCapsule) }
    })
    const capsule = wrapper.findComponent(WdNavbarCapsule)
    await wrapper.find('.wd-navbar-capsule__item').trigger('click')
    expect(capsule.emitted('back')).toEqual([[]])
    expect(wrapper.emitted('click-left')).toBeUndefined()
  })

  it('组件只发事件，不调用导航 API', async () => {
    const wrapper = mount(WdNavbar, { props: { title: '标题', leftArrow: true, leftText: '返回', rightText: '按钮' } })
    await wrapper.find('.wd-navbar__left').trigger('click')
    await wrapper.find('.wd-navbar__right').trigger('click')
    expect(state.navigateBack).not.toHaveBeenCalled()
    expect(state.reLaunch).not.toHaveBeenCalled()
  })

  it('customClass 应用到条形节点，customStyle 最后追加', () => {
    const wrapper = mount(WdNavbar, { props: { customClass: 'my-navbar', customStyle: 'background-color:#123456;' } })
    expect(wrapper.find('.wd-navbar').classes()).toContain('my-navbar')
    expect((wrapper.find('.wd-navbar').element as HTMLElement).style.backgroundColor).toBe('rgb(18, 52, 86)')
  })
})

describe('Navbar 安全区、固定占位与重测', () => {
  it('fixed + placeholder 先按主题高度占位，测量后改用实际高度；关闭任一属性移除旧高度', async () => {
    state.defaultHeight = 68
    const wrapper = mount(WdNavbar, { props: { title: '标题', fixed: true, placeholder: true } })
    await flush()
    expect(rootHeight(wrapper)).toBe('68px')
    expect((barOf(wrapper).element as HTMLElement).style.position).toBe('fixed')
    expect((barOf(wrapper).element as HTMLElement).style.height).toBe('44px')

    await wrapper.setProps({ placeholder: false })
    await flush()
    expect(rootHeight(wrapper)).toBe('')
    expect((barOf(wrapper).element as HTMLElement).style.position).toBe('fixed')

    state.defaultHeight = 72
    await wrapper.setProps({ placeholder: true })
    await flush()
    expect(rootHeight(wrapper)).toBe('72px')

    await wrapper.setProps({ fixed: false })
    await flush()
    expect((barOf(wrapper).element as HTMLElement).style.position).toBe('relative')
    expect(rootHeight(wrapper)).toBe('')
    expect((wrapper.element as HTMLElement).style.zIndex).toBe('')
  })

  it('safeAreaInsetTop 只计一次状态栏；无胶囊时导航高度回退主题 44px', async () => {
    state.capsule = null
    const plain = mount(WdNavbar, { props: { title: '标题', safeAreaInsetTop: true } })
    expect((barOf(plain).element as HTMLElement).style.height).toBe('64px')
    expect((plain.find('.wd-navbar__status').element as HTMLElement).style.height).toBe('20px')

    const withoutInset = mount(WdNavbar, { props: { title: '标题' } })
    expect((barOf(withoutInset).element as HTMLElement).style.height).toBe('44px')
    expect(withoutInset.find('.wd-navbar__status').exists()).toBe(false)
  })

  it('fixed 标题在整栏居中，宽度同时避开右侧胶囊和按钮', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    const wrapper = mount(WdNavbar, { props: { title: '较长的导航栏标题', rightText: '设置', fixed: true } })
    await flush()
    const content = (wrapper.find('.wd-navbar__content').element as HTMLElement).style
    const title = (wrapper.find('.wd-navbar__title').element as HTMLElement).style
    const right = (wrapper.find('.wd-navbar__right').element as HTMLElement).style
    // 高度仍是 32 + (24 - 20) * 2；按钮仍避让 375 - 281 + 8。
    expect((barOf(wrapper).element as HTMLElement).style.height).toBe('40px')
    expect(right.right).toBe('102px')
    expect(content.paddingRight).toBe('')
    expect(content.justifyContent).toBe('center')
    expect(title.width).toBe('60%')
    expect(title.maxWidth).toBe('67px') // 375 - 2 * (102 + 52)
    expect(title.overflow).toBe('hidden')

    await wrapper.setProps({ rightText: '' })
    await flush()
    expect(title.maxWidth).toBe('171px') // 移除按钮仍避让系统胶囊。
    await wrapper.setProps({ fixed: false, rightText: '设置' })
    await flush()
    expect((wrapper.find('.wd-navbar__right').element as HTMLElement).style.right).toBe('0px')
    expect(title.maxWidth).toBe('')
  })

  it('纯文本标题首帧即按整栏居中且不压胶囊；测量失败时退回流式避让，重测成功后恢复', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.mode = 'fail'
    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '长标题', rightText: '设置' } })
    const content = wrapper.get<HTMLElement>('.wd-navbar__content').element.style
    const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
    const right = wrapper.get<HTMLElement>('.wd-navbar__right').element.style
    expect(content.paddingRight).toBe('')
    expect(right.position).toBe('absolute')
    expect(right.right).toBe('102px')
    expect(title.flexGrow).toBe('')
    // 默认 navbarLeftPadding = 0px 12px (24), navbarDescFontSize = 16px, '设置' = 32px => right 估算 56px; 375 - 2 * (102 + 56) = 59px
    expect(title.maxWidth).toBe('59px')
    expect(title.overflow).toBe('hidden')
    await flush()
    expect(content.paddingRight).toBe('102px')
    expect(right.position).toBe('')
    expect(title.flexGrow).toBe('1')
    expect(title.minWidth).toBe('0px')
    state.mode = 'sync'
    state.resizeHandler?.()
    await flush()
    expect(content.paddingRight).toBe('')
    expect(title.flexGrow).toBe('')
    expect(title.maxWidth).toBe('67px')
    expect(right.right).toBe('102px')
  })

  it.each([
    {
      name: '微信常见胶囊（无右侧按钮）',
      windowWidth: 375,
      capsule: { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 },
      capsuleInset: 102,
      rightText: '',
      expectedPendingMax: '171px',
      expectedMeasuredMax: '171px'
    },
    {
      name: '微信常见胶囊（有右侧按钮）',
      windowWidth: 375,
      capsule: { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 },
      capsuleInset: 102,
      rightText: '设置',
      expectedPendingMax: '59px',
      expectedMeasuredMax: '67px'
    },
    {
      name: '支付宝常见胶囊（104px 避让）',
      windowWidth: 375,
      capsule: { width: 87, height: 32, left: 279, right: 366, top: 24, bottom: 56 },
      capsuleInset: 104,
      rightText: '',
      expectedPendingMax: '167px',
      expectedMeasuredMax: '167px'
    },
    {
      name: '大胶囊避让（229px）',
      windowWidth: 600,
      capsule: { width: 87, height: 32, left: 379, right: 466, top: 24, bottom: 56 },
      capsuleInset: 229,
      rightText: '',
      expectedPendingMax: '142px',
      expectedMeasuredMax: '142px'
    }
  ])(
    '$name：纯文本标题首帧与测量后中心一致且侧栏层级高于标题',
    async ({ windowWidth, capsule, capsuleInset, rightText, expectedPendingMax, expectedMeasuredMax }) => {
      state.windowInfo = { ...state.windowInfo, windowWidth }
      state.capsule = capsule
      state.mode = 'defer'
      const wrapper = mount(WdNavbar, { props: { fixed: true, title: '纯文本标题', leftArrow: true, rightText } })
      const content = wrapper.get<HTMLElement>('.wd-navbar__content').element.style
      const left = wrapper.get<HTMLElement>('.wd-navbar__left').element.style
      const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
      const hasRight = !!rightText
      const firstCenter = resolveTitleCenter(wrapper, windowWidth, state.leftWidth, state.rightWidth, hasRight)
      expect(content.paddingRight).toBe('')
      expect(content.justifyContent).toBe('center')
      expect(left.position).toBe('absolute')
      expect(left.left).toBe('0px')
      expect(left.zIndex).toBe('1')
      if (hasRight) {
        const right = wrapper.get<HTMLElement>('.wd-navbar__right').element.style
        expect(right.position).toBe('absolute')
        expect(right.right).toBe(`${capsuleInset}px`)
        expect(right.zIndex).toBe('1')
      }
      expect(title.flexGrow).toBe('')
      expect(title.width).toBe('60%')
      expect(title.maxWidth).toBe(expectedPendingMax)
      expect(title.overflow).toBe('hidden')
      expect(firstCenter).toBe(windowWidth / 2)

      await flush(2)
      expect(state.deferCallbacks.length).toBeGreaterThan(0)
      state.deferCallbacks.forEach((callback) => callback(null))
      await flush()
      const afterCenter = resolveTitleCenter(wrapper, windowWidth, state.leftWidth, state.rightWidth, hasRight)
      expect(content.paddingRight).toBe('')
      expect(title.flexGrow).toBe('')
      expect(title.maxWidth).toBe(expectedMeasuredMax)
      expect(afterCenter).toBe(firstCenter)
    }
  )

  it('宽 leftText 首帧居中限宽避开左侧文案，且 pending/resolve/fail/retry 时序正确', async () => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 375 }
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.leftWidth = 150
    state.mode = 'defer'

    // 8 CJK * 16 + 24 padding = 152px => 375 - 2 * 152 = 71px
    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '非常长的纯文本居中标题', leftText: '返回上一页并继续' } })
    const content = wrapper.get<HTMLElement>('.wd-navbar__content').element.style
    const left = wrapper.get<HTMLElement>('.wd-navbar__left').element.style
    const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
    expect(content.paddingRight).toBe('')
    expect(title.flexGrow).toBe('')
    expect(left.position).toBe('absolute')
    expect(left.zIndex).toBe('1')
    expect(title.maxWidth).toBe('71px')
    expect(resolveTitleCenter(wrapper, 375, state.leftWidth, state.rightWidth, false)).toBe(187.5)
    const [pendingLeft, pendingRight] = resolveTitleBounds(wrapper, 375)
    expect(pendingLeft).toBeGreaterThanOrEqual(152)
    expect(pendingRight).toBeLessThanOrEqual(375 - 102)

    // resolve: 使用真实测量 leftWidth = 150px => 375 - 2 * 150 = 75px
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(title.maxWidth).toBe('75px')
    expect(resolveTitleCenter(wrapper, 375, state.leftWidth, state.rightWidth, false)).toBe(187.5)

    // fail: 退回流式避让，防止测量失败时持续遮挡
    state.mode = 'fail'
    state.resizeHandler?.()
    await flush()
    expect(content.paddingRight).toBe('102px')
    expect(title.flexGrow).toBe('1')
    expect(title.minWidth).toBe('0px')
    expect(left.position).toBe('')

    // retry: 恢复整栏居中并使用实测宽度
    state.mode = 'sync'
    state.resizeHandler?.()
    await flush()
    expect(content.paddingRight).toBe('')
    expect(title.flexGrow).toBe('')
    expect(title.maxWidth).toBe('75px')
    expect(left.position).toBe('absolute')
    expect(left.zIndex).toBe('1')

    // 带箭头 + 宽文案: 24 + 24 + 7 * 16 = 160px => 375 - 2 * 160 = 55px
    state.mode = 'defer'
    const withArrow = mount(WdNavbar, { props: { fixed: true, title: '非常长的纯文本居中标题', leftArrow: true, leftText: '返回上一页设置' } })
    const arrowTitle = withArrow.get<HTMLElement>('.wd-navbar__title').element.style
    expect(arrowTitle.maxWidth).toBe('55px')
    expect(resolveTitleBounds(withArrow, 375)[0]).toBeGreaterThanOrEqual(160)
  })

  it('超宽 leftText/rightText 首帧限宽 0px，短返回文案不过度收紧', () => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 375 }
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.mode = 'defer'

    // 12 CJK * 16 + 24 = 216px => max(0, 375 - 432) = 0px
    const ultraWideLeft = mount(WdNavbar, { props: { fixed: true, title: '标题', leftText: '这是一段很长的左侧返回文案' } })
    expect(ultraWideLeft.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('0px')

    // 5 CJK * 16 + 24 = 104px, 104 + 102 = 206px => max(0, 375 - 412) = 0px
    const ultraWideRight = mount(WdNavbar, { props: { fixed: true, title: '标题', rightText: '保存并提交' } })
    expect(ultraWideRight.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('0px')

    // 短返回按钮: 24 + 24 + 2 * 16 = 80px <= 102px => 仍为 171px
    const shortLeft = mount(WdNavbar, { props: { fixed: true, title: '标题', leftArrow: true, leftText: '返回' } })
    expect(shortLeft.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('171px')
  })

  it('宽 ASCII 字形与中英混排首帧保守估算；常规英文不过度收紧并响应令牌覆盖', () => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 375 }
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.mode = 'defer'

    // rightText 'WWWW': 24 + 4 * 16 = 88px; 88 + 102 = 190px => max(0, 375 - 380) = 0px
    const wideRightW = mount(WdNavbar, { props: { fixed: true, title: '标题', rightText: 'WWWW' } })
    expect(wideRightW.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('')
    expect(wideRightW.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('')
    expect(wideRightW.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('0px')

    // rightText '@@@@': 24 + 4 * 16 = 88px => 0px
    const wideRightAt = mount(WdNavbar, { props: { fixed: true, title: '标题', rightText: '@@@@' } })
    expect(wideRightAt.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('0px')

    // leftText 'WWWWWWWW': 24 + 8 * 16 = 152px => 375 - 2 * 152 = 71px
    const wideLeftW = mount(WdNavbar, { props: { fixed: true, title: '标题', leftText: 'WWWWWWWW' } })
    expect(wideLeftW.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('71px')
    expect(resolveTitleCenter(wideLeftW, 375, state.leftWidth, state.rightWidth, false)).toBe(187.5)

    // leftText '返回W@设置': 24 + 6 * 16 = 120px => 375 - 2 * 120 = 135px
    const mixedLeft = mount(WdNavbar, { props: { fixed: true, title: '标题', leftText: '返回W@设置' } })
    expect(mixedLeft.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('135px')
    expect(resolveTitleCenter(mixedLeft, 375, state.leftWidth, state.rightWidth, false)).toBe(187.5)

    // 常规英文 'Back' + 箭头: 24 + 24 + ceil((0.75 + 3 * 0.65) * 16) = 92px <= 102px => 仍为 171px
    const normalEn = mount(WdNavbar, { props: { fixed: true, title: '标题', leftArrow: true, leftText: 'Back' } })
    expect(normalEn.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('171px')
    expect(resolveTitleCenter(normalEn, 375, state.leftWidth, state.rightWidth, false)).toBe(187.5)

    // 覆盖 navbarLeftPadding='0px 24px'(48) 与 navbarDescFontSize='18px', '返回上一页'(5 CJK => 90) => 138px => 375 - 276 = 99px
    const themedWrap = mount(WdConfigProvider, {
      props: { themeVars: { navbarLeftPadding: '0px 24px', navbarDescFontSize: '18px' } },
      slots: { default: () => h(WdNavbar, { fixed: true, title: '主题标题', leftText: '返回上一页' }) }
    })
    expect(themedWrap.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('99px')
  })

  it('未知宽度的自定义 side 插槽首帧保守退回流式避让，测量后整栏居中，失败回退与重试恢复', async () => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 375 }
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.rightWidth = 42
    state.mode = 'defer'

    // right 插槽（18px 图标 + 24px padding = 42px）：pending 阶段不猜固定宽度，走安全流式避让
    const rightWrap = mount(WdNavbar, {
      props: { fixed: true, title: '右侧插槽标题' },
      slots: { right: () => h('view', { style: 'width:18px;height:18px;' }) },
      global: { stubs: { 'scroll-view': true } }
    })
    const rightContent = rightWrap.get<HTMLElement>('.wd-navbar__content').element.style
    const rightTitle = rightWrap.get<HTMLElement>('.wd-navbar__title').element.style
    const rightSide = rightWrap.get<HTMLElement>('.wd-navbar__right').element.style
    expect(rightContent.paddingRight).toBe('102px')
    expect(rightTitle.flexGrow).toBe('1')
    expect(rightTitle.minWidth).toBe('0px')
    expect(rightSide.position).toBe('')

    // resolve: 375 - 2 * (102 + 42) = 87px
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(rightContent.paddingRight).toBe('')
    expect(rightTitle.flexGrow).toBe('')
    expect(rightTitle.maxWidth).toBe('87px')
    expect(rightSide.position).toBe('absolute')
    expect(rightSide.right).toBe('102px')
    expect(rightSide.zIndex).toBe('1')

    // fail: 回退流式避让
    state.mode = 'fail'
    state.resizeHandler?.()
    await flush()
    expect(rightContent.paddingRight).toBe('102px')
    expect(rightTitle.flexGrow).toBe('1')
    expect(rightSide.position).toBe('')

    // retry: 恢复整栏居中
    state.mode = 'sync'
    state.resizeHandler?.()
    await flush()
    expect(rightContent.paddingRight).toBe('')
    expect(rightTitle.flexGrow).toBe('')
    expect(rightTitle.maxWidth).toBe('87px')
    expect(rightSide.right).toBe('102px')

    // left 插槽：pending 流式避让，resolve 后 375 - 2 * 150 = 75px
    state.deferCallbacks = []
    state.leftWidth = 150
    state.mode = 'defer'
    const leftWrap = mount(WdNavbar, {
      props: { fixed: true, title: '左侧插槽标题' },
      slots: { left: () => h('view', { style: 'width:126px;height:18px;' }) },
      global: { stubs: { 'scroll-view': true } }
    })
    expect(leftWrap.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('102px')
    expect(leftWrap.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('1')
    expect(leftWrap.get<HTMLElement>('.wd-navbar__left').element.style.position).toBe('')
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(leftWrap.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('')
    expect(leftWrap.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('75px')

    // capsule 插槽：pending 流式避让，resolve 后 375 - 2 * 112 = 151px
    state.deferCallbacks = []
    state.leftWidth = 112
    state.mode = 'defer'
    const capsuleWrap = mount(WdNavbar, {
      props: { fixed: true, title: '胶囊标题' },
      slots: { capsule: () => h(WdNavbarCapsule) },
      global: { stubs: { 'scroll-view': true } }
    })
    expect(capsuleWrap.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('102px')
    expect(capsuleWrap.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('1')
    expect(capsuleWrap.get<HTMLElement>('.wd-navbar__capsule').element.style.position).toBe('')
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(capsuleWrap.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('')
    expect(capsuleWrap.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('151px')
  })

  it('customStyle 固定 width:300px 时 pending 阶段保守退回流式避让，实测后按 300px 整栏居中且侧栏可点击', async () => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 375 }
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.barWidth = 300
    state.leftWidth = 152
    state.mode = 'defer'

    // PRRT_kwDOQ6Qz287JjITi 复现场景：窗口 375px、栏宽 300px、宽 leftText 约 152px
    const wideLeftWrap = mount(WdNavbar, {
      props: { fixed: true, title: '非常长的纯文本居中标题', leftText: '返回上一页并继续', customStyle: 'width:300px;' }
    })
    const wideContent = wideLeftWrap.get<HTMLElement>('.wd-navbar__content').element.style
    const wideTitle = wideLeftWrap.get<HTMLElement>('.wd-navbar__title').element.style
    const wideLeft = wideLeftWrap.get<HTMLElement>('.wd-navbar__left').element.style
    expect(wideContent.paddingRight).toBe('102px')
    expect(wideTitle.flexGrow).toBe('1')
    expect(wideTitle.minWidth).toBe('0px')
    expect(wideLeft.position).toBe('')

    // resolve: bar=300, left=152, capsuleInset=102 => max(0, 300 - 2 * 152) = 0px
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(wideContent.paddingRight).toBe('')
    expect(wideTitle.flexGrow).toBe('')
    expect(wideTitle.maxWidth).toBe('0px')
    expect(wideLeft.position).toBe('absolute')
    expect(wideLeft.zIndex).toBe('1')

    // 常规 leftArrow + customStyle width:300px：pending 流式避让，resolve 后 300 - 2 * 102 = 96px 且左侧点击正常
    state.deferCallbacks = []
    state.leftWidth = 48
    state.mode = 'defer'
    const arrowWrap = mount(WdNavbar, {
      props: { fixed: true, title: '窄栏标题', leftArrow: true, customStyle: 'width:300px;' }
    })
    expect(arrowWrap.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('102px')
    expect(arrowWrap.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('1')
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(arrowWrap.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('')
    expect(arrowWrap.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('96px')
    expect(arrowWrap.get<HTMLElement>('.wd-navbar__left').element.style.zIndex).toBe('1')
    await arrowWrap.find('.wd-navbar__left').trigger('click')
    expect(arrowWrap.emitted('click-left')).toEqual([[]])
  })

  it.each([
    { name: '百分比宽度 customStyle', props: { customStyle: 'width:80%;' } },
    { name: 'CSS 变量宽度 customStyle', props: { customStyle: 'width:var(--bar-w);' } },
    { name: 'max-width customStyle', props: { customStyle: 'max-width:300px;' } },
    { name: '非空 customClass', props: { customClass: 'narrow-navbar' } }
  ])('$name 在测量前保守退回流式避让，测量后整栏居中', async ({ props }) => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 375 }
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.barWidth = 300
    state.leftWidth = 48
    state.mode = 'defer'

    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '标题', leftArrow: true, ...props } })
    expect(wrapper.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('102px')
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('1')
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(wrapper.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('')
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('')
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('96px')
  })

  it('默认全宽纯属性导航首帧即居中；运行时动态设置 customStyle 会重测并先退回流式避让', async () => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 375 }
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.barWidth = 375
    state.leftWidth = 48
    state.mode = 'sync'

    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '标题', leftArrow: true, customStyle: '', customClass: '' } })
    expect(wrapper.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('')
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('')
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('171px')
    expect(wrapper.get<HTMLElement>('.wd-navbar__left').element.style.zIndex).toBe('1')
    await flush()
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('171px')

    state.mode = 'defer'
    state.deferCallbacks = []
    state.barWidth = 300
    await wrapper.setProps({ customStyle: 'width:300px;' })
    expect(wrapper.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('102px')
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.flexGrow).toBe('1')
    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(wrapper.get<HTMLElement>('.wd-navbar__content').element.style.paddingRight).toBe('')
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('96px')
  })

  it('窄屏（2 * capsuleInset > windowWidth）首帧标题限宽为 0px 不遮挡胶囊', async () => {
    state.windowInfo = { ...state.windowInfo, windowWidth: 320 }
    state.capsule = { width: 87, height: 32, left: 158, right: 245, top: 24, bottom: 56 }
    state.mode = 'defer'
    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '很长的标题', leftArrow: true } })
    const content = wrapper.get<HTMLElement>('.wd-navbar__content').element.style
    const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
    expect(content.paddingRight).toBe('')
    expect(title.maxWidth).toBe('0px')
    expect(title.overflow).toBe('hidden')
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
  })

  it('窗口宽度变化重测期间不退回偏左流式布局，重测完成后中心保持一致', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '标题', leftArrow: true, rightText: '设置' } })
    const content = wrapper.get<HTMLElement>('.wd-navbar__content').element.style
    const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
    await flush()
    expect(title.maxWidth).toBe('67px')

    state.mode = 'defer'
    state.deferCallbacks = []
    state.windowInfo = { ...state.windowInfo, windowWidth: 400 }
    state.capsule = { width: 87, height: 32, left: 306, right: 393, top: 24, bottom: 56 }
    state.resizeHandler?.()
    await nextTick()
    expect(content.paddingRight).toBe('')
    expect(title.flexGrow).toBe('')
    // 400 - 2 * (102 + 56) = 84px
    expect(title.maxWidth).toBe('84px')
    expect(resolveTitleCenter(wrapper, 400, state.leftWidth, state.rightWidth, true)).toBe(200)

    await flush(2)
    state.deferCallbacks.forEach((callback) => callback(null))
    await flush()
    expect(title.maxWidth).toBe('92px') // 400 - 2 * (102 + 52)
    expect(resolveTitleCenter(wrapper, 400, state.leftWidth, state.rightWidth, true)).toBe(200)
  })

  it('自定义 title 插槽（如搜索框）在首帧仍保持流式布局（#242 契约）', () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.mode = 'defer'
    const wrapper = mount(WdNavbar, {
      props: { fixed: true, title: '普通标题', rightText: '设置' },
      slots: { title: () => h('input', { 'aria-label': '搜索' }) }
    })
    const content = wrapper.get<HTMLElement>('.wd-navbar__content').element.style
    const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
    const right = wrapper.get<HTMLElement>('.wd-navbar__right').element.style
    expect(content.paddingRight).toBe('102px')
    expect(title.flexGrow).toBe('1')
    expect(title.minWidth).toBe('0px')
    expect(right.position).toBe('')
  })

  const sensorGlobal = { stubs: { 'scroll-view': true } }

  it('侧栏收起到零宽后清除旧宽度，零高度仍视为查询失败', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    state.leftWidth = 200
    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '标题' }, slots: { left: () => h('view') }, global: sensorGlobal })
    const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
    await flush()
    expect(title.maxWidth).toBe('0px')
    state.leftWidth = 0
    state.resizeHandler?.()
    await flush()
    expect(title.maxWidth).toBe('171px')
    state.defaultHeight = 0
    state.resizeHandler?.()
    await flush()
    expect(title.flexGrow).toBe('1')
  })

  it.runIf(['mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || ''))('小程序侧栏宽度变化后重测并忽略传感器复位事件', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    const wrapper = mount(WdNavbar, {
      props: { fixed: true, title: '标题' },
      slots: { right: () => h('view') },
      global: sensorGlobal
    })
    await flush()
    const sensors = wrapper.findAll('.wd-navbar-side-sensor__track')
    expect(sensors).toHaveLength(2)
    const scroll = async (index: number, scrollLeft: number) => {
      sensors[index].element.dispatchEvent(new CustomEvent('scroll', { detail: { scrollLeft } }))
      await flush()
    }
    const count = state.queryCount
    await scroll(0, 100000 - 52)
    expect(state.queryCount).toBe(count)
    state.rightWidth = 80
    await scroll(0, 100000 - 80)
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('11px')
    state.rightWidth = 52
    await scroll(1, 52 * 1.5)
    expect(wrapper.get<HTMLElement>('.wd-navbar__title').element.style.maxWidth).toBe('67px')
  })

  it('右侧插槽独立变宽和收窄时重新测量，卸载后停止观察', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    const callbacks = new Map<Element, () => void>()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private notify: () => void) {}
        observe(element: Element) {
          callbacks.set(element, this.notify)
        }
        disconnect() {
          for (const [element, notify] of callbacks) if (notify === this.notify) callbacks.delete(element)
        }
      }
    )
    const wrapper = mount(WdNavbar, { props: { fixed: true, title: '标题' }, slots: { right: () => h('view') }, global: sensorGlobal })
    const title = wrapper.get<HTMLElement>('.wd-navbar__title').element.style
    await flush()
    const notify = callbacks.get(wrapper.get('.wd-navbar__right').element)
    expect(notify).toBeDefined()
    for (const [width, limit] of [
      [80, '11px'],
      [52, '67px']
    ] as const) {
      state.rightWidth = width
      notify!()
      await flush()
      expect(title.maxWidth).toBe(limit)
    }
    wrapper.unmount()
    expect(callbacks.size).toBe(0)
  })

  it('旋转后重测并以较宽的左侧区域限制标题，不挪动右侧按钮', async () => {
    state.capsule = { width: 87, height: 32, left: 281, right: 368, top: 24, bottom: 56 }
    const wrapper = mount(WdNavbar, {
      props: { title: '标题', fixed: true, rightText: '设置' },
      slots: { left: () => h('text', '左侧自定义内容') },
      global: sensorGlobal
    })
    await flush()
    state.windowInfo.windowWidth = 400
    state.leftWidth = 168
    state.capsule = { width: 87, height: 32, left: 306, right: 393, top: 24, bottom: 56 }
    state.resizeHandler?.()
    await flush()
    expect((wrapper.find('.wd-navbar__title').element as HTMLElement).style.maxWidth).toBe('64px')
    expect((wrapper.find('.wd-navbar__right').element as HTMLElement).style.right).toBe('102px')
  })

  it('主题覆盖 n-44 / text-main 后高度与标题色同步，深色主题换背景色', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { n44: '52px', textMain: '#123456' } },
      slots: { default: () => h(WdNavbar, { title: '标题' }) }
    })
    const bar = wrapper.find('.wd-navbar')
    expect((bar.element as HTMLElement).style.height).toBe('52px')
    expect((wrapper.find('.wd-navbar__title-text').element as HTMLElement).style.color).toBe('rgb(18, 52, 86)')

    const darkWrapper = mount(WdConfigProvider, { props: { theme: 'dark' }, slots: { default: () => h(WdNavbar, { title: '标题' }) } })
    // jsdom 把 #000000FF 归一化为 rgb(0, 0, 0)。
    const darkBackground = (darkWrapper.find('.wd-navbar').element as HTMLElement).style.backgroundColor
    expectThemeBackground(darkBackground, 'navbar-bg', 'rgb(0, 0, 0)')
    expect(dark['filled-oppo']).not.toBe(light['filled-oppo'])
  })

  it('customStyle 改变高度后会重测，测量结果优先于计算 fallback', async () => {
    state.defaultHeight = 60
    const wrapper = mount(WdNavbar, { props: { title: '标题', fixed: true, placeholder: true, customStyle: 'height:60px;' } })
    await flush()
    expect(rootHeight(wrapper)).toBe('60px')

    state.defaultHeight = 74
    await wrapper.setProps({ customStyle: 'height:70px;' })
    await flush()
    expect(rootHeight(wrapper)).toBe('74px')
  })

  it('普通更新（标题变化）也会补测占位，同一实例的迟到结果不覆盖新值', async () => {
    state.defaultHeight = 58
    const wrapper = mount(WdNavbar, { props: { title: '标题', fixed: true, placeholder: true } })
    await flush()
    expect(rootHeight(wrapper)).toBe('58px')

    state.defaultHeight = 66
    await wrapper.setProps({ title: '新标题' })
    await flush()
    expect(rootHeight(wrapper)).toBe('66px')
  })

  it('两个实例使用不同节点 id 测量，互不覆盖占位', async () => {
    state.heightsByOrder = [60, 72]
    const parent = defineComponent({
      setup: () => () =>
        h('div', null, [h(WdNavbar, { title: 'A', fixed: true, placeholder: true }), h(WdNavbar, { title: 'B', fixed: true, placeholder: true })])
    })
    const wrapper = mount(parent)
    await flush(12)
    const roots = wrapper.findAll('.wd-navbar-root')
    expect(roots).toHaveLength(2)
    expect((roots[0].element as HTMLElement).style.height).toBe('60px')
    expect((roots[1].element as HTMLElement).style.height).toBe('72px')
    const selectors = new Set(state.selectors)
    expect(selectors.size).toBe(2)
    expect([...selectors].every((selector) => /^#wd-navbar-\d+$/.test(selector))).toBe(true)
  })

  it('页面恢复（onShow）会重读窗口信息并重测，状态栏高度变化只计入一次', async () => {
    state.defaultHeight = 64
    const wrapper = mount(WdNavbar, { props: { title: '标题', fixed: true, placeholder: true, safeAreaInsetTop: true } })
    await flush()
    expect((barOf(wrapper).element as HTMLElement).style.height).toBe('64px')

    state.windowInfo = { ...state.windowInfo, statusBarHeight: 40 }
    pageHooks.show.forEach((hook) => hook())
    await flush()
    // 44 + 40（只加一次），占位跟随测量值 64。
    expect((barOf(wrapper).element as HTMLElement).style.height).toBe('84px')
    expect(rootHeight(wrapper)).toBe('64px')
  })

  it('窗口尺寸变化会重测；卸载时取消订阅与在途计时器，迟到查询不再写占位', async () => {
    vi.useFakeTimers()
    state.mode = 'defer'
    const wrapper = mount(WdNavbar, { props: { title: '标题', fixed: true, placeholder: true, safeAreaInsetTop: true } })
    await flush()
    expect(rootHeight(wrapper)).toBe('64px')
    expect(typeof state.resizeHandler).toBe('function')
    expect(vi.getTimerCount()).toBe(1)

    state.windowInfo = { ...state.windowInfo, statusBarHeight: 30 }
    state.resizeHandler?.()
    await flush()
    expect(rootHeight(wrapper)).toBe('74px')

    // 迟到的查询结果在卸载后不再写入；dispose 清掉未完成的超时。
    wrapper.unmount()
    expect(state.offResize).toHaveBeenCalledWith(state.resizeHandler)
    expect(vi.getTimerCount()).toBe(0)
    state.deferCallbacks.forEach((callback) => callback([{ left: 0, top: 0, width: 375, height: 200 }]))
    await flush(2)
  })

  it('固定 + 占位时测量节点使用实例作用域，零尺寸结果不写入 0 高占位', async () => {
    state.defaultHeight = 0
    const wrapper = mount(WdNavbar, { props: { title: '标题', fixed: true, placeholder: true } })
    await flush()
    // 零尺寸按失败处理，保留主题 fallback 而不是塌成 0。
    expect(rootHeight(wrapper)).toBe('44px')
    expect(state.selectors.length).toBeGreaterThan(0)
  })
})

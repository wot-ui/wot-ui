import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdFloatingPanel from '../uni_modules/wot-ui-x/components/wd-floating-panel/wd-floating-panel.vue'
import {
  FLOATING_PANEL_DEFAULT_DURATION,
  FLOATING_PANEL_FALLBACK_WINDOW_HEIGHT,
  clampFloatingPanelHeight,
  closestFloatingPanelAnchor,
  dampFloatingPanelHeight,
  defaultFloatingPanelAnchors,
  normalizeFloatingPanelAnchors,
  parseFloatingPanelDuration
} from '../uni_modules/wot-ui-x/components/wd-floating-panel/values'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: {
    direction: { type: String, default: 'vertical' },
    showScrollbar: { type: Boolean, default: true }
  },
  setup(props, { slots, attrs }) {
    return () =>
      h(
        'div',
        {
          ...attrs,
          'data-direction': props.direction,
          'data-show-scrollbar': String(props.showScrollbar)
        },
        slots.default?.()
      )
  }
})

function mountPanel(props: Record<string, unknown> = {}) {
  return mount(WdFloatingPanel, {
    props,
    global: { stubs: { 'scroll-view': ScrollViewStub } }
  })
}

function root(wrapper: ReturnType<typeof mountPanel>) {
  return wrapper.element as HTMLElement
}

function content(wrapper: ReturnType<typeof mountPanel>) {
  return wrapper.find('.wd-floating-panel__content')
}

function touch(y: number, x = 0) {
  return { touches: [{ clientX: x, clientY: y }] }
}

function touchStart(wrapper: ReturnType<typeof mountPanel>, y = 0) {
  return wrapper.find('.wd-floating-panel__header').trigger('touchstart', touch(y))
}

function touchMove(wrapper: ReturnType<typeof mountPanel>, y = 0) {
  return wrapper.find('.wd-floating-panel__header').trigger('touchmove', touch(y))
}

function updates(wrapper: ReturnType<typeof mountPanel>) {
  return (wrapper.emitted('update:height') ?? []).map((item) => item[0])
}

function changes(wrapper: ReturnType<typeof mountPanel>) {
  return (wrapper.emitted('height-change') ?? []).map((item) => item[0])
}

function stubUni(windowHeight = 800, bottomInset = 0, resize?: (handler: () => void) => void) {
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowHeight, safeAreaInsets: { bottom: bottomInset } }),
    onWindowResize: resize ?? (() => {}),
    offWindowResize: vi.fn()
  })
}

beforeEach(() => {
  stubUni()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('FloatingPanel 锚点、阻尼与吸附算法', () => {
  it('默认锚点为 [100, round(windowHeight * 0.6)]，窗口异常时回退稳定值', () => {
    expect(defaultFloatingPanelAnchors(800)).toEqual([100, 480])
    expect(defaultFloatingPanelAnchors(667)).toEqual([100, 400])
    expect(defaultFloatingPanelAnchors(100)).toEqual([100, 100])
    expect(defaultFloatingPanelAnchors(0)).toEqual([100, Math.round(FLOATING_PANEL_FALLBACK_WINDOW_HEIGHT * 0.6)])
    expect(defaultFloatingPanelAnchors(Number.NaN)).toEqual([100, Math.round(FLOATING_PANEL_FALLBACK_WINDOW_HEIGHT * 0.6)])
  })

  it('空数组/非数组使用默认锚点，不读写 NaN', () => {
    expect(normalizeFloatingPanelAnchors([], 800)).toEqual({ anchors: [100, 480], source: 'default', ignored: 0 })
    expect(normalizeFloatingPanelAnchors(undefined, 800).anchors).toEqual([100, 480])
    expect(normalizeFloatingPanelAnchors('100,200', 800).anchors).toEqual([100, 480])
    expect(normalizeFloatingPanelAnchors([Number.NaN, Number.POSITIVE_INFINITY, -1], 800)).toEqual({
      anchors: [100, 480],
      source: 'default',
      ignored: 3
    })
  })

  it('乱序、重复、非有限值被本地规范化且不改写原数组', () => {
    const source = [300, 100, 200, 200, Number.NaN, 0, -5, Number.POSITIVE_INFINITY]
    const result = normalizeFloatingPanelAnchors(source, 800)
    expect(result.anchors).toEqual([0, 100, 200, 300])
    expect(result.source).toBe('props')
    expect(result.ignored).toBe(3)
    expect(source).toEqual([300, 100, 200, 200, Number.NaN, 0, -5, Number.POSITIVE_INFINITY])
  })

  it('显式 0 锚点生效，不再被 truthy 判断替换成默认值', () => {
    expect(normalizeFloatingPanelAnchors([0, 200], 800).anchors).toEqual([0, 200])
    expect(normalizeFloatingPanelAnchors([100, 0], 800).anchors).toEqual([0, 100])
    expect(normalizeFloatingPanelAnchors([0], 800).anchors).toEqual([0, 0])
    expect(normalizeFloatingPanelAnchors([0, 200], 800).source).toBe('props')
  })

  it('单个有效锚点展开为相同上下限，重复锚点同理', () => {
    expect(normalizeFloatingPanelAnchors([200], 800).anchors).toEqual([200, 200])
    expect(normalizeFloatingPanelAnchors([200, 200], 800).anchors).toEqual([200, 200])
    expect(closestFloatingPanelAnchor([200, 200], 120)).toBe(200)
  })

  it('最近锚点同距离取前项', () => {
    expect(closestFloatingPanelAnchor([100, 200, 300], 150)).toBe(100)
    expect(closestFloatingPanelAnchor([100, 200, 300], 250)).toBe(200)
    expect(closestFloatingPanelAnchor([100, 200, 300], 149.9)).toBe(100)
    expect(closestFloatingPanelAnchor([100, 200, 300], 150.1)).toBe(200)
  })

  it('阻尼 0.2：正常区间直接返回，越界按 0.2 收敛', () => {
    expect(dampFloatingPanelHeight(200, 100, 300)).toBe(200)
    expect(dampFloatingPanelHeight(400, 100, 300)).toBe(320)
    expect(dampFloatingPanelHeight(0, 100, 300)).toBe(80)
    expect(dampFloatingPanelHeight(-100, 100, 300)).toBe(60)
    expect(dampFloatingPanelHeight(200, 100, 300, 0.5)).toBe(200)
    expect(dampFloatingPanelHeight(400, 100, 300, 0.5)).toBe(350)
  })

  it('向下拖过 0 后不再反弹回最大高度，也不产生负数', () => {
    expect(dampFloatingPanelHeight(-1000, 100, 300)).toBe(0)
    expect(dampFloatingPanelHeight(-1000, 0, 300)).toBe(0)
  })

  it('时长解析：默认/0/字符串/秒/非法值', () => {
    expect(parseFloatingPanelDuration(undefined)).toBe(FLOATING_PANEL_DEFAULT_DURATION)
    expect(parseFloatingPanelDuration(0)).toBe(0)
    expect(parseFloatingPanelDuration('0')).toBe(0)
    expect(parseFloatingPanelDuration(500)).toBe(500)
    expect(parseFloatingPanelDuration('500')).toBe(500)
    expect(parseFloatingPanelDuration('500ms')).toBe(500)
    expect(parseFloatingPanelDuration('0.3s')).toBe(300)
    expect(parseFloatingPanelDuration('abc')).toBe(FLOATING_PANEL_DEFAULT_DURATION)
    expect(parseFloatingPanelDuration(-1)).toBe(FLOATING_PANEL_DEFAULT_DURATION)
  })

  it('高度 clamp 对非有限参数安全', () => {
    expect(clampFloatingPanelHeight(250, 100, 300)).toBe(250)
    expect(clampFloatingPanelHeight(-10, 100, 300)).toBe(100)
    expect(clampFloatingPanelHeight(400, 100, 300)).toBe(300)
    expect(clampFloatingPanelHeight(Number.NaN, 100, 300)).toBe(100)
  })
})

describe('FloatingPanel 渲染、样式与外部 height', () => {
  it('默认渲染固定定位根节点、真实背景节点与默认插槽', () => {
    const wrapper = mountPanel()
    expect(wrapper.classes()).toContain('wd-floating-panel')
    expect(wrapper.find('.wd-floating-panel__background').exists()).toBe(true)
    expect(wrapper.find('.wd-floating-panel__header-bar').exists()).toBe(true)
    const withSlot = mount(WdFloatingPanel, {
      props: {},
      slots: { default: '<view class="slot-content">A</view>' },
      global: { stubs: { 'scroll-view': ScrollViewStub } }
    })
    expect(withSlot.find('.slot-content').exists()).toBe(true)
  })

  it('首屏 height=0 吸附到 anchors[0]，初始化允许 update:height 但不发 height-change', async () => {
    const wrapper = mountPanel({ anchors: [100, 300] })
    await nextTick()
    expect(updates(wrapper)).toEqual([100])
    expect(changes(wrapper)).toEqual([])
    expect(root(wrapper).style.height).toBe('300px')
    expect(root(wrapper).style.transform).toBe('translateY(200px)')
  })

  it('默认锚点使用窗口高度，窗口不可用时回退稳定值', () => {
    const withUni = mountPanel()
    expect(root(withUni).style.height).toBe('480px')
    expect(root(withUni).style.transform).toBe('translateY(380px)')

    vi.unstubAllGlobals()
    const withoutUni = mountPanel()
    expect(root(withoutUni).style.height).toBe(`${Math.round(FLOATING_PANEL_FALLBACK_WINDOW_HEIGHT * 0.6)}px`)
  })

  it('外部 height 正数直接生效，不静默吸附到最近锚点', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 250 })
    expect(root(wrapper).style.transform).toBe('translateY(50px)')
    expect(updates(wrapper)).toEqual([])

    await wrapper.setProps({ height: 180 })
    expect(root(wrapper).style.transform).toBe('translateY(120px)')
    expect(updates(wrapper)).toEqual([])
  })

  it('外部 height 越界/负数收敛并回写 update:height', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100 })
    await wrapper.setProps({ height: 999 })
    expect(updates(wrapper)).toEqual([300])
    expect(root(wrapper).style.transform).toBe('translateY(0px)')

    await wrapper.setProps({ height: -20 })
    expect(updates(wrapper)).toEqual([300, 0])
    expect(root(wrapper).style.transform).toBe('translateY(300px)')
  })

  it('初始负高度收敛到 0，不写负数 transform', () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: -20 })
    expect(root(wrapper).style.transform).toBe('translateY(300px)')
    expect(updates(wrapper)).toEqual([0])
  })

  it('外部显式 0 生效，配合 0 锚点可完全收起', async () => {
    const wrapper = mountPanel({ anchors: [0, 300], height: 150 })
    expect(root(wrapper).style.transform).toBe('translateY(150px)')
    await wrapper.setProps({ height: 0 })
    expect(root(wrapper).style.transform).toBe('translateY(300px)')
    expect(updates(wrapper)).toEqual([])
  })

  it('duration=0 禁用过渡；数字/字符串时长写入 transition', async () => {
    const zero = mountPanel({ duration: 0 })
    expect(root(zero).style.transition).toBe('none')

    const custom = mountPanel({ duration: 500 })
    expect(root(custom).style.transition).toBe('transform 500ms cubic-bezier(0.18, 0.89, 0.32, 1.28)')

    const seconds = mountPanel({ duration: '0.3s' })
    expect(root(seconds).style.transition).toBe('transform 300ms cubic-bezier(0.18, 0.89, 0.32, 1.28)')

    const invalid = mountPanel({ duration: 'abc' })
    expect(root(invalid).style.transition).toBe('transform 300ms cubic-bezier(0.18, 0.89, 0.32, 1.28)')
  })

  it('拖动期间 transition 为 none，结束后恢复吸附动画', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100, duration: 300 })
    await touchStart(wrapper, 500)
    await touchMove(wrapper, 450)
    expect(root(wrapper).style.transition).toBe('none')
    await wrapper.find('.wd-floating-panel__header').trigger('touchend')
    expect(root(wrapper).style.transition).toBe('transform 300ms cubic-bezier(0.18, 0.89, 0.32, 1.28)')
  })

  it('safeAreaInsetBottom 只补一次具体 padding，不叠加到锚点高度', () => {
    vi.unstubAllGlobals()
    stubUni(800, 20)
    const wrapper = mountPanel({ anchors: [100, 300], safeAreaInsetBottom: true })
    expect(wrapper.classes()).toContain('is-safe')
    expect(root(wrapper).style.paddingBottom).toBe('20px')
    expect(root(wrapper).style.height).toBe('300px')

    const off = mountPanel({ anchors: [100, 300] })
    expect(off.classes()).not.toContain('is-safe')
    expect(root(off).style.paddingBottom).toBe('')
  })

  it('showScrollbar 透传给 scroll-view，内容 direction 按高度/可拖动切换', async () => {
    const hidden = mountPanel({ anchors: [100, 300], showScrollbar: false })
    expect(content(hidden).attributes('data-show-scrollbar')).toBe('false')
    expect(content(hidden).attributes('data-direction')).toBe('none')

    const shown = mountPanel({ anchors: [100, 300], height: 300 })
    expect(content(shown).attributes('data-show-scrollbar')).toBe('true')
    expect(content(shown).attributes('data-direction')).toBe('vertical')

    const fixed = mountPanel({ anchors: [100, 300], height: 150, contentDraggable: false })
    expect(content(fixed).attributes('data-direction')).toBe('vertical')
  })

  it('动态 anchors 收敛当前高度但不跳回最近锚点', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 250 })
    expect(root(wrapper).style.transform).toBe('translateY(50px)')
    await wrapper.setProps({ anchors: [100, 200] })
    expect(updates(wrapper)).toEqual([200])
    expect(root(wrapper).style.transform).toBe('translateY(0px)')

    await wrapper.setProps({ anchors: [300, 400] })
    expect(updates(wrapper)).toEqual([200, 300])
    expect(root(wrapper).style.transform).toBe('translateY(100px)')
  })

  it('动态默认锚点跟随窗口高度，显式 anchors 不受窗口变化影响', async () => {
    let resizeHandler: (() => void) | undefined
    vi.unstubAllGlobals()
    stubUni(800, 0, (handler) => {
      resizeHandler = handler
    })
    const wrapper = mountPanel({ height: 300 })
    expect(root(wrapper).style.height).toBe('480px')
    const background = wrapper.find('.wd-floating-panel__background').element as HTMLElement
    expect(background.style.height).toBe('800px')
    expect(background.style.bottom).toBe('-800px')

    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowHeight: 500, safeAreaInsets: { bottom: 0 } }),
      onWindowResize: (handler: () => void) => {
        resizeHandler = handler
      },
      offWindowResize: vi.fn()
    })
    resizeHandler?.()
    await nextTick()
    expect(root(wrapper).style.height).toBe('300px')
    expect(root(wrapper).style.transform).toBe('translateY(0px)')
    expect(background.style.height).toBe('500px')
    expect(background.style.bottom).toBe('-500px')
  })

  it('customClass/customStyle 落到根节点，customStyle 保留覆盖优先级', () => {
    const wrapper = mountPanel({ customClass: 'my-panel', customStyle: 'height:222px;' })
    expect(wrapper.classes()).toContain('my-panel')
    expect(root(wrapper).style.height).toBe('222px')
  })
})

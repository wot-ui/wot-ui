import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdFloatingPanel from '../uni_modules/wot-ui-x/components/wd-floating-panel/wd-floating-panel.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import FloatingPanelPage from '../pages/floating-panel/index.uvue'
import {
  FLOATING_PANEL_CELLS,
  createFloatingPanelDemo,
  createFloatingPanelDemoAnchors,
  formatFloatingPanelDemoText
} from '../pages/floating-panel/demo-state'

enableAutoUnmount(afterEach)

vi.mock('@dcloudio/uni-app', () => ({
  onHide: () => {},
  onShow: () => {},
  onResize: () => {}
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

async function settle(times = 10) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function mountPage() {
  return mount(FloatingPanelPage, {
    global: { stubs: { 'scroll-view': ScrollViewStub } }
  })
}

function panels(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAllComponents(WdFloatingPanel)
}

function navItems(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAll('.wd-tabs__nav-item')
}

async function selectTab(wrapper: ReturnType<typeof mountPage>, index: number) {
  await navItems(wrapper)[index].trigger('click')
  await settle()
}

beforeEach(() => {
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowHeight: 800, safeAreaInsets: { bottom: 20 } }),
    onWindowResize: () => {},
    offWindowResize: vi.fn()
  })
  document.body.innerHTML = ''
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('FloatingPanel Demo 状态（对齐旧 uni-app/src/subPages/floatingPanel/Index.vue）', () => {
  it('A-Z 列表保持 26 项与旧顺序', () => {
    expect(FLOATING_PANEL_CELLS).toHaveLength(26)
    expect(FLOATING_PANEL_CELLS[0]).toBe('A')
    expect(FLOATING_PANEL_CELLS[25]).toBe('Z')
  })

  it('自定义锚点为 100 / 40% / 70% 窗口高，初值取中间项', () => {
    expect(createFloatingPanelDemoAnchors(800)).toEqual([100, 320, 560])
    const demo = createFloatingPanelDemo(800)
    expect(demo.anchors.value).toEqual([100, 320, 560])
    expect(demo.height.value).toBe(320)
    expect(formatFloatingPanelDemoText([100, 320, 560], 320)).toBe('自定义锚点 [100px, 320px, 560px] - 320px')
  })

  it('窗口不可用时锚点仍是有限正数，并保持中间初值', () => {
    const anchors = createFloatingPanelDemoAnchors(0)
    expect(anchors).toEqual([100, 267, 467])
    const demo = createFloatingPanelDemo(0)
    expect(demo.height.value).toBe(anchors[1])
    expect(Number.isFinite(demo.height.value)).toBe(true)
  })
})

describe('FloatingPanel Demo 页面与三个正式 Tab', () => {
  it('只显示与经典版一致的三个 Tab，顺序与文案保持不变', async () => {
    const wrapper = mountPage()
    await settle()

    expect(navItems(wrapper).map((item) => item.text())).toEqual(['基础用法', '自定义锚点', '仅头部拖拽'])
  })

  it('首 Tab 高度保持默认 0，安全区开启，A-Z 全部渲染', async () => {
    const wrapper = mountPage()
    await settle()

    expect(panels(wrapper)).toHaveLength(1)
    const first = panels(wrapper)[0]
    expect(first.props('height')).toBe(0)
    expect(first.props('safeAreaInsetBottom')).toBe(true)
    expect(wrapper.findAllComponents(WdCell)).toHaveLength(26)
  })

  it('自定义锚点 Tab 传入 100/320/560 与中间初值，文案保留锚点和高度', async () => {
    const wrapper = mountPage()
    await settle()
    await selectTab(wrapper, 1)

    expect(panels(wrapper)).toHaveLength(1)
    const custom = panels(wrapper)[0]
    expect(custom.props('anchors')).toEqual([100, 320, 560])
    expect(custom.props('height')).toBe(320)
    expect(custom.props('safeAreaInsetBottom')).toBe(true)
    expect(custom.text()).toContain('自定义锚点 [100px, 320px, 560px] - 320px')
  })

  it('height-change 仍用 Toast 展示吸附高度', async () => {
    const wrapper = mountPage()
    await settle()
    await selectTab(wrapper, 1)

    panels(wrapper)[0].vm.$emit('height-change', { height: 560 })
    await settle()

    expect(wrapper.text()).toContain('560px')
  })

  it('仅头部拖拽 Tab 关闭内容拖动并保留原文案', async () => {
    const wrapper = mountPage()
    await settle()
    await selectTab(wrapper, 2)

    expect(panels(wrapper)).toHaveLength(1)
    const headerOnly = panels(wrapper)[0]
    expect(headerOnly.props('contentDraggable')).toBe(false)
    expect(headerOnly.props('safeAreaInsetBottom')).toBe(false)
    expect(headerOnly.text()).toContain('内容区不可以拖拽')
  })

  it('切换 Tab 只挂载当前面板，避免未激活面板覆盖当前页', async () => {
    const wrapper = mountPage()
    await settle()
    expect(panels(wrapper)).toHaveLength(1)

    await selectTab(wrapper, 1)
    expect(panels(wrapper)).toHaveLength(1)
    await selectTab(wrapper, 2)
    expect(panels(wrapper)).toHaveLength(1)
    await selectTab(wrapper, 0)
    expect(panels(wrapper)).toHaveLength(1)
  })
})

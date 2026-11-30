import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdFloatingPanel from '../uni_modules/wot-ui-x/components/wd-floating-panel/wd-floating-panel.vue'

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

function header(wrapper: ReturnType<typeof mountPanel>) {
  return wrapper.find('.wd-floating-panel__header')
}

function content(wrapper: ReturnType<typeof mountPanel>) {
  return wrapper.find('.wd-floating-panel__content')
}

function touch(y: number, x = 0) {
  return { touches: [{ clientX: x, clientY: y }] }
}

async function scrollTo(wrapper: ReturnType<typeof mountPanel>, value: number | string) {
  const event = new CustomEvent('scroll', { detail: { scrollTop: value } })
  content(wrapper).element.dispatchEvent(event)
  await nextTick()
}

function multiTouch(y: number, x = 0) {
  return {
    touches: [
      { clientX: x, clientY: y },
      { clientX: x + 10, clientY: y + 10 }
    ]
  }
}

function updates(wrapper: ReturnType<typeof mountPanel>) {
  return (wrapper.emitted('update:height') ?? []).map((item) => item[0])
}

function changes(wrapper: ReturnType<typeof mountPanel>) {
  return (wrapper.emitted('height-change') ?? []).map((item) => item[0])
}

function stubUni() {
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowHeight: 800, safeAreaInsets: { bottom: 0 } }),
    onWindowResize: () => {},
    offWindowResize: vi.fn()
  })
}

beforeEach(() => {
  pageHooks.hide.length = 0
  stubUni()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('FloatingPanel 头部拖动与事件次数', () => {
  it('一次手势逐次更新，结束时吸附一次并只发一次 height-change', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(440))
    await header(wrapper).trigger('touchmove', touch(380))
    await header(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([160, 220, 200])
    expect(changes(wrapper)).toEqual([{ height: 200 }])
    expect(typeof updates(wrapper)[0]).toBe('number')
  })

  it('同距离吸附取前项；回到起点时不发 height-change', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(450))
    await header(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([150, 100])
    expect(changes(wrapper)).toEqual([])
  })

  it('超过最大锚点按 0.2 阻尼，回吸到起点时不发 height-change', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 300 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(400))
    expect(updates(wrapper)).toEqual([320])
    await header(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([320, 300])
    expect(changes(wrapper)).toEqual([])
  })

  it('低于最小锚点同样阻尼，且不会出现负高度', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(600))
    expect(updates(wrapper)).toEqual([80])
    await header(wrapper).trigger('touchmove', touch(800))
    expect(updates(wrapper)).toEqual([80, 40])
    await header(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([80, 40, 100])
    expect(changes(wrapper)).toEqual([])
    expect(root(wrapper).style.transform).toBe('translateY(200px)')
  })

  it('阻尼值收敛两位小数，不把浮点尾数写进事件', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 300 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(383.333))
    expect(updates(wrapper)).toEqual([323.33])
  })

  it('相同位置重复 move 不重复发 update:height', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(490))
    await header(wrapper).trigger('touchmove', touch(490))
    await header(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([110, 100])
  })

  it('无 move 的头部点击只吸附一次，不改高度时不发事件', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])
  })
})

describe('FloatingPanel 内容区与滚动仲裁', () => {
  it('contentDraggable=true 且未到最大锚点时，内容拖动只更新面板一次', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 100 })
    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(440))

    expect(updates(wrapper)).toEqual([160])
    expect(content(wrapper).attributes('data-direction')).toBe('none')
    await content(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([160, 200])
    expect(changes(wrapper)).toEqual([{ height: 200 }])
  })

  it('contentDraggable=false 时内容不拖面板，头部仍可拖动', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 150, contentDraggable: false })
    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(400))
    await content(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])
    expect(content(wrapper).attributes('data-direction')).toBe('vertical')

    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(450))
    await header(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([200])
    expect(changes(wrapper)).toEqual([{ height: 200 }])
  })

  it('最大锚点且 scrollTop>0 时优先滚动，面板不更新', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 300 })
    await scrollTo(wrapper, 120)
    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(560))
    await content(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])
  })

  it('最大锚点且 scrollTop=0 时向上滚动内容、向下才由面板接管', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 300 })
    await scrollTo(wrapper, 0)

    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(440))
    await content(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])

    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(560))
    expect(updates(wrapper)).toEqual([240])
    await content(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([240, 200])
    expect(changes(wrapper)).toEqual([{ height: 200 }])
  })

  it('一次手势确定所有权：先滚动后转为下拉也不接管面板', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 300 })
    await scrollTo(wrapper, 0)
    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(480))
    await content(wrapper).trigger('touchmove', touch(700))
    await content(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])
  })

  it('未到最大锚点时即使已有 scrollTop 仍由内容拖动展开', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 150 })
    await scrollTo(wrapper, 80)
    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(450))

    expect(updates(wrapper)).toEqual([200])
  })

  it('scroll 事件只更新内部 scrollTop，不改变高度', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 300 })
    await scrollTo(wrapper, 80)
    await scrollTo(wrapper, 'invalid')

    expect(updates(wrapper)).toEqual([])
    expect(root(wrapper).style.transform).toBe('translateY(0px)')
  })
})

describe('FloatingPanel 取消、多点、横向与清理', () => {
  it('touchcancel 按确定收尾：吸附一次、height-change 一次', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(380))
    await header(wrapper).trigger('touchcancel')
    await header(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([220, 200])
    expect(changes(wrapper)).toEqual([{ height: 200 }])
  })

  it('多点起手不开始手势；拖动中出现第二触点直接收手', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100 })
    await header(wrapper).trigger('touchstart', multiTouch(500))
    await header(wrapper).trigger('touchmove', touch(400))
    await header(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])

    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(440))
    expect(updates(wrapper)).toEqual([160])
    await header(wrapper).trigger('touchmove', multiTouch(300))
    await header(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([160])
    expect(changes(wrapper)).toEqual([])
  })

  it('无 touchstart 的 move/end 与重复 end 不补发事件', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 100 })
    await header(wrapper).trigger('touchmove', touch(400))
    await header(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])

    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(440))
    await header(wrapper).trigger('touchend')
    await header(wrapper).trigger('touchend')
    expect(changes(wrapper)).toEqual([{ height: 200 }])
  })

  it('横向滑动不改变高度，也不在结束吸附', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 200 })
    await header(wrapper).trigger('touchstart', touch(500, 0))
    await header(wrapper).trigger('touchmove', touch(505, 60))
    await header(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([])
    expect(changes(wrapper)).toEqual([])
    expect(root(wrapper).style.transform).toBe('translateY(100px)')

    await content(wrapper).trigger('touchstart', touch(500, 0))
    await content(wrapper).trigger('touchmove', touch(505, 60))
    await content(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([])
  })

  it('页面 hide 中断手势：不吸附、不发 height-change', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(440))
    expect(updates(wrapper)).toEqual([160])

    pageHooks.hide[pageHooks.hide.length - 1]?.()
    await header(wrapper).trigger('touchend')
    expect(updates(wrapper)).toEqual([160])
    expect(changes(wrapper)).toEqual([])
    expect(root(wrapper).style.transform).toBe('translateY(140px)')
  })

  it('卸载中断手势，不再补发 height-change', async () => {
    const wrapper = mountPanel({ anchors: [100, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(440))
    expect(updates(wrapper)).toEqual([160])

    wrapper.unmount()
    expect(wrapper.emitted('height-change')).toBeUndefined()
  })

  it('连续两次手势各自只发一次 height-change，并从新起点计算', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 100 })
    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(380))
    await header(wrapper).trigger('touchend')

    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(400))
    await header(wrapper).trigger('touchend')

    expect(updates(wrapper)).toEqual([220, 200, 300])
    expect(changes(wrapper)).toEqual([{ height: 200 }, { height: 300 }])
  })

  it('最大锚点向上拖动头部时 scroll-view 方向保持 vertical', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 300 })
    await scrollTo(wrapper, 120)
    expect(content(wrapper).attributes('data-direction')).toBe('vertical')

    await header(wrapper).trigger('touchstart', touch(500))
    await header(wrapper).trigger('touchmove', touch(440))
    expect(content(wrapper).attributes('data-direction')).toBe('vertical')
    await header(wrapper).trigger('touchend')
    expect(content(wrapper).attributes('data-direction')).toBe('vertical')
  })

  it('结束后恢复 transition，重复 move 的 direction 在面板拖动时保持 none', async () => {
    const wrapper = mountPanel({ anchors: [100, 200, 300], height: 100 })
    await content(wrapper).trigger('touchstart', touch(500))
    await content(wrapper).trigger('touchmove', touch(440))
    expect(content(wrapper).attributes('data-direction')).toBe('none')
    await content(wrapper).trigger('touchend')
    expect(content(wrapper).attributes('data-direction')).toBe('none')
    expect(root(wrapper).style.transition).toBe('transform 300ms cubic-bezier(0.18, 0.89, 0.32, 1.28)')

    await nextTick()
    expect(content(wrapper).attributes('data-direction')).toBe('none')
  })
})

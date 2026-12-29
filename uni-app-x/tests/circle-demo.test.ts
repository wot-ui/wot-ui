import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import CirclePage from '../pages/circle/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCircle from '../uni_modules/wot-ui-x/components/wd-circle/wd-circle.vue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'

/**
 * Circle Demo 页面契约：分组顺序、旧页初值/文案、进度步长与边界、四组示例与诊断项。
 * jsdom 只能证明模板与状态映射；Canvas 像素、弹层在 canvas 之上的真实叠加由 Codex 三端验收。
 */
enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const dialogMock = vi.hoisted(() => ({
  alert: vi.fn(() => Promise.resolve({ action: 'confirm' })),
  show: vi.fn(),
  confirm: vi.fn(),
  prompt: vi.fn(),
  close: vi.fn()
}))
vi.mock('../uni_modules/wot-ui-x/components/wd-dialog', () => ({
  useDialog: () => dialogMock
}))

class FakeGradient {
  readonly stops: { offset: number; color: string }[] = []
  addColorStop(offset: number, color: string) {
    this.stops.push({ offset, color })
  }
}

class FakeContext {
  readonly canvas = { width: 0, height: 0 }
  fillStyle: string | FakeGradient = ''
  strokeStyle: string | FakeGradient = ''
  lineWidth = 1
  lineCap = 'butt'
  readonly clears: [number, number, number, number][] = []
  readonly strokes: { lineWidth: number; lineCap: string; strokeStyle: unknown }[] = []
  readonly fills: { fillStyle: unknown }[] = []
  readonly gradients: FakeGradient[] = []
  beginPath() {}
  arc() {}
  clearRect(x: number, y: number, width: number, height: number) {
    this.clears.push([x, y, width, height])
  }
  stroke() {
    this.strokes.push({ lineWidth: this.lineWidth, lineCap: this.lineCap, strokeStyle: this.strokeStyle })
  }
  fill() {
    this.fills.push({ fillStyle: this.fillStyle })
  }
  createLinearGradient() {
    const gradient = new FakeGradient()
    this.gradients.push(gradient)
    return gradient
  }
  setTransform() {}
  scale() {}
}

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

const uniMock = {
  getWindowInfo: () => ({ pixelRatio: 2 }),
  getDeviceInfo: () => ({ devicePixelRatio: 2 }),
  getSystemInfoSync: () => ({ pixelRatio: 2 }),
  createCanvasContextAsync(options: { success?: (context: unknown) => void }) {
    const context = new FakeContext()
    options.success?.({ getContext: () => context })
  },
  onWindowResize: () => {},
  offWindowResize: () => {}
}

beforeEach(() => {
  vi.useFakeTimers()
  dialogMock.alert.mockClear()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  vi.stubGlobal('uni', uniMock)
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 6) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function mountPage() {
  return mount(CirclePage, { global: pageGlobal })
}

function circles(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAllComponents(WdCircle)
}

function buttonByText(wrapper: ReturnType<typeof mountPage>, text: string) {
  const found = wrapper.findAllComponents(WdButton).find((button) => button.text().trim() === text)
  if (!found) throw new Error(`未找到按钮：${text}`)
  return found
}

async function click(wrapper: ReturnType<typeof mountPage>, text: string) {
  await buttonByText(wrapper, text).find('button').trigger('click')
  await flush()
}

describe('Circle Demo 结构与旧页文案', () => {
  it('保留旧版四组顺序，诊断组附在最后，进度控制与 alert 层级在特殊样式内', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(DemoGroup)
    expect(groups.map((group) => group.props('title'))).toEqual(['组件类型', '组件样式', '内容形态', '特殊样式', 'uni-app x 扩展与验证'])

    const items = wrapper.findAllComponents(DemoGroupItem)
    expect(items.slice(0, 4).map((item) => item.props('title'))).toEqual(['基本用法', '样式定制', '使用slot', '进度控制'])
    expect(items[4].props('title')).toBe('alert 验证层级')
  })

  it('基础用法为三个配色、初始 20%、文案仍为 current% ', () => {
    const wrapper = mountPage()
    const list = circles(wrapper).slice(0, 3)
    expect(list.map((item) => item.props('color'))).toEqual(['#1C64FD', '#F57F00', '#F14646'])
    expect(list.map((item) => item.props('modelValue'))).toEqual([20, 20, 20])
    expect(list.map((item) => item.props('text'))).toEqual(['20%', '20%', '20%'])
  })

  it('样式定制保留宽度/颜色/渐变/逆时针/大小/文字样式六项与文案', () => {
    const wrapper = mountPage()
    const style = circles(wrapper).slice(3, 9)
    expect(style.map((item) => item.props('text'))).toEqual(['宽度定制', '颜色定制', '渐变色', '逆时针', '大小定制', '文字样式'])
    expect(style[0].props('strokeWidth')).toBe(6)
    expect(style[1].props('layerColor')).toBe('#F2F3F5')
    expect(style[1].props('color')).toBe('#F14646')
    expect(style[2].props('color')).toEqual({ '0': '#F14646', '100': '#FFFFFF' })
    expect(style[3].props('clockwise')).toBe(false)
    expect(style[3].props('color')).toBe('#12B886')
    expect(style[4].props('size')).toBe(120)
    expect(style[5].props('textSize')).toBe(16)
    expect(style[5].props('textColor')).toBe('#F14646')
  })

  it('slot 示例保留 strokeWidth=6 与当前值文本', () => {
    const wrapper = mountPage()
    const slotCircle = circles(wrapper)[9]
    expect(slotCircle.props('strokeWidth')).toBe(6)
    expect(slotCircle.find('.page-circle__value').text()).toBe('20%')
  })

  it('Dialog 使用 circle 选择器，并位于滚动容器之后的同级', () => {
    const wrapper = mountPage()
    const dialog = wrapper.findComponent(WdDialog)
    expect(dialog.exists()).toBe(true)
    expect(dialog.props('selector')).toBe('circle')

    // 未打开时 wd-dialog 懒渲染为注释占位；占位必须排在滚动容器之后，打开后弹层才进入同一父级的后续位置。
    const root = wrapper.element as HTMLElement
    expect(root.children[0].classList.contains('scroll-view-stub')).toBe(true)
    const dialogIndex = Array.from(root.childNodes).indexOf(dialog.element as unknown as ChildNode)
    const scrollIndex = Array.from(root.childNodes).indexOf(root.children[0])
    expect(dialogIndex).toBeGreaterThan(scrollIndex)
  })
})

describe('Circle Demo 进度控制与弹层入口', () => {
  it('增加每次 +10，边界 100；减少每次 -10，边界 0', async () => {
    const wrapper = mountPage()
    await click(wrapper, '增加')
    expect(circles(wrapper)[0].props('modelValue')).toBe(30)
    expect(circles(wrapper)[0].props('text')).toBe('30%')
    expect(circles(wrapper)[9].find('.page-circle__value').text()).toBe('30%')

    for (let index = 0; index < 8; index++) await click(wrapper, '增加')
    expect(circles(wrapper)[0].props('modelValue')).toBe(100)
    await click(wrapper, '增加')
    expect(circles(wrapper)[0].props('modelValue')).toBe(100)

    for (let index = 0; index < 10; index++) await click(wrapper, '减少')
    expect(circles(wrapper)[0].props('modelValue')).toBe(0)
    await click(wrapper, '减少')
    expect(circles(wrapper)[0].props('modelValue')).toBe(0)
  })

  it('alert 按钮沿用旧调用：仅消息“操作成功”', async () => {
    const wrapper = mountPage()
    await click(wrapper, 'alert')
    expect(dialogMock.alert).toHaveBeenCalledTimes(1)
    expect(dialogMock.alert).toHaveBeenCalledWith('操作成功')
  })
})

describe('Circle Demo 诊断项', () => {
  it('诊断圆环动态属性开关映射到 props', async () => {
    const wrapper = mountPage()
    const diagnostic = () => circles(wrapper)[10]

    expect(diagnostic().props()).toMatchObject({
      size: 120,
      color: '#1C64FD',
      layerColor: '#F2F3F5',
      fill: '',
      strokeWidth: 18,
      strokeLinecap: 'round',
      clockwise: true,
      speed: 50,
      text: '20%'
    })

    await click(wrapper, '尺寸 120/160')
    expect(diagnostic().props('size')).toBe(160)
    await click(wrapper, '纯色/渐变')
    expect(diagnostic().props('color')).toEqual({ '0': '#12B886', '100': '#1C64FD' })
    await click(wrapper, '轨道色')
    expect(diagnostic().props('layerColor')).toBe('#E8F3FF')
    await click(wrapper, '填充')
    expect(diagnostic().props('fill')).toBe('#FFF7E8')
    await click(wrapper, '宽度 6/18')
    expect(diagnostic().props('strokeWidth')).toBe(6)
    await click(wrapper, '端点 round/butt')
    expect(diagnostic().props('strokeLinecap')).toBe('butt')
    await click(wrapper, '方向')
    expect(diagnostic().props('clockwise')).toBe(false)
  })

  it('快速反向按 100 → 0 → 100 更新目标，卸载时清理定时器', async () => {
    const wrapper = mountPage()
    const diagnostic = () => circles(wrapper)[10]

    await click(wrapper, '快速反向')
    expect(diagnostic().props('modelValue')).toBe(100)
    vi.advanceTimersByTime(150)
    await flush()
    expect(diagnostic().props('modelValue')).toBe(0)
    vi.advanceTimersByTime(150)
    await flush()
    expect(diagnostic().props('modelValue')).toBe(100)

    wrapper.unmount()
    vi.advanceTimersByTime(1000)
    await flush()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('边界值原样下传，卸载/重建切换实例', async () => {
    const wrapper = mountPage()
    const edge = () => circles(wrapper)[11]

    await click(wrapper, '-20')
    expect(edge().props('modelValue')).toBe(-20)
    await click(wrapper, '150')
    expect(edge().props('modelValue')).toBe(150)
    await click(wrapper, '80')
    expect(edge().props('modelValue')).toBe(80)

    expect(circles(wrapper)).toHaveLength(12)
    await click(wrapper, '卸载实例')
    expect(circles(wrapper)).toHaveLength(11)
    await click(wrapper, '重新挂载')
    expect(circles(wrapper)).toHaveLength(12)
  })
})

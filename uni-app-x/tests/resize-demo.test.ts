import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import ResizePage from '../pages/resize/index.uvue'
import WdResize from '../uni_modules/wot-ui-x/components/wd-resize/wd-resize.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import type { ResizeRect } from '../uni_modules/wot-ui-x/components/wd-resize/types'

const pageHooks = vi.hoisted(() => ({ ready: [] as (() => void)[], show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onReady: (callback: () => void) => pageHooks.ready.push(callback),
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

enableAutoUnmount(afterEach)
vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 })

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: {
    direction: { type: String, default: 'vertical' },
    scrollTop: { type: Number, default: 0 },
    scrollLeft: { type: Number, default: 0 },
    showScrollbar: { type: Boolean, default: false }
  },
  setup(_props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub' }, slots.default?.())
  }
})

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      const query = {
        in: () => query,
        select: () => ({ boundingClientRect: () => query }),
        // 正式 Demo 的结构/状态测试不需要真实尺寸；查询失败只触发有界重试，不产生 resize。
        exec: (callback: (value: unknown) => void) => callback(null)
      }
      return query
    }
  })
}

function mountPage() {
  return mount(ResizePage, {
    global: {
      components: {
        DemoGroup,
        DemoGroupItem,
        'scroll-view': ScrollViewStub
      }
    }
  })
}

async function flush(rounds = 4) {
  for (let index = 0; index < rounds; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function resizeAt(wrapper: ReturnType<typeof mountPage>, index: number) {
  return wrapper.findAllComponents(WdResize)[index]
}

function emitResize(wrapper: ReturnType<typeof mountPage>, index: number, detail: ResizeRect) {
  resizeAt(wrapper, index).vm.$emit('resize', detail)
}

function clickButton(wrapper: ReturnType<typeof mountPage>, text: string) {
  const button = wrapper.findAllComponents(WdButton).find((item) => item.text().includes(text))
  expect(button, `未找到按钮：${text}`).toBeTruthy()
  return button!.find('button').trigger('click')
}

function rect(width: number, height: number, top = 10, left = 10): ResizeRect {
  return { top, bottom: top + height, left, right: left + width, height, width }
}

beforeEach(() => {
  vi.useFakeTimers()
  pageHooks.ready.length = 0
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  stubUni()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('Resize 正式 Demo 页面（jsdom 仅验证结构/状态，不代表原生渲染与页面路由）', () => {
  it('保留原「组件类型 / 基础用法」在前，诊断示例追加在后', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(['组件类型', 'uni-app x 扩展与验证'])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基础用法',
      '扩张与收缩',
      '文字换行',
      '隐藏恢复',
      '卸载重建'
    ])
    expect(wrapper.findAllComponents(WdResize)).toHaveLength(5)

    // 原例六行顺序与初始空尺寸。
    expect(wrapper.findAll('.page-resize__tip-label').map((item) => item.text())).toEqual(['width:', 'height:', 'top:', 'right:', 'bottom:', 'left:'])
    expect(wrapper.findAll('.page-resize__tip-value').map((item) => item.text())).toEqual(['', '', '', '', '', '', '', '', '', '', '', ''])
    const target = wrapper.find('.page-resize__target').element as HTMLElement
    expect(target.style.width).toBe('')
    expect(target.style.height).toBe('')
    expect(wrapper.findAll('.page-resize__icon')).toHaveLength(6)
  })

  it('onReady 后 1500ms 才把空尺寸改为 100px × 100px，卸载清理计时器', async () => {
    const wrapper = mountPage()
    pageHooks.ready.forEach((callback) => callback())
    const target = () => wrapper.find('.page-resize__target').element as HTMLElement

    await vi.advanceTimersByTimeAsync(1499)
    await flush()
    expect(target().style.width).toBe('')
    expect(target().style.height).toBe('')

    await vi.advanceTimersByTimeAsync(1)
    await flush()
    expect(target().style.width).toBe('100px')
    expect(target().style.height).toBe('100px')

    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(2000)
  })

  it('卸载发生在 1500ms 前时不再写尺寸', async () => {
    const wrapper = mountPage()
    pageHooks.ready.forEach((callback) => callback())
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(2000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('修复 lastWidth 遗漏：第二次 resize 的“前值”显示第一次 width', async () => {
    const wrapper = mountPage()
    emitResize(wrapper, 0, rect(50, 40, 10, 10))
    await flush()
    emitResize(wrapper, 0, rect(100, 80, 20, 20))
    await flush()

    expect(wrapper.findAll('.page-resize__tip-value').map((item) => item.text())).toEqual([
      '50',
      '100',
      '40',
      '80',
      '10',
      '20',
      '60',
      '120',
      '50',
      '100',
      '10',
      '20'
    ])
  })

  it('扩张/收缩诊断更新目标尺寸并显示六字段反馈', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '扩张')
    await flush()
    const diagnostic = () => wrapper.find('.page-resize__target--diagnostic').element as HTMLElement
    expect(diagnostic().style.width).toBe('220px')
    expect(diagnostic().style.height).toBe('140px')

    emitResize(wrapper, 1, rect(220, 140, 200, 200))
    await flush()
    expect(wrapper.text()).toContain('第 1 次：220 × 140，top 200 / left 200')

    await clickButton(wrapper, '收缩')
    await flush()
    expect(diagnostic().style.width).toBe('48px')
    expect(diagnostic().style.height).toBe('32px')
  })

  it('文字换行诊断切换文案并显示 border box 高度', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '加长文字')
    await flush()
    expect(wrapper.find('.page-resize__text').text()).toContain('自动折行')

    emitResize(wrapper, 2, rect(240, 120, 300, 20))
    await flush()
    expect(wrapper.text()).toContain('高度 120（含 padding 与 border 的 border box）')

    await clickButton(wrapper, '缩短文字')
    await flush()
    expect(wrapper.find('.page-resize__text').text()).toBe('短文字')
  })

  it('隐藏恢复诊断记录 show 之后的 resize；卸载重建使用新实例重新计数', async () => {
    const wrapper = mountPage()
    emitResize(wrapper, 3, rect(90, 90, 240, 10))
    await flush()
    expect(wrapper.text()).toContain('第 1 次：90 × 90，top 240')

    await clickButton(wrapper, '卸载')
    await flush()
    expect(wrapper.findAllComponents(WdResize)).toHaveLength(4)

    await clickButton(wrapper, '重建')
    await flush()
    expect(wrapper.findAllComponents(WdResize)).toHaveLength(5)
    emitResize(wrapper, 4, rect(70, 70, 260, 10))
    await flush()
    expect(wrapper.text()).toContain('当前实例第 1 次：70 × 70')
  })
})

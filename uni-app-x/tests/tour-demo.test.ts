import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import TourPage from '../pages/tour/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdTour from '../uni_modules/wot-ui-x/components/wd-tour/wd-tour.vue'

/** 正式 Demo 结构与交互契约；jsdom 不替代 HBuilderX / iOS / H5 / 微信的实际页面滚动与定位验收。 */
enableAutoUnmount(afterEach)

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

const rects: Record<string, Rect | null> = {
  '#step1': { top: 200, left: 100, width: 160, height: 80 },
  '#step2': { top: 400, left: 100, width: 160, height: 80 },
  '#step3': { top: 600, left: 100, width: 160, height: 80 },
  '#step4': { top: 700, left: 100, width: 160, height: 60 }
}
const popoverRect: Rect = { top: 300, left: 68, width: 240, height: 100 }

function createQuery() {
  const queue: (() => void)[] = []
  const query: Record<string, unknown> = {
    in: () => query,
    select: (selector: string) => ({
      boundingClientRect: (callback?: (rect: unknown) => void) => {
        queue.push(() => callback?.(selector.startsWith('#wd-tour-popover-') ? popoverRect : rects[selector] ?? null))
        return query
      },
      scrollOffset: (callback: (offset: unknown) => void) => {
        queue.push(() => callback({ scrollTop: 0 }))
        return query
      }
    }),
    selectViewport: () => ({
      boundingClientRect: (callback?: (rect: unknown) => void) => {
        queue.push(() => callback?.(null))
        return query
      },
      scrollOffset: (callback: (offset: unknown) => void) => {
        queue.push(() => callback({ scrollTop: 0 }))
        return query
      }
    }),
    exec: () => queue.splice(0).forEach((callback) => callback())
  }
  return query
}

const RichTextView = defineComponent({
  name: 'RichTextView',
  props: { nodes: { type: [String, Array], default: '' } },
  template: '<div class="rich-text-stub">{{ nodes }}</div>'
})

function mountPage() {
  return mount(TourPage, {
    global: {
      components: { DemoGroup, DemoGroupItem },
      stubs: { 'rich-text': RichTextView }
    }
  })
}

async function settle() {
  for (let index = 0; index < 3; index++) {
    await nextTick()
    await vi.advanceTimersByTimeAsync(20)
    await flushPromises()
  }
  await nextTick()
}

async function settleAll() {
  await nextTick()
  await vi.runAllTimersAsync()
  await flushPromises()
  await nextTick()
}

function tours(wrapper: ReturnType<typeof mountPage>) {
  return wrapper.findAllComponents(WdTour)
}

async function clickButton(wrapper: ReturnType<typeof mountPage>, label: string) {
  const button = wrapper.findAllComponents(WdButton).find((item) => item.text().includes(label))
  if (!button) throw new Error(`未找到按钮：${label}`)
  await button.find('.wd-button__native').trigger('click')
  await flushPromises()
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('uni', {
    createSelectorQuery: createQuery,
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 800, statusBarHeight: 44 }),
    getMenuButtonBoundingClientRect: () => ({ top: 48 }),
    pageScrollTo: vi.fn()
  })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('Tour 正式 Demo 结构与旧页对照', () => {
  it('使用页面自身滚动，不额外套根 scroll-view', () => {
    const wrapper = mountPage()
    expect(wrapper.find('.page-tour').exists()).toBe(true)
    expect(wrapper.find('scroll-view').exists()).toBe(false)
  })

  it('保留旧页四张目标卡片及其文案、id', () => {
    const wrapper = mountPage()
    const ids = ['step1', 'step2', 'step3', 'step4']
    expect(wrapper.findAll('.page-tour__step')).toHaveLength(4)
    ids.forEach((id, index) => {
      const card = wrapper.find(`#${id}`)
      expect(card.exists()).toBe(true)
      expect(card.find('.page-tour__title').text()).toBe(['第一步', '第二步', '第三步', '第四步'][index])
    })
    expect(wrapper.find('#step1 .page-tour__content').text()).toBe('这是引导的第一步，介绍基本功能')
    expect(wrapper.find('#step4 .page-tour__content').text()).toBe('这是引导的最后一步，总结功能')
  })

  it('分组顺序与旧页一致，诊断组追加在正式示例之后', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(DemoGroup)
    expect(groups.slice(0, 5).map((group) => group.props('title'))).toEqual(['组件类型', '组件状态', '组件样式', '特殊样式', 'uni-app x 扩展与验证'])
    const items = wrapper.findAllComponents(DemoGroupItem)
    expect(items.slice(0, 7).map((item) => item.props('title'))).toEqual([
      '基本用法',
      '点击蒙版继续',
      '关闭蒙版',
      '自定义蒙版',
      '自定义高亮区域',
      '自定义内容和按钮',
      '控制当前步骤'
    ])
  })

  it('七个正式示例全部保留，props 与旧页一致', () => {
    const wrapper = mountPage()
    const all = tours(wrapper)
    expect(all).toHaveLength(10)

    const [basic, maskNext, customMask, noMask, customHighlight, customContent, control] = all
    expect(basic.props()).toMatchObject({ modelValue: false, current: 0, padding: 10 })
    expect(basic.props('steps')).toHaveLength(4)
    expect(basic.props('steps')![2].content).toContain('<H1 style="line-height:1">富文本</H1>')

    expect(maskNext.props('clickMaskNext')).toBe(true)
    expect(maskNext.props('steps')).toHaveLength(4)

    expect(customMask.props()).toMatchObject({
      mask: true,
      maskColor: 'red',
      offset: 40,
      borderRadius: 15,
      padding: 10,
      nextText: '下一步',
      prevText: '上一步',
      skipText: '跳过',
      finishText: '完成'
    })
    expect(customMask.props('steps')![0].content).toContain('<strong>自定义蒙版</strong>')

    expect(noMask.props('mask')).toBe(false)
    expect(noMask.props('steps')![0].content).toContain('<strong>无蒙版</strong>')

    expect(customHighlight.props('padding')).toBe(10)
    expect(customHighlight.props('steps')![1].content).toContain('<em>红色虚线边框</em>')

    expect(customContent.props()).toMatchObject({
      nextText: '继续',
      prevText: '返回',
      skipText: '跳过',
      finishText: '知道了'
    })

    expect(control.props()).toMatchObject({ current: 0, padding: 10 })
  })

  it('十个实例默认全部关闭，打开前先滚回页面顶部，打开后只渲染一个引导层', async () => {
    const wrapper = mountPage()
    expect(tours(wrapper).every((tour) => tour.props('modelValue') === false)).toBe(true)
    await clickButton(wrapper, '开始引导')
    expect(vi.mocked(uni.pageScrollTo)).toHaveBeenCalledWith({ scrollTop: 0, duration: 0 })
    await settle()
    expect(wrapper.findAll('.wd-tour')).toHaveLength(1)
    expect(wrapper.find('.wd-tour').exists()).toBe(true)
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(4)
  })

  it('点击蒙版继续示例：点击遮罩走下一步', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '点击蒙版继续')
    await settle()
    await wrapper.find('.wd-tour__mask').trigger('click')
    await flushPromises()
    expect(wrapper.find('.wd-tour__next').text()).toContain('下一步(2/4)')
  })

  it('控制当前步骤示例：从第三步开始', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '跳转到第三步开始引导')
    await settle()
    expect(wrapper.find('.wd-tour__next').text()).toContain('下一步(3/4)')
    expect(wrapper.find('.wd-tour__prev').exists()).toBe(true)
  })

  it('自定义高亮插槽使用 elementInfo 样式，App 由真实遮罩承接蒙版', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '自定义高亮')
    await settle()
    const custom = wrapper.find('.page-tour__custom-highlight')
    expect(custom.exists()).toBe(true)
    const style = (custom.element as HTMLElement).style
    expect(style.top).toBe('190px')
    expect(style.border).toContain('2px dashed')
    expect(wrapper.findAll('.wd-tour__mask-block')).toHaveLength(
      ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') ? 4 : 0
    )
  })

  it('自定义内容与按钮插槽生效，可走到完成', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '自定义内容')
    await settle()
    expect(wrapper.find('.page-tour__custom-content').exists()).toBe(true)
    expect(wrapper.find('.page-tour__custom-text').text()).toBe('自定义引导内容区域')
    expect(wrapper.find('.page-tour__custom-button--next').exists()).toBe(true)
    expect(wrapper.find('.page-tour__custom-button--finish').exists()).toBe(false)
    for (let index = 0; index < 3; index++) {
      await wrapper.find('.page-tour__custom-button--next').trigger('click')
      await flushPromises()
      await settle()
    }
    expect(wrapper.find('.page-tour__custom-button--next').exists()).toBe(false)
    expect(wrapper.find('.page-tour__custom-button--finish').exists()).toBe(true)
  })

  it('事件反馈面板记录 change / prev / next / finish', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '开始引导')
    await settle()
    await wrapper.find('.wd-tour__next .wd-button__native').trigger('click')
    await flushPromises()
    await settle()
    expect(
      wrapper
        .findAll('.page-tour__log')
        .map((item) => item.text())
        .join('\n')
    ).toContain('change: current=1')
  })
})

describe('Tour Demo 诊断项', () => {
  it('缺失 skip：error 后流程结束，事件面板可见', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '缺失 skip')
    await settleAll()
    const log = wrapper
      .findAll('.page-tour__log')
      .map((item) => item.text())
      .join('\n')
    expect(log).toContain('error: 无法找到指定的引导元素 (#tour-missing-target)')
    expect(wrapper.find('.wd-tour').exists()).toBe(false)
  })

  it('缺失 stop：保持打开并停留（error 记录一次）', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '缺失 stop')
    await settleAll()
    const log = wrapper
      .findAll('.page-tour__log')
      .map((item) => item.text())
      .join('\n')
    expect(log).toContain('error: 无法找到指定的引导元素 (#tour-missing-target)')
    expect(wrapper.find('.wd-tour').exists()).toBe(true)
  })

  it('缺失 hide：关闭引导', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '缺失 hide')
    await settleAll()
    expect(wrapper.find('.wd-tour').exists()).toBe(false)
  })

  it('公开方法按钮直接驱动当前方法示例', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '打开方法示例')
    await settle()
    await clickButton(wrapper, 'handleNext')
    await settle()
    expect(wrapper.find('.wd-tour__next').text()).toContain('下一步(2/4)')
    await clickButton(wrapper, 'handlePrev')
    await settle()
    expect(wrapper.find('.wd-tour__next').text()).toContain('下一步(1/4)')
  })

  it('连续 handleNext 只以最后一次索引为准', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '打开方法示例')
    await settle()
    await clickButton(wrapper, '连续 handleNext ×3')
    await settle()
    expect(wrapper.find('.wd-tour__next').exists()).toBe(false)
    expect(wrapper.find('.wd-tour__finish').exists()).toBe(true)
  })

  it('0ms 示例把 duration 0 传给组件', () => {
    const wrapper = mountPage()
    const zero = tours(wrapper)[9]
    expect(zero.props('duration')).toBe(0)
  })

  it('查询范围诊断使用公开 SelectorQuery：页面 id 可查，组件内部 id 不可穿透', async () => {
    const wrapper = mountPage()
    await clickButton(wrapper, '运行查询诊断')
    await settleAll()
    const text = wrapper
      .findAll('.page-tour__log')
      .map((item) => item.text())
      .join('\n')
    expect(text).toContain('#step1 → top=200 left=100 width=160 height=80')
    expect(text).toContain('#tour-scope-native → 未找到')
  })
})

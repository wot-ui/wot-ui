import { expectBoxSides, expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdProgress from '../uni_modules/wot-ui-x/components/wd-progress/wd-progress.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { ProgressColor } from '../uni_modules/wot-ui-x/components/wd-progress/types'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
})
beforeEach(() => {
  vi.useFakeTimers()
})

const tokens = resolveTheme()

type StyleHost = { element: Element }
interface HostWrapper {
  get: (selector: string) => StyleHost
  findComponent: (component: unknown) => { props: () => Record<string, unknown> }
}

/** jsdom 会把内联样式解析进 CSSOM，这里按属性读取以避开格式归一化。 */
function css(target: StyleHost, property: string): string {
  return (target.element as HTMLElement).style.getPropertyValue(property)
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb()/rgba() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

const fill = (wrapper: HostWrapper) => wrapper.get('.wd-progress__inner')
const track = (wrapper: HostWrapper) => wrapper.get('.wd-progress__outer')

/** 推进受控定时器并等待 Vue 提交渲染，避免真实等待数秒。 */
async function tick(ms: number) {
  vi.advanceTimersByTime(ms)
  await nextTick()
}

describe('Progress 行为契约（jsdom 仅验证逻辑与结构，不代表 Vapor/原生渲染与动画帧）', () => {
  it('默认 0% 不显示图标，宽度在旧版启动延迟后写入，且不遗留定时任务', async () => {
    const wrapper = mount(WdProgress)
    expect(wrapper.classes()).toContain('wd-progress')
    expect(wrapper.classes()).toContain('is-zero')
    expect(wrapper.get('.wd-progress__label').text()).toBe('0%')
    expect(wrapper.find('.wd-progress__icon').exists()).toBe(false)
    // 旧版先写入 transition-duration，再经过 pause() 才改宽度。
    expect(css(fill(wrapper), 'width')).toBe('0%')
    await tick(34)
    expect(css(fill(wrapper), 'width')).toBe('0%')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('50 与 100 边界按无色分支直接更新宽度，文案立即反映目标值', async () => {
    const wrapper = mount(WdProgress, { props: { percentage: 50 } })
    expect(wrapper.get('.wd-progress__label').text()).toBe('50%')
    expect(css(fill(wrapper), 'width')).toBe('0%')
    // 50% × duration 30ms × 0.001 = 1.5s
    expect(css(fill(wrapper), 'transition-duration')).toBe('1.5s')
    await tick(34)
    expect(css(fill(wrapper), 'width')).toBe('50%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', tokens['primary-6']))
    await wrapper.setProps({ percentage: 100 })
    expect(wrapper.get('.wd-progress__label').text()).toBe('100%')
    await tick(34)
    expect(css(fill(wrapper), 'width')).toBe('100%')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('内置文案三对齐、零态与最小宽度来自映射令牌', async () => {
    const wrapper = mount(WdProgress, {
      props: { percentage: 50, percentPosition: { type: 'inner', align: 'center' } }
    })
    expect(wrapper.classes()).toContain('wd-progress--inner')
    expect(css(track(wrapper), 'height')).toBe('100%')
    expect(css(fill(wrapper), 'min-width')).toBe('34px')
    expect(wrapper.get('.wd-progress__label').classes()).toContain('is-align-center')
    expectBoxSides((wrapper.get('.wd-progress__label').element as HTMLElement).style, 'padding', ['0px', '8px', '0px', '8px'])
    expect(css(wrapper.get('.wd-progress__label'), 'color')).toBe(normalize('color', tokens['text-white']))
    await wrapper.setProps({ percentPosition: { type: 'inner', align: 'left' } })
    expect(wrapper.get('.wd-progress__label').classes()).toContain('is-align-left')
    await wrapper.setProps({ percentPosition: { type: 'inner', align: 'right' } })
    expect(wrapper.get('.wd-progress__label').classes()).toContain('is-align-right')

    // 0% 零态使用独立底色与文字色，不被 0 宽填充吞掉。
    const zero = mount(WdProgress, { props: { percentage: 0, percentPosition: { type: 'inner', align: 'center' } } })
    expect(zero.classes()).toContain('is-zero')
    expect(zero.get('.wd-progress__label').text()).toBe('0%')
    expect(css(fill(zero), 'width')).toBe('0%')
    expect(css(fill(zero), 'min-width')).toBe('34px')
    expect(css(fill(zero), 'background-color')).toBe(normalize('background-color', tokens['primary-2']))
    expect(css(zero.get('.wd-progress__label'), 'color')).toBe(normalize('color', tokens['text-secondary']))
  })

  it('外置文案用主题宽度作为最小宽度，百分比变化时不设固定宽度', async () => {
    const wrapper = mount(WdProgress)
    for (const percentage of [0, 1, 99, 100, 99.99]) {
      await wrapper.setProps({ percentage })
      const label = wrapper.get('.wd-progress__label')
      expect(label.text()).toBe(`${percentage}%`)
      expect(css(label, 'min-width')).toBe('34px')
      expect(css(label, 'width')).toBe('')
    }
  })

  it('外置文案保留间距与排版；部分 percent-position 对象不被补齐字段', async () => {
    const wrapper = mount(WdProgress, { props: { percentage: 50 } })
    const label = wrapper.get('.wd-progress__label')
    expect(css(label, 'margin-left')).toBe('8px')
    expect(css(label, 'font-size')).toBe('14px')
    expect(css(label, 'line-height')).toBe('18px')
    expect(css(label, 'color')).toBe(normalize('color', tokens['text-main']))
    expect(label.classes().some((name) => name.startsWith('is-align-'))).toBe(false)

    // type 缺失时不渲染标签，也不补默认字段。
    await wrapper.setProps({ percentPosition: { align: 'left' } })
    expect(wrapper.find('.wd-progress__label').exists()).toBe(false)
    await wrapper.setProps({ hideText: true, status: 'success' })
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    await wrapper.setProps({ hideText: false, status: undefined })

    // 只传 type 不传 align 时不写对齐类。
    await wrapper.setProps({ percentPosition: { type: 'inner' } })
    expect(wrapper.classes()).toContain('wd-progress--inner')
    expect(wrapper.get('.wd-progress__label').classes()).toContain('wd-progress__label')
    expect(
      wrapper
        .get('.wd-progress__label')
        .classes()
        .some((name) => name.startsWith('is-align-'))
    ).toBe(false)
  })

  it('hideText 与三种 status 的图标名称、颜色和组合优先级', async () => {
    const cases = [
      { status: 'success', name: 'check-circle-fill', color: tokens['success-main'] },
      { status: 'danger', name: 'close-circle-fill', color: tokens['danger-main'] },
      { status: 'warning', name: 'exclamation-circle-fill', color: tokens['warning-main'] }
    ] as const
    for (const item of cases) {
      const wrapper = mount(WdProgress, { props: { percentage: 50, status: item.status, hideText: true } })
      expect(wrapper.classes()).toContain(`wd-progress--${item.status}`)
      expect(wrapper.find('.wd-progress__label').exists()).toBe(false)
      const icon = wrapper.getComponent(WdIcon).props()
      expect(icon.name).toBe(item.name)
      expect(icon.color).toBe(item.color)
      expect(icon.size).toBe('18px')
      // 外置模式下状态色同时用于填充，颜色来自状态映射。
      expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', item.color))
      wrapper.unmount()
    }

    // hideText 无 status 时不额外显示图标。
    const plain = mount(WdProgress, { props: { percentage: 50, hideText: true } })
    expect(plain.find('.wd-progress__icon').exists()).toBe(false)
    expect(plain.find('.wd-progress__label').exists()).toBe(false)
    plain.unmount()

    // 文字优先：未隐藏文字时即使有 status 也不渲染图标。
    const withText = mount(WdProgress, { props: { percentage: 50, status: 'danger' } })
    expect(withText.get('.wd-progress__label').text()).toBe('50%')
    expect(withText.find('.wd-progress__icon').exists()).toBe(false)
    withText.unmount()

    // 内置模式的图标使用内置文案色，不受状态色影响。
    const inner = mount(WdProgress, {
      props: { percentage: 50, status: 'danger', hideText: true, percentPosition: { type: 'inner', align: 'right' } }
    })
    expect(inner.getComponent(WdIcon).props().color).toBe(tokens['text-white'])
    expect(inner.get('.wd-progress__icon').classes()).toContain('is-align-right')
    expectBoxSides((inner.get('.wd-progress__icon').element as HTMLElement).style, 'padding', ['0px', '8px', '0px', '8px'])
    inner.unmount()

    // 外置模式下字符串 color 优先于状态色（旧版内联颜色覆盖状态类）。
    const coloredIcon = mount(WdProgress, {
      props: { percentage: 50, status: 'success', hideText: true, color: '#f50' }
    })
    expect(coloredIcon.getComponent(WdIcon).props().color).toBe('#f50')
    coloredIcon.unmount()

    // 内置零态图标使用零态文字色。
    const zeroIcon = mount(WdProgress, {
      props: { percentage: 0, status: 'warning', hideText: true, percentPosition: { type: 'inner', align: 'center' } }
    })
    expect(zeroIcon.getComponent(WdIcon).props().color).toBe(tokens['text-secondary'])
  })

  it('customClass 与 customStyle 绑定根节点且 customStyle 最终覆盖', () => {
    const wrapper = mount(WdProgress, {
      props: { percentage: 50, customClass: 'page-progress-custom', customStyle: 'height:40px;opacity:0.5;' }
    })
    expect(wrapper.classes()).toContain('page-progress-custom')
    expect(css(wrapper as unknown as StyleHost, 'height')).toBe('40px')
    expect(css(wrapper as unknown as StyleHost, 'opacity')).toBe('0.5')
    expect(wrapper.get('.wd-progress__label').text()).toBe('50%')
  })

  it('嵌套 Provider 的主题覆盖实时作用于轨道、文案与默认填充色', async () => {
    const themeVars = { primary6: '#123456', filledContent: '#F0F0F0', textMain: '#654321' }
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars },
      slots: { default: () => h(WdProgress, { percentage: 50 }) }
    })
    const progress = wrapper.findComponent(WdProgress)
    expectThemeBackground(css(track(progress as unknown as HostWrapper), 'background-color'), 'progress-bg', normalize('background-color', '#F0F0F0'))
    expect(css(fill(progress as unknown as HostWrapper), 'background-color')).toBe(normalize('background-color', '#123456'))
    expect(css(progress.get('.wd-progress__label'), 'color')).toBe(normalize('color', '#654321'))
    await wrapper.setProps({ themeVars: { primary6: '#abcdef', filledContent: '#EEEEEE', textMain: '#111111', progressLabelWidth: '50px' } })
    expect(css(progress.get('.wd-progress__label'), 'min-width')).toBe('50px')
    expect(css(fill(progress as unknown as HostWrapper), 'background-color')).toBe(normalize('background-color', '#abcdef'))
    expect(css(progress.get('.wd-progress__label'), 'color')).toBe(normalize('color', '#111111'))
  })

  it('单色字符串在 50ms 启动延迟后写入目标宽度与颜色', async () => {
    const wrapper = mount(WdProgress, { props: { percentage: 50, color: '#f50', duration: 10 } })
    expect(css(fill(wrapper), 'transition-duration')).toBe('0.5s')
    expect(css(fill(wrapper), 'width')).toBe('0%')
    await tick(49)
    expect(css(fill(wrapper), 'width')).toBe('0%')
    await tick(1)
    expect(css(fill(wrapper), 'width')).toBe('50%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', '#f50'))
    await tick(500)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('空颜色数组走无色分支并保留已有颜色，不重置为默认色', async () => {
    const wrapper = mount(WdProgress, { props: { percentage: 40, color: [] } })
    await tick(34)
    expect(css(fill(wrapper), 'width')).toBe('40%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', tokens['primary-6']))

    // 先渲染单色再切空数组：旧版无色分支不清空 displayColor。
    const colored = mount(WdProgress, { props: { percentage: 50, color: '#f50', duration: 10 } })
    await tick(50)
    expect(css(fill(colored), 'background-color')).toBe(normalize('background-color', '#f50'))
    await colored.setProps({ color: [] })
    await tick(34)
    expect(css(fill(colored), 'background-color')).toBe(normalize('background-color', '#f50'))
  })

  it('字符串分段把 100 等分为断点，前进时逐阶段切换颜色', async () => {
    const colors = [tokens['success-main'], tokens['warning-main'], tokens['danger-main'], tokens['primary-6']]
    const wrapper = mount(WdProgress, { props: { percentage: 50, color: colors, duration: 10 } })
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('25%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', colors[0]))
    // 25% × 10ms 后进入下一阶段，再经过 50ms 启动延迟。
    await tick(250)
    expect(css(fill(wrapper), 'width')).toBe('25%')
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('50%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', colors[1]))
    await tick(300)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('无序对象断点先排序再渲染，且不修改调用方数组', async () => {
    const colorArray: ProgressColor[] = [
      { color: 'red', percentage: 80 },
      { color: 'blue', percentage: 20 }
    ]
    const wrapper = mount(WdProgress, { props: { percentage: 30, color: colorArray, duration: 10 } })
    // 排序发生在拷贝上：调用方顺序保持不变。
    expect(colorArray.map((item) => item.percentage)).toEqual([80, 20])
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('20%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', 'blue'))
    await tick(200)
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('30%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', 'red'))
    expect(colorArray.map((item) => item.percentage)).toEqual([80, 20])
    await tick(300)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('前进跨多个断点、目标超过最后断点、后退与超出最后断点的后退行为', async () => {
    const colors: ProgressColor[] = [
      { color: 'red', percentage: 20 },
      { color: 'blue', percentage: 80 }
    ]
    const wrapper = mount(WdProgress, { props: { percentage: 90, color: colors, duration: 10 } })
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('20%')
    await tick(200)
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('80%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', 'blue'))
    await tick(800)
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('90%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', 'blue'))

    // 先前进到 100，再后退到 90：旧算法没有覆盖 90 的断点，宽度保持 100 不变。
    await wrapper.setProps({ percentage: 100 })
    await tick(50)
    await tick(1000)
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('100%')
    await wrapper.setProps({ percentage: 90 })
    await tick(200)
    expect(css(fill(wrapper), 'width')).toBe('100%')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('目标值未变化时单独修改 color 不刷新已渲染颜色（保留旧限制）', async () => {
    const wrapper = mount(WdProgress, { props: { percentage: 50, color: 'red', duration: 10 } })
    await tick(50)
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', 'red'))
    await tick(600)
    await wrapper.setProps({ color: 'blue' })
    await tick(200)
    expect(css(fill(wrapper), 'width')).toBe('50%')
    expect(css(fill(wrapper), 'background-color')).toBe(normalize('background-color', 'red'))
    expect(wrapper.get('.wd-progress__label').text()).toBe('50%')
  })

  it('duration=0 仍按阶段推进到终态，不产生无限递归或残留任务', async () => {
    const single = mount(WdProgress, { props: { percentage: 100, color: '#f50', duration: 0 } })
    await tick(50)
    expect(css(fill(single), 'width')).toBe('100%')
    expect(css(fill(single), 'background-color')).toBe(normalize('background-color', '#f50'))
    // 阶段等待 0ms 的任务在下一轮定时器才清理，这里显式推进确认收敛。
    await tick(1)
    expect(vi.getTimerCount()).toBe(0)

    const colors = ['red', 'green', 'blue', 'orange']
    const segmented = mount(WdProgress, { props: { percentage: 100, color: colors, duration: 0 } })
    await tick(1000)
    await tick(1)
    expect(css(fill(segmented), 'width')).toBe('100%')
    expect(css(fill(segmented), 'background-color')).toBe(normalize('background-color', 'orange'))
    expect(vi.getTimerCount()).toBe(0)
  })

  it('启动延迟内更新会取消旧任务，阶段中快速反向与连续更新以最后一次为准', async () => {
    const wrapper = mount(WdProgress, { props: { percentage: 100, color: '#f50', duration: 10 } })
    await tick(10)
    await wrapper.setProps({ percentage: 30 })
    await tick(50)
    expect(css(fill(wrapper), 'width')).toBe('30%')
    await tick(300)
    expect(vi.getTimerCount()).toBe(0)

    const colors: ProgressColor[] = [
      { color: 'red', percentage: 50 },
      { color: 'blue', percentage: 100 }
    ]
    const segmented = mount(WdProgress, { props: { percentage: 100, color: colors, duration: 10 } })
    await tick(50)
    expect(css(fill(segmented), 'width')).toBe('50%')
    await tick(100)
    // 阶段尚未完成即反向：取消旧阶段，从当前显示值重新开始。
    await segmented.setProps({ percentage: 20 })
    await tick(50)
    expect(css(fill(segmented), 'width')).toBe('20%')
    await segmented.setProps({ percentage: 60 })
    await tick(50)
    expect(css(fill(segmented), 'width')).toBe('50%')
    await tick(300)
    await tick(50)
    expect(css(fill(segmented), 'width')).toBe('60%')
    expect(css(fill(segmented), 'background-color')).toBe(normalize('background-color', 'blue'))
    await tick(1000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('卸载清理全部定时任务，晚到回调不再写状态', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(WdProgress, { props: { percentage: 100, color: '#f50', duration: 30 } })
    await tick(50)
    expect(vi.getTimerCount()).toBe(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    await tick(5000)
    expect(errorSpy).not.toHaveBeenCalled()
    errorSpy.mockRestore()
  })

  it('非法 percentage 只告警、不静默修正输入值', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const over = mount(WdProgress, { props: { percentage: 101 } })
    expect(errorSpy).toHaveBeenCalledWith('The value of percentage must be between 0 and 100')
    expect(over.get('.wd-progress__label').text()).toBe('101%')
    await tick(34)
    expect(css(fill(over), 'width')).toBe('101%')
    over.unmount()

    const negative = mount(WdProgress, { props: { percentage: -10 } })
    expect(errorSpy).toHaveBeenCalledTimes(2)
    expect(negative.get('.wd-progress__label').text()).toBe('-10%')
    negative.unmount()

    const notNumber = mount(WdProgress, { props: { percentage: Number.NaN } })
    expect(errorSpy).toHaveBeenCalledTimes(3)
    notNumber.unmount()
    errorSpy.mockRestore()
  })

  it('混合颜色数组与 NaN 断点按旧文案抛错，不归一化为宽松格式', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => mount(WdProgress, { props: { percentage: 50, color: ['red', { color: 'blue', percentage: 50 }] as never } })).toThrow(
      'Color must be String or Object with color and percentage'
    )
    expect(() =>
      mount(WdProgress, {
        props: { percentage: 50, color: [{ color: 'red', percentage: Number.NaN }] as ProgressColor[] }
      })
    ).toThrow('All the percentage must can be formatted to Number')
    warnSpy.mockRestore()
  })
})

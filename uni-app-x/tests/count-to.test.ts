import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { h } from 'vue'
import WdCountTo from '../uni_modules/wot-ui-x/components/wd-count-to/wd-count-to.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { CountToExpose } from '../uni_modules/wot-ui-x/components/wd-count-to/types'
import { countToValueAt, formatCountToNumber, normalizeDecimals } from '../uni_modules/wot-ui-x/components/wd-count-to/format'

/**
 * CountTo 契约测试：jsdom + 浏览器 Vue，仅验证数值、格式化、事件与方法契约，
 * 不代表 Vapor 原生渲染或目标平台动画表现。
 */
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const tick = (ms = 33) => vi.advanceTimersByTime(ms)

/** 交给 CSSOM 归一化，使主题里的十六进制颜色可与元素计算值直接比较。 */
function normalize(property: string, value: string) {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

type CountToWrapper = VueWrapper

const textProps = (wrapper: CountToWrapper) => wrapper.findAll('text').map((item) => item.text())
const mainText = (wrapper: CountToWrapper) => textProps(wrapper)[1]
const expose = (wrapper: CountToWrapper) => wrapper.vm as unknown as CountToExpose

describe('CountTo', () => {
  it('默认 props 与结构：三段 text，初始显示 startVal，挂载后发出 mounted', async () => {
    const wrapper = mount(WdCountTo)

    expect(wrapper.classes()).toContain('wd-count-to')
    expect(wrapper.findAll('text')).toHaveLength(3)
    expect(wrapper.props('startVal')).toBe(0)
    expect(wrapper.props('endVal')).toBe(2024)
    expect(wrapper.props('duration')).toBe(3000)
    expect(wrapper.props('autoStart')).toBe(true)
    expect(wrapper.props('decimals')).toBe(0)
    expect(wrapper.props('decimal')).toBe('.')
    expect(wrapper.props('separator')).toBe(',')
    expect(wrapper.props('useEasing')).toBe(true)
    expect(mainText(wrapper)).toBe('0')
    expect(wrapper.emitted('mounted')).toHaveLength(1)

    tick(4000)
    await wrapper.vm.$nextTick()
    expect(mainText(wrapper)).toBe('2,024')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  it('递增：中间值落在区间内，结束时精确等于 endVal 且 finish 一次', async () => {
    const wrapper = mount(WdCountTo, {
      props: { startVal: 100, endVal: 200, duration: 1000, autoStart: false, useEasing: false }
    })
    expect(mainText(wrapper)).toBe('100')

    expose(wrapper).start()
    tick(500)
    await wrapper.vm.$nextTick()
    const middle = Number(mainText(wrapper))
    expect(middle).toBeGreaterThanOrEqual(145)
    expect(middle).toBeLessThanOrEqual(155)

    tick(2000)
    await wrapper.vm.$nextTick()
    expect(mainText(wrapper)).toBe('200')
    expect(wrapper.emitted('finish')).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('递减与负数：startVal > endVal 时向下收敛，负数保留符号与千分位', async () => {
    const down = mount(WdCountTo, { props: { startVal: 100, endVal: 0, duration: 1000 } })
    expect(mainText(down)).toBe('100')
    tick(2000)
    await down.vm.$nextTick()
    expect(mainText(down)).toBe('0')
    down.unmount()

    const negative = mount(WdCountTo, { props: { startVal: 0, endVal: -1234.5, duration: 1000, decimals: 1 } })
    tick(2000)
    await negative.vm.$nextTick()
    expect(mainText(negative)).toBe('-1,234.5')
  })

  it('decimals / decimal / separator 与旧 formatNumber 一致', () => {
    const grouped = mount(WdCountTo, { props: { startVal: 21286.321, endVal: 21286.321, decimals: 2, autoStart: false } })
    expect(mainText(grouped)).toBe('21,286.32')
    grouped.unmount()

    const customDecimal = mount(WdCountTo, { props: { startVal: 10.5, endVal: 10.5, decimals: 2, decimal: ',', autoStart: false } })
    expect(mainText(customDecimal)).toBe('10,50')
    customDecimal.unmount()

    const noSeparator = mount(WdCountTo, { props: { startVal: 21286.321, endVal: 21286.321, decimals: 2, separator: '', autoStart: false } })
    expect(mainText(noSeparator)).toBe('21286.32')
    noSeparator.unmount()

    const zeroDecimals = mount(WdCountTo, { props: { startVal: 186.321, endVal: 186.321, autoStart: false } })
    expect(mainText(zeroDecimals)).toBe('186')
  })

  it('prefix / suffix 使用分隔样式，三个插槽可覆盖默认内容', () => {
    const wrapper = mount(WdCountTo, { props: { startVal: 0, endVal: 100, prefix: '￥', suffix: '%', autoStart: false } })
    expect(textProps(wrapper)).toEqual(['￥', '0', '%'])
    wrapper.unmount()

    const slots = mount(WdCountTo, {
      slots: {
        prefix: '<view class="custom-prefix">prefix</view>',
        default: '<view class="custom-number">number</view>',
        suffix: '<view class="custom-suffix">suffix</view>'
      }
    })
    expect(slots.findAll('text')).toHaveLength(0)
    expect(slots.find('.custom-prefix').exists()).toBe(true)
    expect(slots.find('.custom-number').exists()).toBe(true)
    expect(slots.find('.custom-suffix').exists()).toBe(true)
  })

  it('useEasing 开关产生不同中间值，终值都精确', async () => {
    const easing = mount(WdCountTo, { props: { startVal: 0, endVal: 100, duration: 1000, autoStart: false, useEasing: true } })
    const linear = mount(WdCountTo, { props: { startVal: 0, endVal: 100, duration: 1000, autoStart: false, useEasing: false } })

    expose(easing).start()
    expose(linear).start()
    tick(500)
    await easing.vm.$nextTick()
    await linear.vm.$nextTick()

    const easingValue = Number(mainText(easing))
    const linearValue = Number(mainText(linear))
    expect(easingValue).toBeGreaterThan(linearValue)
    expect(easingValue).toBeGreaterThan(90)
    expect(linearValue).toBeGreaterThanOrEqual(45)
    expect(linearValue).toBeLessThanOrEqual(55)

    tick(2000)
    await easing.vm.$nextTick()
    await linear.vm.$nextTick()
    expect(mainText(easing)).toBe('100')
    expect(mainText(linear)).toBe('100')
  })

  it('duration = 0 直接显示精确终值，不产生 NaN/Infinity，finish 只触发一次', () => {
    const wrapper = mount(WdCountTo, { props: { startVal: 100, endVal: 500, duration: 0 } })

    expect(mainText(wrapper)).toBe('500')
    expect(mainText(wrapper)).not.toMatch(/NaN|Infinity/)
    expect(wrapper.emitted('finish')).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)

    expose(wrapper).start()
    expect(wrapper.emitted('finish')).toHaveLength(1)

    expose(wrapper).reset()
    // reset 开启新一轮，0 时长会再次立即结束。
    expect(wrapper.emitted('finish')).toHaveLength(2)
    wrapper.unmount()

    const negative = mount(WdCountTo, { props: { startVal: 0, endVal: 7, duration: -100, decimals: 2 } })
    expect(mainText(negative)).toBe('7.00')
    expect(mainText(negative)).not.toMatch(/NaN|Infinity/)
  })

  it('start / pause / reset 可重复调用且只有一个循环', async () => {
    const wrapper = mount(WdCountTo, {
      props: { startVal: 1000, endVal: 9999.32, duration: 3000, decimals: 3, autoStart: false }
    })
    const vm = expose(wrapper)
    expect(mainText(wrapper)).toBe('1,000.000')

    vm.start()
    vm.start()
    expect(vi.getTimerCount()).toBe(1)
    tick(500)
    await wrapper.vm.$nextTick()
    const running = mainText(wrapper)
    expect(Number(running.replace(/,/g, ''))).toBeGreaterThan(1000)

    vm.pause()
    expect(vi.getTimerCount()).toBe(0)
    tick(1000)
    await wrapper.vm.$nextTick()
    expect(mainText(wrapper)).toBe(running)

    vm.start()
    tick(500)
    await wrapper.vm.$nextTick()
    expect(Number(mainText(wrapper).replace(/,/g, ''))).toBeGreaterThan(Number(running.replace(/,/g, '')))

    vm.reset()
    await wrapper.vm.$nextTick()
    expect(mainText(wrapper)).toBe('1,000.000')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('autoStart 为 true 时 reset 会重新开始，startVal/endVal/duration 变化会重设', async () => {
    const wrapper = mount(WdCountTo, { props: { startVal: 0, endVal: 100, duration: 3000, autoStart: true } })
    tick(500)
    expose(wrapper).reset()
    await wrapper.vm.$nextTick()
    expect(mainText(wrapper)).toBe('0')
    expect(vi.getTimerCount()).toBe(1)

    await wrapper.setProps({ endVal: 200 })
    expect(mainText(wrapper)).toBe('0')
    tick(4000)
    await wrapper.vm.$nextTick()
    expect(mainText(wrapper)).toBe('200')

    await wrapper.setProps({ startVal: 50, endVal: 60, duration: 100 })
    expect(mainText(wrapper)).toBe('50')
    tick(1000)
    await wrapper.vm.$nextTick()
    expect(mainText(wrapper)).toBe('60')
  })

  it('type / color 应用到三段 text，未知类型不阻断渲染', () => {
    const typed = mount(WdCountTo, { props: { type: 'primary' } })
    typed.findAll<HTMLElement>('text').forEach((item) => expect(item.element.style.color).toBe(normalize('color', resolveTheme()['primary-6'])))
    typed.unmount()

    const colored = mount(WdCountTo, { props: { color: '#ff0000' } })
    colored.findAll<HTMLElement>('text').forEach((item) => expect(item.element.style.color).toBe('rgb(255, 0, 0)'))
  })

  it('主体与分隔文本显式使用令牌字号/行高，不依赖外层 font-size', () => {
    const wrapper = mount(WdCountTo)
    const [prefix, main, suffix] = wrapper.findAll<HTMLElement>('text')

    expect(main.element.style.fontSize).toBe(resolveTheme()['count-to-text-font-size'])
    expect(main.element.style.lineHeight).toBe(resolveTheme()['count-to-text-line-height'])
    expect(prefix.element.style.fontSize).toBe('12px')
    expect(prefix.element.style.lineHeight).toBe('18px')
    expect(suffix.element.style.fontSize).toBe('12px')
    expect(suffix.element.style.lineHeight).toBe('18px')
  })

  it('深色主题下默认 type 的文字颜色跟随主题令牌解析', () => {
    const wrapper = mount({ render: () => h(WdConfigProvider, { theme: 'dark' }, () => h(WdCountTo)) })
    const main = wrapper.findAll<HTMLElement>('text')[1].element
    expect(main.style.getPropertyValue('color')).toBe(normalize('color', resolveTheme('dark')['text-auxiliary']))
  })

  it('ConfigProvider 的 CountTo 主体字号与行高覆盖传给 text', () => {
    const wrapper = mount({
      render: () => h(WdConfigProvider, { themeVars: { countToTextFontSize: '23px', countToTextLineHeight: '29px' } }, () => h(WdCountTo))
    })
    const main = wrapper.findAll<HTMLElement>('text')[1]
    expect(main.element.style.fontSize).toBe('23px')
    expect(main.element.style.lineHeight).toBe('29px')
  })

  it('前后缀字号和行高独立接受组件令牌覆盖', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { countToSeparatorTextFontSize: '17px', countToSeparatorTextLineHeight: '25px' } },
      slots: { default: () => h(WdCountTo, { prefix: '￥', suffix: '%' }) }
    })
    const texts = wrapper.findAll<HTMLElement>('text')
    for (const index of [0, 2]) {
      expect(texts[index].element.style.fontSize).toBe('17px')
      expect(texts[index].element.style.lineHeight).toBe('25px')
    }
  })

  it('customClass / customStyle 落在根节点，卸载后不再回调', async () => {
    const onFinish = vi.fn()
    const wrapper = mount(WdCountTo, {
      props: { startVal: 0, endVal: 100, duration: 3000, customClass: 'my-count-to', customStyle: 'font-size:24px;' },
      attrs: { onFinish }
    })
    expect(wrapper.classes()).toContain('my-count-to')
    // jsdom 会把内联样式归一化进 CSSOM，这里按属性读取。
    expect((wrapper.element as HTMLElement).style.getPropertyValue('font-size')).toBe('24px')

    tick(500)
    await wrapper.vm.$nextTick()
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    tick(5000)
    expect(onFinish).not.toHaveBeenCalled()
  })
})

describe('CountTo 纯函数边界（与组件相同的收敛规则）', () => {
  it('decimals 收敛到 0–100 的整数，非法值不抛 RangeError', () => {
    expect(normalizeDecimals(-1)).toBe(0)
    expect(normalizeDecimals(2.7)).toBe(2)
    expect(normalizeDecimals(Number.NaN)).toBe(0)
    expect(normalizeDecimals(1000)).toBe(100)
  })

  it('数值格式化处理 NaN、负数与自定义分隔符', () => {
    expect(formatCountToNumber(Number.NaN, 0, '.', ',')).toBe('0')
    expect(formatCountToNumber(-1234.5, 1, '.', ',')).toBe('-1,234.5')
    expect(formatCountToNumber(21286.321, 2, '.', ',')).toBe('21,286.32')
    expect(formatCountToNumber(21286.321, 2, ',', '.')).toBe('21.286,32')
    expect(formatCountToNumber(999, 0, '.', '')).toBe('999')
    expect(formatCountToNumber(1234567, 0, '.', '0')).toBe('102340567')
    expect(formatCountToNumber(1234567, 0, '.', '$&')).toBe('1$&234$&567')
  })

  it('duration 为 0、剩余为 0 或输入非有限数时返回精确终值', () => {
    expect(countToValueAt({ startVal: 0, endVal: 2024, duration: 0, remain: 0, useEasing: true })).toBe(2024)
    expect(countToValueAt({ startVal: 100, endVal: 0, duration: 1000, remain: 0, useEasing: true })).toBe(0)
    expect(countToValueAt({ startVal: Number.NaN, endVal: 7, duration: 1000, remain: 500, useEasing: false })).toBeGreaterThanOrEqual(0)
    expect(countToValueAt({ startVal: 0, endVal: 100, duration: 1000, remain: 1000, useEasing: true })).toBe(0)
    expect(countToValueAt({ startVal: 0, endVal: 100, duration: 1000, remain: 0, useEasing: true })).toBe(100)
  })
})

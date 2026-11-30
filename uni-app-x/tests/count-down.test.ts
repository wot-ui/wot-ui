import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import WdCountDown from '../uni_modules/wot-ui-x/components/wd-count-down/wd-count-down.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { getStyleValue } from '../uni_modules/wot-ui-x/common/props'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { CountDownExpose } from '../uni_modules/wot-ui-x/components/wd-count-down/types'
import type { CountdownCurrent } from '../uni_modules/wot-ui-x/components/wd-count-down/countdown-timer'

/**
 * CountDown 契约测试：jsdom + 浏览器 Vue，仅验证 props / 事件 / 方法与清理逻辑，
 * 不代表 Vapor 原生渲染、插槽作用域或目标平台计时精度。
 */
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const tick = (ms = 33) => vi.advanceTimersByTime(ms)
const expose = (wrapper: { vm: unknown }) => wrapper.vm as unknown as CountDownExpose

/** 交给 CSSOM 归一化，使主题里的十六进制颜色可与元素计算值直接比较。 */
function normalize(property: string, value: string) {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

describe('CountDown', () => {
  it('默认属性为 millisecond=false、format=HH:mm:ss、autoStart=true，30 小时折算进小时位', () => {
    const wrapper = mount(WdCountDown, { props: { time: 30 * 60 * 60 * 1000 } })

    expect(wrapper.classes()).toContain('wd-count-down')
    expect(wrapper.props('millisecond')).toBe(false)
    expect(wrapper.props('format')).toBe('HH:mm:ss')
    expect(wrapper.props('autoStart')).toBe(true)
    expect(wrapper.get('.wd-count-down__text').text()).toBe('30:00:00')
    expect(vi.getTimerCount()).toBe(1)
  })

  it('自定义格式与毫秒渲染按旧 parseFormat 输出', () => {
    const day = mount(WdCountDown, { props: { time: 86400000, format: 'DD 天 HH 时 mm 分 ss 秒' } })
    expect(day.text()).toBe('01 天 00 时 00 分 00 秒')
    day.unmount()

    const minute = mount(WdCountDown, { props: { time: 60000, format: 'mm:ss' } })
    expect(minute.text()).toBe('01:00')
    minute.unmount()

    const second = mount(WdCountDown, { props: { time: 1000, format: 'ss' } })
    expect(second.text()).toBe('01')
    second.unmount()

    const ms = mount(WdCountDown, { props: { time: 1500, format: 'ss:SSS', millisecond: true } })
    expect(ms.text()).toBe('01:500')
    ms.unmount()

    const thirtyHours = mount(WdCountDown, { props: { time: 30 * 60 * 60 * 1000, format: 'HH:mm:ss:SS', millisecond: true } })
    expect(thirtyHours.text()).toBe('30:00:00:00')
  })

  it('change 载荷包含 days/hours/total/minutes/seconds/milliseconds，非毫秒模式跨秒才更新', async () => {
    const wrapper = mount(WdCountDown, { props: { time: 3000 } })
    expect(wrapper.emitted('change')).toBeFalsy()

    tick()
    await wrapper.vm.$nextTick()
    const changes = wrapper.emitted('change') as unknown as Array<[CountdownCurrent]>
    expect(changes).toHaveLength(1)
    expect(changes[0][0]).toEqual({ days: 0, hours: 0, total: 2967, minutes: 0, seconds: 2, milliseconds: 967 })
    expect(wrapper.get('.wd-count-down__text').text()).toBe('00:00:02')

    // 同一秒内的 tick 不重复 emit。
    tick(100)
    expect(wrapper.emitted('change')).toHaveLength(1)

    tick(1000)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toHaveLength(2)
    expect(wrapper.get('.wd-count-down__text').text()).toBe('00:00:01')
  })

  it('finish 在同一轮只触发一次，reset 后开启新一轮', async () => {
    const wrapper = mount(WdCountDown, { props: { time: 1000 } })

    tick(1500)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('finish')).toHaveLength(1)
    expect(wrapper.get('.wd-count-down__text').text()).toBe('00:00:00')

    expose(wrapper).start()
    tick(1500)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('finish')).toHaveLength(1)

    expose(wrapper).reset()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.wd-count-down__text').text()).toBe('00:00:01')
    tick(1500)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('finish')).toHaveLength(2)
  })

  it('重复 start 只有一个循环，pause 后停止回调，恢复后从剩余时间继续', async () => {
    const wrapper = mount(WdCountDown, { props: { time: 3000, autoStart: false, format: 'ss' } })
    const vm = expose(wrapper)

    expect(wrapper.text()).toBe('03')
    tick(1000)
    expect(wrapper.emitted('change')).toBeFalsy()

    vm.start()
    vm.start()
    expect(vi.getTimerCount()).toBe(1)
    tick()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.text()).toBe('02')

    vm.pause()
    expect(vi.getTimerCount()).toBe(0)
    tick(2000)
    expect(wrapper.emitted('change')).toHaveLength(1)

    vm.start()
    // 非毫秒模式只在跨秒时更新，恢复后需要跨过整秒才会再次 emit。
    tick(1000)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toHaveLength(2)

    vm.reset()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('03')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('autoStart 为 true 时 reset 后自动继续，为 false 时停在初始值并可再次 start', async () => {
    const auto = mount(WdCountDown, { props: { time: 3000, format: 'ss' } })
    tick(1000)
    expose(auto).reset()
    await auto.vm.$nextTick()
    expect(auto.text()).toBe('03')
    expect(vi.getTimerCount()).toBe(1)
    tick(1000)
    await auto.vm.$nextTick()
    expect(Number(auto.text())).toBeLessThan(3)
    auto.unmount()

    const manual = mount(WdCountDown, { props: { time: 3000, autoStart: false, format: 'ss' } })
    tick(1000)
    expose(manual).reset()
    await manual.vm.$nextTick()
    expect(manual.text()).toBe('03')
    expect(vi.getTimerCount()).toBe(0)
    expose(manual).start()
    expect(vi.getTimerCount()).toBe(1)
  })

  it('time 变化按最新值重设并重新开始', async () => {
    const wrapper = mount(WdCountDown, { props: { time: 1000, format: 'ss' } })
    expect(wrapper.text()).toBe('01')

    await wrapper.setProps({ time: 2000 })
    expect(wrapper.text()).toBe('02')
    expect(vi.getTimerCount()).toBe(1)
  })

  it('0 与负数时长显示 00:00:00 且只 finish 一次，不出现 NaN/Infinity', () => {
    const zero = mount(WdCountDown, { props: { time: 0 } })
    expect(zero.text()).toBe('00:00:00')
    expect(zero.text()).not.toMatch(/NaN|Infinity/)
    expect(zero.emitted('finish')).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
    expect((zero.emitted('change') as unknown as Array<[CountdownCurrent]>)[0][0].total).toBe(0)

    expose(zero).start()
    expect(zero.emitted('finish')).toHaveLength(1)
    zero.unmount()

    const negative = mount(WdCountDown, { props: { time: -100, format: 'ss:SSS', millisecond: true } })
    expect(negative.text()).toBe('00:000')
    expect(negative.text()).not.toMatch(/NaN|Infinity/)
    expect(negative.emitted('finish')).toHaveLength(1)
  })

  it('默认插槽接收 { current } 并随 change 更新，有插槽时不渲染内置文本', async () => {
    const wrapper = mount(WdCountDown, {
      props: { time: 60000 },
      slots: {
        default: ({ current }: { current: CountdownCurrent }) =>
          h('view', { class: 'slot-current' }, [
            h('text', { class: 'slot-minutes' }, String(current.minutes)),
            h('text', { class: 'slot-seconds' }, String(current.seconds))
          ])
      }
    })

    expect(wrapper.find('.wd-count-down__text').exists()).toBe(false)
    expect(wrapper.get('.slot-minutes').text()).toBe('1')
    expect(wrapper.get('.slot-seconds').text()).toBe('0')

    tick()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.slot-minutes').text()).toBe('0')
    expect(wrapper.get('.slot-seconds').text()).toBe('59')
  })

  it('卸载后取消定时器，不再有 change/finish 回调', async () => {
    const onChange = vi.fn()
    const onFinish = vi.fn()
    const wrapper = mount(WdCountDown, { props: { time: 3000 }, attrs: { onChange, onFinish } })
    tick()
    await wrapper.vm.$nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
    tick(5000)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('customClass 与 customStyle 落在根节点，文字样式覆盖也同步到内置文本', () => {
    const wrapper = mount(WdCountDown, {
      props: {
        time: 1000,
        customClass: 'custom-count-down',
        customStyle: 'margin-top:8px;color:#123456;font-size:22px;line-height:24px;'
      }
    })
    expect(wrapper.classes()).toContain('custom-count-down')
    // jsdom 会把内联样式归一化进 CSSOM，这里按属性读取。
    expect((wrapper.element as HTMLElement).style.getPropertyValue('margin-top')).toBe('8px')
    // 原版正文继承根样式；x 将受控的颜色/字号/行高显式同步到原生 text。
    const text = wrapper.get('.wd-count-down__text').element as HTMLElement
    expect(text.style.getPropertyValue('font-size')).toBe('22px')
    expect(text.style.getPropertyValue('line-height')).toBe('24px')
    expect(text.style.getPropertyValue('color')).toBe(normalize('color', '#123456'))
  })

  it('深色主题下文字颜色跟随主题令牌解析', () => {
    const wrapper = mount({
      render: () => h(WdConfigProvider, { theme: 'dark' }, () => h(WdCountDown, { time: 1000 }))
    })
    const text = wrapper.get('.wd-count-down__text').element as HTMLElement
    expect(text.style.getPropertyValue('color')).toBe(normalize('color', resolveTheme('dark')['count-down-text-color']))
  })

  it('ConfigProvider 的 CountDown 组件令牌覆盖传给内置文本', () => {
    const wrapper = mount({
      render: () =>
        h(WdConfigProvider, { themeVars: { countDownTextColor: '#123456', countDownFontSize: '20px' } }, () => h(WdCountDown, { time: 1000 }))
    })
    const text = wrapper.get('.wd-count-down__text').element as HTMLElement
    expect(text.style.getPropertyValue('color')).toBe(normalize('color', '#123456'))
    expect(text.style.getPropertyValue('font-size')).toBe('20px')
  })
})

describe('文字 customStyle 声明优先级', () => {
  it('后置覆盖与 important 不把标记传给原生文字属性', () => {
    expect(getStyleValue('color:red;color:blue', 'color')).toBe('blue')
    expect(getStyleValue('color:red !important;color:blue', 'color')).toBe('red')
    expect(getStyleValue('background-color:red;COLOR: blue', 'color')).toBe('blue')
  })
})

import { supportsCssPilot } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme, type ThemeToken } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})
async function startTouch(element: Element) {
  // 从命中层派发事件，验证外层视觉容器接收触摸。
  const event = new Event('touchstart', { bubbles: true })
  Object.defineProperty(event, 'touches', { value: [{ clientX: 10, clientY: 10 }] })
  element.dispatchEvent(event)
  await nextTick()
}
const cssColor = (value: string) => {
  const element = document.createElement('div')
  element.style.color = value
  return element.style.color
}
async function advance(ms: number) {
  vi.advanceTimersByTime(ms)
  await nextTick()
}

// 颜色映射来自旧 wd-button/index.scss 的 button-types / button-variants。
describe.each(['light', 'dark'] as const)('Button %s 点击态', (theme) => {
  const tokens = resolveTheme(theme)
  for (const type of ['primary', 'success', 'info', 'warning', 'danger'] as const) {
    it.each(['base', 'plain', 'dashed', 'soft', 'subtle', 'text'] as const)(`${type} / %s 与旧版色值映射一致`, async (variant) => {
      const wrapper = mount(WdConfigProvider, {
        props: { theme },
        slots: { default: () => h(WdButton, { type, variant, text: '按钮', icon: 'add' }) }
      })
      const button = wrapper.getComponent(WdButton)
      const root = button.element as HTMLElement
      const text = button.get<HTMLElement>('.wd-button__text')
      const token = (suffix: string) => tokens[`button-${type}-${suffix}` as ThemeToken]
      const bg = variant === 'base' ? 'bg' : variant === 'soft' || variant === 'subtle' ? 'soft-bg' : 'plain-bg'
      const expectedBackground = (suffix: string) =>
        supportsCssPilot && type === 'primary' && variant === 'base'
          ? `var(--wot-button-primary-${suffix}, ${token(suffix)})`
          : cssColor(token(suffix))
      const hasBorder = ['plain', 'dashed', 'subtle'].includes(variant)
      const normalColor = variant === 'base' && type !== 'info' ? tokens['button-main-color'] : token('color')
      const activeColor = variant === 'base' ? normalColor : token('color-active')
      expect(root.style.backgroundColor).toBe(expectedBackground(bg))
      await startTouch(button.get('button').element)
      await advance(19)
      expect(root.style.backgroundColor).toBe(expectedBackground(bg))
      await advance(1)
      expect(root.style.backgroundColor).toBe(expectedBackground(`${bg}-active`))
      expect(text.element.style.color).toBe(cssColor(activeColor))
      expect(button.getComponent(WdIcon).props('color')).toBe(activeColor)
      expect(root.style.opacity).toBe('')
      if (hasBorder) expect(root.style.borderColor).toBe(cssColor(token('plain-border-active')))
      await button.get('button').trigger('touchend')
      await advance(69)
      expect(root.style.backgroundColor).toBe(expectedBackground(`${bg}-active`))
      await advance(1)
      expect(root.style.backgroundColor).toBe(expectedBackground(bg))
      expect(text.element.style.color).toBe(cssColor(normalColor))
      if (hasBorder) expect(root.style.borderColor).toBe(cssColor(token('plain-border')))
    })
  }
})

describe('Button 点击态生命周期', () => {
  it('自定义主题激活色与 hover 时间生效，快速轻点仍反馈，且只派发一次点击', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { buttonPrimaryPlainBgActive: '#123456', buttonPrimaryColorActive: '#345678', buttonPrimaryPlainBorderActive: '#567890' } },
      slots: { default: () => h(WdButton, { variant: 'plain', text: '提交', hoverStartTime: 100, hoverStayTime: 200 }) }
    })
    const button = wrapper.getComponent(WdButton)
    const root = button.element as HTMLElement
    const normal = root.style.backgroundColor
    await startTouch(button.get('button').element)
    await button.get('button').trigger('touchend')
    await button.get('button').trigger('click')
    await advance(99)
    expect(root.style.backgroundColor).toBe(normal)
    await advance(1)
    expect(root.style.backgroundColor).toBe('rgb(18, 52, 86)')
    expect(root.style.borderColor).toBe('rgb(86, 120, 144)')
    expect(button.get<HTMLElement>('.wd-button__text').element.style.color).toBe('rgb(52, 86, 120)')
    await advance(200)
    expect(root.style.backgroundColor).toBe(normal)
    expect(button.emitted('click')).toHaveLength(1)
  })

  it.each(['touchcancel', 'touchmove'])('%s 取消待激活及已激活状态', async (event) => {
    const button = mount(WdButton, { props: { text: '提交' } })
    const root = button.element as HTMLElement
    const normal = root.style.backgroundColor
    for (const delay of [0, 20]) {
      await startTouch(button.get('button').element)
      await advance(delay)
      await button.get('button').trigger(event)
      await advance(200)
      expect(root.style.backgroundColor).toBe(normal)
      expect(vi.getTimerCount()).toBe(0)
    }
  })

  it.each(['disabled', 'loading'] as const)('%s 阻止及清除点击态，恢复后没有延迟残留', async (state) => {
    const button = mount(WdButton, { props: { text: '提交' } })
    const root = button.element as HTMLElement
    const normal = root.style.backgroundColor
    for (const delay of [0, 20]) {
      await startTouch(button.get('button').element)
      await advance(delay)
      await button.setProps({ [state]: true })
      await startTouch(button.get('button').element)
      await advance(200)
      expect(root.style.backgroundColor).toBe(normal)
      await button.setProps({ [state]: false })
      await advance(200)
      expect(root.style.backgroundColor).toBe(normal)
    }
  })

  it('连续按下重置旧定时器，卸载清理待激活任务', async () => {
    const button = mount(WdButton)
    const root = button.element as HTMLElement
    await startTouch(button.get('button').element)
    await advance(20)
    const active = root.style.backgroundColor
    await button.get('button').trigger('touchend')
    await advance(50)
    await startTouch(button.get('button').element)
    await advance(30)
    expect(root.style.backgroundColor).toBe(active)
    button.unmount()
    expect(vi.getTimerCount()).toBe(0)
    const pending = mount(WdButton)
    await startTouch(pending.get('button').element)
    pending.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('hairline 与自定义样式遵循旧版边框和覆盖优先级', async () => {
    const button = mount(WdButton, { props: { variant: 'plain', hairline: true, customStyle: 'background-color: #abcdef;' } })
    const root = button.element as HTMLElement
    const border = root.style.borderColor
    await startTouch(button.get('button').element)
    await advance(20)
    expect(root.style.borderColor).toBe(border)
    expect(root.style.backgroundColor).toBe('rgb(171, 205, 239)')
  })

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'h5')('Web 鼠标按下/移出/松开生效，触摸合成鼠标不重复反馈', async () => {
    const button = mount(WdButton)
    const root = button.element as HTMLElement
    const normal = root.style.backgroundColor
    await button.get('button').trigger('mousedown', { button: 0 })
    await advance(20)
    expect(root.style.backgroundColor).not.toBe(normal)
    await button.trigger('mouseleave')
    expect(root.style.backgroundColor).toBe(normal)
    await startTouch(button.get('button').element)
    await advance(20)
    await button.get('button').trigger('touchend')
    await advance(70)
    await button.get('button').trigger('mousedown', { button: 0 })
    await button.get('button').trigger('mouseup')
    await advance(100)
    expect(root.style.backgroundColor).toBe(normal)
  })
})

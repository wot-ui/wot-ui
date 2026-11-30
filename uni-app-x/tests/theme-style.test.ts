import { describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef, watchEffect } from 'vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { isThemeStyleEnabled, themeStyleClass, themeStyleFallback } from '../uni_modules/wot-ui-x/styles/theme-style'

const gate = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: gate }))
const use = ['button-primary-bg', 'button.root', 'background-color', '.wd-button--primary'] as const

describe('SCSS 与具体值兼容路径', () => {
  it('CSS 路径不订阅整张主题，具体值路径仍按当前快照读取和保留空值', async () => {
    gate.clear()
    gate.add('button.root|button-primary-bg|background-color|.wd-button--primary')
    const tokens = shallowRef(resolveTheme())
    const source = vi.fn(() => tokens.value)
    const evaluate = vi.fn(() => [themeStyleClass(source, ...use), themeStyleFallback(source, ...use)])
    const stop = watchEffect(evaluate)
    try {
      expect(evaluate).toHaveReturnedWith(['wd-button--primary', {}])
      expect(source).not.toHaveBeenCalled()
      tokens.value = resolveTheme('dark', { buttonPrimaryBg: '#123456' })
      await nextTick()
      expect(evaluate).toHaveBeenCalledTimes(1)
      expect(source).not.toHaveBeenCalled()
      gate.clear()
      expect(themeStyleFallback(source, ...use)).toEqual({ 'background-color': '#123456' })
      expect(themeStyleClass(source, ...use)).toBe('wd-button--primary')
      tokens.value = resolveTheme('dark', { buttonPrimaryBg: '' })
      expect(themeStyleFallback(source, ...use)).toEqual({ 'background-color': '' })
      expect(themeStyleClass(source, ...use)).toBe('')
    } finally {
      stop()
      gate.clear()
    }
  })

  it('显式完整属性停用竞争类，部分长写不会接管整个简写的其余值', () => {
    const tokens = resolveTheme()
    gate.clear()
    gate.add('button.root|button-primary-bg|background-color|.wd-button--primary')
    expect(themeStyleFallback(tokens, ...use)).toEqual({})
    expect(themeStyleClass(tokens, ...use, 'BACKGROUND-COLOR: #234567 !important;')).toBe('')
    expect(themeStyleClass(tokens, ...use, 'background:#234567;')).toBe('')
    expect(themeStyleClass(tokens, ...use, 'height:48px;')).toBe('wd-button--primary')
    expect(themeStyleClass(tokens, ...use, 'background-color:#234567;')).toBe('')
    const radius = ['popup-radius', 'popup.panel', 'border-top-left-radius', '.wd-popup__panel--radius-top-left'] as const
    gate.add('popup.panel|popup-radius|border-top-left-radius|.wd-popup__panel--radius-top-left')
    expect(themeStyleClass(tokens, ...radius, 'border-radius:3px;')).toBe('')
    gate.add('button.root|button-padding-medium|padding|.wd-button--padding-medium')
    expect(themeStyleClass(tokens, 'button-padding-medium', 'button.root', 'padding', '.wd-button--padding-medium', 'padding-left:3px;')).toBe(
      'wd-button--padding-medium'
    )
    expect(themeStyleClass(tokens, ...use)).toBe('wd-button--primary')
    gate.clear()
  })
  it('兼容空值不重新触发静态默认；CSS 路径仍保留消费类以接受局部变量', () => {
    gate.clear()
    const tokens = resolveTheme('light', { buttonPrimaryBg: '' })
    expect(themeStyleFallback(tokens, ...use)).toEqual({ 'background-color': '' })
    expect(themeStyleClass(tokens, ...use)).toBe('')
    gate.add('button.root|button-primary-bg|background-color|.wd-button--primary')
    expect(themeStyleClass(tokens, ...use)).toBe('wd-button--primary')
    expect(themeStyleFallback(tokens, ...use)).toEqual({})
    gate.clear()
  })
  it('未启用落点跟随三级覆盖、深色和撤销，只输出当前所需属性', () => {
    gate.clear()
    for (const [mode, vars] of [
      ['light', {}],
      ['dark', {}],
      ['dark', { blue6: '#135790' }],
      ['dark', { primary6: '#246801' }],
      ['dark', { primary6: '#246801', buttonPrimaryBg: '#abcdef' }],
      ['dark', { primary6: '#246801' }]
    ] as const) {
      const tokens = resolveTheme(mode, vars)
      expect(themeStyleFallback(tokens, ...use)).toEqual({ 'background-color': tokens['button-primary-bg'] })
    }
    expect(themeStyleFallback(resolveTheme(), ...use, '#123456')).toEqual({ 'background-color': '#123456' })
    expect(() => themeStyleFallback(resolveTheme(), ...use, 'var(--other)')).toThrow('具体值')
  })
  it('已启用落点不输出默认内联；同名键用于其他节点或属性仍具体值', () => {
    gate.clear()
    gate.add('button.root|button-primary-bg|background-color|.wd-button--primary')
    const tokens = resolveTheme('dark', { buttonPrimaryBg: '#abcdef' })
    expect(isThemeStyleEnabled(...use)).toBe(true)
    expect(themeStyleFallback(tokens, ...use)).toEqual({})
    expect(themeStyleFallback(tokens, use[0], 'button.other', use[2], use[3])).toEqual({ 'background-color': '#abcdef' })
    expect(themeStyleFallback(tokens, use[0], use[1], 'color', use[3])).toEqual({ color: '#abcdef' })
    expect(themeStyleFallback(tokens, use[0], use[1], use[2], '.wd-button__text')).toEqual({ 'background-color': '#abcdef' })
    gate.clear()
  })
})

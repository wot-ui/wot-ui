import { describe, expect, it } from 'vitest'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

describe('第二十一轮组件主题覆盖', () => {
  it.each(['light', 'dark'] as const)('%s 主题将组件覆盖解析为实际值', (mode) => {
    const theme = resolveTheme(mode, {
      datetimePickerTitleColor: '#123456',
      datetimePickerPopupRadius: '30px 30px 0px 0px',
      indexBarIndexBorderRadius: '3px',
      indexAnchorZIndex: '7',
      indexBarCurrentIndexZIndex: '20',
      circleTextColor: '#abcdef',
      circleTextFontSize: '22px'
    })
    expect(theme['datetime-picker-title-color']).toBe('#123456')
    expect(theme['datetime-picker-popup-radius']).toBe('30px 30px 0px 0px')
    expect(theme['index-bar-index-border-radius']).toBe('3px')
    expect(theme['index-anchor-z-index']).toBe('7')
    expect(theme['index-bar-current-index-z-index']).toBe('20')
    expect(theme['circle-text-color']).toBe('#abcdef')
    expect(theme['circle-text-font-size']).toBe('22px')
  })
})

import { describe, expect, it } from 'vitest'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { resolveCalendarViewTokens, resolvePanelMetrics } from '../uni_modules/wot-ui-x/components/wd-calendar-view/local-tokens'

describe('第二十三轮生成令牌与测量依赖', () => {
  it.each(['light', 'dark'] as const)('%s 主题组件覆盖不被基础默认值覆盖，撤销后恢复', (mode) => {
    const base = resolveTheme(mode)
    const theme = resolveTheme(mode, {
      calendarViewDayHeight: '72px',
      calendarViewItemMarginBottom: '6px',
      calendarViewColorActive: '#123456',
      tableCellPadding: '12px 8px',
      tableCellFontSize: '18px',
      tableCellLineHeight: '28px',
      tableBg: '#234567',
      tourPopoverBg: '#345678',
      tourPopoverMinWidth: '200px',
      tourZIndex: '999',
      tourHighlightShadowColor: 'rgba(1,2,3,0.4)'
    })
    const calendar = resolveCalendarViewTokens(theme)
    expect(theme['calendar-view-color-active']).toBe('#123456')
    expect(resolvePanelMetrics(calendar)).toMatchObject({ dayHeight: 72, rowGap: 6 })
    expect(theme).toMatchObject({
      'table-cell-padding': '12px 8px',
      'table-cell-font-size': '18px',
      'table-cell-line-height': '28px',
      'table-bg': '#234567'
    })
    expect(theme['tour-popover-bg']).toBe('#345678')
    expect(theme['tour-popover-min-width']).toBe('200px')
    expect(theme['tour-z-index']).toBe('999')
    expect(theme['tour-highlight-shadow-color']).toBe('rgba(1,2,3,0.4)')
    expect(resolveTheme(mode)).toEqual(base)
  })
})

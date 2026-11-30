import { afterEach, describe, expect, it, vi } from 'vitest'
import { parsePx, parseSpacing } from '../uni_modules/wot-ui-x/components/wd-calendar-view/layout'
import { resolveCalendarViewTokens, resolvePanelMetrics } from '../uni_modules/wot-ui-x/components/wd-calendar-view/local-tokens'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CalendarView 尺寸与定位使用相同 px', () => {
  it('rpx 使用平台换算，包含宽屏配置；calc 中加减和小数不丢失', () => {
    vi.stubGlobal('uni', { rpx2px: (value: number) => value * 0.6, getWindowInfo: () => ({ windowWidth: 900 }) })
    expect(parsePx('120rpx', 0)).toBe(72)
    expect(parsePx('calc(120rpx + 8px - 2.5px)', 0)).toBe(77.5)
    expect(parsePx('.5px', 0)).toBe(0.5)
    expect(parsePx('-4px', 0)).toBe(-4)
    expect(parseSpacing('calc(10px + 4rpx) 8px 6px')).toEqual([12.4, 8, 6, 8])
  })

  it('显式传最新宽度，避免 Web 平台转换器复用首次屏宽', () => {
    const convert = vi.fn((value: number, width = 375) => Math.floor((value * width) / 750))
    vi.stubGlobal('uni', { rpx2px: convert, getWindowInfo: () => ({ windowWidth: 393 }) })
    expect(parsePx('160rpx', 0)).toBe(83)
    expect(convert).toHaveBeenCalledWith(160, 393)
  })

  it.each(['abc12px', '10%', 'calc(100% - 10px)', 'calc(10px * 2)', 'calc(10px garbage)', 'Infinity', ''])(
    '不截取非法或无参照值 %s 的数字',
    (value) => {
      expect(parsePx(value, 60)).toBe(60)
    }
  )

  it('几何样式归一化与日/月两种行高、上下 padding 的度量一致', () => {
    vi.stubGlobal('uni', { rpx2px: (value: number) => value / 2 })
    const tokens = resolveCalendarViewTokens(
      resolveTheme('dark', {
        calendarViewDayHeight: '120rpx',
        calendarViewMonthHeight: 'calc(100rpx + 20px)',
        calendarViewItemMarginBottom: '8rpx',
        calendarViewItemPadding: 'calc(10px + 4rpx) 16px 6px',
        calendarViewPanelTitleLineHeight: '40rpx',
        calendarViewPanelTitlePadding: 'calc(4rpx + 2px) 0',
        calendarViewPanelTitleMargin: '4px 0'
      })
    )
    expect(tokens.dayHeight).toBe('60px')
    expect(tokens.monthHeight).toBe('70px')
    expect(tokens.itemPadding).toBe('12px 16px 6px 16px')
    expect(resolvePanelMetrics(tokens)).toEqual({ dayHeight: 60, monthHeight: 70, rowGap: 4, titleHeight: 36, bodyPadding: 18, bodyPaddingTop: 12 })
  })

  it('非法几何值的样式和定位统一回退，不保留浏览器自行解释的不同值', () => {
    const base = resolveCalendarViewTokens(resolveTheme())
    const invalid = resolveCalendarViewTokens(
      resolveTheme('light', { calendarViewDayHeight: 'garbage12', calendarViewItemPadding: '1px 2px 3px 4px 5px' })
    )
    expect(invalid.dayHeight).toBe(base.dayHeight)
    expect(invalid.itemPadding).toBe(base.itemPadding)
  })
})

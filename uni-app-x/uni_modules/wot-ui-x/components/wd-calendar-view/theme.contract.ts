import { defineThemeContract, type ThemeContractRole } from '../../styles/theme-contract'

const titles = ['month-title', 'panel-title', 'year-panel-title', 'year-title'] as const
const controls = ['controls', 'year-panel-controls'] as const

const roles: Record<string, { token: string; property: string; consumer: string }> = {
  'month-font-weight': { token: 'calendar-view-month-font-weight', property: 'font-weight', consumer: 'calendar-view.month-text' },
  'week-color': { token: 'calendar-view-week-color', property: 'color', consumer: 'calendar-view.week-text' },
  'week-font-size': { token: 'calendar-view-week-font-size', property: 'font-size', consumer: 'calendar-view.week-text' },
  'week-line-height': { token: 'calendar-view-week-line-height', property: 'line-height', consumer: 'calendar-view.week-text' },
  'time-box-shadow': { token: 'calendar-view-time-box-shadow', property: 'box-shadow', consumer: 'calendar-view.time-box' },
  'time-picker-font-size': {
    token: 'calendar-view-time-picker-font-size',
    property: 'font-size',
    consumer: 'calendar-view.time-picker'
  },
  'time-picker-color': { token: 'calendar-view-time-picker-color', property: 'color', consumer: 'calendar-view.time-picker' },
  'info-day-top': { token: 'calendar-view-info-position', property: 'top', consumer: 'calendar-view.day-info' },
  'info-day-bottom': { token: 'calendar-view-info-position', property: 'bottom', consumer: 'calendar-view.day-info' },
  'info-year-top': { token: 'calendar-view-info-position', property: 'top', consumer: 'calendar-view.day-info' },
  'info-year-bottom': { token: 'calendar-view-info-position', property: 'bottom', consumer: 'calendar-view.day-info' }
}

for (const suffix of titles) {
  roles[`${suffix}-color`] = { token: 'calendar-view-panel-title-color', property: 'color', consumer: 'calendar-view.title' }
  roles[`${suffix}-font-size`] = {
    token: 'calendar-view-panel-title-font-size',
    property: 'font-size',
    consumer: 'calendar-view.title'
  }
  roles[`${suffix}-font-weight`] = {
    token: 'calendar-view-panel-title-font-weight',
    property: 'font-weight',
    consumer: 'calendar-view.title'
  }
}
for (const suffix of controls) {
  for (const side of ['top', 'right', 'bottom', 'left'])
    roles[`${suffix}-padding-${side}`] = {
      token: 'calendar-view-controls-padding',
      property: `padding-${side}`,
      consumer: 'calendar-view.controls'
    }
}

export default defineThemeContract({ roles: roles as Record<string, ThemeContractRole> })

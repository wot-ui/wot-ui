import { defineThemeContract, type ThemeContractRole } from '../../styles/theme-contract'
import type { ThemeToken } from '../../styles/theme'

const typeColors = [
  ['primary', 'notify-primary-color'],
  ['success', 'notify-success-color'],
  ['warning', 'notify-warning-color'],
  ['danger', 'notify-danger-color'],
  ['text', 'notify-text-color'],
  ['floating', 'notify-floating-color']
] as const

const roles: Record<string, ThemeContractRole> = {}
for (const [name, token] of typeColors) {
  roles[`${name}-color`] = { token: token as ThemeToken, property: 'color', consumer: 'notify.root' }
  roles[`text-${name}-color`] = { token: token as ThemeToken, property: 'color', consumer: 'notify.text' }
}
Object.assign(roles, {
  'font-size': { token: 'notify-font-size', property: 'font-size', consumer: 'notify.root' },
  'text-font-size': { token: 'notify-font-size', property: 'font-size', consumer: 'notify.text' },
  'line-height': { token: 'notify-line-height', property: 'line-height', consumer: 'notify.root' },
  'text-line-height': { token: 'notify-line-height', property: 'line-height', consumer: 'notify.text' },
  'floating-margin-left': { token: 'notify-floating-margin-horizontal', property: 'margin-left', consumer: 'notify.root' },
  'floating-margin-right': { token: 'notify-floating-margin-horizontal', property: 'margin-right', consumer: 'notify.root' },
  'prefix-spacing': { token: 'notify-icon-spacing', property: 'margin-right', consumer: 'notify.prefix' },
  'close-spacing': { token: 'notify-icon-spacing', property: 'margin-left', consumer: 'notify.close' }
} satisfies Record<string, ThemeContractRole>)

export default defineThemeContract({ roles })

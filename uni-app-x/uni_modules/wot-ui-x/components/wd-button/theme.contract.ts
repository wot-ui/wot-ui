import { defineThemeContract, type ThemeContractRole } from '../../styles/theme-contract'
import type { ThemeToken } from '../../styles/theme'

const types = ['primary', 'success', 'warning', 'danger', 'info'] as const
const sizes = ['large', 'medium', 'small', 'mini'] as const
const roles: Record<string, ThemeContractRole> = {}
const add = (role: string, token: string, property: string, consumer: string) => {
  roles[role] = { token: token as ThemeToken, property, consumer }
}

for (const type of types) {
  for (const suffix of ['bg', 'bg-active', 'plain-bg', 'plain-bg-active', 'soft-bg', 'soft-bg-active']) {
    add(`${type}-${suffix}`, `button-${type}-${suffix}`, 'background-color', 'button.root')
  }
  for (const suffix of ['plain-border', 'plain-border-active']) {
    add(`${type}-${suffix}`, `button-${type}-${suffix}`, 'border-color', 'button.root')
  }
  for (const suffix of ['color', 'color-active']) {
    add(`${type}-${suffix}-indicator`, `button-${type}-${suffix}`, 'color', 'button.indicator')
    add(`${type}-${suffix}-text`, `button-${type}-${suffix}`, 'color', 'button.text')
  }
}
for (const size of sizes) {
  add(`height-${size}`, `button-height-${size}`, 'height', 'button.root')
  add(`padding-${size}`, `button-padding-${size}`, 'padding', 'button.root')
  add(`only-icon-padding-${size}`, `button-only-icon-padding-${size}`, 'padding', 'button.root')
  add(`spacing-${size}`, `button-spacing-${size}`, 'margin-right', 'button.icon')
  add(`size-icon-${size}`, `button-size-icon-${size}`, 'font-size', 'button.icon')
  add(`font-size-${size}`, `button-font-size-${size}`, 'font-size', 'button.text')
}
add('radius-main', 'button-radius-main', 'border-radius', 'button.root')
add('radius-full', 'button-radius-full', 'border-radius', 'button.root')
add('native-radius-main', 'button-radius-main', 'border-radius', 'button.native')
add('native-radius-full', 'button-radius-full', 'border-radius', 'button.native')
add('disabled', 'button-disabled', 'opacity', 'button.root')
add('main-color', 'button-main-color', 'color', 'button.indicator')
add('main-color-text', 'button-main-color', 'color', 'button.text')
add('appearance-loading-size', 'button-loading-size', 'width', 'button.loading')
add('native-loading-size', 'button-loading-size', 'width', 'button.loading')
add('loading-height', 'button-loading-size', 'height', 'button.loading')

export default defineThemeContract({ roles })

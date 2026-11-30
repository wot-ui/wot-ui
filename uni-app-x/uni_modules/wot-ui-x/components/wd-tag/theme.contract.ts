import { defineThemeContract, type ThemeContractRole } from '../../styles/theme-contract'
import type { ThemeToken } from '../../styles/theme'

const sizes = ['small', 'medium', 'large', 'extra-large', 'default'] as const
const types = ['primary', 'info', 'success', 'warning', 'danger', 'volcano', 'lightblue', 'cyan', 'pink', 'purple'] as const
const roles: Record<string, ThemeContractRole> = {}

for (const size of sizes) {
  roles[`${size}-padding`] = {
    token: `tag-${size}-padding` as ThemeToken,
    property: 'padding',
    consumer: 'tag.main'
  }
  roles[`${size}-round-padding`] = {
    token: `tag-${size}-round-padding` as ThemeToken,
    property: 'padding',
    consumer: 'tag.main'
  }
  roles[`${size}-font-size`] = {
    token: `tag-${size}-font-size` as ThemeToken,
    property: 'font-size',
    consumer: 'tag.text'
  }
  roles[`${size}-line-height`] = {
    token: `tag-${size}-line-height` as ThemeToken,
    property: 'line-height',
    consumer: 'tag.text'
  }
  roles[`input-${size}-font-size`] = {
    token: `tag-${size}-font-size` as ThemeToken,
    property: 'font-size',
    consumer: 'tag.input'
  }
  roles[`input-${size}-height`] = {
    token: `tag-${size}-line-height` as ThemeToken,
    property: 'height',
    consumer: 'tag.input'
  }
  roles[`input-${size}-line-height`] = {
    token: `tag-${size}-line-height` as ThemeToken,
    property: 'line-height',
    consumer: 'tag.input'
  }
  roles[`${size}-icon-size`] = {
    token: `tag-${size}-icon-size` as ThemeToken,
    property: 'font-size',
    consumer: 'tag.icon'
  }
}

for (const type of types) {
  roles[`${type}-bg`] = {
    token: `tag-${type}-bg` as ThemeToken,
    property: 'background-color',
    consumer: 'tag.main'
  }
  roles[`${type}-light-bg`] = {
    token: `tag-${type}-light-bg` as ThemeToken,
    property: 'background-color',
    consumer: 'tag.main'
  }
  roles[`${type}-border-color`] = {
    token: `tag-${type}-color` as ThemeToken,
    property: 'border-color',
    consumer: 'tag.main'
  }
  roles[`${type}-text-color`] = {
    token: `tag-${type}-color` as ThemeToken,
    property: 'color',
    consumer: 'tag.main'
  }
}

Object.assign(roles, {
  radius: { token: 'tag-radius', property: 'border-radius', consumer: 'tag.main' },
  'round-radius': { token: 'tag-round-radius', property: 'border-radius', consumer: 'tag.main' },
  'mark-radius': { token: 'tag-mark-radius', property: 'border-radius', consumer: 'tag.main' },
  color: { token: 'tag-color', property: 'color', consumer: 'tag.main' },
  'input-width': { token: 'tag-input-width', property: 'width', consumer: 'tag.input' },
  'icon-spacing': { token: 'tag-icon-spacing', property: 'margin-right', consumer: 'tag.main' },
  'add-icon-spacing': { token: 'tag-icon-spacing', property: 'margin-right', consumer: 'tag.main' }
} satisfies Record<string, ThemeContractRole>)

export default defineThemeContract({ roles })

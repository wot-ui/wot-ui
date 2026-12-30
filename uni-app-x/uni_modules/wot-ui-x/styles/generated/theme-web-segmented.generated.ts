// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'segmented-bg',
  'segmented-border-width',
  'segmented-item-bg-active',
  'segmented-item-color',
  'segmented-item-color-active',
  'segmented-item-disabled-opacity',
  'segmented-item-font-size',
  'segmented-item-font-weight',
  'segmented-item-font-weight-active',
  'segmented-item-line-height',
  'segmented-item-padding',
  'segmented-outline-bg',
  'segmented-outline-border-color',
  'segmented-outline-item-bg-active',
  'segmented-outline-item-bg-active-disabled',
  'segmented-outline-item-color',
  'segmented-outline-item-color-active',
  'segmented-outline-item-disabled-color',
  'segmented-outline-item-padding',
  'segmented-outline-padding',
  'segmented-outline-radius',
  'segmented-padding',
  'segmented-radius'
] as const
export type WebSegmentedOwnToken = (typeof scopeTokenNames)[number]
export type WebSegmentedToken = WebBaseToken | WebSegmentedOwnToken
export type WebSegmentedTheme = Record<WebSegmentedToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebSegmentedTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebSegmentedTheme {
  const tokens = { ...base } as WebSegmentedTheme
  const assign = (key: WebSegmentedOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('segmented-bg', overrides.segmentedBg, tokens['filled-content'])
  assign('segmented-border-width', overrides.segmentedBorderWidth, tokens['stroke-main'])
  assign('segmented-item-bg-active', overrides.segmentedItemBgActive, tokens['filled-oppo'])
  assign('segmented-item-color', overrides.segmentedItemColor, tokens['text-secondary'])
  assign('segmented-item-color-active', overrides.segmentedItemColorActive, tokens['primary-6'])
  assign('segmented-item-disabled-opacity', overrides.segmentedItemDisabledOpacity, tokens['opacity-disabled'])
  assign('segmented-item-font-size', overrides.segmentedItemFontSize, tokens['typography-body-size-extra-large'])
  assign('segmented-item-font-weight', overrides.segmentedItemFontWeight, tokens['font-weight-regular'])
  assign('segmented-item-font-weight-active', overrides.segmentedItemFontWeightActive, tokens['font-weight-medium'])
  assign('segmented-item-line-height', overrides.segmentedItemLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('segmented-item-padding', overrides.segmentedItemPadding, tokens['padding-ultra-tight'] + ' ' + tokens['padding-loose'])
  assign('segmented-outline-bg', overrides.segmentedOutlineBg, tokens['filled-zero'])
  assign('segmented-outline-border-color', overrides.segmentedOutlineBorderColor, tokens['border-main'])
  assign('segmented-outline-item-bg-active', overrides.segmentedOutlineItemBgActive, tokens['primary-6'])
  assign('segmented-outline-item-bg-active-disabled', overrides.segmentedOutlineItemBgActiveDisabled, tokens['filled-content'])
  assign('segmented-outline-item-color', overrides.segmentedOutlineItemColor, tokens['text-secondary'])
  assign('segmented-outline-item-color-active', overrides.segmentedOutlineItemColorActive, tokens['text-white'])
  assign('segmented-outline-item-disabled-color', overrides.segmentedOutlineItemDisabledColor, tokens['text-disabled'])
  assign('segmented-outline-item-padding', overrides.segmentedOutlineItemPadding, tokens['padding-extra-tight'] + ' ' + tokens['padding-extra-loose'])
  assign('segmented-outline-padding', overrides.segmentedOutlinePadding, tokens['padding-zero'])
  assign('segmented-outline-radius', overrides.segmentedOutlineRadius, tokens['radius-zero'])
  assign('segmented-padding', overrides.segmentedPadding, tokens['padding-super-tight'])
  assign('segmented-radius', overrides.segmentedRadius, tokens['radius-main'])
  return tokens
}

// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
import type { WebBaseTheme, WebBaseToken } from './theme-web-base.generated'
export const scopeTokenNames = [
  'tabs-duration',
  'tabs-map-arrow-color',
  'tabs-map-arrow-size',
  'tabs-map-body-bg',
  'tabs-map-body-padding',
  'tabs-map-btn-before-bg',
  'tabs-map-btn-height',
  'tabs-map-btn-width',
  'tabs-map-color',
  'tabs-map-header-font-size',
  'tabs-map-header-line-height',
  'tabs-map-header-padding',
  'tabs-map-modal-bg',
  'tabs-map-nav-btn-bg',
  'tabs-map-nav-btn-color',
  'tabs-map-nav-btn-disabled-opacity',
  'tabs-map-nav-btn-font-size',
  'tabs-map-nav-btn-gap',
  'tabs-map-nav-btn-line-height',
  'tabs-map-nav-btn-padding',
  'tabs-map-nav-btn-radius',
  'tabs-nav-bg',
  'tabs-nav-color',
  'tabs-nav-color-active',
  'tabs-nav-color-disabled',
  'tabs-nav-font-weight-active',
  'tabs-nav-item-font-size',
  'tabs-nav-item-line-height',
  'tabs-nav-item-padding',
  'tabs-nav-line-bg',
  'tabs-nav-line-bottom',
  'tabs-nav-line-height',
  'tabs-nav-line-width',
  'tabs-nav-sticky-width'
] as const
export type WebTabsOwnToken = (typeof scopeTokenNames)[number]
export type WebTabsToken = WebBaseToken | WebTabsOwnToken
export type WebTabsTheme = Record<WebTabsToken, string>
const componentNames = new Set<string>(scopeTokenNames)
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? '--wot-' + name : undefined
}
export function resolveWebTabsTheme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): WebTabsTheme {
  const tokens = { ...base } as WebTabsTheme
  const assign = (key: WebTabsOwnToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  assign('tabs-duration', overrides.tabsDuration, '0.3s')
  assign('tabs-map-arrow-color', overrides.tabsMapArrowColor, tokens['icon-secondary'])
  assign('tabs-map-arrow-size', overrides.tabsMapArrowSize, tokens['n-16'])
  assign('tabs-map-body-bg', overrides.tabsMapBodyBg, tokens['filled-oppo'])
  assign('tabs-map-body-padding', overrides.tabsMapBodyPadding, tokens['padding-loose'] + ' ' + tokens['padding-extra-loose'])
  assign(
    'tabs-map-btn-before-bg',
    overrides.tabsMapBtnBeforeBg,
    'linear-gradient(270deg, ' + tokens['filled-oppo'] + ' 0%, ' + tokens['base-transparent'] + ' 100%)'
  )
  assign('tabs-map-btn-height', overrides.tabsMapBtnHeight, tokens['n-44'])
  assign('tabs-map-btn-width', overrides.tabsMapBtnWidth, tokens['n-44'])
  assign('tabs-map-color', overrides.tabsMapColor, tokens['text-main'])
  assign('tabs-map-header-font-size', overrides.tabsMapHeaderFontSize, tokens['typography-body-size-extra-large'])
  assign('tabs-map-header-line-height', overrides.tabsMapHeaderLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('tabs-map-header-padding', overrides.tabsMapHeaderPadding, tokens['padding-main'] + ' ' + tokens['padding-extra-loose'])
  assign('tabs-map-modal-bg', overrides.tabsMapModalBg, tokens['opac-7_55'])
  assign('tabs-map-nav-btn-bg', overrides.tabsMapNavBtnBg, tokens['filled-bottom'])
  assign('tabs-map-nav-btn-color', overrides.tabsMapNavBtnColor, tokens['text-main'])
  assign('tabs-map-nav-btn-disabled-opacity', overrides.tabsMapNavBtnDisabledOpacity, tokens['opacity-disabled'])
  assign('tabs-map-nav-btn-font-size', overrides.tabsMapNavBtnFontSize, tokens['typography-body-size-ultra-large'])
  assign('tabs-map-nav-btn-gap', overrides.tabsMapNavBtnGap, tokens['spacing-main'])
  assign('tabs-map-nav-btn-line-height', overrides.tabsMapNavBtnLineHeight, tokens['typography-body-line-height-size-ultra-large'])
  assign('tabs-map-nav-btn-padding', overrides.tabsMapNavBtnPadding, tokens['padding-tight'] + ' ' + tokens['padding-extra-loose'])
  assign('tabs-map-nav-btn-radius', overrides.tabsMapNavBtnRadius, tokens['radius-main'])
  assign('tabs-nav-bg', overrides.tabsNavBg, tokens['filled-oppo'])
  assign('tabs-nav-color', overrides.tabsNavColor, tokens['text-secondary'])
  assign('tabs-nav-color-active', overrides.tabsNavColorActive, tokens['primary-6'])
  assign('tabs-nav-color-disabled', overrides.tabsNavColorDisabled, tokens['text-disabled'])
  assign('tabs-nav-font-weight-active', overrides.tabsNavFontWeightActive, tokens['font-weight-medium'])
  assign('tabs-nav-item-font-size', overrides.tabsNavItemFontSize, tokens['typography-body-size-extra-large'])
  assign('tabs-nav-item-line-height', overrides.tabsNavItemLineHeight, tokens['typography-body-line-height-size-extra-large'])
  assign('tabs-nav-item-padding', overrides.tabsNavItemPadding, tokens['padding-main'] + ' ' + tokens['padding-extra-loose'])
  assign('tabs-nav-line-bg', overrides.tabsNavLineBg, tokens['primary-6'])
  assign('tabs-nav-line-bottom', overrides.tabsNavLineBottom, tokens['n-2'])
  assign('tabs-nav-line-height', overrides.tabsNavLineHeight, tokens['n-4'])
  assign('tabs-nav-line-width', overrides.tabsNavLineWidth, tokens['n-24'])
  assign('tabs-nav-sticky-width', overrides.tabsNavStickyWidth, '100vw')
  return tokens
}

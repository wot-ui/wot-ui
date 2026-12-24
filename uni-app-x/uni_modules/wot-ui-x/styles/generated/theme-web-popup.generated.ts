// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。
import type { ConfigProviderThemeVars } from './theme-resolver.generated'
export const scopeTokenNames = [
  'base-black',
  'base-white',
  'coolgrey-5',
  'coolgrey-6',
  'filled-oppo',
  'icon-auxiliary',
  'n-12',
  'n-24',
  'n-8',
  'popup-bg',
  'popup-close-color',
  'popup-close-margin',
  'popup-close-size',
  'popup-radius',
  'radius-large',
  'spacing-loose'
] as const
export type WebPopupToken = (typeof scopeTokenNames)[number]
export type WebPopupTheme = Record<WebPopupToken, string>
const componentNames = new Set<string>(['popup-bg', 'popup-close-color', 'popup-close-margin', 'popup-close-size', 'popup-radius'])
const componentAliases: Record<string, string> = {}
export function webScopeCssName(name: string): string | undefined {
  return componentNames.has(name) ? componentAliases[name] ?? '--wot-' + name : undefined
}
export function resolveWebPopupTheme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): WebPopupTheme {
  const tokens = {} as WebPopupTheme
  const assign = (key: WebPopupToken, value: string | undefined, fallback: string) => {
    tokens[key] = value !== undefined ? value : fallback
  }
  if (mode === 'dark') {
    assign('base-black', overrides.baseBlack, '#000000FF')
    assign('filled-oppo', overrides.filledOppo, tokens['base-black'])
    assign('n-12', overrides.n12, '12px')
    assign('n-24', overrides.n24, '24px')
    assign('spacing-loose', overrides.spacingLoose, tokens['n-12'])
    assign('coolgrey-5', overrides.coolgrey5, '#A9ACB8FF')
    assign('n-8', overrides.n8, '8px')
    assign('radius-large', overrides.radiusLarge, tokens['n-8'])
    assign('icon-auxiliary', overrides.iconAuxiliary, tokens['coolgrey-5'])
    assign('base-white', overrides.baseWhite, '#FFFFFFFF')
    assign('coolgrey-6', overrides.coolgrey6, '#868A9CFF')
    assign('popup-bg', overrides.popupBg, tokens['filled-oppo'])
    assign('popup-close-color', overrides.popupCloseColor, tokens['icon-auxiliary'])
    assign('popup-close-margin', overrides.popupCloseMargin, tokens['spacing-loose'])
    assign('popup-close-size', overrides.popupCloseSize, tokens['n-24'])
    assign('popup-radius', overrides.popupRadius, tokens['radius-large'])
  } else {
    assign('base-white', overrides.baseWhite, '#FFFFFFFF')
    assign('filled-oppo', overrides.filledOppo, tokens['base-white'])
    assign('n-12', overrides.n12, '12px')
    assign('n-24', overrides.n24, '24px')
    assign('spacing-loose', overrides.spacingLoose, tokens['n-12'])
    assign('coolgrey-6', overrides.coolgrey6, '#868A9CFF')
    assign('n-8', overrides.n8, '8px')
    assign('radius-large', overrides.radiusLarge, tokens['n-8'])
    assign('icon-auxiliary', overrides.iconAuxiliary, tokens['coolgrey-6'])
    assign('base-black', overrides.baseBlack, '#000000FF')
    assign('coolgrey-5', overrides.coolgrey5, '#A9ACB8FF')
    assign('popup-bg', overrides.popupBg, tokens['filled-oppo'])
    assign('popup-close-color', overrides.popupCloseColor, tokens['icon-auxiliary'])
    assign('popup-close-margin', overrides.popupCloseMargin, tokens['spacing-loose'])
    assign('popup-close-size', overrides.popupCloseSize, tokens['n-24'])
    assign('popup-radius', overrides.popupRadius, tokens['radius-large'])
  }
  return tokens
}

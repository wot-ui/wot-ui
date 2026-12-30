import { themeStyleEnabled } from './generated/theme-style.generated'
import type { ComponentThemeToken } from './generated/theme-resolver.generated'
import { readThemeToken, type ThemeTokenValues } from './theme-value'
import { getStyleValue } from '../common/props'

/** CSS 已接管的路径不读取主题快照，避免无关响应式依赖。 */
type ThemeStyleTokens = ThemeTokenValues | (() => ThemeTokenValues)
const tokenValue = (tokens: ThemeStyleTokens, name: ComponentThemeToken) => readThemeToken(typeof tokens === 'function' ? tokens() : tokens, name)

/** 只匹配完整覆盖；一个方向的长写不能接管简写的其余方向。 */
function hasExplicitProperty(style: string, property: string): boolean {
  if (!style) return false
  const shorthands: Record<string, string[]> = {
    'background-color': ['background'],
    'border-color': ['border'],
    'border-top-left-radius': ['border-radius'],
    'border-top-right-radius': ['border-radius'],
    'border-bottom-left-radius': ['border-radius'],
    'border-bottom-right-radius': ['border-radius'],
    'padding-top': ['padding'],
    'padding-right': ['padding'],
    'padding-bottom': ['padding'],
    'padding-left': ['padding'],
    'margin-top': ['margin'],
    'margin-right': ['margin'],
    'margin-bottom': ['margin'],
    'margin-left': ['margin']
  }
  return [property, ...(shorthands[property] || [])].some((name) => getStyleValue(style, name) !== undefined)
}

/** 与 Sass 同一落点的开关；未验收平台仍输出当前主题的具体属性。 */
export function isThemeStyleEnabled(name: ComponentThemeToken, consumer: string, property: string, selector: string): boolean {
  return themeStyleEnabled.has([consumer, name, property, selector].join('|'))
}

/** 兼容路径的空值保留旧的未设置行为，不让静态 Sass 默认重新补回该属性。 */
export function themeStyleClass(
  tokens: ThemeStyleTokens,
  name: ComponentThemeToken,
  consumer: string,
  property: string,
  selector: string,
  explicitStyle = ''
): string {
  if (hasExplicitProperty(explicitStyle, property)) return ''
  return isThemeStyleEnabled(name, consumer, property, selector) || tokenValue(tokens, name) !== '' ? selector.slice(1) : ''
}

/** 已启用的普通属性让 SCSS 消费；未启用的属性保留具体主题值。 */
export function themeStyleFallback(
  tokens: ThemeStyleTokens,
  name: ComponentThemeToken,
  consumer: string,
  property: string,
  selector: string,
  concrete?: string
): Record<string, string> {
  if (isThemeStyleEnabled(name, consumer, property, selector)) return {}
  concrete ??= tokenValue(tokens, name)
  if (/var\s*\(|\$[\w-]+/.test(concrete)) throw new Error('组件样式兼容值需要具体值：' + name)
  return { [property]: concrete }
}

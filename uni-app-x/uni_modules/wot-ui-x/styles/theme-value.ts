import { componentCssTokenNames, backgroundCssTokenNames, type ComponentCssToken } from './generated/tokens.generated'
import type { ResolvedTheme, ThemeToken } from './generated/theme-resolver.generated'

export type ThemeTokenValues = Readonly<Partial<ResolvedTheme>>
/** 范围之外是生成契约错误，不能把 undefined 当作实际主题值。 */
export function readThemeToken(tokens: ThemeTokenValues, key: ThemeToken): string {
  const value = tokens[key]
  if (value === undefined) throw new Error('主题范围缺少 Token：' + key)
  return value
}

// 未验收的平台和落点保留具体节点值；旧背景准入在 SCSS 复验前继续保留。
const componentCssNames = new Set<string>([
  // #ifdef WEB || H5 || APP-ANDROID || APP-IOS
  ...componentCssTokenNames
  // #endif
])

/** 用于最终样式落点；计算、绘制及原生数值参数继续使用具体令牌。 */
export function componentStyleToken(
  tokens: ThemeTokenValues,
  name: ComponentCssToken,
  _consumer: string,
  concreteFallback = readThemeToken(tokens, name)
): string {
  if (/var\s*\(/.test(concreteFallback)) throw new Error('组件 CSS 回退需要具体值：' + name)
  // 普通视觉已由 SCSS Token 接管；该入口只保留明确的具体值适配。
  return concreteFallback
}

/** 保留具体值的四方向顺序；变量交给原生 CSS 简写解析，不能在逻辑层拆空格。 */
export function componentBoxSides(value: string, property: 'padding' | 'margin'): Record<string, string> {
  if (value.startsWith('var(')) return { [property]: value }
  const [top = '', right = top, bottom = top, left = right] = value.trim().split(/\s+/)
  return {
    [property + '-top']: top,
    [property + '-bottom']: bottom,
    [property + '-left']: left,
    [property + '-right']: right
  }
}

/** 已有背景入口保留相同的准入及当前主题回退。 */
export function componentBackground(tokens: ThemeTokenValues, name: ComponentCssToken): string {
  const value = readThemeToken(tokens, name)
  return componentCssNames.has(name) && (backgroundCssTokenNames as readonly string[]).includes(name)
    ? 'var(--wot-' + name + ', ' + value + ')'
    : value
}

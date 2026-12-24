import { componentCssTokenNames, backgroundCssTokenNames, type ComponentCssToken } from './generated/tokens.generated'
import {
  componentThemeCssNames,
  resolveLightTheme,
  resolveDarkTheme,
  themeOverrideNames,
  type ComponentThemeToken,
  type ConfigProviderThemeVars,
  type ResolvedTheme
} from './generated/theme-resolver.generated'

export type Theme = 'light' | 'dark'
export type { ComponentCssToken } from './generated/tokens.generated'
export type { ThemeToken, ConfigProviderThemeVars, ResolvedTheme } from './generated/theme-resolver.generated'

/**
 * 通过预编译赋值计算三层依赖，不在运行期解释引用或求依赖顺序。
 * 验证已知覆盖值，保留未知键忽略、undefined 继承及空字符串语义。
 */
export function resolveTheme(theme: Theme = 'light', overrides: ConfigProviderThemeVars = {}): ResolvedTheme {
  for (const name of themeOverrideNames) {
    const value = overrides[name]
    if (value !== undefined && (typeof value !== 'string' || /var\s*\(|\$[\w-]+/.test(value))) {
      throw new Error(`themeVars.${name} 需要具体值，不支持变量引用`)
    }
  }
  return theme === 'dark' ? resolveDarkTheme(overrides) : resolveLightTheme(overrides)
}

// 未验收的平台和落点保留具体节点值；旧背景准入在 SCSS 复验前继续保留。
const componentCssNames = new Set<string>([
  // #ifdef WEB || H5 || APP-ANDROID || APP-IOS
  ...componentCssTokenNames
  // #endif
])

/** 用于最终样式落点；计算、绘制及原生数值参数继续使用具体令牌。 */
export function componentStyleToken(tokens: ResolvedTheme, name: ComponentCssToken, _consumer: string, concreteFallback = tokens[name]): string {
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
export function componentBackground(tokens: ResolvedTheme, name: ComponentCssToken): string {
  return componentCssNames.has(name) && (backgroundCssTokenNames as readonly string[]).includes(name)
    ? 'var(--wot-' + name + ', ' + tokens[name] + ')'
    : tokens[name]
}

/** Provider 与 Portal 的物理主题边界只发布最终组件值；名称存在不代表 CSS 消费已准入。 */
export function providerDeclarations(tokens: ResolvedTheme) {
  return (Object.keys(componentThemeCssNames) as ComponentThemeToken[]).map((name) =>
    Object.freeze([componentThemeCssNames[name], tokens[name]] as const)
  )
}

export function scopeThemeToStyle(entries: Readonly<ReturnType<typeof providerDeclarations>>): string {
  return entries.map(([key, value]) => key + ':' + value + ';').join('')
}

/** 保留调用入口，声明范围与 Provider 一致，不再序列化基础/语义名称。 */
export function themeToStyle(tokens: ResolvedTheme): string {
  return scopeThemeToStyle(providerDeclarations(tokens))
}

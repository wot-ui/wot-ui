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

export { componentStyleToken, componentBoxSides, componentBackground } from './theme-value'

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

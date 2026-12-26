import type { ConfigProviderThemeVars } from './generated/theme-resolver.generated'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { webThemeOverrideNames } from './generated/theme-web-meta.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { themeOverrideNames } from './generated/theme-resolver.generated'
// #endif

export interface ThemeConfig {
  light: ConfigProviderThemeVars
  dark: ConfigProviderThemeVars
}

export interface ThemeConfigGroups {
  colors?: Record<string, unknown>
  typography?: Record<string, unknown>
  spacing?: Record<string, unknown>
  shapes?: Record<string, unknown>
  components?: Record<string, Record<string, unknown>>
}

export interface ThemeConfigInput {
  base?: ThemeConfigGroups
  light?: ThemeConfigGroups
  dark?: ThemeConfigGroups
}

const overrideNames = new Set<string>([
  // #ifdef WEB || MP-WEIXIN || MP-ALIPAY
  ...webThemeOverrideNames,
  // #endif
  // #ifndef WEB || MP-WEIXIN || MP-ALIPAY
  ...themeOverrideNames
  // #endif
])
const groups = ['colors', 'typography', 'spacing', 'shapes', 'components'] as const
const aliases: Record<string, string> = {
  'colors.brand': 'primary6',
  'colors.brandActive': 'primary7',
  'colors.text': 'textMain',
  'colors.textSecondary': 'textSecondary',
  'colors.surface': 'filledOppo',
  'typography.body': 'typographyBodySizeMain',
  'typography.bodyLarge': 'typographyBodySizeLarge',
  'typography.title': 'typographyTitleSizeMain',
  'typography.label': 'typographyLabelSizeMain',
  'spacing.tight': 'paddingTight',
  'spacing.main': 'paddingMain',
  'spacing.loose': 'paddingLoose',
  'shapes.small': 'radiusSmall',
  'shapes.main': 'radiusMain',
  'shapes.large': 'radiusLarge',
  'shapes.full': 'radiusFull'
}

for (const [path, name] of Object.entries(aliases)) {
  if (!overrideNames.has(name)) throw new Error(`themeConfig 别名 ${path} 指向不存在的主题键：${name}`)
}
if (new Set(Object.values(aliases)).size !== Object.values(aliases).length) throw new Error('themeConfig 别名存在重复目标')

function fail(path: string, message: string): never {
  throw new Error(`themeConfig.${path}：${message}`)
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function concrete(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim()) fail(path, '需要具体 CSS 字符串')
  if (/\bvar\s*\(|\$[\w-]+|[{};]/.test(value)) fail(path, '不支持 var()、嵌套变量、$ref 或样式声明')
  return value
}

function camel(value: string) {
  return value.replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase())
}

function target(group: string, leaf: string, path: string): string {
  const alias = aliases[`${group}.${leaf}`]
  const name = alias ?? camel(leaf)
  if (!overrideNames.has(name)) fail(path, `未知主题键 ${group}.${leaf}`)
  return name
}

function flatten(groupsValue: ThemeConfigGroups | undefined, path: string): ConfigProviderThemeVars {
  if (groupsValue === undefined) return {}
  if (!object(groupsValue)) fail(path, '需要分组对象')
  for (const name of Object.keys(groupsValue)) if (!(groups as readonly string[]).includes(name)) fail(`${path}.${name}`, '未知分组')
  const result: Record<string, string> = {}
  const sources = new Map<string, string>()
  for (const group of groups) {
    const value = groupsValue[group]
    if (value === undefined) continue
    if (!object(value)) fail(`${path}.${group}`, '需要对象')
    if (group === 'components') {
      for (const [component, leaves] of Object.entries(value)) {
        if (!object(leaves)) fail(`${path}.components.${component}`, '需要组件主题对象')
        for (const [leaf, tokenValue] of Object.entries(leaves)) {
          const leafKey = camel(leaf)
          const key = camel(component) + leafKey.charAt(0).toUpperCase() + leafKey.slice(1)
          const configPath = `${path}.components.${component}.${leaf}`
          if (!overrideNames.has(key)) fail(configPath, `未知主题键 ${key}`)
          checkTarget(key, configPath)
          result[key] = concrete(tokenValue, configPath)
        }
      }
      continue
    }
    for (const [leaf, tokenValue] of Object.entries(value)) {
      const configPath = `${path}.${group}.${leaf}`
      const key = target(group, leaf, configPath)
      checkTarget(key, configPath)
      result[key] = concrete(tokenValue, configPath)
    }
  }
  return Object.freeze(result)

  function checkTarget(key: string, configPath: string) {
    const previous = sources.get(key)
    if (previous) fail(configPath, `重复映射到 ${key}，已由 ${previous} 声明`)
    sources.set(key, configPath)
  }
}

function defined(value: ConfigProviderThemeVars | undefined): ConfigProviderThemeVars {
  if (value === undefined) return {}
  if (!object(value)) throw new Error('themeConfig：模式值需要对象')
  const result: Record<string, string> = {}
  for (const [key, raw] of Object.entries(value)) {
    if (raw === undefined) continue
    if (!overrideNames.has(key)) throw new Error(`themeConfig.${key}：未知主题键`)
    result[key] = concrete(raw, key)
  }
  return result
}

/** 在业务代码或 Provider 解析前把分组配置展开为现有扁平 themeVars。 */
export function defineTheme(input: ThemeConfigInput): ThemeConfig {
  if (!object(input)) throw new Error('themeConfig：需要主题配置对象')
  for (const key of Object.keys(input)) {
    if (!['base', 'light', 'dark'].includes(key)) throw new Error(`themeConfig.${key}：未知配置段`)
  }
  const base = flatten(input.base as ThemeConfigGroups | undefined, 'base')
  const light = Object.freeze({ ...base, ...flatten(input.light as ThemeConfigGroups | undefined, 'light') })
  const dark = Object.freeze({ ...base, ...flatten(input.dark as ThemeConfigGroups | undefined, 'dark') })
  return Object.freeze({ light, dark })
}

/** Provider 只接受已展开的具体值；未知键或变量引用在进入 Resolver 前失败。 */
export function validateThemeConfig(input: ThemeConfig | undefined): ThemeConfig {
  if (input === undefined) return Object.freeze({ light: {}, dark: {} })
  if (!object(input)) throw new Error('themeConfig：需要对象')
  for (const key of Object.keys(input)) {
    if (!['light', 'dark'].includes(key)) throw new Error(`themeConfig.${key}：未知配置段`)
  }
  return Object.freeze({
    light: Object.freeze(defined(input.light)),
    dark: Object.freeze(defined(input.dark))
  })
}

export function mergeThemeConfig(parent: ThemeConfig | undefined, child: ThemeConfig | undefined): ThemeConfig {
  const existing = parent ?? { light: {}, dark: {} }
  const incoming = child ?? { light: {}, dark: {} }
  return Object.freeze({
    light: Object.freeze({ ...existing.light, ...incoming.light }),
    dark: Object.freeze({ ...existing.dark, ...incoming.dark })
  })
}

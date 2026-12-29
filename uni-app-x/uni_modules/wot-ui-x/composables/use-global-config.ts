import { computed, inject, provide, type App, type ComputedRef, type InjectionKey } from 'vue'
import { providerDeclarations, resolveTheme, scopeThemeToStyle, type Theme, type ConfigProviderThemeVars, type ResolvedTheme } from '../styles/theme'
import { mergeThemeConfig, validateThemeConfig, type ThemeConfig } from '../styles/theme-config'
import type { ButtonSize, ButtonType, ButtonVariant } from '../components/wd-button/types'
import type { TagSize, TagVariant } from '../components/wd-tag/types'

export interface ButtonConfig {
  size?: ButtonSize
  type?: ButtonType
  variant?: ButtonVariant
  round?: boolean
}
export interface TagConfig {
  size?: TagSize
  variant?: TagVariant
  round?: boolean
}
export interface GlobalConfigInput {
  theme?: Theme
  themeConfig?: ThemeConfig
  themeVars?: ConfigProviderThemeVars
  button?: ButtonConfig
  tag?: TagConfig
}
export interface GlobalConfig {
  theme: Theme
  themeConfig: ThemeConfig
  themeVars: ConfigProviderThemeVars
  button: ButtonConfig
  tag: TagConfig
}
export interface ConfigProviderContext {
  config: ComputedRef<GlobalConfig>
  tokens: ComputedRef<ResolvedTheme>
  componentDeclarations: ComputedRef<Readonly<ReturnType<typeof providerDeclarations>>>
  customStyle: ComputedRef<string>
  /** 兼容已有公开返回字段，仅包含最终组件变量。 */
  themeStyle: ComputedRef<string>
}

const configKey = '__WOT_X_CONFIG__' as unknown as InjectionKey<ConfigProviderContext>
const emptyThemeConfig: ThemeConfig = Object.freeze({ light: Object.freeze({}), dark: Object.freeze({}) })
const defaultConfig: GlobalConfig = { theme: 'light', themeConfig: emptyThemeConfig, themeVars: {}, button: {}, tag: {} }
const defaultThemes: Partial<Record<Theme, ResolvedTheme>> = {}

/** 只缓存两个无覆盖快照；任意业务配置仍由各 Provider 持有一个最近结果。 */
function defaultTheme(theme: Theme): ResolvedTheme {
  const mode = theme === 'dark' ? 'dark' : 'light'
  return (defaultThemes[mode] ??= Object.freeze(resolveTheme(mode)))
}

function defined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>
}

/** 合并原始覆盖值，避免父级已解析值阻断子级主题的依赖计算。 */
export function mergeConfig(parent: GlobalConfig, input: GlobalConfigInput): GlobalConfig {
  return {
    theme: input.theme ?? parent.theme,
    themeConfig: mergeThemeConfig(parent.themeConfig, validateThemeConfig(input.themeConfig)),
    themeVars: { ...parent.themeVars, ...defined(input.themeVars || {}) },
    button: { ...parent.button, ...defined(input.button || {}) },
    tag: { ...parent.tag, ...defined(input.tag || {}) }
  }
}

function createContext(config: ComputedRef<GlobalConfig>, customStyle: () => string = () => ''): ConfigProviderContext {
  let previousTheme: Theme | undefined
  let previousVars: ConfigProviderThemeVars = {}
  let previousTokens: ResolvedTheme | undefined
  const tokens = computed(() => {
    const { theme, themeConfig, themeVars } = config.value
    const normalizedConfig = validateThemeConfig(themeConfig)
    const effectiveVars: ConfigProviderThemeVars = { ...normalizedConfig[theme], ...themeVars }
    const keys = Object.keys(effectiveVars) as Array<keyof ConfigProviderThemeVars>
    if (
      previousTokens &&
      previousTheme === theme &&
      keys.length === Object.keys(previousVars).length &&
      keys.every((key) => effectiveVars[key] === previousVars[key])
    ) {
      return previousTokens
    }
    const next = keys.length ? Object.freeze(resolveTheme(theme, effectiveVars)) : defaultTheme(theme)
    previousTheme = theme
    previousVars = { ...effectiveVars }
    previousTokens = next
    return next
  })
  const componentDeclarations = computed(() => Object.freeze(providerDeclarations(tokens.value)))
  return {
    config,
    tokens,
    componentDeclarations,
    customStyle: computed(customStyle),
    themeStyle: computed(() => scopeThemeToStyle(componentDeclarations.value))
  }
}

const fallbackContext = createContext(computed(() => defaultConfig))

/** 获取最近的 Provider，未包裹时使用浅色默认主题。 */
export function useGlobalConfig(): ConfigProviderContext {
  return inject(configKey, fallbackContext)
}

/** 在应用内为各页面提供一份响应式默认配置。 */
export function provideAppGlobalConfig(app: App, input: () => GlobalConfigInput): ConfigProviderContext {
  const context = createContext(computed(() => mergeConfig(defaultConfig, input())))
  app.provide(configKey, context)
  return context
}

/** 提供响应式配置，仅使用公开 provide/inject，不参与子组件排序。 */
export function provideGlobalConfig(input: () => GlobalConfigInput, customStyle: () => string = () => ''): ConfigProviderContext {
  const parent = useGlobalConfig()
  const context = createContext(
    computed(() => mergeConfig(parent.config.value, input())),
    customStyle
  )
  provide(configKey, context)
  return context
}

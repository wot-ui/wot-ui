import { computed, type ComputedRef } from 'vue'
import { useWebConfigCore, type WebConfigCore } from './use-web-config-core'
import { resolveWebBaseTheme, type WebBaseTheme } from '../styles/generated/theme-web-base.generated'
import type { ConfigProviderThemeVars, Theme, ThemeToken } from '../styles/theme'

type ThemeScope = Readonly<Partial<Record<ThemeToken, string>>>
type Resolver<K extends ThemeToken> = (mode: Theme, base: WebBaseTheme, overrides?: ConfigProviderThemeVars) => Readonly<Record<K, string>>
const contexts = new WeakMap<WebConfigCore, WeakMap<object, () => ComputedRef<ThemeScope>>>()
const baseContexts = new WeakMap<WebConfigCore, () => ComputedRef<Readonly<WebBaseTheme>>>()
const defaultBases: Partial<Record<Theme, Readonly<WebBaseTheme>>> = {}
const defaults = new WeakMap<object, Partial<Record<Theme, ThemeScope>>>()

function sameOverrides(variables: ConfigProviderThemeVars, previousVars: ConfigProviderThemeVars): boolean {
  const keys = Object.keys(variables) as Array<keyof ConfigProviderThemeVars>
  return keys.length === Object.keys(previousVars).length && keys.every((key) => variables[key] === previousVars[key])
}

function defaultBase(theme: Theme): Readonly<WebBaseTheme> {
  return (defaultBases[theme] ??= Object.freeze(resolveWebBaseTheme(theme)))
}

/** 共享 211 个 base+semantic 计算结果，供所有组件薄片与无自有 Token 组件复用。 */
export function useWebBaseTheme() {
  const core = useWebConfigCore()
  let getTokens = baseContexts.get(core)
  if (!getTokens) {
    let previousTheme: Theme | undefined
    let previousVars: ConfigProviderThemeVars = {}
    let previousTokens: Readonly<WebBaseTheme> | undefined
    const read = () => {
      const theme = core.config.value.theme === 'dark' ? 'dark' : 'light'
      const variables = core.effectiveVars.value
      if (previousTokens && previousTheme === theme && sameOverrides(variables, previousVars)) return previousTokens
      const current = Object.keys(variables).length ? Object.freeze(resolveWebBaseTheme(theme, variables)) : defaultBase(theme)
      previousTheme = theme
      previousVars = { ...variables }
      previousTokens = current
      return current
    }
    // 应用级配置没有组件作用域，只共享不可变快照，各消费者自行释放订阅。
    const shared = core.owner?.run(() => computed(read))
    getTokens = () => shared ?? computed(read)
    baseContexts.set(core, getTokens)
  }
  return { config: core.config, customStyle: core.customStyle, tokens: getTokens() }
}

/** 每个具体 resolver 有独立的 Token 类型、默认快照和最近解析缓存，并复用共享 base 核。 */
export function useWebThemeScope<K extends ThemeToken>(resolve: Resolver<K>) {
  const core = useWebConfigCore()
  const baseTokens = core.owner ? useWebBaseTheme().tokens : undefined
  let scopes = contexts.get(core)
  if (!scopes) {
    scopes = new WeakMap()
    contexts.set(core, scopes)
  }
  const cached = scopes.get(resolve)
  // 缓存键为具体 resolver 函数，其结果类型始终为 K；不会把部分结果断言为全量主题。
  if (cached) return { config: core.config, customStyle: core.customStyle, tokens: cached() as ComputedRef<Readonly<Record<K, string>>> }
  let previousTheme: Theme | undefined
  let previousVars: ConfigProviderThemeVars = {}
  let previousBase: Readonly<WebBaseTheme> | undefined
  let previousTokens: Readonly<Record<K, string>> | undefined
  const read = () => {
    const theme = core.config.value.theme === 'dark' ? 'dark' : 'light'
    const variables = core.effectiveVars.value
    const hasOverrides = Object.keys(variables).length > 0
    const base = baseTokens
      ? baseTokens.value
      : hasOverrides
      ? previousBase && previousTheme === theme && sameOverrides(variables, previousVars)
        ? previousBase
        : Object.freeze(resolveWebBaseTheme(theme, variables))
      : defaultBase(theme)
    if (previousTokens && previousTheme === theme && previousBase === base && sameOverrides(variables, previousVars)) return previousTokens
    let current: Readonly<Record<K, string>>
    if (hasOverrides) current = Object.freeze(resolve(theme, base, variables))
    else {
      let snapshots = defaults.get(resolve)
      if (!snapshots) {
        snapshots = {}
        defaults.set(resolve, snapshots)
      }
      current = (snapshots[theme] ??= Object.freeze(resolve(theme, defaultBase(theme)))) as Readonly<Record<K, string>>
    }
    previousTheme = theme
    previousVars = { ...variables }
    previousBase = base
    previousTokens = current
    return current
  }
  // 应用级配置没有组件作用域，只共享不可变快照，各消费者自行释放订阅。
  const shared = core.owner?.run(() => computed(read))
  const getTokens = () => shared ?? computed(read)
  scopes.set(resolve, getTokens)
  return { config: core.config, customStyle: core.customStyle, tokens: getTokens() }
}

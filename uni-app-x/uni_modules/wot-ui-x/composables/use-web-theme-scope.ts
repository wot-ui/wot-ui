import { computed, type ComputedRef } from 'vue'
import { useWebConfigCore, type WebConfigCore } from './use-web-config-core'
import type { ConfigProviderThemeVars, Theme, ThemeToken } from '../styles/theme'

type ThemeScope = Readonly<Partial<Record<ThemeToken, string>>>
type Resolver<K extends ThemeToken> = (mode: Theme, overrides?: ConfigProviderThemeVars) => Readonly<Record<K, string>>
const contexts = new WeakMap<WebConfigCore, WeakMap<object, () => ComputedRef<ThemeScope>>>()
const defaults = new WeakMap<object, Partial<Record<Theme, ThemeScope>>>()

/** 每个具体 resolver 有独立的 Token 类型、默认快照和最近解析缓存。 */
export function useWebThemeScope<K extends ThemeToken>(resolve: Resolver<K>) {
  const core = useWebConfigCore()
  let scopes = contexts.get(core)
  if (!scopes) {
    scopes = new WeakMap()
    contexts.set(core, scopes)
  }
  const cached = scopes.get(resolve)
  // 缓存键为具体 resolver 函数，其结果类型始终为 K；不会把部分结果断言为全量主题。
  if (cached) return { config: core.config, tokens: cached() as ComputedRef<Readonly<Record<K, string>>> }
  let previousTheme: Theme | undefined
  let previousVars: ConfigProviderThemeVars = {}
  let previousTokens: Readonly<Record<K, string>> | undefined
  const read = () => {
    const theme = core.config.value.theme === 'dark' ? 'dark' : 'light'
    const variables = core.effectiveVars.value
    const keys = Object.keys(variables) as Array<keyof ConfigProviderThemeVars>
    if (
      previousTokens &&
      previousTheme === theme &&
      keys.length === Object.keys(previousVars).length &&
      keys.every((key) => variables[key] === previousVars[key])
    ) {
      return previousTokens
    }
    let current: Readonly<Record<K, string>>
    if (keys.length) current = Object.freeze(resolve(theme, variables))
    else {
      let snapshots = defaults.get(resolve)
      if (!snapshots) {
        snapshots = {}
        defaults.set(resolve, snapshots)
      }
      current = (snapshots[theme] ??= Object.freeze(resolve(theme))) as Readonly<Record<K, string>>
    }
    previousTheme = theme
    previousVars = { ...variables }
    previousTokens = current
    return current
  }
  // 应用级配置没有组件作用域，只共享不可变快照，各消费者自行释放订阅。
  const shared = core.owner?.run(() => computed(read))
  const getTokens = () => shared ?? computed(read)
  scopes.set(resolve, getTokens)
  return { config: core.config, tokens: getTokens() }
}

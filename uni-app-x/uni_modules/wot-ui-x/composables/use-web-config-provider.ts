import { computed, type App, type ComputedRef } from 'vue'
import { mergeConfig } from './global-config-merge'
import type { GlobalConfig, GlobalConfigInput } from './use-global-config'
import { useWebConfigCore, provideWebConfigCore, provideWebAppConfigCore, webDefaultConfig, type WebConfigCore } from './use-web-config-core'
import { webThemeCssNameForOverride } from '../styles/generated/theme-web-meta.generated'
import { validateThemeConfig } from '../styles/theme-config'
import type { ConfigProviderThemeVars } from '../styles/theme'

function effectiveThemeVars(config: GlobalConfig): ConfigProviderThemeVars {
  const normalized = validateThemeConfig(config.themeConfig)
  const values: ConfigProviderThemeVars = { ...normalized[config.theme], ...config.themeVars }
  // 与全量 resolveTheme 保持一致：已知非字符串或变量引用报错，未知键忽略，空字符串保留。
  for (const [key, value] of Object.entries(values)) {
    if (webThemeCssNameForOverride(key) && value !== undefined && (typeof value !== 'string' || /var\s*\(|\$[\w-]+/.test(value))) {
      throw new Error(`themeVars.${key} 需要具体值，不支持变量引用`)
    }
  }
  return values
}
function createContext(config: ComputedRef<GlobalConfig>, customStyle: () => string): WebConfigCore {
  return { config, customStyle: computed(customStyle), effectiveVars: computed(() => effectiveThemeVars(config.value)) }
}
export function provideWebConfig(input: () => GlobalConfigInput, customStyle: () => string = () => ''): WebConfigCore {
  const parent = useWebConfigCore()
  return provideWebConfigCore(
    createContext(
      computed(() => mergeConfig(parent.config.value, input())),
      customStyle
    )
  )
}
export function provideWebAppConfig(app: App, input: () => GlobalConfigInput): WebConfigCore {
  return provideWebAppConfigCore(
    app,
    createContext(
      computed(() => mergeConfig(webDefaultConfig, input())),
      () => ''
    )
  )
}

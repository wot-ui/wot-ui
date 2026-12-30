import { mergeThemeConfig, validateThemeConfig } from '../styles/theme-config'
import type { GlobalConfig, GlobalConfigInput } from './use-global-config'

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

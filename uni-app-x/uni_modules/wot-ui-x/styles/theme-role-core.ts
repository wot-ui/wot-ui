import { computed, type ComputedRef } from 'vue'
import type { ComponentThemeToken } from './generated/theme-resolver.generated'
import { readThemeToken, type ThemeTokenValues } from './theme-value'
import { isThemeStyleEnabled, themeStyleClass, themeStyleFallback } from './theme-style'

export interface ThemeRoleDefinition {
  token: ComponentThemeToken
  consumer: string
  property: string
  selector: string
}

export type ThemeRoleMap = Readonly<Record<string, ThemeRoleDefinition>>

export interface ThemeRoleOptions {
  explicit?: string
  fallback?: string
}

export type ThemeRoleResult<T extends ThemeRoleMap> = {
  use(role: keyof T): ComputedRef<string>
  enabled(role: keyof T): ComputedRef<boolean>
  class(role: keyof T, options?: ThemeRoleOptions): ComputedRef<string>
  style(role: keyof T, options?: ThemeRoleOptions): ComputedRef<Record<string, string>>
}

/** 组件内部 role API；只消费已生成的单层组件 Token，不暴露给业务主题配置。 */
export function useThemeRoles<T extends ThemeRoleMap>(roles: T, tokens: ComputedRef<ThemeTokenValues>): ThemeRoleResult<T> {
  const role = (name: keyof T) => {
    const definition = roles[name]
    if (!definition) throw new Error('未知组件主题 role：' + String(name))
    return definition
  }
  return {
    use(name) {
      const definition = role(name)
      return computed(() => readThemeToken(tokens.value, definition.token))
    },
    enabled(name) {
      const definition = role(name)
      return computed(() => isThemeStyleEnabled(definition.token, definition.consumer, definition.property, definition.selector))
    },
    class(name, options = {}) {
      const definition = role(name)
      return computed(() =>
        definition.selector.includes('--')
          ? themeStyleClass(() => tokens.value, definition.token, definition.consumer, definition.property, definition.selector, options.explicit)
          : ''
      )
    },
    style(name, options = {}) {
      const definition = role(name)
      return computed(() =>
        themeStyleFallback(() => tokens.value, definition.token, definition.consumer, definition.property, definition.selector, options.fallback)
      )
    }
  }
}

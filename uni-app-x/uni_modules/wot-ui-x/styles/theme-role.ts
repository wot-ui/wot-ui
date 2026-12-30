import { useGlobalConfig } from '../composables/use-global-config'
import { useThemeRoles, type ThemeRoleMap, type ThemeRoleResult } from './theme-role-core'
export type { ThemeRoleDefinition, ThemeRoleMap, ThemeRoleOptions, ThemeRoleResult } from './theme-role-core'

/** 默认完整主题 role 入口保持原有语义；Web 试点组件直接使用有类型的局部快照。 */
export function useComponentTheme<T extends ThemeRoleMap>(roles: T): ThemeRoleResult<T> {
  return useThemeRoles(roles, useGlobalConfig().tokens)
}

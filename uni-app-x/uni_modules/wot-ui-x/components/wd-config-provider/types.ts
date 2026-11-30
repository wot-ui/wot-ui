import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { ButtonConfig, TagConfig } from '../../composables/use-global-config'
import type { ConfigProviderThemeVars, Theme } from '../../styles/theme'
import type { ThemeConfig } from '../../styles/theme-config'

export type { ConfigProviderThemeVars, Theme, ButtonConfig, TagConfig, ThemeConfig }
export const configProviderProps = {
  ...baseProps,
  /**
   * 主题模式，省略时继承父级。
   * 可选值: 'light' | 'dark'
   * 默认值: 继承父级，根级为 'light'
   */
  theme: String as PropType<Theme>,
  /**
   * 语义化主题配置，由 defineTheme 展开为 light/dark 两组扁平 themeVars。
   * 默认值: { light: {}, dark: {} }
   */
  themeConfig: { type: Object as PropType<ThemeConfig>, default: () => ({ light: {}, dark: {} }) },
  /**
   * 主题变量覆盖，值为具体 CSS 字符串。
   * 默认值: {}
   */
  themeVars: { type: Object as PropType<ConfigProviderThemeVars>, default: () => ({}) },
  /**
   * 按钮的 type、size、variant、round 默认配置。
   * 默认值: {}
   */
  button: { type: Object as PropType<ButtonConfig>, default: () => ({}) },
  /**
   * 标签的 size、variant、round 默认配置。
   * 默认值: {}
   */
  tag: { type: Object as PropType<TagConfig>, default: () => ({}) }
}
export type ConfigProviderProps = ExtractPropTypes<typeof configProviderProps>

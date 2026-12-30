// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCalendarViewTheme } from '../../styles/generated/theme-web-calendar-view.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { calendarViewTheme } from './theme.generated'
import type { ComponentCssToken } from '../../styles/theme'

export function useCalendarViewTheme() {
  let themeConfigContext:
    | ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCalendarViewTheme>>>
    | ReturnType<typeof useGlobalConfig>
  // #ifdef WEB || MP-WEIXIN || MP-ALIPAY
  themeConfigContext = useWebThemeScope(resolveWebCalendarViewTheme)
  // #endif
  // #ifndef WEB || MP-WEIXIN || MP-ALIPAY
  themeConfigContext = useGlobalConfig()
  // #endif
  const theme = useThemeRoles(calendarViewTheme, themeConfigContext.tokens)
  const roleBySignature = new Map(
    Object.entries(calendarViewTheme).map(([role, definition]) => [
      [definition.token, definition.consumer, definition.property, definition.selector].join('|'),
      role as keyof typeof calendarViewTheme
    ])
  )
  return {
    theme,
    roleFallback(name: ComponentCssToken, consumer: string, property: string, selector: string) {
      const role = roleBySignature.get([name, consumer, property, selector].join('|'))
      return role ? theme.style(role).value : {}
    }
  }
}

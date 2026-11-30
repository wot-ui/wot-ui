import { useComponentTheme } from '../../styles/theme-role'
import { calendarViewTheme } from './theme.generated'
import type { ComponentCssToken } from '../../styles/theme'

export function useCalendarViewTheme() {
  const theme = useComponentTheme(calendarViewTheme)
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

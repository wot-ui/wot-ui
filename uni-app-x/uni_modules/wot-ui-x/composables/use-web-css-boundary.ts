import { computed } from 'vue'
import type { WebConfigCore } from './use-web-config-core'
import { webThemeCssNameForOverride } from '../styles/generated/theme-web-meta.generated'
import { getWebThemeCssEntries, getWebThemeCssStyle } from '../styles/generated/theme-web-recipe.generated'

/** Web 无 customStyle 时使用声明对象走 style.setProperty，避免大字符串重解析与尾部空值清零整块样式。 */
export function useWebCssBoundaryEntries(core: WebConfigCore) {
  return computed<Record<string, string>>(() => {
    const mode = core.config.value.theme === 'dark' ? 'dark' : 'light'
    const result: Record<string, string> = Object.fromEntries(getWebThemeCssEntries(mode))
    for (const [key, value] of Object.entries(core.effectiveVars.value)) {
      const name = webThemeCssNameForOverride(key)
      if (name !== undefined && value !== undefined) result[name] = value === '' ? 'initial' : value
    }
    return result
  })
}

/** Provider 和 RootPortal 在物理根发布统一的 CSS 变量字符串；空串输出 initial，避免无效 --var:; 清空整段声明。 */
export function useWebCssBoundary(core: WebConfigCore) {
  return computed(() => {
    const declarations = [getWebThemeCssStyle(core.config.value.theme === 'dark' ? 'dark' : 'light')]
    for (const [key, value] of Object.entries(core.effectiveVars.value)) {
      const name = webThemeCssNameForOverride(key)
      if (name !== undefined && value !== undefined) declarations.push(name + ':' + (value === '' ? 'initial' : value) + ';')
    }
    return declarations.join('')
  })
}

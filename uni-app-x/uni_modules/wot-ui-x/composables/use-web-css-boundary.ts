import { computed } from 'vue'
import type { WebConfigCore } from './use-web-config-core'
import { webThemeCssNameForOverride } from '../styles/generated/theme-web-meta.generated'
import { getWebThemeCssStyle } from '../styles/generated/theme-web-recipe.generated'

/** Provider 和 RootPortal 在物理根发布统一的 CSS 变量；不运行全量 TS Resolver。 */
export function useWebCssBoundary(core: WebConfigCore) {
  return computed(() => {
    const declarations = [getWebThemeCssStyle(core.config.value.theme === 'dark' ? 'dark' : 'light')]
    for (const [key, value] of Object.entries(core.effectiveVars.value)) {
      const name = webThemeCssNameForOverride(key)
      if (name !== undefined && value !== undefined) declarations.push(name + ':' + value + ';')
    }
    return declarations.join('')
  })
}

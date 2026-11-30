/** 将已校验的主题依赖编译为普通 TS 赋值与具体 Sass 默认值。 */
import type { ThemeExpression } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
import { analyseThemeSchema } from './theme-schema'

export const generatedThemeHeader = '// 由 pnpm build:x-assets 从 X theme-schema.json 生成，勿手改。\n'
export const themeConfigName = (key: string) => key.replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase())
export const themeVariablesPath = 'styles/generated/variable.scss'
export const themeVariablesUrl = 'wot:theme-variables'

export function compileThemeVariables(lightDefaults: Record<string, string>): string {
  const declarations = Object.keys(lightDefaults)
    .sort()
    .map((key) => '$' + key + ': ' + lightDefaults[key] + ' !default;')
  return generatedThemeHeader + declarations.join('\n') + '\n'
}

/** 生成阶段使用本次 Schema 的变量，包括磁盘产物缺失或过期的情况。 */
export function useInMemoryThemeVariables(source: string): string {
  return source.replace(/(@use\s*['"])(?:\.\.?\/)+styles\/generated\/variable(?:\.scss)?(['"])/g, '$1' + themeVariablesUrl + '$2')
}

/** 过渡期供旧校验器使用，运行期 Resolver 不读取此字符串表示。 */
export function legacyThemeExpression(expression: ThemeExpression): string {
  if (typeof expression === 'string') return expression
  if ('ref' in expression) return '$' + expression.ref
  return expression.concat.map((part) => (typeof part === 'string' ? part : '$' + part.ref)).join('')
}

function compileExpression(expression: ThemeExpression): string {
  if (typeof expression === 'string') return JSON.stringify(expression)
  if ('ref' in expression) return 'tokens[' + JSON.stringify(expression.ref) + ']'
  return expression.concat.map((part) => (typeof part === 'string' ? JSON.stringify(part) : 'tokens[' + JSON.stringify(part.ref) + ']')).join(' + ')
}

export function compileThemeSchema(input: unknown, componentDirectories: readonly string[]): Record<string, string> {
  const { schema, orders, defaults } = analyseThemeSchema(input, componentDirectories)
  const keys = Object.keys(schema.tokens).sort()
  const components = keys.filter((key) => schema.tokens[key].layer === 'component')
  let resolver = generatedThemeHeader
  resolver += 'export const themeTokenNames = ' + JSON.stringify(keys) + ' as const\n'
  resolver += 'export type ThemeToken = (typeof themeTokenNames)[number]\n'
  resolver += 'export type ResolvedTheme = Record<ThemeToken, string>\n'
  resolver += 'export const themeOverrideNames = ' + JSON.stringify(keys.map(themeConfigName)) + ' as const\n'
  resolver += 'export type ConfigProviderThemeVars = Partial<Record<(typeof themeOverrideNames)[number], string>>\n'
  resolver += '/** 完整组件映射，不代表 CSS 消费已获平台准入。 */\n'
  resolver +=
    'export const componentThemeCssNames = ' +
    JSON.stringify(Object.fromEntries(components.map((key) => [key, schema.tokens[key].cssVar]))) +
    ' as const\n'
  resolver += 'export type ComponentThemeToken = keyof typeof componentThemeCssNames\n'
  for (const mode of ['light', 'dark'] as const) {
    resolver += `\nexport function resolve${mode === 'light' ? 'Light' : 'Dark'}Theme(overrides: ConfigProviderThemeVars = {}): ResolvedTheme {\n`
    resolver += '  const tokens = {} as ResolvedTheme\n'
    for (const key of orders[mode]) {
      const config = 'overrides.' + themeConfigName(key)
      const token = schema.tokens[key]
      resolver +=
        '  tokens[' +
        JSON.stringify(key) +
        '] = ' +
        config +
        ' !== undefined ? ' +
        config +
        ' : ' +
        compileExpression(token.modes?.[mode] ?? token.value) +
        '\n'
    }
    resolver += '  return tokens\n}\n'
  }
  return { 'styles/generated/theme-resolver.generated.ts': resolver, [themeVariablesPath]: compileThemeVariables(defaults.light) }
}

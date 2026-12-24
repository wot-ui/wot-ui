/** 将已校验的主题依赖编译为普通 TS 赋值与具体 Sass 默认值。 */
import type { ThemeExpression, ThemeSchema } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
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

/** 明暗图分别合法不代表联合图无环。联合排序失败时保留原有的分模式编译。 */
function sharedThemeOrder(schema: ThemeSchema, keys: string[]): string[] | undefined {
  function references(value: ThemeExpression): string[] {
    if (typeof value === 'string') return []
    if ('ref' in value) return [value.ref]
    return value.concat.flatMap((part) => (typeof part === 'string' ? [] : [part.ref]))
  }
  const order: string[] = []
  const active = new Set<string>()
  const done = new Set<string>()
  function visit(key: string): boolean {
    if (done.has(key)) return true
    if (active.has(key)) return false
    active.add(key)
    const token = schema.tokens[key]
    const deps = new Set([...references(token.modes?.light ?? token.value), ...references(token.modes?.dark ?? token.value)])
    for (const dep of deps) if (!visit(dep)) return false
    active.delete(key)
    done.add(key)
    order.push(key)
    return true
  }
  for (const key of keys) if (!visit(key)) return undefined
  return order
}

function compileSeparateResolvers(schema: ThemeSchema, orders: Record<'light' | 'dark', string[]>): string {
  let resolver = ''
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
  return resolver
}

/** 两个拓扑序都是同一组 Token 的排列；最长公共子序列等价于暗色索引的最长递增子序列。 */
function commonThemeOrder(light: string[], dark: string[]): string[] {
  const indexes = new Map(dark.map((key, index) => [key, index]))
  const positions = light.map((key) => indexes.get(key)!)
  const tails: number[] = []
  const previous = Array<number>(light.length).fill(-1)
  for (let index = 0; index < light.length; index++) {
    let left = 0
    let right = tails.length
    while (left < right) {
      const middle = Math.floor((left + right) / 2)
      if (positions[tails[middle]] < positions[index]) left = middle + 1
      else right = middle
    }
    if (left > 0) previous[index] = tails[left - 1]
    tails[left] = index
  }
  const common: string[] = []
  for (let index = tails[tails.length - 1]; index >= 0; index = previous[index]) common.push(light[index])
  return common.reverse()
}

function compileSharedResolver(schema: ThemeSchema, orders: Record<'light' | 'dark', string[]>): string {
  let resolver = '\nfunction resolveSharedTheme(dark: boolean, overrides: ConfigProviderThemeVars): ResolvedTheme {\n'
  resolver += '  const tokens = {} as ResolvedTheme\n'
  resolver += '  const assign = (token: ThemeToken, value: string | undefined, fallback: string) => {\n'
  resolver += '    tokens[token] = value !== undefined ? value : fallback\n  }\n'
  const assign = (key: string, value: string, indent = '  ') =>
    `${indent}assign(${JSON.stringify(key)}, overrides.${themeConfigName(key)}, ${value})\n`
  const expression = (key: string, mode: 'light' | 'dark') => compileExpression(schema.tokens[key].modes?.[mode] ?? schema.tokens[key].value)
  let lightIndex = 0
  let darkIndex = 0
  function emitDivergence(lightEnd: number, darkEnd: number) {
    const light = orders.light.slice(lightIndex, lightEnd)
    const dark = orders.dark.slice(darkIndex, darkEnd)
    if (dark.length) {
      resolver += '  if (dark) {\n' + dark.map((key) => assign(key, expression(key, 'dark'), '    ')).join('') + '  }'
      if (light.length) resolver += ' else {\n' + light.map((key) => assign(key, expression(key, 'light'), '    ')).join('') + '  }'
      resolver += '\n'
    } else if (light.length) {
      resolver += '  if (!dark) {\n' + light.map((key) => assign(key, expression(key, 'light'), '    ')).join('') + '  }\n'
    }
  }
  // 只合并两种原始赋值序列中的公共子序列；保留每个模式原有的计算和键插入顺序。
  for (const key of commonThemeOrder(orders.light, orders.dark)) {
    const lightEnd = orders.light.indexOf(key, lightIndex)
    const darkEnd = orders.dark.indexOf(key, darkIndex)
    emitDivergence(lightEnd, darkEnd)
    lightIndex = lightEnd + 1
    darkIndex = darkEnd + 1
    const light = expression(key, 'light')
    const dark = expression(key, 'dark')
    resolver += assign(key, light === dark ? light : `dark ? ${dark} : ${light}`)
  }
  emitDivergence(orders.light.length, orders.dark.length)
  resolver += '  return tokens\n}\n'
  resolver +=
    '\nexport function resolveLightTheme(overrides: ConfigProviderThemeVars = {}): ResolvedTheme {\n  return resolveSharedTheme(false, overrides)\n}\n'
  resolver +=
    '\nexport function resolveDarkTheme(overrides: ConfigProviderThemeVars = {}): ResolvedTheme {\n  return resolveSharedTheme(true, overrides)\n}\n'
  return resolver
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
  const sharedOrder = sharedThemeOrder(schema, keys)
  resolver += sharedOrder ? compileSharedResolver(schema, orders) : compileSeparateResolvers(schema, orders)
  return { 'styles/generated/theme-resolver.generated.ts': resolver, [themeVariablesPath]: compileThemeVariables(defaults.light) }
}

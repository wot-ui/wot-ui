/** H5/MP 的 CSS-first 预编译资产；不改变现有全量 TS Resolver。 */
import type { ThemeExpression, ThemeSchema } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
import { generatedThemeHeader, themeConfigName } from './compile-theme-schema'
import { analyseThemeSchema } from './theme-schema'

export const webThemeMetaPath = 'styles/generated/theme-web-meta.generated.ts'
export const webThemeRecipePath = 'styles/generated/theme-web-recipe.generated.ts'
const privatePrefix = '--wot-x-internal-'

export interface WebThemeScope {
  name: string
  owner: string
  /** 不属于该组件、但逻辑层/角色确实读取的 Token。 */
  extras: string[]
}

export const webThemeScopes: readonly WebThemeScope[] = [
  { name: 'button', owner: 'wd-button', extras: ['base-transparent'] },
  { name: 'icon', owner: 'wd-icon', extras: ['icon-main'] },
  { name: 'loading', owner: 'wd-loading', extras: [] },
  { name: 'popup', owner: 'wd-popup', extras: [] },
  { name: 'overlay', owner: 'wd-overlay', extras: [] },
  { name: 'circle', owner: 'wd-circle', extras: ['text-main'] }
]

export const webThemeScopePath = (name: string) => `styles/generated/theme-web-${name}.generated.ts`
type EncodedExpression = string | number | (string | number)[]

function references(value: ThemeExpression): string[] {
  if (typeof value === 'string') return []
  if ('ref' in value) return [value.ref]
  return value.concat.flatMap((part) => (typeof part === 'string' ? [] : [part.ref]))
}

/** 只跟随真实声明的明暗依赖；返回的类型与值均为精确闭包。 */
export function webScopeTokenNames(schema: ThemeSchema, scope: WebThemeScope): string[] {
  const keys = Object.keys(schema.tokens).filter((key) => schema.tokens[key].owner === scope.owner)
  if (!keys.length) throw new Error(`Web 主题 ${scope.name}：组件 ${scope.owner} 没有 Token`)
  const selected = new Set<string>()
  function visit(key: string) {
    if (selected.has(key)) return
    if (!Object.prototype.hasOwnProperty.call(schema.tokens, key)) throw new Error(`Web 主题 ${scope.name}：缺少 Token ${key}`)
    selected.add(key)
    const token = schema.tokens[key]
    for (const mode of ['light', 'dark'] as const) {
      for (const ref of references(token.modes?.[mode] ?? token.value)) visit(ref)
    }
  }
  for (const key of [...keys, ...scope.extras]) visit(key)
  return [...selected].sort()
}

function compileExpression(value: ThemeExpression): string {
  if (typeof value === 'string') return JSON.stringify(value)
  if ('ref' in value) return `tokens[${JSON.stringify(value.ref)}]`
  return value.concat.map((part) => (typeof part === 'string' ? JSON.stringify(part) : `tokens[${JSON.stringify(part.ref)}]`)).join(' + ')
}

function compileScope(schema: ThemeSchema, orders: Record<'light' | 'dark', string[]>, scope: WebThemeScope): string {
  if (!/^[a-z][a-z0-9-]*$/.test(scope.name)) throw new Error('Web 主题非法范围名：' + scope.name)
  const keys = webScopeTokenNames(schema, scope)
  const selected = new Set(keys)
  const name = scope.name.charAt(0).toUpperCase() + scope.name.slice(1).replace(/-([a-z])/g, (_, char: string) => char.toUpperCase())
  const tokenType = `Web${name}Token`
  const themeType = `Web${name}Theme`
  let code = generatedThemeHeader
  code += "import type { ConfigProviderThemeVars } from './theme-resolver.generated'\n"
  code += 'export const scopeTokenNames = ' + JSON.stringify(keys) + ' as const\n'
  code += `export type ${tokenType} = (typeof scopeTokenNames)[number]\n`
  code += `export type ${themeType} = Record<${tokenType}, string>\n`
  const components = keys.filter((key) => schema.tokens[key].layer === 'component')
  const aliases = Object.fromEntries(
    components.filter((key) => schema.tokens[key].cssVar !== '--wot-' + key).map((key) => [key, schema.tokens[key].cssVar])
  )
  code += 'const componentNames = new Set<string>(' + JSON.stringify(components) + ')\n'
  code += 'const componentAliases: Record<string, string> = ' + JSON.stringify(aliases) + '\n'
  code +=
    "export function webScopeCssName(name: string): string | undefined { return componentNames.has(name) ? (componentAliases[name] ?? '--wot-' + name) : undefined }\n"
  code += `export function resolveWeb${name}Theme(mode: 'light' | 'dark', overrides: ConfigProviderThemeVars = {}): ${themeType} {\n`
  code += `  const tokens = {} as ${themeType}\n`
  code += `  const assign = (key: ${tokenType}, value: string | undefined, fallback: string) => { tokens[key] = value !== undefined ? value : fallback }\n`
  code += "  if (mode === 'dark') {\n"
  for (const mode of ['dark', 'light'] as const) {
    if (mode === 'light') code += '  } else {\n'
    for (const key of orders[mode]) {
      if (!selected.has(key)) continue
      const token = schema.tokens[key]
      code += `    assign(${JSON.stringify(key)}, overrides.${themeConfigName(key)}, ${compileExpression(token.modes?.[mode] ?? token.value)})\n`
    }
  }
  return code + '  }\n  return tokens\n}\n'
}

export function compileWebThemeAssets(input: unknown, componentDirectories: readonly string[], scopes = webThemeScopes): Record<string, string> {
  const { schema, orders } = analyseThemeSchema(input, componentDirectories)
  const keys = Object.keys(schema.tokens).sort()
  const indexes = new Map(keys.map((key, index) => [key, index]))
  const privateIndexes: number[] = []
  const customNames: Record<number, string> = {}
  const cssNames = new Set<string>()
  for (let index = 0; index < keys.length; index++) {
    const key = keys[index]
    const token = schema.tokens[key]
    const name = token.cssVar ?? privatePrefix + key
    if (cssNames.has(name)) throw new Error(`Web 主题 CSS 名称冲突：${name}`)
    cssNames.add(name)
    if (token.layer !== 'component') privateIndexes.push(index)
    else if (name !== '--wot-' + key) customNames[index] = name
  }
  const meta =
    generatedThemeHeader +
    [
      'export const webThemeTokenNames = ' + JSON.stringify(keys) + ' as const',
      'const privateIndexes = new Set<number>(' + JSON.stringify(privateIndexes) + ')',
      'const customNames: Record<number, string> = ' + JSON.stringify(customNames),
      'export const webThemeOverrideNames = webThemeTokenNames.map((name) => name.replace(/-([a-z\\d])/g, (_, char: string) => char.toUpperCase()))',
      'const tokenIndexByOverride = new Map(webThemeOverrideNames.map((name, index) => [name, index]))',
      'export function webThemeCssNameAt(index: number): string { return customNames[index] ?? (privateIndexes.has(index) ? ' +
        JSON.stringify(privatePrefix) +
        " : '--wot-') + webThemeTokenNames[index] }",
      'export function webThemeCssNameForOverride(key: string): string | undefined { const index = tokenIndexByOverride.get(key); return index === undefined ? undefined : webThemeCssNameAt(index) }'
    ].join('\n') +
    '\n'
  function encode(value: ThemeExpression): EncodedExpression {
    if (typeof value === 'string') return value
    if ('ref' in value) return indexes.get(value.ref)!
    return value.concat.map((part) => (typeof part === 'string' ? part : indexes.get(part.ref)!))
  }
  const light: EncodedExpression[] = []
  const dark: Record<number, EncodedExpression> = {}
  for (let index = 0; index < keys.length; index++) {
    const token = schema.tokens[keys[index]]
    const a = encode(token.modes?.light ?? token.value)
    const b = encode(token.modes?.dark ?? token.value)
    light.push(a)
    if (JSON.stringify(a) !== JSON.stringify(b)) dark[index] = b
  }
  const recipe =
    generatedThemeHeader +
    [
      "import { webThemeCssNameAt } from './theme-web-meta.generated'",
      'type CssExpression = string | number | (string | number)[]',
      'const expressions: CssExpression[] = ' + JSON.stringify(light),
      'const darkOverrides: Record<number, CssExpression> = ' + JSON.stringify(dark),
      "const styles: Partial<Record<'light' | 'dark', string>> = {}",
      "function cssPart(part: string | number): string { return typeof part === 'number' ? 'var(' + webThemeCssNameAt(part) + ')' : part }",
      '/** 每种模式只生成一次 CSS 声明，浏览器/小程序解析 var 链；这里不解析主题值。 */',
      "export function getWebThemeCssStyle(mode: 'light' | 'dark'): string {",
      '  const cached = styles[mode]',
      '  if (cached !== undefined) return cached',
      '  const declarations: string[] = []',
      '  for (let index = 0; index < expressions.length; index++) {',
      "    const expression = mode === 'dark' && darkOverrides[index] !== undefined ? darkOverrides[index] : expressions[index]",
      "    const value = Array.isArray(expression) ? expression.map(cssPart).join('') : cssPart(expression)",
      "    declarations.push(webThemeCssNameAt(index) + ':' + value + ';')",
      '  }',
      "  const result = declarations.join('')",
      '  styles[mode] = result',
      '  return result',
      '}'
    ].join('\n') +
    '\n'
  const outputs: Record<string, string> = { [webThemeMetaPath]: meta, [webThemeRecipePath]: recipe }
  for (const scope of scopes) {
    const file = webThemeScopePath(scope.name)
    if (outputs[file]) throw new Error(`重复 Web 主题范围 ${scope.name}`)
    outputs[file] = compileScope(schema, orders, scope)
  }
  return outputs
}

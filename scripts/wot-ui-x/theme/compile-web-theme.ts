/** H5/MP 的 CSS-first 预编译资产；不改变现有全量 TS Resolver。 */
import type { ThemeExpression, ThemeSchema } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
import { generatedThemeHeader, themeConfigName } from './compile-theme-schema'
import { analyseThemeSchema } from './theme-schema'

export const webThemeMetaPath = 'styles/generated/theme-web-meta.generated.ts'
export const webThemeRecipePath = 'styles/generated/theme-web-recipe.generated.ts'
export const webThemeBasePath = 'styles/generated/theme-web-base.generated.ts'
const privatePrefix = '--wot-x-internal-'
const q = (value: string) => JSON.stringify(value)
const modeParam = `mode: ${q('light')} | ${q('dark')}`

export interface WebThemeScope {
  name: string
  owner: string
  /** 不属于该组件、但逻辑层确实读取的其他组件 Token。 */
  extras: string[]
}

/** 显式跨组件 Token 读取清单；base/semantic 已统一放入共享核。 */
export const webScopeExtras: Readonly<Record<string, readonly string[]>> = {
  'wd-cascader': ['action-sheet-close-color', 'action-sheet-close-font-size', 'action-sheet-close-right'],
  'wd-datetime-picker': ['popup-bg'],
  'wd-drop-menu': ['drop-item-modal-bg'],
  'wd-form-item': [
    'cell-title-font-size',
    'cell-title-font-size-large',
    'cell-title-line-height',
    'cell-title-line-height-large',
    'cell-value-color',
    'cell-value-font-size',
    'cell-value-font-size-large',
    'cell-value-line-height',
    'cell-value-line-height-large'
  ]
}

export const webThemeScopePath = (name: string) => `styles/generated/theme-web-${name}.generated.ts`
export const webScopeShortName = (owner: string) => (owner.startsWith('wd-') ? owner.slice(3) : owner)
export const webScopePascalName = (name: string) =>
  name.charAt(0).toUpperCase() + name.slice(1).replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase())

type EncodedExpression = string | number | (string | number)[]

function references(value: ThemeExpression): string[] {
  if (typeof value === 'string') return []
  if ('ref' in value) return [value.ref]
  return value.concat.flatMap((part) => (typeof part === 'string' ? [] : [part.ref]))
}

/** 自动发现 Schema 中所有组件 owner，避免硬编码试点白名单。 */
export function discoverWebThemeScopes(schema: ThemeSchema): WebThemeScope[] {
  const owners = [...new Set(Object.values(schema.tokens).flatMap((token) => (token.owner ? [token.owner] : [])))].sort()
  return owners.map((owner) => ({
    name: webScopeShortName(owner),
    owner,
    extras: [...(webScopeExtras[owner] ?? [])]
  }))
}

/** 返回组件自身及跨组件依赖闭包中的 component 层 Token（不含 base/semantic）。 */
export function webScopeTokenNames(schema: ThemeSchema, scope: WebThemeScope): string[] {
  const keys = Object.keys(schema.tokens).filter((key) => schema.tokens[key].owner === scope.owner)
  if (!keys.length) throw new Error(`Web 主题 ${scope.name}：组件 ${scope.owner} 没有 Token`)
  const selected = new Set<string>()
  function visit(key: string) {
    if (selected.has(key)) return
    if (!Object.prototype.hasOwnProperty.call(schema.tokens, key)) throw new Error(`Web 主题 ${scope.name}：缺少 Token ${key}`)
    const token = schema.tokens[key]
    if (token.layer !== 'component') return
    selected.add(key)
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

/** 判断子集联合依赖图是否无环；成环时回退为分模式输出。 */
function isSubsetJointAcyclic(schema: ThemeSchema, selected: Set<string>): boolean {
  const active = new Set<string>()
  const done = new Set<string>()
  function visit(key: string): boolean {
    if (!selected.has(key) || done.has(key)) return true
    if (active.has(key)) return false
    active.add(key)
    const token = schema.tokens[key]
    const deps = new Set([...references(token.modes?.light ?? token.value), ...references(token.modes?.dark ?? token.value)])
    for (const dep of deps) if (!visit(dep)) return false
    active.delete(key)
    done.add(key)
    return true
  }
  for (const key of selected) if (!visit(key)) return false
  return true
}

/** 两个拓扑序都是同一组 Token 的排列；最长公共子序列等价于暗色索引的最长递增子序列。 */
function commonThemeOrder(light: string[], dark: string[]): string[] {
  if (!light.length || !dark.length) return []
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

function emitSharedAssignments(schema: ThemeSchema, lightOrder: string[], darkOrder: string[], selected: Set<string>): string {
  const light = lightOrder.filter((key) => selected.has(key))
  const dark = darkOrder.filter((key) => selected.has(key))
  const expr = (key: string, mode: 'light' | 'dark') => compileExpression(schema.tokens[key].modes?.[mode] ?? schema.tokens[key].value)
  const assign = (key: string, value: string, indent = '  ') =>
    `${indent}assign(${JSON.stringify(key)}, overrides.${themeConfigName(key)}, ${value})\n`
  if (!isSubsetJointAcyclic(schema, selected)) {
    let body = `  if (mode === ${q('dark')}) {\n`
    for (const key of dark) body += assign(key, expr(key, 'dark'), '    ')
    body += '  } else {\n'
    for (const key of light) body += assign(key, expr(key, 'light'), '    ')
    return body + '  }\n'
  }
  let body = ''
  const common = commonThemeOrder(light, dark)
  const needsDarkFlag =
    common.length !== light.length || common.length !== dark.length || common.some((key) => expr(key, 'light') !== expr(key, 'dark'))
  if (needsDarkFlag) body += `  const dark = mode === ${q('dark')}\n`
  let lightIndex = 0
  let darkIndex = 0
  function emitDivergence(lightEnd: number, darkEnd: number) {
    const lSlice = light.slice(lightIndex, lightEnd)
    const dSlice = dark.slice(darkIndex, darkEnd)
    if (dSlice.length) {
      body += '  if (dark) {\n' + dSlice.map((key) => assign(key, expr(key, 'dark'), '    ')).join('') + '  }'
      if (lSlice.length) body += ' else {\n' + lSlice.map((key) => assign(key, expr(key, 'light'), '    ')).join('') + '  }'
      body += '\n'
    } else if (lSlice.length) {
      body += '  if (!dark) {\n' + lSlice.map((key) => assign(key, expr(key, 'light'), '    ')).join('') + '  }\n'
    }
  }
  for (const key of common) {
    const lightEnd = light.indexOf(key, lightIndex)
    const darkEnd = dark.indexOf(key, darkIndex)
    emitDivergence(lightEnd, darkEnd)
    lightIndex = lightEnd + 1
    darkIndex = darkEnd + 1
    const lv = expr(key, 'light')
    const dv = expr(key, 'dark')
    body += assign(key, lv === dv ? lv : `dark ? ${dv} : ${lv}`)
  }
  emitDivergence(light.length, dark.length)
  return body
}

function compileBaseCore(schema: ThemeSchema, orders: Record<'light' | 'dark', string[]>): string {
  const keys = Object.keys(schema.tokens)
    .filter((key) => schema.tokens[key].layer !== 'component')
    .sort()
  const selected = new Set(keys)
  let code = generatedThemeHeader
  code += `import type { ConfigProviderThemeVars } from ${q('./theme-resolver.generated')}\n`
  code += 'export const webBaseTokenNames = ' + JSON.stringify(keys) + ' as const\n'
  code += 'export type WebBaseToken = (typeof webBaseTokenNames)[number]\n'
  code += 'export type WebBaseTheme = Record<WebBaseToken, string>\n'
  code += `export function resolveWebBaseTheme(${modeParam}, overrides: ConfigProviderThemeVars = {}): WebBaseTheme {\n`
  code += '  const tokens = {} as WebBaseTheme\n'
  code += '  const assign = (key: WebBaseToken, value: string | undefined, fallback: string) => {\n'
  code += '    tokens[key] = value !== undefined ? value : fallback\n  }\n'
  code += emitSharedAssignments(schema, orders.light, orders.dark, selected)
  return code + '  return tokens\n}\n'
}

function compileScope(schema: ThemeSchema, orders: Record<'light' | 'dark', string[]>, scope: WebThemeScope): string {
  if (!/^[a-z][a-z0-9-]*$/.test(scope.name)) throw new Error('Web 主题非法范围名：' + scope.name)
  const keys = webScopeTokenNames(schema, scope)
  const selected = new Set(keys)
  const name = webScopePascalName(scope.name)
  const ownTokenType = `Web${name}OwnToken`
  const tokenType = `Web${name}Token`
  const themeType = `Web${name}Theme`
  let code = generatedThemeHeader
  code += `import type { ConfigProviderThemeVars } from ${q('./theme-resolver.generated')}\n`
  code += `import type { WebBaseTheme, WebBaseToken } from ${q('./theme-web-base.generated')}\n`
  code += 'export const scopeTokenNames = ' + JSON.stringify(keys) + ' as const\n'
  code += `export type ${ownTokenType} = (typeof scopeTokenNames)[number]\n`
  code += `export type ${tokenType} = WebBaseToken | ${ownTokenType}\n`
  code += `export type ${themeType} = Record<${tokenType}, string>\n`
  const aliases = Object.fromEntries(
    keys.filter((key) => schema.tokens[key].cssVar !== '--wot-' + key).map((key) => [key, schema.tokens[key].cssVar])
  )
  if (Object.keys(aliases).length) {
    code += 'const componentNames = new Set<string>(scopeTokenNames)\n'
    code += 'const componentAliases: Record<string, string> = ' + JSON.stringify(aliases) + '\n'
    code += `export function webScopeCssName(name: string): string | undefined {\n  return componentNames.has(name) ? componentAliases[name] ?? ${q(
      '--wot-'
    )} + name : undefined\n}\n`
  } else {
    code += 'const componentNames = new Set<string>(scopeTokenNames)\n'
    code += `export function webScopeCssName(name: string): string | undefined {\n  return componentNames.has(name) ? ${q(
      '--wot-'
    )} + name : undefined\n}\n`
  }
  code += `export function resolveWeb${name}Theme(mode: 'light' | 'dark', base: WebBaseTheme, overrides: ConfigProviderThemeVars = {}): ${themeType} {\n`
  code += `  const tokens = { ...base } as ${themeType}\n`
  code += `  const assign = (key: ${ownTokenType}, value: string | undefined, fallback: string) => {\n`
  code += '    tokens[key] = value !== undefined ? value : fallback\n  }\n'
  code += emitSharedAssignments(schema, orders.light, orders.dark, selected)
  return code + '  return tokens\n}\n'
}

export function compileWebThemeAssets(input: unknown, componentDirectories: readonly string[], scopes?: WebThemeScope[]): Record<string, string> {
  const { schema, orders } = analyseThemeSchema(input, componentDirectories)
  const resolvedScopes = scopes ?? discoverWebThemeScopes(schema)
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
  const prefixAlphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let previousKey = ''
  const encodedNames = keys.map((key) => {
    let shared = 0
    while (shared < previousKey.length && shared < key.length && previousKey[shared] === key[shared] && shared < prefixAlphabet.length - 1) shared++
    const part = prefixAlphabet[shared] + key.slice(shared)
    previousKey = key
    return part
  })
  const privateRanges: number[] = []
  for (let i = 0; i < privateIndexes.length; ) {
    let j = i
    while (j + 1 < privateIndexes.length && privateIndexes[j + 1] === privateIndexes[j] + 1) j++
    privateRanges.push(privateIndexes[i], j - i + 1)
    i = j + 1
  }
  const meta =
    generatedThemeHeader +
    [
      `const prefixAlphabet = ${q(prefixAlphabet)}`,
      `const packedTokenNames = ${q(encodedNames.join('|'))}.split(${q('|')})`,
      `let previousTokenName = ${q('')}`,
      'export const webThemeTokenNames: readonly string[] = packedTokenNames.map((entry) => {',
      '  previousTokenName = previousTokenName.slice(0, prefixAlphabet.indexOf(entry[0])) + entry.slice(1)',
      '  return previousTokenName',
      '})',
      `const privateRanges = ${JSON.stringify(privateRanges)}`,
      'const privateIndexes = new Set<number>()',
      'for (let i = 0; i < privateRanges.length; i += 2) {',
      '  for (let j = 0; j < privateRanges[i + 1]; j++) privateIndexes.add(privateRanges[i] + j)',
      '}',
      'const customNames: Record<number, string> = ' + JSON.stringify(customNames),
      'export const webThemeOverrideNames = webThemeTokenNames.map((name) => name.replace(/-([a-z\\d])/g, (_, char: string) => char.toUpperCase()))',
      'const tokenIndexByOverride = new Map(webThemeOverrideNames.map((name, index) => [name, index]))',
      'export function webThemeCssNameAt(index: number): string {',
      `  return customNames[index] ?? (privateIndexes.has(index) ? ${q(privatePrefix)} : ${q('--wot-')}) + webThemeTokenNames[index]`,
      '}',
      'export function webThemeCssNameForOverride(key: string): string | undefined {',
      '  const index = tokenIndexByOverride.get(key)',
      '  return index === undefined ? undefined : webThemeCssNameAt(index)',
      '}'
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
      `import { webThemeCssNameAt } from ${q('./theme-web-meta.generated')}`,
      'type CssExpression = string | number | (string | number)[]',
      'const expressions: CssExpression[] = ' + JSON.stringify(light),
      'const darkOverrides: Record<number, CssExpression> = ' + JSON.stringify(dark),
      `const entriesCache: Partial<Record<${q('light')} | ${q('dark')}, ReadonlyArray<readonly [string, string]>>> = {}`,
      `const styles: Partial<Record<${q('light')} | ${q('dark')}, string>> = {}`,
      'function cssPart(part: string | number): string {',
      `  return typeof part === ${q('number')} ? ${q('var(')} + webThemeCssNameAt(part) + ${q(')')} : part`,
      '}',
      '/** 每种模式只生成一次 CSS 声明条目，供 Web 对象补丁与字符串序列化共用。 */',
      `export function getWebThemeCssEntries(${modeParam}): ReadonlyArray<readonly [string, string]> {`,
      '  const cached = entriesCache[mode]',
      '  if (cached !== undefined) return cached',
      '  const result: Array<readonly [string, string]> = []',
      '  for (let index = 0; index < expressions.length; index++) {',
      `    const expression = mode === ${q('dark')} && darkOverrides[index] !== undefined ? darkOverrides[index] : expressions[index]`,
      `    const value = Array.isArray(expression) ? expression.map(cssPart).join(${q('')}) : cssPart(expression)`,
      '    result.push([webThemeCssNameAt(index), value] as const)',
      '  }',
      '  entriesCache[mode] = result',
      '  return result',
      '}',
      '/** 每种模式只生成一次 CSS 声明，浏览器/小程序解析 var 链；这里不解析主题值。 */',
      `export function getWebThemeCssStyle(${modeParam}): string {`,
      '  const cached = styles[mode]',
      '  if (cached !== undefined) return cached',
      `  const result = getWebThemeCssEntries(mode).map(([name, value]) => name + ${q(':')} + value + ${q(';')}).join(${q('')})`,
      '  styles[mode] = result',
      '  return result',
      '}'
    ].join('\n') +
    '\n'
  const outputs: Record<string, string> = {
    [webThemeMetaPath]: meta,
    [webThemeRecipePath]: recipe,
    [webThemeBasePath]: compileBaseCore(schema, orders)
  }
  for (const scope of resolvedScopes) {
    const file = webThemeScopePath(scope.name)
    if (outputs[file]) throw new Error(`重复 Web 主题范围 ${scope.name}`)
    outputs[file] = compileScope(schema, orders, scope)
  }
  return outputs
}

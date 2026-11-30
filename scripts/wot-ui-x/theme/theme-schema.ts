/** X 主题 Schema 的构建期校验与依赖排序；不进入组件运行期。 */
import ts from 'typescript'
import type {
  ThemeExpression,
  ThemeSchema,
  ThemeSchemaToken,
  ThemeTokenLayer,
  ThemeValueType
} from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'

const layers: ThemeTokenLayer[] = ['base', 'semantic', 'component']
const valueTypes: ThemeValueType[] = ['color', 'number', 'length', 'time', 'css']
const keyPattern = /^[a-z][a-z\d_-]*$/
const functions = new Set(['calc', 'rgb', 'rgba', 'hsl', 'hsla', 'linear-gradient', 'cubic-bezier', 'translateX', 'translateY'])
const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key)
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

/** JSON.parse 会丢弃重复键；源文件先单独检查，避免错误映射被静默覆盖。 */
export function parseThemeSchema(source: string): unknown {
  const value: unknown = JSON.parse(source)
  const file = ts.parseJsonText('theme-schema.json', source)
  function inspect(node: ts.Node) {
    if (ts.isObjectLiteralExpression(node)) {
      const names = new Set<string>()
      for (const property of node.properties) {
        if (ts.isPropertyAssignment(property) && ts.isStringLiteral(property.name)) {
          if (names.has(property.name.text)) fail(property.name.text, '重复 JSON 字段')
          names.add(property.name.text)
        }
      }
    }
    ts.forEachChild(node, inspect)
  }
  inspect(file)
  return value
}

function fail(key: string, message: string): never {
  throw new Error(`主题 Schema ${key}：${message}`)
}

function fields(value: Record<string, unknown>, allowed: string[], key: string) {
  for (const name of Object.keys(value)) if (!allowed.includes(name)) fail(key, '未知字段 ' + name)
}

function literal(value: unknown, key: string, fragment = false): asserts value is string {
  if (typeof value !== 'string' || (!fragment && !value.trim())) fail(key, '需要具体 CSS 字符串')
  if (/\$|var\s*\(|[{};]|\/\*|\*\//i.test(value)) fail(key, '具体值不能包含 Token/CSS 变量引用或样式声明')
}

function expression(value: unknown, key: string): asserts value is ThemeExpression {
  if (typeof value === 'string') return literal(value, key)
  if (!object(value)) fail(key, '表达式必须是具体值、ref 或 concat')
  if (own(value, 'ref')) {
    fields(value, ['ref'], key)
    if (typeof value.ref !== 'string' || !keyPattern.test(value.ref)) fail(key, 'ref 必须是合法 Token 名称')
    return
  }
  fields(value, ['concat'], key)
  if (!Array.isArray(value.concat) || value.concat.length < 2) fail(key, 'concat 必须包含至少两个片段')
  for (const part of value.concat) {
    if (typeof part === 'string') literal(part, key, true)
    else if (object(part) && own(part, 'ref')) expression(part, key)
    else fail(key, 'concat 只接受字符串和 ref')
  }
}

function references(value: ThemeExpression): string[] {
  if (typeof value === 'string') return []
  if ('ref' in value) return [value.ref]
  return value.concat.flatMap((part) => (typeof part === 'string' ? [] : [part.ref]))
}

function validateValue(value: string, token: ThemeSchemaToken, key: string) {
  literal(value, key)
  let depth = 0
  for (const char of value) {
    if (char === '(') depth++
    if (char === ')' && --depth < 0) fail(key, 'CSS 括号不平衡')
  }
  if (depth !== 0) fail(key, 'CSS 括号不平衡')
  for (const match of value.matchAll(/([a-zA-Z-]+)\s*\(/g)) if (!functions.has(match[1])) fail(key, '不支持的 CSS 表达式 ' + match[1])
  const number = '[+-]?(?:\\d*\\.)?\\d+'
  const patterns: Record<Exclude<ThemeValueType, 'css'>, RegExp> = {
    color: /^(?:#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})|rgba?\(.+\)|hsla?\(.+\)|transparent|currentColor)$/i,
    number: new RegExp('^' + number + '$'),
    length: new RegExp('^(?:' + number + '(?:px|rpx|em|rem|vw|vh|%)|0|calc\\(.+\\))$'),
    time: new RegExp('^' + number + '(?:s|ms)$')
  }
  if (token.valueType !== 'css' && !patterns[token.valueType].test(value)) fail(key, '默认结果不符合值类别 ' + token.valueType + '：' + value)
}

export interface AnalysedThemeSchema {
  schema: ThemeSchema
  orders: Record<'light' | 'dark', string[]>
  defaults: Record<'light' | 'dark', Record<string, string>>
}

export function analyseThemeSchema(input: unknown, componentDirectories: readonly string[]): AnalysedThemeSchema {
  if (!object(input) || input.version !== 1 || !object(input.tokens)) fail('root', '需要 version:1 和 tokens 对象')
  fields(input, ['version', 'tokens'], 'root')
  if (!Object.keys(input.tokens).length) fail('root', 'tokens 不能为空')
  const owners = new Set(componentDirectories)
  const cssNames = new Map<string, string>()
  const configNames = new Map<string, string>()
  const sassNames = new Map<string, string>()
  for (const [key, value] of Object.entries(input.tokens)) {
    if (!keyPattern.test(key) || ['constructor', 'prototype'].includes(key)) fail(key, '非法 Token 名称')
    if (!object(value)) fail(key, '需要 Token 对象')
    fields(value, ['layer', 'valueType', 'value', 'modes', 'owner', 'cssVar'], key)
    if (!layers.includes(value.layer as ThemeTokenLayer)) fail(key, '非法层级')
    if (!valueTypes.includes(value.valueType as ThemeValueType)) fail(key, '非法值类别')
    expression(value.value, key)
    if (value.modes !== undefined) {
      if (!object(value.modes)) fail(key, 'modes 必须是对象')
      fields(value.modes, ['light', 'dark'], key)
      for (const [mode, definition] of Object.entries(value.modes)) expression(definition, key + '.' + mode)
    }
    if (value.layer === 'component') {
      if (typeof value.owner !== 'string' || !owners.has(value.owner)) fail(key, '组件归属不存在：' + value.owner)
      if (typeof value.cssVar !== 'string' || !/^--wot-[a-z][a-z\d_-]*$/.test(value.cssVar)) fail(key, '组件缺少合法 CSS 名称')
      const previous = cssNames.get(value.cssVar)
      if (previous) fail(key, '重复 CSS 名称 ' + value.cssVar + '，已归属 ' + previous)
      cssNames.set(value.cssVar, key)
    } else if (value.owner !== undefined || value.cssVar !== undefined) {
      fail(key, '基础/语义 Token 不得声明组件归属或 CSS 名称')
    }
    const configName = key.replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase())
    const previous = configNames.get(configName)
    if (previous) fail(key, '重复 themeVars 名称 ' + configName + '，已归属 ' + previous)
    configNames.set(configName, key)
    const sassName = key.replace(/_/g, '-')
    const previousSass = sassNames.get(sassName)
    if (previousSass) fail(key, '重复 Sass 名称，_ 与 - 等价：' + previousSass)
    sassNames.set(sassName, key)
  }
  const schema = input as unknown as ThemeSchema
  const orders = { default: [] as string[], light: [] as string[], dark: [] as string[] }
  const defaults: Record<'default' | 'light' | 'dark', Record<string, string>> = {
    default: Object.create(null),
    light: Object.create(null),
    dark: Object.create(null)
  }
  // 即使明暗都覆盖默认表达式，默认图也必须有效，不能留下潜伏的坏引用。
  for (const mode of ['default', 'light', 'dark'] as const) {
    const active: string[] = []
    const completed = new Set<string>()
    function visit(key: string): string {
      if (completed.has(key)) return defaults[mode][key]
      if (active.includes(key)) fail(mode, '循环依赖：' + [...active, key].join(' -> '))
      if (!own(schema.tokens, key)) fail(mode, '缺失引用：' + [...active, key].join(' -> '))
      const token = schema.tokens[key]
      active.push(key)
      const value = (mode === 'default' ? undefined : token.modes?.[mode]) ?? token.value
      for (const ref of references(value)) {
        if (own(schema.tokens, ref) && layers.indexOf(schema.tokens[ref].layer) > layers.indexOf(token.layer)) {
          fail(mode, '反向层级依赖：' + [...active, ref].join(' -> '))
        }
        visit(ref)
      }
      const readPart = (part: string | { ref: string }) => (typeof part === 'string' ? part : defaults[mode][part.ref])
      const result = typeof value === 'string' ? value : 'ref' in value ? defaults[mode][value.ref] : value.concat.map(readPart).join('')
      validateValue(result, token, mode + '.' + key)
      active.pop()
      completed.add(key)
      orders[mode].push(key)
      defaults[mode][key] = result
      return result
    }
    for (const key of Object.keys(schema.tokens).sort()) visit(key)
  }
  return { schema, orders: { light: orders.light, dark: orders.dark }, defaults: { light: defaults.light, dark: defaults.dark } }
}

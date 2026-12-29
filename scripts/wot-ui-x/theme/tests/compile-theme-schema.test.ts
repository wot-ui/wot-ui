import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import * as sass from 'sass'
import { compileThemeSchema, legacyThemeExpression, themeConfigName } from '../compile-theme-schema'
import { analyseThemeSchema } from '../theme-schema'
import { classicTabsAdditions, normalizeThemeBaseline, withClassicTabsDefaults } from '../theme-baseline'
import { resolveTheme } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme'
import type { ThemeSchema } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'

const root = path.resolve(__dirname, '../../../..')
const schema: ThemeSchema = JSON.parse(fs.readFileSync(path.join(root, 'uni-app-x/uni_modules/wot-ui-x/styles/theme-schema.json'), 'utf8'))
const directories = fs.readdirSync(path.join(root, 'uni-app-x/uni_modules/wot-ui-x/components')).filter((name) => name.startsWith('wd-'))
const golden = JSON.parse(fs.readFileSync(path.join(root, 'scripts/wot-ui-x/theme/fixtures/theme-definition-baseline.json'), 'utf8')) as Record<
  string,
  Record<string, string>
>
const historical = JSON.parse(fs.readFileSync(path.join(root, 'scripts/wot-ui-x/theme/fixtures/theme-default-baseline.json'), 'utf8'))
const baseline = { light: withClassicTabsDefaults(historical.light), dark: withClassicTabsDefaults(historical.dark) }
const output = compileThemeSchema(schema, directories)
const code = output['styles/generated/theme-resolver.generated.ts']
const moduleExports = {} as {
  resolveLightTheme: (overrides?: Record<string, string | undefined>) => Record<string, string>
  resolveDarkTheme: (overrides?: Record<string, string | undefined>) => Record<string, string>
  themeTokenNames: string[]
  componentThemeCssNames: Record<string, string>
}
// 只在构建器测试内执行生成 JS；组件产物本身没有 VM、eval 或运行期编译。
vm.runInNewContext(ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText, {
  exports: moduleExports
})

/** 独立的冻结旧算法，不读取新 Schema 的依赖结构。 */
function oldResolve(mode: 'light' | 'dark', overrides: Record<string, string | undefined> = {}) {
  const definitions = { ...golden.tokenDefinitions, ...classicTabsAdditions, ...golden[mode + 'TokenDefinitions'] }
  const values: Record<string, string> = {}
  function resolve(key: string): string {
    if (values[key] !== undefined) return values[key]
    const value = overrides[key.replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase())]
    values[key] = value !== undefined ? value : definitions[key].replace(/\$([\w-]+)/g, (_, dependency: string) => resolve(dependency))
    return values[key]
  }
  for (const key of Object.keys(definitions)) resolve(key)
  return values
}

test('22 个新增表达式及原有 12 个 Tabs 键与经典版声明一一对应', () => {
  const source = fs.readFileSync(path.join(root, 'uni-app/src/uni_modules/wot-ui/components/wd-tabs/index.scss'), 'utf8')
  const classic = Object.fromEntries(
    Array.from(source.matchAll(/^\$(tabs-[\w-]+): var\(--wot-\1, (.+)\) !default;/gm), ([, key, expression]) => [key, expression])
  )
  assert.equal(Object.keys(classic).length, 34)
  const additions = Object.fromEntries(Object.entries(classic).filter(([key]) => !(key in golden.tokenDefinitions)))
  assert.equal(Object.keys(additions).length, 22)
  assert.deepEqual(additions, classicTabsAdditions)
  for (const [key, expression] of Object.entries(classic)) assert.equal(legacyThemeExpression(schema.tokens[key].value), expression, key)
  assert.deepEqual(
    Object.keys(schema.tokens)
      .filter((key) => schema.tokens[key].owner === 'wd-tabs')
      .sort(),
    Object.keys(classic).sort()
  )
})

test('实际生成 Resolver 的 1544 个明暗结果仅兼容 Table 方向等价写法', () => {
  assert.deepEqual(Array.from(moduleExports.themeTokenNames).sort(), Object.keys(baseline.light).sort())
  for (const mode of ['light', 'dark'] as const) {
    const fn = mode === 'light' ? moduleExports.resolveLightTheme : moduleExports.resolveDarkTheme
    assert.deepEqual(normalizeThemeBaseline(fn()), baseline[mode])
    assert.deepEqual(normalizeThemeBaseline(fn()), oldResolve(mode))
    assert.deepEqual(normalizeThemeBaseline(resolveTheme(mode)), oldResolve(mode))
  }
  assert.equal(Object.keys(moduleExports.componentThemeCssNames).length, 1333)
  for (const [key, token] of Object.entries(schema.tokens)) {
    if (token.layer === 'component') assert.equal(moduleExports.componentThemeCssNames[key], token.cssVar)
    else assert.equal(moduleExports.componentThemeCssNames[key], undefined)
  }
})

test('全部 211 个基础/语义键逐一覆盖时，完整依赖输出与旧算法一致', () => {
  const probes = { color: '#123456', number: '0.7', length: '7px', time: '0.7s', css: '2px 4px' }
  for (const mode of ['light', 'dark'] as const) {
    const fn = mode === 'light' ? moduleExports.resolveLightTheme : moduleExports.resolveDarkTheme
    for (const [key, token] of Object.entries(schema.tokens)) {
      if (token.layer === 'component') continue
      const configKey = key.replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase())
      const overrides = { [configKey]: probes[token.valueType] }
      assert.deepEqual(normalizeThemeBaseline(fn(overrides)), oldResolve(mode, overrides), mode + '.' + key)
      assert.deepEqual(normalizeThemeBaseline(resolveTheme(mode, overrides)), oldResolve(mode, overrides), 'module ' + mode + '.' + key)
    }
  }
})

test('组件覆盖优先，删除/undefined 恢复最新依赖，组合及 calc 字符串不漂移', () => {
  const overrides: Record<string, string | undefined> = {
    blue6: '#123456',
    primary6: '#234567',
    buttonPrimaryBg: '#345678',
    n4: '9px',
    paddingExtraLoose: '30px'
  }
  for (const fn of [moduleExports.resolveLightTheme, moduleExports.resolveDarkTheme]) {
    assert.equal(fn(overrides)['button-primary-bg'], '#345678')
    assert.equal(fn(overrides)['badge-primary-bg'], '#234567')
    assert.equal(fn(overrides)['button-radius-main'], '9px')
    assert.equal(fn(overrides)['button-padding-medium'], '0px 30px')
  }
  overrides.buttonPrimaryBg = undefined
  overrides.primary6 = '#abcdef'
  assert.equal(moduleExports.resolveLightTheme(overrides)['button-primary-bg'], '#abcdef')
  delete overrides.primary6
  assert.equal(moduleExports.resolveLightTheme(overrides)['button-primary-bg'], '#123456')
  assert.equal(moduleExports.resolveLightTheme({ buttonPrimaryBg: '' })['button-primary-bg'], '')
  for (const mode of ['light', 'dark'] as const) {
    const fn = mode === 'light' ? moduleExports.resolveLightTheme : moduleExports.resolveDarkTheme
    const config = { switchSizeActionHeight: '2em', switchTopBottomPadding: '3px', n4: '9px', paddingExtraLoose: '30px' }
    assert.deepEqual(normalizeThemeBaseline(fn(config)), oldResolve(mode, config))
  }
})

test('全部组件显式覆盖、调用间隔离及确定性生成', () => {
  const overrides = Object.fromEntries(
    Object.entries(schema.tokens)
      .filter(([, token]) => token.layer === 'component')
      .map(([key], index) => [key.replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase()), index + 'px'])
  )
  assert.deepEqual(normalizeThemeBaseline(moduleExports.resolveDarkTheme(overrides)), oldResolve('dark', overrides))
  const before = moduleExports.resolveLightTheme()
  moduleExports.resolveDarkTheme({ blue5: '#654321' })
  assert.deepEqual({ ...moduleExports.resolveLightTheme() }, { ...before })
  assert.deepEqual(compileThemeSchema(schema, directories), output)
})

test('共享生成器只包含预编译分支与直接赋值，不在运行时遍历或排序', () => {
  const file = ts.createSourceFile('generated.ts', code, ts.ScriptTarget.Latest, true)
  let functions = 0
  let assignments = 0
  for (const statement of file.statements) {
    if (!ts.isFunctionDeclaration(statement)) continue
    functions++
    function inspect(node: ts.Node) {
      if (ts.isCallExpression(node)) {
        const name = node.expression.getText(file)
        assert.ok(['assign', 'resolveSharedTheme'].includes(name), name)
        if (name === 'assign') assignments++
      }
      assert.equal(ts.isForStatement(node) || ts.isForOfStatement(node) || ts.isWhileStatement(node) || ts.isForInStatement(node), false)
      ts.forEachChild(node, inspect)
    }
    inspect(statement)
  }
  assert.equal(functions, 3)
  assert.ok(assignments >= Object.keys(schema.tokens).length)
  assert.ok(assignments < Object.keys(schema.tokens).length * 2)
})

/** 精确复现旧生成器：按原分模式顺序，显式 undefined 才回退，不使用新共享实现。 */
function previousOrderedResolve(input: ThemeSchema, dirs: string[], mode: 'light' | 'dark', overrides: Record<string, string | undefined> = {}) {
  const { orders } = analyseThemeSchema(input, dirs)
  const result: Record<string, string> = {}
  for (const key of orders[mode]) {
    const token = input.tokens[key]
    const override = overrides[themeConfigName(key)]
    if (override !== undefined) {
      result[key] = override
      continue
    }
    const expr = token.modes?.[mode] ?? token.value
    result[key] =
      typeof expr === 'string'
        ? expr
        : 'ref' in expr
        ? result[expr.ref]
        : expr.concat.map((part) => (typeof part === 'string' ? part : result[part.ref])).reduce((a, b) => a + b)
  }
  return result
}

test('保留明暗独立键顺序、值、JSON 序列化及 null/undefined/空值语义', () => {
  const cases: Record<string, string | undefined>[] = [
    {},
    { blue6: '#123456', primary6: '#234567', buttonPrimaryBg: '#345678', paddingExtraLoose: '30px' },
    { blue6: undefined, primary6: '', buttonPrimaryBg: undefined, paddingExtraLoose: '' },
    { blue6: null, primary6: null, buttonPrimaryBg: null, paddingExtraLoose: null } as unknown as Record<string, string | undefined>,
    { unknownToken: 'ignored' },
    Object.fromEntries(Object.keys(schema.tokens).map((key, index) => [themeConfigName(key), index % 2 ? '' : index + 'px']))
  ]
  for (const mode of ['light', 'dark'] as const) {
    const fn = mode === 'light' ? moduleExports.resolveLightTheme : moduleExports.resolveDarkTheme
    for (const overrides of cases) {
      const actual = fn(overrides)
      const expected = previousOrderedResolve(schema, directories, mode, overrides)
      assert.deepEqual(Object.keys(actual), Object.keys(expected))
      assert.equal(JSON.stringify(actual), JSON.stringify(expected))
    }
  }
  // 公开入口仍拒绝非字符串；低层生成器的 null 语义只是向后兼容。
  assert.throws(() => resolveTheme('light', { blue6: null } as unknown as Parameters<typeof resolveTheme>[1]), /需要具体值/)
})

test('明暗分别无环而联合依赖成环时，安全回退分模式编译并保持顺序、覆盖与值', () => {
  const cross: ThemeSchema = {
    version: 1,
    tokens: {
      a: { layer: 'base', valueType: 'length', value: '1px', modes: { light: { ref: 'b' } } },
      b: { layer: 'base', valueType: 'length', value: '2px', modes: { dark: { ref: 'a' } } }
    }
  }
  const generated = compileThemeSchema(cross, [])['styles/generated/theme-resolver.generated.ts']
  assert.doesNotMatch(generated, /resolveSharedTheme/)
  const exports = {} as typeof moduleExports
  vm.runInNewContext(
    ts.transpileModule(generated, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText,
    { exports }
  )
  assert.equal(JSON.stringify(exports.resolveLightTheme()), '{"b":"2px","a":"2px"}')
  assert.equal(JSON.stringify(exports.resolveDarkTheme()), '{"a":"1px","b":"1px"}')
  assert.equal(JSON.stringify(exports.resolveLightTheme({ b: '3px' })), '{"b":"3px","a":"3px"}')
  assert.equal(JSON.stringify(exports.resolveDarkTheme({ a: '' })), '{"a":"","b":""}')
})

test('实际编译 1544 个 Sass 默认值，仅 Table 方向等价写法不同', () => {
  const keys = Object.keys(baseline.light).sort()
  const probe = '.tokens {\n' + keys.map((key) => '--probe-' + key + ': #{$' + key + '};').join('\n') + '\n}'
  const oldVariables = keys.map((key) => '$' + key + ': ' + baseline.light[key] + ' !default;').join('\n')
  const options = { logger: sass.Logger.silent }
  const actual = sass.compileString(output['styles/generated/variable.scss'] + probe, options).css
  const normalized = actual.replace(/^(\s*--probe-table-shadow-gradient:\s*)([^;]+)(;)/m, (_, prefix: string, value: string, suffix: string) => {
    return prefix + normalizeThemeBaseline({ 'table-shadow-gradient': value })['table-shadow-gradient'] + suffix
  })
  assert.equal(normalized, sass.compileString(oldVariables + probe, options).css)
  assert.doesNotMatch(output['styles/generated/variable.scss'], /var\s*\(/)
})

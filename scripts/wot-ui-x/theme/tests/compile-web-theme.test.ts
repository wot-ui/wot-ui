import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import {
  compileWebThemeAssets,
  discoverWebThemeScopes,
  webScopeTokenNames,
  webThemeBasePath,
  webThemeMetaPath,
  webThemeRecipePath,
  webThemeScopePath
} from '../compile-web-theme'
import { themeConfigName } from '../compile-theme-schema'
import { resolveLightTheme, resolveDarkTheme } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/generated/theme-resolver.generated'
import type { ThemeExpression, ThemeSchema } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'

const root = path.resolve(__dirname, '../../../..')
const moduleRoot = path.join(root, 'uni-app-x/uni_modules/wot-ui-x')
const schema: ThemeSchema = JSON.parse(fs.readFileSync(path.join(moduleRoot, 'styles/theme-schema.json'), 'utf8'))
const dirs = fs.readdirSync(path.join(moduleRoot, 'components')).filter((name) => name.startsWith('wd-'))
const scopes = discoverWebThemeScopes(schema)
const outputs = compileWebThemeAssets(schema, dirs)

function execute<T>(code: string, deps: Record<string, unknown> = {}): T {
  const exports = {} as T
  const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText
  assert.doesNotMatch(js, /require\(["'].*theme-resolver\.generated/)
  vm.runInNewContext(js, {
    exports,
    require(name: string) {
      assert.ok(Object.prototype.hasOwnProperty.call(deps, name), `unexpected runtime require: ${name}`)
      return deps[name]
    }
  })
  return exports
}

const meta = execute<{
  webThemeTokenNames: string[]
  webThemeOverrideNames: string[]
  webThemeCssNameAt: (index: number) => string
  webThemeCssNameForOverride: (key: string) => string | undefined
}>(outputs[webThemeMetaPath])
const recipe = execute<{
  getWebThemeCssEntries: (mode: 'light' | 'dark') => ReadonlyArray<readonly [string, string]>
  getWebThemeCssStyle: (mode: 'light' | 'dark') => string
}>(outputs[webThemeRecipePath], {
  './theme-web-meta.generated': meta
})
const baseCore = execute<{
  webBaseTokenNames: string[]
  resolveWebBaseTheme: (mode: 'light' | 'dark', overrides?: Record<string, string | undefined>) => Record<string, string>
}>(outputs[webThemeBasePath])
const cssName = (key: string) => schema.tokens[key].cssVar ?? '--wot-x-internal-' + key
function cssExpression(value: ThemeExpression): string {
  if (typeof value === 'string') return value
  if ('ref' in value) return `var(${cssName(value.ref)})`
  return value.concat.map((part) => (typeof part === 'string' ? part : `var(${cssName(part.ref)})`)).join('')
}

test('全部覆盖键/CSS 名称精确映射，基础语义为内部键，未知键不发布', () => {
  const names = Object.keys(schema.tokens).sort()
  assert.deepEqual(Array.from(meta.webThemeTokenNames), names)
  assert.deepEqual(Array.from(meta.webThemeOverrideNames), names.map(themeConfigName))
  for (const [index, key] of names.entries()) {
    assert.equal(meta.webThemeCssNameAt(index), cssName(key))
    assert.equal(meta.webThemeCssNameForOverride(themeConfigName(key)), cssName(key))
    if (schema.tokens[key].layer !== 'component') assert.ok(cssName(key).startsWith('--wot-x-internal-'))
  }
  assert.equal(meta.webThemeCssNameForOverride('unknownKey'), undefined)
  assert.equal(new Set(names.map(cssName)).size, names.length)
})

test('明暗完整 CSS 声明及 entries 逐键与 Schema 直接引用等价，模式声明缓存且不求值', () => {
  for (const mode of ['light', 'dark'] as const) {
    const expectedEntries = Object.keys(schema.tokens)
      .sort()
      .map((key) => [cssName(key), cssExpression(schema.tokens[key].modes?.[mode] ?? schema.tokens[key].value)] as const)
    const expected = expectedEntries.map(([name, value]) => `${name}:${value};`).join('')
    const actualEntries = recipe.getWebThemeCssEntries(mode)
    assert.equal(
      JSON.stringify(Array.from(actualEntries, ([name, value]) => [name, value])),
      JSON.stringify(expectedEntries.map(([name, value]) => [name, value]))
    )
    assert.equal(recipe.getWebThemeCssEntries(mode), actualEntries)
    const actual = recipe.getWebThemeCssStyle(mode)
    assert.equal(actual, expected)
    assert.equal(recipe.getWebThemeCssStyle(mode), actual)
    assert.match(actual, /--wot-button-primary-bg:var\(--wot-x-internal-primary-6\);/)
  }
  assert.notEqual(recipe.getWebThemeCssStyle('light'), recipe.getWebThemeCssStyle('dark'))
  assert.deepEqual(compileWebThemeAssets(schema, dirs), outputs)
})

test('保留 Schema 自定义组件 CSS 名；与内部名称撞名时明确失败', () => {
  const tiny: ThemeSchema = {
    version: 1,
    tokens: {
      base: { layer: 'base', valueType: 'length', value: '1px' },
      item: { layer: 'component', owner: 'wd-probe', cssVar: '--wot-special', valueType: 'length', value: { ref: 'base' } }
    }
  }
  const generated = compileWebThemeAssets(tiny, ['wd-probe'], [])
  const m = execute<typeof meta>(generated[webThemeMetaPath])
  const r = execute<typeof recipe>(generated[webThemeRecipePath], { './theme-web-meta.generated': m })
  assert.equal(m.webThemeCssNameForOverride('item'), '--wot-special')
  assert.equal(r.getWebThemeCssStyle('light'), '--wot-x-internal-base:1px;--wot-special:var(--wot-x-internal-base);')
  tiny.tokens.item.cssVar = '--wot-x-internal-base'
  assert.throws(() => compileWebThemeAssets(tiny, ['wd-probe'], []), /CSS 名称冲突/)
})

test('共享 base+semantic 核与全部 80 个组件薄片（明暗去重）逐级覆盖/明暗结果与全量解析器一致', () => {
  assert.equal(scopes.length, 80)
  const baseNames = Object.keys(schema.tokens)
    .filter((key) => schema.tokens[key].layer !== 'component')
    .sort()
  assert.deepEqual(Array.from(baseCore.webBaseTokenNames), baseNames)

  const cases: Record<string, string | undefined>[] = [
    {},
    { blue6: '#123456', primary6: '#234567', buttonPrimaryBg: '#345678', n4: '9px', paddingExtraLoose: '30px' },
    { blue6: undefined, primary6: '', buttonPrimaryBg: '', paddingExtraLoose: undefined },
    { unknown: 'ignored' },
    Object.fromEntries(Object.keys(schema.tokens).map((name, i) => [themeConfigName(name), i % 2 ? '' : i + 'px']))
  ]

  for (const mode of ['light', 'dark'] as const) {
    const full = mode === 'light' ? resolveLightTheme : resolveDarkTheme
    for (const overrides of cases) {
      const actualBase = baseCore.resolveWebBaseTheme(mode, overrides)
      const expected = full(overrides)
      assert.deepEqual(Object.keys(actualBase).sort(), baseNames)
      for (const key of baseNames) assert.equal(actualBase[key], expected[key as keyof typeof expected], `base.${mode}.${key}`)
    }
  }

  const themeUses = JSON.parse(fs.readFileSync(path.join(moduleRoot, 'styles/generated/theme-uses.generated.json'), 'utf8')) as {
    uses: Array<{ owner: string; role: string; token: string }>
  }
  for (const scope of scopes) {
    const generated = outputs[webThemeScopePath(scope.name)]
    assert.ok(generated, `missing generated scope for ${scope.name}`)
    const runtime = execute<Record<string, unknown>>(generated)
    const names = Array.from(runtime.scopeTokenNames as string[])
    assert.deepEqual(names, webScopeTokenNames(schema, scope))
    for (const key of names) assert.equal(schema.tokens[key].layer, 'component', `${scope.name} 不应重复包含 base/semantic ${key}`)
    const scopeCssName = runtime.webScopeCssName as (key: string) => string | undefined
    for (const key of names) assert.equal(scopeCssName(key), schema.tokens[key].cssVar)
    assert.equal(scopeCssName('unknown'), undefined)

    for (const use of themeUses.uses.filter((entry) => entry.owner === scope.owner)) {
      assert.ok(names.includes(use.token), `${scope.name} 缺少 role ${use.token}`)
    }

    const resolver = Object.entries(runtime).find(([key]) => key.startsWith('resolveWeb'))?.[1] as (
      mode: 'light' | 'dark',
      base: Record<string, string>,
      overrides: Record<string, string | undefined>
    ) => Record<string, string>
    const expectedAllKeys = [...new Set([...baseNames, ...names])].sort()
    for (const mode of ['light', 'dark'] as const) {
      const full = mode === 'light' ? resolveLightTheme : resolveDarkTheme
      for (const overrides of cases) {
        const base = baseCore.resolveWebBaseTheme(mode, overrides)
        const actual = resolver(mode, base, overrides)
        const expected = full(overrides)
        assert.deepEqual(Object.keys(actual).sort(), expectedAllKeys)
        for (const key of expectedAllKeys) assert.equal(actual[key], expected[key as keyof typeof expected], `${scope.name}.${mode}.${key}`)
      }
      for (const key of names) {
        const overrides = { [themeConfigName(key)]: 'test' }
        const base = baseCore.resolveWebBaseTheme(mode, overrides)
        const actual = resolver(mode, base, overrides)
        const expected = full(overrides)
        for (const name of names) assert.equal(actual[name], expected[name as keyof typeof expected], `${scope.name}.${mode}.${name}`)
      }
    }
  }
  assert.throws(() => webScopeTokenNames(schema, { name: 'probe', owner: 'wd-button', extras: ['missing'] }), /缺少 Token missing/)
  assert.throws(() => webScopeTokenNames(schema, { name: 'probe', owner: 'wd-missing', extras: [] }), /没有 Token/)
})

import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'
import ts from 'typescript'
import { initPreContext, preJs, preUVueJs } from '@dcloudio/uni-cli-shared'
import type { ThemeSchema } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
import { readBackgroundTokens, resolveLegacyBackgrounds } from '../component-css-tokens'
import { currentStyleTokens, readCurrentStyleTokens, type IndexedRoleUse, type LegacyBackgroundMetadata } from '../current-style-tokens'
import type { ThemeStyleAcceptance } from '../theme-style-assets'

const hash = (source: string) => createHash('sha256').update(source).digest('hex')
type TestContext = Parameters<NonNullable<Parameters<typeof test>[0]>>[0]
const schema: ThemeSchema = {
  version: 1,
  tokens: {
    'demo-bg': { layer: 'component', owner: 'wd-demo', cssVar: '--wot-demo-bg', valueType: 'color', value: '#123456' }
  }
}
const legacy: Record<string, LegacyBackgroundMetadata> = { 'demo-bg': { node: '历史圆圈背景', state: 'process 态' } }
const role: IndexedRoleUse = {
  owner: 'wd-demo',
  token: 'demo-bg',
  consumer: 'demo.circle',
  property: 'border-color',
  selector: '.wd-demo',
  targets: ['ios-vapor', 'web-vdom']
}
const accepted: ThemeStyleAcceptance[] = role.targets.map((target) => ({
  token: role.token,
  consumer: role.consumer,
  property: role.property,
  selector: role.selector,
  target: target as ThemeStyleAcceptance['target'],
  node: 'view',
  state: 'finished 态',
  report: 'demo.json',
  sourceSHA256: 'a'.repeat(64)
}))

function fixture(context: TestContext, mode = 'production') {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-background-loader-'))
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  fs.mkdirSync(path.join(directory, 'styles/generated'), { recursive: true })
  fs.mkdirSync(path.join(directory, 'components/wd-demo'), { recursive: true })
  fs.writeFileSync(path.join(directory, 'components/wd-demo/wd-demo.vue'), '<template><view class="wd-demo" /></template>')
  fs.writeFileSync(path.join(directory, 'components/wd-demo/index.scss'), '')
  const schemaSource = JSON.stringify(schema)
  const roleSource = JSON.stringify({ version: 1, uses: [role] })
  const acceptanceSource = JSON.stringify({ version: 1, entries: accepted })
  const manifest = {
    mode,
    schemaSHA256: hash(schemaSource),
    acceptanceSHA256: hash(acceptanceSource),
    files: { 'styles/generated/theme-uses.generated.json': hash(roleSource) }
  }
  fs.writeFileSync(path.join(directory, 'styles/theme-schema.json'), schemaSource)
  fs.writeFileSync(path.join(directory, 'styles/generated/theme-uses.generated.json'), roleSource)
  fs.writeFileSync(path.join(directory, 'styles/generated/theme-roles.generated.json'), JSON.stringify(manifest))
  const inputs = new Map([
    [path.join(__dirname, '../theme-style-acceptance.json'), acceptanceSource],
    [path.join(__dirname, '../legacy-background-metadata.json'), JSON.stringify(legacy)],
    [path.join(__dirname, '../css-token-acceptance.json'), JSON.stringify({ 'demo.md': ['demo-bg'] })]
  ])
  const read = fs.readFileSync
  context.mock.method(fs, 'readFileSync', (...args: Parameters<typeof fs.readFileSync>) => {
    const filename = path.resolve(String(args[0]))
    if (path.basename(filename) === 'css-tokens.json') throw new Error('不得读取旧组件台账')
    return inputs.get(filename) ?? Reflect.apply(read, fs, args)
  })
  return { directory, inputs, manifest }
}

test('冻结背景恰好保留原 51 键，元数据只有 node/state', () => {
  const metadata = JSON.parse(fs.readFileSync(path.join(__dirname, '../legacy-background-metadata.json'), 'utf8'))
  const reports = JSON.parse(fs.readFileSync(path.join(__dirname, '../css-token-acceptance.json'), 'utf8')) as Record<string, string[]>
  const names = Object.values(reports).flat().sort()
  assert.equal(names.length, 51)
  assert.equal(new Set(names).size, 51)
  assert.deepEqual(Object.keys(metadata).sort(), names)
  assert.equal(hash(JSON.stringify(names)), '42f9ea966e6e0b6fadbfa1e9ae679e3b4a69b9f432d22a88b4784419d081ad5b')
  for (const entry of Object.values(metadata) as LegacyBackgroundMetadata[]) {
    assert.deepEqual(Object.keys(entry).sort(), ['node', 'state'])
    for (const value of [entry.node, entry.state]) assert.ok(value.trim() && !/[\r\n]/.test(value))
  }
  assert.equal(metadata['step-process-bg'].state, 'process 态')
  assert.ok(metadata['table-bg'].node.includes('不包含表头和单元格'))
  assert.ok(metadata['keyboard-bg'].state.includes('rootPortal=false'))
})

test('历史背景公开描述不覆盖同名描边的新 consumer 节点和状态', () => {
  const rows = currentStyleTokens(schema, [role], accepted, legacy)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].value, '#123456')
  assert.deepEqual(rows[0].consumers, [{ id: 'demo.circle', node: 'view', state: 'finished 态', properties: ['border-color'] }])
  const { publicRows, enabledNames } = resolveLegacyBackgrounds(rows, ['demo-bg'])
  assert.deepEqual(publicRows, [{ owner: 'wd-demo', name: 'demo-bg', value: '#123456', ...legacy['demo-bg'] }])
  assert.deepEqual(enabledNames, ['demo-bg'])
})

test('默认值只从传入 Schema 恢复，未准入 Schema 键不扩大背景开关', () => {
  const changed = structuredClone(schema)
  changed.tokens['demo-bg'].value = '#abcdef'
  changed.tokens['demo-extra'] = { ...changed.tokens['demo-bg'], cssVar: '--wot-demo-extra' }
  const rows = currentStyleTokens(changed, [role], accepted, legacy)
  assert.equal(rows.find((entry) => entry.name === 'demo-bg')!.value, '#abcdef')
  assert.deepEqual(resolveLegacyBackgrounds(rows, ['demo-bg']).enabledNames, ['demo-bg'])
})

test('冻结背景本身不证明同名新属性已准入', () => {
  assert.throws(() => currentStyleTokens(schema, [], accepted, legacy), /生产准入缺少真实 role/)
  const rows = currentStyleTokens(schema, [{ ...role, legacyBackground: true, targets: [] }], [], legacy)
  assert.deepEqual(rows[0].consumers, [
    { id: role.consumer, node: legacy['demo-bg'].node, state: legacy['demo-bg'].state, properties: ['border-color'] }
  ])
  assert.equal(rows[0].value, '#123456')
  assert.deepEqual(resolveLegacyBackgrounds(rows, ['demo-bg']).enabledNames, ['demo-bg'])
  assert.throws(() => currentStyleTokens(schema, [], [], { missing: legacy['demo-bg'] }), /不属于 Schema/)
})

test('缺平台、模板错配、归属错误和状态歧义均拒绝恢复', () => {
  assert.throws(() => currentStyleTokens(schema, [role], accepted.slice(0, 1), legacy), /平台与准入不一致/)
  assert.throws(() => currentStyleTokens(schema, [{ ...role, template: 'inner.vue' }], accepted, legacy), /缺少真实 role/)
  assert.throws(() => currentStyleTokens(schema, [{ ...role, owner: 'wd-other' }], accepted, legacy), /缺少真实 role/)
  const ambiguous = accepted.map((entry, index) => ({ ...entry, state: index ? 'disabled' : entry.state }))
  assert.throws(() => currentStyleTokens(schema, [role], ambiguous, legacy), /状态不一致/)
})

test('同一 role 的跨平台 node 歧义不能静默压成第一个平台', () => {
  const ambiguous = accepted.map((entry, index) => ({ ...entry, node: index ? ('text' as const) : entry.node }))
  assert.throws(() => currentStyleTokens(schema, [role], ambiguous, legacy), /节点|node|歧义/)
})

test('同一语义 consumer 的不同 selector 可以分别消费 view 背景与 text 颜色', () => {
  const backgroundRole = { ...role, property: 'background-color' }
  const textRole = { ...role, property: 'color', selector: '.wd-demo__text' }
  const entries = [
    ...accepted.map((entry) => ({ ...entry, property: backgroundRole.property })),
    ...accepted.map((entry) => ({ ...entry, property: textRole.property, selector: textRole.selector, node: 'text' as const }))
  ]
  const rows = currentStyleTokens(schema, [backgroundRole, textRole], entries, legacy)
  assert.deepEqual(rows[0].consumers![0].properties, ['background-color', 'color'])
  assert.equal(rows[0].consumers![0].state, 'finished 态')
})

test('concreteOnly role 可恢复候选元数据，但不能携带生产 CSS 准入', () => {
  const concreteRole = { ...role, concreteOnly: true as const, unaccepted: true, targets: [] }
  const rows = currentStyleTokens(schema, [concreteRole], [], {})
  assert.deepEqual(rows[0].consumers![0].properties, ['border-color'])
  assert.deepEqual(resolveLegacyBackgrounds(rows, []).enabledNames, [])
  assert.throws(() => currentStyleTokens(schema, [{ ...concreteRole, targets: role.targets }], accepted, {}), /仅具体值 role 不能包含 CSS 准入/)
  assert.throws(() => currentStyleTokens(schema, [{ ...role, unaccepted: true, targets: [] }], [], {}), /缺少准入或兼容背景/)
})

test('官方条件预处理后，51 背景在 Web/iOS/Android 保留单层当前主题回退，其它目标输出具体值', () => {
  const themeFile = path.resolve(__dirname, '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme.ts')
  const source = fs.readFileSync(themeFile, 'utf8')
  const reports = JSON.parse(fs.readFileSync(path.join(__dirname, '../css-token-acceptance.json'), 'utf8')) as Record<string, string[]>
  const names = Object.values(reports).flat().sort()
  const targets: Array<{ platform: 'h5' | 'app' | 'mp-weixin' | 'app-harmony'; uts?: 'app-ios' | 'app-android'; enabled: boolean }> = [
    { platform: 'h5', enabled: true },
    { platform: 'app', uts: 'app-ios', enabled: true },
    { platform: 'app', uts: 'app-android', enabled: true },
    { platform: 'mp-weixin', enabled: false },
    { platform: 'app-harmony', enabled: false }
  ]
  const requireTheme = createRequire(themeFile)
  const generated = requireTheme('./generated/tokens.generated') as { componentCssTokenNames: string[]; backgroundCssTokenNames: string[] }
  assert.deepEqual([...generated.componentCssTokenNames].sort(), names)
  assert.deepEqual([...generated.backgroundCssTokenNames].sort(), names)
  for (const target of targets) {
    initPreContext(target.platform, {}, target.uts, true)
    const processed = target.uts ? preUVueJs(source, themeFile) : preJs(source, themeFile)
    const compiled = ts.transpileModule(processed, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
    const module = { exports: {} }
    vm.runInNewContext(compiled, { exports: module.exports, module, require: requireTheme }, { filename: themeFile })
    const runtime = module.exports as {
      resolveTheme(mode: 'light' | 'dark', overrides?: Record<string, string>): Record<string, string>
      componentBackground(tokens: Record<string, string>, name: string): string
    }
    const themes: Record<string, string>[] = [{}, { primary6: '#123456', filledOppo: '#654321' }]
    for (const mode of ['light', 'dark'] as const) {
      for (const overrides of themes) {
        const tokens = runtime.resolveTheme(mode, overrides)
        for (const name of names) {
          const expected = target.enabled ? `var(--wot-${name}, ${tokens[name]})` : tokens[name]
          assert.equal(runtime.componentBackground(tokens, name), expected, [target.platform, target.uts, mode, name].join('/'))
        }
        assert.equal(runtime.componentBackground(tokens, 'image-preview-bg'), tokens['image-preview-bg'])
      }
    }
  }
})

test('有 role 索引的隔离模块使用新目录，旧台账不参与读取', (context) => {
  const { directory } = fixture(context)
  const rows = readBackgroundTokens(path.join(directory, 'components'))
  assert.equal(rows.length, 1)
  assert.equal(rows[0].owner, 'wd-demo')
  assert.deepEqual(rows[0].consumers![0].properties, ['border-color'])
  assert.equal(rows[0].state, 'process 态')
})

test('退役后隔离模块缺少 Schema 或 role 索引必须失败，不能回读旧台账', (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-background-historical-'))
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }))
  fs.mkdirSync(path.join(directory, 'components/wd-demo'), { recursive: true })
  fs.writeFileSync(
    path.join(directory, 'components/wd-demo/css-tokens.json'),
    JSON.stringify({ 'demo-bg': { ...legacy['demo-bg'], value: '#fedcba' } })
  )
  assert.throws(() => readBackgroundTokens(path.join(directory, 'components')), /ENOENT.*theme-schema\.json/)
  fs.mkdirSync(path.join(directory, 'styles'))
  fs.writeFileSync(path.join(directory, 'styles/theme-schema.json'), JSON.stringify(schema))
  assert.throws(() => readBackgroundTokens(path.join(directory, 'components')), /ENOENT.*theme-uses\.generated\.json/)
})

test('生产 reader 拒绝 preview role manifest，不能借旧台账回落发布', (context) => {
  const { directory } = fixture(context, 'theme-role-preview')
  assert.throws(() => readBackgroundTokens(path.join(directory, 'components')), /生产模式不一致/)
})

test('有索引但生成资产、Schema、契约或准入摘要过期时必须失败', (context) => {
  const { directory, manifest, inputs } = fixture(context)
  const manifestFile = path.join(directory, 'styles/generated/theme-roles.generated.json')
  fs.writeFileSync(manifestFile, JSON.stringify({ ...manifest, files: { 'styles/generated/theme-uses.generated.json': '0'.repeat(64) } }))
  assert.throws(() => readCurrentStyleTokens(directory, schema), /role 索引摘要/)
  fs.writeFileSync(manifestFile, JSON.stringify({ ...manifest, schemaSHA256: '0'.repeat(64) }))
  assert.throws(() => readCurrentStyleTokens(directory, schema), /Schema 摘要过期/)
  fs.writeFileSync(path.join(directory, 'components/wd-demo/theme.contract.ts'), 'export default {}')
  fs.writeFileSync(manifestFile, JSON.stringify({ ...manifest, contracts: { 'wd-demo': '0'.repeat(64) } }))
  assert.throws(() => readCurrentStyleTokens(directory, schema), /role 契约摘要过期/)
  const sass = 'styles/generated/_theme-role.generated.scss'
  fs.writeFileSync(path.join(directory, sass), '// tampered')
  fs.writeFileSync(manifestFile, JSON.stringify({ ...manifest, files: { ...manifest.files, [sass]: hash('// generated') } }))
  assert.throws(() => readCurrentStyleTokens(directory, schema), /role 生成资产摘要过期/)
  fs.writeFileSync(manifestFile, JSON.stringify(manifest))
  inputs.set(path.join(__dirname, '../theme-style-acceptance.json'), JSON.stringify({ version: 1, entries: [] }))
  assert.throws(() => readCurrentStyleTokens(directory, schema), /role 索引准入摘要过期/)
})

test('冻结元数据缺键、增键、重复键或夹带新能力均失败', (context) => {
  const { directory, inputs } = fixture(context)
  const filename = path.join(__dirname, '../legacy-background-metadata.json')
  for (const metadata of [{}, { ...legacy, 'demo-extra': legacy['demo-bg'] }]) {
    inputs.set(filename, JSON.stringify(metadata))
    assert.throws(() => readCurrentStyleTokens(directory, schema), /历史准入名单不一致/)
  }
  inputs.set(filename, '{"demo-bg":{"node":"a","state":"a"},"demo-bg":{"node":"b","state":"b"}}')
  assert.throws(() => readCurrentStyleTokens(directory, schema), /重复 JSON 字段/)
  for (const field of ['value', 'owner', 'properties', 'consumers', 'targets']) {
    inputs.set(filename, JSON.stringify({ 'demo-bg': { ...legacy['demo-bg'], [field]: [] } }))
    assert.throws(() => readCurrentStyleTokens(directory, schema), /冻结背景元数据无效/)
  }
  inputs.set(filename, JSON.stringify({ 'demo-bg': { node: 'view', state: '\n' } }))
  assert.throws(() => readCurrentStyleTokens(directory, schema), /冻结背景元数据无效/)
})

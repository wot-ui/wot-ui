/** 已安装 SDK 的条件编译探针；不启动 App，不代表绘制或组件验收。 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import ts from 'typescript'
import { compileString } from 'sass'
import { analyseThemeSchema, parseThemeSchema } from './theme-schema'
import {
  compileThemeStyleAssets,
  readThemeStyleTable,
  themeStyleUseKey,
  type ThemeStyleAcceptance,
  type ThemeStyleCandidate
} from './theme-style-assets'

const option = process.argv.indexOf('--sdk-root')
if (option < 0 || !process.argv[option + 1]) throw new Error('提供 --sdk-root <uniapp-cli-vite 目录>')
const sdkRoot = path.resolve(process.argv[option + 1])
const sdkRequire = createRequire(path.join(sdkRoot, 'package.json'))
const sdk = sdkRequire('@dcloudio/uni-cli-shared') as {
  initPreContext(platform: string, custom: object, uts: string | undefined, isX: boolean): void
  preCss(source: string, file: string): string
  preJs(source: string, file: string): string
}
const moduleRoot = path.resolve(__dirname, '../../../uni-app-x/uni_modules/wot-ui-x')
const dirs = fs.readdirSync(path.join(moduleRoot, 'components')).filter((name) => name.startsWith('wd-'))
const analysed = analyseThemeSchema(parseThemeSchema(fs.readFileSync(path.join(moduleRoot, 'styles/theme-schema.json'), 'utf8')), dirs)
const index = parseThemeSchema(fs.readFileSync(path.join(moduleRoot, 'styles/generated/theme-uses.generated.json'), 'utf8')) as {
  version: number
  uses: Array<Pick<ThemeStyleCandidate, 'token' | 'consumer' | 'property' | 'selector' | 'template'> & { owner: string; role: string }>
}
assert.equal(index.version, 1)
const roles = index.uses.filter((use) => use.owner === 'wd-button' && use.role === 'primary-bg' && use.token === 'button-primary-bg')
assert.equal(roles.length, 1, 'SDK 探针需要唯一真实 Button primary-bg role')
const role = roles[0]
assert.equal(analysed.schema.tokens[role.token].owner, role.owner)
const accepted = readThemeStyleTable<ThemeStyleAcceptance>(
  parseThemeSchema(fs.readFileSync(path.join(__dirname, 'theme-style-acceptance.json'), 'utf8')),
  analysed.schema,
  false
).entries.filter((entry) => themeStyleUseKey(entry) === themeStyleUseKey(role) && entry.template === role.template)
assert.ok(accepted.length, 'SDK 探针需要真实 tuple 的准入元数据')
assert.equal(new Set(accepted.map((entry) => JSON.stringify([entry.node, entry.state]))).size, 1, 'SDK 探针节点/状态必须唯一')
const candidate: ThemeStyleCandidate = {
  token: role.token,
  consumer: role.consumer,
  property: role.property,
  selector: role.selector,
  node: accepted[0].node,
  state: accepted[0].state,
  targets: ['web-vdom', 'ios-vapor', 'android-vapor']
}
for (const target of candidate.targets)
  assert.ok(
    accepted.some((entry) => entry.target === target),
    'SDK 探针不得扩大准入平台：' + target
  )
const rows = [
  {
    owner: role.owner,
    name: role.token,
    value: analysed.defaults.light[role.token],
    node: candidate.node,
    state: candidate.state,
    consumers: [{ id: role.consumer, node: candidate.node, state: candidate.state, properties: [role.property] }]
  }
]
const output = compileThemeStyleAssets(analysed, rows, [], [candidate])
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-sdk-scss-'))
const oldX = process.env.UNI_APP_X,
  oldVapor = process.env.UNI_APP_X_DOM2
try {
  const mixin = fs.readFileSync(path.join(moduleRoot, 'styles/_theme-role.scss'), 'utf8')
  fs.writeFileSync(path.join(dir, '_theme-role.scss'), mixin)
  fs.mkdirSync(path.join(dir, 'generated'))
  fs.copyFileSync(path.join(moduleRoot, 'styles/generated/_theme-role.generated.scss'), path.join(dir, 'generated/_theme-role.generated.scss'))
  fs.writeFileSync(path.join(dir, 'generated/_theme-style.generated.scss'), output['styles/generated/_theme-style.generated.scss'])
  const body = `@use "theme-role" as *; ${role.selector} { @include theme-use(${JSON.stringify(role.property)}, ${JSON.stringify(role.role)}); }`
  const rawCSS = compileString(body, { loadPaths: [dir] }).css
  const cases = [
    { platform: 'h5', vapor: false, enabled: true },
    { platform: 'h5', vapor: true, enabled: false },
    { platform: 'app', uts: 'app-ios', vapor: true, enabled: true },
    { platform: 'app', uts: 'app-android', vapor: true, enabled: true },
    { platform: 'app', uts: 'app-ios', vapor: false, enabled: false },
    { platform: 'mp-weixin', vapor: false, enabled: false },
    { platform: 'app-harmony', vapor: true, enabled: false }
  ]
  const results = []
  for (const sample of cases) {
    process.env.UNI_APP_X = 'true'
    process.env.UNI_APP_X_DOM2 = String(sample.vapor)
    sdk.initPreContext(sample.platform, {}, sample.uts, true)
    const postSass = sdk.preCss(rawCSS, 'probe.css').includes('var(--wot-button-primary-bg,')
    fs.writeFileSync(path.join(dir, '_theme-role.scss'), sdk.preCss(mixin, 'mixin.scss'))
    const preSass = compileString(body, { loadPaths: [dir] }).css.includes('var(--wot-button-primary-bg,')
    const module = { exports: {} as { themeStyleEnabled: Set<string> } }
    const code = ts.transpileModule(sdk.preJs(output['styles/generated/theme-style.generated.ts'], 'gate.ts'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS }
    }).outputText
    vm.runInNewContext(code, { exports: module.exports, module })
    const runtime = module.exports.themeStyleEnabled.has(themeStyleUseKey(candidate))
    assert.equal(preSass, sample.enabled, 'Sass 前预处理：' + JSON.stringify(sample))
    assert.equal(postSass, sample.enabled, 'Sass 后预处理：' + JSON.stringify(sample))
    assert.equal(runtime, sample.enabled, 'TS 开关：' + JSON.stringify(sample))
    results.push({ ...sample, preSass, postSass, runtime })
  }
  const result = {
    kind: 'compiler-conditional-probe',
    status: 'pass',
    sdkRoot,
    compiler: sdkRequire('@dcloudio/uni-cli-shared/package.json').version,
    results,
    limitation: '仅验证已安装 SDK 的条件编译开关，不是组件、Vapor 绘制或设备验收。'
  }
  const reportOption = process.argv.indexOf('--output')
  if (reportOption >= 0) fs.writeFileSync(path.resolve(process.argv[reportOption + 1]), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result))
} finally {
  if (oldX === undefined) delete process.env.UNI_APP_X
  else process.env.UNI_APP_X = oldX
  if (oldVapor === undefined) delete process.env.UNI_APP_X_DOM2
  else process.env.UNI_APP_X_DOM2 = oldVapor
  fs.rmSync(dir, { recursive: true, force: true })
}

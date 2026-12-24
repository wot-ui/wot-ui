import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import crypto from 'node:crypto'
import ts from 'typescript'
import vm from 'node:vm'
import { compile, compileString } from 'sass'
import { initPreContext, preCss, preJs, preUVueCss, preUVueJs } from '@dcloudio/uni-cli-shared'
import { moduleDigest } from '../../release/check-css-rollout'
import { analyseThemeSchema } from '../theme-schema'
import { compileThemeVariables, themeVariablesPath } from '../compile-theme-schema'
import { checkCompiledThemeStyles } from '../compile-theme-style-consumption'
import {
  checkThemeStyleEvidence,
  compileThemeStyleAssets,
  readThemeStyleTable,
  themeStyleSourceDigest,
  themeStylePublicTable,
  themeStyleUseKey,
  type ThemeStyleCandidate,
  type ThemeStyleAcceptance
} from '../theme-style-assets'

const row = {
  owner: 'wd-button',
  name: 'button-bg',
  value: '#123456',
  node: '根',
  state: 'primary',
  properties: ['background-color'],
  consumers: [{ id: 'button.root', node: '根', state: 'primary', properties: ['background-color'] }]
}
const analysed = analyseThemeSchema(
  {
    version: 1,
    tokens: {
      'button-bg': { layer: 'component', owner: 'wd-button', cssVar: '--wot-button-bg', valueType: 'color', value: '#123456' }
    }
  },
  ['wd-button']
)
const candidate: ThemeStyleCandidate = {
  token: 'button-bg',
  consumer: 'button.root',
  property: 'background-color',
  selector: '.wd-button--primary',
  node: 'view',
  state: 'primary',
  targets: ['web-vdom', 'web-vapor', 'ios-vapor']
}
const root = path.resolve(__dirname, '../../../..')
const roleMixin = fs.readFileSync(path.join(root, 'uni-app-x/uni_modules/wot-ui-x/styles/_theme-role.scss'), 'utf8')
function writeRoleFixture(styles: string) {
  fs.mkdirSync(path.join(styles, 'generated'), { recursive: true })
  fs.writeFileSync(path.join(styles, '_theme-role.scss'), roleMixin)
  fs.writeFileSync(
    path.join(styles, 'generated/_theme-role.generated.scss'),
    '$theme-roles: ("wd-button|bg": (token: "button-bg", consumer: "button.root", property: "background-color"));'
  )
}

test('公开表保留历史内联范围，SCSS 仅展示批准的真实节点、状态、属性和 renderer', () => {
  const empty = themeStylePublicTable([row], [], [row])
  assert.match(empty, /历史内联消费/)
  assert.match(empty, /当前没有完成生产准入/)
  assert.match(empty, /App Android Vapor.*动态 `:style`.*旧值可能残留/)
  assert.match(empty, /稳定的 BEM class/)
  assert.equal(empty.split('\n').filter((line) => line.startsWith('| `--wot-')).length, 1)
  const { targets: _targets, ...use } = candidate
  const entry: ThemeStyleAcceptance = { ...use, target: 'ios-vapor', report: 'actual.json', sourceSHA256: 'a'.repeat(64) }
  for (const report of ['/outside.json', '../outside.json', 'dir//report.json']) {
    assert.throws(() => readThemeStyleTable({ version: 1, entries: [{ ...entry, report }] }, [row], false), /缺少报告/)
  }
  const table = themeStylePublicTable([row], [entry], [])
  assert.match(table, /button\.root.*wd-button\.vue \/ view \.wd-button--primary.*background-color.*ios \/ app-vapor.*actual\.json/)
  assert.doesNotMatch(table, /h5 \/ web-vdom|android \/ app-vapor/)
})

test('整合编译使用本次内存生成物；错状态/真实节点或绕过入口会使生成失败', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-theme-compile-'))
  try {
    fs.mkdirSync(path.join(dir, 'components/wd-button'), { recursive: true })
    fs.mkdirSync(path.join(dir, 'styles'))
    writeRoleFixture(path.join(dir, 'styles'))
    fs.writeFileSync(path.join(dir, 'styles/generated/_theme-style.generated.scss'), '// stale, intentionally unusable')
    const vueFile = path.join(dir, 'components/wd-button/wd-button.vue')
    fs.writeFileSync(vueFile, '<template><view class="wd-button" /></template>')
    const scssFile = path.join(dir, 'components/wd-button/index.scss')
    const scss = [
      '@use "../../styles/theme-role" as *;',
      '@use "../../styles/generated/variable.scss" as variables;',
      '.wd-button--primary { color: variables.$button-bg; @include theme-use(background-color, "bg"); }'
    ].join('\n')
    fs.writeFileSync(scssFile, scss)
    const output = compileThemeStyleAssets(analysed, [row], [], [candidate])
    output[themeVariablesPath] = compileThemeVariables(analysed.defaults.light)
    const check = () => checkCompiledThemeStyles(dir, output, analysed, [row], [], [candidate])
    const result = check()
    assert.equal(result.length, 7)
    assert.deepEqual(
      result.filter((item) => item.consumed.length).map((item) => item.target),
      ['web-vdom', 'web-vapor', 'ios-vapor']
    )
    fs.writeFileSync(path.join(dir, themeVariablesPath), '@error "stale variables";')
    assert.deepEqual(check(), result)
    fs.writeFileSync(scssFile, scss.replace('.wd-button--primary', '.wd-button--disabled'))
    assert.throws(check, /准入缺少实际消费/)
    fs.writeFileSync(scssFile, scss)
    fs.writeFileSync(vueFile, '<template><text class="wd-button" /></template>')
    assert.throws(check, /真实节点/)
    fs.writeFileSync(vueFile, '<template><view class="wd-button" /></template>')
    fs.writeFileSync(scssFile, '.wd-button--primary { background-color: var(--wot-button-bg, #123456); }')
    assert.throws(check, /绕过公共/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('新准入校验 Schema 消费、归属、平坦 BEM、状态和明确平台；旧报告不能混入候选', () => {
  const table = (entry: unknown) => ({ version: 1, entries: [entry] })
  assert.equal(readThemeStyleTable(table(candidate), [row], true).entries.length, 1)
  const forwarded = { ...candidate, via: 'component-root', component: 'wd-transition', template: 'content.vue' }
  assert.equal(readThemeStyleTable(table(forwarded), [row], true).entries.length, 1)
  assert.equal(readThemeStyleTable(table({ ...candidate, template: 'key/wd-key.vue' }), [row], true).entries.length, 1)
  for (const template of ['/key/wd-key.vue', 'key/../wd-key.vue', 'key/./wd-key.vue', 'key\\wd-key.vue', 'key//wd-key.vue'])
    assert.throws(() => readThemeStyleTable(table({ ...candidate, template }), [row], true), /内部模板/)
  assert.throws(() => readThemeStyleTable(table({ ...forwarded, template: '../other.vue' }), [row], true), /内部模板/)
  assert.throws(() => readThemeStyleTable(table({ ...forwarded, component: '../other' }), [row], true), /透传根节点/)
  assert.throws(() => readThemeStyleTable(table({ ...candidate, component: 'wd-transition' }), [row], true), /只有透传根节点/)
  const adapted = {
    ...candidate,
    via: 'style-resolver',
    outputs: [{ kind: 'native-property', node: 'input', selector: '.wd-button__inner', property: 'placeholder-style' }]
  }
  assert.equal(readThemeStyleTable(table(adapted), [row], true).entries.length, 1)
  assert.throws(() => readThemeStyleTable(table({ ...adapted, outputs: [] }), [row], true), /实际输出/)
  assert.throws(() => readThemeStyleTable(table({ ...adapted, outputs: [...adapted.outputs, ...adapted.outputs] }), [row], true), /重复适配/)
  const internal = {
    ...adapted,
    outputs: [{ kind: 'component-prop', node: 'wd-key', selector: '.wd-button__key', property: 'color', template: 'key/wd-key.vue' }]
  }
  assert.equal(readThemeStyleTable(table(internal), [row], true).entries.length, 1)
  for (const template of ['../key.vue', '/key.vue', 'key/../key.vue', 'key//key.vue'])
    assert.throws(() => readThemeStyleTable(table({ ...internal, outputs: [{ ...internal.outputs[0], template }] }), [row], true), /内部输出/)
  assert.throws(
    () => readThemeStyleTable(table({ ...internal, outputs: [{ ...internal.outputs[0], node: 'wd-other' }] }), [row], true),
    /文件名不一致/
  )
  assert.throws(() => readThemeStyleTable(table({ ...adapted, outputs: [{ ...adapted.outputs[0], template: 'key.vue' }] }), [row], true), /内部输出/)
  const alternatives = { ...row, consumers: [{ ...row.consumers[0], state: 'primary|plain' }] }
  assert.equal(readThemeStyleTable(table({ ...candidate, state: 'primary|plain' }), [alternatives], true).entries.length, 1)
  for (const changed of [
    { token: 'button-bgg' },
    { consumer: 'button.other' },
    { property: 'color' },
    { selector: '.wd-other' },
    { selector: '.wd-button .wd-button__text' },
    { selector: '.wd-button--primary:hover' },
    { selector: '.wd-button--primary.wd-button--round' },
    { state: 'disabled' },
    { targets: ['mp-weixin'] },
    { targets: ['web-vdom', 'web-vdom'] },
    { value: '#000' },
    { report: 'old.json' }
  ])
    assert.throws(() => readThemeStyleTable(table({ ...candidate, ...changed }), [row], true), /主题样式/)
  assert.throws(() => readThemeStyleTable({ version: 1, entries: [candidate, candidate] }, [row], true), /重复消费/)
  const { targets: _targets, ...use } = candidate
  assert.throws(() => readThemeStyleTable(table({ ...use, target: 'web-vdom' }), [row], false), /报告或源摘要/)
})

test('内层真实 SCSS 参与七分支消费核对，未挂载与绕过入口不能借根模板通过', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-theme-nested-compile-'))
  try {
    const owner = path.join(dir, 'components/wd-button')
    fs.mkdirSync(path.join(owner, 'key'), { recursive: true })
    fs.mkdirSync(path.join(dir, 'styles'))
    writeRoleFixture(path.join(dir, 'styles'))
    const main = '<template><Key/></template><script setup>import Key from "./key/wd-key.vue"</script>'
    fs.writeFileSync(path.join(owner, 'wd-button.vue'), main)
    fs.writeFileSync(path.join(owner, 'index.scss'), '.wd-button {display:flex;}')
    fs.writeFileSync(
      path.join(owner, 'key/wd-key.vue'),
      '<template><view class="wd-button"/></template><style lang="scss">@use "./index.scss";</style>'
    )
    const stylesheet = path.join(owner, 'key/index.scss')
    const scss = '@use "../../../styles/theme-role" as *;.wd-button--primary {@include theme-use(background-color,"bg");}'
    fs.writeFileSync(stylesheet, scss)
    const nested = { ...candidate, template: 'key/wd-key.vue' }
    const output = compileThemeStyleAssets(analysed, [row], [], [nested])
    const check = () => checkCompiledThemeStyles(dir, output, analysed, [row], [], [nested])
    assert.equal(check().length, 7)
    assert.deepEqual(
      check()
        .filter((item) => item.consumed.length)
        .map((item) => item.target),
      ['web-vdom', 'web-vapor', 'ios-vapor']
    )
    fs.writeFileSync(path.join(owner, 'wd-button.vue'), '<template><view/></template><script setup>import Key from "./key/wd-key.vue"</script>')
    assert.throws(check, /真实渲染链/)
    fs.writeFileSync(path.join(owner, 'wd-button.vue'), main)
    fs.writeFileSync(stylesheet, '.wd-button--primary {background-color:var(--wot-button-bg,#123456);}')
    assert.throws(check, /绕过公共/)
    fs.writeFileSync(stylesheet, scss.replace('wd-button--primary', 'wd-button--wrong'))
    assert.throws(check, /准入缺少实际消费/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('同一开关生成 Sass 与 TS：候选只开启指定节点/属性/renderer，微信/鸿蒙和非 Vapor 保持具体值', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-scss-gates-'))
  try {
    const outputs = compileThemeStyleAssets(analysed, [row], [], [candidate])
    const styles = path.join(dir, 'styles')
    fs.mkdirSync(styles)
    const body = '@use "theme-role" as *; .wd-button--primary { @include theme-use(background-color, "bg"); }'
    writeRoleFixture(styles)
    fs.writeFileSync(path.join(styles, 'generated/_theme-style.generated.scss'), outputs['styles/generated/_theme-style.generated.scss'])
    const rawCSS = compileString(body, { loadPaths: [styles] }).css
    const cases = [
      { platform: 'h5', vapor: false, uts: undefined, enabled: true },
      { platform: 'h5', vapor: true, uts: undefined, enabled: true },
      { platform: 'app', vapor: true, uts: 'app-ios', enabled: true },
      { platform: 'app', vapor: false, uts: 'app-ios', enabled: false },
      { platform: 'app', vapor: true, uts: 'app-android', enabled: false },
      { platform: 'mp-weixin', vapor: false, uts: undefined, enabled: false },
      { platform: 'app-harmony', vapor: true, uts: undefined, enabled: false }
    ] as const
    const previousUniAppX = process.env.UNI_APP_X
    const previousDom2 = process.env.UNI_APP_X_DOM2
    try {
      for (const sample of cases) {
        process.env.UNI_APP_X = 'true'
        process.env.UNI_APP_X_DOM2 = String(sample.vapor)
        initPreContext(sample.platform, { VUE3_VAPOR: sample.vapor }, sample.uts, true)
        const css = sample.uts ? preUVueCss(rawCSS, 'probe.css') : preCss(rawCSS, 'probe.css')
        assert.equal(css.includes('var(--wot-button-bg, #123456)'), sample.enabled, JSON.stringify(sample))
        assert.ok(css.includes('background-color: #123456'))
        const script = sample.uts
          ? preUVueJs(outputs['styles/generated/theme-style.generated.ts'], 'gate.ts')
          : preJs(outputs['styles/generated/theme-style.generated.ts'], 'gate.ts')
        const module = { exports: {} as { themeStyleEnabled: Set<string> } }
        vm.runInNewContext(ts.transpileModule(script, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
          exports: module.exports,
          module
        })
        assert.equal(module.exports.themeStyleEnabled.has(themeStyleUseKey(candidate)), sample.enabled)
        // SDK 对导入 Sass 先做条件编译时也应得到同一结果。
        fs.writeFileSync(path.join(styles, '_theme-role.scss'), sample.uts ? preUVueCss(roleMixin, 'mixin.scss') : preCss(roleMixin, 'mixin.scss'))
        assert.equal(compileString(body, { loadPaths: [styles] }).css.includes('var('), sample.enabled)
      }
    } finally {
      if (previousUniAppX === undefined) delete process.env.UNI_APP_X
      else process.env.UNI_APP_X = previousUniAppX
      if (previousDom2 === undefined) delete process.env.UNI_APP_X_DOM2
      else process.env.UNI_APP_X_DOM2 = previousDom2
    }
    writeRoleFixture(styles)
    for (const bad of [
      body.replace('"bg"', '"missing-bg"'),
      body.replace('background-color,', 'color,'),
      body.replace('.wd-button--primary', '.wd-other')
    ])
      assert.throws(() => compileString(bad, { loadPaths: [styles] }), /未生成的组件主题 role|属性冲突/)
    const production = compileThemeStyleAssets(analysed, [row], [])
    fs.writeFileSync(path.join(styles, 'generated/_theme-style.generated.scss'), production['styles/generated/_theme-style.generated.scss'])
    assert.equal(compileString(body, { loadPaths: [styles] }).css.includes('var('), false)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('Picker 组合渐变仅在非 App 输出，Table 原生阴影保留方向关键字与 CSS 变量消费', () => {
  const moduleRoot = path.join(root, 'uni-app-x/uni_modules/wot-ui-x')
  const compiled = Object.fromEntries(
    ['picker-view', 'table'].map((component) => {
      const file = path.join(moduleRoot, 'components/wd-' + component, 'index.scss')
      return [component, compile(file).css]
    })
  )
  const cases = [
    { platform: 'app', vapor: true, uts: 'app-ios', native: true, tableCssEnabled: true },
    { platform: 'app', vapor: true, uts: 'app-android', native: true, tableCssEnabled: true },
    { platform: 'h5', vapor: false, uts: undefined, native: false, tableCssEnabled: true },
    { platform: 'mp-weixin', vapor: false, uts: undefined, native: false, tableCssEnabled: false }
  ] as const
  const previousUniAppX = process.env.UNI_APP_X
  const previousDom2 = process.env.UNI_APP_X_DOM2
  try {
    for (const sample of cases) {
      process.env.UNI_APP_X = 'true'
      process.env.UNI_APP_X_DOM2 = String(sample.vapor)
      initPreContext(sample.platform, { VUE3_VAPOR: sample.vapor }, sample.uts, true)
      const preprocess = (css: string) => (sample.uts ? preUVueCss(css, 'gradient.css') : preCss(css, 'gradient.css'))
      const picker = preprocess(compiled['picker-view'])
      const mask = picker.match(/\.wd-picker-view__mask-bg-probe\s*\{([^}]*)\}/)?.[1] ?? ''
      if (sample.native) {
        assert.doesNotMatch(mask, /background-image\s*:/, JSON.stringify(sample))
      } else {
        assert.match(mask, /background-image:\s*linear-gradient\(180deg,[^;]+,\s*linear-gradient\(0deg,/, JSON.stringify(sample))
      }
      const table = preprocess(compiled.table)
      const shadow = table.match(/\.wd-table__cell-shadow--header\s*\{([^}]*)\}/)?.[1] ?? ''
      assert.match(shadow, /background-image:\s*linear-gradient\(to left, transparent 0%, #0000000A 100%\);/, JSON.stringify(sample))
      assert.equal(
        /background-image:\s*var\(--wot-table-shadow-gradient, linear-gradient\(to left, transparent 0%, #0000000A 100%\)\);/.test(shadow),
        sample.tableCssEnabled,
        JSON.stringify(sample)
      )
      assert.doesNotMatch(shadow, /270deg/, JSON.stringify(sample))
    }
  } finally {
    if (previousUniAppX === undefined) delete process.env.UNI_APP_X
    else process.env.UNI_APP_X = previousUniAppX
    if (previousDom2 === undefined) delete process.env.UNI_APP_X_DOM2
    else process.env.UNI_APP_X_DOM2 = previousDom2
  }
})

test('矩阵准入必须覆盖完整 use、阶段直接断言、截图清单和冻结制品', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-theme-matrix-'))
  try {
    const module = path.join(dir, 'module')
    const evidence = path.join(dir, 'evidence')
    fs.mkdirSync(path.join(module, 'components/wd-button'), { recursive: true })
    fs.mkdirSync(path.join(module, 'styles'))
    fs.mkdirSync(evidence)
    fs.writeFileSync(path.join(module, 'components/wd-button/wd-button.vue'), '<template><view /></template>')
    fs.writeFileSync(path.join(module, 'styles/theme-style.ts'), '// runtime')
    const sourceSHA256 = themeStyleSourceDigest(module, 'wd-button')
    const { targets: _targets, ...use } = candidate
    const key = themeStyleUseKey(use)
    const phases = [
      'light',
      'dark',
      'provider-a',
      'ancestor-b',
      'near-c',
      'dark-near-c',
      'near-removed-b',
      'explicit',
      'explicit-removed',
      'all-css-removed',
      'provider-removed'
    ]
    const directPhases = new Set(['provider-a', 'ancestor-b', 'near-c', 'dark-near-c', 'near-removed-b', 'explicit-removed', 'all-css-removed'])
    const receiptLines = phases.map((phaseName, phase) =>
      JSON.stringify({
        caseIndex: 0,
        phaseName,
        phase,
        directChecks: directPhases.has(phaseName)
          ? [{ key, kind: 'css-variable', passed: true, receivers: [{ actual: '#123456', expected: '#123456', passed: true }] }]
          : []
      })
    )
    const plan = {
      version: 1,
      kind: 'a-wave-token-override-undo-plan',
      cases: [{ index: 0, uses: [key] }],
      selectedCaseCount: 1,
      phases: phases.map((name) => ({ name })),
      uses: [{ key, owner: 'wd-button' }],
      candidateDefinitions: [candidate],
      componentCssUseCount: 1,
      candidateCount: 1
    }
    const moduleDigest = 'b'.repeat(64)
    const review = {
      status: 'pass',
      run: { moduleDigests: { candidate: moduleDigest } },
      counts: { cases: 1, screenshots: 22, directChecks: 7, candidateUses: 1 }
    }
    const screenshots = {
      version: 1,
      count: 22,
      files: phases.flatMap((_, index) =>
        ['target', 'sibling'].map((role) => ({
          path: `0-${index}-${role}.png`,
          bytes: 1,
          sha256: crypto.createHash('sha256').update(`0-${index}-${role}`).digest('hex')
        }))
      )
    }
    fs.writeFileSync(path.join(evidence, 'plan.json'), JSON.stringify(plan))
    fs.writeFileSync(path.join(evidence, 'review.json'), JSON.stringify(review))
    fs.writeFileSync(path.join(evidence, 'screenshots.json'), JSON.stringify(screenshots))
    fs.writeFileSync(path.join(evidence, 'receipts.jsonl'), receiptLines.join('\n'))
    fs.writeFileSync(path.join(evidence, 'archive.bin'), 'archive')
    const digest = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    const report = {
      version: 1,
      kind: 'scss-theme-acceptance-matrix',
      status: 'pass',
      target: 'web-vdom',
      platform: 'h5',
      renderer: 'web-vdom',
      moduleDigest,
      sourceDigests: { 'wd-button': sourceSHA256 },
      uses: [use],
      artifacts: [
        ['plan', 'plan.json'],
        ['review', 'review.json'],
        ['receipts', 'receipts.jsonl'],
        ['screenshots', 'screenshots.json'],
        ['archive', 'archive.bin']
      ].map(([role, file]) => ({ role, path: file, sha256: digest(path.join(evidence, file)) }))
    }
    fs.writeFileSync(path.join(evidence, 'matrix.json'), JSON.stringify(report))
    const entry: ThemeStyleAcceptance = {
      ...use,
      target: 'web-vdom',
      report: 'matrix.json',
      sourceSHA256
    }
    checkThemeStyleEvidence([entry], module, evidence, [row])

    const missingPhase = receiptLines.filter((line) => !line.includes('"phaseName":"near-c"')).join('\n')
    fs.writeFileSync(path.join(evidence, 'receipts-missing.jsonl'), missingPhase)
    const badArtifacts = report.artifacts.map((artifact) =>
      artifact.role === 'receipts'
        ? { ...artifact, path: 'receipts-missing.jsonl', sha256: digest(path.join(evidence, 'receipts-missing.jsonl')) }
        : artifact
    )
    fs.writeFileSync(path.join(evidence, 'matrix-missing.json'), JSON.stringify({ ...report, artifacts: badArtifacts }))
    assert.throws(() => checkThemeStyleEvidence([{ ...entry, report: 'matrix-missing.json' }], module, evidence, [row]), /回执不完整|缺少真实场景/)

    fs.writeFileSync(path.join(evidence, 'matrix-stale.json'), JSON.stringify({ ...report, sourceDigests: { 'wd-button': 'c'.repeat(64) } }))
    assert.throws(() => checkThemeStyleEvidence([{ ...entry, report: 'matrix-stale.json' }], module, evidence, [row]), /owner 源摘要不符/)

    fs.writeFileSync(path.join(evidence, 'matrix-missing-use.json'), JSON.stringify({ ...report, uses: [] }))
    assert.throws(() => checkThemeStyleEvidence([{ ...entry, report: 'matrix-missing-use.json' }], module, evidence, [row]), /完整覆盖目标平台候选/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('pilot 矩阵准入要求 21 场景、10 阶段、122 use 与真实截图/综述绑定', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-theme-pilot-'))
  try {
    const module = path.join(dir, 'module')
    const evidence = path.join(dir, 'evidence')
    fs.mkdirSync(path.join(module, 'components/wd-button'), { recursive: true })
    fs.mkdirSync(path.join(module, 'styles'))
    fs.mkdirSync(evidence)
    fs.writeFileSync(path.join(module, 'components/wd-button/wd-button.vue'), '<template><view /></template>')
    fs.writeFileSync(path.join(module, 'styles/theme-style.ts'), '// runtime')
    const rows = Array.from({ length: 122 }, (_, index) => ({
      ...row,
      name: 'button-token-' + index,
      consumers: [{ ...row.consumers[0], state: 'pilot' }]
    }))
    const candidates: ThemeStyleCandidate[] = rows.map((item) => ({
      token: item.name,
      consumer: 'button.root',
      property: 'background-color',
      selector: '.wd-button--primary',
      node: 'view',
      state: 'pilot',
      targets: ['web-vdom', 'ios-vapor', 'android-vapor']
    }))
    const keys = candidates.map(themeStyleUseKey)
    const samples = Array.from({ length: 21 }, (_, index) =>
      Array.from({ length: 10 }, (_, phase) => ({
        scene: 'scene-' + index,
        index,
        phase,
        roles: Object.fromEntries(['target', 'sibling', 'control'].map((role) => [role, { uses: keys }]))
      }))
    ).flat()
    const screenshotFiles = samples.flatMap((sample) =>
      [sample.index + '-' + sample.phase + '.png', sample.index + '-' + sample.phase + '-control.png'].map((file) => ({
        path: file,
        bytes: 1,
        sha256: crypto.createHash('sha256').update(file).digest('hex')
      }))
    )
    const sourceSHA256 = themeStyleSourceDigest(module, 'wd-button')
    const moduleDigest = 'd'.repeat(64)
    const plan = {
      version: 1,
      phases: Array.from({ length: 10 }, (_, index) => ({ name: 'phase-' + index })),
      scenes: Array.from({ length: 21 }, (_, index) => ({ id: 'scene-' + index, entries: [] })),
      candidates
    }
    const review = { kind: 'pilot-ten-phase-web-matrix', status: 'pass', candidateUsesReached: 122, run: { moduleDigest, renderer: 'web-vdom' } }
    fs.writeFileSync(path.join(evidence, 'plan.json'), JSON.stringify(plan))
    fs.writeFileSync(path.join(evidence, 'review.json'), JSON.stringify(review))
    fs.writeFileSync(path.join(evidence, 'samples.json'), JSON.stringify({ samples }))
    fs.writeFileSync(path.join(evidence, 'screenshots.json'), JSON.stringify({ version: 1, files: screenshotFiles }))
    fs.writeFileSync(path.join(evidence, 'archive.bin'), 'archive')
    const digest = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    const artifacts = [
      ['plan', 'plan.json'],
      ['review', 'review.json'],
      ['receipts', 'samples.json'],
      ['screenshots', 'screenshots.json'],
      ['archive', 'archive.bin']
    ].map(([role, file]) => ({ role, path: file, sha256: digest(path.join(evidence, file)) }))
    const report = {
      version: 1,
      kind: 'scss-theme-acceptance-pilot-matrix',
      status: 'pass',
      target: 'web-vdom',
      platform: 'h5',
      renderer: 'web-vdom',
      moduleDigest,
      sourceDigests: { 'wd-button': sourceSHA256 },
      uses: candidates.map(({ targets: _targets, ...use }) => use),
      artifacts
    }
    fs.writeFileSync(path.join(evidence, 'matrix.json'), JSON.stringify(report))
    const { targets: _targets, ...use } = candidates[0]
    const entry: ThemeStyleAcceptance = {
      ...use,
      target: 'web-vdom',
      report: 'matrix.json',
      sourceSHA256
    }
    checkThemeStyleEvidence([entry], module, evidence, rows)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('证据源绑定组件依赖和公共实现，独立于生成开关；报告缺阶段/原始数据/截图或过期则失败（合成夹具）', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-theme-evidence-'))
  try {
    const module = path.join(dir, 'module'),
      evidence = path.join(dir, 'evidence')
    fs.mkdirSync(path.join(module, 'components/wd-button'), { recursive: true })
    fs.mkdirSync(path.join(module, 'components/wd-icon'))
    fs.mkdirSync(path.join(module, 'components/wd-other'))
    fs.mkdirSync(path.join(module, 'styles'))
    fs.mkdirSync(evidence)
    fs.writeFileSync(path.join(module, 'components/wd-button/wd-button.vue'), '<template><wd-icon /></template>')
    fs.writeFileSync(path.join(module, 'components/wd-icon/wd-icon.vue'), '<template><text /></template>')
    const runtime = path.join(module, 'styles/theme-style.ts')
    const legacyImport = 'import { themeStyleEnabled } from "./theme-style.generated"\n'
    const relocatedImport = legacyImport.replace('./theme-style.generated', './generated/theme-style.generated')
    fs.writeFileSync(runtime, legacyImport)
    fs.writeFileSync(path.join(module, 'components/wd-other/wd-other.vue'), '// wd-icon text is not a dependency')
    fs.writeFileSync(path.join(module, 'index.ts'), String.raw`export { default as WdOther } from './components/wd-other/wd-other.vue'`)
    fs.writeFileSync(
      path.join(module, 'global.d.ts'),
      String.raw`declare const WdOther: typeof import('./components/wd-other/wd-other.vue')['default']`
    )
    const sourceSHA256 = themeStyleSourceDigest(module, 'wd-button')
    fs.mkdirSync(path.join(module, 'styles/generated'))
    fs.writeFileSync(path.join(module, 'styles/generated/theme-style.generated.ts'), '// different production gate')
    fs.writeFileSync(runtime, relocatedImport)
    assert.equal(themeStyleSourceDigest(module, 'wd-button'), sourceSHA256)
    fs.appendFileSync(runtime, '// changed')
    assert.notEqual(themeStyleSourceDigest(module, 'wd-button'), sourceSHA256)
    fs.writeFileSync(runtime, relocatedImport)
    fs.appendFileSync(path.join(module, 'components/wd-icon/wd-icon.vue'), '// changed')
    assert.notEqual(themeStyleSourceDigest(module, 'wd-button'), sourceSHA256)
    fs.writeFileSync(path.join(module, 'components/wd-icon/wd-icon.vue'), '<template><text /></template>')
    const { targets: _targets, ...use } = candidate
    const entry: ThemeStyleAcceptance = { ...use, target: 'web-vdom', report: 'report.json', sourceSHA256 }
    const hash = (source: Buffer) => crypto.createHash('sha256').update(source).digest('hex')
    fs.writeFileSync(path.join(evidence, 'shot.png'), Buffer.from('synthetic-test-only'))
    fs.writeFileSync(path.join(evidence, 'raw.json'), '{}')
    const report = {
      version: 1,
      kind: 'scss-theme-acceptance',
      status: 'pass',
      platform: 'h5',
      renderer: 'web-vdom',
      sourceSHA256,
      uses: [
        {
          ...use,
          phases: Object.fromEntries(
            ['light', 'dark', 'base', 'semantic', 'component', 'local', 'themeChanged', 'explicit', 'explicitRemoved', 'removed'].map((phase) => [
              phase,
              {
                kind: 'paint',
                target: { expected: '#123456', actual: '#123456' },
                sibling: { expected: '#123456', actual: '#123456' },
                screenshot: 'shot.png'
              }
            ])
          )
        }
      ],
      artifacts: ['shot.png', 'raw.json'].map((file) => ({
        path: file,
        sha256: hash(fs.readFileSync(path.join(evidence, file))),
        kind: file.endsWith('png') ? 'screenshot' : 'raw'
      }))
    }
    const write = () => fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify(report))
    write()
    checkThemeStyleEvidence([entry], module, evidence, [row])
    report.renderer = 'web-vapor'
    write()
    assert.throws(() => checkThemeStyleEvidence([entry], module, evidence, [row]), /渲染模式不符/)
    report.renderer = 'web-vdom'
    const removed = report.uses[0].phases.removed
    delete report.uses[0].phases.removed
    write()
    assert.throws(() => checkThemeStyleEvidence([entry], module, evidence, [row]), /实际取样.*removed/)
    report.uses[0].phases.removed = removed
    report.uses[0].phases.local.target.actual = '#000'
    write()
    assert.throws(() => checkThemeStyleEvidence([entry], module, evidence, [row]), /取样不符/)
    report.uses[0].phases.local.target.actual = '#123456'
    report.artifacts = report.artifacts.filter((artifact) => artifact.kind !== 'raw')
    write()
    assert.throws(() => checkThemeStyleEvidence([entry], module, evidence, [row]), /原始数据/)
    fs.appendFileSync(path.join(module, 'styles/theme-style.ts'), '// changed')
    assert.throws(() => checkThemeStyleEvidence([entry], module, evidence, [row]), /源已过期/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('只有根清单版本变化时复用主题验收，发行摘要仍绑定实际版本', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-theme-version-'))
  try {
    fs.mkdirSync(path.join(root, 'components/wd-button'), { recursive: true })
    const file = path.join(root, 'package.json')
    const write = (version: string, nested: string) => fs.writeFileSync(file, JSON.stringify({ engines: { version: nested }, version }))
    write('0.1.0-alpha.0', '5.31')
    const theme = themeStyleSourceDigest(root, 'wd-button')
    const release = moduleDigest(root)
    write('2.5.0', '5.31')
    assert.equal(themeStyleSourceDigest(root, 'wd-button'), theme)
    assert.notEqual(moduleDigest(root), release)
    write('2.5.0', '5.32')
    assert.notEqual(themeStyleSourceDigest(root, 'wd-button'), theme)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

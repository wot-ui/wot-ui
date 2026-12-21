import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import * as current from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme'
import { componentThemeCssNames } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/generated/theme-resolver.generated'
import { expectedDirectories } from '../../quality/component-inventory'
import { verifyEvidence, backgroundCalls, checkRollout, checkPreviewIdentity, verifyRuntime } from '../check-css-rollout'
import { checkAcceptanceEvidence, checkStylePropertyEvidence } from '../../theme/css-token-evidence'
import { normalizeThemeBaseline } from '../../theme/theme-baseline'

test('只识别脚本中的消费调用，忽略注释、模板文本及非 helper 变量', () => {
  assert.deepEqual(
    backgroundCalls(
      'wd-demo.vue',
      `<template>componentBackground(tokens, 'fictitious')</template>
<script>// componentBackground(tokens, 'unused')
const a = componentBackground(tokens.value, active ? 'cell-bg-active' : 'cell-bg')
const other = 'also-unused'</script>`
    ),
    ['cell-bg-active', 'cell-bg']
  )
})

test('通用样式 helper 的动态族必须限制在已声明消费范围；旧背景批准不能代替范围', () => {
  const scope = 'button.root'
  const unknownScope = 'button.icon'
  const source = `<script>componentStyleToken(t, \`button-height-\${size}\` as ComponentCssToken, '${scope}')</script>`
  const keys = ['button-height-small', 'button-height-medium']
  assert.deepEqual(backgroundCalls('wd-button.vue', source, keys, { 'button.root': keys }), keys)
  assert.deepEqual(
    backgroundCalls('wd-button.vue', `<script>componentStyleToken(t, 'button-height-medium', '${scope}', concretePx)</script>`, keys, {
      [scope]: keys
    }),
    ['button-height-medium']
  )
  assert.throws(() => backgroundCalls('wd-button.vue', source, keys), /缺少已声明的样式消费范围/)
  assert.throws(
    () =>
      backgroundCalls('wd-button.vue', `<script>componentStyleToken(t, 'button-height-medium', '${unknownScope}')</script>`, keys, {
        'button.icon': ['button-size-icon-medium']
      }),
    /范围与键不匹配/
  )
})

test('Provider 统一发布组件最终值；缺项、基础/语义泄漏、重复或未解析值均失败，未启用背景仍具体回退', () => {
  const values = (mode: 'light' | 'dark') => ({ 'card-bg': mode === 'light' ? '#fff' : '#000' })
  const old = {
    resolveTheme: values,
    providerDeclarations: (theme: Record<string, string>): Array<[string, string]> => [['--wot-card-bg', theme['card-bg']]],
    componentBackground: (theme: Record<string, string>) => theme['card-bg']
  }
  verifyRuntime(old, old, ['card-bg'], ['card-bg'])
  assert.throws(() => verifyRuntime({ ...old, providerDeclarations: () => [] }, old, ['card-bg'], ['card-bg']), /完整组件/)
  assert.throws(
    () =>
      verifyRuntime(
        { ...old, providerDeclarations: (theme) => [...old.providerDeclarations(theme), ['--wot-primary-6', '#fff']] },
        old,
        [],
        ['card-bg']
      ),
    /完整组件/
  )
  assert.throws(
    () =>
      verifyRuntime(
        { ...old, providerDeclarations: (theme) => [...old.providerDeclarations(theme), ...old.providerDeclarations(theme)] },
        old,
        [],
        ['card-bg']
      ),
    /重复声明/
  )
  assert.throws(() => verifyRuntime({ ...old, componentBackground: () => 'var(--wot-card-bg, #fff)' }, old, ['card-bg'], ['card-bg']), /启用状态错误/)
  assert.throws(() => verifyRuntime({ ...old, resolveTheme: () => values('light') }, old, ['card-bg'], ['card-bg']), /dark/)
  const unresolved = { 'card-bg': 'var(--other)' }
  assert.throws(() => verifyRuntime({ ...old, resolveTheme: () => unresolved }, { resolveTheme: () => unresolved }, [], ['card-bg']), /未解析引用/)
})

test('历史比较仅还原 Table 起始方向关键字，不修改输入、颜色、色标或其他键', () => {
  const values = {
    'table-shadow-gradient': 'linear-gradient(to left, red 0%, blue 100%)',
    'other-gradient': 'linear-gradient(to left, red 0%, blue 100%)'
  }
  const normalized = normalizeThemeBaseline(values)
  assert.notEqual(normalized, values)
  assert.deepEqual(normalized, { ...values, 'table-shadow-gradient': 'linear-gradient(270deg, red 0%, blue 100%)' })
  assert.equal(values['table-shadow-gradient'], 'linear-gradient(to left, red 0%, blue 100%)')
  assert.deepEqual(normalizeThemeBaseline({ 'card-bg': '#fff' }), { 'card-bg': '#fff' })
  for (const gradient of ['linear-gradient(180deg, red 0%, blue 100%)', 'linear-gradient(to right, red 0%, blue 100%)']) {
    assert.deepEqual(normalizeThemeBaseline({ 'table-shadow-gradient': gradient }), { 'table-shadow-gradient': gradient })
  }
})

test('Table 方向等价兼容仍严格约束历史颜色、色标、其他键与 Provider 的实际值', () => {
  const before = { 'table-shadow-gradient': 'linear-gradient(270deg, transparent 0%, #0000000A 100%)', 'card-bg': '#fff' }
  const after = { ...before, 'table-shadow-gradient': 'linear-gradient(to left, transparent 0%, #0000000A 100%)' }
  const runtime = (values: Record<string, string>) => ({
    resolveTheme: () => values,
    providerDeclarations: (theme: Record<string, string>): Array<[string, string]> =>
      Object.entries(theme).map(([name, value]) => ['--wot-' + name, value]),
    componentBackground: (theme: Record<string, string>, name: string) => theme[name]
  })
  const baseline = runtime(before)
  const names = Object.keys(before)
  verifyRuntime(runtime(after), baseline, [], names)
  for (const patch of [
    { 'table-shadow-gradient': after['table-shadow-gradient'].replace('transparent', 'red') },
    { 'table-shadow-gradient': after['table-shadow-gradient'].replace(' 0%', ' 1%') },
    { 'table-shadow-gradient': after['table-shadow-gradient'].replace('to left', '180deg') },
    { 'card-bg': '#000' }
  ]) {
    assert.throws(() => verifyRuntime(runtime({ ...after, ...patch }), baseline, [], names), /发生漂移/)
  }
  assert.throws(
    () => verifyRuntime({ ...runtime(after), providerDeclarations: () => baseline.providerDeclarations(before) }, baseline, [], names),
    /Provider 不是当前组件最终值/
  )
})

// 仅用于检查器的单元测试，不读取或写入实际平台验收目录。
function evidenceFixture(names: string[]) {
  const local = ['#ce5125', '#b73973', '#167c64', '#64a732']
  const probe = {
    source: { moduleDigest: 'a'.repeat(64), fixture: 'b'.repeat(64) },
    colors: { local: ['', '#e5484d', '#ed8b00'], removed: ['', '#9622bd', '#9622bd'], pressed: ['', '#c9363b'], release: ['', '#e5484d'] },
    gesture: { samples: ['#c9363b'], released: '#e5484d' },
    held: { before: '#b73973', during: ['#7d2859'], after: '#b73973' },
    click: { afterLongPress: 0, afterTap: 1 },
    observed: [local, local, local, local.map(() => '#226655'), ['#3d527c', '#3d527c', '#742f61', '#e3c872']],
    keys: Object.fromEntries(
      names.map((name) => [
        '--wot-' + name,
        {
          result: 'pass',
          screenshotSHA256: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, 'c'.repeat(64)])),
          defaultDiffs: Object.fromEntries(['light', 'dark', 'configured', 'removed'].map((phase) => [phase, [null, null]])),
          observed: Array(6).fill('#ffffff'),
          gaps: []
        }
      ])
    )
  }
  return JSON.parse(
    JSON.stringify({
      phases: ['local', 'themeChanged', 'restoreLocal', 'explicit', 'removed'],
      surfaceOrder: ['local Card', 'clickable Cell', 'primary dark Tag', 'primary light Tag'],
      platforms: { h5: probe, ios: probe, android: probe }
    })
  )
}

test('试点必须在三端观察到该键；不得借试点报告批准 Card 或跳过按压', () => {
  const pilot = '2026-11-09-component-css-tokens.md'
  const raw = evidenceFixture([])
  verifyEvidence(pilot, ['badge-primary-bg', 'button-primary-bg', 'button-primary-bg-active'], raw)
  assert.throws(() => verifyEvidence(pilot, ['card-bg'], raw), /试点取样/)
  raw.platforms.android.gesture.samples = [[229, 72, 77]]
  assert.throws(() => verifyEvidence(pilot, ['button-primary-bg-active'], raw), /真实按压/)
})

test('首批缺少 Tag 逐键记录或 Tag 在画面中仅是对照时不能授权；任一端数据不匹配即失败', () => {
  const first = '2026-11-09-css-rollout-first.md'
  const raw = evidenceFixture(['card-bg', 'cell-bg', 'cell-bg-active', 'tag-primary-bg', 'tag-primary-light-bg'])
  verifyEvidence(first, ['card-bg', 'cell-bg', 'cell-bg-active', 'tag-primary-bg', 'tag-primary-light-bg'], raw)
  delete raw.platforms.android.keys['--wot-tag-primary-bg']
  assert.throws(() => verifyEvidence(first, ['tag-primary-bg'], raw), /android.*tag-primary-bg.*未记录/)
  raw.platforms.h5.observed[raw.phases.indexOf('local')][raw.surfaceOrder.indexOf('primary light Tag')] = '#f5f8ff'
  assert.throws(() => verifyEvidence(first, ['tag-primary-light-bg'], raw), /h5.*tag-primary-light-bg.*取样/)
  const p = raw.platforms.ios
  p.observed[raw.phases.indexOf('removed')][raw.surfaceOrder.indexOf('local Card')] = '#ce5125'
  assert.throws(() => verifyEvidence(first, ['card-bg'], raw), /ios.*card-bg.*取样/)
  p.source.fixture = 'f'.repeat(64)
  assert.throws(() => verifyEvidence(first, ['cell-bg'], raw), /来源快照/)
  delete raw.platforms.android
  delete raw.platforms.ios
  assert.throws(() => verifyEvidence(first, ['cell-bg'], raw), /缺少 ios/)
})

test('干净工作树的冻结摘要同样约束完整浅深键值，深色被浅色替代会失败', () => {
  const runtime = {
    ...current,
    providerDeclarations: (theme: ReturnType<typeof current.resolveTheme>): Array<[string, string]> =>
      current.providerDeclarations(theme).map(([k, v]) => [k, v])
  }
  verifyRuntime(runtime, null, [], Object.keys(componentThemeCssNames))
  assert.throws(
    () => verifyRuntime({ ...runtime, resolveTheme: () => current.resolveTheme('light') }, null, [], Object.keys(componentThemeCssNames)),
    /dark/
  )
  for (const patch of [
    { 'table-shadow-gradient': 'linear-gradient(to left, red 0%, #0000000A 100%)' },
    { 'table-shadow-gradient': 'linear-gradient(to left, transparent 1%, #0000000A 100%)' },
    { 'table-shadow-gradient': 'linear-gradient(180deg, transparent 0%, #0000000A 100%)' },
    { 'card-bg': '#123456' },
    { 'tabs-map-btn-before-bg': 'linear-gradient(to left, white, transparent)' },
    { 'tabs-map-nav-btn-padding': '1px' }
  ]) {
    assert.throws(
      () =>
        verifyRuntime(
          { ...runtime, resolveTheme: (mode) => ({ ...current.resolveTheme(mode), ...patch }) },
          null,
          [],
          Object.keys(componentThemeCssNames)
        ),
      /快照不符/
    )
  }
})

test('发布检查拒绝组件数量相同但目录被替换的模块', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-component-inventory-'))
  try {
    const components = path.join(root, 'uni-app-x/uni_modules/wot-ui-x/components')
    fs.mkdirSync(components, { recursive: true })
    for (const name of expectedDirectories) fs.mkdirSync(path.join(components, name))
    fs.renameSync(path.join(components, 'wd-portal-host'), path.join(components, 'wd-unregistered'))
    fs.mkdirSync(path.join(root, 'uni-app-x/unpackage/css-rollout/baseline'), { recursive: true })
    assert.throws(() => checkRollout(root, false), /组件目录与当前组件台账不一致/)
    assert.throws(() => checkRollout(root, false, undefined, 'local-evidence'), /本地改造前快照不完整/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('候选只能改变两个生成开关和构建清单', () => {
  const prod = Object.fromEntries(
    [
      'styles/generated/_theme-style.generated.scss',
      'styles/generated/theme-style.generated.ts',
      'styles/generated/theme-build.generated.json',
      'styles/generated/tokens.generated.ts',
      'components/wd-button/wd-button.vue'
    ].map((name) => [name, 'original'])
  )
  const preview = {
    ...prod,
    'styles/generated/_theme-style.generated.scss': 'preview-css',
    'styles/generated/theme-build.generated.json': 'preview-manifest'
  }
  checkPreviewIdentity(prod, preview)
  assert.throws(() => checkPreviewIdentity(prod, { ...preview, 'styles/generated/tokens.generated.ts': 'expanded-legacy-gates' }), /源码不一致/)
  assert.throws(() => checkPreviewIdentity(prod, { ...preview, 'components/wd-button/wd-button.vue': 'stale-source' }), /源码不一致/)
})

test('常量表只计入消费的属性；不因 tabbarFallback 同表含 height 而将其列作背景', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-imported-token-'))
  try {
    const fixtureName = 'tabbarFallback'
    fs.writeFileSync(path.join(dir, 'tokens.ts'), `export const ${fixtureName} = { bg: 'tabbar-bg', height: 'tabbar-height' } as const`)
    const file = path.join(dir, 'wd-tabbar.vue')
    assert.deepEqual(backgroundCalls(file, `<script>import { ${fixtureName} } from './tokens'; componentBackground(t, ${fixtureName}.bg)</script>`), [
      'tabbar-bg'
    ])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('后续矩阵要在同一源码上逐端逐键通过，其他键或其他平台的通过不能代替', () => {
  const first = evidenceFixture([])
  const raw = {
    platforms: Object.fromEntries(
      ['h5', 'ios', 'android'].map((platform) => [
        platform,
        {
          source: first.platforms[platform].source,
          keys: { '--wot-input-bg': { result: 'pass' } }
        }
      ])
    )
  }
  verifyEvidence('matrix-fixture.md', ['input-bg'], raw)
  assert.throws(() => verifyEvidence('matrix-fixture.md', ['slider-bg'], raw), /slider-bg.*未记录/)
  raw.platforms.ios.keys['--wot-input-bg'].result = 'fail'
  assert.throws(() => verifyEvidence('matrix-fixture.md', ['input-bg'], raw), /ios.*input-bg.*未记录/)
})

test('普通组件的三端通过标记不能替代截图与双区域默认像素证据', () => {
  const report = '2026-11-09-css-rollout-batch03.md'
  const raw = evidenceFixture(['cell-group-bg'])
  const key = raw.platforms.android.keys['--wot-cell-group-bg']
  verifyEvidence(report, ['cell-group-bg'], raw)
  key.defaultDiffs.dark[1] = [1, 1, 2, 2]
  assert.throws(() => verifyEvidence(report, ['cell-group-bg'], raw), /基线画面差异/)
  key.defaultDiffs.dark[1] = null
  key.screenshotSHA256 = {}
  assert.throws(() => verifyEvidence(report, ['cell-group-bg'], raw), /缺少阶段截图/)
})

test('小范围 Portal 组合通过不能覆盖与正式名单组合后的原位显示失败', () => {
  const raw = evidenceFixture(['popup-bg'])
  raw.productionPlusPortal = evidenceFixture(['popup-bg']).platforms
  raw.productionPlusPortal.android.keys['--wot-popup-bg'].result = 'fail'
  assert.throws(() => verifyEvidence('2026-11-09-css-rollout-portal-attribution.md', ['popup-bg'], raw), /正式名单组合复验未通过/)
})

test('声明两种设置共用同一公开键时，第二份报告缺少一端也不能发布', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-css-evidence-'))
  try {
    const primary = '2026-11-10-css-rollout-keyboard-mask'
    const extra = '2026-11-09-css-rollout-batch04'
    for (const id of [primary, extra]) {
      const data = evidenceFixture(['keyboard-bg'])
      if (id === primary) data.supportingReports = { 'keyboard-bg': [extra + '.md'] }
      fs.writeFileSync(path.join(dir, id + '.md'), 'fixture')
      fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(data))
    }
    const accepted = { [primary + '.md']: ['keyboard-bg'] }
    checkAcceptanceEvidence(dir, accepted)
    const raw = evidenceFixture(['keyboard-bg'])
    delete raw.platforms.android
    fs.writeFileSync(path.join(dir, extra + '.json'), JSON.stringify(raw))
    assert.throws(() => checkAcceptanceEvidence(dir, accepted), /缺少 android/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('字号等新属性不能借旧背景报告；阶段、兄弟和默认对照均不可缺失', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-property-gate-'))
  try {
    const rows = [{ name: 'button-height-medium', owner: 'wd-button', value: '36px', node: 'button', state: 'medium', properties: ['height'] }]
    const report = 'property-test.md'
    const key: Record<string, unknown> = { result: 'pass' }
    const raw = { platforms: Object.fromEntries(['h5', 'ios', 'android'].map((p) => [p, { keys: { '--wot-button-height-medium': key } }])) }
    const write = () => fs.writeFileSync(path.join(dir, 'property-test.json'), JSON.stringify(raw))
    write()
    assert.throws(() => checkStylePropertyEvidence(dir, { [report]: ['button-height-medium'] }, rows), /属性专属证据/)
    const sample = { target: { expected: 44, actual: 44 }, sibling: { expected: 36, actual: 36 } }
    const probe = {
      node: '.wd-button',
      state: 'medium',
      phases: Object.fromEntries(
        ['light', 'dark', 'configured', 'local', 'themeChanged', 'explicit', 'removed'].map((p) => [p, structuredClone(sample)])
      ),
      baselineDiffs: Object.fromEntries(['light', 'dark', 'configured', 'removed'].map((p) => [p, [null, null]])),
      screenshotSHA256: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + '.png', 'a'.repeat(64)]))
    }
    key.propertyEvidence = { height: [probe] }
    write()
    checkStylePropertyEvidence(dir, { [report]: ['button-height-medium'] }, rows)
    probe.phases.removed.target.actual = 44.5
    write()
    assert.throws(() => checkStylePropertyEvidence(dir, { [report]: ['button-height-medium'] }, rows), /removed\/target.*不符/)
    probe.phases.removed.target.actual = 44
    delete (probe.phases.local as Partial<typeof sample>).sibling
    write()
    assert.throws(() => checkStylePropertyEvidence(dir, { [report]: ['button-height-medium'] }, rows), /缺少实际取样.*sibling/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

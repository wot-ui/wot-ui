import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { buildThemeDefaultTest, type ThemeDefaultCase } from './theme-default-harness'

/** 用冻结用例对照真实组件默认 DOM 与主题契约。 */
const root = path.resolve(__dirname, '../../..')
const x = path.join(root, 'uni-app-x')
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    baseline: { type: 'string' },
    cases: { type: 'string' },
    'module-source': { type: 'string' },
    'run-id': { type: 'string' }
  }
})
const [batch] = positionals
const { baseline: baselineSnapshot, cases: casesFile, 'module-source': moduleSource, 'run-id': runId } = values
assert.ok(positionals.length === 1 && /^0[1-7]$/.test(batch), '指定重放批号 01–07')
assert.ok(baselineSnapshot && casesFile && runId, '必须显式提供 --baseline、--cases 和新的 --run-id')
assert.match(runId, /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/, '无效 run-id')

const baseline = path.resolve(baselineSnapshot, 'module')
const inputModule = moduleSource ? path.resolve(moduleSource) : path.join(x, 'uni_modules/wot-ui-x')
assert.ok(fs.existsSync(path.join(inputModule, 'styles/theme.ts')), '组件模块输入目录不完整')
const baselineImport = (relative: string) => path.relative(path.join(x, 'tests'), path.join(baseline, relative)).replaceAll(path.sep, '/')
function moduleDigest(directory: string): string {
  const files: string[] = []
  const walk = (folder: string) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(folder, entry.name))
      else if (entry.isFile()) files.push(path.join(folder, entry.name))
    }
  }
  walk(directory)
  const hashes = Object.fromEntries(
    files.sort().map((file) => [path.relative(directory, file), createHash('sha256').update(fs.readFileSync(file)).digest('hex')])
  )
  return createHash('sha256').update(JSON.stringify(hashes)).digest('hex')
}
const expectedBaseline = JSON.parse(fs.readFileSync(path.resolve(baselineSnapshot, 'snapshot.json'), 'utf8')) as { digest: string }
const beforeBaseline = moduleDigest(baseline)
assert.equal(beforeBaseline, expectedBaseline.digest, '基线模块与冻结摘要不符')
const groups: string[][] = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/theme-batches.json'), 'utf8'))
const names = groups[Number(batch) - 1]
const rawCases = fs.readFileSync(path.resolve(casesFile))
const rows = JSON.parse(rawCases.toString()) as Array<ThemeDefaultCase & { id: string; component: string }>
assert.ok(Array.isArray(rows) && rows.length > 0, '冻结场景清单为空')
const matrix: Record<string, ThemeDefaultCase[]> = Object.fromEntries(names.map((name) => [name, []]))
for (const { id, component, ...scenario } of rows) {
  assert.ok(Object.hasOwn(matrix, component), '场景组件不在指定批次：' + component)
  assert.equal(id, component + '-' + matrix[component].length, '场景编号不连续或重复')
  assert.ok(scenario.props && typeof scenario.props === 'object' && !Array.isArray(scenario.props), '场景 props 无效：' + id)
  matrix[component].push(scenario)
}
assert.ok(
  names.every((name) => matrix[name].length > 0),
  '冻结场景未覆盖本批全部组件'
)
const reportRoot = path.join(x, 'unpackage/component-css-all/default-checks')
fs.mkdirSync(reportRoot, { recursive: true })
const reportDirectory = path.join(reportRoot, runId)
fs.mkdirSync(reportDirectory)
// A self-comparison needs independent module state for generated component IDs.
const isSelfComparison = fs.realpathSync(inputModule) === fs.realpathSync(baseline)
const currentModule = isSelfComparison ? path.join(reportDirectory, 'comparison-module') : inputModule
if (isSelfComparison) fs.cpSync(baseline, currentModule, { recursive: true })
const testImport = (relative: string) => path.relative(path.join(x, 'tests'), path.join(currentModule, relative)).replaceAll(path.sep, '/')
const receiptPath = path.join(reportDirectory, 'batch-' + batch + '-receipts.json')
const testFile = 'css-batch-default-' + runId + '.generated.test.ts'
const temp = path.join(x, 'tests', testFile)
const imports = names.flatMap((name, i) => [
  `import Current${i} from ${JSON.stringify(testImport('components/' + name + '/' + name + '.vue'))}`,
  `import Baseline${i} from ${JSON.stringify(baselineImport('components/' + name + '/' + name + '.vue'))}`
])
if (batch === '03')
  imports.push(
    `import CurrentRadioGroup from ${JSON.stringify(testImport('components/wd-radio-group/wd-radio-group.vue'))}`,
    `import BaselineRadioGroup from ${JSON.stringify(baselineImport('components/wd-radio-group/wd-radio-group.vue'))}`
  )
const lifecycleModule = '@dcloudio/uni-app'
const source =
  Number(batch) >= 4
    ? buildThemeDefaultTest(names, matrix, testImport, baselineImport, receiptPath)
    : [
        ...[
          ['{it,expect,vi}', 'vitest'],
          ['{mount}', '@vue/test-utils'],
          ['{defineComponent,h,nextTick}', 'vue'],
          [
            '{canonicalThemeDefaultElement as canonical,explicitThemeStyleProperties,explicitThemeClasses}',
            '../../scripts/wot-ui-x/replay/theme-default-harness'
          ],
          ['{provideGlobalConfig as currentProvide}', testImport('composables/use-global-config')],
          ['{provideGlobalConfig as baselineProvide}', baselineImport('composables/use-global-config')]
        ].map(([binding, module]) => `import ${binding} from ${JSON.stringify(module)}`),
        `vi.mock('${lifecycleModule}',()=>({onShow:()=>{},onHide:()=>{},onResize:()=>{}}))`,
        ...imports,
        `const entries = [${names
          .map((name, i) => `{name:${JSON.stringify(name)},current:Current${i},baseline:Baseline${i},cases:${JSON.stringify(matrix[name])}}`)
          .join(',')}]`,
        `for(const entry of entries) for(const theme of ['light','dark','configured'] as const) for(const [index,scenario] of entry.cases.entries()) {
    it(entry.name+'/'+theme+'/'+index,async()=>{
      const render=async(Component:any,provideConfig:any,Wrap:any)=>{
        expect(Object.keys(scenario.props).filter(key=>!Object.prototype.hasOwnProperty.call(Component.props??{},key))).toEqual([])
        const wrapper=mount(defineComponent({setup:()=>{
          provideConfig(()=>({theme:theme==='dark'?'dark':'light',themeVars:theme==='configured'?{primary6:'#123456',typographyBodySizeMain:'19px',buttonHeightMedium:'43px',tagDefaultFontSize:'17px'}:{}}))
          const slots=Object.fromEntries(Object.entries(scenario.slots ?? (scenario.slot?{default:scenario.slot}:{})).map(([name,text])=>[name,()=>text]))
          return ()=>Wrap&&scenario.wrapper?h(Wrap,{modelValue:'a'},{default:()=>h(Component,scenario.props,slots)}):h(Component,scenario.props,slots)
        }}))
        try {
          if('action' in scenario && scenario.action) await wrapper.get(scenario.action).trigger('click')
          await nextTick()
          const element=wrapper.getComponent(Component).element
          const explicitProperties=explicitThemeStyleProperties(scenario.props)
          const explicitClasses=explicitThemeClasses(scenario.props)
          return canonical(element,[...new Set(explicitProperties)],explicitClasses)
        } finally {wrapper.unmount()}
      }
      expect(await render(entry.current,currentProvide,${
        batch === '03' ? 'CurrentRadioGroup' : 'null'
      })).toBe(await render(entry.baseline,baselineProvide,${batch === '03' ? 'BaselineRadioGroup' : 'null'}))
    })
  }`
      ].join('\n')
fs.writeFileSync(temp, source, { flag: 'wx' })
try {
  const before = moduleDigest(currentModule)
  const result = spawnSync('pnpm', ['test:x', '--maxWorkers', '2', '--minWorkers', '1', '--testTimeout', '30000', 'tests/' + testFile], {
    cwd: root,
    env: { ...process.env, WOT_X_TEST_PLATFORM: 'h5' },
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    timeout: 300000
  })
  const dir = reportDirectory
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'batch-' + batch + '.log'), (result.stdout ?? '') + (result.stderr ?? ''))
  const sourceStable = before === moduleDigest(currentModule) && beforeBaseline === moduleDigest(baseline)
  const caseCount = names.reduce((count, name) => count + matrix[name].length, 0)
  const receipts: Array<{ equal: boolean }> = Number(batch) >= 4 && fs.existsSync(receiptPath) ? JSON.parse(fs.readFileSync(receiptPath, 'utf8')) : []
  const receiptsValid = Number(batch) < 4 || (receipts.length === caseCount * 3 && receipts.every((receipt) => receipt.equal))
  fs.writeFileSync(
    path.join(dir, 'batch-' + batch + '.json'),
    JSON.stringify(
      {
        batch,
        exitCode: result.status,
        signal: result.signal,
        runnerError: result.error?.message,
        sourceStable,
        receiptsValid,
        receiptCount: receipts.length,
        expectedTestCount: caseCount * 3,
        currentModuleSHA256: before,
        baselineModuleSHA256: beforeBaseline,
        casesSHA256: createHash('sha256').update(rawCases).digest('hex'),
        harnessSHA256: createHash('sha256')
          .update(fs.readFileSync(path.join(__dirname, 'theme-default-harness.ts')))
          .digest('hex'),
        generatedTestSHA256: createHash('sha256').update(source).digest('hex'),
        runnerSHA256: createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
        caseCount,
        scope: 'jsdom-dom-theme-contract-not-platform-ui',
        summary: (result.stdout ?? '').split('\n').filter((line) => /Test Files|Tests |Duration/.test(line))
      },
      null,
      2
    ) + '\n'
  )
  console.log(
    (result.stdout ?? '')
      .split('\n')
      .filter((line) => /Test Files|Tests |Duration/.test(line))
      .join('\n')
  )
  if (result.status !== 0 || !sourceStable || !receiptsValid) {
    if (result.error) console.error(result.error.message)
    if (!sourceStable) console.error('源码在对照期间发生变化，本次不能计为稳定快照验证')
    if (!receiptsValid) console.error('实际用例回执缺失或失败，不能计为通过')
    console.error('完整日志：' + path.join(dir, 'batch-' + batch + '.log'))
    console.error(
      (result.stderr ?? '')
        .split('\n')
        .filter((line) => / FAIL |AssertionError:|ReferenceError:|TypeError:/.test(line))
        .slice(0, 14)
        .join('\n')
    )
    process.exitCode = 1
  }
} finally {
  fs.unlinkSync(temp)
  if (isSelfComparison) fs.rmSync(currentModule, { recursive: true })
}

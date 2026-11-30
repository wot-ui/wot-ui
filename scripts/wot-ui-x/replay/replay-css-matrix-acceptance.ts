/** 重放冻结矩阵，把严格校验通过的准入写入独立草稿。 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { cssEvidenceHash, frozenCssEvidence, readCssEvidenceJson, readFrozenCssModule } from './frozen-css-evidence'
import {
  checkThemeStyleEvidence,
  readThemeStyleTable,
  themeStyleSourceDigest,
  themeStyleTargets,
  themeStyleUseKey,
  type ThemeStyleAcceptance,
  type ThemeStyleCandidate,
  type ThemeStyleTarget
} from '../theme/theme-style-assets'

const root = path.resolve(__dirname, '../../..')
const { values } = parseArgs({
  options: {
    evidence: { type: 'string' },
    'module-source': { type: 'string' },
    label: { type: 'string' },
    'web-run': { type: 'string' },
    'ios-run': { type: 'string' },
    'android-run': { type: 'string' }
  }
})
assert.ok(values.evidence && values['module-source'] && values.label, '必须提供 --evidence、--module-source 和新的 --label')
assert.match(values.label, /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/, '无效的重放标签')
const sourceEvidence = path.resolve(values.evidence)
const moduleSource = path.resolve(values['module-source'])
const output = path.join(root, 'uni-app-x/unpackage/css-rollout/matrix-replays', values.label)
assert.ok(!fs.existsSync(output), '重放标签已存在：' + values.label)
const sourceFile = frozenCssEvidence(sourceEvidence, 'manifest.json')
const { schema, moduleDigest, declarations } = readFrozenCssModule(moduleSource, sourceFile('source.json'))
const reportRoot = path.join(output, 'verification')
const read = readCssEvidenceJson
function save(file: string, value: unknown) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
}
function copy(source: string, target: string) {
  fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL)
}
const relRoot = (file: string) => path.relative(reportRoot, file).split(path.sep).join('/')
const artifact = (role: 'plan' | 'review' | 'receipts' | 'screenshots' | 'archive', file: string) => ({
  role,
  path: relRoot(file),
  sha256: cssEvidenceHash(fs.readFileSync(file))
})

const ownerByToken = new Map(
  Object.entries(schema.tokens).flatMap(([name, token]) => (token.layer === 'component' && token.owner ? [[name, token.owner] as const] : []))
)
const planFile = sourceFile('plan.json')
const plan = read<{
  version: number
  kind: string
  uses: {
    key: string
    owner: string
    token: string
    consumer: string
    property: string
    selector: string
  }[]
  candidateDefinitions: ThemeStyleCandidate[]
  componentCssUseCount: number
}>(planFile)
if (plan.version !== 1 || plan.kind !== 'a-wave-token-override-undo-plan') throw new Error('输入不是冻结 A 波计划')
const definitions = readThemeStyleTable<ThemeStyleCandidate>({ version: 1, entries: plan.candidateDefinitions }, schema, true).entries
const definitionByKey = new Map(definitions.map((entry) => [themeStyleUseKey(entry), entry]))
const selected = plan.uses.map((use) => {
  const exact = definitionByKey.get(use.key)
  const matches = exact
    ? [exact]
    : definitions.filter((candidate) => candidate.token === use.token && candidate.consumer === use.consumer && candidate.selector === use.selector)
  if (!matches.length) throw new Error('冻结计划 use 缺少候选元数据：' + use.key)
  const metadata = new Set(
    matches.map((candidate) =>
      JSON.stringify({
        node: candidate.node,
        state: candidate.state,
        template: candidate.template,
        via: candidate.via,
        component: candidate.component,
        outputs: candidate.outputs,
        targets: candidate.targets
      })
    )
  )
  if (metadata.size !== 1) throw new Error('冻结计划 use 的候选元数据有歧义：' + use.key)
  const definition = {
    ...matches[0],
    token: use.token,
    consumer: use.consumer,
    property: use.property,
    selector: use.selector
  }
  const owner = ownerByToken.get(definition.token)
  if (!owner || owner !== use.owner) throw new Error('冻结计划 owner 不一致：' + use.key)
  return definition
})
readThemeStyleTable<ThemeStyleCandidate>({ version: 1, entries: selected }, schema, true)
assert.ok(selected.length > 0 && selected.length === plan.componentCssUseCount, '冻结矩阵消费数量不一致')
assert.equal(new Set(selected.map(themeStyleUseKey)).size, selected.length, '冻结矩阵包含重复消费')

const inputs = {
  'web-vdom': { run: values['web-run'] ?? 'web-v39', receipts: 'receipts.jsonl' },
  'ios-vapor': { run: values['ios-run'] ?? 'ios-v1', receipts: 'native-matrix.json' },
  'android-vapor': { run: values['android-run'] ?? 'android-v1', receipts: 'native-matrix.json' }
} as const
const targets = Object.keys(inputs) as (keyof typeof inputs)[]
const supported = new Set<ThemeStyleTarget>(targets)
for (const use of selected)
  assert.ok(
    use.targets.some((target) => supported.has(target)),
    '冻结消费没有三端矩阵内的平台'
  )
const planSHA256 = cssEvidenceHash(fs.readFileSync(planFile))
const frozenRuns = Object.fromEntries(
  targets.map((target) => {
    const { run, receipts } = inputs[target]
    assert.match(run, /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/, '无效的原始运行名')
    assert.ok(
      selected.some((use) => use.targets.includes(target)),
      '冻结计划缺少本端消费：' + target
    )
    const review = sourceFile(`raw/${run}/review.json`)
    const definition = read<{
      status: string
      run: { moduleDigest?: string; moduleDigests?: { candidate: string }; planSHA256: string; platform?: string; renderer: string }
    }>(review)
    const { platform, renderer } = themeStyleTargets[target]
    assert.equal(definition.status, 'pass', '矩阵 review 未通过：' + target)
    assert.equal(definition.run.renderer, renderer, 'review 的渲染模式不一致：' + target)
    if (target !== 'web-vdom') assert.equal(definition.run.platform, platform, 'review 的实际平台不一致：' + target)
    assert.equal(definition.run.planSHA256, planSHA256, 'review 与冻结计划不一致：' + target)
    assert.equal(definition.run.moduleDigests?.candidate ?? definition.run.moduleDigest, moduleDigest, 'review 与冻结模块不一致：' + target)
    return [
      target,
      {
        review,
        receipts: sourceFile(`raw/${run}/${receipts}`),
        screenshots: sourceFile(`screenshots-${run}.json`),
        archive: sourceFile(`screenshots-${run}.tar.gz`)
      }
    ] as const
  })
)

fs.mkdirSync(path.dirname(output), { recursive: true })
fs.mkdirSync(output)
fs.mkdirSync(path.join(reportRoot, 'matrix'), { recursive: true })
const planCopy = path.join(reportRoot, 'matrix/plan.json')
copy(planFile, planCopy)
const acceptance: ThemeStyleAcceptance[] = []
for (const target of targets) {
  const folder = path.join(reportRoot, target)
  fs.mkdirSync(folder)
  const raw = frozenRuns[target]
  const review = path.join(folder, 'review.json')
  const receipts = path.join(folder, inputs[target].receipts)
  const screenshots = path.join(folder, 'screenshots.json')
  const archive = path.join(folder, 'screenshots.tar.gz')
  for (const [source, destination] of [
    [raw.review, review],
    [raw.receipts, receipts],
    [raw.screenshots, screenshots],
    [raw.archive, archive]
  ]) {
    copy(source, destination)
  }
  const uses = selected.filter((entry) => entry.targets.includes(target)).map(({ targets: _targets, ...use }) => use)
  const owners = [...new Set(uses.map((entry) => ownerByToken.get(entry.token)!))].sort()
  const sourceDigests = Object.fromEntries(owners.map((owner) => [owner, themeStyleSourceDigest(moduleSource, owner)]))
  const reportFile = path.join(reportRoot, target + '.json')
  const { platform, renderer } = themeStyleTargets[target]
  save(reportFile, {
    version: 1,
    kind: 'scss-theme-acceptance-matrix',
    status: 'pass',
    target,
    platform,
    renderer,
    moduleDigest,
    sourceDigests,
    uses,
    artifacts: [
      artifact('plan', planCopy),
      artifact('review', review),
      artifact('receipts', receipts),
      artifact('screenshots', screenshots),
      artifact('archive', archive)
    ]
  })
  for (const use of uses) {
    acceptance.push({ ...use, target, report: relRoot(reportFile), sourceSHA256: sourceDigests[ownerByToken.get(use.token)!] })
  }
}
acceptance.sort((a, b) => themeStyleUseKey(a).localeCompare(themeStyleUseKey(b), 'en') || a.target.localeCompare(b.target, 'en'))
readThemeStyleTable<ThemeStyleAcceptance>({ version: 1, entries: acceptance }, declarations, false)
checkThemeStyleEvidence(acceptance, moduleSource, reportRoot, declarations)
save(path.join(output, 'theme-style-acceptance.draft.json'), { version: 1, entries: acceptance })
console.log(output, acceptance.length, 'draft admissions')

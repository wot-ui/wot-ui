/** SCSS 消费与具体值兼容路径共用的构建期目录和开关。 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import ts from 'typescript'
import type { AnalysedThemeSchema } from './theme-schema'
import type { ThemeSchema } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
import { backgroundTable, type ComponentStyleToken } from './component-css-tokens'
import { generatedThemeHeader } from './compile-theme-schema'

export const themeStyleTargets = {
  'web-vdom': { condition: 'WEB && !VUE3_VAPOR', platform: 'h5', renderer: 'web-vdom' },
  'web-vapor': { condition: 'WEB && VUE3_VAPOR', platform: 'h5', renderer: 'web-vapor' },
  'ios-vapor': { condition: 'APP-IOS && VUE3_VAPOR', platform: 'ios', renderer: 'app-vapor' },
  'android-vapor': { condition: 'APP-ANDROID && VUE3_VAPOR', platform: 'android', renderer: 'app-vapor' }
} as const
export type ThemeStyleTarget = keyof typeof themeStyleTargets
export interface ThemeStyleOutput {
  kind: 'native-property' | 'component-prop'
  node: string
  selector: string
  property: string
  /** 归属组件内实际挂载的内部接收 SFC；外部组件省略。 */
  template?: string
}
export interface ThemeStyleUse {
  token: string
  consumer: string
  property: string
  selector: string
  node: 'view' | 'text' | 'input' | 'textarea' | 'image' | 'loading' | 'scroll-view' | 'button'
  state: string
  /** 相对归属目录、由主组件实际使用的内部 SFC，可含子目录。 */
  template?: string
  via?: 'style-resolver' | 'component-root'
  component?: string
  outputs?: ThemeStyleOutput[]
}
export interface ThemeStyleCandidate extends ThemeStyleUse {
  targets: ThemeStyleTarget[]
}
export interface ThemeStyleAcceptance extends ThemeStyleUse {
  target: ThemeStyleTarget
  report: string
  sourceSHA256: string
}
export interface ThemeStyleTable<T> {
  version: 1
  entries: T[]
}

interface ThemeStyleMatrixArtifact {
  role: 'plan' | 'review' | 'receipts' | 'screenshots' | 'archive' | 'web-review'
  path: string
  sha256: string
}

interface ThemeStyleMatrixReport {
  version: 1
  kind: 'scss-theme-acceptance-matrix'
  status: 'pass'
  target: ThemeStyleTarget
  platform: string
  renderer: string
  moduleDigest: string
  sourceDigests: Record<string, string>
  uses: ThemeStyleUse[]
  artifacts: ThemeStyleMatrixArtifact[]
}

interface ThemeStylePilotReport {
  version: 1
  kind: 'scss-theme-acceptance-pilot-matrix'
  status: 'pass'
  target: ThemeStyleTarget
  platform: string
  renderer: string
  moduleDigest: string
  sourceDigests: Record<string, string>
  uses: ThemeStyleUse[]
  artifacts: ThemeStyleMatrixArtifact[]
}

type ThemeStyleEvidenceReport = ThemeStyleMatrixReport | ThemeStylePilotReport

interface ThemeStyleMatrixRun {
  report: ThemeStyleMatrixReport
  useKeys: Set<string>
}

export const themeStyleUseKey = (use: Pick<ThemeStyleUse, 'token' | 'consumer' | 'property' | 'selector'>) =>
  [use.consumer, use.token, use.property, use.selector].join('|')
const hash = (content: string | Buffer) => crypto.createHash('sha256').update(content).digest('hex')
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const targets = Object.keys(themeStyleTargets) as ThemeStyleTarget[]
const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key)
const matrixRunCache = new Map<string, ThemeStyleMatrixRun>()
const pilotRunCache = new Map<string, { report: ThemeStylePilotReport; useKeys: Set<string> }>()
const artifactDigestCache = new Map<string, string>()
function fail(message: string): never {
  throw new Error('主题样式：' + message)
}
function fields(value: Record<string, unknown>, allowed: string[]) {
  for (const key of Object.keys(value)) if (!allowed.includes(key)) fail('未知字段 ' + key)
}
function checkUse(value: unknown, declarations: ComponentStyleToken[] | ThemeSchema): asserts value is ThemeStyleUse {
  if (!object(value)) fail('消费记录必须是对象')
  for (const key of ['token', 'consumer', 'property', 'selector', 'node', 'state'])
    if (typeof value[key] !== 'string' || !(value[key] as string).trim() || (key === 'state' ? /[\r\n]/ : /[\r\n|]/).test(value[key] as string))
      fail('无效的 ' + key)
  if (!/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(value.consumer as string) || !/^[a-z]+(?:-[a-z]+)*$/.test(value.property as string))
    fail('无效的 consumer/属性：' + JSON.stringify(value))
  let tokenOwner: string
  if (Array.isArray(declarations)) {
    const row = declarations.find((row) => row.name === value.token)
    const consumer = row?.consumers?.find((use) => use.id === value.consumer)
    if (!row || !consumer || !consumer.properties.includes(value.property as string)) fail('未声明的 Token/consumer/属性：' + JSON.stringify(value))
    if (value.state !== consumer.state) fail('状态与 consumer 元数据不一致：' + value.consumer + '/' + value.token)
    tokenOwner = row.owner
  } else {
    const token = declarations.tokens[value.token as string]
    if (!token || token.layer !== 'component' || !token.owner) fail('准入 Token 不存在或不属于组件层：' + value.token)
    tokenOwner = token.owner
  }
  const selector = value.selector as string
  const owner = '.' + tokenOwner
  if (
    !/^\.wd-[a-z\d]+(?:-[a-z\d]+)*(?:__[a-z\d]+(?:-[a-z\d]+)*)?(?:--[a-z\d]+(?:-[a-z\d]+)*)?$/.test(selector) ||
    !(selector === owner || selector.startsWith(owner + '__') || selector.startsWith(owner + '--'))
  )
    fail('需要归属组件的单个平坦 BEM 类：' + selector)
  if (!['view', 'text', 'input', 'textarea', 'image', 'loading', 'scroll-view', 'button'].includes(value.node as string))
    fail('未知的真实节点：' + value.node)
  if (value.template !== undefined && (typeof value.template !== 'string' || !/^(?:[a-z][a-z\d-]*\/)*[a-z][a-z\d-]*\.vue$/.test(value.template)))
    fail('内部模板必须是归属目录内的 Vue 文件')
  if (value.via === 'component-root') {
    if (
      value.node !== 'view' ||
      typeof value.component !== 'string' ||
      !/^wd-[a-z\d]+(?:-[a-z\d]+)*$/.test(value.component) ||
      value.outputs !== undefined
    )
      fail('透传根节点必须声明组件，且不能混用探针输出')
  } else if (value.component !== undefined) fail('只有透传根节点可以声明 component')
  else if (value.via !== undefined || value.outputs !== undefined) {
    if (value.via !== 'style-resolver' || value.node !== 'view' || !Array.isArray(value.outputs) || !value.outputs.length)
      fail('适配必须声明 StyleResolver 与实际输出')
    const seen = new Set<string>()
    for (const output of value.outputs) {
      if (!object(output)) fail('无效的适配输出')
      fields(output, ['kind', 'node', 'selector', 'property', 'template'])
      if (
        !['native-property', 'component-prop'].includes(output.kind as string) ||
        typeof output.node !== 'string' ||
        !(output.kind === 'component-prop' ? /^wd-[a-z\d-]+$/ : /^(input|textarea|button|loading|picker-view|view|text|image)$/).test(output.node) ||
        typeof output.selector !== 'string' ||
        !/^\.wd-[a-z\d_-]+$/.test(output.selector) ||
        !(output.selector === owner || output.selector.startsWith(owner + '__') || output.selector.startsWith(owner + '--')) ||
        typeof output.property !== 'string' ||
        !/^[a-z]+(?:-[a-z]+)*$/.test(output.property)
      )
        fail('无效的适配输出：' + JSON.stringify(output))
      if (
        output.template !== undefined &&
        (output.kind !== 'component-prop' ||
          typeof output.template !== 'string' ||
          !/^(?:[a-z][a-z\d-]*\/)*[a-z][a-z\d-]*\.vue$/.test(output.template))
      )
        fail('内部输出必须声明归属目录内的组件模板')
      if (typeof output.template === 'string' && path.posix.basename(output.template, '.vue') !== output.node)
        fail('内部输出节点与组件模板文件名不一致')
      const id = [output.kind, output.node, output.selector, output.property, output.template ?? ''].join('|')
      if (seen.has(id)) fail('重复适配输出：' + id)
      seen.add(id)
    }
  }
}

export function readThemeStyleTable<T extends ThemeStyleAcceptance | ThemeStyleCandidate>(
  input: unknown,
  rows: ComponentStyleToken[] | ThemeSchema,
  candidate: boolean
): ThemeStyleTable<T> {
  if (!object(input) || input.version !== 1 || !Array.isArray(input.entries)) fail('需要 version:1 和 entries 数组')
  fields(input, ['version', 'entries'])
  const seen = new Set<string>()
  for (const entry of input.entries) {
    checkUse(entry, rows)
    fields(entry as unknown as Record<string, unknown>, [
      'token',
      'consumer',
      'property',
      'selector',
      'node',
      'state',
      'template',
      'via',
      'component',
      'outputs',
      ...(candidate ? ['targets'] : ['target', 'report', 'sourceSHA256'])
    ])
    const record = entry as unknown as Record<string, unknown>
    const selected = candidate ? record.targets : [record.target]
    if (
      !Array.isArray(selected) ||
      !selected.length ||
      new Set(selected).size !== selected.length ||
      selected.some((target) => !targets.includes(target))
    )
      fail('目标为空、重复或不支持：' + entry.token)
    if (
      !candidate &&
      (typeof record.report !== 'string' ||
        !/^(?:[\w-]+\/)*[\w-]+\.json$/.test(record.report) ||
        typeof record.sourceSHA256 !== 'string' ||
        !/^[a-f\d]{64}$/.test(record.sourceSHA256))
    )
      fail('准入缺少报告或源摘要：' + entry.token)
    for (const target of selected) {
      const key = target + '|' + themeStyleUseKey(entry)
      if (seen.has(key)) fail('重复消费：' + key)
      seen.add(key)
    }
  }
  return input as unknown as ThemeStyleTable<T>
}

/** 验收绑定组件及其静态组件依赖、公共运行时代码；生成开关/文档不进入源摘要。 */
export function themeStyleSourceDigest(moduleRoot: string, owner: string): string {
  const files: Record<string, string> = {}
  const owners = new Set<string>()
  const generated = new Set([
    'styles/theme-resolver.generated.ts',
    'styles/variable.scss',
    'styles/tokens.generated.ts',
    'styles/theme-style.generated.ts',
    'styles/_theme-style.generated.scss',
    'styles/_theme-role.generated.scss',
    'styles/theme-uses.generated.json',
    'styles/theme-roles.generated.json',
    'styles/theme-build.generated.json',
    'components/wd-icon/icons.generated.ts'
  ])
  // 验收摘要沿用原产物路径。代码仅迁移导入路径时，既有报告可以继续校验源码内容。
  function sourceHash(relative: string, content: Buffer) {
    if (relative === 'package.json') {
      // 冻结验收报告使用此版本。仅归一化根版本值，保留其他字段及原始字节布局。
      const source = content.toString()
      const manifest = ts.parseJsonText(relative, source)
      const statement = manifest.statements[0]
      if (statement && ts.isExpressionStatement(statement) && ts.isObjectLiteralExpression(statement.expression)) {
        const versions = statement.expression.properties.filter(
          (item): item is ts.PropertyAssignment => ts.isPropertyAssignment(item) && ts.isStringLiteral(item.name) && item.name.text === 'version'
        )
        if (versions.length === 1 && ts.isStringLiteral(versions[0].initializer)) {
          const value = versions[0].initializer
          return hash(source.slice(0, value.getStart(manifest)) + '"0.1.0-alpha.0"' + source.slice(value.end))
        }
      }
    }
    if (!/\.(?:ts|vue|uvue|scss)$/.test(relative)) return hash(content)
    const source = content
      .toString()
      .replace(/((?:\bfrom|@use)\s*['"])(\.{1,2}\/[^'"]*)(['"])/g, (match, prefix: string, specifier: string, suffix: string) => {
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(relative), specifier))
        if (!target.startsWith('styles/generated/')) return match
        const legacy = target.replace('styles/generated/', 'styles/')
        const basename = path.posix.basename(legacy)
        if (![legacy, legacy + '.ts', 'styles/_' + basename + '.scss'].some((file) => generated.has(file))) return match
        return prefix + specifier.replace(/\bgenerated\/(?=[^/]+$)/, '') + suffix
      })
    return hash(source.replaceAll('`styles/generated/variable.scss`', '`styles/variable.scss`'))
  }
  function referencedOwners(relative: string, content: Buffer) {
    if (relative === 'index.ts' || relative.endsWith('.d.ts')) return []
    if (!/\.(?:ts|vue|uvue)$/.test(relative)) return []
    const source = content.toString()
    const found = new Set<string>()
    if (relative.endsWith('.vue') || relative.endsWith('.uvue')) {
      for (const match of source.matchAll(/<\s*(wd-[a-z\d]+(?:-[a-z\d]+)*)/g)) found.add(match[1])
    }
    for (const match of source.matchAll(/\b(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g)) {
      const specifier = match[1]
      if (specifier.startsWith('.')) {
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(relative), specifier))
        const component = target.match(/^components\/(wd-[a-z\d]+(?:-[a-z\d]+)*)\//)
        if (component) found.add(component[1])
      } else {
        const component = specifier.match(/(?:^|\/)components\/(wd-[a-z\d]+(?:-[a-z\d]+)*)(?:\/|$)/)
        if (component) found.add(component[1])
      }
    }
    return [...found]
  }
  function visit(directory: string) {
    for (const item of fs.readdirSync(path.join(moduleRoot, directory), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const relative = (directory ? directory + '/' : '') + item.name
      if (item.isDirectory()) {
        if (relative === 'components' || relative === 'styles/generated') continue
        visit(relative)
      } else if (!generated.has(relative) && !relative.endsWith('/theme.generated.ts') && /\.(?:ts|vue|uvue|scss|json|ttf|png|svg)$/.test(relative)) {
        const content = fs.readFileSync(path.join(moduleRoot, relative))
        files[relative] = sourceHash(relative, content)
        for (const dependency of referencedOwners(relative, content))
          if (fs.existsSync(path.join(moduleRoot, 'components', dependency))) visitOwner(dependency)
      }
    }
  }
  function visitOwner(name: string) {
    if (owners.has(name)) return
    owners.add(name)
    visit('components/' + name)
  }
  if (!fs.existsSync(path.join(moduleRoot, 'components', owner))) fail('组件源不存在：' + owner)
  visitOwner(owner)
  visit('')
  return hash(JSON.stringify(Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b, 'en')))))
}

function matrixArtifact(report: ThemeStyleEvidenceReport, role: ThemeStyleMatrixArtifact['role'], evidenceRoot: string) {
  const matches = report.artifacts.filter((artifact) => artifact.role === role)
  if (matches.length !== 1) fail('矩阵报告需要且只能有一个 ' + role + ' 制品')
  const artifact = matches[0]
  if (
    !object(artifact) ||
    typeof artifact.path !== 'string' ||
    !artifact.path ||
    artifact.path.startsWith('/') ||
    artifact.path.includes('\\') ||
    typeof artifact.sha256 !== 'string' ||
    !/^[a-f\d]{64}$/.test(artifact.sha256)
  )
    fail('矩阵制品格式错误：' + role)
  const file = path.resolve(evidenceRoot, artifact.path)
  if (!file.startsWith(path.resolve(evidenceRoot) + path.sep)) fail('矩阵制品越出证据目录：' + artifact.path)
  if (!fs.existsSync(file)) fail('矩阵制品不存在：' + artifact.path)
  const realFile = fs.realpathSync(file)
  if (!realFile.startsWith(fs.realpathSync(path.resolve(evidenceRoot, '..')) + path.sep)) fail('矩阵制品链接越出 uni-app-x：' + artifact.path)
  if (!artifactDigestCache.has(realFile)) artifactDigestCache.set(realFile, hash(fs.readFileSync(realFile)))
  if (artifactDigestCache.get(realFile) !== artifact.sha256) fail('矩阵制品摘要不符：' + artifact.path)
  return realFile
}

function matrixJson(report: ThemeStyleEvidenceReport, role: 'plan' | 'review' | 'screenshots', evidenceRoot: string) {
  try {
    return JSON.parse(fs.readFileSync(matrixArtifact(report, role, evidenceRoot), 'utf8')) as Record<string, unknown>
  } catch (error) {
    fail('矩阵 JSON 无法读取：' + role + '/' + (error instanceof Error ? error.message : String(error)))
  }
}

/** 大批量验收保留逐 use 直接断言和完整阶段节点，不能退化成只看一份总状态。 */
function checkMatrixReport(reportFile: string, evidenceRoot: string, rows: ComponentStyleToken[]): ThemeStyleMatrixRun {
  const cached = matrixRunCache.get(reportFile)
  if (cached) return cached
  const raw = JSON.parse(fs.readFileSync(reportFile, 'utf8'))
  if (!object(raw)) fail('矩阵报告必须是对象')
  fields(raw, ['version', 'kind', 'status', 'target', 'platform', 'renderer', 'moduleDigest', 'sourceDigests', 'uses', 'artifacts'])
  if (raw.version !== 1 || raw.kind !== 'scss-theme-acceptance-matrix' || raw.status !== 'pass') fail('矩阵报告版本或状态错误')
  if (!targets.includes(raw.target as ThemeStyleTarget)) fail('矩阵报告目标错误')
  const report = raw as unknown as ThemeStyleMatrixReport
  const target = themeStyleTargets[report.target]
  if (report.platform !== target.platform || report.renderer !== target.renderer) fail('矩阵报告平台/渲染模式不符')
  if (typeof report.moduleDigest !== 'string' || !/^[a-f\d]{64}$/.test(report.moduleDigest)) fail('矩阵报告缺少冻结模块摘要')
  if (!object(report.sourceDigests) || !Array.isArray(report.uses) || !Array.isArray(report.artifacts)) fail('矩阵报告缺少源/uses/制品')

  const plan = matrixJson(report, 'plan', evidenceRoot)
  const review = matrixJson(report, 'review', evidenceRoot)
  const screenshots = matrixJson(report, 'screenshots', evidenceRoot)
  matrixArtifact(report, 'archive', evidenceRoot)
  if (
    plan.version !== 1 ||
    plan.kind !== 'a-wave-token-override-undo-plan' ||
    !Array.isArray(plan.cases) ||
    typeof plan.selectedCaseCount !== 'number' ||
    plan.cases.length !== plan.selectedCaseCount ||
    typeof plan.componentCssUseCount !== 'number' ||
    !Array.isArray(plan.phases) ||
    plan.phases.length !== 11 ||
    !Array.isArray(plan.uses) ||
    !Array.isArray(plan.candidateDefinitions) ||
    typeof plan.candidateCount !== 'number' ||
    plan.candidateDefinitions.length !== plan.candidateCount
  )
    fail('矩阵计划不是完整冻结计划')
  const expectedReceipts = plan.selectedCaseCount * plan.phases.length
  const expectedScreenshots = expectedReceipts * 2
  const unclassifiedPixels = Array.isArray(review.unclassifiedPixelDifferences) ? review.unclassifiedPixelDifferences : []
  const unclassifiedMetadata = Array.isArray(review.unclassifiedMetadataDifferences) ? review.unclassifiedMetadataDifferences : []
  const reviewRun = object(review.run) ? review.run : {}
  const reviewModuleDigest = object(reviewRun.moduleDigests) ? reviewRun.moduleDigests.candidate : reviewRun.moduleDigest
  if (
    review.status !== 'pass' ||
    !object(review.run) ||
    typeof reviewModuleDigest !== 'string' ||
    reviewModuleDigest !== report.moduleDigest ||
    !object(review.counts) ||
    review.counts.cases !== plan.selectedCaseCount ||
    review.counts.screenshots !== expectedScreenshots ||
    unclassifiedPixels.length ||
    unclassifiedMetadata.length
  )
    fail('矩阵 review 未通过或仍有未分类差异')
  if (
    screenshots.version !== 1 ||
    screenshots.count !== expectedScreenshots ||
    !Array.isArray(screenshots.files) ||
    screenshots.files.length !== expectedScreenshots
  )
    fail('矩阵截图清单不完整')
  const screenshotRows = screenshots.files as unknown[]
  if (
    screenshotRows.some(
      (item) =>
        !object(item) ||
        typeof item.path !== 'string' ||
        typeof item.bytes !== 'number' ||
        typeof item.sha256 !== 'string' ||
        !/^[a-f\d]{64}$/.test(item.sha256)
    )
  )
    fail('矩阵截图清单条目无效')
  const screenshotNames = new Set(screenshotRows.map((item) => (item as { path: string }).path))
  if (screenshotNames.size !== screenshotRows.length) fail('矩阵截图清单存在重复路径')

  const useKey = themeStyleUseKey
  const planUses = new Map<string, Record<string, unknown>>()
  for (const item of plan.uses) {
    if (!object(item) || typeof item.key !== 'string' || typeof item.owner !== 'string') fail('矩阵计划 use 无效')
    planUses.set(item.key as string, item)
  }
  const definitions = new Map<string, ThemeStyleCandidate>()
  const definitionRows: ThemeStyleCandidate[] = []
  for (const item of plan.candidateDefinitions) {
    if (!object(item)) fail('矩阵候选定义无效')
    checkUse(item, rows)
    const candidate = item as unknown as ThemeStyleCandidate
    if (!Array.isArray(candidate.targets) || !candidate.targets.length) fail('矩阵候选目标无效：' + useKey(candidate))
    definitions.set(useKey(candidate), candidate)
    definitionRows.push(candidate)
  }
  if (planUses.size !== plan.componentCssUseCount || definitions.size !== plan.candidateDefinitions.length) fail('矩阵计划存在重复 use 或候选定义')
  const resolvePlanUse = (item: Record<string, unknown>) => {
    const exact = definitions.get(item.key as string)
    if (exact) return exact
    if (typeof item.token !== 'string' || typeof item.consumer !== 'string' || typeof item.property !== 'string' || typeof item.selector !== 'string')
      fail('矩阵计划 use 缺少 Token/consumer/属性/选择器')
    const matches = definitionRows.filter(
      (candidate) => candidate.token === item.token && candidate.consumer === item.consumer && candidate.selector === item.selector
    )
    if (!matches.length) fail('矩阵计划 use 缺少候选元数据：' + item.key)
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
    if (metadata.size !== 1) fail('矩阵计划 use 的候选元数据有歧义：' + item.key)
    const candidate = {
      ...matches[0],
      token: item.token,
      consumer: item.consumer,
      property: item.property,
      selector: item.selector
    }
    checkUse(candidate, rows)
    return candidate
  }
  const expectedDefinitions = [...planUses.values()].map(resolvePlanUse)
  const expectedByKey = new Map(expectedDefinitions.map((definition) => [useKey(definition), definition]))
  const expectedUses = [...expectedByKey.keys()].filter((key) => expectedByKey.get(key)?.targets.includes(report.target))
  const expectedOwners = new Set(expectedUses.map((key) => rows.find((row) => row.name === expectedByKey.get(key)!.token)!.owner))
  if (
    Object.keys(report.sourceDigests).length !== expectedOwners.size ||
    [...expectedOwners].some((owner) => typeof report.sourceDigests[owner] !== 'string')
  )
    fail('矩阵报告 owner 源摘要集合不完整')
  const reportUses = new Map<string, ThemeStyleUse>()
  for (const item of report.uses) {
    checkUse(item, rows)
    const key = useKey(item)
    if (reportUses.has(key)) fail('矩阵报告存在重复 use：' + key)
    const definition = expectedByKey.get(key)
    if (!definition) fail('矩阵报告 use 不在冻结候选：' + key)
    const { targets: _targets, ...expected } = definition
    if (JSON.stringify(item) !== JSON.stringify(expected)) fail('矩阵报告 use 与冻结候选不一致：' + key)
    reportUses.set(key, item)
  }
  if (reportUses.size !== expectedUses.length || expectedUses.some((key) => !reportUses.has(key))) fail('矩阵报告没有完整覆盖目标平台候选')

  if (report.target === 'web-vdom') {
    const receipts = fs
      .readFileSync(matrixArtifact(report, 'receipts', evidenceRoot), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
    if (receipts.length !== expectedReceipts || receipts.some((receipt) => !Array.isArray(receipt.directChecks))) fail('Web 矩阵回执不完整')
    const phaseByCase = new Map<number, Map<string, Record<string, unknown>>>()
    let directCount = 0
    for (const receipt of receipts) {
      if (typeof receipt.caseIndex !== 'number' || typeof receipt.phaseName !== 'string') fail('Web 矩阵回执字段错误')
      if (!phaseByCase.has(receipt.caseIndex)) phaseByCase.set(receipt.caseIndex, new Map())
      if (phaseByCase.get(receipt.caseIndex)!.has(receipt.phaseName)) fail('Web 矩阵回执重复')
      phaseByCase.get(receipt.caseIndex)!.set(receipt.phaseName, receipt)
      for (const check of receipt.directChecks) {
        if (!object(check) || typeof check.key !== 'string' || !planUses.has(check.key) || check.passed !== true || !Array.isArray(check.receivers))
          fail('Web 直接断言未通过')
        directCount++
      }
    }
    if (directCount !== plan.componentCssUseCount * 7) fail('Web 直接断言数量不符')
    if (review.counts.directChecks !== directCount || review.counts.candidateUses !== plan.componentCssUseCount)
      fail('Web review 汇总数量与原始回执不一致')
    const requiredPhases = ['provider-a', 'ancestor-b', 'near-c', 'dark-near-c', 'near-removed-b', 'explicit-removed', 'all-css-removed']
    for (const key of expectedUses) {
      const planCase = (plan.cases as unknown[]).find((item) => object(item) && Array.isArray(item.uses) && item.uses.includes(key))
      if (!object(planCase) || typeof planCase.index !== 'number') fail('Web use 缺少真实场景：' + key)
      const phases = phaseByCase.get(planCase.index)
      if (!phases) fail('Web use 缺少直接回执：' + key)
      for (const phase of requiredPhases) {
        const receipt = phases.get(phase)
        if (
          !object(receipt) ||
          !Array.isArray(receipt.directChecks) ||
          !receipt.directChecks.some((check) => object(check) && check.key === key && check.passed === true)
        )
          fail('Web use 缺少通过阶段：' + phase + '/' + key)
      }
    }
  } else {
    const matrix = JSON.parse(fs.readFileSync(matrixArtifact(report, 'receipts', evidenceRoot), 'utf8'))
    if (!object(matrix) || !Array.isArray(matrix.receipts) || matrix.receipts.length !== expectedReceipts) fail('原生矩阵回执不完整')
    const byCase = new Map<number, Array<Record<string, unknown> & { metadata: Record<string, unknown> }>>()
    let nodeRecords = 0
    const directPhases = new Set([2, 3, 4, 5, 6, 8, 9])
    const boundaries = Array.isArray(review.nativeOutputBoundaries) ? review.nativeOutputBoundaries : []
    const seenReceipts = new Set<string>()
    for (const receipt of matrix.receipts) {
      if (!object(receipt) || typeof receipt.caseIndex !== 'number' || typeof receipt.phaseName !== 'string' || !object(receipt.metadata))
        fail('原生矩阵回执字段错误')
      const receiptKey = receipt.caseIndex + '|' + receipt.phase
      if (seenReceipts.has(receiptKey)) fail('原生矩阵回执重复')
      seenReceipts.add(receiptKey)
      if (!byCase.has(receipt.caseIndex)) byCase.set(receipt.caseIndex, [])
      byCase.get(receipt.caseIndex)!.push({ ...receipt, metadata: receipt.metadata })
      for (const role of ['target', 'sibling']) {
        if (!Array.isArray(receipt.metadata[role])) fail('原生矩阵缺少 ' + role + ' 节点')
        if (typeof receipt.phase === 'number' && directPhases.has(receipt.phase)) nodeRecords += receipt.metadata[role].length
      }
    }
    if (nodeRecords !== review.counts.directNodeRecords) fail('原生节点记录数量不符')
    for (const planCase of plan.cases as unknown[]) {
      if (!object(planCase) || typeof planCase.index !== 'number' || !Array.isArray(planCase.uses)) fail('原生矩阵场景无效')
      const expectedKeys = new Set(planCase.uses)
      for (const receipt of byCase.get(planCase.index) || []) {
        if (typeof receipt.phase !== 'number' || !directPhases.has(receipt.phase)) continue
        for (const role of ['target', 'sibling']) {
          const actualKeys = new Set((receipt.metadata[role] as unknown[]).map((item) => (object(item) ? item.key : null)))
          if (actualKeys.size !== expectedKeys.size || [...expectedKeys].some((key) => !actualKeys.has(key)))
            fail('原生矩阵节点键集合与计划不一致：' + planCase.id + '/' + receipt.phaseName + '/' + role)
        }
      }
    }
    for (const key of expectedUses) {
      const planCase = (plan.cases as unknown[]).find((item) => object(item) && Array.isArray(item.uses) && item.uses.includes(key))
      if (!object(planCase) || typeof planCase.index !== 'number') fail('原生 use 缺少真实场景：' + key)
      const receipts = byCase.get(planCase.index)
      if (!receipts || receipts.length !== plan.phases.length) fail('原生 use 缺少完整阶段：' + key)
      for (const receipt of receipts)
        if (typeof receipt.phase === 'number' && directPhases.has(receipt.phase))
          for (const role of ['target', 'sibling']) {
            const measured = (receipt.metadata[role] as unknown[]).find((item) => object(item) && item.key === key)
            if (!object(measured) || !Array.isArray(measured.nodes)) fail('原生 use 缺少真实节点记录：' + receipt.phaseName + '/' + role + '/' + key)
            if (
              !measured.nodes.length &&
              !boundaries.some(
                (item) =>
                  object(item) &&
                  item.case === planCase.id &&
                  item.phase === receipt.phase &&
                  item.role === role &&
                  item.key === key &&
                  item.selector === measured.selector &&
                  item.classification === 'native-custom-component-output-not-addressable'
              )
            )
              fail('原生 use 缺少真实节点：' + receipt.phaseName + '/' + role + '/' + key)
          }
    }
  }

  const result = { report, useKeys: new Set(expectedUses) }
  matrixRunCache.set(reportFile, result)
  return result
}

/** Button/Input/Popup 的十阶段 pilot 报告：完整场景、真实节点与像素独立复核缺一不可。 */
function checkPilotReport(reportFile: string, evidenceRoot: string, rows: ComponentStyleToken[]) {
  const cached = pilotRunCache.get(reportFile)
  if (cached) return cached
  const raw = JSON.parse(fs.readFileSync(reportFile, 'utf8'))
  if (!object(raw)) fail('pilot 矩阵报告必须是对象')
  fields(raw, ['version', 'kind', 'status', 'target', 'platform', 'renderer', 'moduleDigest', 'sourceDigests', 'uses', 'artifacts'])
  if (raw.version !== 1 || raw.kind !== 'scss-theme-acceptance-pilot-matrix' || raw.status !== 'pass') fail('pilot 矩阵报告版本或状态错误')
  if (!targets.includes(raw.target as ThemeStyleTarget)) fail('pilot 矩阵报告目标错误')
  const report = raw as unknown as ThemeStylePilotReport
  const target = themeStyleTargets[report.target]
  if (report.platform !== target.platform || report.renderer !== target.renderer) fail('pilot 矩阵平台/渲染模式不符')
  if (typeof report.moduleDigest !== 'string' || !/^[a-f\d]{64}$/.test(report.moduleDigest)) fail('pilot 矩阵缺少冻结模块摘要')
  if (!object(report.sourceDigests) || !Array.isArray(report.uses) || !Array.isArray(report.artifacts)) fail('pilot 矩阵缺少源/uses/制品')

  const plan = matrixJson(report, 'plan', evidenceRoot)
  const review = matrixJson(report, 'review', evidenceRoot)
  const screenshots = matrixJson(report, 'screenshots', evidenceRoot)
  matrixArtifact(report, 'archive', evidenceRoot)
  if (
    plan.version !== 1 ||
    !Array.isArray(plan.phases) ||
    plan.phases.length !== 10 ||
    !Array.isArray(plan.scenes) ||
    plan.scenes.length !== 21 ||
    !Array.isArray(plan.candidates) ||
    plan.candidates.length !== 122
  )
    fail('pilot 矩阵计划不完整')
  const reviewRun = object(review.run) ? review.run : {}
  const reviewCoverage =
    report.target === 'web-vdom' ? review.candidateUsesReached === 122 : Array.isArray(review.samples) && review.samples.length === 210
  if (
    review.status !== 'pass' ||
    !reviewCoverage ||
    reviewRun.moduleDigest !== report.moduleDigest ||
    (report.target === 'web-vdom'
      ? review.kind !== 'pilot-ten-phase-web-matrix' || reviewRun.renderer !== 'web-vdom'
      : review.kind !== 'pilot-ten-phase-native-matrix' || review.platform !== report.platform)
  )
    fail('pilot 矩阵独立复核未通过')
  if (!Array.isArray(screenshots.files) || screenshots.files.length < 420) fail('pilot 截图清单不完整')
  const screenshotNames = new Set<string>()
  for (const item of screenshots.files) {
    if (!object(item) || typeof item.path !== 'string' || typeof item.sha256 !== 'string' || !/^[a-f\d]{64}$/.test(item.sha256))
      fail('pilot 截图清单条目无效')
    if (screenshotNames.has(item.path as string)) fail('pilot 截图清单存在重复路径')
    screenshotNames.add(item.path as string)
  }

  const samplesRaw = JSON.parse(fs.readFileSync(matrixArtifact(report, 'receipts', evidenceRoot), 'utf8'))
  if (!object(samplesRaw) || !Array.isArray(samplesRaw.samples) || samplesRaw.samples.length !== 210) fail('pilot 矩阵样本不完整')
  const byScene = new Map<number, Map<number, Record<string, unknown>>>()
  for (const sample of samplesRaw.samples) {
    if (
      !object(sample) ||
      typeof sample.scene !== 'string' ||
      typeof sample.index !== 'number' ||
      typeof sample.phase !== 'number' ||
      !object(sample.roles)
    )
      fail('pilot 矩阵样本字段错误')
    for (const role of ['target', 'sibling', 'control']) {
      const item = sample.roles[role]
      if (!object(item) || !Array.isArray(item.uses)) fail('pilot 矩阵缺少 ' + role + ' 角色')
    }
    if (!byScene.has(sample.index)) byScene.set(sample.index, new Map())
    if (byScene.get(sample.index)!.has(sample.phase)) fail('pilot 矩阵样本重复')
    byScene.get(sample.index)!.set(sample.phase, sample)
    const targetShot = `${sample.index}-${sample.phase}.png`
    const controlShot = `${sample.index}-${sample.phase}-control.png`
    if (!screenshotNames.has(targetShot) || !screenshotNames.has(controlShot)) fail('pilot 样本缺少截图：' + targetShot)
  }
  if (byScene.size !== 21 || [...byScene.values()].some((phases) => phases.size !== 10)) fail('pilot 矩阵场景/阶段覆盖不完整')

  const candidates = new Map<string, ThemeStyleCandidate>()
  for (const item of plan.candidates) {
    if (!object(item)) fail('pilot 候选定义无效')
    checkUse(item, rows)
    const candidate = item as unknown as ThemeStyleCandidate
    if (!Array.isArray(candidate.targets) || !candidate.targets.includes(report.target)) fail('pilot 候选目标无效')
    candidates.set(themeStyleUseKey(candidate), candidate)
  }
  const expectedUses = [...candidates.values()].filter((item) => item.targets.includes(report.target))
  const expectedOwners = new Set(expectedUses.map((item) => rows.find((row) => row.name === item.token)!.owner))
  if (
    Object.keys(report.sourceDigests).length !== expectedOwners.size ||
    [...expectedOwners].some((owner) => typeof report.sourceDigests[owner] !== 'string')
  )
    fail('pilot 报告 owner 源摘要集合不完整')
  const reported = new Set<string>()
  for (const use of report.uses) {
    checkUse(use, rows)
    const key = themeStyleUseKey(use)
    if (reported.has(key)) fail('pilot 报告存在重复 use：' + key)
    const expected = candidates.get(key)
    if (!expected) fail('pilot 报告 use 不在冻结候选：' + key)
    const { targets: _targets, ...withoutTargets } = expected
    if (JSON.stringify(use) !== JSON.stringify(withoutTargets)) fail('pilot 报告 use 与冻结候选不一致：' + key)
    if (report.target === 'web-vdom') {
      const reached = [...byScene.values()].some((phases) =>
        [...phases.values()].every(
          (sample) =>
            object(sample.roles) &&
            object(sample.roles.target) &&
            object(sample.roles.sibling) &&
            Array.isArray(sample.roles.target.uses) &&
            Array.isArray(sample.roles.sibling.uses) &&
            (sample.roles.target.uses.includes(key) || sample.roles.sibling.uses.includes(key))
        )
      )
      if (!reached) fail('pilot 样本没有跨十阶段命中 use：' + key)
    }
    reported.add(key)
  }
  if (reported.size !== expectedUses.length || expectedUses.some((item) => !reported.has(themeStyleUseKey(item))))
    fail('pilot 报告没有完整覆盖目标平台候选')
  if (report.target !== 'web-vdom') {
    const webReview = matrixArtifact(report, 'web-review', evidenceRoot)
    if (typeof review.webReportSHA256 !== 'string' || hash(fs.readFileSync(webReview)) !== review.webReportSHA256)
      fail('pilot 原生报告未绑定通过的 Web 候选覆盖')
  }

  const result = { report, useKeys: new Set(expectedUses.map(themeStyleUseKey)) }
  pilotRunCache.set(reportFile, result)
  return result
}

/** 新报告独立于旧内联背景报告，且必须保留同源截图/原始数据。 */
export function checkThemeStyleEvidence(entries: ThemeStyleAcceptance[], moduleRoot: string, evidenceRoot: string, rows: ComponentStyleToken[]) {
  const owners = new Map(rows.map((row) => [row.name, row.owner]))
  const digests = new Map<string, string>()
  const reports = new Map<string, ReturnType<typeof JSON.parse>>()
  for (const entry of entries) {
    const owner = owners.get(entry.token)!
    if (!digests.has(owner)) digests.set(owner, themeStyleSourceDigest(moduleRoot, owner))
    if (entry.sourceSHA256 !== digests.get(owner)) fail('准入源已过期：' + owner + '/' + entry.token)
    const reportFile = path.resolve(evidenceRoot, entry.report)
    if (!reportFile.startsWith(path.resolve(evidenceRoot) + path.sep)) fail('报告越出证据目录')
    if (!reports.has(reportFile)) reports.set(reportFile, JSON.parse(fs.readFileSync(reportFile, 'utf8')))
    const report = reports.get(reportFile)
    if (report.kind === 'scss-theme-acceptance-matrix') {
      const matrix = checkMatrixReport(reportFile, evidenceRoot, rows)
      if (matrix.report.target !== entry.target) fail('矩阵报告目标不符：' + entry.report)
      if (matrix.report.sourceDigests[owner] !== entry.sourceSHA256) fail('矩阵报告 owner 源摘要不符：' + owner)
      if (!matrix.useKeys.has(themeStyleUseKey(entry))) fail('矩阵报告缺少真实节点/状态：' + themeStyleUseKey(entry))
      continue
    }
    if (report.kind === 'scss-theme-acceptance-pilot-matrix') {
      const pilot = checkPilotReport(reportFile, evidenceRoot, rows)
      if (pilot.report.target !== entry.target) fail('pilot 矩阵报告目标不符：' + entry.report)
      if (pilot.report.sourceDigests[owner] !== entry.sourceSHA256) fail('pilot 矩阵 owner 源摘要不符：' + owner)
      if (!pilot.useKeys.has(themeStyleUseKey(entry))) fail('pilot 矩阵缺少真实节点/状态：' + themeStyleUseKey(entry))
      continue
    }
    const target = themeStyleTargets[entry.target]
    if (
      report.version !== 1 ||
      report.kind !== 'scss-theme-acceptance' ||
      report.status !== 'pass' ||
      report.sourceSHA256 !== entry.sourceSHA256 ||
      report.platform !== target.platform ||
      report.renderer !== target.renderer
    )
      fail('新 SCSS 报告的结果、源或渲染模式不符：' + entry.report)
    const use = Array.isArray(report.uses) ? report.uses.find((use: ThemeStyleUse) => themeStyleUseKey(use) === themeStyleUseKey(entry)) : undefined
    if (!use || use.node !== entry.node || use.state !== entry.state) fail('报告缺少真实节点/状态：' + themeStyleUseKey(entry))
    if (
      use.via !== entry.via ||
      use.template !== entry.template ||
      use.component !== entry.component ||
      JSON.stringify(use.outputs) !== JSON.stringify(entry.outputs)
    )
      fail('报告适配链与准入不一致：' + entry.token)
    for (const phase of ['light', 'dark', 'base', 'semantic', 'component', 'local', 'themeChanged', 'explicit', 'explicitRemoved', 'removed']) {
      const sample = use.phases?.[phase]
      if (!object(sample) || !['paint', 'geometry', 'timing', 'native'].includes(sample.kind as string)) fail('缺少实际取样：' + phase)
      for (const subject of ['target', 'sibling']) {
        const point = sample[subject]
        if (
          !object(point) ||
          !own(point, 'expected') ||
          !own(point, 'actual') ||
          point.expected === null ||
          JSON.stringify(point.expected) !== JSON.stringify(point.actual)
        )
          fail('实际取样不符：' + phase + '/' + subject)
      }
      for (const output of entry.outputs ?? []) {
        const measured = Array.isArray(sample.outputs)
          ? sample.outputs.find(
              (item: ThemeStyleOutput) =>
                item.kind === output.kind &&
                item.node === output.node &&
                item.selector === output.selector &&
                item.property === output.property &&
                item.template === output.template
            )
          : undefined
        if (
          !measured ||
          !['paint', 'geometry', 'timing'].includes(measured.measurement) ||
          (/color$|^background$/.test(entry.property) && measured.measurement !== 'paint') ||
          !own(measured, 'expected') ||
          measured.expected === null ||
          JSON.stringify(measured.expected) !== JSON.stringify(measured.actual)
        )
          fail('适配未验证实际输出：' + phase + '/' + output.selector)
      }
      if (
        typeof sample.screenshot !== 'string' ||
        !Array.isArray(report.artifacts) ||
        !report.artifacts.some((artifact: { path: string; kind: string }) => artifact.path === sample.screenshot && artifact.kind === 'screenshot')
      )
        fail('取样未关联截图：' + phase)
    }
    if (!Array.isArray(report.artifacts) || !report.artifacts.some((artifact: { kind: string }) => artifact.kind === 'raw')) fail('缺少原始数据制品')
    for (const artifact of report.artifacts) {
      if (!object(artifact) || typeof artifact.path !== 'string' || typeof artifact.sha256 !== 'string') fail('制品格式错误')
      const file = path.resolve(path.dirname(reportFile), artifact.path)
      if (!file.startsWith(path.resolve(evidenceRoot) + path.sep) || hash(fs.readFileSync(file)) !== artifact.sha256)
        fail('制品缺失、越界或摘要不符：' + artifact.path)
    }
  }
}

export function compileThemeStyleAssets(
  analysed: AnalysedThemeSchema,
  rows: ComponentStyleToken[],
  accepted: ThemeStyleAcceptance[],
  candidates: ThemeStyleCandidate[] = []
): Record<string, string> {
  const enabled = Object.fromEntries(targets.map((target) => [target, new Set<string>()])) as Record<ThemeStyleTarget, Set<string>>
  for (const entry of accepted) enabled[entry.target].add(themeStyleUseKey(entry))
  for (const entry of candidates) for (const target of entry.targets) enabled[target].add(themeStyleUseKey(entry))
  const declared = [
    ...new Set(
      rows.flatMap((row) => (row.consumers ?? []).flatMap((use) => use.properties.map((property) => [use.id, row.name, property].join('|'))))
    )
  ].sort()
  const sassMap = (name: string, entries: [string, string][]) =>
    '$' + name + ': (' + entries.map(([key, value]) => JSON.stringify(key) + ': ' + JSON.stringify(value)).join(',\n') + ');\n'
  let sass = generatedThemeHeader
  sass += sassMap(
    'theme-style-defaults',
    rows.map((row) => [row.name, analysed.defaults.light[row.name]])
  )
  sass += sassMap(
    'theme-style-css-names',
    rows.map((row) => [row.name, analysed.schema.tokens[row.name].cssVar!])
  )
  sass += '$theme-style-declared: (' + declared.map((key) => JSON.stringify(key) + ': true').join(',\n') + ');\n'
  let script = generatedThemeHeader + 'export const themeStyleEnabled: ReadonlySet<string> = new Set<string>([\n'
  for (const target of targets) {
    const names = [...enabled[target]].sort()
    sass += '$theme-style-' + target + ': (' + names.map((name) => JSON.stringify(name) + ',').join('') + ');\n'
    script += '// #ifdef ' + themeStyleTargets[target].condition + '\n' + names.map((name) => JSON.stringify(name) + ',').join('\n') + '\n// #endif\n'
  }
  script += '])\n'
  return { 'styles/generated/_theme-style.generated.scss': sass, 'styles/generated/theme-style.generated.ts': script }
}

/** 只公开已验收的节点/属性/renderer；历史背景名单不批准新的 SCSS 消费。 */
export function themeStylePublicTable(rows: ComponentStyleToken[], accepted: ThemeStyleAcceptance[], legacyRows: ComponentStyleToken[]): string {
  const escape = (value: string) => value.replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ')
  const usage = [
    '## 选择修改入口',
    '',
    '| 要修改的范围 | 使用方式 | 示例 |',
    '| --- | --- | --- |',
    '| 基础色及引用它的下游值 | ConfigProvider 的 theme-vars | `{ blue6: "#6750a4" }` |',
    '| 品牌主色及引用它的组件 | ConfigProvider 的 theme-vars | `{ primary6: "#0f766e" }` |',
    '| 某组件的主题值 | ConfigProvider 的 theme-vars | `{ buttonPrimaryBg: "#e5484d" }` |',
    '| 某区域已公开的组件节点与状态 | Provider 内部容器、组件自身或 Provider custom-style | `--wot-button-primary-bg:#e5484d;` |',
    '',
    'theme-vars 使用既有 camelCase 键和具体 CSS 字符串，不接受 var() 或 Sass 引用。显式组件值优先于其基础/语义依赖；删除后重新使用当前依赖，子级 undefined 继续继承父级显式值。具体映射随明暗主题决定，不能假设一个基础色影响所有主题的品牌色。',
    '',
    '局部 CSS 不回写 theme-vars。常态、按下、禁用及不同文字节点按清单分别设置；显式 props 与同节点 custom-style 的原有优先级保留。RootPortal 在实际根重新发布逻辑主题，外移内容的局部覆盖写在该物理根或内容内部，普通逻辑祖先的 CSS 不自动复制。',
    '',
    'App Android Vapor 的 SDK 5.33 实测发现：普通节点通过动态 `:style` 更换或删除 CSS 自定义属性名称时，旧值可能残留。需要响应式切换时使用稳定的 BEM class 控制局部变量，或通过 ConfigProvider.themeVars 更新主题；不要把动态替换内联变量名作为已支持路径。该限制不代表 class 路径可穿透 Provider 边界，覆盖仍须位于实际 Provider 作用域内。',
    '',
    '业务主题也可通过 ConfigProvider 的 `theme-config` 使用语义分组，展开为现有 `theme-vars` 键。组件作者在 Schema 定义 Token，通过 `theme-use` 消费，例外映射写入 `theme.contract.ts`。旧组件 `css-tokens.json` 台账已经退役。',
    '',
    '完整示例与边界迁移见 [模块主题用法](readme.md#嵌套主题与撤销覆盖)。',
    ''
  ].join('\n')
  const legacy = backgroundTable(legacyRows)
    .replace(/^# 组件(?:背景)? CSS 变量/, '# 组件 CSS 变量')
    .replace('| 变量 |', usage + '\n## 历史内联消费\n\n以下名单保留原背景入口及其既有验收范围，不代表同名 Token 的新 SCSS 节点已经验收。\n\n| 变量 |')
  const lines = [
    legacy.trimEnd(),
    '',
    '## SCSS 消费',
    '',
    '由 theme-style-acceptance.json 按真实节点、状态、属性和渲染模式生成。未列出的候选保持具体值主题路径，不属于已开放的 CSS 能力。',
    ''
  ]
  if (!accepted.length) return [...lines, '当前没有完成生产准入的 SCSS 消费落点。', ''].join('\n')
  lines.push(
    '| 变量 | 组件 | consumer | 模板 / 节点 | 状态 | 属性 | 默认映射 | 渲染模式 | 证据 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |'
  )
  const entries = [...accepted].sort((a, b) => (themeStyleUseKey(a) + '|' + a.target).localeCompare(themeStyleUseKey(b) + '|' + b.target, 'en'))
  for (const entry of entries) {
    const row = rows.find((row) => row.name === entry.token)
    if (!row) fail('公开表缺少 Token：' + entry.token)
    const node = `${entry.template ?? row.owner + '.vue'} / ${entry.node} ${entry.selector}`
    const target = themeStyleTargets[entry.target]
    lines.push(
      `| \`--wot-${entry.token}\` | ${row.owner} | ${entry.consumer} | ${escape(node)} | ${escape(entry.state)} | ${entry.property} | \`${escape(
        row.value
      )}\` | ${target.platform} / ${target.renderer} | ${entry.report} |`
    )
  }
  return [...lines, ''].join('\n')
}

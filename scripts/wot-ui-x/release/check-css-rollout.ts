// 用法：在仓库根目录执行 pnpm exec esno scripts/wot-ui-x/release/check-css-rollout.ts；发版复核追加 --release。
// 候选复核显式追加 --css-candidates <JSON>。检查实际工作区，不以暂存区代替基线。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { checkAcceptanceEvidence, checkStylePropertyEvidence } from '../theme/css-token-evidence'
export { verifyEvidence, checkAcceptanceEvidence } from '../theme/css-token-evidence'
import { readBackgroundTokens, type BackgroundToken } from '../theme/component-css-tokens'
import { prepareGeneratedAssetVerification } from '../theme/generate-assets'
import { checkThemeStyleEvidence, readThemeStyleTable, type ThemeStyleAcceptance, type ThemeStyleCandidate } from '../theme/theme-style-assets'
import { analyseThemeSchema } from '../theme/theme-schema'
import { expectedDirectories, listComponentDirectories } from '../quality/component-inventory'
import { classicTabsAdditions, normalizeThemeBaseline, withClassicTabsDefaults } from '../theme/theme-baseline'

const read = (file: string) => fs.readFileSync(file, 'utf8')
const requireModule = createRequire(__filename)
const sorted = (values: Iterable<string>) => [...values].sort()

function files(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(directory, entry.name)
    return entry.isDirectory() ? files(name) : [name]
  })
}

function manifest(directory: string) {
  return Object.fromEntries(
    files(directory).map((file) => [
      path.relative(directory, file).split(path.sep).join('/'),
      createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    ])
  )
}

function sameEntries(actual: Record<string, string>, expected: Record<string, string>, description: string) {
  const drift = sorted(new Set([...Object.keys(actual), ...Object.keys(expected)])).filter((key) => actual[key] !== expected[key])
  if (drift.length) throw new Error(description + '：' + drift.join(', '))
}

// 从改造前留存的 baseline/ 而非 HEAD 或当前生成模块提取；干净 checkout 不需要复制 ignored 文件。
const before = {
  manifest: '6e371df756f5bdea65f98245743209a98728965722c519b0a9d8187f27ba5742',
  light: 'd530f324fb89182ae8947c4834af8fb4511772c0f6708ae1b92b91a85b2dddea',
  dark: 'fe5c48cac215cfabafc1c44eb05fa9612f84689ea2a69e8bc3f87989e018f293',
  // 从 original.tar.gz 的 componentCssTokenNames 提取，按名称排序的 JSON 数组。
  legacyBackgrounds: '42f9ea966e6e0b6fadbfa1e9ae679e3b4a69b9f432d22a88b4784419d081ad5b'
}

function digest(entries: Record<string, string>) {
  return createHash('sha256')
    .update(JSON.stringify(sorted(Object.keys(entries)).map((key) => [key, entries[key]])))
    .digest('hex')
}

/** 将发行模块绑定到发版标签；目录顺序不参与摘要。 */
export function moduleDigest(directory: string): string {
  return digest(manifest(directory))
}

interface Runtime {
  resolveTheme(mode: 'light' | 'dark'): Record<string, string>
  providerDeclarations(theme: Record<string, string>): Array<[string, string]>
  componentBackground(theme: Record<string, string>, name: string): string
}

export function verifyRuntime(
  runtime: Runtime,
  baseline: Pick<Runtime, 'resolveTheme'> | null,
  candidates: string[],
  componentNames: string[],
  backgroundEnabled: string[] = []
) {
  for (const mode of ['light', 'dark'] as const) {
    const values = runtime.resolveTheme(mode)
    const normalized = normalizeThemeBaseline(values)
    if (baseline) sameEntries(normalized, baseline.resolveTheme(mode), mode + ' 完整主题键及默认值发生漂移')
    else {
      const historical = { ...normalized }
      for (const name of Object.keys(classicTabsAdditions)) delete historical[name]
      assert.equal(digest(historical), before[mode], mode + ' 历史主题键及默认值与改造前快照不符')
      sameEntries(normalized, withClassicTabsDefaults(historical), mode + ' 完整主题键及默认值与经典 Tabs 快照不符')
    }
    const entries = runtime.providerDeclarations(values)
    const declarations = Object.fromEntries(entries)
    assert.equal(entries.length, Object.keys(declarations).length, 'Provider 重复声明')
    assert.deepEqual(sorted(Object.keys(declarations)), sorted(componentNames.map((name) => '--wot-' + name)), 'Provider 仅能发布完整组件变量')
    for (const name of componentNames) {
      assert.equal(declarations['--wot-' + name], values[name], name + ' Provider 不是当前组件最终值')
      assert.equal(typeof declarations['--wot-' + name], 'string', name + ' Provider 缺少具体值')
      assert.ok(!/var\s*\(|\$[\w-]+/.test(declarations['--wot-' + name]), name + ' Provider 含未解析引用')
    }
    for (const name of candidates) {
      const fallback = values[name]
      assert.equal(typeof fallback, 'string', '主题缺少候选背景：' + name)
      assert.equal(
        runtime.componentBackground(values, name),
        backgroundEnabled.includes(name) ? `var(--wot-${name}, ${fallback})` : fallback,
        name + ' 定向启用状态错误'
      )
    }
  }
}

// 组件可复用 ./tokens.ts 的静态常量；解析的必须是 helper 读取的那个属性，而非整个常量表。
function importedFallback(source: ts.SourceFile, member: ts.PropertyAccessExpression) {
  if (!ts.isIdentifier(member.expression)) return
  const local = member.expression.text
  for (const line of source.statements) {
    if (!ts.isImportDeclaration(line) || !ts.isStringLiteral(line.moduleSpecifier) || line.moduleSpecifier.text !== './tokens') continue
    const bindings = line.importClause?.namedBindings
    if (!bindings || !ts.isNamedImports(bindings)) continue
    const binding = bindings.elements.find((item) => item.name.text === local)
    if (!binding) continue
    const target = path.join(path.dirname(source.fileName), 'tokens.ts')
    const imported = ts.createSourceFile(target, read(target), ts.ScriptTarget.Latest, true)
    for (const statement of imported.statements) {
      if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) continue
      for (const variable of statement.declarationList.declarations) {
        if (variable.name.getText(imported) !== (binding.propertyName ?? binding.name).text) continue
        let value = variable.initializer
        while (value && (ts.isSatisfiesExpression(value) || ts.isAsExpression(value) || ts.isParenthesizedExpression(value))) value = value.expression
        if (!value || !ts.isObjectLiteralExpression(value)) continue
        const prop = value.properties.find((prop) => ts.isPropertyAssignment(prop) && prop.name.getText(imported) === member.name.text)
        if (prop && ts.isPropertyAssignment(prop) && ts.isStringLiteralLike(prop.initializer)) return prop.initializer.text
      }
    }
  }
}

/** 只计入组件 helper 实参中的令牌字面量或条件表达式；注释、字符串示例、样式声明不能证明已消费。 */
export function backgroundCalls(
  file: string,
  content: string,
  declaredNames: string[] = [],
  scopedNames: Record<string, string[]> = {},
  helpers: readonly string[] = ['componentBackground', 'componentStyleToken']
): string[] {
  const script = file.endsWith('.ts') ? content : [...content.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).join('\n')
  if (!/componentBackground|componentStyleToken/.test(script)) return []
  const source = ts.createSourceFile(file, script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const result: string[] = []
  const consume = (node: ts.Expression, eligible = declaredNames): void => {
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return consume(node.expression, eligible)
    if (ts.isConditionalExpression(node)) {
      consume(node.whenTrue, eligible)
      consume(node.whenFalse, eligible)
    } else if (ts.isStringLiteralLike(node)) result.push(node.text)
    else if (ts.isTemplateExpression(node)) {
      const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const pattern = new RegExp(
        '^' + escape(node.head.text) + node.templateSpans.map((span) => '[\\w-]+' + escape(span.literal.text)).join('') + '$'
      )
      const matches = eligible.filter((name) => pattern.test(name))
      if (!matches.length) throw new Error(file + ' 动态样式键缺少有限候选登记：' + node.getText(source))
      result.push(...matches)
    } else {
      const imported = ts.isPropertyAccessExpression(node) ? importedFallback(source, node) : undefined
      if (!imported) throw new Error(`${file} 不能静态确认背景映射：${node.getText(source)}`)
      result.push(imported)
    }
  }
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && helpers.includes(node.expression.text)) {
      if (node.expression.text === 'componentStyleToken') {
        const scope = node.arguments[2]
        if (![3, 4].includes(node.arguments.length) || !scope || !ts.isStringLiteralLike(scope) || !scopedNames[scope.text])
          throw new Error(file + ' 缺少已声明的样式消费范围')
        const before = result.length
        consume(node.arguments[1], scopedNames[scope.text])
        if (result.slice(before).some((name) => !scopedNames[scope.text].includes(name))) throw new Error(file + ' 样式消费范围与键不匹配')
      } else {
        if (node.arguments.length !== 2) throw new Error(file + ' 背景 helper 缺少令牌参数')
        consume(node.arguments[1])
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return result
}

/** 重新从 Schema/准入/实际 Sass 生成并逐文件比较，不写入模块。 */
function verifyGenerated(moduleRoot: string, root: string, preview = false, candidates: ThemeStyleCandidate[] = []) {
  const { outputs, compiledStyles } = prepareGeneratedAssetVerification(moduleRoot, root, preview, candidates, true)
  for (const [name, value] of Object.entries(outputs))
    assert.equal(read(path.join(moduleRoot, name)), value, moduleRoot + ' 生成资产或公开清单过期：' + name)
  return compiledStyles
}

/** 过渡期不能删掉旧背景的实际入口；SCSS 落点与未迁移 helper 分别核对。
 * 旧 AST 只用于发现尚未迁移背景被误删，不授予任何新 CSS 能力。
 */
function checkLegacyConsumers(mod: string, rows: BackgroundToken[], legacy: string[], compiled: { declared: string[] }[]) {
  const migrated = new Set(
    compiled.flatMap((result) =>
      result.declared.filter((key) => /^(background|background-color)$/.test(key.split('|')[2])).map((key) => key.split('|')[1])
    )
  )
  const pending = rows.filter((row) => legacy.includes(row.name) && !migrated.has(row.name))
  const owners = new Set(pending.map((row) => row.owner))
  const scopedNames: Record<string, string[]> = {}
  for (const row of rows) for (const use of row.consumers ?? []) (scopedNames[use.id] ??= []).push(row.name)
  const seen = new Set(
    [...owners].flatMap((owner) =>
      files(path.join(mod, 'components', owner))
        .filter((file) => /\.(ts|vue|uvue)$/.test(file))
        .flatMap((file) =>
          backgroundCalls(
            file,
            read(file),
            rows.map((row) => row.name),
            scopedNames,
            ['componentBackground']
          )
        )
    )
  )
  const missing = pending.filter((row) => !seen.has(row.name)).map((row) => row.name)
  assert.deepEqual(missing, [], '历史背景丢失实际 helper 或 SCSS 消费')
}

export function checkPreviewIdentity(production: Record<string, string>, preview: Record<string, string>) {
  const allowed = [
    'styles/generated/_theme-style.generated.scss',
    'styles/generated/theme-style.generated.ts',
    'styles/generated/theme-build.generated.json'
  ]
  for (const name of allowed) assert.ok(name in production && name in preview, '候选缺少生成开关：' + name)
  sameEntries({ ...preview, ...Object.fromEntries(allowed.map((name) => [name, production[name]])) }, production, '候选预览与生产源码不一致')
}

function readLocalBaseline(work: string) {
  const baselineDir = path.join(work, 'baseline')
  const baselineFile = path.join(work, 'baseline.json')
  assert.equal(fs.existsSync(baselineDir), fs.existsSync(baselineFile), '本地改造前快照不完整')
  let baseline: Pick<Runtime, 'resolveTheme'> | null = null
  if (fs.existsSync(baselineDir)) {
    const entries = JSON.parse(read(baselineFile))
    assert.equal(digest(entries), before.manifest, '本地快照清单不是改造前版本')
    sameEntries(manifest(baselineDir), entries, '改造前快照与摘要不一致')
    const snapshot = requireModule(path.join(baselineDir, 'styles/theme.ts')) as Runtime
    for (const mode of ['light', 'dark'] as const) assert.equal(digest(snapshot.resolveTheme(mode)), before[mode], '本地快照主题摘要不符：' + mode)
    baseline = { resolveTheme: (mode) => withClassicTabsDefaults(snapshot.resolveTheme(mode)) }
  }
  return baseline
}

export function checkRollout(root: string, includeRelease: boolean, candidateFile?: string, mode: 'repository' | 'local-evidence' = 'repository') {
  const x = path.join(root, 'uni-app-x')
  const work = path.join(x, 'unpackage/css-rollout')
  const mod = path.join(x, 'uni_modules/wot-ui-x')
  const previewDir = path.join(work, 'preview-module')
  const baseline = mode === 'local-evidence' ? readLocalBaseline(work) : null
  const directories = listComponentDirectories(path.join(mod, 'components'))
  assert.deepEqual(directories, expectedDirectories, '组件目录与当前组件台账不一致')
  const rows = readBackgroundTokens(path.join(mod, 'components'))
  const acceptance = JSON.parse(read(path.join(root, 'scripts/wot-ui-x/theme/css-token-acceptance.json'))) as Record<string, string[]>
  const accepted = readThemeStyleTable<ThemeStyleAcceptance>(
    JSON.parse(read(path.join(root, 'scripts/wot-ui-x/theme/theme-style-acceptance.json'))),
    rows,
    false
  ).entries
  // 只有主动复核才读取历史报告或比较验收时的源码摘要。发版始终使用仓库中的准入清单。
  if (mode === 'local-evidence') {
    const evidence = path.join(x, 'verification')
    checkThemeStyleEvidence(accepted, mod, evidence, rows)
    checkAcceptanceEvidence(evidence, acceptance)
    checkStylePropertyEvidence(
      evidence,
      acceptance,
      rows.filter((row) => !row.consumers)
    )
  }
  const compiledStyles = verifyGenerated(mod, root)
  const backgroundAccepted = sorted(Object.values(acceptance).flat())
  assert.deepEqual(backgroundAccepted, sorted(new Set(backgroundAccepted)), '重复批准')
  assert.equal(
    createHash('sha256').update(JSON.stringify(backgroundAccepted)).digest('hex'),
    before.legacyBackgrounds,
    '历史 51 背景入口被删除或扩大'
  )
  const analysed = analyseThemeSchema(JSON.parse(read(path.join(mod, 'styles/theme-schema.json'))), directories)
  checkLegacyConsumers(mod, rows, backgroundAccepted, compiledStyles)
  const productionManifest = manifest(mod)
  let candidates: ThemeStyleCandidate[] = []
  if (candidateFile) {
    candidates = readThemeStyleTable<ThemeStyleCandidate>(JSON.parse(read(candidateFile)), analysed.schema, true).entries
    checkPreviewIdentity(productionManifest, manifest(previewDir))
    verifyGenerated(previewDir, root, true, candidates)
  }
  for (const dir of candidateFile ? [mod, previewDir] : [mod]) {
    const generated = requireModule(path.join(dir, 'styles/generated/tokens.generated.ts'))
    assert.deepEqual(sorted(generated.backgroundCssTokenNames), backgroundAccepted, dir + ' 旧背景开关漂移')
    const schema = JSON.parse(read(path.join(dir, 'styles/theme-schema.json')))
    const componentNames = Object.keys(schema.tokens).filter((name) => schema.tokens[name].layer === 'component')
    const runtime = requireModule(path.join(dir, 'styles/theme.ts'))
    verifyRuntime(
      runtime,
      baseline,
      rows.map((row) => row.name),
      componentNames,
      generated.backgroundCssTokenNames
    )
    for (const mode of ['light', 'dark'] as const) {
      const tokens = runtime.resolveTheme(mode)
      for (const row of rows)
        for (const use of row.consumers ?? []) {
          assert.equal(runtime.componentStyleToken(tokens, row.name, use.id), tokens[row.name], use.id + ' 样式范围启用错误')
        }
    }
  }
  if (includeRelease)
    sameEntries(manifest(path.join(x, 'unpackage/release/uni_modules/wot-ui-x')), productionManifest, '独立发行制品与生产模块不一致')
  return {
    candidates: candidates.length,
    approvedScssUses: accepted.length,
    legacyBackgrounds: backgroundAccepted.length,
    verifiedRelease: includeRelease,
    checkedLocalEvidence: mode === 'local-evidence'
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const option = process.argv.indexOf('--css-candidates')
  if (option !== -1 && !process.argv[option + 1]) throw new Error('--css-candidates 需要 JSON 文件')
  console.log(
    checkRollout(
      path.resolve(__dirname, '../../..'),
      process.argv.includes('--release'),
      option === -1 ? undefined : path.resolve(process.argv[option + 1]),
      process.argv.includes('--evidence') ? 'local-evidence' : 'repository'
    )
  )
}

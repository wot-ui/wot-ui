import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { checkAcceptanceEvidence, checkStylePropertyEvidence } from './css-token-evidence'
import { resolveLegacyBackgrounds } from './component-css-tokens'
import { readCurrentStyleTokens } from './current-style-tokens'
import { compileThemeSchema, generatedThemeHeader, legacyThemeExpression } from './compile-theme-schema'
import { analyseThemeSchema, parseThemeSchema } from './theme-schema'
import { formatGeneratedTypescript, writeGeneratedAssets } from './write-generated-assets'
import { checkCompiledThemeStyles } from './compile-theme-style-consumption'
import {
  checkThemeStyleEvidence,
  compileThemeStyleAssets,
  themeStylePublicTable,
  readThemeStyleTable,
  type ThemeStyleAcceptance,
  type ThemeStyleCandidate
} from './theme-style-assets'

const root = path.resolve(__dirname, '../../..')
const hash = (content: string | Buffer) => crypto.createHash('sha256').update(content).digest('hex')

function readModuleSchema(moduleSource: string) {
  const schemaSource = fs.readFileSync(path.join(moduleSource, 'styles/theme-schema.json'), 'utf8')
  const directories = fs.readdirSync(path.join(moduleSource, 'components')).filter((name) => name.startsWith('wd-'))
  const analysed = analyseThemeSchema(parseThemeSchema(schemaSource), directories)
  return { schemaSource, directories, analysed }
}

/** 只读取 X 模块的自有输入及验收记录，不执行旧库导入。 */
export function prepareGeneratedAssets(
  moduleSource: string,
  projectRoot = root,
  preview = false,
  candidates: ThemeStyleCandidate[] = [],
  checkAllStyles = false
): Record<string, string> {
  return prepareGeneratedAssetVerification(moduleSource, projectRoot, preview, candidates, checkAllStyles).outputs
}

export function prepareGeneratedAssetVerification(
  moduleSource: string,
  projectRoot: string,
  preview: boolean,
  candidates: ThemeStyleCandidate[],
  checkAllStyles: boolean
) {
  if (!preview && candidates.length) throw new Error('SCSS 候选只能在隔离预览中启用')
  const { schemaSource, directories, analysed } = readModuleSchema(moduleSource)
  const { schema } = analysed
  const outputs = compileThemeSchema(schema, directories)
  const keys = Object.keys(schema.tokens).sort()
  const definitions = Object.fromEntries(keys.map((key) => [key, legacyThemeExpression(schema.tokens[key].value)]))
  const rows = readCurrentStyleTokens(moduleSource, schema, path.join(projectRoot, 'scripts/wot-ui-x/theme'), preview)
  const evidence = path.join(projectRoot, 'uni-app-x/verification')
  const acceptanceFile =
    preview && process.env.WOT_X_PREVIEW_ACCEPTANCE
      ? path.resolve(process.env.WOT_X_PREVIEW_ACCEPTANCE)
      : path.join(projectRoot, 'scripts/wot-ui-x/theme/theme-style-acceptance.json')
  const themeAcceptance = readThemeStyleTable<ThemeStyleAcceptance>(parseThemeSchema(fs.readFileSync(acceptanceFile, 'utf8')), rows, false)
  const themeCandidates = readThemeStyleTable<ThemeStyleCandidate>({ version: 1, entries: candidates }, schema, true)
  checkThemeStyleEvidence(themeAcceptance.entries, moduleSource, evidence, rows)
  Object.assign(outputs, compileThemeStyleAssets(analysed, rows, themeAcceptance.entries, themeCandidates.entries))
  const compiledStyles = checkCompiledThemeStyles(
    moduleSource,
    outputs,
    analysed,
    rows,
    themeAcceptance.entries,
    themeCandidates.entries,
    checkAllStyles
  )
  const acceptance: Record<string, string[]> = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'scripts/wot-ui-x/theme/css-token-acceptance.json'), 'utf8')
  )
  checkAcceptanceEvidence(evidence, acceptance)
  const { enabledNames, publicRows } = resolveLegacyBackgrounds(rows, Object.values(acceptance).flat())
  checkStylePropertyEvidence(
    evidence,
    acceptance,
    rows.filter((row) => !row.consumers)
  )
  // 候选只开启显式列出的新 SCSS 落点；过渡期旧背景入口保持现有生产范围。
  outputs['css-variables.md'] = themeStylePublicTable(rows, themeAcceptance.entries, publicRows)
  const modes = Object.fromEntries(
    (['light', 'dark'] as const).map((mode) => [
      mode,
      Object.fromEntries(
        keys
          .filter((key) => schema.tokens[key].modes?.[mode] !== undefined)
          .map((key) => [key, legacyThemeExpression(schema.tokens[key].modes![mode]!)])
      )
    ])
  )
  // 两个兼容导出共用同一份历史背景名单。
  outputs['styles/generated/tokens.generated.ts'] =
    generatedThemeHeader +
    [
      'export const tokenDefinitions = ' + JSON.stringify(definitions) + ' as const',
      'export const lightTokenDefinitions = ' + JSON.stringify(modes.light),
      'export const darkTokenDefinitions = ' + JSON.stringify(modes.dark),
      'export const componentCssTokenNames = ' + JSON.stringify(enabledNames) + ' as const',
      'export const backgroundCssTokenNames = componentCssTokenNames',
      'export type ComponentCssToken = ' + (rows.map((row) => JSON.stringify(row.name)).join(' | ') || 'never')
    ].join('\n\n') +
    '\n'
  const iconSource = fs.readFileSync(path.join(moduleSource, 'components/wd-icon/icon-codepoints.json'), 'utf8')
  const icons: Record<string, string> = JSON.parse(iconSource)
  if (
    Object.keys(icons).length < 100 ||
    Object.entries(icons).some(([key, value]) => !/^[a-z\d_-]+$/i.test(key) || typeof value !== 'string' || [...value].length !== 1)
  ) {
    throw new Error('X 本地图标映射无效')
  }
  outputs['components/wd-icon/icons.generated.ts'] =
    generatedThemeHeader + 'export const iconCodepoints: Record<string, string> = ' + JSON.stringify(icons) + '\n'
  const font = fs.readFileSync(path.join(moduleSource, 'static/wd-icons.ttf'))
  if (font.length < 4 || font.readUInt32BE(0) !== 0x00010000) throw new Error('X 本地字体不是 TrueType 文件')
  for (const [file, content] of Object.entries(outputs)) {
    if (file.endsWith('.ts')) outputs[file] = formatGeneratedTypescript(content)
  }
  // 最后提交校验清单；打包时重新计算，过期/候选或中断生成都不能发行。
  outputs['styles/generated/theme-build.generated.json'] =
    JSON.stringify(
      {
        version: 1,
        mode: preview ? 'theme-css-preview' : 'production',
        schemaSHA256: hash(schemaSource),
        iconSourceSHA256: hash(iconSource),
        fontSHA256: hash(font),
        files: Object.fromEntries(
          Object.entries(outputs)
            .sort(([a], [b]) => a.localeCompare(b, 'en'))
            .map(([file, content]) => [file, hash(content)])
        )
      },
      null,
      2
    ) + '\n'
  return { outputs, compiledStyles }
}

export function checkGeneratedAssets(moduleSource: string, projectRoot = root): void {
  writeGeneratedAssets(moduleSource, prepareGeneratedAssets(moduleSource, projectRoot, false, [], true), true)
}

function main() {
  const preview = process.argv.includes('--preview-css')
  const check = process.argv.includes('--check-theme-schema')
  if (preview && check) throw new Error('--preview-css 与 --check-theme-schema 不能组合')
  const option = process.argv.indexOf('--module-source')
  if (option !== -1 && ((!preview && !check) || !process.argv[option + 1])) throw new Error('--module-source 只用于候选或只读检查，必须指定路径')
  const moduleSource = option === -1 ? path.join(root, 'uni-app-x/uni_modules/wot-ui-x') : path.resolve(process.argv[option + 1])
  const candidateOption = process.argv.indexOf('--css-candidates')
  if ((preview && (candidateOption === -1 || !process.argv[candidateOption + 1])) || (!preview && candidateOption !== -1))
    throw new Error('--preview-css 必须同时提供 --css-candidates <JSON>；候选清单不能用于生产生成')
  const candidates = preview
    ? readThemeStyleTable<ThemeStyleCandidate>(
        parseThemeSchema(fs.readFileSync(path.resolve(process.argv[candidateOption + 1]), 'utf8')),
        readModuleSchema(moduleSource).analysed.schema,
        true
      ).entries
    : []
  const outputs = prepareGeneratedAssets(moduleSource, root, preview, candidates, check)
  if (preview) {
    const target = path.join(root, 'uni-app-x/unpackage/css-rollout/preview-module')
    if (target === moduleSource || moduleSource.startsWith(target + path.sep)) throw new Error('候选输出不得覆盖输入')
    // 所有校验与编译先完成，再建立独立候选副本；生产输入不会被改动。
    fs.rmSync(target, { recursive: true, force: true })
    fs.cpSync(moduleSource, target, { recursive: true })
    writeGeneratedAssets(target, outputs)
    console.log('已生成隔离 CSS 候选模块，不可发行：' + target)
  } else {
    const changed = writeGeneratedAssets(moduleSource, outputs, check)
    console.log(check ? 'X Schema 与自有生成资产一致' : `已由 X 自有输入生成资产，更新 ${changed} 个文件`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) main()

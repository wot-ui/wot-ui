import fs from 'node:fs'
import path from 'node:path'
import { analyseThemeSchema, parseThemeSchema } from './theme-schema'
import { themeStyleSourceDigest } from './theme-style-assets'

const root = path.resolve(__dirname, '../../..')
const moduleRoot = path.join(root, 'uni-app-x/uni_modules/wot-ui-x')
const evidenceRoot = path.join(root, 'uni-app-x/verification')
const acceptanceFile = path.join(root, 'scripts/wot-ui-x/theme/theme-style-acceptance.json')

function main() {
  const check = process.argv.includes('--check')
  const directories = fs.readdirSync(path.join(moduleRoot, 'components')).filter((name) => name.startsWith('wd-'))
  const { schema } = analyseThemeSchema(parseThemeSchema(fs.readFileSync(path.join(moduleRoot, 'styles/theme-schema.json'), 'utf8')), directories)
  const ownerOf = new Map(
    Object.entries(schema.tokens)
      .filter(([, token]) => token.layer === 'component')
      .map(([name, token]) => [name, token.owner!])
  )
  const acceptance = JSON.parse(fs.readFileSync(acceptanceFile, 'utf8')) as {
    version: 1
    entries: Array<{ token: string; report: string; sourceSHA256: string }>
  }
  const digests = new Map<string, string>()
  for (const owner of new Set(ownerOf.values())) digests.set(owner, themeStyleSourceDigest(moduleRoot, owner))
  const reports = new Map<string, Set<string>>()
  for (const entry of acceptance.entries) {
    const owner = ownerOf.get(entry.token)
    if (!owner) throw new Error('找不到准入 Token 的 owner：' + entry.token)
    entry.sourceSHA256 = digests.get(owner)!
    if (!reports.has(entry.report)) reports.set(entry.report, new Set())
    reports.get(entry.report)!.add(owner)
  }
  const changed: string[] = []
  for (const [relative, owners] of [...reports].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
    const file = path.resolve(evidenceRoot, relative)
    if (!file.startsWith(evidenceRoot + path.sep)) throw new Error('报告越出证据目录：' + relative)
    const report = JSON.parse(fs.readFileSync(file, 'utf8')) as { sourceDigests?: Record<string, string> }
    if (!report.sourceDigests || typeof report.sourceDigests !== 'object') throw new Error('报告缺少 sourceDigests：' + relative)
    for (const owner of owners) {
      if (!digests.has(owner)) throw new Error('找不到 owner 摘要：' + owner)
      report.sourceDigests[owner] = digests.get(owner)!
    }
    const content = JSON.stringify(report, null, 2) + '\n'
    if (fs.readFileSync(file, 'utf8') !== content) {
      changed.push(relative)
      if (!check) fs.writeFileSync(file, content)
    }
  }
  const nextAcceptance = JSON.stringify(acceptance, null, 2) + '\n'
  if (fs.readFileSync(acceptanceFile, 'utf8') !== nextAcceptance) {
    changed.push('scripts/wot-ui-x/theme/theme-style-acceptance.json')
    if (!check) fs.writeFileSync(acceptanceFile, nextAcceptance)
  }
  if (check && changed.length) throw new Error('主题验收源摘要过期：' + changed.join('、'))
  console.log(check ? '主题验收源摘要一致' : `已机械重绑定 ${changed.length} 个文件`)
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}

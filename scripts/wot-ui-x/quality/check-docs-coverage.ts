import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  catalogSlugs,
  childComponents,
  expectedDirectories,
  expectedPublicComponents,
  internalComponents,
  listComponentDirectories
} from './component-inventory'
import { checkVersionBadgeParity, checkVersionBadgeRange } from './version-badges'

const repoRoot = resolve(fileURLToPath(new URL('../../..', import.meta.url)))
const classicDocsRoot = join(repoRoot, 'docs/component')
const xDocsRoot = join(repoRoot, 'docs/x/component')
const englishXDocsRoot = join(repoRoot, 'docs/en-US/x/component')
const componentsRoot = join(repoRoot, 'uni-app-x/uni_modules/wot-ui-x/components')
const docsDemoRoot = join(repoRoot, 'uni-app-x/docs-demo')
const supportMatrixPath = join(repoRoot, 'uni-app-x/support-matrix.json')
const xPackagePath = join(repoRoot, 'uni-app-x/uni_modules/wot-ui-x/package.json')
const xPackageVersion: string = JSON.parse(readFileSync(xPackagePath, 'utf8')).version
const pagesPath = join(docsDemoRoot, 'pages.json')

const supplementalDemoRoutes = [
  'pages/signature/landscape',
  'pages/form/demo1',
  'pages/form/demo2',
  'pages/form/demo3',
  'pages/form/demo4',
  'pages/form/demo5',
  'pages/sidebar/demo1',
  'pages/sidebar/demo2',
  'pages/sidebar/demo3',
  'pages/table/basic',
  'pages/table/fixed-column',
  'pages/table/fixed-right',
  'pages/table/index-column',
  'pages/table/custom-column',
  'pages/table/merge-cells',
  'pages/table/merge-custom-column',
  'pages/table/fixed-column-merge',
  'pages/table/fixed-header-merge',
  'pages/table/virtual',
  'pages/table/virtual-custom-column',
  'pages/table/no-border',
  'pages/table/no-stripe',
  'pages/table/no-header',
  'pages/table/empty-state',
  'pages/table/pagination',
  'pages/calendar-view/single-date',
  'pages/calendar-view/multiple-dates',
  'pages/calendar-view/date-range',
  'pages/calendar-view/datetime',
  'pages/calendar-view/datetime-range',
  'pages/calendar-view/allow-same-day',
  'pages/calendar-view/switch-mode',
  'pages/calendar-view/custom-date',
  'pages/calendar-view/first-day-of-week',
  'pages/calendar-view/max-range'
]
const forbiddenBodyText = ['当前平台为', '切换到另一版', '单独打开 X 版 Demo']
const forbiddenEnglishBodyText = ['current platform is', 'switch to another version', 'open the X demo separately']
const invalidButtonPlainAttribute = /<wd-button\b(?:(?!>).)*?\splain(?=\s|\/?>)/s
const cjkText = /[\u3400-\u9fff]/
const requiredXGuideSlugs = [
  'introduction',
  'quick-use',
  'common-problems',
  'design',
  'custom-theme',
  'dark-mode',
  'custom-style',
  'locale',
  'migration'
]

function listMarkdownSlugs(path: string) {
  return readdirSync(path)
    .filter((file) => file.endsWith('.md'))
    .map((file) => basename(file, '.md'))
    .sort()
}

function readFrontmatter(content: string) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  return match?.[1] ?? ''
}

function difference(actual: string[], expected: string[]) {
  const expectedSet = new Set(expected)
  return actual.filter((item) => !expectedSet.has(item))
}

const failures: string[] = []
const classicSlugs = listMarkdownSlugs(classicDocsRoot)
  .filter((slug) => !slug.startsWith('use-'))
  .sort()
const xSlugs = listMarkdownSlugs(xDocsRoot)
const englishXSlugs = existsSync(englishXDocsRoot) ? listMarkdownSlugs(englishXDocsRoot) : []

for (const slug of requiredXGuideSlugs) {
  const chinesePath = join(repoRoot, 'docs/x/guide', `${slug}.md`)
  const englishPath = join(repoRoot, 'docs/en-US/x/guide', `${slug}.md`)
  if (!existsSync(chinesePath)) failures.push(`X 指南缺失: docs/x/guide/${slug}.md`)
  if (!existsSync(englishPath)) failures.push(`英文 X 指南缺失: docs/en-US/x/guide/${slug}.md`)
  if (existsSync(englishPath) && cjkText.test(readFileSync(englishPath, 'utf8'))) {
    failures.push(`${slug}: 英文 X 指南不应包含中文正文`)
  }
}
const actualDirectories = listComponentDirectories(componentsRoot)
const matrixComponents = (
  JSON.parse(readFileSync(supportMatrixPath, 'utf8')) as {
    components: Array<{ component: string }>
  }
).components.map((entry) => entry.component)
const pagesJson = readFileSync(pagesPath, 'utf8')
const demoRoutes = (
  JSON.parse(pagesJson) as {
    pages: Array<{ path: string }>
  }
).pages.map((page) => page.path)
const expectedDemoRoutes = [...catalogSlugs.map((slug) => `pages/${slug}/index`), ...supplementalDemoRoutes]
for (const route of supplementalDemoRoutes) {
  if (!existsSync(join(docsDemoRoot, `${route}.uvue`))) failures.push(`公开 Demo 路由缺少页面: ${route}`)
}

for (const [label, actual, expected] of [['公开 Demo 路由', demoRoutes.sort(), expectedDemoRoutes.sort()]] as const) {
  const missing = difference(expected, actual)
  const extra = difference(actual, expected)
  if (missing.length) failures.push(`${label} 缺少: ${missing.join(', ')}`)
  if (extra.length) failures.push(`${label} 多出: ${extra.join(', ')}`)
}

for (const [label, actual, expected] of [
  ['经典文档页与侧栏', classicSlugs, catalogSlugs],
  ['组件台账与 support-matrix', expectedPublicComponents, matrixComponents.sort()],
  ['组件台账与实际目录', expectedDirectories, actualDirectories]
] as const) {
  const missing = difference(expected, actual)
  const extra = difference(actual, expected)
  if (missing.length) failures.push(`${label} 缺少: ${missing.join(', ')}`)
  if (extra.length) failures.push(`${label} 多出: ${extra.join(', ')}`)
}

for (const slug of catalogSlugs) {
  const docPath = join(xDocsRoot, `${slug}.md`)
  const demoPath = join(docsDemoRoot, 'pages', slug, 'index.uvue')
  const expectedDemoUrl = `/x/demo/index.html#/pages/${slug}/index`

  if (!existsSync(docPath)) {
    failures.push(`${slug}: 缺少 X 中文文档`)
    continue
  }
  if (!existsSync(demoPath)) {
    failures.push(`${slug}: 缺少 docs-demo 公开页面`)
    continue
  }

  const content = readFileSync(docPath, 'utf8')
  const demoContent = readFileSync(demoPath, 'utf8')
  const frontmatter = readFrontmatter(content)
  failures.push(...checkVersionBadgeRange(slug, content, xPackageVersion))
  if (!frontmatter.includes(`demoUrl: ${expectedDemoUrl}`)) {
    failures.push(`${slug}: frontmatter demoUrl 应指向 ${expectedDemoUrl}`)
  }
  if (/<iframe\b/i.test(content)) failures.push(`${slug}: 正文不得直接嵌入 iframe`)
  for (const text of forbiddenBodyText) {
    if (content.includes(text)) failures.push(`${slug}: 正文包含禁用文案“${text}”`)
  }
  if (!/^#{2,3} .*(?:Attributes|Events|Slots|Methods|Props|API)/m.test(content)) {
    failures.push(`${slug}: 未发现公开 API 章节`)
  }
  for (const child of childComponents[slug] ?? []) {
    if (!content.includes(child)) failures.push(`${slug}: 合页文档缺少 ${child} 的公开 API 说明`)
  }

  // The build copies docs-demo/pages to the X project root. From
  // pages/<slug>/index.uvue the source modules are therefore two levels up.
  if (/(?:from\s+['"]|import\s*\(\s*['"])(?:\.\.\/){3,}uni_modules\//.test(demoContent)) {
    failures.push(`${slug}: 公开 Demo 的 uni_modules import 必须使用 ../../uni_modules`)
  }
  if (/<iframe\b/i.test(demoContent)) failures.push(`${slug}: 公开 Demo 不得嵌入 iframe`)
  if (invalidButtonPlainAttribute.test(content) || invalidButtonPlainAttribute.test(demoContent)) {
    failures.push(`${slug}: Button 的镂空样式必须使用 variant="plain"`)
  }
}

for (const slug of catalogSlugs) {
  const docPath = join(englishXDocsRoot, `${slug}.md`)
  const expectedDemoUrl = `/x/demo/index.html#/pages/${slug}/index`

  if (!existsSync(docPath)) {
    failures.push(`${slug}: 缺少英文 X 文档`)
    continue
  }

  const content = readFileSync(docPath, 'utf8')
  const frontmatter = readFrontmatter(content)
  if (!frontmatter.includes(`demoUrl: ${expectedDemoUrl}`)) {
    failures.push(`${slug}: 英文 X 文档 demoUrl 应指向 ${expectedDemoUrl}`)
  }
  if (/<iframe\b/i.test(content)) failures.push(`${slug}: 英文 X 文档不得直接嵌入 iframe`)
  for (const text of forbiddenEnglishBodyText) {
    if (content.toLowerCase().includes(text)) {
      failures.push(`${slug}: 英文 X 文档包含禁用文案“${text}”`)
    }
  }
  if (!/^#{2,3} .*(?:Attributes|Events|Slots|Methods|Props|API)/m.test(content)) {
    failures.push(`${slug}: 英文 X 文档未发现公开 API 章节`)
  }
  for (const child of childComponents[slug] ?? []) {
    if (!content.includes(child)) failures.push(`${slug}: 英文 X 文档缺少 ${child} 的公开 API 说明`)
  }
  if (invalidButtonPlainAttribute.test(content)) {
    failures.push(`${slug}: 英文 X 文档的 Button 镂空样式必须使用 variant="plain"`)
  }
  if (cjkText.test(content)) {
    failures.push(`${slug}: 英文 X 文档不应包含中文正文`)
  }
  const zhDocPath = join(xDocsRoot, `${slug}.md`)
  if (existsSync(zhDocPath)) {
    failures.push(...checkVersionBadgeParity(slug, readFileSync(zhDocPath, 'utf8'), content))
  }
}

console.log(`经典侧栏文档: ${catalogSlugs.length}`)
console.log(`X 中文文档: ${xSlugs.length}`)
console.log(`X 英文文档: ${englishXSlugs.length}`)
console.log(`公开组件: ${expectedPublicComponents.length}`)
console.log(`合页子组件: ${Object.values(childComponents).flat().length}`)
console.log(`内部实现: ${Object.keys(internalComponents).length}`)

if (failures.length) {
  console.error(`\n发现 ${failures.length} 个问题:`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exitCode = 1
}

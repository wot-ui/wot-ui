/** 从真实编译消费标记生成隔离预览候选，不修改生产准入。 */
import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'vue/compiler-sfc'
import { analyseThemeSchema, parseThemeSchema } from './theme-schema'
import {
  readThemeStyleTable,
  themeStyleUseKey,
  type ThemeStyleAcceptance,
  type ThemeStyleCandidate,
  type ThemeStyleTarget
} from './theme-style-assets'

interface RuntimeUse {
  owner: string
  key: string
  consumer: string
  token: string
  property: string
  selector: string
  stylesheet?: string
}

function option(name: string) {
  const index = process.argv.indexOf(name)
  if (index === -1 || !process.argv[index + 1]) throw new Error('缺少参数 ' + name)
  return process.argv[index + 1]
}

const root = path.resolve(__dirname, '../../..')
const moduleSource = path.resolve(option('--module-source'))
const usesFile = path.resolve(option('--runtime-uses'))
const output = path.resolve(option('--output'))
const owners = option('--owners')
  .split(',')
  .map((owner) => owner.trim())
  .filter(Boolean)
const templateOption = process.argv.indexOf('--templates')
const templates = templateOption === -1 ? {} : JSON.parse(fs.readFileSync(path.resolve(process.argv[templateOption + 1]), 'utf8'))
const nodeOption = process.argv.indexOf('--nodes')
const nodeOverrides = nodeOption === -1 ? {} : JSON.parse(fs.readFileSync(path.resolve(process.argv[nodeOption + 1]), 'utf8'))
const stateOption = process.argv.indexOf('--states')
const stateOverrides = stateOption === -1 ? {} : JSON.parse(fs.readFileSync(option('--states'), 'utf8'))
const viaOption = process.argv.indexOf('--via')
const viaOverrides = viaOption === -1 ? {} : JSON.parse(fs.readFileSync(path.resolve(process.argv[viaOption + 1]), 'utf8'))
const componentOption = process.argv.indexOf('--components')
const componentOverrides = componentOption === -1 ? {} : JSON.parse(fs.readFileSync(path.resolve(process.argv[componentOption + 1]), 'utf8'))
const targets: ThemeStyleTarget[] = ['web-vdom', 'ios-vapor', 'android-vapor']
const { schema } = analyseThemeSchema(
  parseThemeSchema(fs.readFileSync(path.join(moduleSource, 'styles/theme-schema.json'), 'utf8')),
  fs.readdirSync(path.join(moduleSource, 'components')).filter((name) => name.startsWith('wd-'))
)
const accepted = readThemeStyleTable<ThemeStyleAcceptance>(
  parseThemeSchema(fs.readFileSync(path.join(root, 'scripts/wot-ui-x/theme/theme-style-acceptance.json'), 'utf8')),
  schema,
  false
).entries
const uses = JSON.parse(fs.readFileSync(usesFile, 'utf8')) as RuntimeUse[]
const ownerSet = new Set(owners)
if (!owners.length || ownerSet.size !== owners.length) throw new Error('owners 必须非空且不重复')
const nodeTypes = ['view', 'text', 'input', 'textarea', 'image', 'loading', 'scroll-view', 'button']
type TemplateNodes = NonNullable<NonNullable<ReturnType<typeof parse>['descriptor']['template']>['ast']>['children']
function nodeFromTemplate(use: RuntimeUse, template?: string) {
  const filename = path.join(moduleSource, 'components', use.owner, template ?? `${use.owner}.vue`)
  const { descriptor, errors } = parse(fs.readFileSync(filename, 'utf8'), { filename })
  if (errors.length) throw new Error(`无法解析真实模板：${filename}`)
  const matches = new Set<string>()
  function visit(nodes: TemplateNodes) {
    for (const node of nodes) {
      if (node.type !== 1) continue
      if (node.props.some((prop) => prop.type === 6 && prop.name === 'class' && prop.value?.content.split(/\s+/).includes(use.selector.slice(1))))
        matches.add(node.tag)
      visit(node.children)
    }
  }
  visit(descriptor.template?.ast?.children ?? [])
  if (matches.size !== 1) return undefined
  const node = [...matches][0]
  return nodeTypes.includes(node) ? (node as ThemeStyleCandidate['node']) : undefined
}
function templateFromStylesheet(use: RuntimeUse) {
  if (!use.stylesheet) return undefined
  const ownerRoot = path.join(moduleSource, 'components', use.owner)
  const stylesheet = path.resolve(moduleSource, use.stylesheet)
  const relative = path.relative(ownerRoot, stylesheet).split(path.sep).join('/')
  if (relative === 'index.scss') return undefined
  const match = /^(.+)\/index\.scss$/.exec(relative)
  if (!match) throw new Error(`无法从样式路径推断内部模板：${relative}`)
  const folder = path.posix.basename(match[1])
  const template = `${match[1]}/${folder}.vue`
  if (!fs.existsSync(path.join(ownerRoot, template))) throw new Error(`内部模板不存在：${use.owner}/${template}`)
  return template
}

const entries: ThemeStyleCandidate[] = []
const seen = new Set<string>()
for (const use of uses) {
  if (!ownerSet.has(use.owner)) continue
  const token = schema.tokens[use.token]
  if (!token || token.layer !== 'component' || token.owner !== use.owner) throw new Error(`Token 不存在或 owner 与 Schema 不一致：${use.key}`)
  if (use.selector !== '.' + token.owner && !use.selector.startsWith('.' + token.owner + '__') && !use.selector.startsWith('.' + token.owner + '--'))
    throw new Error(`消费选择器不属于 Token owner：${use.key}`)
  const template =
    templates[`${use.owner}|${use.consumer}|${use.selector}`] ?? templates[`${use.owner}|${use.consumer}`] ?? templateFromStylesheet(use)
  const matches = accepted.filter((entry) => themeStyleUseKey(entry) === themeStyleUseKey(use) && entry.template === template)
  const metadata = matches.map(({ target: _target, report: _report, sourceSHA256: _sourceSHA256, ...entry }) => entry)
  const signatures = new Set(metadata.map((entry) => JSON.stringify([entry.node, entry.state, entry.via, entry.component, entry.outputs])))
  if (signatures.size > 1) throw new Error(`既有准入元数据有歧义：${use.key}`)
  const existing = metadata[0]
  const metadataKey = `${themeStyleUseKey(use)}|${template ?? ''}`
  const override = (values: Record<string, string>) =>
    values[metadataKey] ??
    values[themeStyleUseKey(use)] ??
    values[`${use.owner}|${use.consumer}|${use.selector}`] ??
    values[`${use.owner}|${use.consumer}`]
  const node = override(nodeOverrides) ?? existing?.node ?? nodeFromTemplate(use, template)
  if (!node || !nodeTypes.includes(node)) throw new Error(`consumer 缺少真实节点映射：${use.owner}|${use.consumer}`)
  const state = override(stateOverrides) ?? existing?.state
  if (typeof state !== 'string' || !state.trim()) throw new Error(`缺少显式状态，请通过 --states 提供：${metadataKey}`)
  const entry: ThemeStyleCandidate = {
    ...existing,
    token: use.token,
    consumer: use.consumer,
    property: use.property,
    selector: use.selector,
    node: node as ThemeStyleCandidate['node'],
    state,
    targets
  }
  const via = viaOverrides[`${use.owner}|${use.consumer}`]
  if (via) entry.via = via
  const component = componentOverrides[`${use.owner}|${use.consumer}`]
  if (component) {
    entry.via = 'component-root'
    entry.component = component
  }
  if (template) entry.template = template
  const key = themeStyleUseKey(entry)
  if (seen.has(key)) throw new Error(`重复候选：${key}`)
  seen.add(key)
  entries.push(entry)
}

if (!entries.length) throw new Error('没有匹配的真实消费')
readThemeStyleTable<ThemeStyleCandidate>({ version: 1, entries }, schema, true)
entries.sort((a, b) => themeStyleUseKey(a).localeCompare(themeStyleUseKey(b), 'en'))
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, JSON.stringify({ version: 1, entries }, null, 2) + '\n')
console.log(JSON.stringify({ owners, uses: uses.length, candidates: entries.length, output }))

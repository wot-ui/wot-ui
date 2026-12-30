import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { compileString } from 'sass'
import type { ComponentStyleToken } from './component-css-tokens'
import { compileThemeVariables, themeVariablesUrl, useInMemoryThemeVariables } from './compile-theme-schema'
import { compileThemeStyleAssets, readThemeStyleTable, themeStyleUseKey, type ThemeStyleAcceptance } from './theme-style-assets'
import { analyseThemeSchema, parseThemeSchema } from './theme-schema'
import { formatGeneratedTypescript, writeGeneratedAssets } from './write-generated-assets'
import type { ThemeContract } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-contract'

const root = path.resolve(__dirname, '../../..')
const generatedHeader = '// 由 pnpm build:x-roles 从 Schema、theme.contract.ts 与真实 SCSS 生成，勿手改。\n'
const roleMapImport = "import { decodeThemeRoles } from '../../styles/theme-role-core'\n\n" // eslint-disable-line quotes, prettier/prettier
const hash = (value: string | Buffer) => crypto.createHash('sha256').update(value).digest('hex')
const requireModule = createRequire(__filename)
const requireBuild = createRequire(requireModule.resolve('vite'))
const postcss = requireBuild('postcss') as { parse(source: string): unknown }

interface RoleDefinition {
  owner: string
  role: string
  token: string
  property: string
  consumer: string
  consumerDefault?: boolean
  concreteOnly?: true
}

interface RoleMarker extends RoleDefinition {
  selector: string
}

interface RoleUse extends RoleDefinition {
  selector: string
  template?: string
  targets: string[]
  legacyBackground?: boolean
  unaccepted?: boolean
}

export interface RoleReference {
  owner: string
  role: string
  property?: string
  file: string
  line: number
}

export interface StableRoleUse {
  property: string
  consumer: string
}

const propertySuffixes: Array<[string, string]> = [
  ['background-color', 'background-color'],
  ['font-size', 'font-size'],
  ['line-height', 'line-height'],
  ['font-weight', 'font-weight'],
  ['border-radius', 'border-radius'],
  ['border-color', 'border-color'],
  ['margin-bottom', 'margin-bottom'],
  ['margin-right', 'margin-right'],
  ['margin-left', 'margin-left'],
  ['margin-top', 'margin-top'],
  ['padding-bottom', 'padding-bottom'],
  ['padding-right', 'padding-right'],
  ['padding-left', 'padding-left'],
  ['padding-top', 'padding-top'],
  ['box-shadow', 'box-shadow'],
  ['transition', 'transition'],
  ['bg', 'background-color'],
  ['color', 'color'],
  ['radius', 'border-radius'],
  ['shadow', 'box-shadow'],
  ['padding', 'padding'],
  ['margin', 'margin'],
  ['height', 'height'],
  ['width', 'width'],
  ['opacity', 'opacity'],
  ['weight', 'font-weight'],
  ['border', 'border-color'],
  ['z-index', 'z-index']
]
propertySuffixes.sort((left, right) => right[0].length - left[0].length)

const propertyFor = (role: string) =>
  propertySuffixes.find(([suffix]) => role.endsWith(suffix))?.[1] ??
  (role.startsWith('color-') ? 'color' : role.startsWith('radius-') ? 'border-radius' : undefined)
const unique = <T>(values: T[]) => [...new Set(values)]
function fail(message: string): never {
  throw new Error('主题 role：' + message)
}
const componentName = (owner: string) => owner.slice(3).replace(/-([a-z\d])/g, (_, char: string) => char.toUpperCase())

async function loadContract(file: string): Promise<ThemeContract | undefined> {
  if (!fs.existsSync(file)) return undefined
  const module = (await import(pathToFileURL(file).href + '?t=' + fs.statSync(file).mtimeMs)) as { default?: ThemeContract }
  if (!module.default || !module.default.roles || typeof module.default.roles !== 'object') fail('契约缺少 default.roles：' + file)
  return module.default
}

function scssFiles(directory: string): string[] {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const file = path.join(directory, entry.name)
      if (entry.isDirectory()) return scssFiles(file)
      return entry.isFile() && entry.name.endsWith('.scss') ? [file] : []
    })
    .sort()
}

export function collectRoleReferences(moduleRoot: string, owner: string): RoleReference[] {
  const directory = path.join(moduleRoot, 'components', owner)
  const references = new Map<string, RoleReference>()
  const pattern = /@include\s+theme-use\(\s*(?:([a-zA-Z-]+)\s*,\s*)?(['"])([a-z0-9-]+)\2\s*\)/g
  for (const file of scssFiles(directory)) {
    const source = fs.readFileSync(file, 'utf8')
    for (const match of source.matchAll(pattern)) {
      const property = match[1]
      const role = match[3]
      const line = source.slice(0, match.index).split('\n').length
      const previous = references.get(role)
      if (previous && previous.property !== property) {
        fail(
          `${owner}.${role} 在 ${path.relative(moduleRoot, previous.file)}:${previous.line} 与 ` +
            `${path.relative(moduleRoot, file)}:${line} 使用了不同 property`
        )
      }
      if (!previous) references.set(role, { owner, role, ...(property ? { property } : {}), file, line })
    }
  }
  return [...references.values()].sort((a, b) => a.role.localeCompare(b.role, 'en'))
}

export function addRoleDefinition(roles: Map<string, RoleDefinition>, definition: RoleDefinition) {
  if (roles.has(definition.role)) fail(`${definition.owner} 重复 role：${definition.role}`)
  roles.set(definition.role, definition)
}

export function resolveRoleReference(input: {
  reference: RoleReference
  ownerKey: string
  token: string
  tokenOwner: string | undefined
  contract?: { token: string; property: string; consumer: string }
  stableUses: StableRoleUse[]
}): RoleDefinition {
  const { reference, ownerKey, token, tokenOwner, contract, stableUses } = input
  const location = `${reference.file}:${reference.line}`
  if (tokenOwner !== reference.owner)
    fail(`${reference.owner}.${reference.role} Token 归属错误：${token} 属于 ${tokenOwner ?? '不存在'}，位置 ${location}`)
  if (contract) {
    if (reference.property && reference.property !== contract.property)
      fail(`${reference.owner}.${reference.role} 显式 property ${reference.property} 与契约 ${contract.property} 冲突，位置 ${location}`)
    return { owner: reference.owner, role: reference.role, token: contract.token, property: contract.property, consumer: contract.consumer }
  }
  const stableProperties = unique(stableUses.map((use) => use.property))
  const stableConsumers = unique(stableUses.map((use) => use.consumer))
  const canonical = propertyFor(reference.role)
  let property = reference.property
  if (property) {
    if (canonical && property !== canonical)
      fail(`${reference.owner}.${reference.role} property ${property} 与受控后缀 ${canonical} 冲突，位置 ${location}`)
    if (stableProperties.length && !stableProperties.includes(property))
      fail(`${reference.owner}.${reference.role} property ${property} 与稳定消费 ${stableProperties.join('、')} 冲突，位置 ${location}`)
  } else if (stableProperties.length === 1) {
    if (canonical && stableProperties[0] !== canonical)
      fail(`${reference.owner}.${reference.role} 稳定 property ${stableProperties[0]} 与受控后缀 ${canonical} 冲突，` + `位置 ${location}`)
    property = stableProperties[0]
  } else if (stableProperties.length > 1) {
    fail(
      `${reference.owner}.${reference.role} 存在多个稳定 property（${stableProperties.join('、')}），` +
        `必须显式 property 或 theme.contract.ts，位置 ${location}`
    )
  } else {
    property = canonical
  }
  if (!property) fail(`${reference.owner}.${reference.role} 无法唯一推导 property，必须显式 property 或 theme.contract.ts，位置 ${location}`)
  if (stableConsumers.length > 1)
    fail(
      `${reference.owner}.${reference.role} 存在多个稳定 consumer（${stableConsumers.join('、')}），` +
        `必须在 theme.contract.ts 中声明，位置 ${location}`
    )
  return {
    owner: reference.owner,
    role: reference.role,
    token,
    property,
    consumer: stableConsumers[0] ?? `${ownerKey}.root`,
    ...(stableConsumers[0] ? {} : { consumerDefault: true })
  }
}

export function stableUsesForToken(token: string, acceptance: ThemeStyleAcceptance[], row: ComponentStyleToken | undefined): StableRoleUse[] {
  return [
    ...acceptance.filter((entry) => entry.token === token).map((entry) => ({ property: entry.property, consumer: entry.consumer })),
    ...(row?.consumers ?? []).flatMap((consumer) => consumer.properties.map((property) => ({ property, consumer: consumer.id })))
  ]
}

export function validateRoleMarkers(owner: string, definitions: RoleDefinition[], markers: RoleMarker[]) {
  const selectors = new Map<string, string>()
  for (const definition of definitions) {
    const found = markers.filter((marker) => marker.role === definition.role)
    if (!found.length) fail(`${owner}.${definition.role} 没有真实 SCSS 消费`)
    const signature = [definition.token, definition.property, definition.consumer].join('|')
    if (found.some((marker) => [marker.token, marker.property, marker.consumer].join('|') !== signature))
      fail(`${owner}.${definition.role} 的 SCSS 消费与生成定义不一致`)
    const roleSelectors = unique(found.map((marker) => marker.selector))
    if (roleSelectors.length !== 1) fail(`${owner}.${definition.role} 必须绑定唯一 selector：${roleSelectors.join(',')}`)
    const selector = roleSelectors[0]
    if (definition.consumerDefault && selector !== `.${owner}`)
      fail(`${owner}.${definition.role} 的默认 consumer 为 ${definition.consumer}，但 selector 为 ${selector}；请声明 theme.contract.ts`)
    selectors.set(definition.role, selector)
  }
  return selectors
}

export function linkRoleUse(input: {
  owner: string
  definition: RoleDefinition
  selector: string
  acceptance: ThemeStyleAcceptance[]
  legacyBackgrounds: Set<string>
  preview: boolean
}): RoleUse {
  const { owner, definition, selector, acceptance, legacyBackgrounds, preview } = input
  const matching = acceptance.filter(
    (entry) =>
      entry.token === definition.token &&
      entry.consumer === definition.consumer &&
      entry.property === definition.property &&
      entry.selector === selector
  )
  const legacyBackground = !matching.length && legacyBackgrounds.has(definition.token)
  if (definition.concreteOnly && matching.length) fail(`${owner}.${definition.role} 仅具体值契约不能包含 CSS 准入：${selector}`)
  if (!matching.length && !legacyBackground && !definition.concreteOnly && !preview) fail(`${owner}.${definition.role} 缺少准入证据：${selector}`)
  const templates = unique(matching.map((entry) => entry.template).filter((value): value is string => !!value))
  if (templates.length > 1) fail(`${owner}.${definition.role} 的准入模板不一致`)
  return {
    ...definition,
    selector,
    ...(templates[0] ? { template: templates[0] } : {}),
    targets: unique(matching.map((entry) => entry.target)).sort(),
    ...(legacyBackground ? { legacyBackground: true } : {}),
    ...(!matching.length && !legacyBackground ? { unaccepted: true } : {})
  }
}

export function checkAcceptanceRoleCoverage(acceptance: ThemeStyleAcceptance[], uses: RoleUse[]) {
  const indexed = new Map(uses.map((use) => [themeStyleUseKey(use), use]))
  for (const entry of acceptance) {
    const role = indexed.get(themeStyleUseKey(entry))
    if (!role || role.template !== entry.template || !role.targets.includes(entry.target))
      fail('准入缺少对应真实 role：' + entry.target + '|' + themeStyleUseKey(entry))
  }
}

function compileMarkers(moduleRoot: string, owner: string, roleSass: string, styleData: string, variables: string): RoleMarker[] {
  const directory = path.join(moduleRoot, 'components', owner)
  const mixin = fs.readFileSync(path.join(moduleRoot, 'styles/_theme-role.scss'), 'utf8')
  const markers: RoleMarker[] = []
  for (const file of scssFiles(directory)) {
    const original = fs.readFileSync(file, 'utf8')
    if (!original.includes('@include theme-use')) continue
    const source = useInMemoryThemeVariables(original).replace(/(@use\s*['"])[^'"]*\btheme-role(['"])/g, '$1wot:theme-role$2')
    const css = compileString(source, {
      url: new URL(pathToFileURL(file).href),
      importers: [
        {
          canonicalize(url) {
            if (url === themeVariablesUrl) return new URL(url)
            if (url === 'wot:theme-role' || url === 'wot:theme-role.generated' || url === 'wot:theme-style.generated') return new URL(url)
            if (/\/styles\/theme-role$/.test(url)) return new URL('wot:theme-role')
            if (/theme-role\.generated$/.test(url)) return new URL('wot:theme-role.generated')
            if (/theme-style\.generated$/.test(url)) return new URL('wot:theme-style.generated')
            return null
          },
          load(url) {
            if (url.href === themeVariablesUrl) return { contents: variables, syntax: 'scss' }
            if (url.href === 'wot:theme-role')
              return {
                contents: mixin
                  .replace('./generated/theme-role.generated', 'wot:theme-role.generated')
                  .replace('./generated/theme-style.generated', 'wot:theme-style.generated'),
                syntax: 'scss'
              }
            if (url.href === 'wot:theme-role.generated') return { contents: roleSass, syntax: 'scss' }
            if (url.href === 'wot:theme-style.generated') return { contents: styleData, syntax: 'scss' }
            return null
          }
        }
      ]
    }).css
    postcss.parse(css)
    markers.push(
      ...[...css.matchAll(/\/\*!?\s*wot-theme-role\s+([^*]+?)\s*\*\//g)].map((match) => {
        const [ownerName, role, consumer, token, property, selector, ...extra] = match[1].split('|')
        if (extra.length || !ownerName || !role || !consumer || !token || !property || !selector) fail('无效 role 标记：' + match[1])
        if (ownerName !== owner) fail(`role 标记 owner 不匹配：${ownerName} / ${owner}`)
        return { owner, role, token, property, consumer, selector }
      })
    )
  }
  return markers
}

function roleSass(definitions: RoleDefinition[]) {
  const entries = definitions
    .slice()
    .sort((a, b) => (a.owner + '|' + a.role).localeCompare(b.owner + '|' + b.role, 'en'))
    .map(
      (role) =>
        `  ${JSON.stringify(role.owner + '|' + role.role)}: (token: ${JSON.stringify(role.token)}, consumer: ${JSON.stringify(
          role.consumer
        )}, property: ${JSON.stringify(role.property)})`
    )
  return generatedHeader + '$theme-roles: (\n' + entries.join(',\n') + '\n);\n'
}

function facade(owner: string, uses: RoleUse[]) {
  const tokenPrefix = owner.slice(3) + '-'
  const selectorPrefix = '.' + owner + '--'
  const sorted = uses.slice().sort((a, b) => a.role.localeCompare(b.role, 'en'))
  const consumers = [...new Set(sorted.map((role) => role.consumer))]
  const properties = [...new Set(sorted.map((role) => role.property))]
  const lines = sorted.map((role) => {
    const ci = consumers.indexOf(role.consumer)
    const pi = properties.indexOf(role.property)
    const customToken = role.token === tokenPrefix + role.role ? '' : role.token
    const customSelector = role.selector === selectorPrefix + role.role ? '' : role.selector
    const tuple = customSelector ? [ci, pi, customToken, customSelector] : customToken ? [ci, pi, customToken] : [ci, pi]
    return `  ${JSON.stringify(role.role)}: ${JSON.stringify(tuple)}`
  })
  return formatGeneratedTypescript(
    generatedHeader +
      roleMapImport +
      `export const ${componentName(owner)}Theme = decodeThemeRoles(${JSON.stringify(tokenPrefix)}, ${JSON.stringify(
        selectorPrefix
      )}, ${JSON.stringify(consumers)}, ${JSON.stringify(properties)}, {\n${lines.join(',\n')}\n})\n`
  )
}

async function main() {
  const check = process.argv.includes('--check')
  const preview = process.argv.includes('--preview')
  const option = process.argv.indexOf('--module-source')
  const productionRoot = path.join(root, 'uni-app-x/uni_modules/wot-ui-x')
  if (option !== -1 && !process.argv[option + 1]) fail('--module-source 需要模块路径')
  const moduleRoot = option === -1 ? productionRoot : path.resolve(process.argv[option + 1])
  if (preview && fs.realpathSync(moduleRoot) === fs.realpathSync(productionRoot)) fail('--preview 需要通过 --module-source 指定隔离的模块副本')
  const schemaFile = path.join(moduleRoot, 'styles/theme-schema.json')
  const acceptanceFile = path.join(root, 'scripts/wot-ui-x/theme/theme-style-acceptance.json')
  const directories = fs
    .readdirSync(path.join(moduleRoot, 'components'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('wd-'))
    .map((entry) => entry.name)
    .sort()
  const analysed = analyseThemeSchema(parseThemeSchema(fs.readFileSync(schemaFile, 'utf8')), directories)
  const variables = compileThemeVariables(analysed.defaults.light)
  const acceptance = readThemeStyleTable<ThemeStyleAcceptance>(
    parseThemeSchema(fs.readFileSync(acceptanceFile, 'utf8')),
    analysed.schema,
    false
  ).entries
  const legacyBackgrounds = new Set(
    Object.values(
      JSON.parse(fs.readFileSync(path.join(root, 'scripts/wot-ui-x/theme/css-token-acceptance.json'), 'utf8')) as Record<string, string[]>
    ).flat()
  )

  const definitions: RoleDefinition[] = []
  const uses: RoleUse[] = []
  const contracts: Record<string, string> = {}
  for (const owner of directories) {
    const contractFile = path.join(moduleRoot, 'components', owner, 'theme.contract.ts')
    const contract = await loadContract(contractFile)
    if (contract) contracts[owner] = hash(fs.readFileSync(contractFile))
    const prefix = contract?.tokenPrefix ?? owner.slice(3) + '-'
    const ownerKey = owner.slice(3)
    const roles = new Map<string, RoleDefinition>()
    for (const [role, definition] of Object.entries(contract?.roles ?? {})) {
      const tokenOwner = analysed.schema.tokens[definition.token]?.owner
      addRoleDefinition(roles, {
        owner,
        role,
        token: definition.token,
        property: definition.property,
        consumer: definition.consumer,
        ...(definition.concreteOnly ? { concreteOnly: true as const } : {})
      })
      if (tokenOwner !== owner) fail(`${owner}.${role} Token 归属错误：${definition.token} 属于 ${tokenOwner ?? '不存在'}`)
    }

    for (const reference of collectRoleReferences(moduleRoot, owner)) {
      const contractRole = contract?.roles[reference.role]
      if (contractRole) {
        if (reference.property && reference.property !== contractRole.property)
          fail(
            `${owner}.${reference.role} 显式 property ${reference.property} 与契约 ${contractRole.property} 冲突，` +
              `位置 ${reference.file}:${reference.line}`
          )
        continue
      }
      const token = prefix + reference.role
      const schemaToken = analysed.schema.tokens[token]
      const stableUses = stableUsesForToken(token, acceptance, undefined)
      addRoleDefinition(
        roles,
        resolveRoleReference({
          reference,
          ownerKey,
          token,
          tokenOwner: schemaToken?.owner,
          stableUses
        })
      )
    }

    const ownerDefinitions = [...roles.values()]
    if (!ownerDefinitions.length) continue
    // 生成角色时从当前 Schema 与角色声明编译 marker，不依赖上一版 Sass 资产。
    const rows = new Map<string, ComponentStyleToken>()
    for (const { token, property, consumer } of ownerDefinitions) {
      const row = rows.get(token) ?? { owner, name: token, value: analysed.defaults.light[token], node: owner, state: '', consumers: [] }
      row.consumers!.push({ id: consumer, node: owner, state: '', properties: [property] })
      rows.set(token, row)
    }
    const styleData = compileThemeStyleAssets(analysed, [...rows.values()], [])['styles/generated/_theme-style.generated.scss']
    const markers = compileMarkers(moduleRoot, owner, roleSass(ownerDefinitions), styleData, variables)
    const selectors = validateRoleMarkers(owner, ownerDefinitions, markers)
    for (const definition of ownerDefinitions) {
      uses.push(
        linkRoleUse({
          owner,
          definition,
          selector: selectors.get(definition.role)!,
          acceptance,
          legacyBackgrounds,
          preview
        })
      )
    }
    definitions.push(...ownerDefinitions)
  }

  checkAcceptanceRoleCoverage(acceptance, uses)
  const outputs: Record<string, string> = {
    'styles/generated/_theme-role.generated.scss': roleSass(definitions),
    'styles/generated/theme-uses.generated.json':
      JSON.stringify(
        {
          version: 1,
          uses: uses.slice().sort((a, b) => (a.owner + '|' + a.role).localeCompare(b.owner + '|' + b.role, 'en'))
        },
        null,
        2
      ) + '\n'
  }
  for (const owner of new Set(uses.map((use) => use.owner)))
    outputs[`components/${owner}/theme.generated.ts`] = facade(
      owner,
      uses.filter((use) => use.owner === owner)
    )
  outputs['styles/generated/theme-roles.generated.json'] =
    JSON.stringify(
      {
        version: 1,
        mode: preview ? 'theme-role-preview' : 'production',
        schemaSHA256: hash(fs.readFileSync(schemaFile)),
        acceptanceSHA256: hash(fs.readFileSync(acceptanceFile)),
        contracts,
        files: Object.fromEntries(Object.entries(outputs).map(([file, content]) => [file, hash(content)]))
      },
      null,
      2
    ) + '\n'
  const changed = writeGeneratedAssets(moduleRoot, outputs, check)
  console.log(check ? '主题 role 与生成资产一致' : `已生成主题 role 资产，更新 ${changed} 个文件`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}

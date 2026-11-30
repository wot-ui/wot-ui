import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import type { ThemeSchema } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
import type { ComponentStyleToken } from './component-css-tokens'
import { legacyThemeExpression } from './compile-theme-schema'
import { readThemeStyleTable, themeStyleUseKey, type ThemeStyleAcceptance } from './theme-style-assets'
import { parseThemeSchema } from './theme-schema'
export interface IndexedRoleUse {
  owner: string
  token: string
  consumer: string
  property: string
  selector: string
  template?: string
  targets: string[]
  concreteOnly?: true
  legacyBackground?: boolean
  unaccepted?: boolean
}

export interface LegacyBackgroundMetadata {
  node: string
  state: string
}

export function currentStyleTokens(
  schema: ThemeSchema,
  roles: IndexedRoleUse[],
  accepted: ThemeStyleAcceptance[],
  legacy: Record<string, LegacyBackgroundMetadata>,
  preview = false
): ComponentStyleToken[] {
  const rows = new Map<string, ComponentStyleToken>()
  for (const [name, token] of Object.entries(schema.tokens).sort(([left], [right]) => left.localeCompare(right, 'en'))) {
    if (token.layer !== 'component') continue
    const background = legacy[name]
    rows.set(name, {
      name,
      owner: token.owner!,
      value: legacyThemeExpression(token.value),
      node: background?.node ?? token.owner!,
      state: background?.state ?? '未公开 CSS 的具体值',
      properties: [],
      consumers: []
    })
  }
  function declare(owner: string, token: string, consumer: string, property: string, node: string, state: string) {
    const row = rows.get(token)
    if (!row || row.owner !== owner) throw new Error('样式声明与 Schema 归属不一致：' + owner + '/' + token)
    let use = row.consumers!.find((entry) => entry.id === consumer)
    if (!use) {
      use = { id: consumer, properties: [], node, state }
      row.consumers!.push(use)
    }
    if (use.state !== state) throw new Error('同一 consumer 状态不一致：' + token + '/' + consumer)
    if (!use.properties.includes(property)) use.properties.push(property)
    if (!row.properties!.includes(property)) row.properties!.push(property)
  }
  const roleKeys = new Map(roles.map((role) => [themeStyleUseKey(role), role]))
  for (const entry of accepted) {
    const owner = schema.tokens[entry.token]?.owner
    const role = roleKeys.get(themeStyleUseKey(entry))
    if (!(role && role.owner === owner && role.template === entry.template && role.targets.includes(entry.target)))
      throw new Error('生产准入缺少真实 role：' + themeStyleUseKey(entry))
    declare(owner!, entry.token, entry.consumer, entry.property, entry.node, entry.state)
  }
  for (const role of roles) {
    const row = rows.get(role.token)
    if (!row || row.owner !== role.owner) throw new Error('role 与 Schema 归属不一致：' + role.token)
    const matching = accepted.filter((entry) => themeStyleUseKey(entry) === themeStyleUseKey(role) && entry.template === role.template)
    const targets = [...new Set(matching.map((entry) => entry.target))].sort()
    if (JSON.stringify(targets) !== JSON.stringify([...role.targets].sort())) throw new Error('role 平台与准入不一致：' + role.token)
    if (new Set(matching.map((entry) => JSON.stringify([entry.node, entry.state]))).size > 1)
      throw new Error('role 节点或状态存在平台歧义：' + role.token)
    if (!matching.length && !legacy[role.token] && !role.concreteOnly && !preview) throw new Error('role 缺少准入或兼容背景：' + role.token)
    if (matching.length && role.concreteOnly) throw new Error('仅具体值 role 不能包含 CSS 准入：' + role.token)
    const metadata = matching[0] ?? { node: row.node, state: row.state }
    declare(role.owner, role.token, role.consumer, role.property, metadata.node, metadata.state)
  }
  for (const name of Object.keys(legacy)) if (!rows.has(name)) throw new Error('旧背景不属于 Schema：' + name)
  return [...rows.values()]
}

export function readCurrentStyleTokens(moduleRoot: string, schema: ThemeSchema, toolRoot = __dirname, preview = false): ComponentStyleToken[] {
  const roleFile = 'styles/generated/theme-uses.generated.json'
  const roleSource = fs.readFileSync(path.join(moduleRoot, roleFile), 'utf8')
  const manifest = JSON.parse(fs.readFileSync(path.join(moduleRoot, 'styles/generated/theme-roles.generated.json'), 'utf8'))
  const hash = (source: string) => createHash('sha256').update(source).digest('hex')
  const validMode = manifest.mode === 'production' || (preview && manifest.mode === 'theme-role-preview')
  if (!validMode || manifest.files?.[roleFile] !== hash(roleSource)) throw new Error('role 索引摘要或生产模式不一致')
  for (const [file, digest] of Object.entries(manifest.files)) {
    if (file !== roleFile && digest !== hash(fs.readFileSync(path.join(moduleRoot, file), 'utf8'))) throw new Error('role 生成资产摘要过期：' + file)
  }
  if (manifest.schemaSHA256 !== hash(fs.readFileSync(path.join(moduleRoot, 'styles/theme-schema.json'), 'utf8')))
    throw new Error('role 索引 Schema 摘要过期')
  for (const [owner, digest] of Object.entries(manifest.contracts ?? {})) {
    if (digest !== hash(fs.readFileSync(path.join(moduleRoot, 'components', owner, 'theme.contract.ts'), 'utf8')))
      throw new Error('role 契约摘要过期：' + owner)
  }
  const roleIndex = parseThemeSchema(roleSource) as { version: number; uses: IndexedRoleUse[] }
  if (roleIndex.version !== 1 || !Array.isArray(roleIndex.uses)) throw new Error('role 索引无效')
  const roles = roleIndex.uses
  const acceptanceSource = fs.readFileSync(path.join(toolRoot, 'theme-style-acceptance.json'), 'utf8')
  if (manifest.acceptanceSHA256 !== hash(acceptanceSource)) throw new Error('role 索引准入摘要过期')
  const accepted = readThemeStyleTable<ThemeStyleAcceptance>(parseThemeSchema(acceptanceSource), schema, false).entries
  const legacy = parseThemeSchema(fs.readFileSync(path.join(toolRoot, 'legacy-background-metadata.json'), 'utf8')) as Record<
    string,
    LegacyBackgroundMetadata
  >
  const approved = Object.values(JSON.parse(fs.readFileSync(path.join(toolRoot, 'css-token-acceptance.json'), 'utf8')) as Record<string, string[]>)
    .flat()
    .sort()
  if (JSON.stringify(Object.keys(legacy).sort()) !== JSON.stringify(approved)) throw new Error('冻结背景元数据与51个历史准入名单不一致')
  for (const [token, metadata] of Object.entries(legacy)) {
    if (
      !metadata ||
      Object.keys(metadata).sort().join('|') !== 'node|state' ||
      [metadata.node, metadata.state].some((value) => typeof value !== 'string' || !value.trim() || /[\r\n]/.test(value))
    )
      throw new Error('冻结背景元数据无效：' + token)
  }
  return currentStyleTokens(schema, roles, accepted, legacy, preview)
}

/** 从冻结源码和回执复算历史样式消费覆盖。 */
import assert from 'node:assert/strict'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { frozenCssEvidence, readCssEvidenceJson, readFrozenCssModule } from './frozen-css-evidence'

interface RuntimeUse {
  owner: string
  consumer: string
  token: string
  property: string
  selector: string
}

const { values } = parseArgs({
  options: {
    evidence: { type: 'string' },
    'module-source': { type: 'string' },
    owners: { type: 'string' }
  }
})
assert.ok(values.evidence && values['module-source'] && values.owners, '必须提供 --evidence、--module-source 和 --owners')
const evidence = frozenCssEvidence(path.resolve(values.evidence), 'evidence-manifest.json')
const moduleSource = path.resolve(values['module-source'])
const runtimeUses = evidence('uses.json')
const { schema, moduleDigest, declarations: rows, directories } = readFrozenCssModule(moduleSource, evidence('source.json'))
const owners = values.owners
  .split(',')
  .map((owner) => owner.trim())
  .filter(Boolean)
const ownerSet = new Set(owners)
assert.ok(owners.length && ownerSet.size === owners.length, 'owners 必须非空且不重复')
for (const owner of owners) assert.ok(directories.includes(owner), '冻结模块没有该组件：' + owner)
const uses = readCssEvidenceJson<RuntimeUse[]>(runtimeUses)
assert.ok(Array.isArray(uses) && uses.length, '缺少冻结编译消费记录')
const rowByToken = new Map(rows.map((row) => [row.name, row]))
const markerTokens = new Map<string, Set<string>>()
const markerUses = new Map<string, number>()
for (const use of uses) {
  if (!ownerSet.has(use.owner)) continue
  const row = rowByToken.get(use.token)
  if (!row || row.owner !== use.owner) throw new Error(`消费不属于 owner：${use.owner}/${use.token}`)
  const consumer = row.consumers?.find((item) => item.id === use.consumer)
  if (!consumer || !consumer.properties.includes(use.property))
    throw new Error(`消费不在历史声明：${use.owner}/${use.consumer}/${use.token}/${use.property}`)
  if (!markerTokens.has(use.owner)) markerTokens.set(use.owner, new Set())
  markerTokens.get(use.owner)!.add(use.token)
  markerUses.set(use.owner, (markerUses.get(use.owner) ?? 0) + 1)
}

const result = {
  version: 1,
  moduleSource,
  moduleDigest,
  runtimeUses,
  owners: Object.fromEntries(
    owners.map((owner) => {
      const ownerRows = rows.filter((row) => row.owner === owner)
      const schemaTokens = Object.keys(schema.tokens).filter(
        (token) => schema.tokens[token].layer === 'component' && schema.tokens[token].owner === owner
      )
      const tableTokens = new Set(ownerRows.map((row) => row.name))
      const migrated = markerTokens.get(owner) ?? new Set<string>()
      return [
        owner,
        {
          schemaTokens: schemaTokens.length,
          tableTokens: ownerRows.length,
          detailedTokens: ownerRows.filter((row) => row.consumers?.length).length,
          legacyBackgroundTokens: ownerRows.filter((row) => !row.consumers?.length).length,
          compiledMarkerUses: markerUses.get(owner) ?? 0,
          migratedTokens: migrated.size,
          remainingTokens: ownerRows.filter((row) => !migrated.has(row.name)).map((row) => row.name),
          untrackedSchemaTokens: schemaTokens.filter((token) => !tableTokens.has(token)),
          extraTableTokens: [...tableTokens].filter((token) => !schemaTokens.includes(token))
        }
      ]
    })
  )
}

process.stdout.write(JSON.stringify(result, null, 2) + '\n')
if (Object.values(result.owners).some((owner) => owner.untrackedSchemaTokens.length || owner.extraTableTokens.length)) {
  console.error('Schema 与历史消费声明覆盖不一致')
  process.exitCode = 1
}

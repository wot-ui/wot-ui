import fs from 'node:fs'
import path from 'node:path'
import { coverageCatalog, type Catalog, type Scenario } from './automator-catalog'
import { hash, validateReport, validateRuntime } from './automator-core'

export type RunEvidence = {
  runId: string
  sourceDigest: string
  catalogDigest: string
  platform: string
  device: string
  version: string
  status: string
  scenarioIds: string[]
  completedAt: number
  retainedLocks: string[]
}

/** 聚合只接受同源码、同工具链、同设备的无重叠片段。重跑应生成独立汇总，不能覆盖首跑。 */
export function aggregateRuns(runs: RunEvidence[], expected: Scenario[], catalog: Catalog = coverageCatalog) {
  if (!runs.length || !expected.length) throw new Error('缺少运行或预期场景')
  const first = runs[0]
  if (first.catalogDigest !== hash(JSON.stringify(catalog))) throw new Error('台账摘要不匹配')
  const seen = new Set<string>()
  const runIds = new Set<string>()
  for (const run of runs) {
    if (runIds.has(run.runId)) throw new Error('重复运行片段')
    runIds.add(run.runId)
    for (const key of ['sourceDigest', 'catalogDigest', 'platform', 'device', 'version'] as const)
      if (!run[key] || run[key] !== first[key]) throw new Error(`片段 ${key} 不一致`)
    if (run.status !== 'passed' || !Number.isFinite(run.completedAt) || run.retainedLocks.length) throw new Error('片段失败或未确认结束')
    for (const id of run.scenarioIds) {
      if (seen.has(id)) throw new Error(`重复场景 ${id}`)
      if (!expected.some((entry) => entry.id === id)) throw new Error(`未知场景 ${id}`)
      seen.add(id)
    }
  }
  const missing = expected.filter((entry) => !seen.has(entry.id)).map((entry) => entry.id)
  if (missing.length) throw new Error(`缺少场景: ${missing.join(',')}`)
  const components = catalog.components.map((component) => {
    const required = catalog.scenarios.filter((entry) => entry.components.includes(component.id))
    const executed = required.filter((entry) => seen.has(entry.id)).length
    return {
      component: component.id,
      implementation: component.status,
      expected: required.length,
      executed,
      status: component.status === 'implemented' && executed === required.length && required.length > 0 ? 'passed' : executed ? 'partial' : 'planned'
    }
  })
  return {
    sourceDigest: first.sourceDigest,
    catalogDigest: first.catalogDigest,
    platform: first.platform,
    device: first.device,
    version: first.version,
    runIds: [...runIds],
    selectedScenarios: expected.length,
    passedScenarios: seen.size,
    totalComponents: catalog.components.length,
    completeComponents: components.filter((entry) => entry.status === 'passed').length,
    components
  }
}

/** 重新校验每个原始报告，不能仅凭 run.json 中的 passed 字段聚合。 */
export function readRunEvidence(directory: string, catalog: Catalog = coverageCatalog): RunEvidence {
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'))
  const run = read('run.json')
  const selection = read('results/selection.json')
  const provenance = read('source.json')
  if (provenance.sourceDigest !== run.sourceDigest || hash(JSON.stringify(provenance.files)) !== run.sourceDigest) throw new Error('源码摘要无效')
  if (provenance.generated['.automator/selection.json'] !== hash(JSON.stringify(selection))) throw new Error('选择集摘要无效')
  if (selection.catalogDigest !== hash(JSON.stringify(catalog))) throw new Error('台账摘要不匹配')
  const selected = selection.scenarios as Scenario[]
  if (JSON.stringify(selected.map((entry) => entry.id)) !== JSON.stringify(run.scenarioIds)) throw new Error('场景选择与运行元数据不一致')
  for (const entry of selected)
    if (!catalog.scenarios.some((candidate) => JSON.stringify(candidate) === JSON.stringify(entry))) throw new Error('场景定义已变化')
  validateReport(read('results/report.json'), selection.suites, run.launchedAt, selected)
  for (const route of new Set(selected.map((entry) => path.basename(entry.route))))
    validateRuntime(read(`results/runtime-${route}.json`), run.platform)
  return { ...run, catalogDigest: selection.catalogDigest }
}

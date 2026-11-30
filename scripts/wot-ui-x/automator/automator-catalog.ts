import fs from 'node:fs'
import path from 'node:path'

export type Scenario = { id: string; suite: string; route: string; title: string; components: string[] }
export type Component = {
  id: string
  batch: string
  source: string
  status: 'planned' | 'partial' | 'implemented'
  requirements: string[]
  contracts: string[]
  apiReviewed: boolean
  api: { kind: string; name: string; source: string; scenarios: string[]; contracts: string[]; reason?: string }[]
}
export type Catalog = {
  schemaVersion: number
  components: Component[]
  scenarios: Scenario[]
  discrepancies: { component: string; reason: string }[]
}
export const projectRoot = path.resolve(__dirname, '../../../uni-app-x')
export const coverageCatalog: Catalog = JSON.parse(fs.readFileSync(path.join(projectRoot, 'tests/automator/catalog.json'), 'utf8'))
export const smokeSuites = ['button', 'popup', 'tabs', 'input']

export function checkCatalog(catalog = coverageCatalog, root = projectRoot, complete: string[] = []) {
  const fail = (message: string): never => {
    throw new Error(`自动化台账: ${message}`)
  }
  const safe = (relative: string) => {
    if (!relative || path.isAbsolute(relative) || relative.split(/[\\/]/).includes('..')) fail(`非法相对路径 ${relative}`)
    return path.join(root, relative)
  }
  if (catalog.schemaVersion !== 1) fail('未知 schemaVersion')
  const ids = catalog.components.map((entry) => entry.id)
  const actual = fs
    .readdirSync(path.join(root, 'uni_modules/wot-ui-x/components'))
    .filter((name) => name.startsWith('wd-'))
    .sort()
  if (ids.length !== new Set(ids).size || JSON.stringify([...ids].sort()) !== JSON.stringify(actual)) fail('组件清单遗漏、重复或包含未知组件')
  const matrix = JSON.parse(fs.readFileSync(path.join(root, 'support-matrix.json'), 'utf8')).components.map(
    (entry: { component: string }) => entry.component
  )
  const differences = [...new Set([...ids, ...matrix])].filter((id) => ids.includes(id) !== matrix.includes(id))
  for (const id of differences)
    if (!catalog.discrepancies.some((entry) => entry.component === id && entry.reason.trim())) fail(`支持矩阵差异未解释 ${id}`)
  const declaration = fs.readFileSync(path.join(root, 'uni_modules/wot-ui-x/global.d.ts'), 'utf8')
  const exports = fs.readFileSync(path.join(root, 'uni_modules/wot-ui-x/index.ts'), 'utf8')
  const scenarioIds = catalog.scenarios.map((entry) => entry.id)
  if (scenarioIds.length !== new Set(scenarioIds).size) fail('重复 scenarioId')
  for (const scenario of catalog.scenarios) {
    if (!/^[a-z][a-z0-9.-]+$/.test(scenario.id) || !scenario.title.trim()) fail(`非法场景 ${scenario.id}`)
    if (!scenario.components.length || scenario.components.some((id) => !ids.includes(id))) fail(`场景关联未知组件 ${scenario.id}`)
    if (!/^[a-z][a-z0-9-]*$/.test(scenario.suite)) fail(`非法套件 ${scenario.suite}`)
    if (!fs.existsSync(safe(`${scenario.route}.uvue`))) fail(`缺少夹具 ${scenario.route}`)
    const file = safe(`tests/automator/${scenario.suite}.test.js`)
    if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes(scenario.id)) fail(`缺少测试定义 ${scenario.id}`)
  }
  for (const component of catalog.components) {
    if (!fs.existsSync(safe(component.source))) fail(`源码不存在 ${component.id}`)
    if (!declaration.includes(`/components/${component.id}/`) || !exports.includes(`/components/${component.id}/`))
      fail(`公开声明/导出不完整 ${component.id}`)
    if (!/^B0[1-9]$/.test(component.batch) || !component.requirements.length) fail(`批次/行为为空 ${component.id}`)
    for (const file of component.contracts) if (!fs.existsSync(safe(file))) fail(`契约文件不存在 ${file}`)
    const apiKeys = component.api.map((entry) => `${entry.kind}:${entry.name}`)
    if (new Set(apiKeys).size !== apiKeys.length) fail(`重复 API ${component.id}`)
    for (const entry of component.api) {
      if (!fs.existsSync(safe(entry.source))) fail(`API 来源缺失 ${component.id}/${entry.name}`)
      for (const id of entry.scenarios)
        if (!catalog.scenarios.some((scenario) => scenario.id === id && scenario.components.includes(component.id))) fail(`API 关联错误场景 ${id}`)
      for (const file of entry.contracts) if (!component.contracts.includes(file)) fail(`API 关联错误契约 ${file}`)
    }
    if (component.status === 'implemented' || complete.includes(component.id)) {
      if (!component.apiReviewed || !component.api.length) fail(`API 尚未完整审查 ${component.id}`)
      if (!catalog.scenarios.some((entry) => entry.components.includes(component.id))) fail(`没有端上场景 ${component.id}`)
      if (component.api.some((entry) => !entry.scenarios.length && !entry.contracts.length && !entry.reason?.trim()))
        fail(`API 未映射 ${component.id}`)
    }
  }
  for (const id of complete) if (!ids.includes(id)) fail(`未知组件 ${id}`)
  return {
    components: ids.length,
    implemented: catalog.components.filter((entry) => entry.status === 'implemented').length,
    scenarios: scenarioIds.length
  }
}

export function selectScenarios(
  options: { suite?: string; component?: string; batch?: string; scenario?: string; all?: boolean } = {},
  catalog = coverageCatalog
) {
  if (Object.values(options).filter((value) => value !== undefined && value !== false).length > 1)
    throw new Error('suite/component/batch/scenario/all 只能选择一种')
  let selected: Scenario[]
  if (options.all) selected = catalog.scenarios
  else if (options.component || options.batch) {
    const components = catalog.components.filter((entry) => (options.component ? entry.id === options.component : entry.batch === options.batch))
    if (!components.length) throw new Error('未知组件或批次')
    const missing = components.filter((entry) => !catalog.scenarios.some((scenario) => scenario.components.includes(entry.id)))
    if (missing.length) throw new Error(`所选组件尚无可执行场景: ${missing.map((entry) => entry.id).join(',')}`)
    selected = catalog.scenarios.filter((entry) => entry.components.some((id) => components.some((component) => component.id === id)))
  } else if (options.scenario) {
    const scenarios = options.scenario.split(',').map((id) => id.trim())
    if (new Set(scenarios).size !== scenarios.length || scenarios.some((id) => !catalog.scenarios.some((entry) => entry.id === id)))
      throw new Error('--scenario 包含未知、空白或重复场景')
    selected = scenarios.flatMap((id) => catalog.scenarios.filter((entry) => entry.id === id))
  } else {
    const suites = options.suite === undefined ? smokeSuites : options.suite.split(',')
    if (new Set(suites).size !== suites.length || suites.some((suite) => !catalog.scenarios.some((entry) => entry.suite === suite)))
      throw new Error('--suite 包含未知或重复套件')
    selected = suites.flatMap((suite) => catalog.scenarios.filter((entry) => entry.suite === suite))
  }
  if (!selected.length) throw new Error('没有匹配场景，拒绝零用例成功')
  if (options.all) {
    const missing = catalog.components.filter((entry) => !selected.some((scenario) => scenario.components.includes(entry.id)))
    if (missing.length) throw new Error(`全量未就绪，缺少 ${missing.length} 个组件的原生场景`)
  }
  return selected
}

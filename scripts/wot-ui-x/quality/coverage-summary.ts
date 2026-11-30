import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import ts from 'typescript'
import { coverageCatalog, projectRoot } from '../automator/automator-catalog'

const dimensions = ['branches', 'functions', 'lines'] as const
type Metric = { total: number; covered: number }
type FileCoverage = Record<(typeof dimensions)[number], Metric>

export function isTypeOnlySource(source: string) {
  const file = ts.createSourceFile('coverage.ts', source, ts.ScriptTarget.Latest, true)
  return (
    file.statements.length > 0 &&
    file.statements.every(
      (statement) =>
        ts.isTypeAliasDeclaration(statement) ||
        ts.isInterfaceDeclaration(statement) ||
        (ts.isImportDeclaration(statement) && statement.importClause?.isTypeOnly === true) ||
        (ts.isExportDeclaration(statement) && statement.isTypeOnly)
    )
  )
}

/** 按命中数相加，不平均文件百分比；缺少任一源码文件时不允许达标。 */
export function componentCoverage(files: string[], summary: Record<string, FileCoverage>) {
  const missing = files.filter((file) => !summary[file])
  const metrics = Object.fromEntries(
    dimensions.map((dimension) => {
      let total = 0
      let covered = 0
      for (const file of files) {
        if (!summary[file]) continue
        const metric = summary[file][dimension]
        if (!metric || !Number.isInteger(metric.total) || !Number.isInteger(metric.covered) || metric.covered < 0 || metric.total < metric.covered)
          throw new Error(`无效覆盖计数: ${file}/${dimension}`)
        total += metric.total
        covered += metric.covered
      }
      return [dimension, { total, covered, percent: total ? (100 * covered) / total : null }]
    })
  ) as Record<(typeof dimensions)[number], Metric & { percent: number | null }>
  const meets = (threshold: number) =>
    files.length > 0 &&
    missing.length === 0 &&
    dimensions.every((dimension) => metrics[dimension].percent === null || metrics[dimension].percent! >= threshold)
  return { files, missing, metrics, meets80: meets(80), meets90: meets(90) }
}

function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name)
    return entry.isDirectory() ? sourceFiles(file) : /\.(vue|ts)$/.test(file) && !file.endsWith('.d.ts') ? [file] : []
  })
}

function main() {
  const { values } = parseArgs({ options: { input: { type: 'string' }, output: { type: 'string' } } })
  const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
  if (!['mp-weixin', 'app', 'h5'].includes(platform)) throw new Error('未知 x 测试平台')
  const input = path.resolve(values.input || path.join(projectRoot, `unpackage/coverage-x/${platform}/coverage-summary.json`))
  const output = path.resolve(values.output || path.dirname(input))
  const summary = JSON.parse(fs.readFileSync(input, 'utf8'))
  const components = coverageCatalog.components.map(({ id, source }) => {
    const files = sourceFiles(path.dirname(path.join(projectRoot, source)))
    const excluded = files.filter((file) => file.endsWith('.ts') && isTypeOnlySource(fs.readFileSync(file, 'utf8')))
    return {
      component: id,
      excluded: excluded.map((file) => ({ file, reason: '仅类型声明及显式 type 导入/导出，无运行时代码' })),
      ...componentCoverage(
        files.filter((file) => !excluded.includes(file)),
        summary
      )
    }
  })
  const report = {
    platform,
    input,
    generatedAt: new Date().toISOString(),
    scope: '组件目录内 .ts/.vue，不含 .d.ts 和纯类型文件（逐文件理由见 components.json）；不代表原生覆盖率或测试成功',
    components
  }
  fs.mkdirSync(output, { recursive: true })
  fs.writeFileSync(path.join(output, 'components.json'), JSON.stringify(report, null, 2) + '\n')
  const rows = components.map((entry) => {
    const percentages = dimensions.map((dimension) => {
      const metric = entry.metrics[dimension]
      return metric.percent === null ? '无可执行项' : `${metric.percent.toFixed(2)}% (${metric.covered}/${metric.total})`
    })
    return `| ${entry.component} | ${percentages.join(' | ')} | ${entry.missing.length} | ${entry.meets80 ? '是' : '否'} | ${
      entry.meets90 ? '是' : '否'
    } |`
  })
  fs.writeFileSync(
    path.join(output, 'components.md'),
    `# x 组件契约覆盖率\n\n${
      report.scope
    }。80% / 90% 列要求 branches、functions、lines 全部达标且无缺失文件；关键组件应使用 90% 列。必须另行核对测试报告是否完整成功。\n\n| 组件 | Branches | Functions | Lines | 缺失文件 | 达到 80% | 达到 90% |\n| --- | --- | --- | --- | --- | --- | --- |\n${rows.join(
      '\n'
    )}\n`
  )
  console.log(
    JSON.stringify({
      components: components.length,
      meets80: components.filter((entry) => entry.meets80).length,
      meets90: components.filter((entry) => entry.meets90).length,
      output
    })
  )
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) main()

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const supportPlatforms = ['h5', 'mp-weixin', 'android', 'ios', 'harmony'] as const
const states = ['pending-review', 'partial', 'verified', 'unsupported']

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** 校验支持声明的完整性和证据索引；文件存在不能自动证明行为通过。 */
export function validateSupportMatrix(value: unknown, root: string, mode: 'repository' | 'local-evidence' = 'repository'): string[] {
  const errors: string[] = []
  if (!record(value) || value.schemaVersion !== 1 || !Array.isArray(value.components)) return ['支持矩阵格式错误']
  const oldDirectory = path.join(root, 'uni-app/src/uni_modules/wot-ui/components')
  const expected = fs
    .readdirSync(oldDirectory, { withFileTypes: true })
    .filter((item) => item.isDirectory() && item.name.startsWith('wd-'))
    .map((item) => item.name)
  const seen = new Set<string>()
  for (const item of value.components) {
    if (!record(item) || typeof item.component !== 'string' || !expected.includes(item.component)) {
      errors.push('矩阵含未知组件')
      continue
    }
    const name = item.component
    if (seen.has(name)) errors.push(`${name}: 重复组件`)
    seen.add(name)
    const directory = path.join(root, 'uni-app-x/uni_modules/wot-ui-x/components', name)
    if (!['vue', 'uvue'].some((ext) => fs.existsSync(path.join(directory, `${name}.${ext}`)))) errors.push(`${name}: 缺主文件`)
    if (!record(item.platforms)) {
      errors.push(`${name}: 缺平台矩阵`)
      continue
    }
    for (const platform of supportPlatforms) {
      const result = item.platforms[platform]
      if (!record(result) || !states.includes(String(result.status))) {
        errors.push(`${name}/${platform}: 缺状态或状态非法`)
        continue
      }
      if (typeof result.scope !== 'string' || !result.scope.trim()) errors.push(`${name}/${platform}: 缺适用范围`)
      if (!Array.isArray(result.evidence)) {
        errors.push(`${name}/${platform}: 缺证据列表`)
        continue
      }
      if (['partial', 'verified'].includes(String(result.status)) && result.evidence.length === 0)
        errors.push(`${name}/${platform}: 支持声明缺少证据`)
      if (result.status === 'unsupported' && (typeof result.reason !== 'string' || !result.reason.trim()))
        errors.push(`${name}/${platform}: 不支持声明缺原因`)
      for (const proof of result.evidence) {
        if (!record(proof) || proof.platform !== platform || typeof proof.path !== 'string') {
          errors.push(`${name}/${platform}: 证据平台或路径无效`)
          continue
        }
        // 仓库索引一律使用相对路径，所有系统按同一规则拒绝绝对路径和越界。
        const parts = proof.path.split('/')
        if (/[\\:\0]/.test(proof.path) || parts.some((part) => !part.trim() || part === '.' || part === '..')) {
          errors.push(`${name}/${platform}: 证据路径无效或越界`)
        } else if (mode === 'local-evidence') {
          const target = path.resolve(root, proof.path)
          if (!fs.statSync(target, { throwIfNoEntry: false })?.isFile()) errors.push(`${name}/${platform}: 证据文件不存在 ${proof.path}`)
        }
        for (const key of ['sourceSnapshot', 'environment', 'scenario']) {
          if (typeof proof[key] !== 'string' || !String(proof[key]).trim()) errors.push(`${name}/${platform}: 证据缺 ${key}`)
        }
      }
    }
  }
  for (const name of expected) if (!seen.has(name)) errors.push(`${name}: 未登记`)
  return errors
}

const filename = fileURLToPath(import.meta.url)
if (process.argv[1] && path.resolve(process.argv[1]) === filename) {
  const root = path.resolve(path.dirname(filename), '../../..')
  const matrix = JSON.parse(fs.readFileSync(path.join(root, 'uni-app-x/support-matrix.json'), 'utf8'))
  const local = process.argv.includes('--evidence')
  const errors = validateSupportMatrix(matrix, root, local ? 'local-evidence' : 'repository')
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exitCode = 1
  } else {
    console.log(
      `支持矩阵结构${local ? '及证据文件检查' : '检查'}通过：${matrix.components.length} 个组件。证据待审核项不表示平台未实现，也不表示验收通过。`
    )
  }
}

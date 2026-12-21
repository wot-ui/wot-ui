import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { validateSupportMatrix } from '../../scripts/wot-ui-x/quality/support-matrix'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = () => JSON.parse(fs.readFileSync(path.join(root, 'uni-app-x/support-matrix.json'), 'utf8'))

describe('支持矩阵声明门禁', () => {
  it('组件覆盖完整；待审核不自动提升为支持', () => {
    const data = read()
    const before = JSON.stringify(data)
    expect(validateSupportMatrix(data, root)).toEqual([])
    expect(JSON.stringify(data)).toBe(before)
  })
  it('拒绝缺项、重复项和缺平台', () => {
    const data = read()
    data.components.pop()
    data.components.push(data.components[0])
    delete data.components[1].platforms.ios
    const errors = validateSupportMatrix(data, root).join('\n')
    expect(errors).toContain('未登记')
    expect(errors).toContain('重复组件')
    expect(errors).toContain('缺状态')
  })
  it('不能用无证据或错平台记录宣称通过，不支持也须有原因', () => {
    const data = read()
    const platforms = data.components[0].platforms
    platforms.ios.status = 'verified'
    platforms.android.status = 'unsupported'
    platforms.h5.status = 'partial'
    platforms.h5.evidence = [{ platform: 'ios', path: 'package.json' }]
    const errors = validateSupportMatrix(data, root).join('\n')
    expect(errors).toContain('支持声明缺少证据')
    expect(errors).toContain('不支持声明缺原因')
    expect(errors).toContain('证据平台或路径无效')
  })
  it('仓库检查只读声明，显式复核要求文件存在', () => {
    const data = read()
    const proof = { platform: 'h5', path: '', sourceSnapshot: 'snapshot', environment: 'Web', scenario: '点击' }
    data.components[0].platforms.h5.evidence = [proof]
    proof.path = 'uni-app-x/tasks/missing-support-proof.json'
    expect(validateSupportMatrix(data, root)).toEqual([])
    expect(validateSupportMatrix(data, root, 'local-evidence').join('\n')).toContain('证据文件不存在 ' + proof.path)
    for (const invalid of ['', '/tmp/file.json', 'C:\\file.json', 'a/../file.json', '..\\file.json', 'a//file.json']) {
      proof.path = invalid
      expect(validateSupportMatrix(data, root).join('\n')).toContain('证据路径无效或越界')
    }
  })
  it('证据须包含源码快照、环境、场景，不能越界', () => {
    const data = read()
    const result = data.components[0].platforms.ios
    result.status = 'partial'
    result.evidence = [{ platform: 'ios', path: '../outside.md' }]
    const errors = validateSupportMatrix(data, root).join('\n')
    expect(errors).toContain('证据路径无效或越界')
    expect(errors).toContain('缺 sourceSnapshot')
    expect(errors).toContain('缺 environment')
    expect(errors).toContain('缺 scenario')
  })
})

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { ComponentStyleToken } from '../theme/component-css-tokens'
import { legacyThemeExpression } from '../theme/compile-theme-schema'
import { analyseThemeSchema, parseThemeSchema } from '../theme/theme-schema'

export const cssEvidenceHash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
export const readCssEvidenceJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T

interface FrozenModuleManifest {
  files: Record<string, string>
  moduleDigest: string
}

function hasManifestFiles(snapshot: FrozenModuleManifest | Record<string, string>): snapshot is FrozenModuleManifest {
  return typeof snapshot.files === 'object' && snapshot.files !== null
}

export function frozenCssEvidence(root: string, manifestName: string) {
  const { files } = readCssEvidenceJson<{ files: Record<string, { sha256: string; bytes: number }> }>(path.join(root, manifestName))
  return (relative: string) => {
    const file = path.join(root, relative)
    const expected = files[relative]
    const data = fs.readFileSync(file)
    assert.ok(expected && data.length === expected.bytes && cssEvidenceHash(data) === expected.sha256, '冻结证据不符：' + relative)
    return file
  }
}

export function readFrozenCssModule(moduleSource: string, sourceManifest: string) {
  const snapshot = readCssEvidenceJson<FrozenModuleManifest | Record<string, string>>(sourceManifest)
  const files: Record<string, string> = {}
  function walk(directory: string) {
    for (const entry of fs.readdirSync(path.join(moduleSource, directory), { withFileTypes: true })) {
      const relative = directory ? directory + '/' + entry.name : entry.name
      if (entry.isDirectory()) walk(relative)
      else {
        assert.ok(entry.isFile(), '冻结模块包含非普通文件：' + relative)
        files[relative] = cssEvidenceHash(fs.readFileSync(path.join(moduleSource, relative)))
      }
    }
  }
  walk('')
  const expected = hasManifestFiles(snapshot) ? snapshot.files : snapshot
  assert.equal(Object.keys(files).length, Object.keys(expected).length, '模块文件数与冻结清单不一致')
  for (const [file, sha256] of Object.entries(files)) assert.equal(sha256, expected[file], '冻结模块文件不符：' + file)
  const moduleDigest = cssEvidenceHash(
    JSON.stringify(
      Object.fromEntries(
        Object.keys(files)
          .sort()
          .map((key) => [key, files[key]])
      )
    )
  )
  if (hasManifestFiles(snapshot)) assert.equal(moduleDigest, snapshot.moduleDigest, '冻结模块摘要不一致')

  const components = path.join(moduleSource, 'components')
  const directories = fs.readdirSync(components).filter((name) => name.startsWith('wd-'))
  const { schema } = analyseThemeSchema(parseThemeSchema(fs.readFileSync(path.join(moduleSource, 'styles/theme-schema.json'), 'utf8')), directories)
  const declarations: ComponentStyleToken[] = []
  for (const owner of directories.sort()) {
    const relative = 'components/' + owner + '/css-tokens.json'
    if (!Object.hasOwn(files, relative)) continue
    const rows = readCssEvidenceJson<Record<string, Omit<ComponentStyleToken, 'owner' | 'name' | 'value'>>>(path.join(moduleSource, relative))
    for (const [name, row] of Object.entries(rows)) {
      const token = schema.tokens[name]
      assert.ok(token?.layer === 'component' && token.owner === owner, '冻结声明不属于组件：' + owner + '/' + name)
      declarations.push({ ...row, name, owner, value: legacyThemeExpression(token.value) })
    }
  }
  assert.ok(declarations.length, '冻结模块缺少历史消费声明')
  return { schema, moduleDigest, declarations, directories }
}

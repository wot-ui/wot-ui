import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { prepareGeneratedAssets, checkGeneratedAssets } from '../generate-assets'
import { discoverWebThemeScopes, webThemeBasePath, webThemeMetaPath, webThemeRecipePath, webThemeScopePath } from '../compile-web-theme'
import type { ThemeStyleCandidate } from '../theme-style-assets'
import { writeGeneratedAssets } from '../write-generated-assets'

const root = path.resolve(__dirname, '../../../..')
const source = path.join(root, 'uni-app-x/uni_modules/wot-ui-x')

test('标准生成只读取 X 自有输入，保留大写图标名与原 51 个背景准入', () => {
  const read = fs.readFileSync
  fs.readFileSync = new Proxy(read, {
    apply(target, receiver, args) {
      const filename = String(args[0]).replaceAll('\\', '/')
      assert.doesNotMatch(filename, /\/uni-app-x\/(verification|tasks)\//)
      assert.equal(filename.includes('/uni-app/src/uni_modules/wot-ui/'), false, '不能再读取旧库源码：' + filename)
      assert.doesNotMatch(filename, /\/components\/[^/]+\/css-tokens\.json$/)
      return Reflect.apply(target, receiver, args)
    }
  })
  try {
    const outputs = prepareGeneratedAssets(source)
    const legacy = outputs['styles/generated/tokens.generated.ts']
    assert.match(outputs['components/wd-icon/icons.generated.ts'], /Fire:/)
    assert.match(outputs['components/wd-icon/icons.generated.ts'], /Export:/)
    assert.match(outputs['components/wd-icon/icons.generated.ts'], /Launch:/)
    const approved = [...new Set(Object.values(JSON.parse(read(path.join(root, 'scripts/wot-ui-x/theme/css-token-acceptance.json'), 'utf8'))).flat())]
    assert.equal(approved.length, 51)
    for (const name of approved) assert.ok(legacy.includes(String(name)))
    const manifest = JSON.parse(outputs['styles/generated/theme-build.generated.json'])
    assert.equal(manifest.mode, 'production')
    const webThemeScopes = discoverWebThemeScopes(JSON.parse(read(path.join(source, 'styles/theme-schema.json'), 'utf8')))
    assert.equal(Object.keys(manifest.files).length, 7 + 3 + webThemeScopes.length)
    for (const file of [webThemeMetaPath, webThemeRecipePath, webThemeBasePath, ...webThemeScopes.map((scope) => webThemeScopePath(scope.name))]) {
      assert.equal(typeof outputs[file], 'string')
      assert.equal(manifest.files[file].length, 64)
    }
    assert.equal(manifest.fontSHA256.length, 64)
  } finally {
    fs.readFileSync = read
  }
})

test('独立副本只读检查发现旧/候选资产；Schema 错误在任何生成写入前失败', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-generate-assets-'))
  const module = path.join(temp, 'module')
  try {
    fs.cpSync(source, module, { recursive: true })
    checkGeneratedAssets(module)
    const resolver = path.join(module, 'styles/generated/theme-resolver.generated.ts')
    const old = fs.readFileSync(resolver, 'utf8')
    fs.writeFileSync(resolver, old + '\n// stale')
    assert.throws(() => checkGeneratedAssets(module), /过期或缺失.*theme-resolver/)
    assert.equal(fs.readFileSync(resolver, 'utf8'), old + '\n// stale')
    fs.writeFileSync(resolver, old)
    const candidate: ThemeStyleCandidate = {
      token: 'cascader-list-height',
      consumer: 'cascader.loading',
      property: 'height',
      selector: '.wd-cascader__loading--height',
      node: 'view',
      state: '异步加载中',
      targets: ['web-vdom']
    }
    const styleGate = 'styles/generated/theme-style.generated.ts'
    const preview = prepareGeneratedAssets(module, root, true, [candidate])
    const use = 'cascader.loading|cascader-list-height|height|.wd-cascader__loading--height'
    assert.ok(preview[styleGate].includes(use))
    assert.ok(!fs.readFileSync(path.join(source, styleGate), 'utf8').includes(use))
    assert.equal(preview['css-variables.md'], fs.readFileSync(path.join(source, 'css-variables.md'), 'utf8'))
    writeGeneratedAssets(module, preview)
    assert.throws(() => checkGeneratedAssets(module), /过期或缺失/)
    fs.cpSync(source, module, { recursive: true })
    const before = fs.readFileSync(resolver, 'utf8')
    const schemaFile = path.join(module, 'styles/theme-schema.json')
    const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'))
    schema.tokens['primary-6'].value = { ref: 'missing-theme-key' }
    schema.tokens['primary-6'].modes = undefined
    fs.writeFileSync(schemaFile, JSON.stringify(schema))
    assert.throws(() => prepareGeneratedAssets(module), /缺失引用.*missing-theme-key/)
    assert.equal(fs.readFileSync(resolver, 'utf8'), before)
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
})

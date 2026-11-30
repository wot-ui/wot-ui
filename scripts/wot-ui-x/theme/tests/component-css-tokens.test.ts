import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { backgroundTable, readBackgroundTokens } from '../component-css-tokens'
import { currentStyleTokens, type IndexedRoleUse } from '../current-style-tokens'
import { readThemeStyleTable, type ThemeStyleAcceptance } from '../theme-style-assets'
import type { ThemeSchema } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'

function fixture() {
  const schema: ThemeSchema = {
    version: 1,
    tokens: {
      surface: { layer: 'semantic', valueType: 'color', value: '#fff' },
      'legacy-bg': { layer: 'component', valueType: 'color', value: { ref: 'surface' }, owner: 'wd-card', cssVar: '--wot-legacy-bg' },
      'button-width': { layer: 'component', valueType: 'length', value: '20px', owner: 'wd-button', cssVar: '--wot-button-width' }
    }
  }
  const role: IndexedRoleUse = {
    owner: 'wd-card',
    token: 'legacy-bg',
    consumer: 'card.root',
    property: 'background-color',
    selector: '.wd-card',
    targets: ['web-vdom']
  }
  const accepted: ThemeStyleAcceptance = {
    token: role.token,
    consumer: role.consumer,
    property: role.property,
    selector: role.selector,
    target: 'web-vdom',
    node: 'view',
    state: '常态',
    sourceSHA256: 'a'.repeat(64),
    report: 'test.json'
  }
  return { schema, role, accepted }
}

test('消费仅引用 Schema：默认依赖修改后不改消费表，旧 CSS 名称和 consumer 保持', () => {
  const { schema, role, accepted } = fixture()
  const legacy = { 'legacy-bg': { node: '卡片根', state: '常态' } }
  const before = structuredClone({ role, accepted, legacy })
  const rows = currentStyleTokens(schema, [role], [accepted], legacy)
  const row = rows.find((entry) => entry.name === 'legacy-bg')!
  assert.deepEqual(row, {
    owner: 'wd-card',
    name: 'legacy-bg',
    value: '$surface',
    node: '卡片根',
    state: '常态',
    properties: ['background-color'],
    consumers: [{ id: 'card.root', node: 'view', state: '常态', properties: ['background-color'] }]
  })
  schema.tokens['legacy-bg'].value = '#123456'
  assert.deepEqual(
    currentStyleTokens(schema, [role], [accepted], legacy).find((entry) => entry.name === 'legacy-bg'),
    {
      ...row,
      value: '#123456'
    }
  )
  assert.deepEqual({ role, accepted, legacy }, before)
  const width = rows.find((entry) => entry.name === 'button-width')!
  assert.equal(width.value, '20px')
  assert.deepEqual(width.consumers, [])
})

test('拼错键、跨组件/语义归属、重复默认值在消费检查前失败', () => {
  const { schema, role, accepted } = fixture()
  for (const token of ['card-bgg', 'button-width', 'surface']) {
    assert.throws(
      () => currentStyleTokens(schema, [{ ...role, token, targets: [], concreteOnly: true }], [], {}),
      new RegExp('role 与 Schema 归属不一致.*' + token)
    )
    assert.throws(() => readThemeStyleTable({ version: 1, entries: [{ ...accepted, token }] }, schema, false), /Token 不存在|归属组件/)
  }
  assert.throws(() => currentStyleTokens(schema, [{ ...role, owner: 'wd-button' }], [accepted], {}), /生产准入缺少真实 role/)
  assert.throws(() => currentStyleTokens(schema, [{ ...role, targets: [] }], [accepted], {}), /生产准入缺少真实 role/)
  for (const key of ['value', 'defaultValue']) {
    for (const value of ['#fff', '#000', null, undefined]) {
      assert.throws(() => readThemeStyleTable({ version: 1, entries: [{ ...accepted, [key]: value }] }, schema, false), new RegExp('未知字段 ' + key))
    }
  }
  const table = readThemeStyleTable<ThemeStyleAcceptance>({ version: 1, entries: [accepted] }, schema, false)
  const rows = currentStyleTokens(schema, [role], table.entries, {})
  assert.equal(rows.find((entry) => entry.name === 'legacy-bg')!.owner, 'wd-card')
  assert.throws(() => readThemeStyleTable({ version: 1, entries: [{ ...accepted, consumer: 'card.other' }] }, rows, false), /未声明/)
})

test('生产读取缺少 Schema 或 role 索引时明确失败，传入的 Schema 也必须校验', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-current-consumer-'))
  try {
    const components = path.join(dir, 'components')
    fs.mkdirSync(path.join(components, 'wd-card'), { recursive: true })
    fs.mkdirSync(path.join(components, 'wd-button'))
    fs.mkdirSync(path.join(dir, 'styles'))
    assert.throws(() => readBackgroundTokens(components), /ENOENT.*theme-schema\.json/)
    const { schema } = fixture()
    const schemaFile = path.join(dir, 'styles/theme-schema.json')
    fs.writeFileSync(schemaFile, JSON.stringify(schema))
    assert.throws(() => readBackgroundTokens(components), /ENOENT.*theme-uses\.generated\.json/)
    assert.throws(() => readBackgroundTokens(components, schema), /ENOENT.*theme-uses\.generated\.json/)
    schema.tokens['legacy-bg'].owner = 'wd-unknown'
    assert.throws(() => readBackgroundTokens(components, schema), /组件归属不存在.*wd-unknown/)
    fs.writeFileSync(schemaFile, '{"version":1,"tokens":{},"tokens":{}}')
    assert.throws(() => readBackgroundTokens(components), /重复 JSON 字段/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('当前样式文档列出所有直接用途并转义状态，Schema 准入拒绝无效属性', () => {
  const schema: ThemeSchema = {
    version: 1,
    tokens: {
      'button-height-medium': { layer: 'component', owner: 'wd-button', value: '36px', valueType: 'length', cssVar: '--wot-button-height-medium' }
    }
  }
  const roles: IndexedRoleUse[] = ['height', 'line-height'].map((property) => ({
    owner: 'wd-button',
    token: 'button-height-medium',
    consumer: 'button.root',
    property,
    selector: '.wd-button',
    targets: ['web-vdom']
  }))
  const accepted: ThemeStyleAcceptance[] = roles.map((role) => ({
    token: role.token,
    consumer: role.consumer,
    property: role.property,
    selector: role.selector,
    target: 'web-vdom',
    node: 'button',
    state: 'medium|large',
    sourceSHA256: 'a'.repeat(64),
    report: 'test.json'
  }))
  const table = readThemeStyleTable<ThemeStyleAcceptance>({ version: 1, entries: accepted }, schema, false)
  const rows = currentStyleTokens(schema, roles, table.entries, {})
  assert.deepEqual(rows[0].properties, ['height', 'line-height'])
  assert.deepEqual(rows[0].consumers![0].properties, ['height', 'line-height'])
  assert.equal(rows[0].value, '36px')
  const doc = backgroundTable(rows)
  assert.ok(doc.startsWith('# 组件 CSS 变量') && doc.includes('height、line-height'))
  assert.ok(backgroundTable([{ ...rows[0], state: accepted[0].state }]).includes('medium\\|large'))
  for (const property of ['', 'lineHeight', 'height|line-height']) {
    assert.throws(() => readThemeStyleTable({ version: 1, entries: [{ ...accepted[0], property }] }, schema, false), /无效的/)
  }
  assert.throws(() => readThemeStyleTable({ version: 1, entries: [...accepted, accepted[0]] }, schema, false), /重复消费/)
  assert.throws(() => readThemeStyleTable({ version: 1, entries: [{ ...accepted[0], value: '44px' }] }, schema, false), /未知字段 value/)
})

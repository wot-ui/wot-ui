import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addRoleDefinition,
  checkAcceptanceRoleCoverage,
  linkRoleUse,
  resolveRoleReference,
  stableUsesForToken,
  validateRoleMarkers,
  type RoleReference,
  type StableRoleUse
} from '../generate-theme-roles'
import { readThemeStyleTable, type ThemeStyleAcceptance } from '../theme-style-assets'
import type { ThemeSchema } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'

const reference = (role: string, property?: string): RoleReference => ({
  owner: 'wd-demo',
  role,
  ...(property ? { property } : {}),
  file: 'components/wd-demo/index.scss',
  line: 7
})

const resolve = (role: string, stableUses: StableRoleUse[] = [], property?: string) =>
  resolveRoleReference({
    reference: reference(role, property),
    ownerKey: 'demo',
    token: 'demo-' + role,
    tokenOwner: 'wd-demo',
    stableUses
  })

const acceptance = (overrides: Partial<ThemeStyleAcceptance> = {}): ThemeStyleAcceptance => ({
  token: 'demo-bg',
  consumer: 'demo.root',
  property: 'background-color',
  selector: '.wd-demo',
  node: 'view',
  state: '常态',
  target: 'web-vdom',
  report: 'report.json',
  sourceSHA256: 'a'.repeat(64),
  ...overrides
})

test('新简单 root role 使用默认 owner.root，不依赖旧消费台账', () => {
  assert.deepEqual(resolve('bg'), {
    owner: 'wd-demo',
    role: 'bg',
    token: 'demo-bg',
    property: 'background-color',
    consumer: 'demo.root',
    consumerDefault: true
  })
})

test('Token owner 错误带 role、Token 和位置', () => {
  assert.throws(
    () =>
      resolveRoleReference({
        reference: reference('bg'),
        ownerKey: 'demo',
        token: 'demo-bg',
        tokenOwner: 'wd-other',
        stableUses: []
      }),
    /wd-demo\.bg Token 归属错误：demo-bg 属于 wd-other，位置 components\/wd-demo\/index\.scss:7/
  )
})

test('重复 role 明确失败', () => {
  const roles = new Map()
  addRoleDefinition(roles, resolve('bg'))
  assert.throws(() => addRoleDefinition(roles, resolve('bg')), /wd-demo 重复 role：bg/)
})

test('多 property 或多 consumer 歧义不静默跳过', () => {
  assert.throws(
    () =>
      resolve('spacing', [
        { property: 'margin-left', consumer: 'demo.root' },
        { property: 'margin-right', consumer: 'demo.root' }
      ]),
    /存在多个稳定 property/
  )
  assert.throws(
    () =>
      resolve('bg', [
        { property: 'background-color', consumer: 'demo.root' },
        { property: 'background-color', consumer: 'demo.panel' }
      ]),
    /存在多个稳定 consumer/
  )
})

test('显式 property 与受控后缀或稳定消费冲突时失败', () => {
  assert.throws(() => resolve('bg', [], 'color'), /与受控后缀 background-color 冲突/)
  assert.throws(
    () => resolve('bg', [{ property: 'margin-left', consumer: 'demo.root' }]),
    /稳定 property margin-left 与受控后缀 background-color 冲突/
  )
  assert.throws(() => resolve('bg', [{ property: 'background-color', consumer: 'demo.root' }], 'color'), /与受控后缀 background-color 冲突/)
})

test('旧 consumer 的全部 properties 都参与歧义判断', () => {
  const row = {
    owner: 'wd-demo',
    name: 'demo-spacing',
    value: '8px',
    node: 'root',
    state: '常态',
    consumers: [
      {
        id: 'demo.root',
        node: 'root',
        state: '常态',
        properties: ['margin-left', 'margin-right']
      }
    ]
  }
  const stable = stableUsesForToken('demo-spacing', [], row)
  assert.equal(stable.length, 2)
  assert.throws(() => resolve('spacing', stable), /存在多个稳定 property（margin-left、margin-right）/)
})

test('缺少真实 SCSS 消费与默认 consumer selector 漂移失败', () => {
  const definition = resolve('bg')
  assert.throws(() => validateRoleMarkers('wd-demo', [definition], []), /没有真实 SCSS 消费/)
  assert.throws(() => validateRoleMarkers('wd-demo', [definition], [{ ...definition, selector: '.wd-demo__title' }]), /默认 consumer 为 demo\.root/)
})

test('缺少准入证据或 consumer 漂移失败', () => {
  const definition = resolve('bg')
  assert.throws(
    () =>
      linkRoleUse({
        owner: 'wd-demo',
        definition,
        selector: '.wd-demo',
        acceptance: [],
        legacyBackgrounds: new Set(),
        preview: false
      }),
    /缺少准入证据/
  )
  assert.throws(
    () =>
      linkRoleUse({
        owner: 'wd-demo',
        definition,
        selector: '.wd-demo',
        acceptance: [acceptance({ consumer: 'demo.panel' })],
        legacyBackgrounds: new Set(),
        preview: false
      }),
    /缺少准入证据/
  )
})

const schema: ThemeSchema = {
  version: 1,
  tokens: {
    'demo-bg': { layer: 'component', valueType: 'color', value: '#fff', owner: 'wd-demo', cssVar: '--wot-demo-bg' },
    surface: { layer: 'semantic', valueType: 'color', value: '#fff' }
  }
}

test('Schema 准入读取保留平台、摘要、字段、节点与模板校验', () => {
  const entry = acceptance()
  assert.deepEqual(readThemeStyleTable({ version: 1, entries: [entry] }, schema, false).entries, [entry])
  const invalid: Record<string, unknown>[] = [
    { token: 'missing-bg' },
    { token: 'surface' },
    { consumer: '' },
    { consumer: 'demo.root extra' },
    { property: 'backgroundColor' },
    { property: '' },
    { selector: '.wd-other' },
    { selector: '.wd-demo .child' },
    { node: 'canvas' },
    { state: '' },
    { target: 'unsupported' },
    { report: '../outside.txt' },
    { sourceSHA256: 'stale' },
    { unexpected: true },
    { template: '../other.vue' },
    { via: 'style-resolver' },
    { via: 'component-root', component: 'bad-component' },
    { via: 'component-root', component: 'wd-child', outputs: [] }
  ]
  for (const override of invalid)
    assert.throws(() => readThemeStyleTable({ version: 1, entries: [{ ...entry, ...override }] }, schema, false), /主题样式/)
  assert.throws(() => readThemeStyleTable({ version: 1, entries: [entry, entry] }, schema, false), /重复消费/)
  assert.throws(() => readThemeStyleTable({ version: 1, entries: [], extra: true }, schema, false), /未知字段/)
})

test('Schema 准入必须再与真实 role、selector、模板及平台双向关联', () => {
  const entry = acceptance()
  const role = linkRoleUse({
    owner: 'wd-demo',
    definition: resolve('bg'),
    selector: '.wd-demo',
    acceptance: [entry],
    legacyBackgrounds: new Set(),
    preview: false
  })
  checkAcceptanceRoleCoverage([entry], [role])
  for (const override of [
    { consumer: 'demo.other' },
    { property: 'color' },
    { selector: '.wd-demo--other' },
    { template: 'internal.vue' },
    { targets: [] }
  ]) {
    assert.throws(() => checkAcceptanceRoleCoverage([entry], [{ ...role, ...override }]), /准入缺少对应真实 role/)
  }
})

test('显式仅具体值契约保留回退且不产生 CSS 准入', () => {
  const definition = { ...resolve('bg'), concreteOnly: true as const }
  const role = linkRoleUse({ owner: 'wd-demo', definition, selector: '.wd-demo', acceptance: [], legacyBackgrounds: new Set(), preview: false })
  assert.deepEqual(role.targets, [])
  assert.equal(role.unaccepted, true)
  assert.throws(
    () =>
      linkRoleUse({ owner: 'wd-demo', definition, selector: '.wd-demo', acceptance: [acceptance()], legacyBackgrounds: new Set(), preview: false }),
    /仅具体值契约不能包含 CSS 准入/
  )
})

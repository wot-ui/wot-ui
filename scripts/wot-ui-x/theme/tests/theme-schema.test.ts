import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { analyseThemeSchema, parseThemeSchema } from '../theme-schema'
import { normalizeThemeBaseline, withClassicTabsDefaults } from '../theme-baseline'
import type { ThemeSchema } from '../../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'

function example(): ThemeSchema {
  return {
    version: 1,
    tokens: {
      'blue-6': { layer: 'base', valueType: 'color', value: '#123456' },
      'blue-5': { layer: 'base', valueType: 'color', value: '#abcdef' },
      'primary-6': { layer: 'semantic', valueType: 'color', value: { ref: 'blue-6' }, modes: { dark: { ref: 'blue-5' } } },
      'button-primary-bg': {
        layer: 'component',
        valueType: 'color',
        value: { ref: 'primary-6' },
        owner: 'wd-button',
        cssVar: '--wot-button-primary-bg'
      }
    }
  }
}

test('完整 X Schema 校验与拓扑排序，默认值仅兼容 Table 方向等价写法', () => {
  const root = path.resolve(__dirname, '../../../..')
  const schema = JSON.parse(fs.readFileSync(path.join(root, 'uni-app-x/uni_modules/wot-ui-x/styles/theme-schema.json'), 'utf8'))
  const directories = fs.readdirSync(path.join(root, 'uni-app-x/uni_modules/wot-ui-x/components')).filter((name) => name.startsWith('wd-'))
  const baseline = JSON.parse(fs.readFileSync(path.join(root, 'scripts/wot-ui-x/theme/fixtures/theme-default-baseline.json'), 'utf8'))
  const result = analyseThemeSchema(schema, directories)
  for (const mode of ['light', 'dark'] as const) {
    assert.equal(result.orders[mode].length, 1544)
    assert.equal(new Set(result.orders[mode]).size, 1544)
    assert.deepEqual(normalizeThemeBaseline(result.defaults[mode]), withClassicTabsDefaults(baseline[mode]))
    assert.ok(result.orders[mode].indexOf(mode === 'light' ? 'blue-6' : 'blue-5') < result.orders[mode].indexOf('primary-6'))
  }
})

test('缺失引用指出完整来源链；被明暗覆盖的默认表达式也必须检查', () => {
  const schema = example()
  schema.tokens['primary-6'].value = { ref: 'missing' }
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /primary-6 -> missing/)
  schema.tokens['primary-6'].modes = { light: '#123456', dark: '#abcdef' }
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /缺失引用.*primary-6 -> missing/)
})

test('默认和暗色专有循环均阻止生成，不能靠排序碰巧避开', () => {
  const schema = example()
  schema.tokens['blue-6'].value = { ref: 'blue-5' }
  schema.tokens['blue-5'].value = { ref: 'blue-6' }
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /循环依赖.*blue-5 -> blue-6 -> blue-5/)
  const dark = example()
  dark.tokens['primary-6'].modes = { dark: { ref: 'primary-6' } }
  assert.throws(() => analyseThemeSchema(dark, ['wd-button']), /dark.*循环依赖.*primary-6 -> primary-6/)
})

test('重复 CSS 名称、错误归属和基础/语义伪造 CSS 入口均失败', () => {
  const duplicate = example()
  duplicate.tokens['button-other'] = { ...duplicate.tokens['button-primary-bg'] }
  assert.throws(() => analyseThemeSchema(duplicate, ['wd-button']), /button-other.*重复 CSS 名称/)
  const owner = example()
  owner.tokens['button-primary-bg'].owner = 'wd-missing'
  assert.throws(() => analyseThemeSchema(owner, ['wd-button']), /button-primary-bg.*归属不存在/)
  const semantic = example()
  semantic.tokens['primary-6'].cssVar = '--wot-primary-6'
  assert.throws(() => analyseThemeSchema(semantic, ['wd-button']), /基础\/语义.*不得声明/)
})

test('层级反向依赖与 themeVars 别名碰撞均失败', () => {
  const schema = example()
  schema.tokens['primary-6'].value = { ref: 'button-primary-bg' }
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /反向层级依赖.*primary-6 -> button-primary-bg/)
  const aliases = example()
  aliases.tokens['n-05'] = { layer: 'base', valueType: 'length', value: '2px' }
  aliases.tokens.n05 = { layer: 'base', valueType: 'length', value: '4px' }
  assert.throws(() => analyseThemeSchema(aliases, ['wd-button']), /重复 themeVars 名称 n05/)
  const sassAliases = example()
  sassAliases.tokens['n-5'] = { layer: 'base', valueType: 'length', value: '5px' }
  sassAliases.tokens.n_5 = { layer: 'base', valueType: 'length', value: '6px' }
  assert.throws(() => analyseThemeSchema(sassAliases, ['wd-button']), /重复 Sass 名称/)
})

test('拒绝类别漂移、不支持的表达式、嵌套变量和未知字段', () => {
  const schema = example()
  schema.tokens['button-primary-bg'].value = '12px'
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /button-primary-bg.*不符合值类别 color/)
  schema.tokens['button-primary-bg'].value = 'var(--other, #123456)'
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /button-primary-bg.*变量引用/)
  schema.tokens['button-primary-bg'].valueType = 'css'
  schema.tokens['button-primary-bg'].value = 'runCode(1)'
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /不支持的 CSS 表达式 runCode/)
  schema.tokens['button-primary-bg'].value = 'calc(1px'
  assert.throws(() => analyseThemeSchema(schema, ['wd-button']), /CSS 括号不平衡/)
  assert.throws(() => analyseThemeSchema({ ...example(), accidentalField: true }, ['wd-button']), /未知字段 accidentalField/)
  assert.throws(
    () => analyseThemeSchema({ version: 1, tokens: { bad: { ...example().tokens['blue-6'], value: { ref: 'blue-6', concat: [] } } } }, []),
    /未知字段 concat/
  )
})

test('Schema 源 JSON 的重复字段不能被 JSON.parse 静默覆盖', () => {
  assert.throws(() => parseThemeSchema('{"version":1,"tokens":{},"tokens":{}}'), /tokens.*重复 JSON 字段/)
  assert.throws(() => parseThemeSchema('{"version":1,"tokens":{"same":{},"same":{}}}'), /same.*重复 JSON 字段/)
  assert.deepEqual(parseThemeSchema('{"version":1,"tokens":{}}'), { version: 1, tokens: {} })
})

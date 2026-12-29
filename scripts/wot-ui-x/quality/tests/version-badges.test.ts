import assert from 'node:assert/strict'
import test from 'node:test'
import { checkVersionBadgeParity, isValidVersionMarker, scanDocVersionBadges } from '../version-badges'

test('校验版本标记格式并跳过代码块与行内代码', () => {
  assert.equal(isValidVersionMarker('2.5.1'), true)
  assert.equal(isValidVersionMarker('$LOWEST_VERSION$'), true)
  assert.equal(isValidVersionMarker('2.5'), false)
  assert.equal(isValidVersionMarker('latest'), false)

  const doc = [
    '| slidable ^(2.5.1) | desc | `string` | `auto` |',
    '| line-color ^($LOWEST_VERSION$) | desc | `string` | `""` |',
    'inline `^(invalid)` and `<Badge />` should be ignored',
    '```md',
    '| fake ^(invalid) | <Badge type="tip" text="v2.5.1" /> |',
    '```'
  ].join('\n')

  const result = scanDocVersionBadges(doc)
  assert.deepEqual(
    result.entries.map(({ apiName, version }) => ({ apiName, version })),
    [
      { apiName: 'slidable', version: '2.5.1' },
      { apiName: 'line-color', version: '$LOWEST_VERSION$' }
    ]
  )
  assert.deepEqual(result.invalidMarkers, [])
  assert.deepEqual(result.rawBadgeLines, [])
})

test('校验中英文 X 文档版本徽标一致并拦截手写 Badge 与非法标记', () => {
  const zh = '| slidable ^(2.5.1) | 导航布局 | `TabsSlidable` | `auto` |'
  const en = '| slidable ^(2.5.1) | Navigation layout | `TabsSlidable` | `auto` |'
  assert.deepEqual(checkVersionBadgeParity('tabs', zh, en), [])

  const mismatch = checkVersionBadgeParity('tabs', zh, '| slidable | Navigation layout | `TabsSlidable` | `auto` |')
  assert.equal(mismatch.length, 1)
  assert.match(mismatch[0], /slidable@2\.5\.1/)

  const invalid = checkVersionBadgeParity('tabs', '| foo ^(2.5) | <Badge type="tip" text="v2.5.1" /> |', '')
  assert.equal(invalid.length, 2)
})

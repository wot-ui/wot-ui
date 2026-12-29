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

test('识别多反引号行内代码且不漏报代码外的真实 Badge', () => {
  const doc = [
    '| badge-props ^(2.5.1) | see `` prefix `x` ^(invalid) `` and `` prefix `x` <Badge /> `` and ``` ``^(invalid)`` ``` |',
    '| real-badge | `` prefix `code` `` <Badge type="tip" text="v2.5.1" /> |'
  ].join('\n')
  const result = scanDocVersionBadges(doc)
  assert.deepEqual(
    result.entries.map(({ apiName, version }) => ({ apiName, version })),
    [{ apiName: 'badge-props', version: '2.5.1' }]
  )
  assert.deepEqual(result.invalidMarkers, [])
  assert.deepEqual(result.rawBadgeLines, [2])
})

test('拒绝空标记 ^() 与带空白标记 ^( 2.5.1 )', () => {
  assert.equal(isValidVersionMarker(''), false)
  assert.equal(isValidVersionMarker(' 2.5.1 '), false)

  const doc = ['| a ^() | empty |', '| b ^( 2.5.1 ) | padded |'].join('\n')
  const result = scanDocVersionBadges(doc)
  assert.deepEqual(result.invalidMarkers, [
    { line: 1, raw: '^()' },
    { line: 2, raw: '^( 2.5.1 )' }
  ])
  const issues = checkVersionBadgeParity('tabs', doc, '')
  assert.equal(issues.length, 2)
})

test('正确跳过波浪线与变长围栏代码块，并继续审计闭合后的内容', () => {
  const doc = [
    '~~~md',
    '| tilde ^(invalid) | <Badge type="tip" text="v2.5.1" /> |',
    '```',
    '| still-in-tilde ^(invalid) | <Badge type="tip" text="v2.5.1" /> |',
    '~~~',
    '| after-tilde ^(2.5.1) | ok |',
    '````md',
    '```',
    '| still-in-4ticks ^(invalid) | <Badge type="tip" text="v2.5.1" /> |',
    '````',
    '| after-4ticks ^(2.5.1) | ok |'
  ].join('\n')
  const result = scanDocVersionBadges(doc)
  assert.deepEqual(
    result.entries.map(({ apiName, version }) => ({ apiName, version })),
    [
      { apiName: 'after-tilde', version: '2.5.1' },
      { apiName: 'after-4ticks', version: '2.5.1' }
    ]
  )
  assert.deepEqual(result.invalidMarkers, [])
  assert.deepEqual(result.rawBadgeLines, [])
})

test('正文跨语言不同行号等价匹配且重复标记不被 Set 吞掉', () => {
  const zhProse = ['## 基本用法', '', '新增特性 ^(2.5.1)'].join('\n')
  const enProse = ['## Basic Usage', '', '', '', '', 'Added feature ^(2.5.1)'].join('\n')
  assert.deepEqual(checkVersionBadgeParity('tabs', zhProse, enProse), [])

  const zhDupProse = ['## 基本用法', '特性一 ^(2.5.1)', '特性二 ^(2.5.1)'].join('\n')
  const enSingleProse = ['## Basic Usage', 'Feature one ^(2.5.1)'].join('\n')
  const proseDupIssues = checkVersionBadgeParity('tabs', zhDupProse, enSingleProse)
  assert.ok(proseDupIssues.length >= 1)

  const zhDupRow = ['## Tabs Attributes', '| slidable ^(2.5.1) | a |', '| slidable ^(2.5.1) | b |'].join('\n')
  const enSingleRow = ['## Tabs Attributes', '| slidable ^(2.5.1) | a |'].join('\n')
  const rowDupIssues = checkVersionBadgeParity('tabs', zhDupRow, enSingleRow)
  assert.ok(rowDupIssues.length >= 1)
})

test('区分不同 API 章节的同名键并稳定对齐中英文章节标题', () => {
  const zhTabs = ['## Tabs Attributes', '| custom-class ^(2.5.1) | 类名 |'].join('\n')
  const enTab = ['## Tab Attributes', '| custom-class ^(2.5.1) | Class |'].join('\n')
  const crossSectionIssues = checkVersionBadgeParity('tabs', zhTabs, enTab)
  assert.equal(crossSectionIssues.length, 2)
  assert.ok(crossSectionIssues.some((msg) => msg.includes('tabs attributes::custom-class@2.5.1')))
  assert.ok(crossSectionIssues.some((msg) => msg.includes('tab attributes::custom-class@2.5.1')))

  const zhBoth = ['## Tabs Attributes', '| custom-class ^(2.5.1) | a |', '## Tab Attributes', '| custom-class ^(2.5.1) | b |'].join('\n')
  const enOnlyTabs = ['## Tabs Attributes', '| custom-class ^(2.5.1) | a |'].join('\n')
  const bothIssues = checkVersionBadgeParity('tabs', zhBoth, enOnlyTabs)
  assert.equal(bothIssues.length, 1)
  assert.ok(bothIssues[0].includes('tab attributes::custom-class@2.5.1'))

  const zhLocalized = [
    '## Tabs 属性',
    '| line-color ^(2.5.1) | a |',
    '## Tab 属性',
    '| title ^(2.5.1) | b |',
    '## Tabs 外部样式类',
    '| custom-class ^(2.5.1) | c |',
    '## 外部样式类',
    '| root-class ^(2.5.1) | d |',
    '### 点击事件',
    '说明 ^(2.5.1)'
  ].join('\n')
  const enLocalized = [
    '## Tabs Attributes',
    '| line-color ^(2.5.1) | a |',
    '## Tab Attributes',
    '| title ^(2.5.1) | b |',
    '## Tabs External Style Classes',
    '| custom-class ^(2.5.1) | c |',
    '## External Style Classes',
    '| root-class ^(2.5.1) | d |',
    '### Click Event',
    'Note ^(2.5.1)'
  ].join('\n')
  assert.deepEqual(checkVersionBadgeParity('tabs', zhLocalized, enLocalized), [])
})

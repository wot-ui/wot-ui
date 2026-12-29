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

test('按列表容器相对缩进识别围栏，且不误判普通四空格缩进块', () => {
  const doc = [
    '- example',
    '',
    '    ```md',
    '    example ^(2.5.1)',
    '    ^(invalid) <Badge />',
    '    ```',
    '',
    'outside ^(2.5.1)',
    '',
    '- outer',
    '  - inner',
    '      ~~~md',
    '      ```',
    '      nested ^(invalid) <Badge />',
    '      ~~~',
    '',
    'after-nested ^(2.5.1)',
    '',
    'normal paragraph',
    '',
    '    ```md',
    '',
    'after-indented ^(2.5.1)'
  ].join('\n')

  const result = scanDocVersionBadges(doc)
  assert.deepEqual(result.invalidMarkers, [])
  assert.deepEqual(result.rawBadgeLines, [])
  assert.deepEqual(
    result.entries.map(({ line, apiName, version }) => ({ line, apiName, version })),
    [
      { line: 8, apiName: 'prose', version: '2.5.1' },
      { line: 17, apiName: 'prose', version: '2.5.1' },
      { line: 23, apiName: 'prose', version: '2.5.1' }
    ]
  )
})

test('更新章节后仍扫描 ATX 标题行中的有效标记、非法标记与手写 Badge', () => {
  const missing = checkVersionBadgeParity('tabs', '## Title ^(2.5.1)', '')
  assert.equal(missing.length, 1)
  assert.match(missing[0], /prose@2\.5\.1/)

  assert.deepEqual(checkVersionBadgeParity('tabs', '## 标题 ^(2.5.1)', '## Title ^(2.5.1)'), [])

  const badHeading = scanDocVersionBadges('## Heading ^(invalid) <Badge />')
  assert.deepEqual(badHeading.invalidMarkers, [{ line: 1, raw: '^(invalid)' }])
  assert.deepEqual(badHeading.rawBadgeLines, [1])
  assert.deepEqual(badHeading.entries, [])

  const codeInHeading = scanDocVersionBadges('## Heading `^(invalid)` `<Badge />`')
  assert.deepEqual(codeInHeading.invalidMarkers, [])
  assert.deepEqual(codeInHeading.rawBadgeLines, [])
  assert.deepEqual(codeInHeading.entries, [])

  const sectionHeading = checkVersionBadgeParity('tabs', '## Tabs Attributes ^(2.5.1)', '## Tab Attributes ^(2.5.1)')
  assert.equal(sectionHeading.length, 2)
})

test('未识别的表格章节不得静默合并，ASCII 类型章节精确对齐', () => {
  const zhAlpha = ['## Alpha Data Types', '| custom-class ^(2.5.1) | a |'].join('\n')
  const enBeta = ['## Beta Data Types', '| custom-class ^(2.5.1) | b |'].join('\n')
  const unknownIssues = checkVersionBadgeParity('tabs', zhAlpha, enBeta)
  assert.equal(unknownIssues.length, 2)
  assert.ok(unknownIssues.some((msg) => msg.includes('alpha data types::custom-class@2.5.1')))
  assert.ok(unknownIssues.some((msg) => msg.includes('beta data types::custom-class@2.5.1')))

  const zhPayload = ['## ActionSheetSelectPayload', '| name ^(2.5.1) | a |'].join('\n')
  const enPayload = ['## ActionSheetSelectPayload', '| name ^(2.5.1) | a |'].join('\n')
  assert.deepEqual(checkVersionBadgeParity('action-sheet', zhPayload, enPayload), [])

  const zhUnmapped = ['## 格式化令牌', '| DD ^(2.5.1) | 天 |'].join('\n')
  const enUnmapped = ['## Format Tokens', '| DD ^(2.5.1) | Day |'].join('\n')
  const unmappedIssues = checkVersionBadgeParity('count-down', zhUnmapped, enUnmapped)
  assert.equal(unmappedIssues.length, 2)
})

test('分隔线不建立列表状态，其后的两空格围栏闭合后继续审计外部标记', () => {
  for (const hr of ['- - -', '* * *']) {
    const zh = [hr, '', '  ```md', '  literal ^(2.5.1)', '```', '', 'outside ^(2.5.1)'].join('\n')
    const en = [hr, '', '  ```md', '  literal ^(2.5.1)', '```', '', 'outside'].join('\n')
    const scanned = scanDocVersionBadges(zh)
    assert.deepEqual(scanned.invalidMarkers, [])
    assert.deepEqual(scanned.rawBadgeLines, [])
    assert.deepEqual(
      scanned.entries.map(({ line, apiName, version }) => ({ line, apiName, version })),
      [{ line: 7, apiName: 'prose', version: '2.5.1' }]
    )
    const parity = checkVersionBadgeParity('tabs', zh, en)
    assert.equal(parity.length, 1)
    assert.match(parity[0], /prose@2\.5\.1/)
  }
})

test('非 1 起始有序列表不中断段落，其后的缩进围栏闭合后继续审计外部标记', () => {
  const zh = ['text', '2. item', '', '   ```md', '   literal ^(2.5.1)', '```', '', 'outside ^(2.5.1)'].join('\n')
  const en = ['text', '2. item', '', '   ```md', '   literal ^(2.5.1)', '```', '', 'outside'].join('\n')
  const scanned = scanDocVersionBadges(zh)
  assert.deepEqual(scanned.invalidMarkers, [])
  assert.deepEqual(scanned.rawBadgeLines, [])
  assert.deepEqual(
    scanned.entries.map(({ line, apiName, version }) => ({ line, apiName, version })),
    [{ line: 8, apiName: 'prose', version: '2.5.1' }]
  )
  const parity = checkVersionBadgeParity('tabs', zh, en)
  assert.equal(parity.length, 1)
  assert.match(parity[0], /prose@2\.5\.1/)

  for (const validList of [
    ['text', '1. item', '', '    ```md', '    literal ^(2.5.1)', '    ```', '', 'outside ^(2.5.1)'].join('\n'),
    ['text', '', '2. item', '', '    ```md', '    literal ^(2.5.1)', '    ```', '', 'outside ^(2.5.1)'].join('\n')
  ]) {
    const res = scanDocVersionBadges(validList)
    assert.deepEqual(res.invalidMarkers, [])
    assert.deepEqual(res.rawBadgeLines, [])
    assert.deepEqual(
      res.entries.map(({ apiName, version }) => ({ apiName, version })),
      [{ apiName: 'prose', version: '2.5.1' }]
    )
  }
})

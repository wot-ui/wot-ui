import assert from 'node:assert/strict'
import test from 'node:test'
import { checkVersionBadgeParity, checkVersionBadgeRange, isValidVersionMarker, scanDocVersionBadges } from '../version-badges'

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

test('版本范围允许 X 首发基线与当前版本并拦截明确越界', () => {
  const doc = [
    '| slidable ^(2.5.1) | 首发后新增 | `TabsSlidable` | `auto` |',
    '| line-color ^($LOWEST_VERSION$) | 待发布 | `string` | `""` |',
    '| baseline ^(2.5.0) | 基线版本 | `string` | - |',
    '| current ^(2.6.0) | 当前版本 | `string` | - |',
    '| inherited ^(2.4.0) | Classic 版本 | `string` | - |',
    '| future ^(2.7.0) | 超出当前版本 | `string` | - |'
  ].join('\n')
  const issues = checkVersionBadgeRange('tabs', doc, '2.6.0')
  assert.equal(issues.length, 2)
  assert.match(issues[0], /第 5 行 inherited@2\.4\.0 早于 X 首发基线 2\.5\.0/)
  assert.match(issues[1], /第 6 行 future@2\.7\.0 晚于当前 X 包版本 2\.6\.0/)
  assert.deepEqual(checkVersionBadgeRange('tabs', doc.split('\n').slice(0, 2).join('\n'), '2.5.1'), [])
})

test('预发布渠道按 alpha、beta、rc、正式版顺序比较且序号按数值排序', () => {
  const versions = ['2.5.1', '2.6.0-alpha.0', '2.6.0-alpha.2', '2.6.0-alpha.10', '2.6.0-beta.0', '2.6.0-rc.1', '2.6.0']
  for (const [currentIndex, currentVersion] of versions.entries()) {
    for (const [badgeIndex, badgeVersion] of versions.entries()) {
      const issues = checkVersionBadgeRange('tabs', `| feature ^(${badgeVersion}) | description |`, currentVersion)
      assert.equal(issues.length, badgeIndex > currentIndex ? 1 : 0, `${badgeVersion} / ${currentVersion}`)
      if (issues.length > 0) assert.ok(issues[0].includes(`晚于当前 X 包版本 ${currentVersion}`))
    }
  }
})

test('版本主次补丁按数值比较并保留首发基线下界', () => {
  for (const version of ['2.5.0-alpha.0', '2.4.99', '1.99.99']) {
    assert.match(checkVersionBadgeRange('tabs', `feature ^(${version})`, '2.6.0')[0], /早于 X 首发基线/)
  }
  for (const [badgeVersion, currentVersion] of [
    ['2.9.0', '2.10.0-alpha.0'],
    ['2.6.9', '2.6.10-beta.0'],
    ['2.99.0', '3.0.0-rc.0'],
    ['2.6.0-alpha.9007199254740992', '2.6.0-alpha.9007199254740993']
  ]) {
    assert.deepEqual(checkVersionBadgeRange('tabs', `feature ^(${badgeVersion})`, currentVersion), [])
    assert.match(checkVersionBadgeRange('tabs', `feature ^(${currentVersion})`, badgeVersion)[0], /晚于当前 X 包版本/)
  }
})

test('仅接受发版流程支持的版本格式并报告包版本错误', () => {
  for (const version of ['02.6.0', '2.06.0', '2.6.00', '2.6.0-beta.01', '2.6.0-preview.0', '2.6.0+build.1']) {
    assert.match(checkVersionBadgeRange('tabs', `feature ^(${version})`, '2.6.0')[0], /不符合 X 发版版本格式/)
  }
  for (const version of ['2.6', '', 'latest', '2.6.0-beta.01']) {
    assert.match(checkVersionBadgeRange('tabs', '', version)[0], /X 包版本 .* 不符合 X 发版版本格式/)
  }
})

test('双语相同错误版本绕过一致性检查仍被范围检查拦截且可重复调用', () => {
  for (const version of ['2.4.0', '2.7.0']) {
    const zh = `| slidable ^(${version}) | 导航布局 |`
    const en = `| slidable ^(${version}) | Navigation layout |`
    assert.deepEqual(checkVersionBadgeParity('tabs', zh, en), [])
    assert.equal(checkVersionBadgeRange('tabs', zh, '2.6.0').length, 1)
    assert.deepEqual(checkVersionBadgeRange('tabs', zh, '2.6.0'), checkVersionBadgeRange('tabs', en, '2.6.0'))
  }
  const valid = '| line-color ^($LOWEST_VERSION$) | 待发布 |'
  assert.deepEqual(checkVersionBadgeRange('tabs', valid, '2.6.0-beta.0'), [])
  assert.deepEqual(checkVersionBadgeRange('tabs', valid, '2.6.0-beta.0'), [])
})

test('版本范围沿用代码过滤且不替代原有格式与双语校验', () => {
  const doc = ['`^(2.4.0)`', '```md', 'feature ^(2.7.0)', '```', '| slidable ^(2.5.1) | desc |'].join('\n')
  assert.deepEqual(checkVersionBadgeRange('tabs', doc, '2.6.0'), [])
  assert.equal(checkVersionBadgeParity('tabs', doc, '').length, 1)
  assert.equal(checkVersionBadgeParity('tabs', 'feature ^(invalid)', '').length, 1)
})

test('范围检查跳过段落外的标准缩进代码块并继续检查块外版本', () => {
  assert.deepEqual(checkVersionBadgeRange('tabs', 'Example:\n\n    feature ^(2.4.0)', '2.6.0'), [])
  for (const code of [
    '    feature ^(2.4.0)\n\n    another ^(2.7.0)\n    ^(invalid) <Badge />',
    '\tfeature ^(2.4.0)\n\t```\n\t^(invalid) <Badge />',
    '- example\n\n      feature ^(2.4.0)\n\n      ^(invalid) <Badge />',
    '-     feature ^(2.4.0)\n      ^(invalid) <Badge />',
    '1. example\n\n       feature ^(2.4.0)\n       ^(invalid) <Badge />',
    '- outer\n  - inner\n\n        feature ^(2.4.0)\n        ^(invalid) <Badge />'
  ]) {
    const doc = `${code}\noutside ^(2.7.0)`
    const result = scanDocVersionBadges(doc)
    assert.deepEqual(result.invalidMarkers, [], code)
    assert.deepEqual(result.rawBadgeLines, [], code)
    assert.deepEqual(
      result.entries.map(({ version }) => version),
      ['2.7.0'],
      code
    )
    assert.match(checkVersionBadgeRange('tabs', doc, '2.6.0')[0], /晚于当前 X 包版本/)
  }
})

test('缩进不能中断已有段落且列表内不足四列的文本仍接受范围检查', () => {
  for (const doc of ['paragraph\n    feature ^(2.4.0)', '- example\n\n    feature ^(2.4.0)']) {
    assert.match(checkVersionBadgeRange('tabs', doc, '2.6.0')[0], /早于 X 首发基线/)
    assert.equal(checkVersionBadgeParity('tabs', doc, '').length, 1)
  }
})

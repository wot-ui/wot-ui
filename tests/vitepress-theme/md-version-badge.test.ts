import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'
import { mdVersionBadgePlugin } from '../../packages/vitepress-theme/src/plugins/md-version-badge'

const repoRoot = resolve(__dirname, '../..')

async function runTransform(code: string, id: string): Promise<string> {
  const plugin = mdVersionBadgePlugin()
  const transform = typeof plugin.transform === 'function' ? plugin.transform : plugin.transform?.handler
  if (!transform) throw new Error('mdVersionBadgePlugin missing transform handler')
  const result = await transform.call({} as never, code, id)
  if (!result) return code
  return typeof result === 'string' ? result : result.code ?? code
}

describe('mdVersionBadgePlugin 对 Wot UI X 文档的转换', () => {
  test('在 X 中英文 Tabs 文档渲染 ^(2.5.1) 徽标并保留 $LOWEST_VERSION$', async () => {
    for (const relPath of ['docs/x/component/tabs.md', 'docs/en-US/x/component/tabs.md']) {
      const fullPath = resolve(repoRoot, relPath)
      const source = readFileSync(fullPath, 'utf8')
      const transformed = await runTransform(source, fullPath)
      const renderedBadges = transformed.match(/<Badge type="tip" text="v2\.5\.1" \/>/g) ?? []
      expect(renderedBadges).toHaveLength(12)
      expect(transformed).toContain('line-color ^($LOWEST_VERSION$)')
      expect(transformed).not.toContain('^(2.5.1)')
    }
  })

  test('不在基准 X Search 文档注入徽标', async () => {
    for (const relPath of ['docs/x/component/search.md', 'docs/en-US/x/component/search.md']) {
      const fullPath = resolve(repoRoot, relPath)
      const source = readFileSync(fullPath, 'utf8')
      const transformed = await runTransform(source, fullPath)
      expect(transformed).toBe(source)
      expect(transformed).not.toContain('<Badge')
    }
  })

  test('跳过行内代码与围栏代码块', async () => {
    const sample = ['| slidable ^(2.5.1) | desc |', 'inline `^(2.5.1)` stays literal', '```md', '| fenced ^(2.5.1) | stays literal |', '```'].join(
      '\n'
    )
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toContain('| slidable <Badge type="tip" text="v2.5.1" /> | desc |')
    expect(transformed).toContain('inline `^(2.5.1)` stays literal')
    expect(transformed).toContain('| fenced ^(2.5.1) | stays literal |')
  })

  test('行内代码中包含 Badge 时正常转换标记，同时跳过手写 Badge 标签', async () => {
    const sample = ['| badge-props ^(2.5.1) | desc | `Partial<BadgeProps>` | - |', '| manual ^(2.5.1) | <Badge type="tip" text="v2.5.1" /> |'].join(
      '\n'
    )
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toContain('| badge-props <Badge type="tip" text="v2.5.1" /> | desc | `Partial<BadgeProps>` | - |')
    expect(transformed).toContain('| manual ^(2.5.1) | <Badge type="tip" text="v2.5.1" /> |')
  })

  test('正确处理多反引号行内代码而不破坏标记与 Badge 检测', async () => {
    const sample = [
      '| prop ^(2.5.1) | see `` prefix `x` ^(2.5.1) `` and `` prefix `x` <Badge /> `` and ``` ``^(2.5.1)`` ``` |',
      '| real-badge ^(2.5.1) | `` prefix `code` `` <Badge type="tip" text="v2.5.1" /> |'
    ].join('\n')
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe(
      [
        '| prop <Badge type="tip" text="v2.5.1" /> | see `` prefix `x` ^(2.5.1) `` and `` prefix `x` <Badge /> `` and ``` ``^(2.5.1)`` ``` |',
        '| real-badge ^(2.5.1) | `` prefix `code` `` <Badge type="tip" text="v2.5.1" /> |'
      ].join('\n')
    )
  })

  test('空标记与带空白标记保持原样不渲染', async () => {
    const sample = '| empty ^() | padded ^( 2.5.1 ) |'
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe(sample)
  })

  test('正确处理波浪线围栏、变长围栏与行首多反引号行内代码', async () => {
    const sample = [
      '~~~md',
      '| tilde ^(2.5.1) | stays literal |',
      '```',
      '| still-in-tilde ^(2.5.1) | stays literal |',
      '~~~',
      '| after-tilde ^(2.5.1) | transformed |',
      '````md',
      '```',
      '| still-in-4ticks ^(2.5.1) | stays literal |',
      '````',
      '| after-4ticks ^(2.5.1) | transformed |',
      '``` `^(2.5.1)` ``` and real ^(2.5.1)'
    ].join('\n')
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe(
      [
        '~~~md',
        '| tilde ^(2.5.1) | stays literal |',
        '```',
        '| still-in-tilde ^(2.5.1) | stays literal |',
        '~~~',
        '| after-tilde <Badge type="tip" text="v2.5.1" /> | transformed |',
        '````md',
        '```',
        '| still-in-4ticks ^(2.5.1) | stays literal |',
        '````',
        '| after-4ticks <Badge type="tip" text="v2.5.1" /> | transformed |',
        '``` `^(2.5.1)` ``` and real <Badge type="tip" text="v2.5.1" />'
      ].join('\n')
    )
  })

  test('双反引号内的 Badge 与标记示例保持字面量', async () => {
    const sample = '`` `<Badge />` ^(2.5.1) `` and real ^(2.5.1)'
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe('`` `<Badge />` ^(2.5.1) `` and real <Badge type="tip" text="v2.5.1" />')
  })

  test('按列表容器相对缩进识别围栏，且不将独立四空格缩进块误判为围栏', async () => {
    const sample = [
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
      '      nested ^(2.5.1)',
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
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe(
      [
        '- example',
        '',
        '    ```md',
        '    example ^(2.5.1)',
        '    ^(invalid) <Badge />',
        '    ```',
        '',
        'outside <Badge type="tip" text="v2.5.1" />',
        '',
        '- outer',
        '  - inner',
        '      ~~~md',
        '      ```',
        '      nested ^(2.5.1)',
        '      ~~~',
        '',
        'after-nested <Badge type="tip" text="v2.5.1" />',
        '',
        'normal paragraph',
        '',
        '    ```md',
        '',
        'after-indented <Badge type="tip" text="v2.5.1" />'
      ].join('\n')
    )
  })

  test('分隔线不建立列表状态，其后的两空格缩进围栏正常闭合', async () => {
    for (const hr of ['- - -', '* * *']) {
      const sample = [hr, '', '  ```md', '  literal ^(2.5.1)', '```', '', 'outside ^(2.5.1)'].join('\n')
      const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
      expect(transformed).toBe([hr, '', '  ```md', '  literal ^(2.5.1)', '```', '', 'outside <Badge type="tip" text="v2.5.1" />'].join('\n'))
    }
  })

  test('非 1 起始有序列表不中断段落，其后的缩进围栏正常闭合', async () => {
    const interrupted = ['text', '2. item', '', '   ```md', '   literal ^(2.5.1)', '```', '', 'outside ^(2.5.1)'].join('\n')
    const transformed = await runTransform(interrupted, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe(
      ['text', '2. item', '', '   ```md', '   literal ^(2.5.1)', '```', '', 'outside <Badge type="tip" text="v2.5.1" />'].join('\n')
    )

    const startOne = ['text', '1. item', '', '    ```md', '    literal ^(2.5.1)', '    ```', '', 'outside ^(2.5.1)'].join('\n')
    expect(await runTransform(startOne, '/repo/docs/x/component/tabs.md')).toBe(
      ['text', '1. item', '', '    ```md', '    literal ^(2.5.1)', '    ```', '', 'outside <Badge type="tip" text="v2.5.1" />'].join('\n')
    )

    const afterBlank = ['text', '', '2. item', '', '    ```md', '    literal ^(2.5.1)', '    ```', '', 'outside ^(2.5.1)'].join('\n')
    expect(await runTransform(afterBlank, '/repo/docs/x/component/tabs.md')).toBe(
      ['text', '', '2. item', '', '    ```md', '    literal ^(2.5.1)', '    ```', '', 'outside <Badge type="tip" text="v2.5.1" />'].join('\n')
    )
  })

  test('标准缩进代码块保留字面量且块内围栏不影响块外徽标', async () => {
    for (const code of [
      'Example:\n\n    feature ^(2.4.0)\n\n    another ^(2.7.0)\n    ^(invalid) <Badge />',
      '\tfeature ^(2.4.0)\n\t```\n\t^(invalid) <Badge />',
      '- example\n\n      feature ^(2.4.0)\n\n      ^(invalid) <Badge />',
      '-     feature ^(2.4.0)\n      ^(invalid) <Badge />',
      '1. example\n\n       feature ^(2.4.0)\n       ^(invalid) <Badge />',
      '- outer\n  - inner\n\n        feature ^(2.4.0)\n        ^(invalid) <Badge />'
    ]) {
      expect(await runTransform(`${code}\noutside ^(2.5.1)`, '/repo/docs/x/component/tabs.md')).toBe(
        `${code}\noutside <Badge type="tip" text="v2.5.1" />`
      )
    }
  })

  test('缩进不能中断已有段落且列表内不足四列的文本仍渲染徽标', async () => {
    for (const prefix of ['paragraph\n    ', '- example\n\n    ']) {
      expect(await runTransform(`${prefix}feature ^(2.5.1)`, '/repo/docs/x/component/tabs.md')).toBe(
        `${prefix}feature <Badge type="tip" text="v2.5.1" />`
      )
    }
  })
})

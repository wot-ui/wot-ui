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

describe('mdVersionBadgePlugin on Wot UI X docs', () => {
  test('renders ^(2.5.1) badges in X zh-CN and en-US Tabs docs while preserving $LOWEST_VERSION$', async () => {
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

  test('does not inject badges into baseline X Search docs', async () => {
    for (const relPath of ['docs/x/component/search.md', 'docs/en-US/x/component/search.md']) {
      const fullPath = resolve(repoRoot, relPath)
      const source = readFileSync(fullPath, 'utf8')
      const transformed = await runTransform(source, fullPath)
      expect(transformed).toBe(source)
      expect(transformed).not.toContain('<Badge')
    }
  })

  test('skips inline code and fenced code blocks', async () => {
    const sample = ['| slidable ^(2.5.1) | desc |', 'inline `^(2.5.1)` stays literal', '```md', '| fenced ^(2.5.1) | stays literal |', '```'].join(
      '\n'
    )
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toContain('| slidable <Badge type="tip" text="v2.5.1" /> | desc |')
    expect(transformed).toContain('inline `^(2.5.1)` stays literal')
    expect(transformed).toContain('| fenced ^(2.5.1) | stays literal |')
  })

  test('transforms markers on lines with Badge inside inline code while skipping hand-written Badge tags', async () => {
    const sample = ['| badge-props ^(2.5.1) | desc | `Partial<BadgeProps>` | - |', '| manual ^(2.5.1) | <Badge type="tip" text="v2.5.1" /> |'].join(
      '\n'
    )
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toContain('| badge-props <Badge type="tip" text="v2.5.1" /> | desc | `Partial<BadgeProps>` | - |')
    expect(transformed).toContain('| manual ^(2.5.1) | <Badge type="tip" text="v2.5.1" /> |')
  })

  test('handles multi-backtick inline code spans without breaking markers or Badge detection', async () => {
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

  test('leaves empty and whitespace-padded markers unrendered', async () => {
    const sample = '| empty ^() | padded ^( 2.5.1 ) |'
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe(sample)
  })

  test('handles tilde fences, variable-length fences, and column-0 multi-backtick inline code', async () => {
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

  test('keeps exact double-backtick Badge and marker example literal', async () => {
    const sample = '`` `<Badge />` ^(2.5.1) `` and real ^(2.5.1)'
    const transformed = await runTransform(sample, '/repo/docs/x/component/tabs.md')
    expect(transformed).toBe('`` `<Badge />` ^(2.5.1) `` and real <Badge type="tip" text="v2.5.1" />')
  })

  test('handles list-container relative-indented fences without treating standalone 4-space blocks as fences', async () => {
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
})

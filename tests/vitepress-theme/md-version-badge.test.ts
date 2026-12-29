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
})

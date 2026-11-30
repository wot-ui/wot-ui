import { supportsCssPilot } from './theme-pilot/platform'
import { describe, expect, it } from 'vitest'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { approvedBackgrounds, readBackgroundTokens } from '../../scripts/wot-ui-x/theme/component-css-tokens'
import { componentCssTokenNames } from '../uni_modules/wot-ui-x/styles/generated/tokens.generated'
import { componentThemeCssNames } from '../uni_modules/wot-ui-x/styles/generated/theme-resolver.generated'
import { componentBackground, componentStyleToken, providerDeclarations, resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

describe('局部 CSS 变量与主题回退', () => {
  it('通用样式入口沿用已开放键，未登记圆角继续给计算入口和 Provider 具体值', () => {
    const theme = resolveTheme('dark', { buttonRadiusMain: '13px', buttonPrimaryBg: '#abcdef' })
    expect(componentStyleToken(theme, 'button-primary-bg', 'button.new-surface')).toBe('#abcdef')
    expect(componentBackground(theme, 'button-primary-bg')).toBe(supportsCssPilot ? 'var(--wot-button-primary-bg, #abcdef)' : '#abcdef')
    // 模拟未来组件调用尚未登记的样式键，不把类型断言当成发布准入。
    expect(componentStyleToken(theme, 'button-radius-main' as never, 'button.root')).toBe('13px')
    expect(componentStyleToken(theme, 'button-radius-main', 'button.root', '17px')).toBe('17px')
    expect(() => componentStyleToken(theme, 'button-radius-main', 'button.root', 'var(--nested, 17px)')).toThrow('需要具体值')
    expect(theme['button-radius-main']).toBe('13px')
    expect(Object.fromEntries(providerDeclarations(theme))['--wot-button-radius-main']).toBe('13px')
  })
  it('同一文件中的重复键也会阻止注册，避免后写的映射覆盖前者', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'wot-css-map-'))
    try {
      const components = path.join(dir, 'components')
      const styles = path.join(dir, 'styles')
      mkdirSync(path.join(components, 'wd-card'), { recursive: true })
      mkdirSync(styles)
      const entry = '"card-bg":{"value":"#123456","layer":"component","owner":"wd-card","valueType":"color","cssVar":"--wot-card-bg"}'
      writeFileSync(path.join(styles, 'theme-schema.json'), '{"version":1,"tokens":{' + entry + ',' + entry + '}}')
      expect(() => readBackgroundTokens(components)).toThrow('重复 JSON 字段')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  it('不会因登记候选而启用 CSS，失效的验收记录阻止生成', () => {
    const row = { name: 'card-bg', owner: 'wd-card', value: '$filled-oppo', node: '根节点', state: '常态' }
    expect(approvedBackgrounds([row], [])).toEqual([])
    expect(approvedBackgrounds([row], ['card-bg'])).toEqual([row])
    expect(() => approvedBackgrounds([row], ['missing'])).toThrow('不存在')
    expect(() => approvedBackgrounds([row], ['card-bg', 'card-bg'])).toThrow('重复')
  })
  it('旧背景入口保留单层回退，Provider 完整发布组件表并成为边界', () => {
    const theme = resolveTheme('dark', { primary6: '#123456', buttonPrimaryBg: '#abcdef' })
    const declarations = Object.fromEntries(providerDeclarations(theme))
    if (!supportsCssPilot) {
      expect(componentBackground(theme, 'button-primary-bg')).toBe('#abcdef')
      expect(declarations['--wot-badge-primary-bg']).toBe('#123456')
      expect(Object.keys(declarations).sort()).toEqual(Object.values(componentThemeCssNames).sort())
      return
    }
    expect(componentBackground(theme, 'button-primary-bg')).toBe('var(--wot-button-primary-bg, #abcdef)')
    expect(componentBackground(theme, 'badge-primary-bg')).toBe('var(--wot-badge-primary-bg, #123456)')
    expect(declarations['--wot-primary-6']).toBeUndefined()
    expect(declarations['--wot-blue-6']).toBeUndefined()
    expect(declarations['--wot-badge-primary-bg']).toBe('#123456')
    expect(declarations['--wot-button-primary-bg']).toBe('#abcdef')
    expect(Object.keys(declarations).sort()).toEqual(Object.values(componentThemeCssNames).sort())
    expect(componentCssTokenNames).toEqual(expect.arrayContaining(['badge-primary-bg', 'button-primary-bg', 'button-primary-bg-active']))
  })
})

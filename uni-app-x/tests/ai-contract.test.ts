import { describe, expect, it } from 'vitest'
import {
  WOT_AI_DESIGN_TOKEN_MAP,
  computeAiKeyboardBottomInset,
  createAiGenerationGuard,
  normalizeAiAttachmentCapabilities,
  resolveAiBubbleInteraction,
  resolveAiEntityKey,
  sanitizeAiUrl
} from '../uni_modules/wot-ui-x/common/ai-contract'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

describe('AI series shared contract (uni-app x)', () => {
  it('preserves numeric zero and resolves stable keys safely', () => {
    expect(resolveAiEntityKey({ id: 0 }, 2)).toBe(0)
    expect(resolveAiEntityKey({ id: 'conv-1' }, 0)).toBe('conv-1')
    expect(resolveAiEntityKey({ id: '' }, 3)).toBe(3)
    expect(resolveAiEntityKey({ id: Number.NaN }, 4)).toBe(4)
    expect(resolveAiEntityKey({ key: 'k-8' }, 1, (item) => item.key)).toBe('k-8')
  })

  it('rejects stale streaming callbacks after invalidation', () => {
    const guard = createAiGenerationGuard()
    const streamGeneration = guard.next()
    expect(guard.isCurrent(streamGeneration)).toBe(true)
    guard.invalidate()
    expect(guard.isCurrent(streamGeneration)).toBe(false)
    const nextGeneration = guard.next()
    expect(nextGeneration).toBeGreaterThan(streamGeneration)
    expect(guard.isCurrent(nextGeneration)).toBe(true)
  })

  it('keeps keyboard, selection, and URL behavior aligned with Classic', () => {
    expect(resolveAiBubbleInteraction('assistant')).toEqual({ selectable: true, allowLongpressMenu: false })
    expect(resolveAiBubbleInteraction('user')).toEqual({ selectable: false, allowLongpressMenu: true })
    expect(computeAiKeyboardBottomInset(0, 34).totalBottomInset).toBe(34)
    expect(computeAiKeyboardBottomInset(280, 34)).toEqual({ keyboardHeight: 280, safeAreaBottom: 0, totalBottomInset: 280 })
    expect(sanitizeAiUrl('https://wot-ui.cn').safe).toBe(true)
    expect(sanitizeAiUrl('/pages/ai/index').safe).toBe(true)
    for (const unsafeUrl of [
      'javascript:alert(1)',
      'java\nscript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD4=',
      '//external.example/a',
      '&#58;javascript:alert(1)',
      '&#x6a;avascript:alert(1)'
    ]) {
      expect(sanitizeAiUrl(unsafeUrl).safe).toBe(false)
    }
  })

  it('honestly marks unsupported native file selection', () => {
    expect(normalizeAiAttachmentCapabilities('h5').fileDegraded).toBe(false)
    expect(normalizeAiAttachmentCapabilities('mp-weixin').fileDegraded).toBe(false)
    expect(normalizeAiAttachmentCapabilities('app-android').fileDegraded).toBe(true)
    expect(normalizeAiAttachmentCapabilities('app-ios').fileDegraded).toBe(true)
    expect(normalizeAiAttachmentCapabilities('app-harmony').fileDegraded).toBe(true)
  })

  it('maps every design token to resolved single-layer values in both themes', () => {
    const light = resolveTheme('light')
    const dark = resolveTheme('dark')
    for (const tokenName of Object.values(WOT_AI_DESIGN_TOKEN_MAP)) {
      expect(light[tokenName]).toBeTypeOf('string')
      expect(light[tokenName].length).toBeGreaterThan(0)
      expect(light[tokenName]).not.toContain('var(')
      expect(dark[tokenName]).toBeTypeOf('string')
      expect(dark[tokenName].length).toBeGreaterThan(0)
      expect(dark[tokenName]).not.toContain('var(')
    }
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.accent].toUpperCase()).toBe('#1C64FDFF')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.userBubbleBg].toUpperCase()).toBe('#F2F3F5FF')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.textMain].toUpperCase()).toBe('#1D1F29FF')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.border].toUpperCase()).toBe('#E5E6EBFF')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.success].toUpperCase()).toBe('#12B886FF')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.danger].toUpperCase()).toBe('#F14646FF')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.bodyFontSize]).toBe('16px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.bodyLineHeight]).toBe('24px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.titleSm]).toBe('18px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.titleMd]).toBe('20px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.titleLg]).toBe('24px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.radiusSm]).toBe('4px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.radiusMd]).toBe('8px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.radiusLgFallback]).toBe('12px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.radiusXl]).toBe('16px')
    expect(light[WOT_AI_DESIGN_TOKEN_MAP.radius2xlFallback]).toBe('20px')
  })
})

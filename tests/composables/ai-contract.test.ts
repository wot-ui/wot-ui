import { describe, expect, it } from 'vitest'
import {
  WOT_AI_DESIGN_TOKEN_MAP,
  computeAiKeyboardBottomInset,
  createAiGenerationGuard,
  normalizeAiAttachmentCapabilities,
  resolveAiBubbleInteraction,
  resolveAiEntityKey,
  sanitizeAiUrl
} from '@/uni_modules/wot-ui/common/ai-contract'

describe('AI series shared contract (uni-app Classic)', () => {
  it('preserves numeric zero and resolves stable keys safely', () => {
    expect(resolveAiEntityKey({ id: 0 }, 3)).toBe(0)
    expect(resolveAiEntityKey({ id: 'msg-1' }, 2)).toBe('msg-1')
    expect(resolveAiEntityKey({ id: '' }, 4)).toBe(4)
    expect(resolveAiEntityKey({ id: '   ' }, 5)).toBe(5)
    expect(resolveAiEntityKey({ id: Number.NaN }, 6)).toBe(6)
    expect(resolveAiEntityKey({ id: Number.POSITIVE_INFINITY }, 7)).toBe(7)
    expect(resolveAiEntityKey({ id: null }, 8)).toBe(8)
    expect(resolveAiEntityKey({ uid: 'u-9' }, 1, (item) => item.uid)).toBe('u-9')
    expect(resolveAiEntityKey('plain', 9)).toBe(9)
  })

  it('invalidates stale streaming callbacks across sessions', () => {
    const guard = createAiGenerationGuard()
    const streamGeneration = guard.next()
    expect(guard.current()).toBe(streamGeneration)
    expect(guard.isCurrent(streamGeneration)).toBe(true)
    expect(guard.invalidate()).toBe(streamGeneration + 1)
    expect(guard.isCurrent(streamGeneration)).toBe(false)
    const nextGeneration = guard.next()
    expect(guard.isCurrent(nextGeneration)).toBe(true)
    expect(guard.isCurrent(Number.NaN)).toBe(false)
    expect(() => createAiGenerationGuard(Number.MAX_SAFE_INTEGER - 1).invalidate()).toThrow(RangeError)
  })

  it('separates assistant text selection from the user long-press menu', () => {
    expect(resolveAiBubbleInteraction('assistant')).toEqual({ selectable: true, allowLongpressMenu: false })
    expect(resolveAiBubbleInteraction('user')).toEqual({ selectable: false, allowLongpressMenu: true })
    expect(resolveAiBubbleInteraction('system')).toEqual({ selectable: false, allowLongpressMenu: true })
    expect(resolveAiBubbleInteraction('user', true)).toEqual({ selectable: true, allowLongpressMenu: false })
  })

  it('collapses the safe-area inset while the keyboard is visible', () => {
    expect(computeAiKeyboardBottomInset(0, 34)).toEqual({ keyboardHeight: 0, safeAreaBottom: 34, totalBottomInset: 34 })
    expect(computeAiKeyboardBottomInset(302.4, 34)).toEqual({ keyboardHeight: 302, safeAreaBottom: 0, totalBottomInset: 302 })
    expect(computeAiKeyboardBottomInset(-20, Number.NaN)).toEqual({ keyboardHeight: 0, safeAreaBottom: 0, totalBottomInset: 0 })
  })

  it('allows approved URL schemes and rejects executable or ambiguous input', () => {
    expect(sanitizeAiUrl('https://wot-ui.cn/guide/ai.html')).toEqual({ safe: true, url: 'https://wot-ui.cn/guide/ai.html' })
    expect(sanitizeAiUrl('mailto:hi@wot-ui.cn').safe).toBe(true)
    expect(sanitizeAiUrl('tel:10086').safe).toBe(true)
    expect(sanitizeAiUrl('/docs/ai?tab=1#top').safe).toBe(true)
    expect(sanitizeAiUrl('./image.png').safe).toBe(true)
    for (const unsafeUrl of [
      'javascript:alert(1)',
      '  JaVa\tScRiPt:\nalert(1) ',
      'vbscript:msgbox(1)',
      'data:text/html,<script>alert(1)</script>',
      '&#x6a;avascript:alert(1)',
      '&colon;javascript:alert(1)',
      '\\evil.example/a'
    ]) {
      expect(sanitizeAiUrl(unsafeUrl).safe).toBe(false)
    }
    expect(sanitizeAiUrl('//evil.example/x.js')).toEqual({ safe: false, url: '', reason: 'protocol-relative' })
    expect(sanitizeAiUrl('//cdn.example/a.png', { allowProtocolRelative: true }).safe).toBe(true)
    expect(sanitizeAiUrl('   ')).toEqual({ safe: false, url: '', reason: 'empty' })
    expect(sanitizeAiUrl('/relative', { allowRelative: false })).toEqual({ safe: false, url: '', reason: 'invalid-scheme' })
  })

  it('marks unsupported native file pickers as degraded', () => {
    expect(normalizeAiAttachmentCapabilities('h5')).toEqual({ album: true, camera: true, file: true, fileDegraded: false })
    expect(normalizeAiAttachmentCapabilities('mp-weixin')).toEqual({ album: true, camera: true, file: true, fileDegraded: false })
    for (const platform of ['mp-alipay', 'app-android', 'app-ios', 'app-harmony'] as const) {
      expect(normalizeAiAttachmentCapabilities(platform)).toEqual({ album: true, camera: true, file: false, fileDegraded: true })
    }
  })

  it('maps design roles to existing Wot v2 semantic tokens', () => {
    expect(WOT_AI_DESIGN_TOKEN_MAP).toMatchObject({
      accent: 'primary-6',
      userBubbleBg: 'filled-content',
      surface: 'filled-oppo',
      textMain: 'text-main',
      border: 'border-main',
      success: 'success-main',
      danger: 'danger-main',
      bodyFontSize: 'typography-body-size-extra-large',
      bodyLineHeight: 'typography-body-line-height-size-extra-large'
    })
  })
})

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
  it('namespaces business ids and fallback indexes for stable dynamic lists', () => {
    expect(resolveAiEntityKey({ id: 0 }, 3)).toBe('business:number:0')
    expect(resolveAiEntityKey({ id: 1 }, 0)).toBe('business:number:1')
    expect(resolveAiEntityKey({ id: 'msg-1' }, 2)).toBe('business:string:msg-1')
    expect(resolveAiEntityKey({ id: '1' }, 2)).toBe('business:string:1')
    expect(resolveAiEntityKey({ id: '' }, 4)).toBe('fallback:index:4')
    expect(resolveAiEntityKey({ id: '   ' }, 5)).toBe('fallback:index:5')
    expect(resolveAiEntityKey({ id: Number.NaN }, 6)).toBe('fallback:index:6')
    expect(resolveAiEntityKey({ id: Number.POSITIVE_INFINITY }, 7)).toBe('fallback:index:7')
    expect(resolveAiEntityKey({ id: null }, 8)).toBe('fallback:index:8')
    expect(resolveAiEntityKey({ uid: 'u-9' }, 1, (item) => item.uid)).toBe('business:string:u-9')
    expect(resolveAiEntityKey({ uid: 0 }, 1, (item) => item.uid)).toBe('business:number:0')
    expect(resolveAiEntityKey({}, 1)).toBe('fallback:index:1')
    expect(resolveAiEntityKey('plain', 9)).toBe('fallback:index:9')
    expect(resolveAiEntityKey({ id: 'fallback:index:1' }, 1)).toBe('business:string:fallback:index:1')
    expect(resolveAiEntityKey({ id: 1 }, 0) === resolveAiEntityKey({}, 1)).toBe(false)
    expect(resolveAiEntityKey({ id: 1 }, 0)).toBe(resolveAiEntityKey({ id: 1 }, 8))

    const keyed = (items: { id: string }[]) => items.map((item, index) => ({ id: item.id, key: resolveAiEntityKey(item, index, 'id') }))
    const initial = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    const base = keyed(initial)
    const baseKeys = base.map((item) => item.key)
    expect(keyed([{ id: 'z' }, ...initial]).slice(1)).toEqual(base)
    expect(keyed([{ id: 'a' }, { id: 'c' }]).map((item) => item.key)).toEqual([baseKeys[0], baseKeys[2]])
    const reordered = keyed([{ id: 'c' }, { id: 'a' }, { id: 'b' }])
    expect(reordered.map((item) => item.key)).toEqual([baseKeys[2], baseKeys[0], baseKeys[1]])
    expect([0, 1].map((index) => resolveAiEntityKey({}, index))).toEqual(['fallback:index:0', 'fallback:index:1'])
    expect([0, 1, 2].map((index) => resolveAiEntityKey({}, index)).slice(1)).toEqual(['fallback:index:1', 'fallback:index:2'])
  })

  it('fails closed at generation limits without wrapping or stale current', () => {
    const guard = createAiGenerationGuard()
    const streamGeneration = guard.next()
    expect(guard.current()).toBe(streamGeneration)
    expect(guard.isCurrent(streamGeneration)).toBe(true)
    const nextGeneration = guard.next()
    expect(guard.isCurrent(nextGeneration)).toBe(true)
    expect(guard.isCurrent(Number.NaN)).toBe(false)
    expect(guard.invalidate()).toBe(streamGeneration + 2)
    expect(guard.isCurrent(streamGeneration)).toBe(false)
    expect(guard.isCurrent(nextGeneration)).toBe(false)
    expect(guard.current()).toBe(streamGeneration + 2)

    const nearLimit = createAiGenerationGuard(Number.MAX_SAFE_INTEGER - 2)
    expect(nearLimit.current()).toBe(Number.MAX_SAFE_INTEGER - 2)
    expect(nearLimit.next()).toBe(Number.MAX_SAFE_INTEGER - 1)
    expect(nearLimit.invalidate()).toBe(Number.MAX_SAFE_INTEGER)
    expect(nearLimit.isCurrent(Number.MAX_SAFE_INTEGER - 2)).toBe(false)
    expect(nearLimit.isCurrent(Number.MAX_SAFE_INTEGER - 1)).toBe(false)
    expect(nearLimit.isCurrent(Number.MAX_SAFE_INTEGER)).toBe(true)
    expect(() => nearLimit.invalidate()).toThrow(RangeError)
    expect(nearLimit.current()).toBeNull()
    expect(nearLimit.isCurrent(Number.MAX_SAFE_INTEGER)).toBe(false)
    expect(nearLimit.isCurrent(0)).toBe(false)
    expect(() => nearLimit.next()).toThrow(RangeError)
    expect(nearLimit.current()).toBeNull()

    const maxInitial = createAiGenerationGuard(Number.MAX_SAFE_INTEGER)
    expect(maxInitial.current()).toBe(Number.MAX_SAFE_INTEGER)
    expect(maxInitial.isCurrent(Number.MAX_SAFE_INTEGER)).toBe(true)
    expect(() => maxInitial.next()).toThrow(RangeError)
    expect(maxInitial.current()).toBeNull()
    expect(maxInitial.isCurrent(Number.MAX_SAFE_INTEGER)).toBe(false)
    expect(maxInitial.isCurrent(0)).toBe(false)

    for (const invalid of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => createAiGenerationGuard(invalid)).toThrow(RangeError)
    }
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

  it('rejects C0 and C1 control characters and keeps ordinary Unicode paths', () => {
    for (let code = 0; code <= 0x1f; code++) {
      expect(sanitizeAiUrl(`/a${String.fromCharCode(code)}b`)).toEqual({ safe: false, url: '', reason: 'blocked-protocol' })
    }
    for (let code = 0x7f; code <= 0x9f; code++) {
      expect(sanitizeAiUrl(`/a${String.fromCharCode(code)}b`)).toEqual({ safe: false, url: '', reason: 'blocked-protocol' })
    }
    expect(sanitizeAiUrl('/a\u00a0b')).toEqual({ safe: true, url: '/a\u00a0b' })
  })

  it('keeps benign query entities and rejects decoded scheme, control, and protocol-relative forms', () => {
    for (const url of [
      '/p?x=1&colonies=2',
      '/p?x=1&amp;colonies=2',
      '/p?x=1&amp;amp;colonies=2',
      '/p?x=1&#38;colonies=2',
      '/p?x=1&constructor;y=2',
      '/p?x=1&toString;y=2',
      'https://wot-ui.cn/?a=1&amp;b=2'
    ]) {
      expect(sanitizeAiUrl(url)).toEqual({ safe: true, url })
    }
    for (const url of [
      'javascript&colon;alert(1)',
      'javascript&amp;colon;alert(1)',
      'javascript&amp;amp;colon;alert(1)',
      'javascript&#58;alert(1)',
      'javascript&#58alert(1)',
      '&#x6a;avascript:alert(1)',
      'java&#115;cript:alert(1)',
      'java&#9;script:alert(1)',
      'java&Tab;script:alert(1)',
      '&#x2f;&#x2f;evil.example/a',
      '&sol;&sol;evil.example/a'
    ]) {
      expect(sanitizeAiUrl(url).safe).toBe(false)
    }
    expect(sanitizeAiUrl('&#x2f;&#x2f;cdn.example/a.png', { allowProtocolRelative: true })).toEqual({
      safe: true,
      url: '&#x2f;&#x2f;cdn.example/a.png'
    })
  })

  it('trims entity-decoded whitespace before checking empty, protocol-relative, and scheme forms', () => {
    for (const url of [
      '&#32;//evil.example/a',
      '&#x20;//evil.example/a',
      '&#32//evil.example/a',
      '&#32;&#x2f;&#x2f;evil.example/a',
      '&amp;#32;//evil.example/a'
    ]) {
      expect(sanitizeAiUrl(url)).toEqual({ safe: false, url: '', reason: 'protocol-relative' })
    }
    for (const url of ['&#32;javascript:alert(1)', '&#x20;javascript:alert(1)']) {
      expect(sanitizeAiUrl(url)).toEqual({ safe: false, url: '', reason: 'blocked-protocol' })
    }
    for (const url of ['&#32;', '&#x20;&#32;']) {
      expect(sanitizeAiUrl(url)).toEqual({ safe: false, url: '', reason: 'empty' })
    }
    expect(sanitizeAiUrl('&#32;https://wot-ui.cn')).toEqual({ safe: false, url: '', reason: 'invalid-scheme' })
    for (const url of ['/a&#32;b', 'https://wot-ui.cn/?q=a&#32;b']) {
      expect(sanitizeAiUrl(url)).toEqual({ safe: true, url })
    }
    expect(sanitizeAiUrl('&#32;//cdn.example/a.png', { allowProtocolRelative: true })).toEqual({
      safe: true,
      url: '&#32;//cdn.example/a.png'
    })
  })

  it('reports conservative route capabilities without claiming runtime permission', () => {
    const common = { basis: 'conservative-route-default' as const, permission: 'runtime-managed' as const, runtimeVerified: false }
    expect(normalizeAiAttachmentCapabilities('h5')).toEqual({
      album: true,
      camera: true,
      file: true,
      fileDegraded: false,
      ...common
    })
    expect(normalizeAiAttachmentCapabilities('mp-weixin')).toEqual({
      album: true,
      camera: true,
      file: true,
      fileDegraded: false,
      ...common
    })
    for (const platform of ['mp-alipay', 'app-android', 'app-ios', 'app-harmony'] as const) {
      expect(normalizeAiAttachmentCapabilities(platform)).toEqual({
        album: true,
        camera: true,
        file: false,
        fileDegraded: true,
        ...common
      })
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

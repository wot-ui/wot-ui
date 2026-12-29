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
  it('namespaces business ids and fallback indexes for stable dynamic lists', () => {
    expect(resolveAiEntityKey({ id: 0 }, 3)).toBe('business:number:0')
    expect(resolveAiEntityKey({ id: 1 }, 0)).toBe('business:number:1')
    expect(resolveAiEntityKey({ id: 'conv-1' }, 0)).toBe('business:string:conv-1')
    expect(resolveAiEntityKey({ id: '1' }, 2)).toBe('business:string:1')
    expect(resolveAiEntityKey({ id: '' }, 3)).toBe('fallback:index:3')
    expect(resolveAiEntityKey({ id: '   ' }, 4)).toBe('fallback:index:4')
    expect(resolveAiEntityKey({ id: Number.NaN }, 4)).toBe('fallback:index:4')
    expect(resolveAiEntityKey({ id: Number.POSITIVE_INFINITY }, 5)).toBe('fallback:index:5')
    expect(resolveAiEntityKey({ id: null }, 6)).toBe('fallback:index:6')
    expect(resolveAiEntityKey({ key: 'k-8' }, 1, (item) => item.key)).toBe('business:string:k-8')
    expect(resolveAiEntityKey({ key: 0 }, 1, (item) => item.key)).toBe('business:number:0')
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

  it('reports X route capabilities without claiming runtime permission', () => {
    const common = { basis: 'conservative-route-default' as const, permission: 'runtime-managed' as const, runtimeVerified: false }
    for (const platform of ['h5', 'mp-weixin', 'app-android', 'app-ios', 'app-harmony'] as const) {
      expect(normalizeAiAttachmentCapabilities(platform)).toEqual({
        album: true,
        camera: true,
        file: true,
        fileDegraded: false,
        ...common
      })
    }
    expect(normalizeAiAttachmentCapabilities('mp-alipay')).toEqual({
      album: true,
      camera: true,
      file: false,
      fileDegraded: true,
      ...common
    })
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

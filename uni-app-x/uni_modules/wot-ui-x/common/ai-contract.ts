export type AiEntityKey = string
export type AiEntityKeyOption<Item = Record<string, unknown>> = string | ((item: Item, index: number) => string | number | null | undefined)

export type AiMessageRole = 'user' | 'assistant' | 'system'
export type AiMessageStatus = 'idle' | 'pending' | 'streaming' | 'done' | 'stopped' | 'error'
export type AiThinkingStatus = 'thinking' | 'done' | 'stopped' | 'error'
export type AiToolCallStatus = 'pending' | 'running' | 'success' | 'error' | 'awaiting-confirmation' | 'cancelled'
export type AiAttachmentStatus = 'pending' | 'uploading' | 'success' | 'error'
export type AiAttachmentSource = 'album' | 'camera' | 'file'
export type AiTargetPlatform = 'h5' | 'mp-weixin' | 'mp-alipay' | 'app-android' | 'app-ios' | 'app-harmony'

export interface AiAttachmentCapabilities {
  album: boolean
  camera: boolean
  file: boolean
  fileDegraded: boolean
  basis: 'conservative-route-default'
  permission: 'runtime-managed'
  runtimeVerified: boolean
}

export interface AiCodeHighlightToken {
  text: string
  type?: string
}

export type AiCodeHighlighter = (code: string, language: string) => AiCodeHighlightToken[]

export interface AiGenerationGuard {
  next: () => number
  current: () => number | null
  isCurrent: (generation: number) => boolean
  invalidate: () => number
}

export interface AiBubbleInteraction {
  selectable: boolean
  allowLongpressMenu: boolean
}

export interface AiKeyboardBottomInset {
  keyboardHeight: number
  safeAreaBottom: number
  totalBottomInset: number
}

export interface AiUrlSanitizeOptions {
  allowRelative?: boolean
  allowProtocolRelative?: boolean
}

export type AiUrlSanitizeResult =
  | { safe: true; url: string; reason?: never }
  | { safe: false; url: ''; reason: 'empty' | 'protocol-relative' | 'blocked-protocol' | 'invalid-scheme' }

export const WOT_AI_DESIGN_TOKEN_MAP = {
  accent: 'primary-6',
  userBubbleBg: 'filled-content',
  surface: 'filled-oppo',
  textMain: 'text-main',
  textSecondary: 'text-secondary',
  border: 'border-main',
  success: 'success-main',
  danger: 'danger-main',
  bodyFontSize: 'typography-body-size-extra-large',
  bodyLineHeight: 'typography-body-line-height-size-extra-large',
  titleSm: 'typography-title-size-main',
  titleMd: 'typography-title-size-large',
  titleLg: 'typography-title-size-extra-large',
  radiusSm: 'radius-main',
  radiusMd: 'radius-large',
  radiusLgFallback: 'n-12',
  radiusXl: 'radius-super-large',
  radius2xlFallback: 'n-20',
  radiusFull: 'radius-full'
} as const

export type WotAiDesignTokenRole = keyof typeof WOT_AI_DESIGN_TOKEN_MAP
export type WotAiDesignTokenName = (typeof WOT_AI_DESIGN_TOKEN_MAP)[WotAiDesignTokenRole]

export function resolveAiEntityKey<Item>(item: Item, index: number, keyOption: AiEntityKeyOption<Item> = 'id'): AiEntityKey {
  let raw: unknown
  if (typeof keyOption === 'function') {
    raw = keyOption(item, index)
  } else if (keyOption && item !== null && typeof item === 'object') {
    raw = (item as Record<string, unknown>)[keyOption]
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) return `business:number:${raw}`
  if (typeof raw === 'string' && raw.trim()) return `business:string:${raw}`
  return `fallback:index:${index}`
}

export function createAiGenerationGuard(initial = 0): AiGenerationGuard {
  if (!Number.isSafeInteger(initial) || initial < 0) throw new RangeError('AI generation initial must be a non-negative safe integer')
  let generation = initial
  let active = true
  function advance() {
    if (!active || generation >= Number.MAX_SAFE_INTEGER) {
      active = false
      throw new RangeError('AI generation limit reached')
    }
    generation += 1
    active = true
    return generation
  }
  return {
    next: advance,
    current: () => (active ? generation : null),
    isCurrent: (candidate) => active && candidate === generation,
    invalidate: advance
  }
}

export function resolveAiBubbleInteraction(role: AiMessageRole, selectable = role === 'assistant'): AiBubbleInteraction {
  return { selectable, allowLongpressMenu: !selectable }
}

export function computeAiKeyboardBottomInset(keyboardHeight: number, safeAreaBottom: number): AiKeyboardBottomInset {
  const safeKeyboard = Number.isFinite(keyboardHeight) && keyboardHeight > 0 ? Math.round(keyboardHeight) : 0
  const effectiveSafeArea = safeKeyboard === 0 && Number.isFinite(safeAreaBottom) && safeAreaBottom > 0 ? Math.round(safeAreaBottom) : 0
  return {
    keyboardHeight: safeKeyboard,
    safeAreaBottom: effectiveSafeArea,
    totalBottomInset: safeKeyboard + effectiveSafeArea
  }
}

const ALLOWED_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])
const MAX_ENTITY_DECODE_PASSES = 16
const NAMED_HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  AMP: '&',
  colon: ':',
  tab: '\t',
  Tab: '\t',
  newline: '\n',
  NewLine: '\n',
  sol: '/',
  bsol: '\\',
  lt: '<',
  LT: '<',
  gt: '>',
  GT: '>',
  quot: '"',
  QUOT: '"',
  apos: '\u0027',
  semi: ';'
}

function decodeAiUrlEntitiesOnce(value: string): string {
  return value
    .replace(/&#(x[0-9a-f]+|[0-9]+);?/gi, (match, codeText: string) => {
      const hex = codeText[0] === 'x' || codeText[0] === 'X'
      const codePoint = Number.parseInt(codeText.slice(hex ? 1 : 0), hex ? 16 : 10)
      if (!Number.isFinite(codePoint) || codePoint <= 0 || codePoint > 0x10ffff) return match
      return String.fromCodePoint(codePoint)
    })
    .replace(/&([a-z][a-z0-9]+);/gi, (match, name: string) =>
      Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, name) ? NAMED_HTML_ENTITIES[name] ?? match : match
    )
}

function collectAiUrlVariants(url: string): string[] | null {
  const variants = [url]
  let current = url
  for (;;) {
    const next = decodeAiUrlEntitiesOnce(current)
    if (next === current) return variants
    if (variants.length > MAX_ENTITY_DECODE_PASSES) return null
    variants.push(next)
    current = next
  }
}

function hasAiControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) return true
  }
  return false
}

export function sanitizeAiUrl(rawUrl: string, options: AiUrlSanitizeOptions = {}): AiUrlSanitizeResult {
  const url = typeof rawUrl === 'string' ? rawUrl.trim() : ''
  if (!url) return { safe: false, url: '', reason: 'empty' }
  const variants = collectAiUrlVariants(url)
  if (!variants) return { safe: false, url: '', reason: 'invalid-scheme' }
  for (const variant of variants) {
    if (hasAiControlCharacter(variant)) return { safe: false, url: '', reason: 'blocked-protocol' }
    if (variant.includes('\\')) return { safe: false, url: '', reason: 'invalid-scheme' }
    const trimmed = variant.trim()
    if (!trimmed) return { safe: false, url: '', reason: 'empty' }
    if (trimmed.startsWith('//') && options.allowProtocolRelative !== true) {
      return { safe: false, url: '', reason: 'protocol-relative' }
    }
  }
  let hasAllowedScheme = false
  for (const variant of variants) {
    const trimmed = variant.trim()
    const scheme = /^[a-z][a-z0-9+.-]*:/i.exec(trimmed)
    if (!scheme) continue
    if (!ALLOWED_URL_PROTOCOLS.has(scheme[0].toLowerCase())) {
      return { safe: false, url: '', reason: 'blocked-protocol' }
    }
    if (variant === trimmed) hasAllowedScheme = true
  }
  if (hasAllowedScheme) return { safe: true, url }
  if (options.allowRelative === false) return { safe: false, url: '', reason: 'invalid-scheme' }
  for (const variant of variants) {
    if (/^[^/?#]*:/.test(variant.trim())) return { safe: false, url: '', reason: 'invalid-scheme' }
  }
  return { safe: true, url }
}

export function normalizeAiAttachmentCapabilities(platform: AiTargetPlatform): AiAttachmentCapabilities {
  const file = platform === 'h5' || platform === 'mp-weixin' || platform === 'app-android' || platform === 'app-ios' || platform === 'app-harmony'
  return {
    album: true,
    camera: true,
    file,
    fileDegraded: !file,
    basis: 'conservative-route-default',
    permission: 'runtime-managed',
    runtimeVerified: false
  }
}

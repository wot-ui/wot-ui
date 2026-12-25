export type AiEntityKey = string | number
export type AiEntityKeyOption<Item = Record<string, unknown>> = string | ((item: Item, index: number) => AiEntityKey)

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
}

export interface AiCodeHighlightToken {
  text: string
  type?: string
}

export type AiCodeHighlighter = (code: string, language: string) => AiCodeHighlightToken[]

export interface AiGenerationGuard {
  next: () => number
  current: () => number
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
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (typeof raw === 'string' && raw.trim()) return raw
  return index
}

export function createAiGenerationGuard(initial = 0): AiGenerationGuard {
  let generation = Number.isSafeInteger(initial) && initial >= 0 && initial < Number.MAX_SAFE_INTEGER ? initial : 0
  function advance() {
    if (generation >= Number.MAX_SAFE_INTEGER - 1) throw new RangeError('AI generation limit reached')
    generation += 1
    return generation
  }
  return {
    next: advance,
    current: () => generation,
    isCurrent: (candidate) => candidate === generation,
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

export function sanitizeAiUrl(rawUrl: string, options: AiUrlSanitizeOptions = {}): AiUrlSanitizeResult {
  const url = typeof rawUrl === 'string' ? rawUrl.trim() : ''
  if (!url) return { safe: false, url: '', reason: 'empty' }
  for (let index = 0; index < url.length; index++) {
    const code = url.charCodeAt(index)
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) return { safe: false, url: '', reason: 'blocked-protocol' }
  }
  if (url.includes('\\') || /(?:&colon;?|&#(?:[0-9]+|x[0-9a-f]+);?)/i.test(url)) {
    return { safe: false, url: '', reason: 'invalid-scheme' }
  }
  if (url.startsWith('//')) {
    return options.allowProtocolRelative === true ? { safe: true, url } : { safe: false, url: '', reason: 'protocol-relative' }
  }
  const scheme = /^[a-z][a-z0-9+.-]*:/i.exec(url)
  if (scheme) {
    return ALLOWED_URL_PROTOCOLS.has(scheme[0].toLowerCase()) ? { safe: true, url } : { safe: false, url: '', reason: 'blocked-protocol' }
  }
  if (options.allowRelative === false || /^[^/?#]*:/.test(url)) return { safe: false, url: '', reason: 'invalid-scheme' }
  return { safe: true, url }
}

export function normalizeAiAttachmentCapabilities(platform: AiTargetPlatform): AiAttachmentCapabilities {
  const file = platform === 'h5' || platform === 'mp-weixin'
  return { album: true, camera: true, file, fileDegraded: !file }
}

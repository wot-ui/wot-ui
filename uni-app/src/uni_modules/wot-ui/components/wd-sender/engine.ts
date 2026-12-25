export const SENDER_DEFAULT_MAX_HEIGHT = 120

const CSS_NUMBER = '(?:\\d+(?:\\.\\d+)?|\\.\\d+)'
const CSS_LENGTH_RE = new RegExp(
  `^${CSS_NUMBER}(?:px|rpx|em|rem|vh|vw|vmin|vmax|%|ch|ex|lh|rlh|svh|lvh|dvh|svw|lvw|dvw|svmin|lvmin|dvmin|svmax|lvmax|dvmax)$`,
  'i'
)
const CSS_PLAIN_NUMBER_RE = /^[+]?(?:\d+(?:\.\d+)?|\.\d+)$/
const CSS_FUNCTION_RE = /^(?:calc|min|max|clamp|var|env)\(/i

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null
}

function normalizeMaxHeightValue(value: unknown): string | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return null
    return `${value}px`
  }
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text) return null
  if (CSS_PLAIN_NUMBER_RE.test(text)) {
    const numeric = Number(text)
    return Number.isFinite(numeric) && numeric > 0 ? `${numeric}px` : null
  }
  if (CSS_LENGTH_RE.test(text)) {
    return Number.parseFloat(text) > 0 ? text : null
  }
  if (CSS_FUNCTION_RE.test(text)) {
    if (!text.endsWith(')') || /[;{}<>@\\]|\(\s*\)/.test(text)) return null
    let depth = 0
    for (let index = 0; index < text.length; index++) {
      const char = text[index]
      if (char === '(') {
        depth++
      } else if (char === ')') {
        depth--
        if (depth < 0 || (depth === 0 && index !== text.length - 1)) return null
      }
    }
    return depth === 0 ? text : null
  }
  return null
}

export function normalizeSenderValue(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

export function normalizeSenderMaxHeight(value: unknown, fallback: number | string = SENDER_DEFAULT_MAX_HEIGHT): string {
  const normalized = normalizeMaxHeightValue(value)
  if (normalized !== null) return normalized
  return normalizeMaxHeightValue(fallback) ?? `${SENDER_DEFAULT_MAX_HEIGHT}px`
}

export function hasSenderText(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

export function canSenderSubmit(value: string, disabled: boolean, readonly: boolean, loading: boolean): boolean {
  return !disabled && !readonly && !loading && hasSenderText(value)
}

export function canSenderStop(disabled: boolean, readonly: boolean, loading: boolean): boolean {
  return !disabled && !readonly && loading
}

function hasImeMarker(record: Record<string, unknown> | null): boolean {
  if (!record) return false
  if (record.isComposing === true) return true
  if (record.keyCode === 229 || record.which === 229) return true
  if (typeof record.keyCode === 'string' && record.keyCode.trim() === '229') return true
  if (typeof record.which === 'string' && record.which.trim() === '229') return true
  if (typeof record.key === 'string' && record.key.toLowerCase() === 'process') return true
  return false
}

export function isSenderImeComposing(event: unknown): boolean {
  const record = asRecord(event)
  if (!record) return false
  if (hasImeMarker(record)) return true
  return hasImeMarker(asRecord(record.detail))
}

export function isSenderEnterEvent(event: unknown): boolean {
  const record = asRecord(event)
  if (!record) return false
  if (record.key === 'Enter' || record.code === 'Enter' || record.code === 'NumpadEnter') return true
  return record.keyCode === 13 || record.which === 13 || record.keyCode === '13' || record.which === '13'
}

export function resolveSenderEnterAction(
  event: unknown,
  value: string,
  disabled: boolean,
  readonly: boolean,
  loading: boolean
): 'pass' | 'prevent' | 'submit' {
  if (!isSenderEnterEvent(event)) return 'pass'
  if (isSenderImeComposing(event)) return 'pass'
  const record = asRecord(event)
  if (record?.shiftKey === true || record?.defaultPrevented === true) return 'pass'
  if (record?.repeat === true) return 'prevent'
  return canSenderSubmit(value, disabled, readonly, loading) ? 'submit' : 'prevent'
}

export function readSenderDetailValue(detail: unknown, fallback: unknown): string {
  if (typeof detail === 'string') return detail
  const direct = asRecord(detail)
  if (direct && Object.prototype.hasOwnProperty.call(direct, 'value') && direct.value !== undefined && direct.value !== null) {
    return normalizeSenderValue(direct.value)
  }
  const nested = direct ? asRecord(direct.detail) : null
  if (nested && Object.prototype.hasOwnProperty.call(nested, 'value') && nested.value !== undefined && nested.value !== null) {
    return normalizeSenderValue(nested.value)
  }
  return normalizeSenderValue(fallback)
}

function readHeightCandidate(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0
  }
  if (typeof value === 'string' && value.trim()) {
    const numeric = Number(value)
    return Number.isFinite(numeric) ? Math.max(0, Math.round(numeric)) : 0
  }
  return null
}

export function resolveSenderKeyboardHeight(detail: unknown): number {
  if (typeof detail === 'number') return readHeightCandidate(detail) ?? 0
  const record = asRecord(detail)
  if (!record) return 0
  const nested = asRecord(record.detail)
  return readHeightCandidate(record.height ?? record.keyboardHeight ?? nested?.height ?? nested?.keyboardHeight) ?? 0
}

export function resolveSenderH5KeyboardHeight(layoutHeight: number, viewportHeight: number, offsetTop = 0): number {
  const layout = Number.isFinite(layoutHeight) && layoutHeight > 0 ? layoutHeight : 0
  const viewport = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 0
  const offset = Number.isFinite(offsetTop) && offsetTop > 0 ? offsetTop : 0
  if (!layout || !viewport) return 0
  const overlap = layout - (viewport + offset)
  return overlap > 0 ? Math.round(overlap) : 0
}

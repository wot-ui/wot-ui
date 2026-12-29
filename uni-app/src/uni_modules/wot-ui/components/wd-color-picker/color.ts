import { defaultColorFormats } from './constants'
import type { ColorPickerFormat, ColorPickerHsl, ColorPickerHsv, ColorPickerPreset, ColorPickerPresetInput, ColorPickerRgb } from './types'

const ALPHA_FORMATS: ColorPickerFormat[] = ['hexa', 'rgba', 'hsla']
const RGB_FORMATS: ColorPickerFormat[] = ['rgb', 'rgba']
const HSL_FORMATS: ColorPickerFormat[] = ['hsl', 'hsla']

const OPAQUE_FORMAT_MAP: Record<ColorPickerFormat, ColorPickerFormat> = {
  hex: 'hex',
  hexa: 'hex',
  rgb: 'rgb',
  rgba: 'rgb',
  hsl: 'hsl',
  hsla: 'hsl'
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(Math.max(value, min), max)
}

export function round(value: number, precision = 0): number {
  const ratio = Math.pow(10, precision)
  return Math.round(value * ratio) / ratio
}

const STRICT_NUMBER_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/

/**
 * 解析严格数字（拒绝空字符串、NaN、Infinity 以及夹杂非法字符的输入）
 */
function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (!STRICT_NUMBER_RE.test(trimmed)) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

/**
 * 解析透明度值（支持 0-1 小数或 0%-100% 百分比）
 */
function parseAlphaPart(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (trimmed.endsWith('%')) {
    const percent = parseStrictNumber(trimmed.slice(0, -1))
    return percent === null ? null : clamp(percent / 100, 0, 1)
  }
  const num = parseStrictNumber(trimmed)
  return num === null ? null : clamp(num, 0, 1)
}

/**
 * 归一化 HEX 色值；严格要求前导 #，支持 #rgb / #rgba / #rrggbb / #rrggbbaa
 */
export function normalizeHex(value: string): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed.startsWith('#')) return ''
  const hex = trimmed.slice(1)
  if (/^[0-9a-fA-F]{3}$/.test(hex) || /^[0-9a-fA-F]{4}$/.test(hex)) {
    return `#${hex
      .split('')
      .map((item) => item + item)
      .join('')}`.toLowerCase()
  }
  if (/^[0-9a-fA-F]{6}$/.test(hex) || /^[0-9a-fA-F]{8}$/.test(hex)) {
    return `#${hex}`.toLowerCase()
  }
  return ''
}

/**
 * 解析颜色字符串为 RGB(A) 对象；非法输入返回 null
 */
export function parseColor(value: string): ColorPickerRgb | null {
  if (typeof value !== 'string') return null
  const color = value.trim()
  if (!color) return null

  if (color.toLowerCase() === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 }
  }

  const hex = normalizeHex(color)
  if (hex) {
    return {
      r: parseInt(hex.slice(1, 3), 16),
      g: parseInt(hex.slice(3, 5), 16),
      b: parseInt(hex.slice(5, 7), 16),
      a: hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1
    }
  }

  const rgbaMatch = color.match(/^rgba?\(([^()]+)\)$/i)
  if (rgbaMatch) {
    const parts = rgbaMatch[1].split(',').map((item) => item.trim())
    if (parts.length !== 3 && parts.length !== 4) return null

    const r = parseStrictNumber(parts[0])
    const g = parseStrictNumber(parts[1])
    const b = parseStrictNumber(parts[2])
    const a = parts.length === 4 ? parseAlphaPart(parts[3]) : 1

    if (r === null || g === null || b === null || a === null) return null

    return {
      r: clamp(Math.round(r), 0, 255),
      g: clamp(Math.round(g), 0, 255),
      b: clamp(Math.round(b), 0, 255),
      a: clamp(a, 0, 1)
    }
  }

  const hslaMatch = color.match(/^hsla?\(([^()]+)\)$/i)
  if (hslaMatch) {
    const parts = hslaMatch[1].split(',').map((item) => item.trim())
    if (parts.length !== 3 && parts.length !== 4) return null

    const h = parseStrictNumber(parts[0].replace(/deg$/i, ''))
    const s = parseStrictNumber(parts[1].replace(/%$/, ''))
    const l = parseStrictNumber(parts[2].replace(/%$/, ''))
    const a = parts.length === 4 ? parseAlphaPart(parts[3]) : 1

    if (h === null || s === null || l === null || a === null) return null

    return hslToRgb({
      h,
      s: clamp(s, 0, 100),
      l: clamp(l, 0, 100),
      a: clamp(a, 0, 1)
    })
  }

  return null
}

/**
 * 校验颜色字符串是否合法
 */
export function isValidColor(value: string): boolean {
  return parseColor(value) !== null
}

export function rgbToHsv(color: ColorPickerRgb, preserveHue?: number): ColorPickerHsv {
  const r = clamp(color.r, 0, 255) / 255
  const g = clamp(color.g, 0, 255) / 255
  const b = clamp(color.b, 0, 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  let h = 0

  if (delta !== 0) {
    if (max === r) {
      h = ((g - b) / delta) % 6
    } else if (max === g) {
      h = (b - r) / delta + 2
    } else {
      h = (r - g) / delta + 4
    }
    h *= 60
    if (h < 0) h += 360
  } else if (typeof preserveHue === 'number' && Number.isFinite(preserveHue)) {
    h = ((preserveHue % 360) + 360) % 360
  }

  return {
    h: round(h, 2),
    s: max === 0 ? 0 : round((delta / max) * 100, 2),
    v: round(max * 100, 2),
    a: clamp(color.a, 0, 1)
  }
}

export function hsvToRgb(color: ColorPickerHsv): ColorPickerRgb {
  const h = ((color.h % 360) + 360) % 360
  const s = clamp(color.s, 0, 100) / 100
  const v = clamp(color.v, 0, 100) / 100
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0

  if (h < 60) {
    r = c
    g = x
  } else if (h < 120) {
    r = x
    g = c
  } else if (h < 180) {
    g = c
    b = x
  } else if (h < 240) {
    g = x
    b = c
  } else if (h < 300) {
    r = x
    b = c
  } else {
    r = c
    b = x
  }

  return {
    r: clamp(Math.round((r + m) * 255), 0, 255) || 0,
    g: clamp(Math.round((g + m) * 255), 0, 255) || 0,
    b: clamp(Math.round((b + m) * 255), 0, 255) || 0,
    a: clamp(color.a, 0, 1)
  }
}

export function rgbToHex(color: ColorPickerRgb, alpha = false): string {
  const toHex = (value: number) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0')
  const hex = `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`
  return alpha ? `${hex}${toHex(clamp(color.a, 0, 1) * 255)}` : hex
}

export function rgbToHsl(color: ColorPickerRgb): ColorPickerHsl {
  const r = clamp(color.r, 0, 255) / 255
  const g = clamp(color.g, 0, 255) / 255
  const b = clamp(color.b, 0, 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))

    if (max === r) {
      h = ((g - b) / delta) % 6
    } else if (max === g) {
      h = (b - r) / delta + 2
    } else {
      h = (r - g) / delta + 4
    }

    h *= 60
    if (h < 0) h += 360
  }

  return {
    h: round(h, 2),
    s: round(s * 100, 2),
    l: round(l * 100, 2),
    a: clamp(color.a, 0, 1)
  }
}

export function hslToRgb(color: ColorPickerHsl): ColorPickerRgb {
  const h = ((color.h % 360) + 360) % 360
  const s = clamp(color.s, 0, 100) / 100
  const l = clamp(color.l, 0, 100) / 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0
  let g = 0
  let b = 0

  if (h < 60) {
    r = c
    g = x
  } else if (h < 120) {
    r = x
    g = c
  } else if (h < 180) {
    g = c
    b = x
  } else if (h < 240) {
    g = x
    b = c
  } else if (h < 300) {
    r = x
    b = c
  } else {
    r = c
    b = x
  }

  return {
    r: clamp(Math.round((r + m) * 255), 0, 255) || 0,
    g: clamp(Math.round((g + m) * 255), 0, 255) || 0,
    b: clamp(Math.round((b + m) * 255), 0, 255) || 0,
    a: clamp(color.a, 0, 1)
  }
}

function formatPlainDecimal(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0'
  const raw = String(value)
  if (!raw.includes('e') && !raw.includes('E')) return raw
  const negative = raw.startsWith('-')
  const unsigned = negative ? raw.slice(1) : raw
  const [mantissa, expPart] = unsigned.toLowerCase().split('e')
  const exp = parseInt(expPart, 10)
  const [intPart = '0', fracPart = ''] = mantissa.split('.')
  const digits = `${intPart}${fracPart}`
  if (exp < 0) {
    const leadingZeros = Math.abs(exp) - intPart.length
    const result =
      leadingZeros >= 0 ? `0.${'0'.repeat(leadingZeros)}${digits}` : `${digits.slice(0, digits.length + exp)}.${digits.slice(digits.length + exp)}`
    return `${negative ? '-' : ''}${result.replace(/\.?0+$/, '') || '0'}`
  }
  const trailingZeros = exp - fracPart.length
  const result =
    trailingZeros >= 0 ? `${digits}${'0'.repeat(trailingZeros)}` : `${digits.slice(0, intPart.length + exp)}.${digits.slice(intPart.length + exp)}`
  return `${negative ? '-' : ''}${result}`
}

function normalizeAlphaStep(clamped: number): number {
  if (clamped === 0) return 0
  const byte = Math.round(clamped * 255)
  const two = round(clamped, 2)
  if (two > 0 && Math.round(two * 255) === byte) {
    return two
  }
  const three = round(clamped, 3)
  if (clamped >= 0.001 && Math.round(three * 255) === byte) {
    return three
  }
  const four = round(clamped, 4)
  if (four > 0 && Math.round(four * 255) === byte) {
    return four
  }
  return clamped
}

export function normalizeAlphaOutput(value: number): number {
  let current = clamp(value, 0, 1)
  for (let i = 0; i < 3; i++) {
    const next = normalizeAlphaStep(current)
    if (next === current) return current
    current = next
  }
  return current
}

/**
 * 格式化输出颜色字符串；showAlpha 为 false 时强制 alpha = 1 并自动降级透明格式
 */
export function formatColor(color: ColorPickerHsv, format: ColorPickerFormat, showAlpha: boolean): string {
  const rgb = hsvToRgb(color)
  const rawAlpha = showAlpha ? clamp(rgb.a, 0, 1) : 1
  const displayAlpha = formatAlpha(rawAlpha)
  const effectiveFormat = showAlpha ? format : OPAQUE_FORMAT_MAP[format]

  if (effectiveFormat === 'hex') {
    return rgbToHex(rgb)
  }

  if (effectiveFormat === 'hexa') {
    return rgbToHex({ ...rgb, a: rawAlpha }, true)
  }

  if (effectiveFormat === 'rgba') {
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${displayAlpha})`
  }

  if (effectiveFormat === 'rgb') {
    return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
  }

  if (effectiveFormat === 'hsl' || effectiveFormat === 'hsla') {
    const hsl = rgbToHsl(rgb)
    if (effectiveFormat === 'hsla') {
      return `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${displayAlpha})`
    }
    return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`
  }

  return rgbToHex(rgb)
}

/**
 * 计算纯色相对应的 HEX 字符串（供色板底色与色相滑块使用，兼容所有端）
 */
export function hueToHex(hue: number): string {
  return rgbToHex(hsvToRgb({ h: hue, s: 100, v: 100, a: 1 }))
}

/**
 * 计算预览用 rgba 字符串（各端通用）
 */
export function hsvToCssRgba(color: ColorPickerHsv, showAlpha = true): string {
  const rgb = hsvToRgb(color)
  const alpha = formatAlpha(showAlpha ? rgb.a : 1)
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`
}

export function colorToHsv(value: string, fallback: ColorPickerHsv, preserveHue?: number): ColorPickerHsv {
  const rgb = parseColor(value)
  return rgb ? rgbToHsv(rgb, preserveHue) : { ...fallback }
}

export function formatAlpha(value: number): string {
  return formatPlainDecimal(normalizeAlphaOutput(value))
}

export function getNumericInputValue(key: string, value: string): string {
  if (key === 'a') {
    const numeric = value.replace(/[^\d.]/g, '')
    const [integer = '', ...decimal] = numeric.split('.')
    return decimal.length ? `${integer}.${decimal.join('')}` : integer
  }

  return value.replace(/\D/g, '')
}

export function isSameColor(value: string, target: string, ignoreAlpha = false): boolean {
  const color = parseColor(value)
  const targetColor = parseColor(target)
  if (!color || !targetColor) return value === target
  if (rgbToHex(color) !== rgbToHex(targetColor)) return false
  if (ignoreAlpha) return true
  const colorAlpha = clamp(color.a, 0, 1)
  const targetAlpha = clamp(targetColor.a, 0, 1)
  if ((colorAlpha === 0) !== (targetAlpha === 0)) return false
  const colorByte = Math.round(colorAlpha * 255)
  const targetByte = Math.round(targetAlpha * 255)
  if (colorByte !== targetByte) return false
  if (colorByte === 0) return formatAlpha(colorAlpha) === formatAlpha(targetAlpha)
  return true
}

export function isTransparentColor(value: string): boolean {
  return typeof value === 'string' && value.trim().toLowerCase() === 'transparent'
}

export function isAlphaFormat(format: ColorPickerFormat): boolean {
  return ALPHA_FORMATS.includes(format)
}

export function isRgbFormat(format: ColorPickerFormat): boolean {
  return RGB_FORMATS.includes(format)
}

export function isHslFormat(format: ColorPickerFormat): boolean {
  return HSL_FORMATS.includes(format)
}

export function resolveFormatOptions(formats: ColorPickerFormat[], showAlpha: boolean): ColorPickerFormat[] {
  const defaultList = defaultColorFormats.filter((item) => showAlpha || !isAlphaFormat(item))
  const seen = new Set<ColorPickerFormat>()
  const filtered: ColorPickerFormat[] = []

  for (const item of formats) {
    if (!defaultColorFormats.includes(item)) continue
    if (!showAlpha && isAlphaFormat(item)) continue
    if (seen.has(item)) continue
    seen.add(item)
    filtered.push(item)
  }

  return filtered.length ? filtered : defaultList
}

export function resolveActiveFormat(format: ColorPickerFormat, options: ColorPickerFormat[]): ColorPickerFormat {
  if (options.includes(format)) return format
  const opaque = OPAQUE_FORMAT_MAP[format]
  if (options.includes(opaque)) return opaque
  return options[0] ?? 'hex'
}

export function normalizePresets(presets: ColorPickerPresetInput[], showAlpha: boolean): ColorPickerPreset[] {
  const normalized: ColorPickerPreset[] = []
  for (const item of presets) {
    const preset: ColorPickerPreset = typeof item === 'string' ? { label: item, value: item } : item
    if (!preset || typeof preset.value !== 'string') continue
    if (!showAlpha && isTransparentColor(preset.value)) continue
    if (!isValidColor(preset.value)) continue
    normalized.push(preset)
  }
  return normalized
}

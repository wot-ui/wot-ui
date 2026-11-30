/**
 * Rate 颜色解析：只描述颜色语义与受支持的线性渐变语法，不访问渲染平台。
 * App 不支持 background-clip: text，调用方按目标平台决定是否使用 gradient 字段；
 * 无论是否支持渐变，solid 都是可直接用于 Icon color 的纯色。
 */

/** 颜色解析诊断码，用于运行期一次性提示与测试断言。 */
export type RateColorDiagnostic = 'empty-active-color-array' | 'invalid-gradient' | 'missing-token'

/** 颜色解析结果。gradient 为空表示不使用文字渐变。 */
export interface RateColorResolution {
  /** 可直接给 Icon color 使用的纯色；渐变时为渐变首个有效颜色 */
  solid: string
  /** 实际可用的完整线性渐变；调用方不支持文字渐变时为 '' */
  gradient: string
  /** 渐变中的颜色，按声明顺序；纯色时为空 */
  colors: string[]
  diagnostics: RateColorDiagnostic[]
}

/** 受支持的线性渐变解析结果。 */
export interface RateLinearGradient {
  colors: string[]
  css: string
}

const ANGLE = /^-?\d+(?:\.\d+)?deg$/
const HEX = /^#(?:[\da-fA-F]{3,4}|[\da-fA-F]{6}|[\da-fA-F]{8})$/
const RGB = /^rgba?\(([^()]*)\)$/
const COLOR_STOP = /^((?:#[0-9a-fA-F]+)|(?:rgba?\([^()]*\)))(?:\s+(\d+(?:\.\d+)?%))?$/
const LINEAR_GRADIENT = /^linear-gradient\(/i
const TOKEN_VARIABLE = /^var\(\s*--wot-([\w-]+)\s*\)$/

/** 按顶层逗号切分，保留 rgba(...) 内部逗号。 */
function splitTopLevel(input: string): string[] {
  const segments: string[] = []
  let depth = 0
  let current = ''
  for (const char of input) {
    if (char === '(') depth += 1
    else if (char === ')') depth -= 1
    if (char === ',' && depth === 0) {
      segments.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  segments.push(current.trim())
  return segments
}

/** 只接受 #hex 与数值型 rgb()/rgba()，不接受百分比通道、命名色或嵌套函数。 */
function isColorToken(token: string): boolean {
  if (HEX.test(token)) return true
  const match = token.match(RGB)
  if (!match) return false
  const parts = match[1].split(',').map((part) => part.trim())
  if (parts.length < 3 || parts.length > 4) return false
  const numbers = parts.map((part) => Number(part))
  if (numbers.some((value) => !Number.isFinite(value))) return false
  const channels = numbers.slice(0, 3)
  if (channels.some((value) => value < 0 || value > 255)) return false
  return numbers.length === 3 || (numbers[3] >= 0 && numbers[3] <= 1)
}

/**
 * 解析受支持的线性渐变：`linear-gradient(<deg>, <color> [<percent>], <color> [<percent>]...)`。
 * 至少两个颜色停靠点；角度必须是 deg；其它语法返回 null，由调用方回退主题纯色。
 */
export function parseLinearGradient(input: string): RateLinearGradient | null {
  const value = input.trim()
  if (!LINEAR_GRADIENT.test(value) || !value.endsWith(')')) return null
  const body = value.slice(value.indexOf('(') + 1, -1)
  const segments = splitTopLevel(body)
  if (segments.length < 3 || !ANGLE.test(segments[0])) return null
  const colors: string[] = []
  for (let index = 1; index < segments.length; index++) {
    const match = segments[index].match(COLOR_STOP)
    if (!match || !isColorToken(match[1])) return null
    colors.push(match[1])
  }
  return { colors, css: value }
}

export interface ResolveRateColorOptions {
  /** 原始颜色值，可为 undefined 表示未传 */
  value: string | undefined
  /** 读取主题令牌；只读取调用方字符串里出现的键 */
  readToken: (key: string) => string | undefined
  /** 解析失败时使用的主题纯色 */
  fallback: string
  /** 是否允许返回文字渐变（非 App 且图标为字体字形时为 true） */
  gradientText?: boolean
}

/**
 * 把单个颜色值解析为纯色与可选渐变。
 * var(--wot-*) 走逻辑层令牌解析；无法解析的渐变一律回退 fallback，不输出空值或非法颜色。
 */
export function resolveRateColor(options: ResolveRateColorOptions): RateColorResolution {
  const diagnostics: RateColorDiagnostic[] = []
  const raw = options.value === undefined ? '' : options.value.trim()
  if (!raw) return { solid: options.fallback, gradient: '', colors: [], diagnostics }

  let resolved = raw
  const variable = raw.match(TOKEN_VARIABLE)
  if (variable) {
    const tokenValue = options.readToken(variable[1])
    if (!tokenValue) {
      diagnostics.push('missing-token')
      return { solid: options.fallback, gradient: '', colors: [], diagnostics }
    }
    resolved = tokenValue.trim()
  }

  if (/gradient\(/i.test(resolved) && !LINEAR_GRADIENT.test(resolved)) {
    diagnostics.push('invalid-gradient')
    return { solid: options.fallback, gradient: '', colors: [], diagnostics }
  }

  if (LINEAR_GRADIENT.test(resolved)) {
    const parsed = parseLinearGradient(resolved)
    if (!parsed) {
      diagnostics.push('invalid-gradient')
      return { solid: options.fallback, gradient: '', colors: [], diagnostics }
    }
    return {
      solid: parsed.colors[0],
      gradient: options.gradientText ? resolved : '',
      colors: parsed.colors,
      diagnostics
    }
  }

  return { solid: resolved, gradient: '', colors: [], diagnostics }
}

export interface ResolveRateActivePaintOptions {
  /** 用户传入的选中颜色：单值或双色数组 */
  activeColor: string | string[] | undefined
  /** 当前分数，参与 60% 阈值判断 */
  modelValue: string | number | null
  /** 总分，参与 60% 阈值判断 */
  num: number
  readToken: (key: string) => string | undefined
  fallback: string
  gradientText?: boolean
}

/**
 * 选中颜色解析：数组按总分 60% 阈值取色，不是逐星配色。
 * 空数组回退 fallback 并给出诊断；缺少第 1 项时始终使用第 0 项。
 */
export function resolveRateActivePaint(options: ResolveRateActivePaintOptions): RateColorResolution {
  const diagnostics: RateColorDiagnostic[] = []
  let value: string | undefined

  if (Array.isArray(options.activeColor)) {
    if (options.activeColor.length === 0) {
      diagnostics.push('empty-active-color-array')
      value = options.fallback
    } else {
      const score = Number(options.modelValue)
      value = score <= options.num * 0.6 || !options.activeColor[1] ? options.activeColor[0] : options.activeColor[1]
    }
  } else {
    value = options.activeColor === undefined ? options.fallback : options.activeColor
  }

  const resolved = resolveRateColor({
    value,
    readToken: options.readToken,
    fallback: options.fallback,
    gradientText: options.gradientText
  })
  return { ...resolved, diagnostics: [...diagnostics, ...resolved.diagnostics] }
}

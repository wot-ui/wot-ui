/**
 * InputNumber 数值纯逻辑。
 *
 * 目标：沿用旧版 wd-input-number 的合法输入语义（精度显示、步进、边界、严格网格、
 * 中间态清理），同时避免输出 NaN/Infinity、避免 toFixed 抛 RangeError，并对
 * 非法 props 做最小确定性保护。所有函数不依赖 Vue 与平台 API，便于定向测试。
 */

/** toFixed 规范允许 0-100 位；超出会抛 RangeError，这里作为精度上限。 */
export const MAX_PRECISION = 100
/** 浮点缩放上限：超过 15 位时 10 的幂已无法精确表示，按 15 位缩放。 */
export const MAX_SCALE_PRECISION = 15
/** 严格网格索引比较的容差，抵消 0.1 这类步进的二进制误差。 */
const INDEX_TOLERANCE = 1e-9

export interface NumberRulesInput {
  min?: number
  max?: number
  step?: number
  precision?: number | string
  stepStrictly?: boolean
  allowNull?: boolean
}

export interface NumberRules {
  min: number
  max: number
  step: number
  precision: number
  stepStrictly: boolean
  allowNull: boolean
}

/**
 * 归一化 props 的数值规则。
 * - 非有限 min / max / step 回退到默认值或安全值；
 * - step <= 0 视为 1，保证步进有确定方向；
 * - precision 截断为 0..100 的整数，非整数/负数/非有限按 0；
 * - min > max 时把上界收敛到下界，区间退化为单点。
 */
export function createNumberRules(input: NumberRulesInput): NumberRules {
  const rawMin = Number(input.min)
  const min = Number.isFinite(rawMin) ? rawMin : 1
  const rawMax = Number(input.max)
  const rawStep = Number(input.step)
  const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1
  let precision = Number(input.precision)
  if (!Number.isFinite(precision) || precision < 0) precision = 0
  precision = Math.min(Math.floor(precision), MAX_PRECISION)
  let max = Number.isFinite(rawMax) ? rawMax : Number.MAX_SAFE_INTEGER
  if (max < min) max = min
  return {
    min,
    max,
    step,
    precision,
    stepStrictly: !!input.stepStrictly,
    allowNull: !!input.allowNull
  }
}

/** 空值判定：undefined / null / '' 与旧版一致。 */
export function isEmptyValue(value: unknown): value is undefined | null | '' {
  return value === undefined || value === null || value === ''
}

/** 数字的小数位数；兼容 1e-7 这类科学计数法。 */
export function decimalPrecision(value: number): number {
  if (!Number.isFinite(value)) return 0
  const text = String(value)
  const exponentIndex = text.search(/e/i)
  const mantissa = exponentIndex === -1 ? text : text.slice(0, exponentIndex)
  const exponent = exponentIndex === -1 ? 0 : Number(text.slice(exponentIndex + 1))
  const dotIndex = mantissa.indexOf('.')
  const digits = dotIndex === -1 ? 0 : mantissa.length - dotIndex - 1
  const precision = digits - exponent
  return Number.isFinite(precision) && precision > 0 ? precision : 0
}

/** 10 的幂，精度超过缩放上限时截断，避免极端指数。 */
function scaleOf(precision: number): number {
  return Math.pow(10, Math.min(Math.max(Math.floor(precision), 0), MAX_SCALE_PRECISION))
}

/** 按精度四舍五入；非有限值原样返回，精度先收敛到合法区间。 */
export function roundToPrecision(value: number, precision: number): number {
  if (!Number.isFinite(value)) return value
  const next = Math.min(Math.max(Math.floor(precision), 0), MAX_PRECISION)
  if (next > MAX_SCALE_PRECISION) return Number(value.toFixed(next))
  const factor = scaleOf(next)
  const scaled = value * factor
  return Number.isFinite(scaled) ? Math.round(scaled) / factor : value
}

/** 定点显示：precision 为 0 时输出 number，大于 0 时输出定点字符串。 */
function formatFixed(value: number, precision: number): string | number {
  const safe = Number.isFinite(value) ? value : 0
  const next = Math.min(Math.max(Math.floor(precision), 0), MAX_PRECISION)
  if (next === 0) return Number(safe.toFixed(0))
  return safe.toFixed(next)
}

/** 限制到闭区间；NaN 先回退到 min，保证结果有限。 */
export function clampValue(value: number, min: number, max: number): number {
  const safe = Number.isFinite(value) ? value : min
  return Math.min(Math.max(safe, min), max)
}

/**
 * 严格步进取整：把值吸附到 step 的整数倍网格（0、±step、±2step…）。
 * 网格有效范围由 [min, max] 与 step 共同决定；没有合法网格点时返回 null，
 * 由调用方降级为普通边界限制。
 */
export function snapToStep(value: number, rules: NumberRules): number | null {
  const stepPrecision = decimalPrecision(rules.step)
  const scale = scaleOf(stepPrecision)
  const scaledStep = Math.round(rules.step * scale)
  if (!scaledStep) return null
  const minIndex = Math.ceil((rules.min * scale) / scaledStep - INDEX_TOLERANCE)
  const maxIndex = Math.floor((rules.max * scale) / scaledStep + INDEX_TOLERANCE)
  if (minIndex > maxIndex) return null
  const index = Math.round((value * scale) / scaledStep)
  const clampedIndex = Math.min(Math.max(index, minIndex), maxIndex)
  const snapped = (clampedIndex * scaledStep) / scale
  return roundToPrecision(snapped, Math.max(stepPrecision, rules.precision))
}

/** 应用严格网格、边界与精度；非法值回退到 min。 */
export function normalizeValue(value: number, rules: NumberRules): number {
  let result = Number.isFinite(value) ? value : rules.min
  if (rules.stepStrictly) {
    const snapped = snapToStep(result, rules)
    result = snapped === null ? result : snapped
  }
  result = clampValue(result, rules.min, rules.max)
  return roundToPrecision(result, rules.precision)
}

/**
 * 字符串/数字 → 归一化数值。
 * 空值：allowNull 返回 NaN（由调用方表示为空串），否则返回 min。
 * 中间态：末尾 '.'、开头 '.'、'-.'、单独的 '-' 都先补全再解析。
 * 非有限值（NaN、Infinity、非法字符串）回退 min，不向下游传 NaN/Infinity。
 */
export function toNumber(value: unknown, rules: NumberRules): number {
  if (rules.allowNull && isEmptyValue(value)) return NaN
  if (isEmptyValue(value)) return rules.min
  let text = String(value)
  if (text.endsWith('.')) text = text.slice(0, -1)
  if (text.startsWith('.')) text = '0' + text
  if (text.startsWith('-.')) text = '-0' + text.slice(1)
  if (text === '-' || text === '') return rules.min
  const num = Number(text)
  if (!Number.isFinite(num)) return rules.min
  return normalizeValue(num, rules)
}

/** 修正后的显示值：precision 为 0 输出 number，大于 0 输出定点字符串。 */
export function formatValue(value: unknown, rules: NumberRules): string | number {
  if (rules.allowNull && isEmptyValue(value)) return ''
  return formatFixed(toNumber(value, rules), rules.precision)
}

/**
 * 仅显示格式化，不做边界/步进修正（updateOnInit=false 的初始显示）。
 * 与旧版一致：空值/非法值直接返回 min，不补精度位数。
 */
export function formatDisplayValue(value: unknown, rules: NumberRules): string | number {
  if (rules.allowNull && isEmptyValue(value)) return ''
  if (isEmptyValue(value)) return rules.min
  const num = Number(value)
  if (!Number.isFinite(num)) return rules.min
  return formatFixed(num, rules.precision)
}

/**
 * 原始步进加法：只做缩放整数加法，不应用边界/网格/精度。
 * 用于按钮可用性判断，避免严格模式把待减的值过早吸附回当前网格。
 */
export function addStepRaw(value: number, delta: number, rules: NumberRules): number {
  if (!Number.isFinite(value)) return rules.min
  const precision = Math.max(decimalPrecision(value), decimalPrecision(delta), decimalPrecision(rules.step))
  const scale = scaleOf(precision)
  const scaledValue = Math.round(value * scale)
  const scaledDelta = Math.round(delta * scale)
  const next = (scaledValue + scaledDelta) / scale
  return Number.isFinite(next) ? next : rules.min
}

/** 步进并归一化：先做整数缩放加减，再统一走严格网格/边界/精度。 */
export function addStepValue(value: number, delta: number, rules: NumberRules): number {
  return normalizeValue(addStepRaw(value, delta, rules), rules)
}

/**
 * 清理输入：只保留数字、小数点和负号；负号只保留在最前；只保留第一个小数点。
 * precision 为 0 时丢弃小数部分（与旧版一致），但纯符号中间态（'-'、'.'、'-.'）保留，
 * 避免用户刚按一次就被清空。
 */
export function cleanInputValue(raw: string, precision: number): string {
  if (!raw) return ''
  let cleaned = raw.replace(/[^\d.-]/g, '')
  const negative = cleaned.startsWith('-')
  cleaned = cleaned.replace(/-/g, '')
  if (negative) cleaned = '-' + cleaned
  const digits = cleaned.replace(/[^\d]/g, '')
  const safePrecision = Math.max(Math.floor(precision), 0)
  if (safePrecision > 0) {
    const parts = cleaned.split('.')
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('')
  } else if (digits !== '') {
    cleaned = cleaned.split('.')[0]
  } else {
    // 仅符号/小数点：保留一个可继续输入的前缀，不当作空值提交。
    return cleaned === '' ? '' : cleaned.slice(0, 2)
  }
  if (cleaned.startsWith('.')) return '0' + cleaned
  if (cleaned.startsWith('-.')) return '-0' + cleaned.substring(1)
  return cleaned
}

/**
 * 是否为输入中间态：'-'、'.'、'-.'、'1.' 以及 precision>0 时尚未出现小数点的整数。
 * 中间态只更新显示，不提交 update/change；失焦或按钮操作时再做修正。
 */
export function isIntermediateValue(value: string, precision: number): boolean {
  if (!value) return false
  const text = String(value)
  if (text === '-') return true
  if (text.endsWith('.')) return true
  if (text.startsWith('.')) return true
  if (text.startsWith('-.')) return true
  if (Math.max(Math.floor(precision), 0) > 0 && text.indexOf('.') === -1) return true
  return false
}

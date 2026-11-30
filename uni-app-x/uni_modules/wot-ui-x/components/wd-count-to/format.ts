import { normalizeCountdownTime } from '../wd-count-down/countdown-timer'

/**
 * CountTo 的纯函数部分：旧版 easingFn 与数值格式化的移植。
 * 不引用旧 src 的 common/util，也不依赖组件实例，便于单独用 Contract 测试固定边界。
 */

/** 非有限数值（NaN / Infinity）按 0 处理，避免 toFixed 输出 NaN 或 Infinity。 */
export function normalizeCountToValue(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

/** decimals 需大于等于 0；负数与非整数按旧约束收敛到合法区间，避免 toFixed 抛 RangeError。 */
export function normalizeDecimals(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.floor(value)))
}

/**
 * 旧版二次缓出纯函数移植。
 * 旧实现在 d = 0 时返回 NaN；这里退化为终值，duration = 0 由调用方直接返回精确终值。
 */
export function countToEasing(t = 0, b = 0, c = 0, d = 0): number {
  if (d <= 0) return b + c
  return (c * (-Math.pow(2, (-10 * t) / d) + 1) * 1024) / 1023 + b
}

export type CountToValueOptions = {
  startVal: number
  endVal: number
  duration: number
  /** 计时器剩余时间，来自共用内核的 current.total。 */
  remain: number
  useEasing: boolean
}

/**
 * 由剩余时间还原当前数值，公式与旧版 parseFormat 一致：
 * - 递增：startVal → endVal；
 * - 递减（startVal > endVal）：以 startVal 为基准减去缓动增量；
 * - 结束或 duration = 0：直接返回精确 endVal，杜绝 NaN/Infinity 与浮点尾差。
 */
export function countToValueAt(options: CountToValueOptions): number {
  const startVal = normalizeCountToValue(options.startVal)
  const endVal = normalizeCountToValue(options.endVal)
  const duration = normalizeCountdownTime(options.duration)
  const remain = Number.isFinite(options.remain) ? options.remain : 0

  if (duration === 0 || remain <= 0) return endVal

  const elapsed = Math.min(Math.max(duration - remain, 0), duration)
  const decreasing = startVal > endVal
  let value: number

  if (options.useEasing) {
    value = decreasing
      ? startVal - countToEasing(elapsed, 0, startVal - endVal, duration)
      : countToEasing(elapsed, startVal, endVal - startVal, duration)
  } else {
    value = decreasing ? startVal - (startVal - endVal) * (elapsed / duration) : startVal + (endVal - startVal) * (elapsed / duration)
  }

  // 旧版用单侧钳制吸收缓动函数的浮点尾差，保证不会越过终值。
  return decreasing ? Math.max(endVal, value) : Math.min(endVal, value)
}

/** 按旧版规则插入千分位；separator 为空时不分隔，负数保留符号。 */
function groupInteger(integerPart: string, separator: string): string {
  if (!separator) return integerPart
  // 只扫描原始数字一次，避免数字分隔符再次匹配导致死循环；回调保留 $ 等字面值。
  return integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, () => separator)
}

/** 数值格式化：decimals / decimal / separator 与旧版 formatNumber 对齐。 */
export function formatCountToNumber(value: number, decimals: number, decimal: string, separator: string): string {
  const safeValue = normalizeCountToValue(value)
  const digits = normalizeDecimals(decimals)
  const parts = safeValue.toFixed(digits).split('.')
  const integerPart = groupInteger(parts[0], typeof separator === 'string' ? separator : '')
  const decimalPart = parts.length > 1 ? decimal + parts[1] : ''
  return integerPart + decimalPart
}

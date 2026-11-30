/** 回弹与旧版一致：300ms，复位期间开启过渡。 */
export const SLIDE_VERIFY_RESET_DURATION = 300
/** 旧 `transition: all 0.3s ease`。 */
export const SLIDE_VERIFY_RESET_TRANSITION = 'all 0.3s ease'

/** 浮点相加会产生 40.00000000000001px，统一收敛到两位小数再输出。 */
export function roundSlideVerifyPx(value: number): number {
  return Math.round(value * 100) / 100
}

/** 把像素数值格式化为原生样式可用的具体值，不输出 NaN/Infinity。 */
export function formatSlideVerifyPx(value: number): string {
  return `${Number.isFinite(value) ? roundSlideVerifyPx(value) : 0}px`
}

/**
 * 只接受数字与 px 字符串；其它单位无法在原生端推导具体像素，返回 fallback。
 * 与旧版一样，0、负数与非有限值都回落到组件默认高度。
 */
export function resolveSlideVerifyPx(value: string | number | undefined | null, fallback: number): number {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : fallback
  if (typeof value !== 'string') return fallback
  const match = /^(\d+(?:\.\d+)?)px$/.exec(value.trim())
  if (!match) return fallback
  const px = Number(match[1])
  return Number.isFinite(px) && px > 0 ? px : fallback
}

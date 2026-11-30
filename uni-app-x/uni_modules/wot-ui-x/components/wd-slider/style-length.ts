/** 只接受数字或 px 字符串；其它单位无法推导具体像素，返回 null 交调用方回退。 */
export function parseSliderPx(value: string | number | null | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null
  if (typeof value !== 'string') return null
  const match = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(value.trim())
  if (!match) return null
  const px = Number(match[1])
  return Number.isFinite(px) ? px : null
}

export function roundSliderPx(value: number): number {
  return Math.round(value * 100) / 100
}

/** 输出具体 px；非有限值收敛为 0，不写 NaN/Infinity。 */
export function formatSliderPx(value: number): string {
  return `${Number.isFinite(value) ? roundSliderPx(value) : 0}px`
}

/** 仅计算生成器输出的单层 px 加法/除法；其它具体 CSS 值保持原样。 */
export function resolveSliderSpacing(value: string): string {
  const match = /^calc\(\s*([\d.]+)px(?:\s*\/\s*([\d.]+))?\s*\+\s*([\d.]+)px\s*\)$/.exec(value)
  if (!match) return value
  const divisor = match[2] === undefined ? 1 : Number(match[2])
  return divisor > 0 ? formatSliderPx(Number(match[1]) / divisor + Number(match[3])) : value
}

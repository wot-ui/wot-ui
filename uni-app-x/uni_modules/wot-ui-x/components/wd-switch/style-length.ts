/** 尺寸解析结果：fontSize 用于根节点，px 供内层、滑块与图标计算具体数值。 */
export interface SwitchSizeValue {
  fontSize: string
  px: number
}

/** 浮点乘法会产生 50.800000000000004px 这类值，统一收敛到两位小数再输出。 */
export function roundSwitchPx(value: number): number {
  return Math.round(value * 100) / 100
}

/** 把像素数值格式化为原生样式可用的具体值，不输出 NaN/Infinity。 */
export function formatSwitchPx(value: number): string {
  return `${Number.isFinite(value) ? roundSwitchPx(value) : 0}px`
}

/** 只接受数字与 px 字符串；其它单位无法在原生端推导具体像素，返回 null 交调用方回落。 */
export function parseSwitchPx(value: string | number | undefined | null): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  if (typeof value !== 'string') return null
  const match = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(value.trim())
  if (!match) return null
  const px = Number(match[1])
  return Number.isFinite(px) && px > 0 ? px : null
}

/**
 * 解析根字号。旧版用 `if (props.size)` 判空，0 与空串都回落到主题尺寸（26px）；
 * 本轮同样把非正数、无法换算的 em/rem 等单位统一回落到主题默认值，差异记录在 handoff。
 */
export function resolveSwitchSize(size: string | number | undefined, defaultPx: number): SwitchSizeValue {
  const parsed = size ? parseSwitchPx(size) : null
  const px = parsed === null ? defaultPx : parsed
  return { fontSize: `${px}px`, px }
}

/** 仅解析组件长度使用的 px/em 与 calc 四则运算；em 以当前 Switch size 为基准。 */
export function resolveSwitchLength(value: string, size: number, fallback: number): number {
  const expression = value.trim().replace(/calc\(/g, '(')
  const parts = expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:px|em)?|[()+*/-]/g) || []
  if (parts.join('') !== expression.replace(/\s/g, '')) return fallback
  let index = 0
  function atom(): number {
    const part = parts[index++]
    if (part === '(') {
      const result = sum()
      if (parts[index++] !== ')') return NaN
      return result
    }
    if (part === '-') return -atom()
    if (part === '+') return atom()
    if (!part || !/^[\d.]/.test(part)) return NaN
    return parseFloat(part) * (part.endsWith('em') ? size : 1)
  }
  function product(): number {
    let result = atom()
    while (parts[index] === '*' || parts[index] === '/') {
      const operator = parts[index++]
      const right = atom()
      result = operator === '*' ? result * right : result / right
    }
    return result
  }
  function sum(): number {
    let result = product()
    while (parts[index] === '+' || parts[index] === '-') {
      const operator = parts[index++]
      const right = product()
      result = operator === '+' ? result + right : result - right
    }
    return result
  }
  const result = sum()
  return index === parts.length && Number.isFinite(result) && result >= 0 ? roundSwitchPx(result) : fallback
}

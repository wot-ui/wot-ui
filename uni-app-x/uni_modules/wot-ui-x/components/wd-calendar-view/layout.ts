/** 面板渲染和滚动定位共用的长度换算；不从任意字符串中截取第一个数字。 */
function rpxToPx(value: number): number {
  if (typeof uni !== 'undefined') {
    // 使用平台换算，保留 pages.json 的宽屏 rpx 适配规则。
    const api = uni as unknown as { rpx2px?: (value: number, width?: number) => number; upx2px?: (value: number, width?: number) => number }
    const convert = api.rpx2px ?? api.upx2px
    if (typeof uni.getWindowInfo === 'function') {
      const width = uni.getWindowInfo().windowWidth
      // Web 换算 API 缓存首次屏宽；显式传入最新窗口宽度才能响应 resize。
      if (Number.isFinite(width) && width > 0) return convert ? convert(value, width) : (value * width) / 750
    }
    if (convert) return convert(value)
  }
  return value / 2
}

/** 支持 px/rpx、无单位数及这些长度的 calc 加减；无参照的百分比等返回 fallback。 */
export function parsePx(value: string | number | undefined | null, fallback: number): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback
  if (typeof value !== 'string') return fallback
  const input = value.trim()
  const number = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)'
  const single = new RegExp(`^([+-]?${number})(px|rpx)?$`).exec(input)
  const convert = (amount: number, unit: string | undefined) => (unit === 'rpx' ? rpxToPx(amount) : amount)
  if (single) {
    const result = convert(Number(single[1]), single[2])
    return Number.isFinite(result) ? result : fallback
  }
  if (!input.startsWith('calc(') || !input.endsWith(')')) return fallback
  const expression = input.slice(5, -1).trim()
  const term = new RegExp(`([+-]?)\\s*(${number})(px|rpx)`, 'gy')
  let cursor = 0
  let result = 0
  let count = 0
  while (cursor < expression.length) {
    term.lastIndex = cursor
    const match = term.exec(expression)
    if (!match || (count > 0 && !match[1])) return fallback
    result += (match[1] === '-' ? -1 : 1) * convert(Number(match[2]), match[3])
    cursor = term.lastIndex
    while (/\s/.test(expression.charAt(cursor)) && cursor < expression.length) cursor++
    count++
  }
  return count > 0 && Number.isFinite(result) ? result : fallback
}

/** 保留 calc 内部空格，再按 CSS 的 1–4 值规则展开间距。 */
export function parseSpacing(
  value: string | undefined | null,
  fallback: [number, number, number, number] = [0, 0, 0, 0]
): [number, number, number, number] {
  if (!value) return fallback
  const parts = value.trim().match(/calc\([^()]*\)|[^\s]+/g) ?? []
  if (parts.length < 1 || parts.length > 4) return fallback
  const sizes = parts.map((part) => parsePx(part, Number.NaN))
  if (sizes.some((size) => !Number.isFinite(size))) return fallback
  if (sizes.length === 1) return [sizes[0], sizes[0], sizes[0], sizes[0]]
  if (sizes.length === 2) return [sizes[0], sizes[1], sizes[0], sizes[1]]
  if (sizes.length === 3) return [sizes[0], sizes[1], sizes[2], sizes[1]]
  return [sizes[0], sizes[1], sizes[2], sizes[3]]
}

export function verticalSpacing(value: string | undefined | null): number {
  const spacing = parseSpacing(value)
  return spacing[0] + spacing[2]
}

export function horizontalSpacing(value: string | undefined | null): number {
  const spacing = parseSpacing(value)
  return spacing[1] + spacing[3]
}

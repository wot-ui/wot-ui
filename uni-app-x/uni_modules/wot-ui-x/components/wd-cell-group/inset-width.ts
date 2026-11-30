/** 从 margin 简写中取出横向留白，函数值中的空格不作为分隔符。 */
export function insetWidth(margin: string): string {
  const parts: string[] = []
  let depth = 0
  let value = ''
  for (const char of margin.trim()) {
    if (char === '(') depth++
    if (char === ')') depth--
    if (/\s/.test(char) && depth === 0) {
      if (value) parts.push(value)
      value = ''
    } else value += char
  }
  if (value) parts.push(value)
  const right = parts[1] || parts[0] || '0px'
  const left = parts[3] || right
  // auto margin 不占固定宽度；纯 0 补单位以满足原生 calc 的长度要求。
  const length = (part: string) => (part === 'auto' || part === '0' ? '0px' : part)
  return `calc(100% - ${length(left)} - ${length(right)})`
}

/**
 * Text 的纯格式化逻辑。
 *
 * 来源：旧库 `src/uni_modules/wot-ui/common/formatDate.ts` 与
 * `components/wd-text/wd-text.vue` 中的 formatText / formatNumber。
 * 这里只做等价搬运，避免运行时依赖外层旧库；业务规则未改写。
 */

/** 日期格式化函数，替代 dayjs.format()。来源：旧库 common/formatDate.ts。 */
export function formatDate(date: number | Date, format: string): string {
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) {
    return 'Invalid Date'
  }

  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hours = d.getHours()
  const minutes = d.getMinutes()
  const seconds = d.getSeconds()

  const tokens: Record<string, string> = {
    YYYY: String(year),
    YY: String(year).slice(-2),
    MM: String(month).padStart(2, '0'),
    M: String(month),
    DD: String(day).padStart(2, '0'),
    D: String(day),
    HH: String(hours).padStart(2, '0'),
    H: String(hours),
    mm: String(minutes).padStart(2, '0'),
    m: String(minutes),
    ss: String(seconds).padStart(2, '0'),
    s: String(seconds)
  }

  const pattern = Object.keys(tokens)
    .sort((a, b) => b.length - a.length)
    .join('|')

  return format.replace(new RegExp(pattern, 'g'), (match) => tokens[match] || match)
}

/** 手机号/姓名脱敏。来源：旧库 wd-text.vue 的 formatText。 */
export function formatText(text: string, format: boolean, mode: string): string {
  if (format) {
    if (mode === 'phone') {
      return text.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
    } else if (mode === 'name') {
      return text.replace(/^(.).*(.)$/, '$1**$2')
    } else {
      throw new Error('mode must be one of phone or name for encryption')
    }
  }
  return text
}

/** 金额千分位，保留两位小数。来源：旧库 wd-text.vue 的 formatNumber。 */
export function formatNumber(num: number | string): string {
  const fixed = Number(num).toFixed(2)
  const parts = fixed.split('.')
  let integer = parts[0]
  const decimal = parts.length > 1 ? '.' + parts[1] : ''
  const rgx = /(\d+)(\d{3})/
  while (rgx.test(integer)) {
    integer = integer.replace(rgx, '$1,$2')
  }
  return integer + decimal
}

/** 按旧库顺序计算显示文本：date / price 分支优先于 format 脱敏。 */
export function formatTextValue(text: string | number, mode: string, format: boolean): string {
  if (mode === 'date') {
    return formatDate(Number(text), 'YYYY-MM-DD')
  }
  if (mode === 'price') {
    return formatNumber(text)
  }
  return formatText(`${text}`, format, mode)
}

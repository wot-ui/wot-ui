/**
 * Textarea 的纯格式化辅助；只处理字符串，不依赖 Vue 或平台 API。
 *
 * 与旧版一致：只有 showWordLimit 且 maxlength 为合法非负值时才按 UTF-16 长度预算截断；
 * 字数统计仍按 Unicode 码点，两种口径分开。截断点落在完整代理对中间时只丢弃被切开的高代理项，
 * 复用现有 Input 已采用的策略，不改写“按码点/字素簇限长”，也不清洗原值里已有的孤立代理项。
 */

/** 把绑定值转成展示文本；null / undefined 视为空串，数字 0 保留为 "0"。 */
export function toTextareaText(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value)
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff
}

export interface FormattedTextareaValue {
  /** 实际展示/回写的文本。 */
  value: string
  /** 是否发生截断；初始化仍无条件写回一次。 */
  truncated: boolean
}

/**
 * 按旧版门槛格式化值：
 * - maxlength 为负数（含 -1 与非法负数）一律视为不限制，不使用 substring 的负索引意外行为；
 * - showWordLimit 为 false 时不主动截断，即使 maxlength 更小；
 * - 预算点是 UTF-16 下标，恰好切开完整代理对时退回一个完整字符边界。
 */
export function formatTextareaValue(value: unknown, maxlength: number, showWordLimit: boolean): FormattedTextareaValue {
  const text = toTextareaText(value)
  if (!showWordLimit || !(maxlength >= 0) || text.length <= maxlength) {
    return { value: text, truncated: false }
  }
  let formatted = text.slice(0, maxlength)
  if (maxlength > 0 && isHighSurrogate(formatted.charCodeAt(formatted.length - 1)) && isLowSurrogate(text.charCodeAt(maxlength))) {
    formatted = formatted.slice(0, -1)
  }
  return { value: formatted, truncated: true }
}

/** Unicode 码点计数，不声称等于字素簇（grapheme）长度。 */
export function countTextareaCodePoints(text: string): number {
  return Array.from(text).length
}

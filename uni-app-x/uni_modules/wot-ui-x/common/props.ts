/** 所有组件共用的外观扩展属性。 */
export const baseProps = {
  /**
   * 根节点自定义样式。
   * 默认值: ''
   */
  customStyle: { type: String, default: '' },
  /**
   * 根节点外部样式类。
   * 默认值: ''
   */
  customClass: { type: String, default: '' }
}

/** 为数字尺寸补充 px，已带单位的字符串原样保留。 */
export function addUnit(value: string | number): string {
  return typeof value === 'number' || /^\d+(\.\d+)?$/.test(value) ? `${value}px` : value
}

/** 拼接样式时保留用户样式的覆盖优先级。 */
export function styleToString(style: Record<string, string>): string {
  return Object.entries(style)
    .map(([key, value]) => `${key}:${value};`)
    .join('')
}

/** 读取文字相关的独立声明，保留重复声明的后置覆盖及 important 优先级。 */
export function getStyleValue(style: string, property: string): string | undefined {
  let result: string | undefined
  let important = false
  for (const declaration of style.split(';')) {
    const colon = declaration.indexOf(':')
    if (colon < 0 || declaration.slice(0, colon).trim().toLowerCase() !== property.toLowerCase()) continue
    const raw = declaration.slice(colon + 1).trim()
    const nextImportant = /!important\s*$/i.test(raw)
    const value = raw.replace(/!important\s*$/i, '').trim()
    if (value && (!important || nextImportant)) {
      result = value
      important = nextImportant
    }
  }
  return result
}

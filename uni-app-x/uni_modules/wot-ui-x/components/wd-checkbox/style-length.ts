/** 将旧 calc 乘法折叠为具体长度，保留其他值与单位。 */
export function resolveCheckboxLength(value: string): string {
  return value.replace(
    /calc\(\s*(-?[\d.]+)\s*\*\s*(-?[\d.]+)(px|rpx)\s*\)/g,
    (_, factor: string, length: string, unit: string) => `${Number(factor) * Number(length)}${unit}`
  )
}

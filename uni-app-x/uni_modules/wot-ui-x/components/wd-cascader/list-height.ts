/** 将旧版的单项乘法计算为原生长度，同时保留组件覆盖的具体值。 */
export function resolveListHeight(value: string) {
  const match = /^calc\(\s*([\d.]+)\s*\*\s*([\d.]+)([a-z%]+)\s*\)$/i.exec(value)
  return match ? `${Number(match[1]) * Number(match[2])}${match[3]}` : value
}

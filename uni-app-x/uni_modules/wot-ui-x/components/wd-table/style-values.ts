export const TABLE_HEADER_HEIGHT = 44

export function resolveTableShadowGradient(value: string): string {
  let gradient = value
  // #ifdef APP
  // 原生端使用方向关键字；270deg 在当前基座被渲染为纵向渐变。
  // 保留主题颜色，只将水平角度及两端色标改成等价的原生写法。
  gradient = gradient
    .replace(/^linear-gradient\(\s*270deg\s*,/, 'linear-gradient(to left,')
    .replace(/\s+0%(\s*,)/, '$1')
    .replace(/\s+100%(\s*\))$/, '$1')
  // #endif
  return gradient
}

export function resolveTableRightShadowGradient(value: string): string {
  let gradient = value
    .replace(/^linear-gradient\(\s*270deg\s*,/, 'linear-gradient(90deg,')
    .replace(/^linear-gradient\(\s*to\s+left\s*,/, 'linear-gradient(to right,')
  // #ifdef APP
  gradient = gradient
    .replace(/^linear-gradient\(\s*90deg\s*,/, 'linear-gradient(to right,')
    .replace(/\s+0%(\s*,)/, '$1')
    .replace(/\s+100%(\s*\))$/, '$1')
  // #endif
  return gradient
}

export function resolveBorderWidth(borderWidth: string): string {
  const value = String(borderWidth).trim()
  return /^\d+(?:\.\d+)?px$/.test(value) ? value : '1px'
}

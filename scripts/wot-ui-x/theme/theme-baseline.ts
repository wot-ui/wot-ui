export function normalizeThemeBaseline(values: Record<string, string>): Record<string, string> {
  const normalized = { ...values }
  const gradient = normalized['table-shadow-gradient']
  if (gradient !== undefined) normalized['table-shadow-gradient'] = gradient.replace(/^linear-gradient\(to left,/, 'linear-gradient(270deg,')
  return normalized
}

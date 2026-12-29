const SEMVER_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
const VERSION_MARKER_RE = /\^\(([^)]+)\)/g
const INLINE_CODE_RE = /`[^`]*`/g
const LOWEST_VERSION_PLACEHOLDER = '$LOWEST_VERSION$'

export interface DocVersionBadgeEntry {
  line: number
  apiName: string
  version: string
}

export interface DocVersionBadgeAudit {
  entries: DocVersionBadgeEntry[]
  invalidMarkers: Array<{ line: number; raw: string }>
  rawBadgeLines: number[]
}

function findInlineCodeRanges(line: string) {
  const ranges: Array<{ start: number; end: number }> = []
  for (const match of line.matchAll(INLINE_CODE_RE)) {
    const start = match.index ?? 0
    ranges.push({ start, end: start + match[0].length })
  }
  return ranges
}

export function isValidVersionMarker(version: string) {
  return version === LOWEST_VERSION_PLACEHOLDER || SEMVER_VERSION_RE.test(version)
}

export function scanDocVersionBadges(content: string): DocVersionBadgeAudit {
  const entries: DocVersionBadgeEntry[] = []
  const invalidMarkers: Array<{ line: number; raw: string }> = []
  const rawBadgeLines: number[] = []
  const lines = content.split(/\r?\n/)
  let inFence = false

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const trimmed = line.trim()
    if (trimmed.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence) continue

    const codeRanges = findInlineCodeRanges(line)
    const isInCode = (offset: number) => codeRanges.some((range) => offset >= range.start && offset < range.end)

    for (const badgeMatch of line.matchAll(/<Badge\b/g)) {
      if (!isInCode(badgeMatch.index ?? 0)) {
        rawBadgeLines.push(index + 1)
        break
      }
    }

    for (const match of line.matchAll(VERSION_MARKER_RE)) {
      const offset = match.index ?? 0
      if (isInCode(offset)) continue
      const version = match[1].trim()
      if (!isValidVersionMarker(version)) {
        invalidMarkers.push({ line: index + 1, raw: match[0] })
        continue
      }
      const firstCell = trimmed.startsWith('|') ? (trimmed.split('|')[1] ?? '').trim() : ''
      const apiName = firstCell.replace(VERSION_MARKER_RE, '').trim() || `line:${index + 1}`
      entries.push({ line: index + 1, apiName, version })
    }
  }

  return { entries, invalidMarkers, rawBadgeLines }
}

export function checkVersionBadgeParity(slug: string, zhContent: string, enContent: string): string[] {
  const issues: string[] = []
  const zh = scanDocVersionBadges(zhContent)
  const en = scanDocVersionBadges(enContent)

  for (const line of zh.rawBadgeLines) {
    issues.push(`${slug}: 中文 X 文档第 ${line} 行不得手写 <Badge>，请使用 ^(x.y.z) 标记`)
  }
  for (const line of en.rawBadgeLines) {
    issues.push(`${slug}: 英文 X 文档第 ${line} 行不得手写 <Badge>，请使用 ^(x.y.z) 标记`)
  }
  for (const bad of zh.invalidMarkers) {
    issues.push(`${slug}: 中文 X 文档第 ${bad.line} 行版本标记非法: ${bad.raw}`)
  }
  for (const bad of en.invalidMarkers) {
    issues.push(`${slug}: 英文 X 文档第 ${bad.line} 行版本标记非法: ${bad.raw}`)
  }

  const zhKeys = zh.entries.map((entry) => `${entry.apiName}@${entry.version}`)
  const enKeys = en.entries.map((entry) => `${entry.apiName}@${entry.version}`)
  const zhSet = new Set(zhKeys)
  const enSet = new Set(enKeys)

  for (const key of zhKeys) {
    if (!enSet.has(key)) issues.push(`${slug}: 英文 X 文档缺少版本徽标 ${key}`)
  }
  for (const key of enKeys) {
    if (!zhSet.has(key)) issues.push(`${slug}: 中文 X 文档缺少版本徽标 ${key}`)
  }

  return issues
}

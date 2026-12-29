const SEMVER_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
const VERSION_MARKER_RE = /\^\(([^)]*)\)/g
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/
const ATX_HEADING_RE = /^ {0,3}#{1,6}\s+(.+?)\s*#*$/
const CANONICAL_API_SECTION_RE =
  /^(?:([A-Za-z][A-Za-z0-9._-]*(?:\s+[A-Za-z][A-Za-z0-9._-]*)*)\s+)?(external\s+style\s+classes|external\s+classes|外部样式类|css\s+variables|css\s*变量|data\s+structure|数据结构|event\s+payload|事件载荷|attributes|props|属性|events|事件|slots|插槽|methods|expose|方法|options|配置项)$/i
const LOWEST_VERSION_PLACEHOLDER = '$LOWEST_VERSION$'

interface CodeFenceState {
  char: '`' | '~'
  length: number
}

export interface DocVersionBadgeEntry {
  line: number
  section: string
  apiName: string
  version: string
}

export interface DocVersionBadgeAudit {
  entries: DocVersionBadgeEntry[]
  invalidMarkers: Array<{ line: number; raw: string }>
  rawBadgeLines: number[]
}

function updateFenceState(line: string, current: CodeFenceState | null): { state: CodeFenceState | null; isFenceLine: boolean } {
  const cleanLine = line.replace(/\r$/, '')
  if (current) {
    const closeMatch = cleanLine.match(FENCE_CLOSE_RE)
    if (closeMatch && closeMatch[1][0] === current.char && closeMatch[1].length >= current.length) {
      return { state: null, isFenceLine: true }
    }
    return { state: current, isFenceLine: false }
  }
  const openMatch = cleanLine.match(FENCE_OPEN_RE)
  if (!openMatch) return { state: null, isFenceLine: false }
  const marker = openMatch[1]
  const info = openMatch[2]
  if (marker[0] === '`' && info.includes('`')) return { state: null, isFenceLine: false }
  return { state: { char: marker[0] as '`' | '~', length: marker.length }, isFenceLine: true }
}

function findInlineCodeRanges(line: string) {
  const ranges: Array<{ start: number; end: number }> = []
  let i = 0
  while (i < line.length) {
    if (line[i] === '\\' && i + 1 < line.length) {
      i += 2
      continue
    }
    if (line[i] !== '`') {
      i += 1
      continue
    }
    let tickLen = 0
    while (i + tickLen < line.length && line[i + tickLen] === '`') {
      tickLen += 1
    }
    let search = i + tickLen
    let closeEnd = -1
    while (search < line.length) {
      if (line[search] !== '`') {
        search += 1
        continue
      }
      let runLen = 0
      while (search + runLen < line.length && line[search + runLen] === '`') {
        runLen += 1
      }
      if (runLen === tickLen) {
        closeEnd = search + runLen
        break
      }
      search += runLen
    }
    if (closeEnd !== -1) {
      ranges.push({ start: i, end: closeEnd })
      i = closeEnd
    } else {
      i += tickLen
    }
  }
  return ranges
}

function normalizeSectionKind(rawKind: string): string {
  const normalized = rawKind.replace(/\s+/g, ' ').trim().toLowerCase()
  if (normalized === 'external style classes' || normalized === 'external classes' || normalized === '外部样式类') {
    return 'external-style-classes'
  }
  if (normalized === 'css variables' || normalized === 'css变量' || normalized === 'css 变量') {
    return 'css-variables'
  }
  if (normalized === 'data structure' || normalized === '数据结构') return 'data-structure'
  if (normalized === 'event payload' || normalized === '事件载荷') return 'event-payload'
  if (normalized === 'attributes' || normalized === 'props' || normalized === '属性') return 'attributes'
  if (normalized === 'events' || normalized === '事件') return 'events'
  if (normalized === 'slots' || normalized === '插槽') return 'slots'
  if (normalized === 'methods' || normalized === 'expose' || normalized === '方法') return 'methods'
  if (normalized === 'options' || normalized === '配置项') return 'options'
  return normalized
}

function normalizeApiSection(rawHeading: string): string {
  const cleaned = rawHeading.replace(VERSION_MARKER_RE, '').replace(/`/g, '').replace(/\s+/g, ' ').trim()
  const match = cleaned.match(CANONICAL_API_SECTION_RE)
  if (!match) return ''
  const prefix = match[1]?.replace(/\s+/g, ' ').trim().toLowerCase() ?? ''
  const kind = normalizeSectionKind(match[2])
  return prefix ? `${prefix} ${kind}` : kind
}

function formatEntryKey(entry: DocVersionBadgeEntry) {
  return entry.section ? `${entry.section}::${entry.apiName}@${entry.version}` : `${entry.apiName}@${entry.version}`
}

function countKeys(entries: DocVersionBadgeEntry[]) {
  const counts = new Map<string, number>()
  for (const entry of entries) {
    const key = formatEntryKey(entry)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
}

export function isValidVersionMarker(version: string) {
  return version === LOWEST_VERSION_PLACEHOLDER || SEMVER_VERSION_RE.test(version)
}

export function scanDocVersionBadges(content: string): DocVersionBadgeAudit {
  const entries: DocVersionBadgeEntry[] = []
  const invalidMarkers: Array<{ line: number; raw: string }> = []
  const rawBadgeLines: number[] = []
  const lines = content.split(/\r?\n/)
  let fence: CodeFenceState | null = null
  let currentSection = ''

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const wasInFence = fence !== null
    const next = updateFenceState(line, fence)
    fence = next.state
    if (next.isFenceLine || wasInFence) continue

    const cleanLine = line.replace(/\r$/, '')
    const headingMatch = cleanLine.match(ATX_HEADING_RE)
    if (headingMatch) {
      currentSection = normalizeApiSection(headingMatch[1])
      continue
    }

    const trimmed = cleanLine.trim()
    const codeRanges = findInlineCodeRanges(cleanLine)
    const isInCode = (offset: number) => codeRanges.some((range) => offset >= range.start && offset < range.end)

    for (const badgeMatch of cleanLine.matchAll(/<Badge\b/g)) {
      if (!isInCode(badgeMatch.index ?? 0)) {
        rawBadgeLines.push(index + 1)
        break
      }
    }

    for (const match of cleanLine.matchAll(VERSION_MARKER_RE)) {
      const offset = match.index ?? 0
      if (isInCode(offset)) continue
      const version = match[1]
      if (!isValidVersionMarker(version)) {
        invalidMarkers.push({ line: index + 1, raw: match[0] })
        continue
      }
      const firstCell = trimmed.startsWith('|') ? (trimmed.split('|')[1] ?? '').trim() : ''
      const cleanedFirstCell = firstCell
        .replace(VERSION_MARKER_RE, '')
        .trim()
        .replace(/^`+|`+$/g, '')
        .trim()
      const apiName = cleanedFirstCell || 'prose'
      entries.push({ line: index + 1, section: currentSection, apiName, version })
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

  const zhCounts = countKeys(zh.entries)
  const enCounts = countKeys(en.entries)
  const allKeys = new Set([...zhCounts.keys(), ...enCounts.keys()])

  for (const key of allKeys) {
    const zhCount = zhCounts.get(key) ?? 0
    const enCount = enCounts.get(key) ?? 0
    if (zhCount > enCount) {
      if (enCount === 0 && zhCount === 1) {
        issues.push(`${slug}: 英文 X 文档缺少版本徽标 ${key}`)
      } else {
        issues.push(`${slug}: 英文 X 文档缺少版本徽标 ${key}（中文 ${zhCount} 处，英文 ${enCount} 处）`)
      }
    } else if (enCount > zhCount) {
      if (zhCount === 0 && enCount === 1) {
        issues.push(`${slug}: 中文 X 文档缺少版本徽标 ${key}`)
      } else {
        issues.push(`${slug}: 中文 X 文档缺少版本徽标 ${key}（中文 ${zhCount} 处，英文 ${enCount} 处）`)
      }
    }
  }

  return issues
}

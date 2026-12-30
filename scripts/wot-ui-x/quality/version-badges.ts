const SEMVER_VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
const VERSION_MARKER_RE = /\^\(([^)]*)\)/g
const FENCE_OPEN_RE = /^(`{3,}|~{3,})(.*)$/
const FENCE_CLOSE_RE = /^(`{3,}|~{3,})[ \t]*$/
const THEMATIC_BREAK_RE = /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/
const ATX_HEADING_LINE_RE = /^#{1,6}(?:[ \t]|$)/
const LIST_ITEM_RE = /^([-+*]|\d{1,9}[.)])(?:([ \t]+)(.*)|()())$/
const ORDERED_MARKER_RE = /^\d+[.)]$/
const ORDERED_START_ONE_RE = /^1[.)]$/
const ATX_HEADING_RE = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/
const ASCII_ONLY_RE = /^[ -~]+$/
const CANONICAL_API_SECTION_RE =
  /^(?:([A-Za-z][A-Za-z0-9._-]*(?:\s+[A-Za-z][A-Za-z0-9._-]*)*)\s+)?(external\s+style\s+classes|external\s+classes|外部样式类|css\s+variables|css\s*变量|data\s+structure|数据结构|event\s+payload|事件载荷|attributes|props|属性|events|事件|slots|插槽|methods|expose|方法|options|配置项)$/i
const LOWEST_VERSION_PLACEHOLDER = '$LOWEST_VERSION$'
const RELEASE_VERSION_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.(0|[1-9]\d*))?$/

export const X_FIRST_RELEASE = '2.5.0'

interface CodeFenceState {
  char: '`' | '~'
  length: number
  containerIndent: number
}

interface MarkdownBlockState {
  fence: CodeFenceState | null
  listIndents: number[]
  inParagraph: boolean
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

function measureIndent(text: string, startCol = 0) {
  let col = startCol
  let index = 0
  while (index < text.length) {
    const ch = text[index]
    if (ch === ' ') {
      col += 1
      index += 1
    } else if (ch === '\t') {
      col += 4 - (col % 4)
      index += 1
    } else {
      break
    }
  }
  return { indent: col, rest: text.slice(index), index }
}

function tryOpenFence(rest: string, containerIndent: number): CodeFenceState | null {
  const openMatch = rest.match(FENCE_OPEN_RE)
  if (!openMatch) return null
  const marker = openMatch[1]
  const info = openMatch[2]
  if (marker[0] === '`' && info.includes('`')) return null
  return { char: marker[0] as '`' | '~', length: marker.length, containerIndent }
}

function advanceBlockState(line: string, state: MarkdownBlockState): boolean {
  const cleanLine = line.replace(/\r$/, '')
  const { indent, rest } = measureIndent(cleanLine)
  const isBlank = rest.length === 0

  if (state.fence) {
    if (isBlank) {
      state.inParagraph = false
      return true
    }
    if (indent < state.fence.containerIndent) {
      state.fence = null
    } else {
      if (indent - state.fence.containerIndent <= 3) {
        const closeMatch = rest.match(FENCE_CLOSE_RE)
        if (closeMatch && closeMatch[1][0] === state.fence.char && closeMatch[1].length >= state.fence.length) {
          state.fence = null
          state.inParagraph = false
          return true
        }
      }
      return true
    }
  }

  if (isBlank) {
    state.inParagraph = false
    return false
  }

  while (state.listIndents.length > 0 && indent < state.listIndents[state.listIndents.length - 1]) {
    state.listIndents.pop()
  }

  const containerIndent = state.listIndents.length > 0 ? state.listIndents[state.listIndents.length - 1] : 0
  const relIndent = indent - containerIndent
  if (relIndent >= 4 && !state.inParagraph) return true
  if (relIndent <= 3) {
    const opened = tryOpenFence(rest, containerIndent)
    if (opened) {
      state.fence = opened
      state.inParagraph = false
      return true
    }

    if (THEMATIC_BREAK_RE.test(rest)) {
      state.inParagraph = false
      return false
    }

    if (ATX_HEADING_LINE_RE.test(rest)) {
      state.inParagraph = false
      return false
    }

    const listMatch = rest.match(LIST_ITEM_RE)
    if (listMatch) {
      const marker = listMatch[1]
      const spaces = listMatch[2] ?? ''
      const afterSpaces = listMatch[3] ?? ''
      const isOrdered = ORDERED_MARKER_RE.test(marker)
      const canInterruptParagraph = afterSpaces.length > 0 && (!isOrdered || ORDERED_START_ONE_RE.test(marker))
      if (!state.inParagraph || canInterruptParagraph) {
        const markerEndCol = indent + marker.length
        const spaceCols = measureIndent(spaces, markerEndCol).indent - markerEndCol
        const contentIndent = afterSpaces.length === 0 || spaceCols >= 5 ? markerEndCol + 1 : markerEndCol + spaceCols
        state.listIndents.push(contentIndent)

        if (afterSpaces.length > 0) {
          if (spaceCols - (contentIndent - markerEndCol) >= 4) {
            state.inParagraph = false
            return true
          }
          const inlineFence = tryOpenFence(afterSpaces, contentIndent)
          if (inlineFence) {
            state.fence = inlineFence
            state.inParagraph = false
            return true
          }
        }

        state.inParagraph = afterSpaces.length > 0 && !THEMATIC_BREAK_RE.test(afterSpaces) && !ATX_HEADING_LINE_RE.test(afterSpaces)
        return false
      }
    }
  }

  state.inParagraph = true
  return false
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

function cleanHeadingText(rawHeading: string): string {
  return rawHeading.replace(VERSION_MARKER_RE, '').replace(/`/g, '').replace(/\s+/g, ' ').trim()
}

function normalizeCanonicalApiSection(rawHeading: string): string {
  const cleaned = cleanHeadingText(rawHeading)
  const match = cleaned.match(CANONICAL_API_SECTION_RE)
  if (!match) return ''
  const prefix = match[1]?.replace(/\s+/g, ' ').trim().toLowerCase() ?? ''
  const kind = normalizeSectionKind(match[2])
  return prefix ? `${prefix} ${kind}` : kind
}

function normalizeTableSection(rawHeading: string, canonicalSection: string): string {
  if (canonicalSection) return canonicalSection
  const cleaned = cleanHeadingText(rawHeading)
  if (!cleaned) return ''
  if (ASCII_ONLY_RE.test(cleaned)) return cleaned.toLowerCase()
  return `unmapped:${cleaned.toLowerCase()}`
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

function compareReleaseVersions(left: string, right: string) {
  const leftParts = left.match(RELEASE_VERSION_RE)!.slice(1)
  const rightParts = right.match(RELEASE_VERSION_RE)!.slice(1)
  for (let index = 0; index < 3; index++) {
    if (leftParts[index] !== rightParts[index]) return BigInt(leftParts[index]) < BigInt(rightParts[index]) ? -1 : 1
  }
  if (leftParts[3] !== rightParts[3]) {
    const channels = ['alpha', 'beta', 'rc', undefined]
    return channels.indexOf(leftParts[3]) - channels.indexOf(rightParts[3])
  }
  if (leftParts[3] && leftParts[4] !== rightParts[4]) {
    return BigInt(leftParts[4]) < BigInt(rightParts[4]) ? -1 : 1
  }
  return 0
}

export function checkVersionBadgeRange(slug: string, content: string, currentVersion: string): string[] {
  if (!RELEASE_VERSION_RE.test(currentVersion)) return [`${slug}: X 包版本 ${currentVersion} 不符合 X 发版版本格式`]
  const issues: string[] = []
  for (const entry of scanDocVersionBadges(content).entries) {
    if (entry.version === LOWEST_VERSION_PLACEHOLDER) continue
    const key = `${entry.apiName}@${entry.version}`
    if (!RELEASE_VERSION_RE.test(entry.version)) {
      issues.push(`${slug}: 第 ${entry.line} 行 ${key} 不符合 X 发版版本格式`)
    } else if (compareReleaseVersions(entry.version, X_FIRST_RELEASE) < 0) {
      issues.push(`${slug}: 第 ${entry.line} 行 ${key} 早于 X 首发基线 ${X_FIRST_RELEASE}`)
    } else if (compareReleaseVersions(entry.version, currentVersion) > 0) {
      issues.push(`${slug}: 第 ${entry.line} 行 ${key} 晚于当前 X 包版本 ${currentVersion}，待发布 API 请使用 $LOWEST_VERSION$`)
    }
  }
  return issues
}

export function scanDocVersionBadges(content: string): DocVersionBadgeAudit {
  const entries: DocVersionBadgeEntry[] = []
  const invalidMarkers: Array<{ line: number; raw: string }> = []
  const rawBadgeLines: number[] = []
  const lines = content.split(/\r?\n/)
  const blockState: MarkdownBlockState = { fence: null, listIndents: [], inParagraph: false }
  let currentCanonicalSection = ''
  let currentTableSection = ''

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    if (advanceBlockState(line, blockState)) continue

    const cleanLine = line.replace(/\r$/, '')
    const headingMatch = cleanLine.match(ATX_HEADING_RE)
    if (headingMatch) {
      currentCanonicalSection = normalizeCanonicalApiSection(headingMatch[1])
      currentTableSection = normalizeTableSection(headingMatch[1], currentCanonicalSection)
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
      if (cleanedFirstCell) {
        entries.push({ line: index + 1, section: currentTableSection, apiName: cleanedFirstCell, version })
      } else {
        entries.push({ line: index + 1, section: currentCanonicalSection, apiName: 'prose', version })
      }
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

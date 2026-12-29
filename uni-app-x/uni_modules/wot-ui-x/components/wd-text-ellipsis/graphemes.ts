/**
 * TextEllipsis 的字素簇切分。
 *
 * 截断点只能落在用户感知的“一个字”边界上：emoji ZWJ 序列、肤色修饰、区旗、keycap、组合变音符、
 * CRLF 都必须整体保留。运行时提供 `Intl.Segmenter` 时直接使用；缺失时退回 UAX #29 扩展字素簇规则的子集。
 * 回退实现未覆盖 GB9c（印度系文字辅音连写），这类文本在无 Segmenter 的运行时会按辅音切分，但不会拆开代理对或组合符。
 */

interface GraphemeSegment {
  segment: string
}

interface GraphemeSegmenter {
  segment: (input: string) => Iterable<GraphemeSegment>
}

type GraphemeSegmenterConstructor = new (locales?: string, options?: { granularity: 'grapheme' }) => GraphemeSegmenter

const OTHER = 0
const CR = 1
const LF = 2
const CONTROL = 3
const EXTEND = 4
const ZWJ = 5
const REGIONAL_INDICATOR = 6
const PREPEND = 7
const SPACING_MARK = 8
const HANGUL_L = 9
const HANGUL_V = 10
const HANGUL_T = 11
const HANGUL_LV = 12
const HANGUL_LVT = 13

type Range = [number, number]

function createUnicodeTester(source: string): RegExp | null {
  try {
    return new RegExp(source, 'u')
  } catch {
    return null
  }
}

const markTester = createUnicodeTester('^[\\p{Mn}\\p{Me}]$')
const spacingMarkTester = createUnicodeTester('^\\p{Mc}$')
const controlTester = createUnicodeTester('^[\\p{Cc}\\p{Zl}\\p{Zp}\\p{Cf}]$')
const pictographicTester = createUnicodeTester('^\\p{Extended_Pictographic}$')

/** 不支持 Unicode 属性转义时使用的最小组合符表：常见变音符、变体选择符、阿拉伯/希伯来/天城/泰文标记。 */
const FALLBACK_MARKS: Range[] = [
  [0x0300, 0x036f],
  [0x0483, 0x0489],
  [0x0591, 0x05bd],
  [0x05bf, 0x05bf],
  [0x05c1, 0x05c2],
  [0x05c4, 0x05c5],
  [0x05c7, 0x05c7],
  [0x0610, 0x061a],
  [0x064b, 0x065f],
  [0x0670, 0x0670],
  [0x06d6, 0x06dc],
  [0x06df, 0x06e4],
  [0x06e7, 0x06e8],
  [0x06ea, 0x06ed],
  [0x0900, 0x0903],
  [0x093a, 0x094f],
  [0x0951, 0x0957],
  [0x0962, 0x0963],
  [0x0e31, 0x0e31],
  [0x0e34, 0x0e3a],
  [0x0e47, 0x0e4e],
  [0x0eb1, 0x0eb1],
  [0x0eb4, 0x0ebc],
  [0x0ec8, 0x0ece],
  [0x1ab0, 0x1aff],
  [0x1dc0, 0x1dff],
  [0x20d0, 0x20ff],
  [0x302a, 0x302f],
  [0x3099, 0x309a],
  [0xfe00, 0xfe0f],
  [0xfe20, 0xfe2f],
  [0xe0100, 0xe01ef]
]

/** 不支持 `\p{Extended_Pictographic}` 时使用的 emoji 区段近似表，仅影响 ZWJ 序列的合并判断。 */
const FALLBACK_PICTOGRAPHIC: Range[] = [
  [0x00a9, 0x00a9],
  [0x00ae, 0x00ae],
  [0x203c, 0x203c],
  [0x2049, 0x2049],
  [0x2122, 0x2122],
  [0x2139, 0x2139],
  [0x2194, 0x2199],
  [0x21a9, 0x21aa],
  [0x231a, 0x231b],
  [0x2328, 0x2328],
  [0x23cf, 0x23cf],
  [0x23e9, 0x23f3],
  [0x23f8, 0x23fa],
  [0x24c2, 0x24c2],
  [0x25aa, 0x25ab],
  [0x25b6, 0x25b6],
  [0x25c0, 0x25c0],
  [0x25fb, 0x25fe],
  [0x2600, 0x27bf],
  [0x2934, 0x2935],
  [0x2b05, 0x2b07],
  [0x2b1b, 0x2b1c],
  [0x2b50, 0x2b50],
  [0x2b55, 0x2b55],
  [0x3030, 0x3030],
  [0x303d, 0x303d],
  [0x3297, 0x3297],
  [0x3299, 0x3299],
  [0x1f000, 0x1faff],
  [0x1fc00, 0x1fffd]
]

const FALLBACK_CONTROLS: Range[] = [
  [0x0000, 0x001f],
  [0x007f, 0x009f],
  [0x00ad, 0x00ad],
  [0x061c, 0x061c],
  [0x180e, 0x180e],
  [0x200b, 0x200b],
  [0x200e, 0x200f],
  [0x2028, 0x202e],
  [0x2060, 0x206f],
  [0xfeff, 0xfeff],
  [0xfff0, 0xfffb],
  [0xe0000, 0xe001f],
  [0xe0080, 0xe00ff]
]

/** UAX #29 Prepend 字符（常见区段）。 */
const PREPEND_RANGES: Range[] = [
  [0x0600, 0x0605],
  [0x06dd, 0x06dd],
  [0x070f, 0x070f],
  [0x0890, 0x0891],
  [0x08e2, 0x08e2],
  [0x0d4e, 0x0d4e],
  [0x110bd, 0x110bd],
  [0x110cd, 0x110cd],
  [0x111c2, 0x111c3],
  [0x1193f, 0x1193f],
  [0x11941, 0x11941],
  [0x11a3a, 0x11a3a],
  [0x11a84, 0x11a89],
  [0x11d46, 0x11d46]
]

function inRanges(codePoint: number, ranges: Range[]): boolean {
  for (let index = 0; index < ranges.length; index++) {
    const range = ranges[index]
    if (codePoint < range[0]) return false
    if (codePoint <= range[1]) return true
  }
  return false
}

function testCodePoint(tester: RegExp | null, ranges: Range[], codePoint: number, char: string): boolean {
  return tester ? tester.test(char) : inRanges(codePoint, ranges)
}

function isPictographic(codePoint: number, char: string): boolean {
  return testCodePoint(pictographicTester, FALLBACK_PICTOGRAPHIC, codePoint, char)
}

function classify(codePoint: number, char: string): number {
  if (codePoint === 0x0d) return CR
  if (codePoint === 0x0a) return LF
  if (codePoint === 0x200d) return ZWJ
  if (codePoint === 0x200c) return EXTEND
  if (codePoint >= 0x1f1e6 && codePoint <= 0x1f1ff) return REGIONAL_INDICATOR
  // 肤色修饰符与标签字符在 UAX #29 中属于 Extend。
  if (codePoint >= 0x1f3fb && codePoint <= 0x1f3ff) return EXTEND
  if (codePoint >= 0xe0020 && codePoint <= 0xe007f) return EXTEND
  if (codePoint >= 0xff9e && codePoint <= 0xff9f) return EXTEND
  if (inRanges(codePoint, PREPEND_RANGES)) return PREPEND
  if (codePoint >= 0xac00 && codePoint <= 0xd7a3) return (codePoint - 0xac00) % 28 === 0 ? HANGUL_LV : HANGUL_LVT
  if ((codePoint >= 0x1100 && codePoint <= 0x115f) || (codePoint >= 0xa960 && codePoint <= 0xa97c)) return HANGUL_L
  if ((codePoint >= 0x1160 && codePoint <= 0x11a7) || (codePoint >= 0xd7b0 && codePoint <= 0xd7c6)) return HANGUL_V
  if ((codePoint >= 0x11a8 && codePoint <= 0x11ff) || (codePoint >= 0xd7cb && codePoint <= 0xd7fb)) return HANGUL_T
  if (testCodePoint(controlTester, FALLBACK_CONTROLS, codePoint, char)) return CONTROL
  if (testCodePoint(markTester, FALLBACK_MARKS, codePoint, char)) return EXTEND
  if (codePoint === 0x0e33 || codePoint === 0x0eb3) return SPACING_MARK
  if (spacingMarkTester && spacingMarkTester.test(char)) return SPACING_MARK
  return OTHER
}

function isControlLike(type: number): boolean {
  return type === CR || type === LF || type === CONTROL
}

/**
 * 判断上一个字符与当前字符之间是否为字素簇边界（UAX #29 GB3–GB13，不含 GB9c）。
 * @param previous 上一个字符的类别
 * @param current 当前字符的类别
 * @param regionalCount 当前字符之前连续区旗字符的数量
 * @param joinsEmoji 当前字符之前是否为“图形字符 Extend* ZWJ”
 * @param currentPictographic 当前字符是否为扩展图形字符
 */
function isBoundary(previous: number, current: number, regionalCount: number, joinsEmoji: boolean, currentPictographic: boolean): boolean {
  if (previous === CR && current === LF) return false
  if (isControlLike(previous) || isControlLike(current)) return true
  if (previous === HANGUL_L && (current === HANGUL_L || current === HANGUL_V || current === HANGUL_LV || current === HANGUL_LVT)) return false
  if ((previous === HANGUL_LV || previous === HANGUL_V) && (current === HANGUL_V || current === HANGUL_T)) return false
  if ((previous === HANGUL_LVT || previous === HANGUL_T) && current === HANGUL_T) return false
  if (current === EXTEND || current === ZWJ || current === SPACING_MARK) return false
  if (previous === PREPEND) return false
  if (joinsEmoji && currentPictographic) return false
  if (previous === REGIONAL_INDICATOR && current === REGIONAL_INDICATOR && regionalCount % 2 === 1) return false
  return true
}

/**
 * 不依赖 `Intl.Segmenter` 的字素簇切分，按码位遍历，代理对不会被拆开。
 * @param text 待切分文本
 * @returns 字素簇数组
 */
export function splitGraphemesFallback(text: string): string[] {
  const clusters: string[] = []
  let cluster = ''
  let previous = OTHER
  let regionalCount = 0
  // 0：无；1：已见图形字符，可继续接 Extend；2：图形字符 Extend* 之后紧跟 ZWJ
  let emojiState = 0
  for (const char of text) {
    const codePoint = char.codePointAt(0) as number
    const type = classify(codePoint, char)
    const pictographic = isPictographic(codePoint, char)
    if (cluster && isBoundary(previous, type, regionalCount, emojiState === 2, pictographic)) {
      clusters.push(cluster)
      cluster = ''
      regionalCount = 0
      emojiState = 0
    }
    cluster += char
    regionalCount = type === REGIONAL_INDICATOR ? regionalCount + 1 : 0
    if (pictographic) {
      emojiState = 1
    } else if (emojiState === 1 && type === EXTEND) {
      emojiState = 1
    } else if (emojiState === 1 && type === ZWJ) {
      emojiState = 2
    } else {
      emojiState = 0
    }
    previous = type
  }
  if (cluster) clusters.push(cluster)
  return clusters
}

let segmenter: GraphemeSegmenter | null | undefined

function getSegmenter(): GraphemeSegmenter | null {
  if (segmenter !== undefined) return segmenter
  segmenter = null
  try {
    const intl = typeof Intl === 'undefined' ? undefined : (Intl as unknown as { Segmenter?: GraphemeSegmenterConstructor })
    if (intl && typeof intl.Segmenter === 'function') {
      segmenter = new intl.Segmenter(undefined, { granularity: 'grapheme' })
    }
  } catch {
    segmenter = null
  }
  return segmenter
}

/**
 * 把文本切分为字素簇；优先使用运行时 `Intl.Segmenter`。
 * @param text 待切分文本
 * @returns 字素簇数组，空文本返回空数组
 */
export function splitGraphemes(text: string): string[] {
  if (!text) return []
  const native = getSegmenter()
  if (!native) return splitGraphemesFallback(text)
  const clusters: string[] = []
  for (const part of native.segment(text)) {
    clusters.push(part.segment)
  }
  return clusters
}

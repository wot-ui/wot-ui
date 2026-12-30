/**
 * TextEllipsis 的截断计算，与渲染和平台测量解耦，便于单测。
 *
 * 判定只基于同宽隐藏镜像中的实测高度：
 * - 参照节点渲染 rows 行固定字符，高度即 rows 行的真实占高，不解析 CSS 行高；
 * - 候选节点的高度小于“参照高度 + 半行”时视为不超过 rows 行，容忍亚像素取整；
 * - 搜索在字素簇数量上进行，候选文本 = 去掉末尾空白的前缀 + 省略符 + 操作占位。
 */

/** 末尾省略符。 */
export const TEXT_ELLIPSIS_DOTS = '...'
/** 每轮批量测量的候选数量。 */
export const TEXT_ELLIPSIS_PROBE_COUNT = 8
/** 单次测量的最大轮数；每轮必然缩小区间，此上限只防御异常测量结果。 */
export const TEXT_ELLIPSIS_MAX_ROUNDS = 24

/** 参照节点每行使用的字符：覆盖中文与拉丁字体的行盒。 */
const REFERENCE_LINE = '国M'

/**
 * 规范化展示行数：非数字、小于 1 时按 1 行处理，小数向下取整。
 * @param rows 原始行数
 */
export function normalizeRows(rows: unknown): number {
  const value = typeof rows === 'number' ? rows : Number(rows)
  if (!Number.isFinite(value) || value < 1) return 1
  return Math.floor(value)
}

/**
 * 规范化内容：仅接受字符串；null/undefined 视为空，其余值转为字符串。
 * @param content 原始内容
 */
export function normalizeContent(content: unknown): string {
  if (typeof content === 'string') return content
  if (content === null || content === undefined) return ''
  return String(content)
}

/**
 * 生成 rows 行参照文本，用于实测 rows 行的真实高度。
 * @param rows 行数
 */
export function buildReferenceText(rows: number): string {
  const lines: string[] = []
  for (let index = 0; index < rows; index++) lines.push(REFERENCE_LINE)
  return lines.join('\n')
}

function isWhitespaceGrapheme(grapheme: string): boolean {
  return /^\s+$/.test(grapheme)
}

/**
 * 取前 count 个字素簇并去掉末尾空白，保证省略符紧贴可见文字。
 * @param graphemes 字素簇数组
 * @param count 保留的字素簇数量
 */
export function buildPrefix(graphemes: string[], count: number): string {
  let end = Math.max(0, Math.min(count, graphemes.length))
  while (end > 0 && isWhitespaceGrapheme(graphemes[end - 1])) end--
  return graphemes.slice(0, end).join('')
}

/**
 * 生成收起态展示文本（前缀 + 省略符）。
 * @param graphemes 字素簇数组
 * @param count 保留的字素簇数量
 */
export function buildTruncatedText(graphemes: string[], count: number): string {
  return `${buildPrefix(graphemes, count)}${TEXT_ELLIPSIS_DOTS}`
}

function isPositiveFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

/**
 * 判断实测高度是否不超过 rows 行。
 * @param height 候选或完整文本的实测高度
 * @param referenceHeight rows 行参照文本的实测高度
 * @param rows 行数
 */
export function fitsWithinRows(height: number, referenceHeight: number, rows: number): boolean {
  const lineHeight = referenceHeight / rows
  return height < referenceHeight + lineHeight / 2
}

/** 搜索区间：low 为已确认可放下的最大数量（-1 表示未知），high 为已确认放不下的最小数量。 */
export interface TextEllipsisSearchRange {
  low: number
  high: number
}

/** 单个候选的测量结论。 */
export interface TextEllipsisProbeResult {
  count: number
  fits: boolean
}

/**
 * 创建搜索区间；完整文本已确认溢出，因此 high 取全部字素簇数量。
 * @param total 字素簇总数
 */
export function createSearchRange(total: number): TextEllipsisSearchRange {
  return { low: -1, high: total }
}

/** 区间收敛到相邻两点时结束搜索。 */
export function isSearchSettled(range: TextEllipsisSearchRange): boolean {
  return range.high - range.low <= 1
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * 规划下一轮候选数量：区间内不足 maxProbes 个时全部测量，否则等距取点；
 * 首轮可传入估计值，在估计值 ±30% 的窗口内取点以缩短候选文本。
 * @param range 当前搜索区间
 * @param maxProbes 每轮最多候选数
 * @param hint 估计的可放下数量
 */
export function planProbeCounts(range: TextEllipsisSearchRange, maxProbes: number = TEXT_ELLIPSIS_PROBE_COUNT, hint?: number): number[] {
  const first = range.low + 1
  const last = range.high - 1
  if (last < first) return []
  const limit = Math.max(2, Math.floor(maxProbes))
  if (last - first + 1 <= limit) {
    const all: number[] = []
    for (let count = first; count <= last; count++) all.push(count)
    return all
  }
  let start = first
  let end = last
  if (typeof hint === 'number' && Number.isFinite(hint)) {
    const center = clamp(Math.round(hint), first, last)
    const half = Math.max(limit, Math.ceil(center * 0.3))
    start = clamp(center - half, first, last)
    end = clamp(center + half, first, last)
  }
  const counts: number[] = []
  const span = end - start
  for (let index = 0; index < limit; index++) {
    const count = start + Math.round((span * index) / (limit - 1))
    if (counts[counts.length - 1] !== count) counts.push(count)
  }
  return counts
}

/**
 * 用本轮测量结果收缩区间。即使测量出现非单调结果，也只取“最小放不下”与其下方“最大可放下”，
 * 保证区间严格收缩且最终数量一定被实测确认过。
 * @param range 当前搜索区间
 * @param results 本轮候选结论
 */
export function applyProbeResults(range: TextEllipsisSearchRange, results: TextEllipsisProbeResult[]): TextEllipsisSearchRange {
  const inside = results.filter((result) => result.count > range.low && result.count < range.high).sort((a, b) => a.count - b.count)
  let high = range.high
  for (const result of inside) {
    if (!result.fits) {
      high = result.count
      break
    }
  }
  let low = range.low
  for (const result of inside) {
    if (result.fits && result.count < high && result.count > low) low = result.count
  }
  return { low, high }
}

/**
 * 按完整文本占用行数估计 rows 行内可放下的字素簇数量，仅用于首轮取点。
 * @param total 字素簇总数
 * @param rows 行数
 * @param fullHeight 完整文本实测高度
 * @param referenceHeight rows 行参照高度
 */
export function estimateFitCount(total: number, rows: number, fullHeight: number, referenceHeight: number): number {
  const lineHeight = referenceHeight / rows
  const fullLines = Math.max(1, fullHeight / lineHeight)
  return Math.floor((total * rows) / fullLines)
}

/** 基础测量结果：容器宽度、完整文本高度与 rows 行参照高度。 */
export interface TextEllipsisBaseMetrics {
  width: number
  fullHeight: number
  referenceHeight: number
  /** 插槽操作在收起态下的实测宽度；仅需要占位的平台提供。 */
  actionWidth?: number
}

/** 一次测量的结论。 */
export type TextEllipsisOutcome =
  | { status: 'stale' }
  | { status: 'unknown-width' }
  | { status: 'failed' }
  | { status: 'fit'; width: number }
  | {
      status: 'overflow'
      width: number
      count: number | null
      rounds: number
      actionWidth?: number
      /** 连“省略符 + 操作”都放不下 rows 行；此时 count 为 0，由调用方决定改为只展示操作。 */
      noFit?: boolean
    }

/** 测量运行器的输入；测量函数返回 null 表示本次读取失败。 */
export interface TextEllipsisRunOptions {
  graphemes: string[]
  rows: number
  /** 为 false 时只判断是否溢出，不搜索截断位置（例如展开态缺少插槽操作宽度时）。 */
  needTruncation: boolean
  /** 是否需要插槽操作宽度才能搜索。 */
  requireActionWidth?: boolean
  measureBase: () => Promise<TextEllipsisBaseMetrics | null>
  measureProbes: (counts: number[], base: TextEllipsisBaseMetrics) => Promise<number[] | null>
  isStale: () => boolean
  maxProbes?: number
}

/**
 * 执行一次截断测量：先测宽度、完整文本与参照，再按批次搜索最长可放下前缀。
 * 每次等待后都检查 isStale，过期结果不会提交；宽度未知时直接返回，不做猜测。
 * @param options 运行参数
 */
export async function runTextEllipsisMeasurement(options: TextEllipsisRunOptions): Promise<TextEllipsisOutcome> {
  const { graphemes, rows } = options
  const base = await options.measureBase()
  if (options.isStale()) return { status: 'stale' }
  if (!base) return { status: 'failed' }
  if (!isPositiveFinite(base.width)) return { status: 'unknown-width' }
  if (!isPositiveFinite(base.referenceHeight) || !isPositiveFinite(base.fullHeight)) return { status: 'failed' }
  if (fitsWithinRows(base.fullHeight, base.referenceHeight, rows)) return { status: 'fit', width: base.width }
  if (!options.needTruncation) return { status: 'overflow', width: base.width, count: null, rounds: 0 }
  if (options.requireActionWidth && !isPositiveFinite(base.actionWidth)) return { status: 'failed' }

  let range = createSearchRange(graphemes.length)
  let hint: number | undefined = estimateFitCount(graphemes.length, rows, base.fullHeight, base.referenceHeight)
  let rounds = 0
  while (!isSearchSettled(range) && rounds < TEXT_ELLIPSIS_MAX_ROUNDS) {
    const counts = planProbeCounts(range, options.maxProbes, hint)
    hint = undefined
    if (!counts.length) break
    const heights = await options.measureProbes(counts, base)
    if (options.isStale()) return { status: 'stale' }
    if (!heights || heights.length !== counts.length || !heights.every(isPositiveFinite)) return { status: 'failed' }
    rounds++
    range = applyProbeResults(
      range,
      counts.map((count, index) => ({ count, fits: fitsWithinRows(heights[index], base.referenceHeight, rows) }))
    )
  }
  if (!isSearchSettled(range)) return { status: 'failed' }
  return { status: 'overflow', width: base.width, count: Math.max(0, range.low), rounds, actionWidth: base.actionWidth, noFit: range.low < 0 }
}

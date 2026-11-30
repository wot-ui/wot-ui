import type { RichTextTableCellNode, RichTextTableLayout, RichTextTableTrack } from './types'

export interface RichTextTableSlot {
  key: string
  kind: 'cell' | 'placeholder' | 'spacer'
  cell?: RichTextTableCellNode
  style: string
  widthStyle: string
}

export interface RichTextTableRowView {
  key: string
  index: number
  slots: RichTextTableSlot[]
}

export interface RichTextTableRows {
  rows: RichTextTableRowView[]
  spanCells: RichTextTableCellNode[]
  rowCount: number
}

/** 按引号和括号层级切分声明，和样式清洗保持同一规则。 */
export function splitDeclarations(value: string): string[] {
  const result: string[] = []
  let start = 0
  let quote = ''
  let depth = 0
  for (let index = 0; index < value.length; index++) {
    const char = value[index]
    if (quote) {
      if (char === quote && value[index - 1] !== '\\') quote = ''
    } else if (char === '"' || char.charCodeAt(0) === 39) quote = char
    else if (char === '(') depth++
    else if (char === ')') depth--
    else if (char === ';' && depth === 0) {
      result.push(value.slice(start, index))
      start = index + 1
    }
    if (depth < 0) return result
  }
  if (!quote && depth === 0) result.push(value.slice(start))
  return result
}

/** 移除指定声明；表格容器和单元格不能保留 HTML 的 table 显示模型。 */
export function stripStyleProperty(style: string, property: string): string {
  const declarations = splitDeclarations(style)
    .filter((declaration) => {
      const colon = declaration.indexOf(':')
      return colon >= 0 && declaration.slice(0, colon).trim().toLowerCase() !== property
    })
    .map((declaration) => declaration.trim())
    .filter(Boolean)
  return declarations.length ? `${declarations.join(';')};` : ''
}

/** HTML 列宽只接受确定的 px / %；auto、calc、CSS 变量等交给弹性列。 */
export function parseTrackWidth(value: string | undefined): RichTextTableTrack | null {
  if (!value) return null
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(value.trim())
  if (percent) return { kind: 'percent', value: Number(percent[1]) }
  const px = /^(\d+(?:\.\d+)?)px$/.exec(value.trim())
  if (px) return { kind: 'px', value: Number(px[1]) }
  return null
}

/** 把列宽映射为布局单位；未声明的列按弹性列均分。 */
export function buildTableTracks(widths: (string | undefined)[]): RichTextTableTrack[] {
  return widths.map((width) => parseTrackWidth(width) || { kind: 'flex', value: 1 })
}

/** 非混合单位时输出精确宽度；跨固定列与弹性列时退化为弹性权重并记录。 */
export function trackSpanStyle(tracks: RichTextTableTrack[], start: number, span: number): string {
  const selected: RichTextTableTrack[] = []
  for (let index = 0; index < span; index++) selected.push(tracks[start - 1 + index] || { kind: 'flex', value: 1 })
  if (selected.every((track) => track.kind === selected[0].kind)) {
    if (selected[0].kind === 'percent') return `width:${selected.reduce((sum, track) => sum + track.value, 0)}%;flex-shrink:0;`
    if (selected[0].kind === 'px') return `width:${selected.reduce((sum, track) => sum + track.value, 0)}px;flex-shrink:0;`
  }
  return `flex:${span};min-width:0;`
}

/** 单列占位：仅保留列宽，不画边框。 */
export function trackSingleStyle(tracks: RichTextTableTrack[], column: number): string {
  return trackSpanStyle(tracks, column, 1)
}

/**
 * 把带合并的单元格布局转换成逐行槽位。
 * 跨行单元格在起始行渲染占位（测量后由绝对定位的真实单元格覆盖），
 * 后续行用空占位保持列对齐；跨列单元格直接占据对应列宽。
 */
export function buildTableRows(layout: RichTextTableLayout): RichTextTableRows {
  const start = new Map<string, RichTextTableCellNode>()
  const covered = new Set<string>()
  for (const cell of layout.cells) {
    for (let y = 0; y < cell.rowSpan; y++) {
      for (let x = 0; x < cell.colSpan; x++) {
        const key = `${cell.row + y}:${cell.column + x}`
        if (y === 0 && x === 0) start.set(key, cell)
        else covered.add(key)
      }
    }
  }
  const rows: RichTextTableRowView[] = []
  const spanCells: RichTextTableCellNode[] = []
  for (let rowIndex = 1; rowIndex <= layout.rows; rowIndex++) {
    const slots: RichTextTableSlot[] = []
    for (let column = 1; column <= layout.columns; column++) {
      const cell = start.get(`${rowIndex}:${column}`)
      if (cell) {
        const widthStyle = trackSpanStyle(layout.tracks, cell.column, cell.colSpan)
        if (cell.rowSpan > 1) {
          spanCells.push(cell)
          slots.push({ key: cell.id, kind: 'placeholder', cell, style: `${widthStyle}${cell.style}`, widthStyle })
        } else {
          slots.push({ key: cell.id, kind: 'cell', cell, style: `${widthStyle}${cell.style}`, widthStyle })
        }
        column += cell.colSpan - 1
        continue
      }
      if (covered.has(`${rowIndex}:${column}`)) {
        const widthStyle = trackSingleStyle(layout.tracks, column)
        slots.push({ key: `spacer-${rowIndex}-${column}`, kind: 'spacer', style: widthStyle, widthStyle })
      }
    }
    rows.push({ key: `row-${rowIndex}`, index: rowIndex, slots })
  }
  return { rows, spanCells, rowCount: layout.rows }
}

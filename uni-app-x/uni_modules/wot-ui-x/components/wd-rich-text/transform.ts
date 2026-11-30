import { getPlainText } from './parser'
import { layoutTable } from './table'
import { RichTextParseError, richTextLimits } from './limits'
import { getStyleValue } from './style'
import { resolveCssVars, resolveFontSize, resolveLineHeight, RICH_TEXT_LINE_HEIGHT_RATIO } from './local-tokens'
import { buildTableTracks, stripStyleProperty } from './table-view'
import { resolveRichTextNativeStyle } from './native-style'
import type {
  NativeRichTextNode,
  RichTextBlockNode,
  RichTextCompiled,
  RichTextCompileOptions,
  RichTextHeading,
  RichTextImageNode,
  RichTextInputNode,
  RichTextMediaNode,
  RichTextRenderNode,
  RichTextRunNode,
  RichTextStaticNode,
  RichTextTableNode,
  RichTextTextSegment,
  RichTextTheme
} from './types'

type ElementNode = Extract<RichTextInputNode, { type: 'element' }>

const blockTags = new Set([
  'div',
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'hr',
  'dl',
  'dt',
  'dd',
  'figure',
  'figcaption',
  'caption',
  'table',
  'img',
  'video',
  'audio'
])
const inlineTags = new Set(['span', 'strong', 'em', 'u', 's', 'sub', 'sup', 'a', 'mark', 'small', 'ins', 'code', 'br'])
const listContainers = new Set(['ul', 'ol'])
const staticChildrenContainers = new Set(['div', 'li', 'td', 'th', 'dd', 'blockquote', 'figure', 'figcaption', 'caption'])

/** 旧默认排版；令牌占位在编译时通过 resolveCssVars 还原为具体值。 */
const defaultStyles: Record<string, string> = {
  div: 'display:block;',
  mark: 'display:inline;background-color:yellow;color:black;',
  small: 'display:inline;font-size:0.8em;',
  ins: 'display:inline;text-decoration:underline;',
  dl: 'display:block;margin:0 0 12px;',
  dt: 'display:block;font-weight:bold;',
  dd: 'display:block;margin:0 0 8px 24px;',
  figure: 'display:block;margin:0 0 12px;',
  figcaption: 'display:block;text-align:center;font-size:0.9em;',
  caption: 'display:table-caption;text-align:center;',
  p: 'display:block;margin:0 0 12px;',
  h1: 'display:block;font-size:2em;font-weight:bold;margin:0 0 0.6em;',
  h2: 'display:block;font-size:1.5em;font-weight:bold;margin:0 0 0.6em;',
  h3: 'display:block;font-size:1.17em;font-weight:bold;margin:0 0 0.6em;',
  h4: 'display:block;font-size:1em;font-weight:bold;margin:0 0 0.6em;',
  h5: 'display:block;font-size:0.83em;font-weight:bold;margin:0 0 0.6em;',
  h6: 'display:block;font-size:0.67em;font-weight:bold;margin:0 0 0.6em;',
  u: 'display:inline;text-decoration:underline;',
  s: 'display:inline;text-decoration:line-through;',
  sub: 'display:inline;vertical-align:sub;font-size:smaller;',
  sup: 'display:inline;vertical-align:super;font-size:smaller;',
  blockquote: 'display:block;margin:0 0 12px;padding-left:12px;border-left:3px solid var(--wot-border-main);',
  pre: 'display:block;white-space:pre-wrap;font-family:monospace;margin:0 0 12px;',
  code: 'display:inline;font-family:monospace;',
  hr: 'display:block;border:0;border-top:1px solid var(--wot-border-main);margin:12px 0;',
  br: '',
  span: 'display:inline;',
  strong: 'display:inline;font-weight:bold;',
  em: 'display:inline;font-style:italic;',
  a: 'display:inline;color:var(--wot-rich-text-link-color,var(--wot-primary-6));text-decoration:underline;',
  img: 'max-width:100%;vertical-align:middle;',
  ul: 'display:block;padding-left:24px;margin:0 0 12px;list-style-type:disc;',
  ol: 'display:block;padding-left:24px;margin:0 0 12px;list-style-type:decimal;',
  li: 'display:list-item;',
  table: 'display:table;border-collapse:collapse;width:100%;overflow-wrap:anywhere;',
  tbody: 'display:table-row-group;',
  thead: 'display:table-header-group;',
  tfoot: 'display:table-footer-group;',
  tr: 'display:table-row;',
  td: 'display:table-cell;box-sizing:border-box;padding:8px;border:1px solid var(--wot-border-main);vertical-align:middle;',
  th: 'display:table-cell;box-sizing:border-box;padding:8px;border:1px solid var(--wot-border-main);font-weight:bold;'
}

/** 继承的文字排版；原生 text 不继承父 view，必须逐段算出具体声明。 */
interface Typography {
  color: string
  fontSize: string
  lineHeight: string
  /** 无单位行高比例；只有它才随字号重新计算，显式 px 行高按 CSS 继承。 */
  lineHeightFactor: number | null
  fontFamily: string
  fontWeight: string
  fontStyle: string
  textDecoration: string
  letterSpacing: string
  whiteSpace: string
  textAlign: string
  wordBreak: string
  overflowWrap: string
  backgroundColor: string
  verticalAlign: string
}

/** 编辑器导出的任务列表仅展示完成状态，不改变原始内容。 */
function taskMarker(node: ElementNode): string | undefined {
  return node.name === 'li' && node.attrs?.['data-list'] === 'checked'
    ? '☑\u00a0'
    : node.name === 'li' && node.attrs?.['data-list'] === 'unchecked'
    ? '☐\u00a0'
    : undefined
}

/** 展开列表后手动保留起始序号，不依赖跨组件 CSS counter。 */
function listMarker(value: number, type: string): string {
  if (type === 'none') return ''
  if (['disc', 'circle', 'square'].includes(type)) return ({ disc: '•', circle: '◦', square: '▪' } as Record<string, string>)[type] + '\u00a0'
  let marker = String(value)
  if (type.includes('alpha') && value > 0) {
    marker = ''
    for (let i = value; i > 0; i = Math.floor((i - 1) / 26)) marker = String.fromCharCode(97 + ((i - 1) % 26)) + marker
  } else if (type.includes('roman') && value > 0 && value < 4000) {
    marker = ''
    let remaining = value
    const numbers = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1]
    const letters = ['m', 'cm', 'd', 'cd', 'c', 'xc', 'l', 'xl', 'x', 'ix', 'v', 'iv', 'i']
    numbers.forEach((number, index) => {
      while (remaining >= number) {
        marker += letters[index]
        remaining -= number
      }
    })
  }
  return (type.startsWith('upper-') ? marker.toUpperCase() : marker) + '.\u00a0'
}

function textStyleOf(typography: Typography): string {
  const declarations: [string, string][] = [
    ['color', typography.color],
    ['font-size', typography.fontSize],
    ['line-height', typography.lineHeight],
    ['font-family', typography.fontFamily],
    ['font-weight', typography.fontWeight],
    ['font-style', typography.fontStyle],
    ['text-decoration', typography.textDecoration],
    ['letter-spacing', typography.letterSpacing],
    ['white-space', typography.whiteSpace],
    ['text-align', typography.textAlign],
    ['word-break', typography.wordBreak],
    ['overflow-wrap', typography.overflowWrap],
    ['background-color', typography.backgroundColor],
    ['vertical-align', typography.verticalAlign]
  ]
  const style = declarations
    .filter(([, value]) => !!value)
    .map(([property, value]) => `${property}:${value};`)
    .join('')
  return resolveRichTextNativeStyle(style, typography.fontSize, typography.lineHeight)
}

function numberFromPx(value: string, fallback: number): number {
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(value.trim())
  return match ? Number(match[1]) : fallback
}

/**
 * 将清洗后的节点编译为混合渲染树。
 * 非交互块合并为原生 rich-text 片段；交互节点递归渲染为原生 view/text/image，
 * 行内嵌套样式合并成扁平文字片段（原生 text 不能承载自定义组件）。
 */
export function compileRichText(input: RichTextInputNode[], options: RichTextCompileOptions): RichTextCompiled {
  const theme: RichTextTheme = options.theme
  const enableAnchor = !!options.enableAnchor
  const images: string[] = []
  const previewImages: string[] = []
  const headings: RichTextHeading[] = []
  const interactive = new WeakMap<RichTextInputNode, boolean>()
  const anchorIds = new WeakMap<RichTextInputNode, string>()
  const styleCache = new WeakMap<RichTextInputNode, string>()
  let sequence = 0
  const nextId = () => `rt-${sequence++}`
  const segmentId = () => `rt-s${sequence++}`

  /** 内容样式里的 var(--wot-*) 还原为已解析令牌；原生 style 不能依赖宿主变量。 */
  const resolveStyle = (style: string) => resolveCssVars(style, theme.tokens)

  if (enableAnchor) {
    const reserved = new Set<string>()
    const used = new Set<string>()
    /** 预留显式 ID，防止自动生成的标题锚点占用后续节点的 ID。 */
    const collect = (nodes: RichTextInputNode[]) =>
      nodes.forEach((node) => {
        if (node.type !== 'element') return
        if (node.attrs?.id) reserved.add(node.attrs.id)
        if (!['video', 'audio'].includes(node.name)) collect(node.children || [])
      })
    collect(input)
    let headingIndex = 0
    /** 建立标题目录与节点锚点映射，重复显式 ID 仅保留首次出现的位置。 */
    const index = (nodes: RichTextInputNode[]) =>
      nodes.forEach((node) => {
        if (node.type !== 'element' || node.name === 'source') return
        let id = node.attrs?.id || ''
        if (used.has(id)) id = '' // 重复的显式 ID 由第一个节点占用。
        if (/^h[1-6]$/.test(node.name)) {
          if (!id) {
            do {
              id = `heading-${++headingIndex}`
            } while (reserved.has(id) || used.has(id))
          }
          headings.push({ id, level: Number(node.name[1]), text: getPlainText(node.children || []).trim() })
        }
        if (id) {
          used.add(id)
          anchorIds.set(node, id)
        }
        if (!['video', 'audio'].includes(node.name)) index(node.children || [])
      })
    index(input)
  }

  /** 合并默认排版、HTML 尺寸、列表和内容内联样式；内联声明最后生效。 */
  const styleOf = (node: ElementNode): string => {
    const cached = styleCache.get(node)
    if (cached !== undefined) return cached
    const dimensions = ['width', 'height']
      .map((key) => {
        const value = node.attrs?.[key]
        return value ? `${key}:${/^\d+(?:\.\d+)?$/.test(value) ? value + 'px' : value};` : ''
      })
      .join('')
    const listStyle =
      node.name === 'ol'
        ? `list-style-type:${
            ({ '1': 'decimal', a: 'lower-alpha', A: 'upper-alpha', i: 'lower-roman', I: 'upper-roman' } as Record<string, string>)[
              node.attrs?.type || '1'
            ] || 'decimal'
          };`
        : ''
    const emptyParagraph = node.name === 'p' && !(node.children || []).length ? 'min-height:1em;' : ''
    const style = resolveStyle((defaultStyles[node.name] || '') + emptyParagraph + listStyle + dimensions + (node.attrs?.style || ''))
    styleCache.set(node, style)
    return style
  }

  const baseTypography = (): Typography => ({
    color: theme.color,
    fontSize: theme.fontSize,
    lineHeight: theme.lineHeight,
    lineHeightFactor: RICH_TEXT_LINE_HEIGHT_RATIO,
    fontFamily: '',
    fontWeight: '',
    fontStyle: '',
    textDecoration: '',
    letterSpacing: '',
    whiteSpace: 'normal',
    textAlign: '',
    wordBreak: '',
    overflowWrap: '',
    backgroundColor: '',
    verticalAlign: ''
  })

  /** 从已清洗声明推导排版；字号换算成 px，无单位行高按比例随字号重算。 */
  const typographyOf = (style: string, parent: Typography): Typography => {
    const result: Typography = { ...parent }
    const fontSize = getStyleValue(style, 'font-size')
    if (fontSize) {
      const parsed =
        fontSize === 'smaller'
          ? `${numberFromPx(parent.fontSize, 14) * 0.8}px`
          : fontSize === 'larger'
          ? `${numberFromPx(parent.fontSize, 14) * 1.2}px`
          : fontSize
      let resolved = resolveFontSize(parsed, numberFromPx(parent.fontSize, 14))
      // #ifndef APP
      resolved = resolved || parsed
      // #endif
      // #ifdef APP
      if (!resolved && /^\d+(?:\.\d+)?rpx$/i.test(parsed)) resolved = parsed
      // #endif
      if (resolved) {
        result.fontSize = resolved
        if (parent.lineHeightFactor !== null && /^\d+(?:\.\d+)?px$/.test(resolved))
          result.lineHeight = `${Math.round(numberFromPx(resolved, 14) * parent.lineHeightFactor * 100) / 100}px`
      }
    }
    const lineHeight = getStyleValue(style, 'line-height')
    if (lineHeight) {
      let resolved = resolveLineHeight(lineHeight, result.fontSize)
      // #ifndef APP
      resolved = resolved || lineHeight.trim()
      // #endif
      if (lineHeight.trim() === 'normal') resolved = 'normal'
      if (resolved) {
        result.lineHeight = resolved
        result.lineHeightFactor = /^-?\d+(?:\.\d+)?$/.test(lineHeight.trim()) ? Number(lineHeight.trim()) : null
      }
    }
    const inheritedProperties: [string, keyof Typography][] = [
      ['color', 'color'],
      ['font-family', 'fontFamily'],
      ['font-weight', 'fontWeight'],
      ['font-style', 'fontStyle'],
      ['text-decoration', 'textDecoration'],
      ['letter-spacing', 'letterSpacing'],
      ['white-space', 'whiteSpace'],
      ['text-align', 'textAlign'],
      ['word-break', 'wordBreak'],
      ['overflow-wrap', 'overflowWrap'],
      ['background-color', 'backgroundColor'],
      ['vertical-align', 'verticalAlign']
    ]
    for (const [property, key] of inheritedProperties) {
      const value = getStyleValue(style, property)
      if (value !== undefined) (result as unknown as Record<string, string>)[key] = value
    }
    return result
  }

  const preservesWhitespace = (typography: Typography) => ['pre', 'pre-wrap', 'pre-line', 'break-spaces'].includes(typography.whiteSpace)

  /** 自底向上标记需要展开的子树，使交互节点及其祖先进入组件渲染路径。 */
  function mark(node: RichTextInputNode): boolean {
    // 所有子节点都须访问，不能用 some 的短路跳过后续子树。
    const childFlags = node.type === 'element' ? (node.children || []).map(mark) : []
    const result = node.type === 'element' && (anchorIds.has(node) || ['a', 'img', 'video', 'audio'].includes(node.name) || childFlags.some(Boolean))
    interactive.set(node, result)
    return result
  }
  input.forEach(mark)

  /** 将静态子树转换为原生 rich-text 节点，兼容基础标签并保持实体的字面值。 */
  function toNative(node: RichTextInputNode): NativeRichTextNode {
    // 原生 rich-text 会再次解码实体；转义 & 保持与 text 渲染路径相同的字面文本。
    if (node.type === 'text') return { type: 'text', text: node.text.replace(/&/g, '&amp;') }
    const name = ['pre', 'figure', 'figcaption', 'caption'].includes(node.name)
      ? 'div'
      : ['u', 's', 'mark', 'small'].includes(node.name)
      ? 'span'
      : node.name
    const attrs: Record<string, string> = { ...node.attrs, style: styleOf(node) }
    delete attrs.id
    delete attrs['data-list']
    const children = (node.children || []).map(toNative)
    const marker = taskMarker(node)
    if (marker) {
      attrs.style += ';display:block;list-style-type:none;'
      children.unshift({ type: 'text', text: marker })
    }
    return { name, attrs, children }
  }

  /** 块级判定：显式 inline 保持行内；含块内容或表格、媒体、图片的行内元素提升为块，避免破坏原生布局。 */
  /** 自渲染节点由 view/text 承载；去掉 HTML 显示模型，但保留 display:none 的隐藏语义。 */
  function withoutDisplay(style: string): string {
    return getStyleValue(style, 'display') === 'none' ? style : stripStyleProperty(style, 'display')
  }

  function nativeStyle(style: string, typography: Typography): string {
    return resolveRichTextNativeStyle(withoutDisplay(style), typography.fontSize, typography.lineHeight)
  }

  function containsBlockContent(node: ElementNode): boolean {
    if (blockTags.has(node.name) && node.name !== 'br') return true
    return (node.children || []).some((child) => child.type === 'element' && containsBlockContent(child))
  }

  function isBlockElement(node: ElementNode): boolean {
    if (node.name === 'br') return false
    // 行内标签里出现图片、媒体或块级内容时必须提升为块，否则原生 text 无法承载。
    if (inlineTags.has(node.name) && containsBlockContent(node)) return true
    const display = getStyleValue(styleOf(node), 'display')
    if (display === 'none') return true
    if (display && display.startsWith('inline') && display !== 'inline-block') return false
    if (blockTags.has(node.name)) return true
    if (display === 'inline-block') return true
    return true
  }

  /** 显式 px 宽度的静态表格需要横向 scroll-view，否则会被原生 rich-text 裁切。 */
  function staticTableWidth(node: ElementNode): number | undefined {
    if (node.name !== 'table') return
    const width = getStyleValue(styleOf(node), 'width')
    if (!width) return
    const px = /^(\d+(?:\.\d+)?)px$/.exec(width.trim())
    if (px) return Number(px[1])
    const numeric = /^(\d+(?:\.\d+)?)$/.exec(width.trim())
    return numeric ? Number(numeric[1]) : undefined
  }

  /** App rich-text 的内部 HTML 不继承外层 view 样式，显式建立文字排版宿主。 */
  function nativeTypographyContainer(children: NativeRichTextNode[], typography: Typography): NativeRichTextNode[] {
    return [{ name: 'div', attrs: { style: textStyleOf(typography) }, children }]
  }

  function buildStaticNode(native: NativeRichTextNode, typography: Typography, scrollWidth?: number): RichTextStaticNode {
    return {
      id: nextId(),
      kind: 'static',
      name: 'div',
      style: scrollWidth ? `width:${scrollWidth}px;` : '',
      nativeNodes: nativeTypographyContainer([native], typography),
      ...(scrollWidth ? { scrollWidth } : {})
    }
  }

  /** 把行内节点扁平化成文字片段，祖先链接与锚点下传到片段。 */
  function buildRun(nodes: RichTextInputNode[], typography: Typography, inheritedHref: string): RichTextRunNode | null {
    const segments: RichTextTextSegment[] = []
    const walk = (list: RichTextInputNode[], current: Typography, href: string) => {
      for (const node of list) {
        if (node.type === 'text') {
          if (node.text) segments.push({ id: segmentId(), text: node.text, style: textStyleOf(current), ...(href ? { href } : {}) })
          continue
        }
        if (node.name === 'source' || node.name === 'col' || node.name === 'colgroup') continue
        if (node.name === 'br') {
          segments.push({ id: segmentId(), text: '\n', style: textStyleOf(current), br: true, ...(href ? { href } : {}) })
          continue
        }
        const style = styleOf(node)
        const nextTypography = typographyOf(style, current)
        const nextHref = node.name === 'a' && node.attrs?.href ? node.attrs.href : href
        const anchorId = anchorIds.get(node)
        const before = segments.length
        walk(node.children || [], nextTypography, nextHref)
        if (anchorId) {
          if (segments.length === before) segments.push({ id: segmentId(), text: '', style: textStyleOf(nextTypography), anchorId })
          else if (!segments[before].anchorId) segments[before].anchorId = anchorId
        }
      }
    }
    walk(nodes, typography, inheritedHref)
    if (!segments.length) return null
    return { id: nextId(), kind: 'run', name: 'run', style: textStyleOf(typography), segments }
  }

  function injectMarker(node: RichTextBlockNode, marker: string) {
    if (node.markerApplied) return
    node.markerApplied = true
    const first = node.children[0]
    if (first && first.kind === 'run' && first.segments.length) {
      first.segments.unshift({ id: segmentId(), text: marker, style: first.style })
      return
    }
    node.children.unshift({
      id: nextId(),
      kind: 'run',
      name: 'run',
      style: textStyleOf(baseTypography()),
      segments: [{ id: segmentId(), text: marker, style: textStyleOf(baseTypography()) }]
    })
  }

  /** 列表在自渲染路径下没有原生 counter，按起始序号生成文字标记。 */
  function applyListMarkers(node: RichTextBlockNode, style: string) {
    const type = getStyleValue(style, 'list-style-type') || (node.name === 'ol' ? 'decimal' : 'disc')
    let number = Number(node.attrsStart || 1)
    for (const child of node.children) {
      if (child.kind !== 'block' || child.name !== 'li') continue
      const marker = child.marker ?? listMarker(number, type)
      number++
      child.style = withoutDisplay(stripStyleProperty(child.style, 'list-style-type'))
      if (marker && !child.markerApplied) injectMarker(child, marker)
    }
  }

  function compileImage(node: ElementNode, href: string, typography: Typography): RichTextImageNode {
    const baseStyle = nativeStyle('width:100%;' + styleOf(node), typography)
    const fixedHeight = !!getStyleValue(baseStyle, 'height') && getStyleValue(baseStyle, 'height')!.toLowerCase() !== 'auto'
    const src = node.attrs?.src || ''
    const imageIndex = images.length
    images.push(src)
    const previewSrc = node.attrs?.['data-preview'] === 'false' ? '' : node.attrs?.['original-src'] || src
    previewImages.push(previewSrc)
    return {
      id: nextId(),
      kind: 'image',
      name: 'img',
      style: baseStyle,
      alt: node.attrs?.alt || '',
      src,
      imageIndex,
      previewSrc,
      imageStyle: fixedHeight ? 'height:100%;' : 'height:auto;',
      fixedHeight,
      ...(href ? { href } : {}),
      ...(anchorIds.get(node) ? { anchorId: anchorIds.get(node) } : {})
    }
  }

  function compileMedia(node: ElementNode, href: string, typography: Typography): RichTextMediaNode {
    const style = nativeStyle('width:100%;' + styleOf(node), typography)
    const fixedHeight = !!getStyleValue(style, 'height') && getStyleValue(style, 'height')!.toLowerCase() !== 'auto'
    const mediaType = node.name === 'audio' ? 'audio' : 'video'
    const sources = [
      node.attrs?.src || '',
      ...(node.children || []).flatMap((child) => (child.type === 'element' && child.name === 'source' ? [child.attrs?.src || ''] : []))
    ].filter(Boolean)
    return {
      id: nextId(),
      kind: 'media',
      name: mediaType,
      style,
      mediaId: node.attrs?.id || '',
      mediaType,
      sources,
      ...(node.attrs?.poster ? { poster: node.attrs.poster } : {}),
      loop: node.attrs?.loop === 'true',
      muted: node.attrs?.muted === 'true',
      alt: node.attrs?.title || (mediaType === 'video' ? 'Video' : 'Audio'),
      fixedHeight,
      ...(href ? { href } : {}),
      ...(anchorIds.get(node) ? { anchorId: anchorIds.get(node) } : {})
    }
  }

  function compileCaption(node: ElementNode, typography: Typography) {
    const originalStyle = styleOf(node)
    const captionTypography = typographyOf(originalStyle, typography)
    const style = nativeStyle(originalStyle, captionTypography)
    return {
      id: nextId(),
      style,
      ...(anchorIds.get(node) ? { anchorId: anchorIds.get(node) } : {}),
      children: compileBlocks(node.children || [], captionTypography, true, '')
    }
  }

  function compileTable(node: ElementNode, typography: Typography): RichTextTableNode {
    const layout = layoutTable(node)
    const style = nativeStyle(styleOf(node), typography)
    const cells = layout.cells.map((cell) => {
      const originalStyle = `${cell.inheritedStyle}${styleOf(cell.node)}`
      const cellTypography = typographyOf(originalStyle, typography)
      const cellStyle = nativeStyle(originalStyle, cellTypography)
      return {
        id: nextId(),
        row: cell.row,
        column: cell.column,
        rowSpan: cell.rowSpan,
        colSpan: cell.colSpan,
        style: cellStyle,
        ...(anchorIds.get(cell.node) ? { anchorId: anchorIds.get(cell.node) } : {}),
        children: compileBlocks(cell.node.children || [], cellTypography, true, '')
      }
    })
    const rows = cells.reduce((max, cell) => Math.max(max, cell.row + cell.rowSpan - 1), 0)
    return {
      id: nextId(),
      kind: 'table',
      name: 'table',
      style,
      ...(anchorIds.get(node) ? { anchorId: anchorIds.get(node) } : {}),
      table: {
        columns: layout.columns,
        rows,
        tracks: buildTableTracks(layout.widths),
        cells,
        captions: layout.captions.map((caption) => compileCaption(caption, typography)),
        merged: layout.merged,
        style
      }
    }
  }

  function compileBlock(node: ElementNode, parentTypography: Typography, inheritedHref: string): RichTextRenderNode {
    const originalStyle = styleOf(node)
    const typography = typographyOf(originalStyle, parentTypography)
    const href = node.name === 'a' && node.attrs?.href ? node.attrs.href : inheritedHref
    if (node.name === 'img') return compileImage(node, href, typography)
    if (node.name === 'video' || node.name === 'audio') return compileMedia(node, href, typography)
    if (node.name === 'table') return compileTable(node, typography)
    // 自渲染块必须由 view 承载；去掉 HTML 的 inline 显示模型，但保留 display:none 的隐藏语义。
    const style = nativeStyle(originalStyle, typography)
    const anchorId = anchorIds.get(node)
    const block: RichTextBlockNode = {
      id: nextId(),
      kind: 'block',
      name: node.name,
      style,
      ...(anchorId ? { anchorId } : {}),
      ...(href ? { href } : {}),
      ...(node.name === 'ol' || node.name === 'ul' ? { attrsStart: Number(node.attrs?.start || 1) } : {}),
      ...(taskMarker(node) ? { marker: taskMarker(node) } : {}),
      children: compileBlocks(node.children || [], typography, !href && staticChildrenContainers.has(node.name), href)
    }
    if (taskMarker(node)) injectMarker(block, taskMarker(node)!)
    if (listContainers.has(node.name)) applyListMarkers(block, style)
    return block
  }

  /** 收集块级子节点；连续行内节点合并成同一文字片段，块间空白不产生空行。 */
  function compileBlocks(nodes: RichTextInputNode[], typography: Typography, allowStatic: boolean, inheritedHref: string): RichTextRenderNode[] {
    const result: RichTextRenderNode[] = []
    let batch: NativeRichTextNode[] = []
    let inlineBuffer: RichTextInputNode[] = []
    const flushBatch = () => {
      if (!batch.length) return
      result.push({ id: nextId(), kind: 'static', name: 'div', style: '', nativeNodes: nativeTypographyContainer(batch, typography) })
      batch = []
    }
    const flushInline = () => {
      if (!inlineBuffer.length) return
      const run = buildRun(inlineBuffer, typography, inheritedHref)
      inlineBuffer = []
      if (run) result.push(run)
    }
    for (const node of nodes) {
      if (node.type === 'element' && (node.name === 'col' || node.name === 'colgroup' || node.name === 'source')) continue
      if (node.type === 'text' && batch.length && /^\s*$/.test(node.text)) {
        batch.push(toNative(node))
        continue
      }
      const block = node.type === 'element' && isBlockElement(node)
      if (block && node.type === 'element') {
        flushInline()
        if (allowStatic && !interactive.get(node)) {
          // 静态路径不生成网格，仍需执行一次布局预算校验，避免异常列声明绕过限制。
          if (node.name === 'table') layoutTable(node)
          const width = staticTableWidth(node)
          if (width) {
            flushBatch()
            result.push(buildStaticNode(toNative(node), typography, width))
            continue
          }
          batch.push(toNative(node))
          continue
        }
        flushBatch()
        result.push(compileBlock(node, typography, inheritedHref))
        continue
      }
      flushBatch()
      inlineBuffer.push(node)
    }
    flushInline()
    flushBatch()
    if (result.some((item) => item.kind !== 'run') && !preservesWhitespace(typography)) {
      return result.filter(
        (item) =>
          item.kind !== 'run' || item.segments.some((segment) => !segment.br && (segment.text.trim() !== '' || !!segment.anchorId || !!segment.href))
      )
    }
    return result
  }

  const nodes = compileBlocks(input, baseTypography(), true, '')
  const result: RichTextCompiled = { nodes, images, previewImages, headings }
  if (JSON.stringify(result).length > richTextLimits.output)
    throw new RichTextParseError('OUTPUT_LIMIT', 'Rendered node data exceeds 2000000 characters')
  return result
}

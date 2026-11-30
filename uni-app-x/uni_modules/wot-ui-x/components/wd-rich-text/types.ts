import type { RichTextParseErrorCode } from './limits'
import type { ComponentPublicInstance, ExtractPropTypes, InjectionKey, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 解析器清洗后的内部节点，不作为组件输入 API。 */
export type RichTextTag =
  | 'div'
  | 'p'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'span'
  | 'strong'
  | 'em'
  | 'u'
  | 's'
  | 'sub'
  | 'sup'
  | 'a'
  | 'img'
  | 'ul'
  | 'ol'
  | 'li'
  | 'table'
  | 'colgroup'
  | 'col'
  | 'thead'
  | 'tbody'
  | 'tfoot'
  | 'tr'
  | 'td'
  | 'th'
  | 'br'
  | 'hr'
  | 'blockquote'
  | 'pre'
  | 'code'
  | 'mark'
  | 'small'
  | 'ins'
  | 'dl'
  | 'dt'
  | 'dd'
  | 'figure'
  | 'figcaption'
  | 'caption'
  | 'video'
  | 'audio'
  | 'source'
export type RichTextInputNode =
  | { type: 'text'; text: string }
  | { type: 'element'; name: RichTextTag; attrs?: Record<string, string>; children?: RichTextInputNode[] }

/** 可直接交给原生 rich-text 的节点，只有转换层能够构造。 */
export type NativeRichTextNode = { type: 'text'; text: string } | { name: string; attrs: Record<string, string>; children: NativeRichTextNode[] }

/** 解析选项；样式映射的值仍须经过统一清洗。 */
export interface RichTextParseOptions {
  enableAnchor?: boolean
  baseUrl?: string
  allowDataImage?: boolean
  tagStyle?: Record<string, string>
  classStyles?: Record<string, string>
}

/** 行内扁平片段：原生 text 不能承载自定义组件，因此把嵌套行内样式合并到每个片段。 */
export interface RichTextTextSegment {
  id: string
  text: string
  /** 完整文字排版声明；原生 text 不继承父 view 的排版，必须逐段输出。 */
  style: string
  /** 祖先链上的链接地址；空字符串表示不可点击。 */
  href?: string
  /** 内容中的显式 id，由渲染节点在自身作用域内注册测量，不拼进选择器。 */
  anchorId?: string
  /** 换行片段，保留 pre 语义。 */
  br?: boolean
}

/** 连续的纯文字片段，同一 <text> 承载以保持行内换行。 */
export interface RichTextRunNode {
  id: string
  kind: 'run'
  name: 'run'
  style: string
  segments: RichTextTextSegment[]
}

/** 原生 rich-text 静态片段；宽表格由横向 scroll-view 承接。 */
export interface RichTextStaticNode {
  id: string
  kind: 'static'
  name: string
  style: string
  anchorId?: string
  nativeNodes: NativeRichTextNode[]
  scrollWidth?: number
}

/** 需要交互或定位的块级元素。 */
export interface RichTextBlockNode {
  id: string
  kind: 'block'
  name: string
  style: string
  anchorId?: string
  /** 祖先链接地址；块内任意点击在自身节点停止冒泡并只上报一次。 */
  href?: string
  /** 列表项文字标记；由列表序号或任务状态生成。 */
  marker?: string
  /** 标记已写入子片段，避免父列表重复注入。 */
  markerApplied?: boolean
  /** ol 的起始序号，展开列表后手动编号。 */
  attrsStart?: number
  children: RichTextRenderNode[]
}

export interface RichTextImageNode {
  id: string
  kind: 'image'
  name: 'img'
  style: string
  anchorId?: string
  /** 所在链接的地址；点击优先触发链接事件而不是图片预览。 */
  href?: string
  alt: string
  src: string
  imageIndex: number
  /** 用于原生预览的地址；空字符串表示此图片不参与预览。 */
  previewSrc: string
  imageStyle: string
  fixedHeight: boolean
}

export interface RichTextMediaNode {
  id: string
  kind: 'media'
  name: 'video' | 'audio'
  style: string
  anchorId?: string
  href?: string
  /** HTML 中的媒体 ID，与内部渲染 ID 分离。 */
  mediaId: string
  mediaType: 'video' | 'audio'
  sources: string[]
  poster?: string
  loop: boolean
  muted: boolean
  alt: string
  fixedHeight: boolean
}

/** 表格列宽单位；百分比与像素保持精确，未声明宽度按弹性列分配。 */
export interface RichTextTableTrack {
  kind: 'percent' | 'px' | 'flex'
  value: number
}

export interface RichTextTableCellNode {
  id: string
  row: number
  column: number
  rowSpan: number
  colSpan: number
  style: string
  /** td/th 上的内容 id；由表格组件在自身作用域注册测量。 */
  anchorId?: string
  children: RichTextRenderNode[]
}

export interface RichTextTableCaptionNode {
  id: string
  style: string
  anchorId?: string
  children: RichTextRenderNode[]
}

export interface RichTextTableLayout {
  columns: number
  rows: number
  tracks: RichTextTableTrack[]
  cells: RichTextTableCellNode[]
  captions: RichTextTableCaptionNode[]
  merged: boolean
  style: string
}

export interface RichTextTableNode {
  id: string
  kind: 'table'
  name: 'table'
  style: string
  anchorId?: string
  table: RichTextTableLayout
}

export type RichTextRenderNode = RichTextRunNode | RichTextStaticNode | RichTextBlockNode | RichTextImageNode | RichTextMediaNode | RichTextTableNode

/** 一次转换的结果；索引只属于本次内容，更新内容后整体失效。 */
export interface RichTextCompiled {
  nodes: RichTextRenderNode[]
  images: string[]
  previewImages: string[]
  headings: RichTextHeading[]
}

/** 已解析主题值；原生样式不使用 CSS 变量，也不输出以变量为值的声明。 */
export interface RichTextTheme {
  /** 全部已解析主题令牌，用于把内容里的 var(--wot-*) 还原成具体值。 */
  tokens: Record<string, string>
  color: string
  fontSize: string
  lineHeight: string
  linkColor: string
  borderColor: string
  videoHeight: string
  imageStateMinHeight: string
  imageStateColor: string
  imageStateBg: string
}

export interface RichTextCompileOptions {
  enableAnchor?: boolean
  theme: RichTextTheme
}

export interface RichTextImageClick {
  src: string
  index: number
}
/** 图片成功加载后的实际像素尺寸，不是页面布局尺寸。 */
export interface RichTextImageLoad extends RichTextImageClick {
  width: number
  height: number
}
/** 标题目录条目；id 仅用于本组件的定位方法。 */
export interface RichTextHeading {
  id: string
  level: number
  text: string
}
/** 相对显示区域的位置，单位 px；H5 不含顶部导航栏。 */
export interface RichTextAnchorRect {
  top: number
  left: number
  width: number
  height: number
}
export interface RichTextAnchorOptions {
  /** 顶部预留距离，单位 px。默认 0。 */
  offset?: number
  /** 滚动动画时长，单位 ms。默认 300。 */
  duration?: number
}
export interface RichTextLinkClick {
  href: string
}
export interface RichTextMediaEvent {
  /** HTML 中的媒体 ID；未设置时为空字符串。 */
  id: string
  type: 'video' | 'audio'
  src: string
}

/** 平台实际上报的播放进度，单位秒。未知或无效时间归零。 */
export interface RichTextMediaTimeUpdate extends RichTextMediaEvent {
  currentTime: number
  duration: number
}
/** 内部媒体控制器；返回值仅表示是否已向平台发出指令。 */
export interface RichTextMediaController {
  id: string
  play: () => boolean
  pause: () => boolean
  seek: (seconds: number) => boolean
}

/** 内容解析或资源加载错误。 */
export type RichTextError =
  | { source: 'parse'; message: string; code?: RichTextParseErrorCode }
  | { source: 'image'; src: string; index: number }
  | { source: 'video' | 'audio'; src: string; message: string }
/** 内容解析完成，尚不代表图片加载完成。 */
export interface RichTextLoad {
  imageCount: number
}
/** 组件暴露方法。 */
export interface RichTextExpose {
  getText: () => string
  /** 同步发送播放指令，建议在用户点击事件内调用。 */
  playMedia: (id: string) => boolean
  /** 不传 ID 时暂停全部；传 ID 时只暂停目标。 */
  pauseMedia: (id?: string) => boolean
  /** 跳转到指定秒数，不主动开始播放。 */
  seekMedia: (id: string, seconds: number) => boolean
  getHeadings: () => RichTextHeading[]
  getAnchorRect: (id: string) => Promise<RichTextAnchorRect>
  scrollToAnchor: (id: string, options?: RichTextAnchorOptions) => Promise<void>
}
export interface RichTextRenderContext {
  theme: () => RichTextTheme
  selectable: () => boolean
  lazyLoad: () => boolean
  loadingImage: () => string
  errorImage: () => string
  imageLoad: (event: RichTextImageLoad) => void
  registerAnchor: (id: string, measure: () => Promise<RichTextAnchorRect>) => () => void
  imageError: (event: RichTextImageClick) => void
  imageClick: (event: RichTextImageClick) => void
  linkClick: (event: RichTextLinkClick) => void
  registerMedia: (id: string, controller: RichTextMediaController) => () => void
  mediaEvent: (id: string, event: 'play' | 'pause' | 'ended', detail: RichTextMediaEvent) => void
  mediaTimeUpdate: (event: RichTextMediaTimeUpdate) => void
  mediaError: (event: Extract<RichTextError, { source: 'video' | 'audio' }>) => void
}
export const richTextContextKey: InjectionKey<RichTextRenderContext> = Symbol('wd-rich-text')

export const richTextProps = {
  ...baseProps,
  /**
   * HTML 内容，支持的标签、属性和样式会经过白名单过滤。
   * 类型: string
   * 默认值: ''
   */
  content: { type: String, default: '' },
  /**
   * 是否允许选择文字，具体行为取决于平台。
   * 类型: boolean
   * 默认值: false
   */
  selectable: { type: Boolean, default: false },
  /**
   * 是否在点击普通图片时调用 uni.previewImage；有效图片链接仅触发链接事件，无效链接内图片按普通图片处理。
   * 类型: boolean
   * 默认值: true
   */
  previewImage: { type: Boolean, default: true },
  /**
   * 是否开启图片懒加载，具体行为取决于平台。
   * 类型: boolean
   * 默认值: false
   */
  lazyLoad: { type: Boolean, default: false },
  /**
   * 图片加载中占位图，地址经过资源校验；加载失败后退回文字占位。
   * 类型: string
   * 默认值: ''
   */
  loadingImage: { type: String, default: '' },
  /**
   * 图片失败占位图，失败时退回 alt 文字。
   * 类型: string
   * 默认值: ''
   */
  errorImage: { type: String, default: '' },
  /**
   * 是否开启标题目录和锚点定位。
   * 类型: boolean
   * 默认值: false
   */
  enableAnchor: { type: Boolean, default: false },
  /** 图片资源的 HTTP(S) 基址，支持文件或目录地址；不转换 href。默认值: ''。 */
  baseUrl: { type: String, default: '' },
  /** 是否允许最大 64 KiB 的 PNG/JPEG/GIF/WebP Base64 图片；默认不自动预览。默认值: false。 */
  allowDataImage: { type: Boolean, default: false },
  /** 标签默认内联样式；优先级低于 classStyles 和内容内联样式。默认值: {}。 */
  tagStyle: { type: Object as PropType<Record<string, string>>, default: () => ({}) },
  /** HTML class 到内联样式的显式映射，不向宿主页面透传 class。默认值: {}。 */
  classStyles: { type: Object as PropType<Record<string, string>>, default: () => ({}) }
}
export type RichTextProps = ExtractPropTypes<typeof richTextProps>
export type RichTextInstance = ComponentPublicInstance<RichTextProps, RichTextExpose>

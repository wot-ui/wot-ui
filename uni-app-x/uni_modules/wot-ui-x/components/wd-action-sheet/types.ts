import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 动作面板选项。
 * 名称、描述、颜色、禁用与加载语义从旧 wd-action-sheet 原样保留；
 * 额外字段允许业务透传，不参与组件内部判断。
 */
export type Action = {
  /**
   * 选项显示文本。
   */
  name: string
  /**
   * 附加描述信息（可选），在选项文字下方展示。
   */
  description?: string
  /**
   * 文本颜色，必须是具体颜色值；旧版接受任意 CSS 字符串，这里不做解析。
   */
  color?: string
  /**
   * 是否禁用该选项。
   */
  disabled?: boolean
  /**
   * 是否显示加载态（优先展示 loading，不再展示名称与描述）。
   */
  loading?: boolean
  /**
   * 未尽字段。
   */
  [key: string]: any
}

/**
 * 宫格面板选项。
 */
export type Panel = {
  /**
   * 图标标识：内置图标名或图片 URL（含 `/` 时按图片渲染）。
   */
  icon: string
  /**
   * 图标下方的标题文本。
   */
  title: string
}

/**
 * 单行宫格。
 */
export type PanelRow = Panel[]

/**
 * 支持的 panels：一维为单行宫格，二维为多行宫格。
 */
export type Panels = Array<Panel | PanelRow>

/** 一维/二维 panels 的布局模式；以首项是否为数组判定，与旧版一致。 */
export type ActionSheetPanelMode = 'row' | 'grid'

/** actions 选中载荷。 */
export interface ActionSheetActionSelect {
  item: Action
  index: number
}

/** 一维 panels 选中载荷：index 即列下标。 */
export interface ActionSheetRowSelect {
  item: Panel
  index: number
}

/** 二维 panels 选中载荷。 */
export interface ActionSheetGridSelect {
  item: Panel
  rowIndex: number
  colIndex: number
}

export type ActionSheetSelectPayload = ActionSheetActionSelect | ActionSheetRowSelect | ActionSheetGridSelect

export const actionSheetProps = {
  ...baseProps,
  /**
   * title 头部样式类。
   * 默认值: ''
   */
  customTitleClass: { type: String, default: '' },
  /**
   * 设置菜单显示隐藏。
   * 默认值: false
   */
  modelValue: { type: Boolean, default: false },
  /**
   * 菜单选项。
   * 默认值: []
   */
  actions: { type: Array as PropType<Action[]>, default: () => [] },
  /**
   * 自定义宫格面板项：一维数组渲染为一行，二维数组按行渲染。
   * 默认值: []
   */
  panels: { type: Array as PropType<Panels>, default: () => [] },
  /**
   * 标题。旧版声明为 String 且未设置 default，空值时不渲染标题区。
   */
  title: String,
  /**
   * 取消按钮文案。旧版声明为 String 且未设置 default，空值时不渲染取消区。
   */
  cancelText: String,
  /**
   * 点击选项后是否请求关闭菜单。
   * 默认值: true
   */
  closeOnClickAction: { type: Boolean, default: true },
  /**
   * 点击遮罩是否请求关闭菜单。
   * 默认值: true
   */
  closeOnClickModal: { type: Boolean, default: true },
  /**
   * 弹框动画持续时间，单位 ms。
   * 默认值: 200
   */
  duration: { type: Number, default: 200 },
  /**
   * 菜单层级。
   * 默认值: 10
   */
  zIndex: { type: Number, default: 10 },
  /**
   * 弹层内容懒渲染，触发展示时才渲染内容。
   * 默认值: true
   */
  lazyRender: { type: Boolean, default: true },
  /**
   * 是否在底部追加安全区占位（iPhone X 类型机型）。
   * 默认值: true
   */
  safeAreaInsetBottom: { type: Boolean, default: true },
  /**
   * 是否从页面中脱离出来，用于解决各种 fixed 失效问题。
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false }
}

export type ActionSheetProps = ExtractPropTypes<typeof actionSheetProps>

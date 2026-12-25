import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { TabName, TabsOrderError } from './registry'
export type { TabName, TabsOrderError }
export type TabsLineTheme = 'normal' | 'text' | 'underline' | 'dot'
export type TabsSlidable = 'auto' | 'always'
export const tabsProps = {
  ...baseProps,
  /**
   * 当前标签名称；没有匹配显式名称时，数字按当前位置解释。
   * 初始化或外部值在有效顺序快照上解析，解析标识不同时依次发 change、update:modelValue 回写。
   * 默认值: 0
   */
  modelValue: { type: [String, Number], default: 0 },
  /** auto 在标签数超过 slidableNum 时滚动；always 始终按标题宽度从左排列。 */
  slidable: { type: String as PropType<TabsSlidable>, default: 'auto' },
  /** 自动开启导航滚动的数量阈值。 */
  slidableNum: { type: Number, default: 6 },
  /** 显示横向导航的滚动条。 */
  showScrollbar: { type: Boolean, default: false },
  /** 标签数超过此值时展示导航地图入口；设为 0 关闭。 */
  mapNum: { type: Number, default: 10 },
  /** 导航地图标题，默认取当前语言的“全部”。 */
  mapTitle: String,
  /** 导航在本组标签内容范围内吸顶。 */
  sticky: { type: Boolean, default: false },
  /** 导航吸顶偏移，单位 px。 */
  offsetTop: { type: Number, default: 0 },
  /** 在内容区横向滑动切换相邻标签。 */
  swipeable: { type: Boolean, default: false },
  /** 开启内容面板切换动画。 */
  animated: { type: Boolean, default: false },
  /** 内容面板切换动画时长，单位 ms。 */
  duration: { type: Number, default: 300 },
  /**
   * 激活标题颜色。
   * 默认值: 主题 tabsNavColorActive
   */
  color: { type: String, default: '' },
  /**
   * 非激活标题颜色。
   * 默认值: 主题 tabsNavColor
   */
  inactiveColor: { type: String, default: '' },
  /** 激活指示线颜色，留空时跟随主题 tabsNavLineBg。 */
  lineColor: { type: String, default: '' },
  /** 指示线形态，默认 normal；text 跟随文字，underline 跟随标签宽度，dot 为圆点。 */
  lineTheme: { type: String as PropType<TabsLineTheme>, default: 'normal' },
  /** 指示线宽度，优先于形态默认值；数字和无单位字符串按 px。 */
  lineWidth: [String, Number],
  /** 指示线高度，优先于形态默认值；数字和无单位字符串按 px。 */
  lineHeight: [String, Number]
}
export type TabsProps = ExtractPropTypes<typeof tabsProps>
export interface TabsChange {
  index: number
  name: TabName
}
export interface TabsOrderSnapshot {
  status: 'pending' | 'ready' | 'failed'
  names: TabName[]
  strategy: 'element-tree' | 'vnode-tree' | 'registration'
}
export interface TabsExpose {
  /** 按最新顺序设置激活值；init 关闭本次指示线过渡，setScroll=false 保持导航与指示线位置。 */
  setActive: (value?: TabName, init?: boolean, setScroll?: boolean) => Promise<void>
  /** 将当前标签滚回导航可视区。 */
  scrollIntoView: () => Promise<void>
  /** 重测指示线位置；首次定位/测量失败后的恢复无动画，默认 animation=true。 */
  updateLineStyle: (animation?: boolean) => Promise<void>
  /** 按平台重查节点顺序；用于布局恢复和原型诊断，不接收用户排序参数。 */
  refresh: () => Promise<TabsOrderSnapshot>
}

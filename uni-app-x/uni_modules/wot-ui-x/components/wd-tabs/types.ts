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
  /**
   * 激活标题颜色，不改变指示线；指示线固定使用主题 tabsNavLineBg。
   * 默认值: 主题 tabsNavColorActive
   */
  color: { type: String, default: '' },
  /**
   * 非激活标题颜色。
   * 默认值: 主题 tabsNavColor
   */
  inactiveColor: { type: String, default: '' },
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
  /** 按最新顺序设置激活值。 */
  setActive: (value?: TabName) => Promise<void>
  /** 将当前标签滚回导航可视区。 */
  scrollIntoView: () => Promise<void>
  /** 重测指示线位置；首次定位/测量失败后的恢复无动画，默认 animation=true。 */
  updateLineStyle: (animation?: boolean) => Promise<void>
  /** 按平台重查节点顺序；用于布局恢复和原型诊断，不接收用户排序参数。 */
  refresh: () => Promise<TabsOrderSnapshot>
}

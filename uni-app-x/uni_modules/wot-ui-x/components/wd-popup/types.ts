import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { TransitionName } from '../wd-transition/types'

export type PopupType = 'center' | 'top' | 'right' | 'bottom' | 'left'
export const popupProps = {
  ...baseProps,
  /**
   * 是否显示弹层。
   * 默认值: false
   */
  modelValue: { type: Boolean, default: false },
  /**
   * 弹出位置。
   * 可选值: center / top / right / bottom / left
   * 默认值: center
   */
  position: { type: String as PropType<PopupType>, default: 'center' },
  /**
   * 指定一个内置动画名称，详见 TransitionName。
   * 默认值: 按位置选择
   */
  transition: String as PropType<TransitionName>,
  /**
   * 动画时长，单位 ms；false 禁用、true 使用 300ms。
   * 默认值: 300
   */
  duration: { type: [Number, Boolean], default: 300 },
  /**
   * 显示关闭图标。
   * 默认值: false
   */
  closable: { type: Boolean, default: false },
  /**
   * 显示遮罩。
   * 默认值: true
   */
  modal: { type: Boolean, default: true },
  /**
   * 点击遮罩请求关闭，实际显隐仍由父级控制。
   * 默认值: true
   */
  closeOnClickModal: { type: Boolean, default: true },
  /**
   * 遮罩根节点样式。
   * 默认值: 空字符串
   */
  modalStyle: { type: String, default: '' },
  /**
   * 当前同层 Popup 根节点间的层级。
   * 默认值: 10
   */
  zIndex: { type: Number, default: 10 },
  /**
   * 关闭后 display:none，保留插槽实例。
   * 默认值: true
   */
  hideWhenClose: { type: Boolean, default: true },
  /**
   * 首次打开前不创建内容。
   * 默认值: true
   */
  lazyRender: { type: Boolean, default: true },
  /**
   * 持有页面滚动锁，需页面显式接入。
   * 默认值: true
   */
  lockScroll: { type: Boolean, default: true },
  /**
   * 外移到当前页面宿主，失败不自动回到页内。
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false },
  /**
   * 根据位置应用面板圆角。
   * 默认值: false
   */
  round: { type: Boolean, default: false }
}
export type PopupProps = ExtractPropTypes<typeof popupProps>

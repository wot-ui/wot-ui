import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

export type VideoPreviewClosePosition = 'left-top' | 'right-top'

export const videoPreviewProps = {
  ...baseProps,
  /** x 页面宿主外移；false 明确使用页内模式。默认 true。 */
  rootPortal: { type: Boolean, default: true },
  /**
   * 区分视频预览和组件自身实例
   */
  selector: { type: String, default: '' },
  /**
   * 层级
   * 类型: number
   * 默认值: 1000
   */
  zIndex: { type: Number, default: undefined },
  /**
   * 是否全屏预览
   * 类型: boolean
   * 默认值: false
   */
  fullScreen: { type: Boolean, default: false },
  /**
   * 关闭按钮位置
   * 类型: VideoPreviewClosePosition
   * 可选值: 'left-top' | 'right-top'
   * 默认值: 'left-top'
   */
  closePosition: { type: String as PropType<VideoPreviewClosePosition>, default: 'left-top' },
  /**
   * 打开时的回调
   */
  onOpen: Function as PropType<() => void>,
  /**
   * 关闭时的回调
   */
  onClose: Function as PropType<() => void>
}

export type PreviewVideo = {
  url: string // 视频资源地址
  poster?: string // 视频封面
  title?: string // 视频标题
}

export type VideoPreviewProps = ExtractPropTypes<typeof videoPreviewProps>

export interface VideoPreviewOptions extends PreviewVideo {
  show?: boolean
  zIndex?: number
  /** 是否全屏预览 */
  fullScreen?: boolean
  /** 关闭按钮位置 */
  closePosition?: VideoPreviewClosePosition
  /** 打开时的回调 */
  onOpen?: () => void
  /** 关闭时的回调 */
  onClose?: () => void
}

export type VideoPreview = {
  previewVideo: (options: VideoPreviewOptions | PreviewVideo) => void
  closeVideoPreview: () => void
}

export type VideoPreviewExpose = {
  /** 打开预览 */
  open: (video: VideoPreviewOptions) => void
  /** 关闭预览 */
  close: () => void
}

export type VideoPreviewInstance = ComponentPublicInstance<VideoPreviewExpose, VideoPreviewProps>

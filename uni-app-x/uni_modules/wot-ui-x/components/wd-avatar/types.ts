import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { ImageMode } from '../wd-img/types'

/**
 * 头像预设尺寸。
 * 可选值: 'large' | 'medium' | 'normal' | 'small'
 */
export type AvatarSize = 'large' | 'medium' | 'normal' | 'small'

/**
 * 头像形状。
 * 可选值: 'square' | 'round'
 */
export type AvatarShape = 'square' | 'round'

/** 成员锚点 id 前缀，仅用于同一头像组内的顺序解析，不作为公开 API。 */
export const AVATAR_MEMBER_ID_PREFIX = 'wot-avatar-x-'

export const avatarProps = {
  ...baseProps,
  /**
   * 图片地址。
   * 默认值: ''
   */
  src: { type: String, default: '' },
  /**
   * 文本内容。
   * 默认值: ''
   */
  text: { type: String, default: '' },
  /**
   * 头像尺寸，支持预设尺寸或自定义大小；显式 0 按旧版 truthy 合并回退到组尺寸或 'normal'。
   * 可选值: 'large' | 'medium' | 'normal' | 'small' 或带单位的字符串（如 40px、100rpx）
   * 默认值: 继承 AvatarGroup，根级为 'normal'
   */
  size: [String, Number] as PropType<string | number | AvatarSize>,
  /**
   * 头像形状，未设置时继承 AvatarGroup，根级为 'round'。
   * 可选值: 'round' | 'square'
   * 默认值: 继承 AvatarGroup
   */
  shape: String as PropType<AvatarShape>,
  /**
   * 背景颜色。
   * 默认值: ''
   */
  bgColor: { type: String, default: '' },
  /**
   * 文字颜色；只设置 bgColor 时回退为白色。
   * 默认值: ''
   */
  color: { type: String, default: '' },
  /**
   * 图标名称。
   * 默认值: ''
   */
  icon: { type: String, default: '' },
  /**
   * 图片填充模式。
   * 可选值: 与 wd-img 的 mode 一致
   * 默认值: 'aspectFill'
   */
  mode: { type: String as PropType<ImageMode>, default: 'aspectFill' },
  /**
   * 内部标记，供 AvatarGroup 的折叠头像使用；为 true 时不加入父级头像组。
   * 默认值: false
   * @private
   */
  _internal: { type: Boolean, default: false }
}

export type AvatarProps = ExtractPropTypes<typeof avatarProps>

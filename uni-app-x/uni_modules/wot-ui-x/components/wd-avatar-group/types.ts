import type { ComputedRef, ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'
import type { AvatarShape, AvatarSize } from '../wd-avatar/types'

/** 头像层叠方向。 */
export type AvatarGroupCascadingValue = 'left-up' | 'right-up'

/** 头像组向子 Avatar 暴露的最小注册描述。 */
export interface AvatarGroupEntry {
  id: string
}

/**
 * 头像组向子 Avatar 传递的配置与当前顺序快照。
 * `order` 只包含本组注册成员的 id；被 maxCount 隐藏的成员仍保留锚点身份。
 */
export interface AvatarGroupContext {
  props: Readonly<AvatarGroupProps>
  order: ShallowRef<readonly string[]>
  /** 解析后的 maxCount，0 表示不限制。 */
  limit: ComputedRef<number>
  /** 已注册成员总数，包含被隐藏的成员锚点。 */
  total: ComputedRef<number>
  /** 层叠参考数量：maxCount > 0 时取 maxCount，否则取成员总数。 */
  stackCount: ComputedRef<number>
  /** 成员在顺序快照中的位置；-1 表示尚未进入快照。 */
  positionOf: (id: string) => number
  /** 成员是否可见；maxCount 只隐藏尾部成员，不改变前面成员的身份和层叠。 */
  isVisible: (id: string) => boolean
}

export const avatarGroupKey: InjectionKey<ChildrenContext<AvatarGroupContext, AvatarGroupEntry>> = Symbol('wd-avatar-group-x')

/**
 * 解析 maxCount。旧版公开类型是 Number，但运行时可能收到字符串，
 * 因此保留旧版 `truthy + parseInt` 的运行时分枝，不扩大公共类型。
 */
export function parseMaxCount(value: unknown): number {
  if (!value) return 0
  const count = typeof value === 'number' ? value : parseInt(String(value), 10)
  return Number.isNaN(count) || count <= 0 ? 0 : count
}

export const avatarGroupProps = {
  ...baseProps,
  /**
   * 最多显示的头像数量；未设置、0 或非法值表示不限制。
   * 类型: number
   * 默认值: undefined
   */
  maxCount: Number,
  /**
   * 头像层叠方向。
   * 可选值: 'left-up' | 'right-up'
   * 默认值: 'left-up'
   */
  cascading: { type: String as PropType<AvatarGroupCascadingValue>, default: 'left-up' },
  /**
   * 统一设置组内头像形状，子 Avatar 可显式覆盖。
   * 可选值: 'round' | 'square'
   * 默认值: 'round'
   */
  shape: { type: String as PropType<AvatarShape>, default: 'round' },
  /**
   * 统一设置组内头像尺寸，子 Avatar 可显式覆盖。
   * 可选值: 'large' | 'medium' | 'normal' | 'small' 或带单位的字符串
   * 默认值: 'normal'
   */
  size: { type: [String, Number] as PropType<string | number | AvatarSize>, default: 'normal' },
  /**
   * 超出最大数量时折叠头像的文案，未设置时显示 `+N`。
   * 默认值: ''
   */
  collapseAvatar: { type: String, default: '' },
  /**
   * 是否垂直展示。
   * 默认值: false
   */
  vertical: { type: Boolean, default: false }
}

export type AvatarGroupProps = ExtractPropTypes<typeof avatarGroupProps>

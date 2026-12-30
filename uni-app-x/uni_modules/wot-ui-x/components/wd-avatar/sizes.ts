import { addUnit } from '../../common/props'
import type { AvatarSize } from './types'
import type { ResolvedTheme } from '../../styles/theme'

/** 预设尺寸使用生成令牌，成员和折叠头像共用同一解析。 */
const presetNames: readonly AvatarSize[] = ['large', 'medium', 'normal', 'small']

/** 自定义尺寸的字号、重叠距离比例，与旧样式 `* 0.45`、`* -0.25` 保持一致。 */
export const avatarFontScale = 0.45
export const avatarOverlapScale = -0.25

export function isPresetSize(value: string | number): value is AvatarSize {
  return typeof value === 'string' && presetNames.includes(value as AvatarSize)
}

/** 有效尺寸的具体长度：预设尺寸取像素值，自定义尺寸沿用 addUnit。 */
export function avatarLength(value: string | number, tokens: Pick<ResolvedTheme, `avatar-size-${AvatarSize}`>): string {
  return isPresetSize(value) ? tokens[`avatar-size-${value}`] : addUnit(value)
}

/**
 * 按比例缩放尺寸。px 直接换算为具体像素值，其他单位保留 calc，避免把 var 作为变量值输出。
 */
export function scaleAvatarLength(value: string | number, scale: number): string {
  const length = typeof value === 'number' ? `${value}px` : value
  const match = /^(-?\d+(?:\.\d+)?)(px)?$/.exec(length)
  if (match) return `${parseFloat(match[1]) * scale}px`
  return `calc(${length} * ${scale})`
}

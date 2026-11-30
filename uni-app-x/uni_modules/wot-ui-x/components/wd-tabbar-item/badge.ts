import type { BadgeProps } from '../wd-badge/types'

/** 旧版合并后仍缺 max 时补 99；只有 Number 类型的 value 会应用 max，由 Badge 自己判断。 */
export const TABBAR_ITEM_DEFAULT_BADGE_MAX = 99

/**
 * 合并 badgeProps 与显式 value/isDot/max 覆盖桶，且不修改调用者对象。
 * - 只过滤显式 undefined，false/0/'' 都保留；
 * - TabbarItem 的 isDot 是 Boolean 默认 false，因此未传也会覆盖 badgeProps.isDot=true，保留这个旧版默认；
 * - 合并后仍缺 max 时补 99。
 * badgeProps 当前只有基础与标量字段，浅拷贝不改变旧语义。
 */
export function mergeTabbarBadgeProps(source: Partial<BadgeProps> | undefined, overrides: Partial<BadgeProps>): Partial<BadgeProps> {
  const merged: Record<string, unknown> = {}
  if (source) {
    for (const [key, value] of Object.entries(source)) {
      if (value !== undefined) merged[key] = value
    }
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) merged[key] = value
  }
  if (merged.max === undefined) merged.max = TABBAR_ITEM_DEFAULT_BADGE_MAX
  return merged as Partial<BadgeProps>
}

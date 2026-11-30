import type { BadgeProps } from '../wd-badge/types'

/** 旧版在合并后仍缺 max 时补 99；只对 Number 类型的 value 生效由 Badge 自己判断。 */
export const SIDEBAR_ITEM_DEFAULT_BADGE_MAX = 99

/**
 * 合并 badgeProps 与显式 badge/isDot/max 覆盖桶。
 * 旧版使用 deepAssign，会把结果写进调用者对象（或与其共享嵌套引用）；这里改为浅拷贝：
 * - 只过滤显式 undefined，false/0/'' 都保留；
 * - 覆盖桶同样只含显式传入的值，undefined 不抹掉 badgeProps 内的同名值；
 * - 合并后仍缺 max 时补 99。
 * badgeProps 当前没有嵌套对象字段（Badge 只有基础与标量属性），浅拷贝不影响旧语义。
 */
export function mergeSidebarBadgeProps(source: Partial<BadgeProps> | undefined, overrides: Partial<BadgeProps>): Partial<BadgeProps> {
  const merged: Record<string, unknown> = {}
  if (source) {
    for (const [key, value] of Object.entries(source)) {
      if (value !== undefined) merged[key] = value
    }
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) merged[key] = value
  }
  if (merged.max === undefined) merged.max = SIDEBAR_ITEM_DEFAULT_BADGE_MAX
  return merged as Partial<BadgeProps>
}

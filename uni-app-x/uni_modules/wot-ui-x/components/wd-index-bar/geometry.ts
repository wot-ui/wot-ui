/**
 * IndexBar 纯几何：坐标换算、侧栏反选、吸顶位移与重复滚动请求。
 *
 * 所有函数只接受有限数值/矩形；无效输入返回 null 或 -1，调用方据此跳过更新，
 * 不把 0、旧快照或 NaN 当成一次有效测量。真实手势与吸顶仍以三端验收为准。
 */

export interface IndexBarRectLike {
  top: number
  height: number
  width?: number
}

export interface IndexBarViewportRect {
  top: number
  height: number
  width?: number
}

export function normalizeScrollTop(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(value, 0) : 0
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isValidIndexBarRect(rect: IndexBarRectLike | null | undefined): rect is IndexBarRectLike {
  if (!rect) return false
  return (
    isFiniteNumber(rect.top) &&
    isFiniteNumber(rect.height) &&
    rect.height > 0 &&
    (rect.width === undefined || (isFiniteNumber(rect.width) && rect.width > 0))
  )
}

/** 锚点矩形必须可见且有高度；隐藏、零尺寸或 NaN 整体判为无效。 */
export function isValidAnchorRect(rect: IndexBarRectLike | null | undefined): rect is IndexBarRectLike {
  return isValidIndexBarRect(rect)
}

/**
 * 视口 top → 滚动内容坐标：`anchor.top - viewport.top + scrollTop`。
 *
 * 旧实现把首次绝对 top 缓存为永久 scrollTop，页面偏移或已经滚动时都会错位；
 * 这里每次测量都计入容器 top 与当前滚动量。任一矩形无效时返回 null，
 * 不提交半份偏移，避免后续反选跳项。
 */
export function resolveAnchorOffsets(
  viewport: IndexBarViewportRect | null | undefined,
  rects: readonly (IndexBarRectLike | null | undefined)[] | null | undefined,
  scrollTop: number
): number[] | null {
  if (!viewport || !isFiniteNumber(viewport.top) || !isFiniteNumber(viewport.height) || viewport.height <= 0) return null
  if (!Array.isArray(rects) || rects.length === 0) return null
  const top = normalizeScrollTop(scrollTop)
  const offsets: number[] = []
  for (const rect of rects) {
    if (!isValidAnchorRect(rect)) return null
    offsets.push(rect.top - viewport.top + top)
  }
  return offsets
}

/**
 * 侧栏触点 → 索引位置。clientY/pageY 必须与测量侧栏时使用的视口 top 同坐标系；
 * 越界按首/末项 clamp，空列表、非有限坐标或零高度返回 -1。
 */
export function resolveSidebarIndex(clientY: number | null, sidebarTop: number, itemHeight: number, count: number): number {
  if (!isFiniteNumber(clientY) || !isFiniteNumber(sidebarTop) || !isFiniteNumber(itemHeight) || itemHeight <= 0) return -1
  if (!Number.isInteger(count) || count <= 0) return -1
  const y = clientY - sidebarTop
  let index = Math.floor(y / itemHeight)
  if (index < 0) index = 0
  else if (index > count - 1) index = count - 1
  return index
}

/**
 * 滚动位置 → 激活锚点：取最后一个“已到达或越过顶部”的锚点。
 *
 * 与旧版只在“当前/下一个”之间 find 相比，这个规则在向上滚动时同样成立，
 * 不会把已经滚过的下一项误判为当前项。偏移为空返回 -1，未到达首项时回落 0。
 */
export function resolveActiveIndex(offsets: readonly number[], scrollTop: number): number {
  if (!Array.isArray(offsets) || offsets.length === 0) return -1
  const top = normalizeScrollTop(scrollTop)
  let index = -1
  for (let position = 0; position < offsets.length; position++) {
    if (offsets[position] <= top + 0.5) index = position
  }
  return index < 0 ? 0 : index
}

/**
 * 按内容位置计算“下一个锚点”坐标，与侧栏/注册顺序无关。
 * 微信动态重排时渲染位置可能变化而注册顺序不变，吸顶边界必须读几何位置。
 */
export function resolveNextOffsets(offsets: readonly number[], contentHeight: number): number[] {
  const height = isFiniteNumber(contentHeight) ? contentHeight : 0
  return offsets.map((offset) => {
    let next = height
    for (const candidate of offsets) {
      if (candidate > offset && candidate < next) next = candidate
    }
    return next
  })
}

/**
 * 滚动位置 → 锚点数组下标；偏移允许不按侧栏顺序排列（微信注册顺序差异）。
 * 取内容坐标最大的“已到达顶部”锚点；都未到达时取最靠上的锚点。
 */
export function resolveActiveSnapshotIndex(offsets: readonly number[], scrollTop: number): number {
  if (!Array.isArray(offsets) || offsets.length === 0) return -1
  const top = normalizeScrollTop(scrollTop)
  let best = -1
  let bestOffset = Number.NEGATIVE_INFINITY
  let smallest = 0
  for (let index = 0; index < offsets.length; index++) {
    const offset = offsets[index]
    if (!isFiniteNumber(offset)) continue
    if (offset < offsets[smallest]) smallest = index
    if (offset <= top + 0.5 && offset > bestOffset) {
      best = index
      bestOffset = offset
    }
  }
  return best < 0 ? smallest : best
}

/**
 * 吸顶位移：把锚点从自然滚动位置平移到容器顶部，并受本段底部约束。
 *
 * 旧版依赖 CSS `position: sticky`；x 统一用 transform 表达同一几何：
 * - 未滚动到锚点时位移为 0；
 * - 到达顶部后固定在 0；
 * - 下一个锚点接近时，旧标题被本段底部推走，而不是永久覆盖下一段。
 * offset 为内容坐标，scrollTop 为当前滚动量，nextOffset 为下一锚点内容坐标。
 */
export function resolveAnchorPin(offset: number, height: number, nextOffset: number, contentHeight: number, scrollTop: number): number {
  if (![offset, height, nextOffset, contentHeight].every(isFiniteNumber) || height <= 0) return 0
  const top = normalizeScrollTop(scrollTop)
  const natural = offset - top
  if (natural >= 0) return 0
  const sectionBottom = nextOffset > offset ? nextOffset : Math.max(contentHeight, offset + height)
  const maxTop = Math.min(0, sectionBottom - height - top)
  const translate = maxTop - natural
  return translate > 0 ? translate : 0
}

export interface IndexBarScrollRequest {
  /** 先写入的值；与目标相同时用于制造一次可观察的滚动变化。 */
  first: number
  /** 需要 nextTick 再写入的目标；不相同时为 null。 */
  second: number | null
}

/**
 * 重复目标仍需滚动：旧版先把 scrollTop 退回上次位置再写目标。
 * 这里用一个安全的相邻值替代“上次位置”，避免首次请求为 0 时两次写入相同值。
 */
export function resolveScrollRequest(requestedScrollTop: number, target: number): IndexBarScrollRequest {
  const value = Number.isFinite(target) ? Math.max(0, Math.round(target)) : 0
  if (requestedScrollTop !== value) return { first: value, second: null }
  return { first: value > 0 ? value - 1 : value + 1, second: value }
}

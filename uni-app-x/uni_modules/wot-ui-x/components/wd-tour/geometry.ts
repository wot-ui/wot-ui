/**
 * wd-tour 的纯几何计算：高亮开孔、四向提示定位、防溢出夹紧与页面滚动目标。
 *
 * 坐标统一使用公开 `boundingClientRect` 的显示区域坐标（相对页面视口，单位 px），
 * 与 `position: fixed` 子节点同一坐标系；不叠加旧版的 windowTop。
 */

/** 视口内的矩形，坐标相对显示区域。 */
export interface TourRect {
  top: number
  left: number
  width: number
  height: number
}

/** 显示区域尺寸。 */
export interface TourViewport {
  width: number
  height: number
}

/** 真实遮罩分块。 */
export interface TourMaskBlock {
  key: 'top' | 'bottom' | 'left' | 'right'
  style: string
}

/** 滚动需求。 */
export interface TourScrollTarget {
  direction: 'up' | 'down'
  /** 相对当前位置需要滚动的距离；正数向下、负数向上。 */
  delta: number
  /** 滚动完成后目标元素应位于视口顶部的位置。 */
  targetTop: number
}

/** 高亮开孔相对元素四周的外扩内边距。 */
export function expandTourRect(rect: TourRect, padding: number): TourRect {
  const value = Number.isFinite(padding) ? padding : 0
  return {
    top: rect.top - value,
    left: rect.left - value,
    width: rect.width + value * 2,
    height: rect.height + value * 2
  }
}

/** 元素中心是否位于视口上半部分；auto 的旧版判定，不硬编码导航栏高度。 */
export function isTourRectInTop(rect: TourRect, viewport: TourViewport): boolean {
  return rect.top + rect.height / 2 < viewport.height / 2
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(Math.max(value, min), max)
}

function px(value: number): string {
  const safe = Number.isFinite(value) ? value : 0
  return `${safe}px`
}

/**
 * 用四块同层真实遮罩围出开孔：目标区域本身不被任何实心层覆盖。
 * 视口外的部分被夹紧，避免出现负宽高。
 */
export function createTourMaskBlocks(hole: TourRect, viewport: TourViewport): TourMaskBlock[] {
  const top = clamp(hole.top, 0, viewport.height)
  const bottom = clamp(hole.top + hole.height, 0, viewport.height)
  const left = clamp(hole.left, 0, viewport.width)
  const right = clamp(hole.left + hole.width, 0, viewport.width)
  return [
    { key: 'top', style: `top:0px;left:0px;width:${px(viewport.width)};height:${px(top)};` },
    { key: 'bottom', style: `top:${px(bottom)};left:0px;width:${px(viewport.width)};height:${px(viewport.height - bottom)};` },
    { key: 'left', style: `top:${px(top)};left:0px;width:${px(left)};height:${px(bottom - top)};` },
    { key: 'right', style: `top:${px(top)};left:${px(right)};width:${px(viewport.width - right)};height:${px(bottom - top)};` }
  ]
}

/** 提示框尺寸；尚未测量时为 null。 */
export interface TourPopoverSize {
  width: number
  height: number
}

/**
 * 解析实际方位。
 * - 显式 top/bottom/left/right 原样保留；
 * - auto 优先沿用旧版上下判定，再根据测量尺寸选择真正放得下的一侧；
 * - 都放不下时选择空间更大的一侧，由夹紧保证不溢出。
 */
export function resolveTourPlacement(
  placement: 'auto' | 'top' | 'bottom' | 'left' | 'right' | undefined,
  preferBottom: boolean,
  hole: TourRect,
  viewport: TourViewport,
  offset: number,
  size: TourPopoverSize | null
): 'top' | 'bottom' | 'left' | 'right' {
  if (placement && placement !== 'auto') return placement
  const preferred = preferBottom ? 'bottom' : 'top'
  const opposite = preferBottom ? 'top' : 'bottom'
  if (!size) return preferred
  const gap = Number.isFinite(offset) ? offset : 0
  const spaceTop = hole.top - gap
  const spaceBottom = viewport.height - (hole.top + hole.height) - gap
  const spaceLeft = hole.left - gap
  const spaceRight = viewport.width - (hole.left + hole.width) - gap
  const fits = {
    top: spaceTop >= size.height,
    bottom: spaceBottom >= size.height,
    left: spaceLeft >= size.width,
    right: spaceRight >= size.width
  }
  if (fits[preferred]) return preferred
  if (fits[opposite]) return opposite
  const horizontal = preferBottom ? 'right' : 'left'
  const horizontalOpposite = preferBottom ? 'left' : 'right'
  if (fits[horizontal]) return horizontal
  if (fits[horizontalOpposite]) return horizontalOpposite
  const verticalScore = Math.max(spaceTop, spaceBottom) / Math.max(size.height, 1)
  const horizontalScore = Math.max(spaceLeft, spaceRight) / Math.max(size.width, 1)
  if (verticalScore >= horizontalScore) {
    return spaceBottom >= spaceTop ? 'bottom' : 'top'
  }
  return spaceRight >= spaceLeft ? 'right' : 'left'
}

/**
 * 提示定位容器的固定样式。
 * 上下方位沿用旧版水平居中（容器满宽 + flex 居中）；左右方位在开孔高度内垂直居中。
 */
export function createTourPopoverWrapperStyle(
  placement: 'top' | 'bottom' | 'left' | 'right',
  hole: TourRect,
  viewport: TourViewport,
  offset: number
): string {
  const gap = Number.isFinite(offset) ? offset : 0
  const base = 'position:fixed;display:flex;flex-direction:row;'
  if (placement === 'bottom') {
    return `${base}left:0px;right:0px;top:${px(hole.top + hole.height + gap)};justify-content:center;align-items:flex-start;`
  }
  if (placement === 'top') {
    return `${base}left:0px;right:0px;bottom:${px(viewport.height - hole.top + gap)};justify-content:center;align-items:flex-end;`
  }
  if (placement === 'left') {
    return `${base}top:${px(hole.top)};height:${px(Math.max(hole.height, 0))};left:0px;right:${px(
      viewport.width - hole.left + gap
    )};justify-content:flex-end;align-items:center;`
  }
  return `${base}top:${px(hole.top)};height:${px(Math.max(hole.height, 0))};left:${px(
    hole.left + hole.width + gap
  )};right:0px;justify-content:flex-start;align-items:center;`
}

/** 计算把提示框夹紧回视口所需的位移；不改变提示框尺寸。 */
export function clampTourPopover(rect: TourRect, viewport: TourViewport): { x: number; y: number } {
  let x = 0
  let y = 0
  if (rect.left < 0) x = -rect.left
  else if (rect.left + rect.width > viewport.width) x = viewport.width - (rect.left + rect.width)
  if (rect.top < 0) y = -rect.top
  else if (rect.top + rect.height > viewport.height) y = viewport.height - (rect.top + rect.height)
  return { x, y }
}

/** 位置偏移样式；0 位移也显式输出，便于快速反向时打断旧过渡。 */
export function createTourPopoverTransform(shift: { x: number; y: number }): string {
  return `transform:translate(${px(shift.x)},${px(shift.y)});`
}

/**
 * 判断是否需要滚动以及滚动距离。
 * 顶部边界使用 topSafetyOffset（旧版再叠加 windowTop，这里坐标同为显示区域，不重复叠加）；
 * 底部使用 bottomSafetyOffset 保证提示区域可见。
 */
export function resolveTourScroll(
  rect: TourRect,
  viewport: TourViewport,
  options: { padding: number; bottomSafetyOffset: number; topOffset: number }
): TourScrollTarget | null {
  const padding = Number.isFinite(options.padding) ? options.padding : 0
  const bottomSafetyOffset = Number.isFinite(options.bottomSafetyOffset) ? options.bottomSafetyOffset : 0
  const boundaryTop = Math.max(0, Number.isFinite(options.topOffset) ? options.topOffset : 0)
  if (rect.top < boundaryTop) {
    return {
      direction: 'up',
      delta: rect.top - padding - boundaryTop,
      targetTop: boundaryTop + padding
    }
  }
  if (rect.top + rect.height + bottomSafetyOffset > viewport.height) {
    return {
      direction: 'down',
      delta: rect.top + rect.height + padding + bottomSafetyOffset - viewport.height,
      targetTop: viewport.height - (rect.height + padding + bottomSafetyOffset)
    }
  }
  return null
}

/** 把 JS 样式对象转成原生内联样式字符串；数字补 px，键名转短横线。 */
export function tourStyleObjectToString(style: Record<string, string | number> | null | undefined): string {
  if (!style || typeof style !== 'object') return ''
  return Object.entries(style)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => {
      const name = key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)
      const text = typeof value === 'number' ? px(value) : String(value)
      return `${name}:${text};`
    })
    .join('')
}

/** 内部 Key 的触摸判定；只依赖公开 TouchEvent 结构，不引入共享手势层。 */
export interface KeyTouchPoint {
  x: number
  y: number
}

function readCoordinate(touch: unknown, axis: 'pageX' | 'pageY' | 'clientX' | 'clientY'): number | undefined {
  if (!touch || typeof touch !== 'object') return undefined
  const record = touch as Record<string, unknown>
  const value = record[axis]
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** 取第一个触点的页面坐标；客户区坐标作为兼容兜底。 */
export function readKeyTouchPoint(event: unknown): KeyTouchPoint | null {
  if (!event || typeof event !== 'object') return null
  const touches = (event as { touches?: ArrayLike<unknown> }).touches
  const touch = touches && touches.length > 0 ? touches[0] : undefined
  if (!touch) return null
  const x = readCoordinate(touch, 'pageX') ?? readCoordinate(touch, 'clientX')
  const y = readCoordinate(touch, 'pageY') ?? readCoordinate(touch, 'clientY')
  if (x === undefined || y === undefined) return null
  return { x, y }
}

/**
 * 旧 useTouch 只在方向非空时取消，等幅对角移动不会取消。这里改为任意实际位移即取消，
 * 修复“按住后移动仍触发按键”的问题；不引入阈值，避免吞掉真实拖动。
 */
export function isKeyTouchMoved(start: KeyTouchPoint, current: KeyTouchPoint): boolean {
  return start.x !== current.x || start.y !== current.y
}

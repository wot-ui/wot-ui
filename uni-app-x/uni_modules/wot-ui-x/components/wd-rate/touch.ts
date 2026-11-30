export interface RateTouchPoint {
  clientX: number
  clientY: number
}

interface RateTouchListLike {
  0?: { clientX?: number; clientY?: number }
  length?: number
}

/** Native TouchList is array-like but is not an Array in H5 runtimes. */
export function readRateTouch(event: unknown): RateTouchPoint | null {
  const touches = (event as { touches?: RateTouchListLike } | null)?.touches
  if (!touches || typeof touches.length !== 'number' || touches.length < 1) return null
  const touch = touches[0]
  if (!touch || typeof touch.clientX !== 'number' || typeof touch.clientY !== 'number') return null
  if (!Number.isFinite(touch.clientX) || !Number.isFinite(touch.clientY)) return null
  return { clientX: touch.clientX, clientY: touch.clientY }
}

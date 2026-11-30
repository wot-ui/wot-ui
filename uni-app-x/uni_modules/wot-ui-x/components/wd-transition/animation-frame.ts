import type { TransitionName } from './types'

/** CSS ease 的 cubic-bezier(0.25, 0.1, 0.25, 1)，按时间求曲线进度。 */
export function easeProgress(time: number): number {
  if (time <= 0) return 0
  if (time >= 1) return 1
  let low = 0
  let high = 1
  let parameter = time
  for (let index = 0; index < 12; index++) {
    const inverse = 1 - parameter
    const x = 0.75 * inverse * parameter + parameter * parameter * parameter
    if (x < time) low = parameter
    else high = parameter
    parameter = (low + high) / 2
  }
  const inverse = 1 - parameter
  return 0.3 * inverse * inverse * parameter + 3 * inverse * parameter * parameter + parameter * parameter * parameter
}

/** 0 为离场终点，1 为进入终点；百分比位移保持相对元素自身尺寸。 */
export function nativeFrame(name: TransitionName, progress: number): string {
  const remaining = 1 - progress
  let transform = 'translateX(0%)'
  if (name.startsWith('zoom')) transform = `scale(${1 + (name === 'zoom-in' ? -0.2 : 0.2) * remaining})`
  else if (name.endsWith('up') || name.endsWith('down')) transform = `translateY(${(name.endsWith('up') ? 100 : -100) * remaining}%)`
  else if (name.endsWith('left') || name.endsWith('right')) transform = `translateX(${(name.endsWith('left') ? -100 : 100) * remaining}%)`
  return `opacity:${name.startsWith('slide') ? 1 : progress};transform:${transform};`
}

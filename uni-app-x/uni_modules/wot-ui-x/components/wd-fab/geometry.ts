import type { FabDirection, FabGap, FabPosition } from './types'
import { FAB_GAP_DEFAULT } from './local-tokens'

/** 只保留定位需要的窗口字段；top 是按平台校准后的窗口顶部偏移。 */
export interface FabWindow {
  width: number
  height: number
  top: number
}

/** 触发器真实尺寸。 */
export interface FabTriggerSize {
  width: number
  height: number
}

/** 触发器可移动的闭区间。 */
export interface FabBounds {
  minTop: number
  minLeft: number
  maxTop: number
  maxLeft: number
}

export interface FabPoint {
  top: number
  left: number
}

export interface FabSnap {
  left: number
  direction: 'left' | 'right'
}

export type FabRequiredGap = Record<FabDirection, number>

function toFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** 每条边独立归一：缺省或非法值回到 16，负数按 0，显式 0 保留。 */
export function normalizeFabGap(gap?: FabGap | null): FabRequiredGap {
  const fallback = (value: unknown) => {
    const number = toFiniteNumber(value)
    if (number === undefined) return FAB_GAP_DEFAULT
    return number > 0 ? number : 0
  }
  return {
    top: fallback(gap?.top),
    right: fallback(gap?.right),
    bottom: fallback(gap?.bottom),
    left: fallback(gap?.left)
  }
}

/**
 * 计算可移动边界。
 * 大 gap 或小视口时 max 不小于 min，绝不输出负的可用区间；
 * H5 的 window.top 已并入总高度，和旧版 `windowTop + windowHeight` 等价。
 */
export function resolveFabBounds(window: FabWindow, gap: FabRequiredGap, size: FabTriggerSize): FabBounds {
  const width = Math.max(0, toFiniteNumber(window.width) ?? 0)
  const height = Math.max(0, toFiniteNumber(window.height) ?? 0)
  const top = Math.max(0, toFiniteNumber(window.top) ?? 0)
  const fabWidth = Math.max(0, toFiniteNumber(size.width) ?? 0)
  const fabHeight = Math.max(0, toFiniteNumber(size.height) ?? 0)
  const minTop = top + gap.top
  const minLeft = gap.left
  return {
    minTop,
    minLeft,
    maxTop: Math.max(minTop, top + height - fabHeight - gap.bottom),
    maxLeft: Math.max(minLeft, width - fabWidth - gap.right)
  }
}

/** 八位置都取当前边界；中间位置为端点中点，不额外减去触发器尺寸。 */
export function resolveFabPosition(position: FabPosition, bounds: FabBounds): FabPoint {
  const centerX = (bounds.minLeft + bounds.maxLeft) / 2
  const centerY = (bounds.minTop + bounds.maxTop) / 2
  switch (position) {
    case 'left-top':
      return { top: bounds.minTop, left: bounds.minLeft }
    case 'right-top':
      return { top: bounds.minTop, left: bounds.maxLeft }
    case 'left-bottom':
      return { top: bounds.maxTop, left: bounds.minLeft }
    case 'right-bottom':
      return { top: bounds.maxTop, left: bounds.maxLeft }
    case 'left-center':
      return { top: centerY, left: bounds.minLeft }
    case 'right-center':
      return { top: centerY, left: bounds.maxLeft }
    case 'top-center':
      return { top: bounds.minTop, left: centerX }
    case 'bottom-center':
      return { top: bounds.maxTop, left: centerX }
    default:
      return { top: bounds.maxTop, left: bounds.maxLeft }
  }
}

export function clampFabPosition(left: number, top: number, bounds: FabBounds): FabPoint {
  const x = toFiniteNumber(left) ?? bounds.minLeft
  const y = toFiniteNumber(top) ?? bounds.minTop
  return {
    left: Math.min(Math.max(x, bounds.minLeft), bounds.maxLeft),
    top: Math.min(Math.max(y, bounds.minTop), bounds.maxTop)
  }
}

/**
 * 边界变化时保持贴边语义：
 * 原来贴左/上边就继续贴新边，原来贴右/下边就贴新边，中间位置只做 clamp。
 */
export function reanchorFabValue(value: number, oldMin: number, oldMax: number, nextMin: number, nextMax: number): number {
  const current = toFiniteNumber(value) ?? nextMin
  if (current <= oldMin) return nextMin
  if (current >= oldMax) return nextMax
  return Math.min(Math.max(current, nextMin), nextMax)
}

/**
 * 松手后按触发器中心吸附到较近的左右边缘；中心恰好落在屏幕中线时按旧版贴右。
 * 贴左边时菜单向右展开，贴右边时菜单向左展开。
 */
export function resolveFabSnap(left: number, triggerWidth: number, windowWidth: number, bounds: FabBounds): FabSnap {
  const center = (toFiniteNumber(left) ?? bounds.minLeft) + (toFiniteNumber(triggerWidth) ?? 0) / 2
  const screenCenter = Math.max(0, toFiniteNumber(windowWidth) ?? 0) / 2
  if (center < screenCenter) return { left: bounds.minLeft, direction: 'right' }
  return { left: bounds.maxLeft, direction: 'left' }
}

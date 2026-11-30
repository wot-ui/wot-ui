import { RESIZE_EXPAND_PLACEHOLDER, RESIZE_SENSOR_TOLERANCE, RESIZE_SHRINK_PLACEHOLDER_RATIO } from './local-tokens'

/**
 * 微信小程序没有 UniResizeObserver / ResizeObserver 时的局部尺寸传感器。
 *
 * 旧版用两个同时可横向、纵向滚动的 scroll-view：一个放大占位检测扩张，
 * 一个 250% 占位检测收缩。uni-app x 的 scroll-view 使用 `direction`，
 * 这里按轴拆成四个单方向传感器，全部只占本组件容器内部：
 * - 扩张：固定 100000px 占位，尺寸变大时最大滚动距离变小，原生滚动位置被夹紧；
 * - 收缩：250% 占位随容器缩放，容器变小时最大滚动距离同步变小。
 *
 * 组件只根据滚动事件决定“需要重新测量”，从不直接使用滚动值当尺寸。
 * 自身重置滚动位置也会触发 scroll，因此比较当前/上一次的“请求值”和
 * “夹紧后预期值”，命中任意一个都忽略，避免重置反馈形成无限 emit。
 */

export type ResizeSensorAxis = 'expand-vertical' | 'expand-horizontal' | 'shrink-vertical' | 'shrink-horizontal'

export interface ResizeSensorPlan {
  /** 写入 scroll-view 的请求值；故意超出最大滚动距离，让原生夹到底部。 */
  expandTop: number
  expandLeft: number
  shrinkTop: number
  shrinkLeft: number
  /** 夹紧后的预期原生滚动位置，用于识别自身重置事件。 */
  expandTopExpected: number
  expandLeftExpected: number
  shrinkTopExpected: number
  shrinkLeftExpected: number
}

function toSize(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

/**
 * 根据最近一次六字段矩形的宽高计算四个传感器的请求值与预期值。
 * 宽度/高度只影响滚动距离，不参与事件坐标计算。
 */
export function resolveResizeSensorPlan(width: number, height: number): ResizeSensorPlan {
  const safeWidth = toSize(width)
  const safeHeight = toSize(height)
  return {
    expandTop: RESIZE_EXPAND_PLACEHOLDER + safeHeight,
    expandLeft: RESIZE_EXPAND_PLACEHOLDER + safeWidth,
    shrinkTop: (RESIZE_SHRINK_PLACEHOLDER_RATIO + 1) * safeHeight,
    shrinkLeft: (RESIZE_SHRINK_PLACEHOLDER_RATIO + 1) * safeWidth,
    expandTopExpected: RESIZE_EXPAND_PLACEHOLDER - safeHeight,
    expandLeftExpected: RESIZE_EXPAND_PLACEHOLDER - safeWidth,
    shrinkTopExpected: (RESIZE_SHRINK_PLACEHOLDER_RATIO - 1) * safeHeight,
    shrinkLeftExpected: (RESIZE_SHRINK_PLACEHOLDER_RATIO - 1) * safeWidth
  }
}

export interface ResizeScrollDetail {
  scrollTop?: unknown
  scrollLeft?: unknown
}

function toScrollValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readScrollValue(axis: ResizeSensorAxis, detail: ResizeScrollDetail | null | undefined): number | null {
  if (!detail) return null
  return toScrollValue(axis.indexOf('vertical') >= 0 ? detail.scrollTop : detail.scrollLeft)
}

function resolveCandidates(axis: ResizeSensorAxis, plan: ResizeSensorPlan | null): number[] {
  if (!plan) return []
  switch (axis) {
    case 'expand-vertical':
      return [plan.expandTop, plan.expandTopExpected]
    case 'expand-horizontal':
      return [plan.expandLeft, plan.expandLeftExpected]
    case 'shrink-vertical':
      return [plan.shrinkTop, plan.shrinkTopExpected]
    case 'shrink-horizontal':
      return [plan.shrinkLeft, plan.shrinkLeftExpected]
  }
}

/**
 * 判断一次滚动事件是否代表布局变化。
 * 与当前或上一次传感器的请求值/夹紧预期值接近时，视为组件自身重置产生的反馈，
 * 返回 false；只有明显不同的滚动位置才请求一次重新测量。
 */
export function isResizeSensorScrollActionable(
  axis: ResizeSensorAxis,
  detail: ResizeScrollDetail | null | undefined,
  current: ResizeSensorPlan | null,
  previous: ResizeSensorPlan | null
): boolean {
  if (!current && !previous) return false
  const value = readScrollValue(axis, detail)
  if (value === null) return false
  for (const candidate of [...resolveCandidates(axis, current), ...resolveCandidates(axis, previous)]) {
    if (Math.abs(value - candidate) <= RESIZE_SENSOR_TOLERANCE) return false
  }
  return true
}

/** 传感器是否已经按一次有效测量完成布防；未布防前的滚动事件全部忽略。 */
export function hasResizeSensorPlan(plan: ResizeSensorPlan | null): plan is ResizeSensorPlan {
  return plan !== null
}

/**
 * Switch 只测量自身内层节点的宽度，用于把旧版 em / calc / 百分比 left 改成原生可用的
 * 具体尺寸与 transform 位移。本文件只描述矩形校验、几何计算与请求生命周期，
 * 不访问 DOM 或 Vue 内部字段，也不引入共享测量器。
 */

import { roundSwitchPx } from './style-length'

/** 单次 boundingClientRect 结果；只保留计算滑块位置所需的字段。 */
export interface SwitchRect {
  left: number
  top: number
  width: number
  height: number
}

/** 一次有效测量的结果：内层节点宽度决定操作块的右侧终点。 */
export interface SwitchGeometry {
  innerWidth: number
}

export type SwitchRectReader = (id: string, done: (rect: SwitchRect | null) => void) => void
export type SwitchGeometryCommit = (geometry: SwitchGeometry | null, animate: boolean) => void

export interface SwitchMeasureController {
  /** 发起一次测量；新请求取代表次并让旧回调失效，返回本次几何或 null。 */
  update: (animation?: boolean) => Promise<SwitchGeometry | null>
  /** 取消在途请求，保留已提交的几何，避免打断正在进行的滑动。 */
  cancel: () => void
  /** 卸载保护：取消请求并让后续晚到回调与 update 都不再提交。 */
  dispose: () => void
}

/** 隐藏、未布局、NaN 或零尺寸一律视为无效，不产生 NaN 位移。 */
export function isValidSwitchRect(rect: SwitchRect | null | undefined): rect is SwitchRect {
  return (
    !!rect &&
    Number.isFinite(rect.left) &&
    Number.isFinite(rect.top) &&
    Number.isFinite(rect.width) &&
    Number.isFinite(rect.height) &&
    rect.width > 0 &&
    rect.height > 0
  )
}

/**
 * 操作块的横向位移：基准位置在 left = padding，激活态终点为
 * innerWidth - actionSize - padding，因此位移 = innerWidth - actionSize - 2 * padding。
 * 非有限值或负值归零，保证滑块不会越过内层左边缘。
 */
export function resolveActionOffset(input: { innerWidth: number; actionSize: number; padding: number }): number {
  const offset = input.innerWidth - input.actionSize - input.padding * 2
  return Number.isFinite(offset) && offset > 0 ? roundSwitchPx(offset) : 0
}

/** 内层最小宽度，对应旧 `calc(1.8em + padding * 2)`，em 以开关尺寸为基准。 */
export function resolveInnerMinWidth(sizePx: number, padding: number): number {
  const minWidth = sizePx * 1.8 + padding * 2
  return Number.isFinite(minWidth) && minWidth > 0 ? roundSwitchPx(minWidth) : 0
}

interface SwitchQueryNode {
  boundingClientRect: () => SwitchQuery
}
interface SwitchQuery {
  in: (scope: unknown) => SwitchQuery
  select: (selector: string) => SwitchQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface SwitchQueryHost {
  createSelectorQuery?: () => SwitchQuery
}
declare const uni: SwitchQueryHost

function toRect(value: unknown): SwitchRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  return {
    left: Number(source.left),
    top: Number(source.top),
    width: Number(source.width),
    height: Number(source.height)
  }
}

/**
 * 使用公开 createSelectorQuery 查询本组件实例内层节点。
 * 查询不可用、同步异常或返回结构不符时都回调 null，由控制器走失败路径。
 */
export function readSwitchInnerRect(scope: unknown, id: string, done: (rect: SwitchRect | null) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(scope)
    query.select('#' + id).boundingClientRect()
    query.exec((rects) => {
      if (!Array.isArray(rects) || rects.length < 1) {
        done(null)
        return
      }
      done(toRect(rects[0]))
    })
  } catch {
    done(null)
  }
}

/**
 * 请求 generation 控制器：超时、取消与卸载都只让最新请求提交。
 * 首次成功放置不带动画；测量失败或隐藏后恢复也按首次处理，避免从旧坐标滑入。
 */
export function createSwitchMeasure(read: SwitchRectReader, commit: SwitchGeometryCommit, id: string, timeout = 500): SwitchMeasureController {
  let cancelRequest: (() => void) | undefined
  let placed = false
  let disposed = false
  let generation = 0

  function update(animation = true): Promise<SwitchGeometry | null> {
    cancelRequest?.()
    cancelRequest = undefined
    if (disposed) return Promise.resolve(null)
    generation++
    const ticket = generation
    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), timeout)
      const abort = () => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolve(null)
      }
      cancelRequest = abort
      function finish(rect: SwitchRect | null) {
        if (finished || disposed || ticket !== generation) return
        finished = true
        clearTimeout(timer)
        cancelRequest = undefined
        const geometry = isValidSwitchRect(rect) ? { innerWidth: rect.width } : null
        commit(geometry, placed && animation && geometry !== null)
        placed = geometry !== null
        resolve(geometry)
      }
      try {
        read(id, finish)
      } catch {
        finish(null)
      }
    })
  }

  function cancel() {
    cancelRequest?.()
    cancelRequest = undefined
    generation++
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancelRequest?.()
    cancelRequest = undefined
    generation++
    placed = false
  }

  return { update, cancel, dispose }
}

import { inject, onBeforeUnmount, provide, type InjectionKey } from 'vue'
import { readSwipeTouch, type SwipeTouchEvent, type SwipeTouchPoint } from '../wd-swipe-action/gesture'

// 小程序冒泡时可能产生不同事件对象，也可能没有 stopPropagation。
const cancelParentSwipe: InjectionKey<() => void> = Symbol('wot-tabs-panel-swipe')

export function usePanelSwipe(enabled: () => boolean, selectAdjacent: (delta: number) => Promise<void>) {
  const cancelAncestors = inject(cancelParentSwipe, () => undefined)
  provide(cancelParentSwipe, () => {
    cancel()
    cancelAncestors()
  })
  let origin: SwipeTouchPoint | null = null
  let horizontal = false
  let dx = 0

  function cancel() {
    origin = null
    horizontal = false
    dx = 0
  }
  function start(event: SwipeTouchEvent) {
    cancel()
    if (!enabled() || event.touches?.length !== 1) return
    const point = readSwipeTouch(event)
    if (!point) return
    origin = { clientX: point.clientX, clientY: point.clientY }
  }
  function move(event: SwipeTouchEvent) {
    if (!origin) return
    if (!enabled() || event.touches?.length !== 1) return cancel()
    const point = readSwipeTouch(event)
    if (!point) return cancel()
    dx = point.clientX - origin.clientX
    const dy = point.clientY - origin.clientY
    if (!horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return
      if (Math.abs(dy) >= Math.abs(dx)) return cancel()
      horizontal = true
      cancelAncestors()
    }
    event.stopPropagation?.()
  }
  function end(event: SwipeTouchEvent) {
    if (!origin) return
    const point = readSwipeTouch(event, true)
    const distance = point ? point.clientX - origin.clientX : dx
    const select = enabled() && !event.touches?.length && horizontal && Math.abs(distance) >= 50
    cancel()
    if (select) void selectAdjacent(distance < 0 ? 1 : -1)
  }
  onBeforeUnmount(cancel)
  return { start, move, end, cancel, cancelAncestors }
}

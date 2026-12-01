import { nextTick, ref } from 'vue'
import { readTabsRects, type IndicatorLayout } from './indicator'

/** 绑定值是滚动命令。动画可能中断，末项的居中目标也可能超过实际滚动范围。 */
export function useNavScroll(scope: unknown) {
  const scrollLeft = ref(0)
  const scrollAnimated = ref(false)
  let placement: { id: string; target: number } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let suspended = false

  function reset(pause = false) {
    clearTimeout(timer)
    placement = null
    suspended = pause
  }

  function position(id: string, scroll: NonNullable<IndicatorLayout['scroll']>, animate: boolean) {
    const { current, target } = scroll
    if (suspended || (placement?.id === id && Math.abs(placement.target - target) < 0.5)) return
    reset()
    const request = { id, target }
    placement = request

    function write(actual: number, destination: number, smooth: boolean) {
      if (Math.abs(actual - destination) >= 1 && (Math.abs(scrollLeft.value - destination) < 0.5 || (!smooth && scrollAnimated.value))) {
        // 先无动画同步真实位置，待视图接收后再下发相同目标。
        scrollAnimated.value = false
        scrollLeft.value = actual
        nextTick(() => {
          if (placement !== request) return
          scrollAnimated.value = smooth
          scrollLeft.value = destination
        })
      } else {
        scrollAnimated.value = smooth
        scrollLeft.value = destination
      }
    }
    write(current, target, animate)
    if (!animate) return

    // 留出平滑滚动时间，只复核本次命令一次。后台刷新和手动浏览不会持续拉回视口。
    timer = setTimeout(() => {
      if (placement !== request) return
      readTabsRects(scope, ['.wd-tabs__nav', '.wd-tabs__scroller'], ([nav, viewport]) => {
        if (placement !== request || !nav || !viewport || !(nav.width > 0 && viewport.width > 0)) return
        const actual = Math.max(0, viewport.left - nav.left)
        const destination = Math.min(target, Math.max(0, nav.width - viewport.width))
        if (Number.isFinite(actual) && Number.isFinite(destination) && Math.abs(actual - destination) >= 1) write(actual, destination, false)
      })
    }, 450)
  }
  return { scrollLeft, scrollAnimated, reset, position }
}

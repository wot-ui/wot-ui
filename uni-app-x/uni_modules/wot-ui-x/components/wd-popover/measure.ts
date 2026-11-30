/** 组件作用域公开查询；超时/失败不伪造零矩形。 */
export interface FloatingRect {
  width: number
  height: number
  top: number
  left: number
  bottom: number
  right: number
}
/** 每个组件持有独立查询集合；取消会结算 promise 并清除超时计时器。 */
export function createFloatingMeasure(scope: unknown) {
  const cancellations = new Set<() => void>()
  let disposed = false
  function cancel() {
    for (const abort of [...cancellations]) abort()
  }
  function read(selector: string): Promise<FloatingRect | null> {
    if (disposed) return Promise.resolve(null)
    return new Promise((resolve) => {
      let finished = false
      const abort = () => finish(null)
      const timer = setTimeout(abort, 500)
      cancellations.add(abort)
      function finish(value: FloatingRect | null) {
        if (finished) return
        finished = true
        clearTimeout(timer)
        cancellations.delete(abort)
        resolve(value && [value.width, value.height, value.top, value.left, value.bottom, value.right].every(Number.isFinite) ? value : null)
      }
      try {
        if (typeof uni === 'undefined' || !uni.createSelectorQuery) return finish(null)
        uni
          .createSelectorQuery()
          .in(scope)
          .select(selector)
          .boundingClientRect((value) => finish(value as FloatingRect))
          .exec()
      } catch {
        finish(null)
      }
    })
  }
  return {
    read,
    cancel,
    dispose() {
      disposed = true
      cancel()
    }
  }
}
let nextId = 0
export function createFloatingId(prefix: string) {
  return `${prefix}-${++nextId}`
}

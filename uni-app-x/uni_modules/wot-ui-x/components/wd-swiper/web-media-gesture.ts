import { onBeforeUnmount, onMounted } from 'vue'

/** Web 原生 swiper 在手势结束时才更新 current，拖动期间通过公开 DOM 几何补齐媒体。 */
export function useWebMediaGesture(
  root: () => Element | undefined,
  enabled: () => boolean,
  vertical: () => boolean,
  visibleCount: () => number,
  prepare: (start: number, end: number) => void
) {
  let track: Element | null = null
  let active = false

  function update() {
    if (!active || !enabled() || !track) return
    const item = track.querySelector('.wd-swiper__item')
    if (!item) return
    const viewport = track.getBoundingClientRect()
    const first = item.getBoundingClientRect()
    const unit = vertical() ? first.height : first.width
    if (!Number.isFinite(unit) || unit <= 0) return
    const start = vertical() ? (viewport.top - first.top) / unit : (viewport.left - first.left) / unit
    const extent = vertical() ? viewport.height : viewport.width
    const count = Number.isFinite(visibleCount()) ? Math.max(1, Math.round(visibleCount())) : 1
    // 第 0 项可能被循环轨道摆到前后任意一轮；媒体窗口会把负下标和跨轮位置映射回原索引。
    prepare(Math.floor(start), Math.ceil(start + extent / unit - count))
  }

  function start(event: Event) {
    if ('touches' in event && (event as TouchEvent).touches.length !== 1) return
    active = true
    update()
  }

  function move(event: Event) {
    if ('touches' in event) {
      // 原生触摸处理会停止冒泡；捕获阶段订阅，微任务中读取本次原生处理后的几何。
      if ((event as TouchEvent).touches.length === 1) void Promise.resolve().then(update)
      return
    }
    update()
  }

  function end(event: Event) {
    if (event.type === 'touchend' && (event as TouchEvent).touches.length > 0) return
    active = false
  }

  onMounted(() => {
    track = root()?.querySelector('.wd-swiper__track') ?? null
    if (!track) return
    track.addEventListener('mousedown', start, { passive: true, capture: true })
    track.addEventListener('touchstart', start, { passive: true, capture: true })
    track.addEventListener('touchmove', move, { passive: true, capture: true })
    track.addEventListener('touchend', end, { passive: true, capture: true })
    track.addEventListener('touchcancel', end, { passive: true, capture: true })
    document.addEventListener('mousemove', move, { passive: true })
    document.addEventListener('mouseup', end, { passive: true })
    window.addEventListener('blur', end)
  })

  onBeforeUnmount(() => {
    active = false
    track?.removeEventListener('mousedown', start, true)
    track?.removeEventListener('touchstart', start, true)
    track?.removeEventListener('touchmove', move, true)
    track?.removeEventListener('touchend', end, true)
    track?.removeEventListener('touchcancel', end, true)
    document.removeEventListener('mousemove', move)
    document.removeEventListener('mouseup', end)
    window.removeEventListener('blur', end)
    track = null
  })
}

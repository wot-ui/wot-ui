import { computed, ref, shallowRef, watch, onBeforeUnmount, nextTick, type Ref } from 'vue'
import { normalizeCurrent } from './track-layout'
export interface TrackProps {
  total: number
  multiple: number
  current: number
  vertical: boolean
  loop: boolean
  width: number
  height: number
  before: number
  after: number
  duration: number
  autoplay: boolean
  interval: number
  easing: string
  active: boolean
  // #ifdef APP-HARMONY
  /** 固定单项、无边距图库使用；布局模式在实例创建时确定。 */
  relativeLayout?: boolean
  // #endif
}
export interface TrackDetail {
  current: number
  source: string
}
export interface TrackTouch {
  touches: ArrayLike<{ identifier: number; clientX: number; clientY: number }>
  preventDefault: () => void
  stopPropagation: () => void
}
export function useSwiperTrack(props: TrackProps, notify: (type: 'change' | 'animationfinish', detail: TrackDetail) => void) {
  function emit(type: string, detail: any) {
    if (type === 'change' || type === 'animationfinish') notify(type, detail)
  }
  const viewport = ref(0),
    position = ref(0)
  const mediaRange = shallowRef<readonly [number, number]>()
  // #ifdef APP-HARMONY
  const relativeLayout = props.relativeLayout === true && props.multiple === 1 && props.before === 0 && props.after === 0
  // #endif
  const count = computed(() => Math.max(1, Math.round(props.multiple)))
  const axis = computed(() => (props.vertical ? props.height : props.width))
  const unit = computed(() => Math.max(1, (axis.value - props.before - props.after) / count.value))
  const bucket = computed(() => Math.floor(viewport.value + (count.value - 1) / 2 + props.total / 2))
  const placements = computed(() =>
    Array.from({ length: props.total }, (_, id) =>
      props.loop && props.total > count.value ? id + Math.floor((bucket.value - id) / props.total) * props.total : id
    )
  )
  // 条件编译标记须独立成行，避免格式化将结束标记合并到三元冒号后。
  // prettier-ignore
  const laneTransform = computed(
    () =>
      // #ifdef APP-HARMONY
      relativeLayout ? `${props.vertical ? 'translateY' : 'translateX'}(${-(viewport.value + props.total) * 100}%)` :
      // #endif
      `${props.vertical ? 'translateY' : 'translateX'}(${props.before - (viewport.value + props.total) * unit.value}px)`
  )
  const laneStyle = computed(
    () => `position:absolute;overflow:visible;left:0px;top:0px;width:${props.width}px;height:${props.height}px;transform:${laneTransform.value};`
  )
  const itemStyles = new Map<number, Ref<string>>()
  // #ifdef APP-HARMONY
  function resolveItemStyle(index: number) {
    const placement = props.loop && props.total > count.value ? index + Math.floor((bucket.value - index) / props.total) * props.total : index
    if (relativeLayout) {
      const offset = (placement + props.total) * 100
      return `position:absolute;left:${props.vertical ? '0px' : offset + '%'};top:${
        props.vertical ? offset + '%' : '0px'
      };width:100%;height:100%;display:flex;flex-direction:row;`
    }
    const pos = (placement + props.total) * unit.value
    return `position:absolute;left:${props.vertical ? 0 : pos}px;top:${props.vertical ? pos : 0}px;width:${
      props.vertical ? props.width : unit.value
    }px;height:${props.vertical ? unit.value : props.height}px;display:flex;flex-direction:row;`
  }
  // #endif
  function itemStyle(index: number) {
    if (index < 0 || index >= props.total) return ''
    let style = itemStyles.get(index)
    if (!style) {
      // #ifdef APP-HARMONY
      style = ref(resolveItemStyle(index))
      // #endif
      // #ifndef APP-HARMONY
      // A bucket change relocates only an off-screen item; unchanged positions do not invalidate their styles.
      const placement = computed(() =>
        props.loop && props.total > count.value ? index + Math.floor((bucket.value - index) / props.total) * props.total : index
      )
      style = computed(() => {
        const pos = (placement.value + props.total) * unit.value
        return `position:absolute;left:${props.vertical ? 0 : pos}px;top:${props.vertical ? pos : 0}px;width:${
          props.vertical ? props.width : unit.value
        }px;height:${props.vertical ? unit.value : props.height}px;display:flex;flex-direction:row;`
      })
      // #endif
      itemStyles.set(index, style)
    }
    return style.value
  }

  // #ifdef APP-HARMONY
  // 鸿蒙只更新跨越循环边界的项目，避免每个项目各持有两层计算属性。
  watch(
    () =>
      [
        bucket.value,
        props.total,
        count.value,
        props.loop,
        relativeLayout ? 0 : unit.value,
        props.vertical,
        relativeLayout ? 0 : props.width,
        relativeLayout ? 0 : props.height
      ] as const,
    (next, previous) => {
      const [nextBucket, total, multiple, loop] = next
      const previousBucket = previous[0]
      const sameGeometry = next.slice(1).every((value, index) => value === previous[index + 1])
      const update = (index: number) => {
        const style = itemStyles.get(index)
        if (style) style.value = resolveItemStyle(index)
      }
      if (sameGeometry) {
        if (!loop || total <= multiple || nextBucket === previousBucket) return
        if (Math.abs(nextBucket - previousBucket) < total) {
          const indexAt = (value: number) => ((value % total) + total) % total
          if (nextBucket > previousBucket) for (let value = previousBucket + 1; value <= nextBucket; value++) update(indexAt(value))
          else for (let value = previousBucket; value > nextBucket; value--) update(indexAt(value))
          return
        }
      }
      for (const index of itemStyles.keys()) update(index)
    },
    { flush: 'sync' }
  )
  // #endif

  let version = 0,
    frame: number | undefined,
    disposed = false,
    timer: ReturnType<typeof setTimeout> | undefined,
    tracking = false,
    dragged = false,
    startAxis = 0,
    startCross = 0,
    startViewport = 0,
    startCurrent = 0,
    lastDelta = 0,
    startTime = 0,
    touchId = -1,
    activeSource = ''
  function cancel() {
    version++
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
  function clearTimer() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
  }
  function schedule() {
    clearTimer()
    if (disposed || !props.active || tracking || !props.autoplay || props.total <= count.value) return
    timer = setTimeout(
      () => move(!props.loop && position.value >= props.total - count.value ? 0 : position.value + 1, 'autoplay'),
      Math.max(16, props.interval)
    )
  }
  function ease(t: number) {
    if (props.easing === 'linear') return t
    if (props.easing === 'easeInCubic') return t * t * t
    if (props.easing === 'easeInOutCubic') return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    return 1 - Math.pow(1 - t, 3)
  }
  function targetPosition(target: number) {
    if (!props.loop || props.total <= count.value) return target
    return target + Math.round((viewport.value - target) / props.total) * props.total
  }
  function move(value: number, source: string) {
    cancel()
    clearTimer()
    activeSource = source
    const token = version,
      target = normalizeCurrent(value, props.total, count.value, props.loop),
      to = targetPosition(target),
      from = viewport.value,
      changed = position.value !== target
    // 动画先准备途经媒体，再开始移动；中断时以实际视口作为下一段起点。
    mediaRange.value = props.active && props.duration > 0 ? [Math.min(from, to), Math.max(from, to)] : undefined
    position.value = target
    if (changed) emit('change', { current: target, source })
    if (!props.active) {
      viewport.value = target
      return
    }
    const done = () => {
      if (disposed || token !== version) return
      frame = undefined
      viewport.value = target
      emit('animationfinish', { current: target, source })
      schedule()
    }
    if (props.duration <= 0 || to === from) {
      viewport.value = to
      nextTick(done)
      return
    }
    let started: number | undefined
    const step = (time: number) => {
      if (disposed || token !== version) return
      if (started === undefined) started = time
      const t = Math.min(1, Math.max(0, (time - started) / props.duration))
      viewport.value = from + (to - from) * ease(t)
      if (t < 1) frame = requestAnimationFrame(step)
      else
        nextTick(() => {
          if (!disposed && token === version) frame = requestAnimationFrame(() => done())
        })
    }
    frame = requestAnimationFrame(step)
  }
  function resumeInterrupted() {
    if (viewport.value !== position.value) move(position.value, activeSource)
    else schedule()
  }
  function point(e: TrackTouch) {
    const list = e.touches
    for (let i = 0; i < list.length; i++) if (list[i].identifier === touchId) return list[i]
    return null
  }
  function touchStart(e: TrackTouch) {
    emit('touchtrace', { type: 'start', count: e.touches.length })
    if (e.touches.length !== 1) {
      if (tracking) touchCancel()
      return
    }
    if (!props.active || props.total <= count.value) return
    clearTimer()
    cancel()
    tracking = true
    dragged = false
    touchId = e.touches[0].identifier
    const p = e.touches[0]
    startAxis = props.vertical ? p.clientY : p.clientX
    startCross = props.vertical ? p.clientX : p.clientY
    mediaRange.value = [viewport.value - 1, viewport.value + 1]
    startViewport = viewport.value
    startCurrent = Math.round(viewport.value)
    lastDelta = 0
    startTime = Date.now()
  }
  function touchMove(e: TrackTouch) {
    if (!tracking) return
    if (e.touches.length !== 1) {
      touchCancel()
      return
    }
    const p = point(e)
    if (!p) return
    const delta = (props.vertical ? p.clientY : p.clientX) - startAxis,
      cross = (props.vertical ? p.clientX : p.clientY) - startCross
    if (!dragged) {
      if (Math.abs(cross) > 6 && Math.abs(cross) > Math.abs(delta)) {
        tracking = false
        resumeInterrupted()
        return
      }
      if (Math.abs(delta) < 6) return
      dragged = true
    }
    e.preventDefault()
    e.stopPropagation()
    lastDelta = delta
    let next = startViewport + Math.max(-1, Math.min(1, -delta / unit.value))
    if (!props.loop) {
      const max = Math.max(0, props.total - count.value)
      if (next < 0) next *= 0.25
      else if (next > max) next = max + (next - max) * 0.25
    }
    viewport.value = next
    emit('touchtrace', { type: 'move', viewport: next, delta })
  }
  function touchEnd(e: TrackTouch) {
    if (!tracking || point(e) !== null) return
    tracking = false
    if (!dragged) {
      resumeInterrupted()
      return
    }
    e.preventDefault()
    e.stopPropagation()
    const elapsed = Math.max(1, Date.now() - startTime),
      advance = Math.abs(lastDelta) > unit.value * 0.25 || (Math.abs(lastDelta) > 8 && Math.abs(lastDelta) / elapsed > 0.3),
      target = startCurrent + (advance ? (lastDelta < 0 ? 1 : -1) : 0)
    emit('touchtrace', { type: 'end', target, delta: lastDelta })
    move(target, 'touch')
  }
  function touchCancel() {
    if (!tracking) return
    tracking = false
    emit('touchtrace', { type: 'cancel' })
    move(startCurrent, 'touch')
  }
  watch(
    () => props.current,
    (value) => {
      const next = normalizeCurrent(value, props.total, count.value, props.loop)
      if (next !== position.value) move(next, '')
      else if (value !== next) emit('change', { current: next, source: '' })
    }
  )
  watch(
    () => [props.total, props.multiple, props.loop, props.vertical, props.width, props.height, props.before, props.after],
    () => {
      for (const index of itemStyles.keys()) if (index >= props.total) itemStyles.delete(index)
      cancel()
      tracking = false
      position.value = normalizeCurrent(props.current, props.total, count.value, props.loop)
      viewport.value = position.value
      mediaRange.value = undefined
      if (props.current !== position.value) {
        const ticket = version,
          target = position.value
        void nextTick(() => {
          if (!disposed && ticket === version && props.current !== target) emit('change', { current: target, source: '' })
        })
      }
      schedule()
    },
    { immediate: true }
  )
  watch(() => [props.autoplay, props.interval], schedule)
  watch(
    () => props.active,
    (active) => {
      if (active) schedule()
      else {
        tracking = false
        cancel()
        clearTimer()
        viewport.value = position.value
      }
    }
  )
  onBeforeUnmount(() => {
    itemStyles.clear()
    disposed = true
    mediaRange.value = undefined
    tracking = false
    cancel()
    clearTimer()
  })
  return {
    mediaRange,
    laneStyle,
    laneTransform,
    itemStyle,
    touchStart,
    touchMove,
    touchEnd,
    touchCancel,
    move,
    read: () => ({ viewport: viewport.value, current: position.value, placements: placements.value.slice(), moving: frame !== undefined, tracking })
  }
}

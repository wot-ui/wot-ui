import { computed, ref, type ComputedRef } from 'vue'

/**
 * CountDown / CountTo 共用的倒计时内核。
 *
 * 旧版 `composables/useCountDown.ts` + `useRaf` 依赖 requestAnimationFrame 与旧 src 运行时，
 * x 版把纯计时逻辑放在组件自有目录：统一使用 setTimeout 驱动，H5 不再走 rAF。
 * 组件负责生命周期（`onBeforeUnmount` 调用 `stop()`），内核只暴露可取消的循环。
 */

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** 刷新间隔：旧版非 H5 端为 1000 / 30，这里取整数毫秒，避免小数定时器与不可控的触发时刻。 */
export const COUNTDOWN_TICK_INTERVAL = 33

/** 倒计时当前值；字段与旧版 CurrentTime 一致。 */
export type CountdownCurrent = {
  days: number
  hours: number
  total: number
  minutes: number
  seconds: number
  milliseconds: number
}

export type CountdownTimerOptions = {
  /** 倒计时总时长（毫秒）。非有限数、0 与负数都按 0 处理，避免 NaN/Infinity 进入格式化。 */
  time: number
  /** 是否毫秒级刷新；false 时只在跨秒或剩余为 0 时通知。创建后固定，与旧版一致。 */
  millisecond?: boolean
  /** 当前时间来源，默认 Date.now；仅用于测试注入可控时钟。 */
  now?: () => number
  onChange?: (current: CountdownCurrent) => void
  onFinish?: () => void
}

export type CountdownTimer = {
  /** 当前剩余时间结构，随计时更新。 */
  current: ComputedRef<CountdownCurrent>
  /** 开始或继续倒计时；计时中重复调用不会建立第二个循环。 */
  start: () => void
  /** 暂停并取消挂起的定时器，保留当前剩余时间。 */
  pause: () => void
  /** 取消旧循环并把剩余时间重设为 totalTime（缺省为创建时的时间）。 */
  reset: (totalTime?: number) => void
  /** 卸载清理：取消定时器并让后续 start/reset 不再生效。 */
  stop: () => void
  isCounting: () => boolean
}

/** 归一化倒计时时长：只接受有限正数，其余按 0；取整毫秒，避免小数毫秒参与格式化。 */
export function normalizeCountdownTime(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

/** 把剩余毫秒拆成天/时/分/秒/毫秒；`total` 保留原始剩余值，供 CountTo 计算进度。 */
export function parseCountdownTime(time: number): CountdownCurrent {
  const total = Math.max(0, Math.floor(time))
  const days = Math.floor(total / DAY)
  const hours = Math.floor((total % DAY) / HOUR)
  const minutes = Math.floor((total % HOUR) / MINUTE)
  const seconds = Math.floor((total % MINUTE) / SECOND)
  const milliseconds = Math.floor(total % SECOND)

  return { days, hours, total, minutes, seconds, milliseconds }
}

function isSameSecond(left: number, right: number): boolean {
  return Math.floor(left / SECOND) === Math.floor(right / SECOND)
}

/**
 * 创建可重复 start/pause/reset 的倒计时内核。
 *
 * 行为约定：
 * - `start()` 在计时中直接返回，重复调用不会产生第二个定时器；
 * - 暂停保留剩余时间，再次 `start()` 以 `now + 剩余` 继续，不会补算暂停期间的时间；
 * - `reset()` 先取消旧循环再写回时长，旧回调不会晚到；
 * - 剩余为 0 时 `finish` 至多触发一次；`reset()` 视为新的一轮，重新允许触发。
 */
export function createCountdownTimer(options: CountdownTimerOptions): CountdownTimer {
  const now = options.now ?? (() => Date.now())
  const millisecond = !!options.millisecond
  const initialTime = normalizeCountdownTime(options.time)

  let endTime = 0
  let counting = false
  let finished = false
  let stopped = false
  let generation = 0
  let handle: ReturnType<typeof setTimeout> | null = null

  const remain = ref(initialTime)
  const current = computed(() => parseCountdownTime(remain.value))

  function clear() {
    if (handle === null) return
    clearTimeout(handle)
    handle = null
  }

  function schedule() {
    if (stopped) return
    clear()
    const ticket = generation
    // 保留原 33ms 采样网格，只跳过确定不会跨秒的空 tick。
    // 毫秒模式（CountTo 共用）仍逐帧采样；终点按 <= 0 而不是跨入负秒处理。
    let delay = COUNTDOWN_TICK_INTERVAL
    if (!millisecond) {
      const remaining = Math.max(Math.floor(endTime - now()), 0)
      const second = Math.floor(remain.value / SECOND)
      const untilChange = second > 0 ? remaining - second * SECOND + 1 : remaining
      delay = Math.max(1, Math.ceil(untilChange / COUNTDOWN_TICK_INTERVAL)) * COUNTDOWN_TICK_INTERVAL
    }
    handle = setTimeout(() => {
      if (ticket === generation) tick()
    }, delay)
  }

  function update(value: number) {
    const ticket = generation
    remain.value = value
    // 先结束当前轮，防止 change(0) 内重复 start；回调可能 reset/start 或卸载。
    if (value === 0) {
      finished = true
      counting = false
      clear()
    }
    if (options.onChange) options.onChange(current.value)
    if (value === 0 && ticket === generation && !stopped && options.onFinish) options.onFinish()
  }

  function tick() {
    handle = null
    // 卸载、暂停或重设后仍在队列里的过期回调直接丢弃。
    if (stopped || !counting) return
    const ticket = generation
    const remainTime = Math.max(Math.floor(endTime - now()), 0)
    if (millisecond) {
      // 毫秒模式按实际剩余值更新，与旧版 microTick 一致。
      update(remainTime)
    } else if (remainTime === 0 || !isSameSecond(remainTime, remain.value)) {
      // 非毫秒模式只在跨秒或结束时更新，避免每秒内多次触发 change。
      update(remainTime)
    }
    if (counting && ticket === generation) schedule()
  }

  function start() {
    if (stopped || counting) return
    if (remain.value <= 0) {
      // 0/负数时长或本轮已结束：不建立空循环；仅在尚未结束时补一次 change + finish。
      if (!finished) update(0)
      return
    }
    finished = false
    endTime = now() + remain.value
    counting = true
    schedule()
  }

  function pause() {
    generation++
    counting = false
    clear()
  }

  function reset(totalTime?: number) {
    if (stopped) return
    pause()
    remain.value = normalizeCountdownTime(totalTime === undefined ? initialTime : totalTime)
    finished = false
  }

  function stop() {
    generation++
    stopped = true
    counting = false
    clear()
  }

  return {
    current,
    start,
    pause,
    reset,
    stop,
    isCounting: () => counting
  }
}

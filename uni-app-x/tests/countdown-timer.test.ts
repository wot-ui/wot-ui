import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  COUNTDOWN_TICK_INTERVAL,
  createCountdownTimer,
  normalizeCountdownTime,
  parseCountdownTime
} from '../uni_modules/wot-ui-x/components/wd-count-down/countdown-timer'
import { parseCountDownFormat } from '../uni_modules/wot-ui-x/components/wd-count-down/format'

/**
 * 共用计时内核的契约测试：只验证逻辑与取消语义，使用 vitest fake timer（同时伪造 Date.now）。
 * 这不是 Vapor、原生定时器或平台刷新率的验证。
 */
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const tick = (ms = COUNTDOWN_TICK_INTERVAL) => vi.advanceTimersByTime(ms)

describe('countdown-timer 计时内核', () => {
  it('归一化时长：只接受有限正数，其余按 0，不做 NaN/Infinity 运算', () => {
    expect(normalizeCountdownTime(1500)).toBe(1500)
    expect(normalizeCountdownTime(1500.9)).toBe(1500)
    expect(normalizeCountdownTime(0)).toBe(0)
    expect(normalizeCountdownTime(-1)).toBe(0)
    expect(normalizeCountdownTime(Number.NaN)).toBe(0)
    expect(normalizeCountdownTime(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('拆分剩余时间：天/时/分/秒/毫秒与 total 一致', () => {
    expect(parseCountdownTime(30 * 60 * 60 * 1000)).toEqual({
      days: 1,
      hours: 6,
      total: 108000000,
      minutes: 0,
      seconds: 0,
      milliseconds: 0
    })
    expect(parseCountdownTime(90061001)).toEqual({
      days: 1,
      hours: 1,
      total: 90061001,
      minutes: 1,
      seconds: 1,
      milliseconds: 1
    })
    expect(parseCountdownTime(-10).total).toBe(0)
  })

  it('格式化高位省略时累计到低位，毫秒支持 S/SS/SSS', () => {
    const halfHour = parseCountdownTime(30 * 60 * 60 * 1000)
    expect(parseCountDownFormat('HH:mm:ss', halfHour)).toBe('30:00:00')
    expect(parseCountDownFormat('DD 天 HH 时 mm 分 ss 秒', parseCountdownTime(86400000))).toBe('01 天 00 时 00 分 00 秒')
    expect(parseCountDownFormat('mm:ss', parseCountdownTime(60000))).toBe('01:00')
    expect(parseCountDownFormat('ss:SSS', parseCountdownTime(1500))).toBe('01:500')
    expect(parseCountDownFormat('ss:SS', parseCountdownTime(1500))).toBe('01:50')
    expect(parseCountDownFormat('ss:S', parseCountdownTime(1500))).toBe('01:5')
  })

  it('重复 start 不建立第二个循环，change 只按内核节奏触发', () => {
    const changes: number[] = []
    const timer = createCountdownTimer({ time: 1000, onChange: (current) => changes.push(current.total) })

    timer.start()
    timer.start()
    timer.start()
    expect(timer.isCounting()).toBe(true)
    expect(vi.getTimerCount()).toBe(1)

    tick()
    expect(changes).toEqual([967])
    expect(vi.getTimerCount()).toBe(1)
  })

  it('暂停后不再回调，再次 start 从剩余时间继续且不补算暂停时长', () => {
    const changes: number[] = []
    const timer = createCountdownTimer({ time: 3000, millisecond: true, onChange: (current) => changes.push(current.total) })

    timer.start()
    tick()
    expect(changes).toEqual([2967])

    timer.pause()
    expect(timer.isCounting()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    tick(1000)
    expect(changes).toEqual([2967])

    timer.start()
    tick()
    expect(changes).toEqual([2967, 2934])
  })

  it('reset 取消旧循环并按新时长重设，finished 重新可触发', () => {
    const changes: number[] = []
    let finishes = 0
    const timer = createCountdownTimer({
      time: 1000,
      millisecond: true,
      onChange: (current) => changes.push(current.total),
      onFinish: () => finishes++
    })

    timer.start()
    tick()
    timer.reset(500)
    expect(timer.current.value.total).toBe(500)
    expect(vi.getTimerCount()).toBe(0)

    tick()
    expect(changes).toEqual([967])

    timer.start()
    tick()
    expect(changes).toEqual([967, 467])
    tick(1000)
    expect(finishes).toBe(1)
  })

  it('同一轮 finish 只触发一次，reset 后开启新的一轮', () => {
    let finishes = 0
    const timer = createCountdownTimer({ time: 100, onFinish: () => finishes++ })

    timer.start()
    tick(500)
    expect(finishes).toBe(1)
    expect(timer.current.value.total).toBe(0)
    expect(vi.getTimerCount()).toBe(0)

    // 结束后再次 start 不产生空循环，也不会重复 finish。
    timer.start()
    tick(500)
    expect(finishes).toBe(1)
    expect(vi.getTimerCount()).toBe(0)

    timer.reset(100)
    timer.start()
    tick(500)
    expect(finishes).toBe(2)
  })

  it('stop 后旧回调不晚到，start/reset 不再生效', () => {
    const changes: number[] = []
    let finishes = 0
    const timer = createCountdownTimer({
      time: 1000,
      millisecond: true,
      onChange: (current) => changes.push(current.total),
      onFinish: () => finishes++
    })

    timer.start()
    tick()
    timer.stop()
    expect(vi.getTimerCount()).toBe(0)

    tick(5000)
    expect(changes).toEqual([967])
    expect(finishes).toBe(0)

    timer.start()
    timer.reset(1000)
    tick(5000)
    expect(changes).toEqual([967])
    expect(finishes).toBe(0)
  })

  it('0 与负数时长在 start 时立即结束一次，不建立循环', () => {
    const changes: number[] = []
    let finishes = 0
    const timer = createCountdownTimer({
      time: -5,
      onChange: (current) => changes.push(current.total),
      onFinish: () => finishes++
    })

    expect(timer.current.value.total).toBe(0)
    timer.start()
    expect(finishes).toBe(1)
    expect(changes).toEqual([0])
    expect(vi.getTimerCount()).toBe(0)

    timer.start()
    timer.reset(0)
    timer.start()
    // reset 开启新一轮，因此 0 时长会再结束一次；同轮重复 start 不会。
    expect(finishes).toBe(2)
  })

  it('change(0) 内重设并启动新一轮时旧回调不会结束新一轮', () => {
    const onFinish = vi.fn()
    let reset = false
    const timer = createCountdownTimer({
      time: 33,
      millisecond: true,
      onChange: ({ total }) => {
        if (total === 0 && !reset) {
          reset = true
          timer.reset(99)
          timer.start()
        }
      },
      onFinish
    })
    timer.start()
    tick()
    expect(timer.current.value.total).toBe(99)
    expect(timer.isCounting()).toBe(true)
    expect(onFinish).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(1)
    tick(99)
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('change(0) 内重复 start 不递归，stop 后不补发 finish', () => {
    const onFinish = vi.fn()
    const timer = createCountdownTimer({ time: 0, onChange: () => timer.start(), onFinish })
    timer.start()
    expect(onFinish).toHaveBeenCalledTimes(1)
    const stopped = createCountdownTimer({ time: 0, onChange: () => stopped.stop(), onFinish })
    stopped.start()
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('非毫秒模式只在跨秒或结束时更新，毫秒模式逐次更新', async () => {
    let clock = 0
    const macro: number[] = []
    let macroFinishes = 0
    const macroTimer = createCountdownTimer({
      time: 3000,
      now: () => clock,
      onChange: (current) => macro.push(current.total),
      onFinish: () => macroFinishes++
    })

    macroTimer.start()
    clock = 100
    tick()
    expect(macro).toEqual([2900])
    clock = 200
    tick()
    expect(macro).toEqual([2900])
    clock = 1500
    vi.advanceTimersToNextTimer()
    expect(macro).toEqual([2900, 1500])
    clock = 3500
    vi.advanceTimersToNextTimer()
    expect(macro).toEqual([2900, 1500, 0])
    expect(macroFinishes).toBe(1)

    const micro: number[] = []
    const microTimer = createCountdownTimer({ time: 3000, millisecond: true, onChange: (current) => micro.push(current.total) })
    microTimer.start()
    tick()
    tick()
    expect(micro).toEqual([2967, 2934])
    microTimer.stop()
  })

  it('秒级模式 10 秒内只唤醒跨秒 tick，仍与原 33ms 采样网格一致', () => {
    const onChange = vi.fn()
    const clock = vi.fn(() => Date.now())
    const timer = createCountdownTimer({ time: 60000, now: clock, onChange })
    timer.start()
    clock.mockClear()
    tick(10000)
    expect(onChange).toHaveBeenCalledTimes(10)
    expect(onChange.mock.calls.map(([value]) => value.total)).toEqual([59967, 58977, 57987, 56997, 55974, 54984, 53994, 52971, 51981, 50991])
    // 每次有效 tick 与安排下一次调度各读一次时钟，无空转采样。
    expect(clock).toHaveBeenCalledTimes(20)
    timer.stop()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('非整秒时长保留初值至跨秒，截止后仅 finish 一次', () => {
    const onChange = vi.fn()
    const onFinish = vi.fn()
    const timer = createCountdownTimer({ time: 1500, onChange, onFinish })
    timer.start()
    tick(500)
    expect(onChange).not.toHaveBeenCalled()
    tick(28)
    expect(onChange.mock.calls[0][0].total).toBe(972)
    tick(990)
    expect(onChange.mock.calls.at(-1)?.[0].total).toBe(0)
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

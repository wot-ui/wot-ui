import { nextTick } from 'vue'
import { vi } from 'vitest'

/** 逻辑测试同步推进动画时间与定时器，帧回调仍执行组件的真实动画逻辑。 */
export function createAnimationClock() {
  let time = 0
  let sequence = 0
  const frames = new Map<number, FrameRequestCallback>()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = ++sequence
    frames.set(id, callback)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))

  async function flushFrames() {
    await nextTick()
    // 先提交目标样式，再处理下一帧的完成通知；提交阶段不增加动画时间。
    for (let phase = 0; phase < 2; phase++) {
      for (const id of [...frames.keys()]) {
        const callback = frames.get(id)
        if (!callback) continue
        frames.delete(id)
        callback(time)
      }
      await nextTick()
    }
  }

  async function advance(milliseconds: number) {
    await flushFrames()
    const end = time + milliseconds
    while (time < end) {
      const increment = Math.min(16, end - time)
      time += increment
      await vi.advanceTimersByTimeAsync(increment)
      await flushFrames()
    }
    await vi.advanceTimersByTimeAsync(0)
    await flushFrames()
  }

  return { advance }
}

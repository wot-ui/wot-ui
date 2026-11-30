import { nextTick } from 'vue'
import { vi } from 'vitest'

/** 逻辑测试显式模拟原生滚动确认与两次帧回调，不代表真实布局或呈现。 */
export async function acknowledgeCalendarScroll(emit: () => void) {
  const request = globalThis.requestAnimationFrame
  const cancel = globalThis.cancelAnimationFrame
  let id = 0
  const callbacks = new Map<number, FrameRequestCallback>()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callbacks.set(++id, callback)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (frame: number) => callbacks.delete(frame))
  try {
    emit()
    await nextTick()
    for (let frame = 0; frame < 2; frame++) {
      const batch = [...callbacks.values()]
      callbacks.clear()
      batch.forEach((callback) => callback(frame * 16))
      await nextTick()
    }
  } finally {
    vi.stubGlobal('requestAnimationFrame', request)
    vi.stubGlobal('cancelAnimationFrame', cancel)
  }
}

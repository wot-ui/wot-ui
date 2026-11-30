import { describe, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, ref } from 'vue'
import {
  buildOffsets,
  findCalendarIndex,
  resolveCalendarWindow,
  resolveCalendarTransition,
  useCalendarWindow
} from '../uni_modules/wot-ui-x/components/wd-calendar-view/calendar-window'

describe('Calendar 窗口范围与高度守恒', () => {
  const items = Array.from({ length: 120 }, (_, i) => ({ date: i, height: i % 2 ? 380 : 316 }))
  const offsets = buildOffsets(items)
  it('精确边界、首尾和空范围', () => {
    expect(findCalendarIndex(offsets, 316)).toBe(1)
    expect(findCalendarIndex(offsets, -100)).toBe(0)
    expect(findCalendarIndex(offsets, 1e9)).toBe(119)
    expect(resolveCalendarWindow([0], 0, 316)).toEqual({ start: 0, end: 0 })
    expect(resolveCalendarWindow(offsets, 0, 316)).toEqual({ start: 0, end: 3 })
  })
  it.each([196, 316, 600, 1500])('视口 %i 的全部滚动位置无遗漏且高度守恒', (height) => {
    for (let top = 0; top < offsets[120]; top += 47) {
      const { start, end } = resolveCalendarWindow(offsets, top, height)
      expect(offsets[start]).toBeLessThanOrEqual(top)
      expect(offsets[end]).toBeGreaterThanOrEqual(Math.min(top + height, offsets[120]))
      const renderedHeight = items.slice(start, end).reduce((sum, item) => sum + item.height, 0)
      expect(offsets[start] + renderedHeight + offsets[120] - offsets[end]).toBe(offsets[120])
      expect(end - start).toBeLessThanOrEqual(Math.ceil(height / 316) + 5)
    }
  })
})

describe('Calendar 定位过渡的资源与生命周期', () => {
  const items = Array.from({ length: 120 }, (_, i) => ({ date: i, height: 300 }))
  const offsets = buildOffsets(items)
  it.each([196, 316, 600, 1500, 2400])('自定义高度 %i 不因两端同时挂载突破预算', (height) => {
    for (let from = 0; from < offsets[120]; from += 913) {
      for (const to of [0, 18000, 1e9]) {
        const indices = resolveCalendarTransition(offsets, from, to, height)
        if (indices === null) continue
        for (const position of [from, to]) {
          const top = Math.max(0, Math.min(position, offsets[120] - height))
          const visible = items.map((item, index) => index).filter((index) => offsets[index] < top + height && offsets[index + 1] > top)
          expect(indices.length).toBeLessThanOrEqual(visible.length + 4)
          expect(visible.every((index) => indices.includes(index))).toBe(true)
        }
        expect(new Set(indices).size).toBe(indices.length)
      }
    }
  })
  it('超预算、空范围和无效高度不创建过渡窗口', () => {
    expect(resolveCalendarTransition(offsets, 0, 18000, 2400)).toBeNull()
    expect(resolveCalendarTransition([0], 0, 100, 316)).toBeNull()
    expect(resolveCalendarTransition(offsets, 0, 100, 0)).toBeNull()
  })
  it('只在原生到达目标后清理；新定位、范围变化和卸载取消旧帧任务', async () => {
    let sequence = 0
    const callbacks = new Map<number, FrameRequestCallback>()
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.set(++sequence, callback)
      return sequence
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id))
    const frame = () => {
      const batch = [...callbacks]
      callbacks.clear()
      for (const [, callback] of batch) callback(16)
    }
    const scope = effectScope()
    const data = ref(items)
    const window = scope.run(() =>
      useCalendarWindow(
        computed(() => data.value),
        computed(() => true),
        computed(() => 316),
        computed(() => ({ titleHeight: 0, bodyPaddingTop: 0, rowStride: 60 })),
        () => {},
        true
      )
    )!
    try {
      expect(window.prepare(18000, 0)).toBe(true)
      window.update(18000)
      expect(callbacks.size).toBe(0)
      window.observe(18000)
      frame()
      expect(window.transitioning.value).toBe(true)
      frame()
      expect(window.transitioning.value).toBe(false)
      expect(window.prepare(0, 18000)).toBe(true)
      window.observe(0)
      const late = [...callbacks.values()][0]
      expect(window.prepare(30000, 0)).toBe(true)
      late(32)
      expect(callbacks.size).toBe(0)
      expect(window.renderedItems.value.some((item) => item.index === 100)).toBe(true)
      // 模拟原生像素取整造成末尾比元数据多 1.14px；用实际内容范围确认。
      expect(window.prepare(1e9, 0)).toBe(true)
      window.observe(35685.14, 35685.14)
      frame()
      frame()
      expect(window.transitioning.value).toBe(false)
      data.value = items.slice(0, 3)
      await nextTick()
      expect(window.transitioning.value).toBe(false)
      expect(window.prepare(1e9, 1e8)).toBe(false)
      expect(window.renderedItems.value.every((item) => item.index < 3)).toBe(true)
      data.value = items
      await nextTick()
      window.prepare(18000, 0)
      window.observe(18000)
      expect(callbacks.size).toBe(1)
      scope.stop()
      expect(callbacks.size).toBe(0)
    } finally {
      scope.stop()
      vi.unstubAllGlobals()
    }
  })
})

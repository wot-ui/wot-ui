import { describe, expect, it, vi } from 'vitest'
import { handleAnchorMoved, observeAnchorMove } from '../uni_modules/wot-ui-x/components/wd-index-anchor/move-mp'

function nativeMove(id: string | undefined) {
  let flush = () => {}
  const select = vi.fn(() => ({
    fields: vi.fn(() => ({
      exec: (done: (result: Array<{ id?: string }>) => void) => {
        flush = () => done(id === undefined ? [] : [{ id }])
      }
    }))
  }))
  handleAnchorMoved.call({ createSelectorQuery: () => ({ select }) })
  return { select, flush: () => flush() }
}

describe('IndexAnchor 微信原生移动通知', () => {
  it('查询自身锚点，只通知匹配实例', () => {
    const first = vi.fn()
    const second = vi.fn()
    const stopFirst = observeAnchorMove('first', first)
    const stopSecond = observeAnchorMove('second', second)
    try {
      const move = nativeMove('second')
      expect(move.select).toHaveBeenCalledWith('.wd-index-anchor')
      move.flush()
      expect(first).not.toHaveBeenCalled()
      expect(second).toHaveBeenCalledTimes(1)
    } finally {
      stopFirst()
      stopSecond()
    }
  })

  it('卸载后的延迟查询不再触发测量', () => {
    const listener = vi.fn()
    const stop = observeAnchorMove('removed', listener)
    const move = nativeMove('removed')
    stop()
    move.flush()
    expect(listener).not.toHaveBeenCalled()
  })

  it('无查询结果或无对应实例时不通知其他锚点', () => {
    const listener = vi.fn()
    const stop = observeAnchorMove('existing', listener)
    try {
      nativeMove(undefined).flush()
      nativeMove('missing').flush()
      expect(listener).not.toHaveBeenCalled()
    } finally {
      stop()
    }
  })
})

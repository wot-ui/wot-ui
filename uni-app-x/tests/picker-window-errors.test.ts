import { afterEach, describe, expect, it, vi } from 'vitest'
import { readPickerBottomInset, subscribePickerResize } from '../uni_modules/wot-ui-x/components/wd-picker/safe-area'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Picker 窗口能力降级与清理', () => {
  it('旧窗口接口返回有效安全区；不存在或异常的窗口信息回退为零', () => {
    vi.stubGlobal('uni', { getSystemInfoSync: () => ({ safeAreaInsets: { bottom: 34 } }) })
    expect(readPickerBottomInset()).toBe(34)
    vi.stubGlobal('uni', {})
    expect(readPickerBottomInset()).toBe(0)
    vi.stubGlobal('uni', { getWindowInfo: () => undefined })
    expect(readPickerBottomInset()).toBe(0)
    vi.stubGlobal('uni', {
      getWindowInfo: () => {
        throw new Error('window unavailable')
      }
    })
    expect(readPickerBottomInset()).toBe(0)
  })

  it('卸载时以原函数取消订阅，缺失或抛错的宿主清理接口不阻断卸载', () => {
    const handler = vi.fn()
    const onWindowResize = vi.fn()
    const offWindowResize = vi.fn()
    vi.stubGlobal('uni', { onWindowResize, offWindowResize })
    subscribePickerResize(handler)()
    expect(onWindowResize).toHaveBeenCalledWith(handler)
    expect(offWindowResize).toHaveBeenCalledWith(handler)
    vi.stubGlobal('uni', { onWindowResize })
    expect(() => subscribePickerResize(handler)()).not.toThrow()
    vi.stubGlobal('uni', {
      onWindowResize,
      offWindowResize: () => {
        throw new Error('disposed')
      }
    })
    expect(() => subscribePickerResize(handler)()).not.toThrow()
    vi.stubGlobal('uni', {
      onWindowResize: () => {
        throw new Error('unsupported')
      }
    })
    expect(() => subscribePickerResize(handler)()).not.toThrow()
  })
})

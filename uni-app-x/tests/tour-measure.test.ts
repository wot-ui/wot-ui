import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTourMeasure, readTourWindow } from '../uni_modules/wot-ui-x/components/wd-tour/measure'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Tour 内容坐标转换', () => {
  it.each([0, 44])('windowTop=%i 时目标与 fixed 遮罩共用视口坐标', async (windowTop) => {
    const rect = { top: 256, left: 43, width: 292, height: 98 }
    let callback: (value: unknown) => void = () => {}
    const query = {
      select: () => ({
        boundingClientRect: (handler: typeof callback) => {
          callback = handler
          return query
        }
      }),
      exec: () => callback({ ...rect })
    }
    vi.stubGlobal('uni', {
      getWindowInfo: () => ({ windowWidth: 393, windowHeight: 808, windowTop, windowBottom: 0 }),
      createSelectorQuery: () => query
    })
    const measure = createTourMeasure()
    expect(await measure.readRect('#target', undefined)).toEqual({ ...rect, top: 256 + windowTop })
    expect(readTourWindow()?.height).toBe(808 + windowTop)
    measure.dispose()
  })
})

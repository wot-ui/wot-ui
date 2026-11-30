import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectCanvasExportTarget } from '../uni_modules/wot-ui-x/adapters/canvas-export'
const harmony = process.env.WOT_X_TEST_PLATFORM === 'app-harmony'
const fs = { writeFile: vi.fn() }
afterEach(() => {
  vi.unstubAllGlobals()
})
function install(app: unknown, system: unknown = () => ({ uniPlatform: 'app' }), capable = true) {
  const api = { getAppBaseInfo: app, getSystemInfoSync: system, getFileSystemManager: () => (capable ? fs : null), env: { CACHE_PATH: '/cache' } }
  vi.stubGlobal('uni', api)
  return api
}
describe('platform-specific canvas export target detection', () => {
  it('requests only platform and avoids the full query when available', () => {
    const app = vi.fn(() => ({ uniPlatform: 'app' })),
      system = vi.fn()
    install(app, system)
    expect(detectCanvasExportTarget()).toBe('app-file')
    if (harmony) {
      expect(app).toHaveBeenCalledWith({ filter: ['uniPlatform'] })
      expect(system).not.toHaveBeenCalled()
    } else {
      expect(system).toHaveBeenCalledOnce()
      expect(app).toHaveBeenCalledWith()
    }
  })
  it('falls back when the API is unavailable', () => {
    const system = vi.fn(() => ({ uniPlatform: 'app' }))
    install(undefined, system)
    expect(detectCanvasExportTarget()).toBe('app-file')
    expect(system).toHaveBeenCalledOnce()
  })
  it('falls back when the filtered call throws', () => {
    install(() => {
      throw Error('unsupported filter')
    })
    expect(detectCanvasExportTarget()).toBe('app-file')
  })
  it.each([undefined, null, {}, { uniPlatform: '' }, { uniPlatform: 1 }])('falls back for absent or invalid platform %j', (value) => {
    install(() => value)
    expect(detectCanvasExportTarget()).toBe('app-file')
  })
  it('does not turn an unknown explicit platform into an app file', () => {
    const system = vi.fn(() => ({ uniPlatform: 'app' }))
    install(() => ({ uniPlatform: 'unsupported-platform' }), system)
    expect(detectCanvasExportTarget()).toBe(harmony ? 'unsupported' : 'app-file')
    if (harmony) expect(system).not.toHaveBeenCalled()
    else expect(system).toHaveBeenCalledOnce()
  })
  it('still validates file capability on every call', () => {
    const api = install(() => ({ uniPlatform: 'app' }))
    expect(detectCanvasExportTarget()).toBe('app-file')
    api.getFileSystemManager = () => null
    expect(detectCanvasExportTarget()).toBe('unsupported')
  })
  it('retains capability fallback when both APIs fail', () => {
    install(
      () => {
        throw Error('app unavailable')
      },
      () => {
        throw Error('system unavailable')
      }
    )
    expect(detectCanvasExportTarget()).toBe('app-file')
  })
})

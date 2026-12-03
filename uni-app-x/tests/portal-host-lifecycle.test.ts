import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import { providePagePortal, type PagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'

const lifecycle = vi.hoisted(() => ({ mounted: [] as (() => void)[] }))
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  return {
    ...vue,
    onMounted(callback: () => void) {
      if (vue.getCurrentInstance()?.type.name === 'wd-portal-host') lifecycle.mounted.push(callback)
      else vue.onMounted(callback)
    }
  }
})

const waitsForMount = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin' || process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'
const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
describe.skipIf(!waitsForMount)('微信/Android 宿主等待首屏挂载（模拟生命周期，不代表实际渲染）', () => {
  let wrapper: ReturnType<typeof mount>
  let page: PagePortal
  let measurable = true
  const measure = vi.fn()
  beforeEach(() => {
    vi.useFakeTimers()
    lifecycle.mounted = []
    measurable = true
    measure.mockReset()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        let callback: (rect: unknown) => void
        const query = {
          in: () => query,
          select: () => query,
          boundingClientRect(value: typeof callback) {
            callback = value
            return query
          },
          exec() {
            measure()
            callback(measurable ? { width: 390, height: 753 } : null)
          }
        }
        return query
      }
    })
    wrapper = mount(
      defineComponent({
        setup() {
          page = providePagePortal()
          return () => h('view', {}, [h(WdPortalHost)])
        }
      })
    )
  })
  afterEach(() => {
    if (wrapper.exists()) wrapper.unmount()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  async function settle() {
    for (let i = 0; i < 8; i++) await nextTick()
  }
  it('首屏挂载超过 600ms 不提前查询或失败，挂载后正常就绪', async () => {
    await settle()
    expect(wrapper.find('.wd-portal-host').exists()).toBe(true)
    await vi.advanceTimersByTimeAsync(1000)
    expect(measure).not.toHaveBeenCalled()
    expect(page.status.value).toBe(isWeixin ? 'ready' : 'missing')
    expect(console.warn).not.toHaveBeenCalled()
    lifecycle.mounted.forEach((mounted) => mounted())
    await settle()
    expect(page.status.value).toBe('ready')
    expect(measure).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('视图更新回调前卸载，不启动测量或恢复页面状态', async () => {
    lifecycle.mounted.forEach((mounted) => mounted())
    wrapper.unmount()
    await settle()
    await vi.advanceTimersByTimeAsync(1000)
    expect(measure).not.toHaveBeenCalled()
    expect(page.status.value).toBe('disposed')
    expect(vi.getTimerCount()).toBe(0)
  })
  it('挂载后仍为零尺寸的宿主保持真实失败，并可显式恢复', async () => {
    measurable = false
    lifecycle.mounted.forEach((mounted) => mounted())
    await settle()
    await vi.advanceTimersByTimeAsync(600)
    expect(page.status.value).toBe('failed')
    expect(page.error.value?.code).toBe('host-not-ready')
    measurable = true
    page.refresh()
    await settle()
    expect(page.status.value).toBe('ready')
    expect(page.error.value).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })
})

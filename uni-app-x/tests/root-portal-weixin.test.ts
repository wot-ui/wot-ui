import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdRootPortal from '../uni_modules/wot-ui-x/components/wd-root-portal/wd-root-portal.vue'
import WdOverlay from '../uni_modules/wot-ui-x/components/wd-overlay/wd-overlay.vue'
import { providePagePortal, type PagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'

const isNativeMiniProgram = ['mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')
type QueryScope = { $el: Element; $options: { name?: string } }
type Rect = { width: number; height: number } | null
enableAutoUnmount(afterEach)

describe.skipIf(!isNativeMiniProgram)('小程序 RootPortal 原生外移契约（模拟查询，不代表真机）', () => {
  let hostMeasurable = true
  let rootMeasurable = true
  let deferRoot = false
  let rootCallbacks: ((rect: Rect) => void)[] = []
  let queries: { scope: QueryScope; selector: string }[] = []

  beforeEach(() => {
    vi.useFakeTimers()
    hostMeasurable = rootMeasurable = true
    deferRoot = false
    rootCallbacks = []
    queries = []
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        let scope: QueryScope, selector: string, callback: (rect: Rect) => void
        const query = {
          in(value: QueryScope) {
            scope = value
            return query
          },
          select(value: string) {
            selector = value
            return query
          },
          boundingClientRect(value: typeof callback) {
            callback = value
            return query
          },
          exec() {
            queries.push({ scope, selector })
            const isRoot = scope.$options.name === 'wd-root-portal'
            if (isRoot && deferRoot) {
              rootCallbacks.push(callback)
              return
            }
            const root = scope.$el
            const element = root instanceof Element ? (root.matches(selector) ? root : root.querySelector(selector)) : null
            const measurable = isRoot ? rootMeasurable : hostMeasurable
            callback(element && measurable ? { width: 390, height: isRoot ? 1 : 800 } : null)
          }
        }
        return query
      }
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })
  async function settle() {
    for (let i = 0; i < 8; i++) await nextTick()
  }
  function fixture(withHost = false) {
    let page!: PagePortal
    const host = ref(withHost)
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePagePortal()
          return () =>
            h('view', {}, [
              h(WdRootPortal, {}, { default: () => h(WdOverlay, { show: true }, { default: () => h('text', { class: 'business' }, '业务') }) }),
              host.value ? h(WdPortalHost) : null
            ])
        }
      }),
      // 原生 root-portal 不会进入传入的 to 宿主；保留声明组件作用域模拟查询。
      { attachTo: document.body, global: { stubs: { teleport: true } } }
    )
    return { wrapper, page, host, portal: wrapper.findComponent(WdRootPortal) }
  }

  it('无宿主时直接测量原生节点，确认后才报告 ready 和持锁', async () => {
    rootMeasurable = false
    const f = fixture()
    await settle()
    expect(f.page.status.value).toBe('ready')
    expect(f.portal.emitted('ready')).toBeUndefined()
    expect(f.wrapper.find('.business').exists()).toBe(false)
    expect(f.page.locked.value).toBe(false)
    rootMeasurable = true
    await vi.advanceTimersByTimeAsync(50)
    await settle()
    expect(f.portal.emitted('ready')).toEqual([['portal']])
    expect(f.wrapper.find('.business').text()).toBe('业务')
    expect(f.wrapper.findComponent(WdPortalHost).exists()).toBe(false)
    expect(f.page.locked.value).toBe(true)
    expect(queries.some(({ scope, selector }) => scope.$options.name === 'wd-root-portal' && selector === '.wd-root-portal')).toBe(true)
    expect(queries.some(({ scope }) => scope.$options.name === 'wd-portal-host')).toBe(false)
  })

  it('旧宿主尺寸无效时仍可完成原生外移', async () => {
    hostMeasurable = false
    const f = fixture(true)
    await settle()
    await vi.advanceTimersByTimeAsync(600)
    await settle()
    expect(f.page.status.value).toBe('failed')
    expect(f.portal.emitted('error')).toBeUndefined()
    expect(f.portal.emitted('ready')).toEqual([['portal']])
    expect(f.page.locked.value).toBe(true)
  })

  it('原生外移探针零尺寸超时，不挂载业务或假报成功', async () => {
    rootMeasurable = false
    const f = fixture()
    await settle()
    await vi.advanceTimersByTimeAsync(600)
    await settle()
    expect(f.page.status.value).toBe('ready')
    expect(f.portal.emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'mount-failed' })])
    expect(f.portal.emitted('ready')).toBeUndefined()
    expect(f.wrapper.find('.business').exists()).toBe(false)
    expect(f.page.locked.value).toBe(false)
  })

  it('缺少页面 provider 时阻止挂载', async () => {
    const orphan = mount(WdRootPortal, { slots: { default: '<text>孤立内容</text>' }, global: { stubs: { teleport: true } } })
    await settle()
    expect(orphan.emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'missing-provider' })])
    expect(orphan.text()).toBe('')
  })

  it('无宿主时页面隐藏释放内容与锁，恢复重新测量', async () => {
    const f = fixture()
    await settle()
    expect(f.page.locked.value).toBe(true)
    f.page.setActive(false)
    await settle()
    expect(f.page.status.value).toBe('hidden')
    expect(f.wrapper.find('.business').exists()).toBe(false)
    expect(f.page.locked.value).toBe(false)
    rootMeasurable = false
    f.page.setActive(true)
    await settle()
    expect(f.page.locked.value).toBe(false)
    rootMeasurable = true
    await vi.advanceTimersByTimeAsync(50)
    await settle()
    expect(f.portal.emitted('ready')).toEqual([['portal'], ['portal']])
    expect(f.page.locked.value).toBe(true)
    f.wrapper.unmount()
    expect(f.page.status.value).toBe('disposed')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('卸载后迟到的原生查询不恢复内容、不发 ready', async () => {
    deferRoot = true
    const f = fixture()
    await settle()
    expect(rootCallbacks.length).toBeGreaterThan(0)
    expect(f.portal.emitted('ready')).toBeUndefined()
    f.wrapper.unmount()
    rootCallbacks.forEach((callback) => callback({ width: 390, height: 1 }))
    await vi.advanceTimersByTimeAsync(700)
    await settle()
    expect(f.portal.emitted('ready')).toBeUndefined()
    expect(f.page.status.value).toBe('disposed')
    expect(f.page.locked.value).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })
})

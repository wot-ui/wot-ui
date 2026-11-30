import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdRootPortal from '../uni_modules/wot-ui-x/components/wd-root-portal/wd-root-portal.vue'
import { providePagePortal, type PagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
async function settle() {
  for (let i = 0; i < 16; i++) await nextTick()
}
const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'

describe('PortalHost 生命周期边界', () => {
  it('缺少页面 provider 时报告诊断，不生成可误用的目标节点', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(WdPortalHost)
    await settle()
    expect(wrapper.find('.wd-portal-host').exists()).toBe(false)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('missing-provider'))
  })
  it.skipIf(platform === 'mp-weixin')('App/H5 真实门户消费者触发宿主 verify；移除与重建宿主重新建立目标', async () => {
    vi.useFakeTimers()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const measured: string[] = []
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        let scope: { $el: Element },
          selector = '',
          callback: (value: unknown) => void = () => {}
        const query = {
          in: (value: typeof scope) => {
            scope = value
            return query
          },
          select: (value: string) => {
            selector = value
            return query
          },
          boundingClientRect: (done: typeof callback) => {
            callback = done
            return query
          },
          exec: () => {
            measured.push(selector)
            const el = scope.$el
            const found = el instanceof Element && (el.matches(selector) || el.querySelector(selector))
            callback(found ? { width: 390, height: 800 } : null)
          }
        }
        return query
      }
    })
    let page!: PagePortal
    const shown = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePagePortal()
          return () =>
            h('div', [
              shown.value ? h(WdPortalHost, { zIndex: 0 }) : null,
              h(WdRootPortal, { rootPortal: true }, { default: () => h('text', { class: 'portal-business' }, '内容') })
            ])
        }
      }),
      { attachTo: document.body }
    )
    await settle()
    await vi.advanceTimersByTimeAsync(100)
    await settle()
    const host = document.getElementById(page.targetId)!
    expect(host.style.zIndex).toBe('0')
    expect(host.querySelector('.portal-business')?.textContent).toBe('内容')
    expect(wrapper.getComponent(WdRootPortal).emitted('ready')).toEqual([['portal']])
    expect(measured).toContain('#' + page.targetId)
    shown.value = false
    await settle()
    expect(document.getElementById(page.targetId)).toBeNull()
    shown.value = true
    await settle()
    await vi.advanceTimersByTimeAsync(100)
    await settle()
    expect(page.status.value).toBe('ready')
    expect(document.getElementById(page.targetId)?.querySelector('.portal-business')?.textContent).toBe('内容')
    wrapper.unmount()
    expect(page.status.value).toBe('disposed')
  })
})

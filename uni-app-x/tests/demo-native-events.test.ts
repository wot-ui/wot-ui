import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import IconPage from '../pages/icon/index.uvue'
import NativeButtonPage from '../pages/button/native.uvue'
import PortalProbeHost from '../components/portal-probe-host/portal-probe-host.vue'

vi.mock('@dcloudio/uni-app', () => ({ onReady: vi.fn(), onUnload: vi.fn() }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})

const global = {
  stubs: {
    DemoGroup: { template: '<div><slot /></div>' },
    DemoGroupItem: { template: '<div><slot /></div>' },
    WdButton: true,
    WdIcon: true,
    WdNotify: true,
    'scroll-view': { template: '<div><slot /></div>' }
  }
}

describe('Demo 原生事件与测量结果', () => {
  it('Icon 接受 uni input detail，并忽略不含 detail 的 DOM 事件', async () => {
    const wrapper = mount(IconPage, { global })
    const input = wrapper.get('input')
    await input.trigger('input', { detail: { value: 'no-such-wot-icon' } })
    expect(wrapper.text()).toContain('当前无相关图标')
    await input.trigger('input')
    expect(wrapper.text()).toContain('当前无相关图标')
    await input.trigger('input', { detail: { value: 'search' } })
    expect(wrapper.findAll('.icon-page__name').length).toBeGreaterThan(0)
    expect(wrapper.findAll('.icon-page__name').every((item) => item.text().includes('search'))).toBe(true)
  })

  it('原生表单只按有效 submit 载荷更新计数与内容', async () => {
    const wrapper = mount(NativeButtonPage, { global })
    await wrapper.get('form').trigger('submit', { detail: { value: { message: '输入内容' } } })
    expect(wrapper.text()).toContain('提交事件：1')
    expect(wrapper.text()).toContain('{"message":"输入内容"}')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('提交事件：1')
    await wrapper.get('form').trigger('reset')
    expect(wrapper.text()).toContain('重置事件：1')
  })

  it.each([
    { rect: { width: 120, height: 200 }, ready: true },
    { rect: { width: 0, height: 200 }, ready: false },
    { rect: {}, ready: false },
    { rect: null, ready: false },
    { rect: [{ width: 120, height: 200 }], ready: false }
  ])('宿主测量 $rect 的 ready 为 $ready', async ({ rect, ready }) => {
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        let callback: ((value: typeof rect) => void) | undefined
        const query = {
          in() {
            return query
          },
          select() {
            return query
          },
          boundingClientRect(next: (value: typeof rect) => void) {
            callback = next
            return query
          },
          exec() {
            callback?.(rect)
          }
        }
        return query
      }
    })
    const wrapper = mount(PortalProbeHost)
    await nextTick()
    expect(wrapper.emitted('ready')).toEqual([[ready]])
  })
})

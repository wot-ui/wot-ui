import { readPublishedCss } from './theme-pilot/published-css'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdRootPortal from '../uni_modules/wot-ui-x/components/wd-root-portal/wd-root-portal.vue'
import WdOverlay from '../uni_modules/wot-ui-x/components/wd-overlay/wd-overlay.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { providePagePortal, type PagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'
import { measurePageRoot, retryPortalProbe, verifyPortalTarget } from '../uni_modules/wot-ui-x/adapters/overlay'

enableAutoUnmount(afterEach)
let measurable = true
beforeEach(() => {
  vi.useFakeTimers()
  measurable = true
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let scope: { $el: Element }, selector: string, callback: (rect: unknown) => void
      const query = {
        in(value: typeof scope) {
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
          const element = scope.$el.matches(selector) ? scope.$el : scope.$el.querySelector(selector)
          callback(measurable && element ? { width: 390, height: 800 } : null)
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
function fixture(options: { host?: boolean; shown?: boolean; nested?: boolean } = {}) {
  let page!: PagePortal
  const host = ref(options.host ?? true)
  const shown = ref(options.shown ?? true)
  const inline = ref(false)
  const color = ref('#7C3AED')
  const childColor = ref<string | undefined>('#135790')
  const physicalStyle = ref('')
  const logicalStyle = ref('')
  const wrapper = mount(
    defineComponent({
      setup() {
        page = providePagePortal()
        const portal = () =>
          shown.value
            ? h(
                WdRootPortal,
                { rootPortal: !inline.value, customStyle: physicalStyle.value },
                {
                  default: () => h(WdOverlay, { show: true }, { default: () => h('text', { class: 'business' }, '业务内容') })
                }
              )
            : null
        return () =>
          h('view', {}, [
            h(
              WdConfigProvider,
              { themeVars: { primary6: color.value }, customStyle: logicalStyle.value },
              {
                default: () => (options.nested ? h(WdConfigProvider, { themeVars: { primary6: childColor.value } }, portal) : portal())
              }
            ),
            host.value ? h(WdPortalHost) : null
          ])
      }
    }),
    { attachTo: document.body }
  )
  return { wrapper, page, host, shown, inline, color, childColor, physicalStyle, logicalStyle }
}

const isNativeMiniProgram = ['mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')

describe.skipIf(isNativeMiniProgram)('Web / App RootPortal 目标宿主契约（jsdom 不代表 Vapor）', () => {
  it('无额外宿主时直接挂到各自页面根，隐藏后清理且恢复可重新挂载', async () => {
    function mountPageRoot() {
      let page!: PagePortal
      const mounts = mount(
        defineComponent({
          setup() {
            page = providePagePortal({ usePageRoot: true })
            return () =>
              h('view', { id: page.targetId }, [
                h('view', { class: 'source' }, [
                  h(
                    WdRootPortal,
                    { zIndex: 20 },
                    { default: () => h(WdOverlay, { show: true }, { default: () => h('text', { class: 'business' }, '内容') }) }
                  )
                ])
              ])
          }
        }),
        {
          attachTo: document.body,
          global: { mocks: { $page: { getElementById: (id: string) => document.getElementById(id) } } }
        }
      )
      return { mounts, page }
    }
    const measure = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(() => ({ width: measurable ? 390 : 0, height: 800 } as DOMRect))
    measurable = false
    const first = mountPageRoot()
    const second = mountPageRoot()
    await settle()
    expect(first.page.status.value).toBe('pending')
    expect(first.mounts.find('.business').exists()).toBe(false)
    measurable = true
    await vi.advanceTimersByTimeAsync(50)
    await settle()
    function expectMounted(page: ReturnType<typeof mountPageRoot>) {
      expect(page.mounts.get('.business').element.closest('.wd-root-portal')?.parentElement).toBe(page.mounts.element)
      expect(page.mounts.get<HTMLElement>('.wd-root-portal').element.style.zIndex).toBe('1020')
      expect(page.mounts.findComponent(WdPortalHost).exists()).toBe(false)
      expect(page.page.locked.value).toBe(true)
    }
    expectMounted(first)
    expectMounted(second)
    first.page.setActive(false)
    await settle()
    expect(first.mounts.find('.business').exists()).toBe(false)
    expect(first.page.locked.value).toBe(false)
    expectMounted(second)
    first.page.setActive(true)
    await settle()
    expectMounted(first)
    first.mounts.unmount()
    expect(first.page.status.value).toBe('disposed')
    expectMounted(second)
    measure.mockRestore()
  })
  it('嵌套主题在物理根重发，业务 CSS 只来自物理根；原位/外移/重开保持最新值', async () => {
    const f = fixture({ nested: true })
    f.logicalStyle.value = '--wot-button-primary-bg:#aaaabb;'
    await settle()
    const root = () => document.querySelector<HTMLElement>('.wd-root-portal')!
    expect(readPublishedCss(root().style, '--wot-button-primary-bg')).toBe('#135790')
    expect(root().style.getPropertyValue('--wot-primary-6')).toBe('')
    f.physicalStyle.value = '--wot-button-primary-bg:#fedcba;'
    f.childColor.value = '#246801'
    await settle()
    expect(readPublishedCss(root().style, '--wot-button-primary-bg')).toBe('#fedcba')
    f.physicalStyle.value = ''
    await settle()
    expect(readPublishedCss(root().style, '--wot-button-primary-bg')).toBe('#246801')
    f.childColor.value = undefined
    f.color.value = '#aabbcc'
    f.inline.value = true
    await settle()
    expect(readPublishedCss(root().style, '--wot-button-primary-bg')).toBe('#aabbcc')
    expect(root().parentElement!.id).not.toBe(f.page.targetId)
    f.inline.value = false
    await settle()
    expect(root().parentElement!.id).toBe(f.page.targetId)
    expect(readPublishedCss(root().style, '--wot-button-primary-bg')).toBe('#aabbcc')
    f.shown.value = false
    await settle()
    f.color.value = '#abcdef'
    f.shown.value = true
    await settle()
    expect(readPublishedCss(root().style, '--wot-button-primary-bg')).toBe('#abcdef')
  })
  it('等宿主实际测量，再外移并挂载内容；主题再注入且动态更新', async () => {
    measurable = false
    const f = fixture()
    await settle()
    expect(f.page.status.value).toBe('pending')
    expect(document.querySelector('.business')).toBeNull()
    expect(f.page.locked.value).toBe(false)
    measurable = true
    await vi.advanceTimersByTimeAsync(50)
    await settle()
    const host = document.getElementById(f.page.targetId)!
    expect(host.querySelector('.business')?.textContent).toBe('业务内容')
    expect(f.page.locked.value).toBe(true)
    expect(f.wrapper.findComponent(WdRootPortal).emitted('ready')).toEqual([['portal']])
    const root = host.querySelector<HTMLElement>('.wd-root-portal')!
    expect(root.style.getPropertyValue('--wot-primary-6')).toBe('')
    expect(readPublishedCss(root.style, '--wot-button-primary-bg')).toBe('#7C3AED')
    f.color.value = '#E5484D'
    await settle()
    expect(readPublishedCss(root.style, '--wot-button-primary-bg')).toBe('#E5484D')
    expect(root.classList.contains('wot-theme-light')).toBe(true)
  })
  it('缺少提供者或宿主时诊断，不挂载业务、不产生滚动锁', async () => {
    const orphan = mount(WdRootPortal, { slots: { default: '<text class="orphan">no</text>' } })
    await settle()
    expect(orphan.find('.orphan').exists()).toBe(false)
    expect(orphan.emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'missing-provider' })])
    const f = fixture({ host: false })
    await settle()
    await vi.advanceTimersByTimeAsync(600)
    await settle()
    expect(f.page.locked.value).toBe(false)
    expect(document.querySelector('.business')).toBeNull()
    expect(f.wrapper.findComponent(WdRootPortal).emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'missing-host' })])
    f.host.value = true
    await settle()
    expect(f.page.locked.value).toBe(true)
  })
  it('宿主超时无假成功；布局恢复后可重试', async () => {
    measurable = false
    const f = fixture()
    await settle()
    await vi.advanceTimersByTimeAsync(600)
    await settle()
    expect(f.page.status.value).toBe('failed')
    expect(f.wrapper.findComponent(WdRootPortal).emitted('ready')).toBeUndefined()
    expect(f.wrapper.findComponent(WdRootPortal).emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'host-not-ready' })])
    measurable = true
    f.page.refresh()
    await settle()
    expect(f.page.status.value).toBe('ready')
    expect(f.page.locked.value).toBe(true)
  })
  it('外移失败时只移除探针，不挂载业务或报告 ready', async () => {
    const f = fixture()
    // 模拟宿主作用域内查询不到 Teleport 探针。
    vi.spyOn(f.wrapper.findComponent(WdPortalHost).element, 'querySelector').mockReturnValue(null)
    await settle()
    await vi.advanceTimersByTimeAsync(600)
    await settle()
    expect(f.page.status.value).toBe('ready')
    expect(f.page.locked.value).toBe(false)
    expect(document.querySelector('.business')).toBeNull()
    expect(document.querySelector('.wd-root-portal')).toBeNull()
    expect(f.wrapper.findComponent(WdRootPortal).emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'mount-failed' })])
    expect(f.wrapper.findComponent(WdRootPortal).emitted('ready')).toBeUndefined()
  })
  it('隐藏释放、恢复重测；宿主移除重建；卸载清理所有计时器', async () => {
    const f = fixture()
    await settle()
    f.page.setActive(false)
    await settle()
    expect(f.page.status.value).toBe('hidden')
    f.color.value = '#123456'
    expect(document.querySelector('.business')).toBeNull()
    expect(f.page.locked.value).toBe(false)
    measurable = false
    f.page.setActive(true)
    await settle()
    expect(f.page.status.value).toBe('pending')
    expect(f.page.locked.value).toBe(false)
    measurable = true
    await vi.advanceTimersByTimeAsync(50)
    await settle()
    expect(f.page.locked.value).toBe(true)
    expect(readPublishedCss(document.querySelector<HTMLElement>('.wd-root-portal')!.style, '--wot-button-primary-bg')).toBe('#123456')
    f.host.value = false
    await settle()
    expect(f.page.status.value).toBe('missing')
    expect(f.page.locked.value).toBe(false)
    f.host.value = true
    await settle()
    expect(f.page.locked.value).toBe(true)
    f.wrapper.unmount()
    expect(f.page.status.value).toBe('disposed')
    expect(f.page.locked.value).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    f.page.setActive(true)
    f.page.refresh()
    await settle()
    expect(f.page.status.value).toBe('disposed')
  })
  it('不同页面目标不复用，销毁一个不影响另一个', async () => {
    const first = fixture(),
      second = fixture()
    await settle()
    expect(first.page.targetId).not.toBe(second.page.targetId)
    expect(document.getElementById(first.page.targetId)?.querySelector('.business')).not.toBeNull()
    expect(document.getElementById(second.page.targetId)?.querySelector('.business')).not.toBeNull()
    first.wrapper.unmount()
    await settle()
    expect(second.page.locked.value).toBe(true)
    expect(second.page.status.value).toBe('ready')
  })
  it('同页多个外移根为宿主直接兄弟，卸载一个不释放其他遮罩的锁', async () => {
    let page!: PagePortal
    const first = ref(true)
    const second = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePagePortal()
          const portal = (zIndex: number) =>
            h(WdRootPortal, { key: zIndex, zIndex }, { default: () => h(WdOverlay, { show: true, duration: false }) })
          return () => h('view', {}, [first.value ? portal(1) : null, second.value ? portal(2) : null, h(WdPortalHost)])
        }
      }),
      { attachTo: document.body }
    )
    await settle()
    const host = document.getElementById(page.targetId)!
    const roots = Array.from(host.querySelectorAll<HTMLElement>('.wd-root-portal'))
    expect(roots).toHaveLength(2)
    expect(roots.every((root) => root.parentElement === host)).toBe(true)
    expect(roots.map((root) => root.style.zIndex)).toEqual(['1', '2'])
    expect(page.locked.value).toBe(true)
    second.value = false
    await settle()
    expect(host.querySelectorAll('.wd-root-portal')).toHaveLength(1)
    expect(page.locked.value).toBe(true)
    first.value = false
    await settle()
    expect(host.querySelectorAll('.wd-root-portal')).toHaveLength(0)
    expect(page.locked.value).toBe(false)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('显式页内模式不依赖宿主，切换外移失败不会留在原位置', async () => {
    const wrapper = mount(WdRootPortal, { props: { rootPortal: false }, slots: { default: '<text>页内</text>' } })
    await settle()
    expect(wrapper.text()).toBe('页内')
    expect(wrapper.emitted('ready')).toEqual([['inline']])
    await wrapper.setProps({ rootPortal: true })
    await settle()
    expect(wrapper.find('text').exists()).toBe(false)
    expect(wrapper.emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'missing-provider' })])
  })
  it('拒绝重复宿主，不产生重复目标 id', async () => {
    let page!: PagePortal
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePagePortal()
          return () => h('view', {}, [h(WdPortalHost), h(WdPortalHost)])
        }
      }),
      { attachTo: document.body }
    )
    await settle()
    expect(document.querySelectorAll(`#${page.targetId}`)).toHaveLength(1)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('duplicate-host'))
    expect(page.status.value).toBe('ready')
    wrapper.unmount()
  })
})

describe('Portal 查询与重试', () => {
  it.each([
    ['id 属性', { id: 'page-root' }],
    ['getAttribute', { getAttribute: (name: string) => (name === 'id' ? 'page-root' : null) }]
  ])('通过直接父节点的 %s 确认页面根，拒绝错误的父节点', (_, parent) => {
    const node = { parentElement: parent, getBoundingClientRect: () => ({ width: 390, height: 1 }) }
    const scope = { $page: { getElementById: (id: string) => (id === 'content' ? node : null) } }
    const done = vi.fn()

    measurePageRoot(scope, 'page-root', done, 'content')
    measurePageRoot(scope, 'another-root', done, 'content')

    expect(done.mock.calls).toEqual([[true], [false]])
  })
  it('首个有效桥接响应允许延迟，但仍受响应上限约束', async () => {
    let respond!: (ready: boolean) => void
    const finish = vi.fn()
    retryPortalProbe(
      (done) => {
        respond = done
      },
      finish,
      3000
    )
    await vi.advanceTimersByTimeAsync(1000)
    expect(finish).not.toHaveBeenCalled()
    respond(true)
    expect(finish).toHaveBeenCalledWith(true)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('首个零尺寸响应后仅重试 600ms，失败响应不续期', async () => {
    let respond!: (ready: boolean) => void
    const finish = vi.fn()
    let first = true
    retryPortalProbe(
      (done) => {
        if (first) {
          first = false
          respond = done
        } else done(false)
      },
      finish,
      3000
    )
    await vi.advanceTimersByTimeAsync(1000)
    respond(false)
    await vi.advanceTimersByTimeAsync(599)
    expect(finish).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(finish).toHaveBeenCalledTimes(1)
    expect(finish).toHaveBeenCalledWith(false)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('桥接不响应仍在 3000ms 失败，迟到成功不恢复', async () => {
    let respond!: (ready: boolean) => void
    const finish = vi.fn()
    retryPortalProbe(
      (done) => {
        respond = done
      },
      finish,
      3000
    )
    await vi.advanceTimersByTimeAsync(3000)
    respond(true)
    expect(finish).toHaveBeenCalledTimes(1)
    expect(finish).toHaveBeenCalledWith(false)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('默认调用保持原有 600ms 总期限，不因迟到负响应续期', async () => {
    let respond!: (ready: boolean) => void
    const finish = vi.fn()
    retryPortalProbe((done) => {
      respond = done
    }, finish)
    await vi.advanceTimersByTimeAsync(500)
    respond(false)
    await vi.advanceTimersByTimeAsync(100)
    expect(finish).toHaveBeenCalledWith(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('查询限于宿主作用域；取消或不回调的查询会清理', async () => {
    const done = vi.fn()
    const host = document.createElement('view')
    host.innerHTML = '<view id="inside"></view>'
    document.body.appendChild(host)
    const outside = document.createElement('view')
    outside.id = 'outside'
    document.body.appendChild(outside)
    verifyPortalTarget({ $el: host }, 'inside', done)
    expect(done).toHaveBeenLastCalledWith(true)
    verifyPortalTarget({ $el: host }, 'outside', done)
    expect(done).toHaveBeenLastCalledWith(false)
    let late!: (value: boolean) => void
    const finish = vi.fn()
    const cancel = retryPortalProbe((callback) => {
      late = callback
    }, finish)
    cancel()
    late(true)
    await vi.advanceTimersByTimeAsync(700)
    expect(finish).not.toHaveBeenCalled()
    retryPortalProbe(() => {}, finish)
    await vi.advanceTimersByTimeAsync(600)
    expect(finish).toHaveBeenCalledTimes(1)
    expect(finish).toHaveBeenCalledWith(false)
    expect(vi.getTimerCount()).toBe(0)
  })
})

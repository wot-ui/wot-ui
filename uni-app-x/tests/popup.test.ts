import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 原生 root-portal 不接受 to；使用原生标签替身，保留编译后的子节点数组及业务实例。
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin') return vue
  return {
    ...vue,
    Teleport: 'root-portal-stub'
  }
})
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdPortalHost from '../uni_modules/wot-ui-x/components/wd-portal-host/wd-portal-host.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import type { PopupProps, PopupType } from '../uni_modules/wot-ui-x/components/wd-popup/types'
import { providePagePortal, type PagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'

enableAutoUnmount(afterEach)
const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
let measurable = true
let frameClock = 0
let startTime = 0
let frameSequence = 0
const pendingFrames = new Map<number, FrameRequestCallback>()
beforeEach(() => {
  vi.useFakeTimers()
  startTime = Date.now()
  frameClock = 0
  pendingFrames.clear()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pendingFrames.set(++frameSequence, callback)
    return frameSequence
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pendingFrames.delete(id))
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
          const measure = () => {
            const root = scope.$el
            const el = root instanceof Element ? (root.matches(selector) ? root : root.querySelector(selector)) : null
            callback(measurable && el ? { width: 390, height: 800 } : null)
          }
          // 原生查询异步返回，需等待 root-portal 容器渲染提交。
          if (isWeixin) nextTick(measure)
          else measure()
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
async function settle(minTicks = 4) {
  let idleTicks = 0
  for (let i = 0; i < 12; i++) {
    await nextTick()
    // App 挂载起点与目标态之间经过原生帧边界，不能只 flush Vue tick。
    const callbacks = [...pendingFrames.values()]
    pendingFrames.clear()
    if (callbacks.length > 0) {
      idleTicks = 0
      for (const callback of callbacks) callback(frameClock)
    } else if (++idleTicks >= minTicks) {
      break
    }
  }
}
async function finish(ms = 300) {
  await settle()
  const end = frameClock + ms
  while (frameClock < end) {
    if (pendingFrames.size > 0) {
      const increment = Math.min(16, end - frameClock)
      frameClock += increment
      await vi.advanceTimersByTimeAsync(increment)
      await settle(2)
      continue
    }
    if (vi.getTimerCount() === 0) {
      const remaining = end - frameClock
      frameClock = end
      await vi.advanceTimersByTimeAsync(remaining)
      break
    }
    const increment = Math.min(50, end - frameClock)
    frameClock += increment
    await vi.advanceTimersByTimeAsync(increment)
    await settle(2)
  }
  await vi.advanceTimersByTimeAsync(0)
  await settle()
}
function fixture(options: Partial<PopupProps> = {}, withHost = true) {
  let page!: PagePortal
  const show = ref(options.modelValue ?? false),
    second = ref(false),
    attached = ref(true),
    host = ref(withHost)
  const extra = ref(options)
  const color = ref('#FFFFFF')
  const wrapper = mount(
    defineComponent({
      setup() {
        page = providePagePortal()
        return () =>
          h('view', {}, [
            h(
              WdConfigProvider,
              { themeVars: { popupBg: color.value, popupRadius: '20px' } },
              {
                default: () => [
                  attached.value
                    ? h(
                        WdPopup,
                        { ...extra.value, modelValue: show.value, 'onUpdate:modelValue': (value: boolean) => (show.value = value) },
                        { default: () => h('text', { class: 'content' }, '主层') }
                      )
                    : null,
                  h(
                    WdPopup,
                    { modelValue: second.value, rootPortal: true, zIndex: 20, 'onUpdate:modelValue': (value: boolean) => (second.value = value) },
                    { default: () => h('text', { class: 'second' }, '第二层') }
                  )
                ]
              }
            ),
            host.value ? h(WdPortalHost) : null
          ])
      }
    }),
    { attachTo: document.body }
  )
  return { wrapper, page, show, second, attached, host, extra, color, popup: () => wrapper.findAllComponents(WdPopup)[0] }
}

describe('Popup 原型契约（jsdom 不代表原生弹层）', () => {
  it('默认不创建内容，页内模式无需宿主；遮罩关闭受控且生命周期不重复', async () => {
    const f = fixture({}, false)
    await settle()
    expect(f.wrapper.find('.content').exists()).toBe(false)
    expect(f.page.locked.value).toBe(false)
    f.show.value = true
    await settle()
    expect(f.popup().find('.content').exists()).toBe(true)
    await finish()
    expect(f.popup().emitted('after-enter')).toEqual([[]])
    await f.popup().get('.wd-overlay').trigger('click')
    await settle()
    expect(f.popup().emitted('click-modal')).toEqual([[]])
    expect(f.popup().emitted('close')).toEqual([[]])
    expect(f.popup().emitted('update:modelValue')).toEqual([[false]])
    expect(f.show.value).toBe(false)
    expect(f.page.locked.value).toBe(true)
    await finish(299)
    expect(f.page.locked.value).toBe(true)
    await finish(1)
    expect(f.page.locked.value).toBe(false)
    expect(f.popup().emitted('after-leave')).toEqual([[]])
    expect(f.popup().getComponent(WdTransition).element.style.display).toBe('none')
  })
  it('禁止遮罩关闭仍派发 click-modal，关闭图标只派发一次关闭请求', async () => {
    const f = fixture({ modelValue: true, closeOnClickModal: false, closable: true })
    await settle()
    await finish()
    await f.popup().get('.wd-overlay').trigger('click')
    expect(f.show.value).toBe(true)
    expect(f.popup().emitted('click-modal')).toHaveLength(1)
    expect(f.popup().emitted('close')).toBeUndefined()
    await f.popup().get('.wd-icon').trigger('click')
    await settle()
    expect(f.popup().emitted('close')).toHaveLength(1)
    expect(f.popup().emitted('click-modal')).toHaveLength(1)
    expect(f.show.value).toBe(false)
  })
  it('未接收关闭请求时不擅自修改 modelValue', async () => {
    const wrapper = mount(WdPopup, { props: { modelValue: true, lockScroll: false, duration: false } })
    await settle()
    await finish(0)
    await wrapper.get('.wd-overlay').trigger('click')
    await settle()
    expect(wrapper.props('modelValue')).toBe(true)
    expect(wrapper.getComponent(WdTransition).props('show')).toBe(true)
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })
  it.each([
    ['center', 'center', 'center', 'zoom-in'],
    ['top', 'flex-start', 'center', 'slide-down'],
    ['right', 'center', 'flex-end', 'slide-right'],
    ['bottom', 'flex-end', 'center', 'slide-up'],
    ['left', 'center', 'flex-start', 'slide-left']
  ])('%s 位置、动画与同层结构正确', async (position, vertical, horizontal, animation) => {
    const f = fixture({ modelValue: true, position: position as PopupType, round: true })
    await settle()
    const wrapper = f.popup().get<HTMLElement>('.wd-popup-wrapper')
    const panel = f.popup().getComponent(WdTransition)
    expect(wrapper.element.style.justifyContent).toBe(vertical)
    expect(wrapper.element.style.alignItems).toBe(horizontal)
    expect(panel.props('name')).toBe(animation)
    expect(panel.element.parentElement).toBe(wrapper.element)
    expect(f.popup().get('.wd-overlay').element.parentElement).toBe(wrapper.element)
    expect((f.popup().get('.wd-overlay').element as HTMLElement).style.position).toBe('absolute')
    expect(wrapper.element.style.pointerEvents).toBe('auto')
    expect(panel.element.style.zIndex).toBe('1')
    const rounded: Record<string, string[]> = {
      center: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
      top: ['bottom-left', 'bottom-right'],
      right: ['top-left', 'bottom-left'],
      bottom: ['top-left', 'top-right'],
      left: ['top-right', 'bottom-right']
    }
    for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right'])
      expect(panel.element.style.getPropertyValue(`border-${corner}-radius`)).toBe(rounded[position].includes(corner) ? '20px' : '0px')
    if (position === 'left' || position === 'right') expect(panel.element.style.height).toBe('100%')
    if (position === 'top' || position === 'bottom') expect(panel.element.style.width).toBe('100%')
  })
  it('两个外移弹层保持独立根层级；只在最后一个离场后释放锁', async () => {
    const f = fixture({ modelValue: true, rootPortal: true, zIndex: 10 })
    f.second.value = true
    await settle()
    await finish()
    const host = document.getElementById(f.page.targetId)!
    const target: Element = isWeixin ? f.wrapper.element : host
    const roots = Array.from(target.querySelectorAll<HTMLElement>('.wd-root-portal'))
    expect(roots.map((root) => root.style.zIndex)).toEqual(['10', '20'])
    expect(roots.map((root) => root.querySelector<HTMLElement>('.wd-popup-wrapper')!.style.zIndex)).toEqual(['10', '20'])
    // 微信原生 root-portal 不接收 to，不能要求内容成为占位宿主的子节点。
    expect(roots.every((root) => root.parentElement === host)).toBe(!isWeixin)
    f.second.value = false
    await settle()
    await finish()
    expect(f.page.locked.value).toBe(true)
    f.show.value = false
    await settle()
    await finish(299)
    expect(f.page.locked.value).toBe(true)
    await finish(1)
    expect(f.page.locked.value).toBe(false)
  })
  it('页内 fixed 容器直接响应 zIndex，支持 0 和动态层级', async () => {
    const f = fixture({ modelValue: true, zIndex: 99 }, false)
    await settle()
    expect(f.popup().get<HTMLElement>('.wd-popup-wrapper').element.style.zIndex).toBe('99')
    f.extra.value = { ...f.extra.value, zIndex: 0 }
    await settle()
    expect(f.popup().get<HTMLElement>('.wd-popup-wrapper').element.style.zIndex).toBe('0')
  })
  it('无遮罩仍按 lockScroll 控制；禁用一个锁不释放另一个', async () => {
    const f = fixture({ modelValue: true, modal: false })
    await settle()
    expect(f.popup().find('.wd-overlay').exists()).toBe(false)
    expect(f.popup().get<HTMLElement>('.wd-popup-wrapper').element.style.left).toBe('50%')
    expect(f.popup().get<HTMLElement>('.wd-popup-wrapper').element.style.right).toBe('auto')
    expect(f.page.locked.value).toBe(true)
    f.second.value = true
    await settle()
    f.extra.value = { ...f.extra.value, lockScroll: false }
    await settle()
    expect(f.page.locked.value).toBe(true)
    f.second.value = false
    await settle()
    await finish()
    expect(f.page.locked.value).toBe(false)
    expect(f.show.value).toBe(true)
  })
  it('外移后保持局部主题，动态颜色、自定义样式和动画有效', async () => {
    const f = fixture({
      modelValue: true,
      rootPortal: true,
      transition: 'fade',
      customStyle: 'width:280px;',
      modalStyle: 'background-color:#123456;'
    })
    await settle()
    const panel = f.popup().getComponent(WdTransition)
    expect(panel.element.closest(`#${f.page.targetId}`) != null).toBe(!isWeixin)
    expect(panel.props('name')).toBe('fade')
    expect(panel.element.style.width).toBe('280px')
    expectThemeBackground(panel.element.style.backgroundColor, 'popup-bg', 'rgb(255, 255, 255)')
    f.color.value = '#FFF0EE'
    await settle()
    expectThemeBackground(panel.element.style.backgroundColor, 'popup-bg', 'rgb(255, 240, 238)')
    const panelParent: Element = panel.element.parentElement!
    expect(panelParent.querySelector<HTMLElement>('.wd-overlay')!.style.backgroundColor).toBe('rgb(18, 52, 86)')
  })
  it.skipIf(isWeixin)('缺少宿主或宿主测量失败不报告进入、不渲染内容或残留锁，可恢复', async () => {
    const f = fixture({ modelValue: true, rootPortal: true }, false)
    await settle()
    await finish(600)
    expect(f.popup().emitted('error')?.[0]).toEqual([expect.objectContaining({ code: 'missing-host' })])
    expect(f.popup().emitted('before-enter')).toBeUndefined()
    expect(f.page.locked.value).toBe(false)
    expect(f.wrapper.find('.content').exists()).toBe(false)
    measurable = false
    f.host.value = true
    await settle()
    await finish(600)
    expect(f.popup().emitted('error')?.at(-1)).toEqual([expect.objectContaining({ code: 'host-not-ready' })])
    expect(f.page.locked.value).toBe(false)
    measurable = true
    f.page.refresh()
    await settle()
    await finish()
    expect(f.popup().emitted('after-enter')).toHaveLength(1)
    expect(f.page.locked.value).toBe(true)
  })
  it('宿主就绪前关闭会取消检查，不产生迟到错误、进入事件或滚动锁', async () => {
    if (isWeixin) measurable = false
    const f = fixture({ modelValue: true, rootPortal: true }, false)
    await settle()
    const popup = f.popup()
    f.show.value = false
    await settle()
    const beforeIdle = Date.now()
    await finish(1000)
    expect(Date.now() - beforeIdle).toBe(1000)
    expect(Date.now() - startTime).toBe(frameClock)
    expect(popup.emitted('error')).toBeUndefined()
    expect(popup.emitted('before-enter')).toBeUndefined()
    expect(f.page.locked.value).toBe(false)
    f.host.value = true
    await settle()
    expect(f.wrapper.find('.content').exists()).toBe(false)
    measurable = true
    f.show.value = true
    await settle()
    await finish()
    expect(f.page.locked.value).toBe(true)
    expect(f.popup().emitted('after-enter')).toHaveLength(1)
  })
  it('页内和外移模式隐藏恢复、宿主失效、卸载均清理锁和迟到完成', async () => {
    const f = fixture({ modelValue: true, rootPortal: true })
    await settle()
    await finish(100)
    f.page.setActive(false)
    await settle()
    await finish(500)
    expect(f.page.locked.value).toBe(false)
    expect(f.popup().emitted('after-enter')).toBeUndefined()
    expect(f.wrapper.find('.content').exists()).toBe(false)
    f.page.setActive(true)
    await settle()
    await finish()
    expect(f.page.locked.value).toBe(true)
    f.host.value = false
    await settle()
    expect(f.page.locked.value).toBe(isWeixin)
    f.extra.value = { ...f.extra.value, rootPortal: false }
    await settle()
    expect(f.page.locked.value).toBe(true)
    f.page.setActive(false)
    await settle()
    expect(f.wrapper.find('.content').exists()).toBe(false)
    f.page.setActive(true)
    await settle()
    f.attached.value = false
    await settle()
    await finish(1000)
    expect(Date.now() - startTime).toBe(frameClock)
    expect(f.page.locked.value).toBe(false)
    f.wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('快速关闭重开不会触发过期离场，lazyRender/hideWhenClose 保留契约', async () => {
    const f = fixture({ lazyRender: false, hideWhenClose: false, duration: 200 })
    await settle()
    expect(f.wrapper.find('.content').exists()).toBe(true)
    f.show.value = true
    await settle()
    await finish(100)
    f.show.value = false
    await settle()
    await finish(100)
    f.show.value = true
    await settle()
    await finish(200)
    expect(f.popup().emitted('after-leave')).toBeUndefined()
    expect(f.popup().emitted('after-enter')).toHaveLength(1)
    expect(f.page.locked.value).toBe(true)
    f.show.value = false
    await settle()
    await finish(200)
    expect(f.page.locked.value).toBe(false)
    expect(f.popup().getComponent(WdTransition).element.style.display).toBe('')
    expect(f.popup().get<HTMLElement>('.wd-popup-wrapper').element.style.pointerEvents).toBe('none')
  })
})

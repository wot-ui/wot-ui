import { resolve } from 'node:path'
import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { compile } from 'sass'
import { compileStyle } from 'vue/compiler-sfc'
import WdOverlay from '../uni_modules/wot-ui-x/components/wd-overlay/wd-overlay.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { providePageScrollLock, provideScrollLockScope, type PageScrollLock } from '../uni_modules/wot-ui-x/composables/use-page-scroll-lock'

const app = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')
enableAutoUnmount(afterEach)
let frameSequence = 0
const pendingFrames = new Map<number, FrameRequestCallback>()
async function prepareFrames() {
  await nextTick()
  for (let step = 0; step < 2; step++) {
    const callbacks = [...pendingFrames.values()]
    pendingFrames.clear()
    for (const callback of callbacks) callback(step * 16)
    await nextTick()
  }
}
beforeEach(() => {
  pendingFrames.clear()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pendingFrames.set(++frameSequence, callback)
    return frameSequence
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pendingFrames.delete(id))
})
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
async function finish(ms = 300) {
  await prepareFrames()
  await vi.advanceTimersByTimeAsync(ms)
  await nextTick()
}

describe('Overlay 原型行为契约', () => {
  it.runIf(app)('App 遮罩从透明帧进入，取消准备不遗留动画或完成事件', async () => {
    const wrapper = mount(WdOverlay, { props: { show: true, lockScroll: false } })
    await nextTick()
    expect(wrapper.get<HTMLElement>('.wd-overlay').element.style.opacity).toBe('0')
    expect(wrapper.emitted('enter')).toBeUndefined()
    await prepareFrames()
    const root = wrapper.get<HTMLElement>('.wd-overlay')
    expect(root.element.style.opacity).toBe('1')
    expect(root.element.style.animationName).toBe('none')
    expect(root.classes()).not.toContain('wd-overlay--enter')
    expect(root.classes()).not.toContain('wd-overlay--leave')
    await finish()
    await wrapper.setProps({ show: false })
    expect(wrapper.get<HTMLElement>('.wd-overlay').classes()).not.toContain('wd-overlay--leave')
    await finish()
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    await wrapper.setProps({ show: true })
    expect(wrapper.get<HTMLElement>('.wd-overlay').element.style.opacity).toBe('0')
    await wrapper.setProps({ show: false })
    await finish()
    expect(wrapper.emitted('after-enter')).toHaveLength(1)
    expect(pendingFrames.size).toBe(0)
    await wrapper.setProps({ show: true })
    wrapper.unmount()
    expect(pendingFrames.size).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })
  it.runIf(!app)('样式隔离后进离场修饰类匹配对应关键帧，快速反转保留拦截并取消旧离场', async () => {
    const filename = resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-overlay/index.scss')
    const scoped = compileStyle({ source: compile(filename).css, filename, id: 'data-v-overlay', scoped: true })
    expect(scoped.errors).toEqual([])
    const css = scoped.code.replace(/\s+/g, ' ')
    expect(css).toContain('.wd-overlay--enter[data-v-overlay] { animation-name: wd-overlay-enter-overlay;')
    expect(css).toContain('.wd-overlay--leave[data-v-overlay] { animation-name: wd-overlay-leave-overlay;')
    expect(css).toContain('@keyframes wd-overlay-enter-overlay')
    expect(css).toContain('@keyframes wd-overlay-leave-overlay')

    const wrapper = mount(WdOverlay, { props: { show: true, lockScroll: false, duration: { enter: 120, leave: 240 } } })
    await nextTick()
    const entered = wrapper.get<HTMLElement>('.wd-overlay')
    expect(entered.classes()).toContain('wd-overlay--enter')
    expect(entered.classes()).not.toContain('wd-overlay--leave')
    expect(entered.element.style.animationName).toBe('')
    expect(entered.element.style.animationDuration).toBe('120ms')
    expect(entered.element.style.opacity).toBe('1')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)

    await finish(120)
    expect(wrapper.emitted('after-enter')).toHaveLength(1)

    await wrapper.setProps({ show: false })
    const leaving = wrapper.get<HTMLElement>('.wd-overlay')
    expect(leaving.classes()).toContain('wd-overlay--leave')
    expect(leaving.classes()).not.toContain('wd-overlay--enter')
    expect(leaving.element.style.animationName).toBe('')
    expect(leaving.element.style.animationDuration).toBe('240ms')
    expect(leaving.element.style.opacity).toBe('0')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)

    await finish(100)
    await wrapper.setProps({ show: true })
    await nextTick()
    const reversed = wrapper.get<HTMLElement>('.wd-overlay')
    expect(reversed.classes()).toContain('wd-overlay--enter')
    expect(reversed.classes()).not.toContain('wd-overlay--leave')
    expect(reversed.element.style.animationName).toBe('')
    expect(reversed.element.style.animationDuration).toBe('120ms')
    expect(reversed.element.style.opacity).toBe('1')

    await finish(240)
    expect(wrapper.find('.wd-overlay').exists()).toBe(true)
    expect(wrapper.emitted('after-leave')).toBeUndefined()
    expect(wrapper.emitted('after-enter')).toHaveLength(2)
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(2)

    await wrapper.setProps({ show: false })
    await finish(239)
    expect(wrapper.find('.wd-overlay').exists()).toBe(true)
    expect(wrapper.get<HTMLElement>('.wd-overlay').classes()).toContain('wd-overlay--leave')
    await finish(1)
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    expect(wrapper.emitted('after-leave')).toHaveLength(1)
  })
  it('原生外移保留子实例时，失效范围释放锁；嵌套恢复不误解锁其它弹层', async () => {
    let page!: PageScrollLock
    const outer = ref(true)
    const inner = ref(true)
    const sibling = ref(true)
    const Inner = defineComponent({
      setup() {
        provideScrollLockScope(() => inner.value)
        return () => h(WdOverlay, { show: true })
      }
    })
    const Outer = defineComponent({
      setup() {
        provideScrollLockScope(() => outer.value)
        return () => h(Inner)
      }
    })
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePageScrollLock()
          return () => h('view', [h(Outer), h(WdOverlay, { show: sibling.value, duration: 0 })])
        }
      })
    )
    await nextTick()
    expect(page.locked.value).toBe(true)
    outer.value = false
    await nextTick()
    expect(wrapper.findComponent(Inner).findComponent(WdOverlay).exists()).toBe(true)
    expect(wrapper.findComponent(Inner).find('.wd-overlay').exists()).toBe(false)
    expect(page.locked.value).toBe(true)
    sibling.value = false
    await finish(0)
    expect(page.locked.value).toBe(false)
    inner.value = false
    outer.value = true
    await nextTick()
    expect(page.locked.value).toBe(false)
    inner.value = true
    await nextTick()
    expect(page.locked.value).toBe(true)
    await prepareFrames()
    expect(wrapper.findComponent(Inner).findComponent(WdOverlay).emitted('enter')).toHaveLength(app ? 1 : 2)
    wrapper.unmount()
    expect(page.locked.value).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('显隐、点击由父级控制；离场完成后销毁内容', async () => {
    const wrapper = mount(WdOverlay, { props: { lockScroll: false }, slots: { default: '<text>内容</text>' } })
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    await wrapper.setProps({ show: true })
    expect(wrapper.text()).toBe('内容')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toEqual([[]])
    expect(wrapper.find('.wd-overlay').exists()).toBe(true)
    await finish()
    expect(wrapper.emitted('after-enter')).toHaveLength(1)
    await wrapper.setProps({ show: false })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    await finish(299)
    expect(wrapper.find('.wd-overlay').exists()).toBe(true)
    await finish(1)
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    expect(wrapper.emitted('after-leave')).toHaveLength(1)
  })
  it('分别使用进入离开时长，中断不发出过期的完成事件', async () => {
    const wrapper = mount(WdOverlay, { props: { show: true, lockScroll: false, duration: { enter: 100, leave: 200 } } })
    await finish(50)
    await wrapper.setProps({ show: false })
    await finish(100)
    expect(wrapper.emitted('after-enter')).toBeUndefined()
    await wrapper.setProps({ show: true })
    await finish(100)
    expect(wrapper.emitted('after-enter')).toHaveLength(1)
    expect(wrapper.emitted('after-leave')).toBeUndefined()
    await wrapper.setProps({ show: false, duration: false })
    await finish(0)
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    expect(wrapper.emitted('after-leave')).toHaveLength(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('主题背景、层级和外部样式动态更新', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { overlayBg: '#123456' } },
      slots: { default: () => h(WdOverlay, { show: true, lockScroll: false, zIndex: 20, customClass: 'custom', customStyle: 'top:10px;' }) }
    })
    await nextTick()
    const overlay = wrapper.get<HTMLElement>('.wd-overlay')
    expectThemeBackground(overlay.element.style.backgroundColor, 'overlay-bg', 'rgb(18, 52, 86)')
    expect(overlay.element.style.zIndex).toBe('20')
    expect(overlay.classes()).toContain('custom')
    expect(overlay.element.style.top).toBe('10px')
    await wrapper.setProps({ themeVars: { overlayBg: '#abcdef' } })
    expectThemeBackground(overlay.element.style.backgroundColor, 'overlay-bg', 'rgb(171, 205, 239)')
  })
  it('触摸拦截随 lockScroll 更新，缺少页面接入时明确诊断', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(WdOverlay, { props: { show: true } })
    await nextTick()
    expect(warning).toHaveBeenCalledWith(expect.stringContaining('providePageScrollLock'))
    const blocked = new Event('touchmove', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(blocked)
    expect(blocked.defaultPrevented).toBe(true)
    await wrapper.setProps({ lockScroll: false })
    const allowed = new Event('touchmove', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowed)
    expect(allowed.defaultPrevented).toBe(false)
  })
  it('多个遮罩只在最后一个离场完成后释放锁，卸载不会泄漏', async () => {
    let page!: PageScrollLock
    const first = ref(true),
      second = ref(true),
      lockSecond = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePageScrollLock()
          return () => [h(WdOverlay, { show: first.value }), h(WdOverlay, { show: second.value, lockScroll: lockSecond.value })]
        }
      })
    )
    await nextTick()
    expect(page.locked.value).toBe(true)
    first.value = false
    await nextTick()
    await finish()
    expect(page.locked.value).toBe(true)
    lockSecond.value = false
    await nextTick()
    expect(page.locked.value).toBe(false)
    lockSecond.value = true
    await nextTick()
    expect(page.locked.value).toBe(true)
    second.value = false
    await nextTick()
    await finish(299)
    expect(page.locked.value).toBe(true)
    await finish(1)
    expect(page.locked.value).toBe(false)
    first.value = true
    await nextTick()
    wrapper.unmount()
    expect(page.locked.value).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('单独卸载遮罩即释放锁，不依赖页面销毁', async () => {
    let page!: PageScrollLock
    const attached = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePageScrollLock()
          return () => (attached.value ? h(WdOverlay, { show: true }) : null)
        }
      })
    )
    await nextTick()
    expect(page.locked.value).toBe(true)
    attached.value = false
    await nextTick()
    expect(page.locked.value).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    attached.value = true
    await nextTick()
    expect(page.locked.value).toBe(true)
    wrapper.unmount()
  })
  it('页面隐藏释放、恢复重算；页面之间隔离，卸载后不可重新激活', async () => {
    const pages: PageScrollLock[] = []
    const show = ref(true)
    const Page = defineComponent({
      setup() {
        pages.push(providePageScrollLock())
        return () => h(WdOverlay, { show: show.value })
      }
    })
    const first = mount(Page),
      second = mount(Page)
    await nextTick()
    pages[0].setActive(false)
    await nextTick()
    expect(pages[0].locked.value).toBe(false)
    expect(first.find('.wd-overlay').exists()).toBe(false)
    expect(pages[1].locked.value).toBe(true)
    pages[0].setActive(true)
    await nextTick()
    expect(pages[0].locked.value).toBe(true)
    pages[0].setActive(false)
    show.value = false
    await nextTick()
    pages[0].setActive(true)
    await nextTick()
    expect(pages[0].locked.value).toBe(false)
    pages[0].dispose()
    pages[0].setActive(true)
    expect(pages[0].locked.value).toBe(false)
    first.unmount()
    second.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

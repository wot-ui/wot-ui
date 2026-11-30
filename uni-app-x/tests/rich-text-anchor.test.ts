import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdRichText from '../uni_modules/wot-ui-x/components/wd-rich-text/wd-rich-text.vue'
import type { RichTextExpose } from '../uni_modules/wot-ui-x/components/wd-rich-text/types'
import { readPageScrollTop } from '../uni_modules/wot-ui-x/components/wd-rich-text/anchor'

vi.mock('@dcloudio/uni-app', () => ({ onHide: () => {} }))

/** 锚点契约：只使用公开 selectorQuery / pageScrollTo 替身，不证明真实端定位。 */
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const global = { stubs: { 'rich-text': true } }
const expose = (wrapper: ReturnType<typeof mount>) => wrapper.vm as unknown as RichTextExpose

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

interface QueryOptions {
  naturalTop?: number
  rect?: Rect | null
  scrollTop?: number
  hold?: boolean
  onSelect?: (selector: string) => void
}

/** 页面滚动替身：naturalTop 固定，rect.top 随滚动量变化。 */
function installQuery(options: QueryOptions = {}) {
  const state = { scrollTop: options.scrollTop ?? 0, held: [] as Array<() => void> }
  const naturalTop = options.naturalTop ?? 400
  const query: Record<string, unknown> = {
    in: () => query,
    select: (selector: string) => {
      options.onSelect?.(selector)
      return {
        boundingClientRect: (callback?: (rect: unknown) => void) => {
          const run = () => {
            if (options.rect !== undefined) callback?.(options.rect)
            else callback?.({ top: naturalTop - state.scrollTop, left: 10, width: 300, height: 30 })
          }
          if (options.hold) state.held.push(run)
          else run()
          return query
        },
        scrollOffset: (callback?: (offset: unknown) => void) => {
          const run = () => callback?.({ scrollTop: state.scrollTop })
          if (options.hold) state.held.push(run)
          else run()
          return query
        }
      }
    },
    selectViewport: () => ({
      scrollOffset: (callback?: (offset: unknown) => void) => {
        const run = () => callback?.({ scrollTop: state.scrollTop })
        if (options.hold) state.held.push(run)
        else run()
        return query
      }
    }),
    exec: () => {
      if (!options.hold) state.held.splice(0).forEach((run) => run())
    }
  }
  const pageScrollTo = vi.fn((scroll: { scrollTop?: number; success?: () => void }) => {
    state.scrollTop = scroll.scrollTop ?? state.scrollTop
    scroll.success?.()
  })
  vi.stubGlobal('uni', { createSelectorQuery: () => query, pageScrollTo })
  return { state, pageScrollTo, release: () => state.held.splice(0).forEach((run) => run()) }
}

describe('目录与锚点查询', () => {
  it('原生 PAGE 根读取真实滚动量，包括回弹负值，不进入无回调的 viewport 查询', async () => {
    const query = vi.fn()
    vi.stubGlobal('uni', { createSelectorQuery: query })
    await expect(readPageScrollTop(500, { $root: { $el: { tagName: 'PAGE', scrollTop: 810 } } })).resolves.toBe(810)
    await expect(readPageScrollTop(500, { $root: { $el: { tagName: 'PAGE', scrollTop: -8 } } })).resolves.toBe(-8)
    expect(query).not.toHaveBeenCalled()
  })
  it('异步页面滚动查询绑定调用组件作用域', async () => {
    const scope = {}
    const scoped = {
      selectViewport: vi.fn(() => ({
        scrollOffset: (callback: (value: unknown) => void) => {
          callback({ scrollTop: 123 })
          return { exec: vi.fn() }
        }
      }))
    }
    const bind = vi.fn(() => scoped)
    vi.stubGlobal('uni', { createSelectorQuery: () => ({ in: bind }) })
    await expect(readPageScrollTop(500, scope)).resolves.toBe(123)
    expect(bind).toHaveBeenCalledWith(scope)
    expect(scoped.selectViewport).toHaveBeenCalledOnce()
  })
  it('返回节点矩形，选择器使用组件生成 id 而不是内容 id', async () => {
    const selectors: string[] = []
    installQuery({ onSelect: (selector) => selectors.push(selector) })
    const wrapper = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="正文:#x">标题</h2>' } })
    await flushPromises()
    await expect(expose(wrapper).getAnchorRect('正文:#x')).resolves.toEqual({ top: 400, left: 10, width: 300, height: 30 })
    expect(selectors.every((selector) => !selector.includes('正文'))).toBe(true)
    expect(selectors.some((selector) => /^#wd-rt-node-\d+-root$/.test(selector))).toBe(true)
  })
  it('未知 id、关闭锚点、内容替换后分别给出明确错误', async () => {
    installQuery()
    const wrapper = mount(WdRichText, { global, props: { content: '<h2 id="a">标题</h2>' } })
    await flushPromises()
    await expect(expose(wrapper).getAnchorRect('a')).rejects.toThrow('Anchors are unavailable')
    await wrapper.setProps({ enableAnchor: true })
    await flushPromises()
    await expect(expose(wrapper).getAnchorRect('missing')).rejects.toThrow('Anchor not found')
    await expect(expose(wrapper).getAnchorRect('a')).resolves.toMatchObject({ top: 400 })
    await wrapper.setProps({ content: '<h2 id="b">新标题</h2>' })
    await flushPromises()
    await expect(expose(wrapper).getAnchorRect('a')).rejects.toThrow('Anchor not found')
    await expect(expose(wrapper).getAnchorRect('b')).resolves.toMatchObject({ top: 400 })
  })
  it('隐藏节点与测量超时都以错误结束，不伪造矩形', async () => {
    installQuery({ rect: null })
    const hidden = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="a">标题</h2>' } })
    await flushPromises()
    await expect(expose(hidden).getAnchorRect('a')).rejects.toThrow('not visible')
    hidden.unmount()

    vi.useFakeTimers()
    const hold = installQuery({ hold: true })
    const timeout = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="a">标题</h2>' } })
    const pending = expose(timeout)
      .getAnchorRect('a')
      .catch((error: Error) => error.message)
    await nextTick()
    await vi.advanceTimersByTimeAsync(600)
    expect(await pending).toMatch(/timed out/)
    hold.release()
  })
  it('测量期间内容被替换时拒绝过期结果', async () => {
    const hold = installQuery({ hold: true })
    const wrapper = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="a">标题</h2>' } })
    await flushPromises()
    const stale = expose(wrapper).getAnchorRect('a')
    await nextTick()
    await wrapper.setProps({ content: '<h2 id="b">新标题</h2>' })
    hold.release()
    await expect(stale).rejects.toThrow('Content changed')
  })
  it('页面滚动量 + 锚点顶部 - offset 作为目标，duration 0 不等待', async () => {
    const { pageScrollTo } = installQuery({ naturalTop: 400, scrollTop: 200 })
    const wrapper = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="a">标题</h2>' } })
    await flushPromises()
    await expose(wrapper).scrollToAnchor('a', { offset: 40, duration: 0 })
    expect(pageScrollTo).toHaveBeenCalledTimes(1)
    expect(pageScrollTo).toHaveBeenCalledWith(expect.objectContaining({ scrollTop: 360, duration: 0 }))
    await expect(expose(wrapper).scrollToAnchor('a', { offset: NaN })).rejects.toThrow('Invalid')
    await expect(expose(wrapper).scrollToAnchor('a', { duration: -1 })).rejects.toThrow('Invalid')
  })
  it('新定位取消旧定位的校正等待，旧 Promise 以 interrupted 结束', async () => {
    const { pageScrollTo } = installQuery({ naturalTop: 400, scrollTop: 200 })
    const wrapper = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="a">标题</h2>' } })
    await flushPromises()
    const first = expose(wrapper)
      .scrollToAnchor('a', { duration: 300 })
      .catch((error: Error) => error.message)
    await flushPromises()
    await expose(wrapper).scrollToAnchor('a', { duration: 0 })
    expect(await first).toMatch(/interrupted/)
    expect(pageScrollTo).toHaveBeenCalledTimes(2)
  })
  it('内容替换或卸载会让在途定位结束，不留下计时器', async () => {
    vi.useFakeTimers()
    const { pageScrollTo } = installQuery({ naturalTop: 400, scrollTop: 200 })
    const wrapper = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="a">标题</h2>' } })
    await flushPromises()
    const stale = expose(wrapper)
      .scrollToAnchor('a', { duration: 300 })
      .catch((error: Error) => error.message)
    await flushPromises()
    await wrapper.setProps({ content: '' })
    expect(await stale).toMatch(/interrupted/)
    const calls = pageScrollTo.mock.calls.length
    await vi.advanceTimersByTimeAsync(400)
    expect(pageScrollTo.mock.calls.length).toBe(calls)
    const pending = expose(wrapper)
      .scrollToAnchor('heading-1', { duration: 0 })
      .catch((error: Error) => error.message)
    wrapper.unmount()
    expect(await pending).toMatch(/unavailable|not found|interrupted/i)
  })
  it('标题、图片、媒体与表格分别在自己的节点注册锚点', async () => {
    const selectors: string[] = []
    installQuery({ onSelect: (selector) => selectors.push(selector) })
    const wrapper = mount(WdRichText, {
      global,
      props: {
        enableAnchor: true,
        content:
          '<h3 id="head">标题</h3><img id="cover" src="/cover.jpg"><video id="trip" src="/trip.mp4"></video><table><tr><td id="cell"><a href="/x">链接</a></td></tr></table>'
      }
    })
    await flushPromises()
    for (const id of ['head', 'cover', 'trip']) {
      await expect(expose(wrapper).getAnchorRect(id)).resolves.toMatchObject({ top: 400 })
    }
    const unique = new Set(selectors)
    expect(unique.size).toBe(selectors.length)
  })
  it('同页多实例生成互不相同的 DOM id', () => {
    installQuery()
    const first = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="same">标题</h2>' } })
    const second = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="same">标题</h2>' } })
    const one = first.find('.wd-rich-text__h2').attributes('id')
    const two = second.find('.wd-rich-text__h2').attributes('id')
    expect(one).toMatch(/^wd-rt-node-\d+-root$/)
    expect(two).toMatch(/^wd-rt-node-\d+-root$/)
    expect(one).not.toBe(two)
  })
  it('关闭 enableAnchor 后目录清空且定位拒绝', async () => {
    installQuery()
    const wrapper = mount(WdRichText, { global, props: { enableAnchor: true, content: '<h2 id="a">标题</h2>' } })
    await flushPromises()
    expect(expose(wrapper).getHeadings()).toHaveLength(1)
    await wrapper.setProps({ enableAnchor: false })
    await flushPromises()
    expect(expose(wrapper).getHeadings()).toEqual([])
    await expect(expose(wrapper).getAnchorRect('a')).rejects.toThrow('Anchors are unavailable')
    await expect(expose(wrapper).scrollToAnchor('a')).rejects.toThrow()
  })
  it('表格单元格与标题锚点在表格组件自身作用域注册', async () => {
    installQuery()
    const wrapper = mount(WdRichText, {
      global,
      props: {
        enableAnchor: true,
        content: '<table><caption id="cap">标题</caption><tr><td id="cell">A<a href="/x">链接</a></td></tr></table>'
      }
    })
    await flushPromises()
    await expect(expose(wrapper).getAnchorRect('cell')).resolves.toMatchObject({ top: 400 })
    await expect(expose(wrapper).getAnchorRect('cap')).resolves.toMatchObject({ top: 400 })
  })
  it('行内元素锚点挂到文字片段本身', async () => {
    installQuery()
    const wrapper = mount(WdRichText, {
      global,
      props: { enableAnchor: true, content: '<p>前文<span id="inline-anchor">行内锚点</span><a href="/x">链接</a></p>' }
    })
    await flushPromises()
    await expect(expose(wrapper).getAnchorRect('inline-anchor')).resolves.toMatchObject({ top: 400 })
    const segment = wrapper.findAll('.wd-rich-text__text').find((node) => node.attributes('id'))
    expect(segment?.text()).toBe('行内锚点')
  })
})

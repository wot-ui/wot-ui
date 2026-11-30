import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, reactive } from 'vue'
import WdNoticeBar from '../uni_modules/wot-ui-x/components/wd-notice-bar/wd-notice-bar.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import type { NoticeBarExpose } from '../uni_modules/wot-ui-x/components/wd-notice-bar/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

enableAutoUnmount(afterEach)

const tokens = resolveTheme()

function css(element: Element, property: string): string {
  return (element as HTMLElement).style.getPropertyValue(property)
}

function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

interface RectSize {
  width: number
  height: number
}

const state = {
  wrap: { width: 200, height: 20 } as RectSize | null,
  content: { width: 400, height: 20 } as RectSize | null,
  mode: 'ok' as 'ok' | 'throw' | 'null' | 'empty',
  queries: 0
}

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      state.queries++
      const selections: string[] = []
      const query = {
        in() {
          return query
        },
        select(selector: string) {
          selections.push(selector)
          return { boundingClientRect: () => query }
        },
        exec(callback: (rects: unknown) => void) {
          if (state.mode === 'throw') throw new Error('query failed')
          if (state.mode === 'null') {
            callback(null)
            return
          }
          if (state.mode === 'empty') {
            callback([])
            return
          }
          callback([toRect(state.wrap, 0), toRect(state.content, 100)])
        }
      }
      return query
    }
  })
}

function toRect(size: RectSize | null, left: number) {
  if (!size) return null
  return { left, top: 0, width: size.width, height: size.height }
}

beforeEach(() => {
  vi.useFakeTimers()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  state.wrap = { width: 200, height: 20 }
  state.content = { width: 400, height: 20 }
  state.mode = 'ok'
  state.queries = 0
  stubUni()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle() {
  for (let index = 0; index < 12; index++) await nextTick()
}

function mountBar(props: Record<string, unknown> = {}, slots?: Record<string, string>) {
  return mount(WdNoticeBar, { props: { delay: 0, ...props }, slots })
}

function contentElement(wrapper: ReturnType<typeof mountBar>) {
  return wrapper.get('.wd-notice-bar__content').element as HTMLElement
}

function barExpose(wrapper: ReturnType<typeof mountBar>) {
  return wrapper.vm as unknown as NoticeBarExpose
}

describe('NoticeBar 契约（jsdom 仅验证逻辑与结构，不代表 Vapor/原生渲染结果）', () => {
  it('默认类型、内边距、字号、行高、圆角与正文使用具体令牌值', () => {
    const wrapper = mountBar({ scrollable: false, text: '公告内容' })
    expect(wrapper.classes()).toContain('wd-notice-bar')
    expect(wrapper.classes()).toContain('is-warning')
    expect(wrapper.classes()).toContain('wd-notice-bar--ellipse')

    const root = wrapper.element
    expect(css(root, 'padding')).toBe(tokens['notice-bar-padding'])
    expect(css(root, 'font-size')).toBe(tokens['notice-bar-font-size'])
    expect(css(root, 'line-height')).toBe(tokens['notice-bar-line-height'])
    expect(css(root, 'border-radius')).toBe(tokens['notice-bar-radius'])
    expect(css(root, 'background-color')).toBe(normalize('background-color', tokens['notice-bar-warning-bg']))
    expect(css(root, 'color')).toBe(normalize('color', tokens['notice-bar-warning-color']))

    const text = wrapper.get('.wd-notice-bar__text').element
    expect(wrapper.get('.wd-notice-bar__text').text()).toBe('公告内容')
    expect(css(text, 'color')).toBe(normalize('color', tokens['notice-bar-warning-color']))
    expect(css(text, 'font-size')).toBe(tokens['notice-bar-font-size'])
    expect(css(text, 'white-space')).toBe('nowrap')
  })

  it('info、danger 与空 type 使用对应色板；空 type 不生成类型 class', () => {
    const info = mountBar({ type: 'info', scrollable: false })
    expect(info.classes()).toContain('is-info')
    expectThemeBackground(css(info.element, 'background-color'), 'notice-bar-info-bg', normalize('background-color', tokens['notice-bar-info-bg']))
    expect(css(info.element, 'color')).toBe(normalize('color', tokens['notice-bar-info-color']))

    const danger = mountBar({ type: 'danger', scrollable: false })
    expect(danger.classes()).toContain('is-danger')
    expect(css(danger.element, 'background-color')).toBe(normalize('background-color', tokens['notice-bar-danger-bg']))
    expect(css(danger.element, 'color')).toBe(normalize('color', tokens['notice-bar-danger-color']))

    const empty = mountBar({ type: '', scrollable: false })
    expect(empty.classes()).not.toContain('is-')
    expect(css(empty.element, 'background-color')).toBe(normalize('background-color', 'transparent'))
    expect(css(empty.element, 'color')).toBe(normalize('color', tokens['text-main']))
  })

  it('color、backgroundColor 与 customStyle 依次覆盖：customStyle 最后生效', () => {
    const wrapper = mountBar({
      scrollable: false,
      text: '覆盖',
      color: '#123456',
      backgroundColor: '#abcdef',
      customStyle: 'color:rgb(4, 5, 6);font-size:18px;line-height:24px;background-color:rgb(1, 2, 3);'
    })
    expect(css(wrapper.element, 'color')).toBe(normalize('color', 'rgb(4, 5, 6)'))
    expect(css(wrapper.element, 'background-color')).toBe(normalize('background-color', 'rgb(1, 2, 3)'))
    expect(css(wrapper.get('.wd-notice-bar__text').element, 'color')).toBe(normalize('color', 'rgb(4, 5, 6)'))
    expect(css(wrapper.get('.wd-notice-bar__text').element, 'font-size')).toBe('18px')
    expect(css(wrapper.get('.wd-notice-bar__text').element, 'line-height')).toBe('24px')
  })

  it('组件令牌支持 Provider 覆盖，suffix-color 的 inherit 映射到正文色', () => {
    const wrapper = mount({
      render: () =>
        h(
          WdConfigProvider,
          { theme: 'dark', themeVars: { noticeBarWarningBg: '#112233', noticeBarWarningColor: '#445566', noticeBarSuffixColor: '#aabbcc' } },
          () => h(WdNoticeBar, { closable: true, scrollable: false, text: '公告' })
        )
    })
    expect(css(wrapper.get('.wd-notice-bar').element, 'background-color')).toBe(normalize('background-color', '#112233'))
    expect(css(wrapper.get('.wd-notice-bar').element, 'color')).toBe(normalize('color', '#445566'))
    expect(wrapper.findComponent(WdIcon).props('color')).toBe('#aabbcc')

    const inherit = mountBar({ closable: true, scrollable: false, color: '#abcdef' })
    expect(inherit.findComponent(WdIcon).props('color')).toBe('#abcdef')
  })

  it('默认插槽替换正文；未提供插槽时回退到 text', () => {
    const slot = mountBar({ scrollable: false, text: '回退文案' }, { default: '<text class="slot-body">插槽正文</text>' })
    expect(slot.get('.slot-body').text()).toBe('插槽正文')
    expect(slot.find('.wd-notice-bar__text').exists()).toBe(false)

    const fallback = mountBar({ scrollable: false, text: '回退文案' })
    expect(fallback.get('.wd-notice-bar__text').text()).toBe('回退文案')
  })

  it('customClass 追加到根节点，内部类名保持 BEM', () => {
    const wrapper = mountBar({ scrollable: false, customClass: 'page-notice-bar__space' })
    expect(wrapper.classes()).toContain('page-notice-bar__space')
    expect(wrapper.find('.wd-notice-bar__wrap').exists()).toBe(true)
    expect(wrapper.find('.wd-notice-bar__content').exists()).toBe(true)
  })

  it('prefix prop 优先于 prefix 插槽；无 prefix 时插槽生效且不渲染多余图标', () => {
    const both = mountBar({ scrollable: false, prefix: 'sound' }, { prefix: '<text class="slot-prefix">插槽</text>' })
    expect(both.find('.slot-prefix').exists()).toBe(false)
    const icon = both.findComponent(WdIcon)
    expect(icon.exists()).toBe(true)
    expect(icon.props('name')).toBe('sound')
    expect(icon.props('size')).toBe(tokens['notice-bar-prefix-size'])
    expect(icon.props('color')).toBe(tokens['notice-bar-warning-color'])
    expect(css(both.get('.wd-notice-bar__prefix').element, 'margin-right')).toBe(tokens['notice-bar-prefix-margin-right'])

    const slotOnly = mountBar({ scrollable: false }, { prefix: '<text class="slot-prefix">插槽</text>' })
    expect(slotOnly.find('.slot-prefix').exists()).toBe(true)
    expect(slotOnly.findComponent(WdIcon).exists()).toBe(false)
    // 旧版只有 prefix prop 图标带 8px 间距；插槽内容由调用方自行控制外边距。
    expect(css(slotOnly.get('.wd-notice-bar__prefix-slot').element, 'margin-right')).toBe('')
  })

  it('closable 渲染关闭图标；suffix 插槽覆盖默认图标', async () => {
    const wrapper = mountBar({ scrollable: false, closable: true, text: '可关闭' })
    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('name')).toBe('close')
    expect(icon.props('size')).toBe(tokens['notice-bar-suffix-size'])
    expect(icon.props('color')).toBe(tokens['notice-bar-warning-color'])
    expect(css(wrapper.get('.wd-notice-bar__suffix').element, 'margin-left')).toBe(tokens['notice-bar-suffix-margin-left'])

    const withSlot = mountBar({ scrollable: false, closable: true }, { suffix: '<text class="slot-suffix">查看</text>' })
    expect(withSlot.find('.slot-suffix').exists()).toBe(true)
    expect(withSlot.findComponent(WdIcon).exists()).toBe(false)
  })

  it('点击关闭只发一次 close 并隐藏；不会同时触发 click，reset 不重新显示', async () => {
    const wrapper = mountBar({ scrollable: false, closable: true, text: '关闭我' })
    await wrapper.get('.wd-notice-bar__close').trigger('click')
    await nextTick()

    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('click')).toBeUndefined()
    expect(wrapper.find('.wd-notice-bar').exists()).toBe(false)

    barExpose(wrapper).reset()
    await settle()
    expect(wrapper.find('.wd-notice-bar').exists()).toBe(false)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('点击正文上报字符串载荷；数组载荷随轮播索引变化', async () => {
    const single = mountBar({ scrollable: false, text: '只有一条' })
    await single.get('.wd-notice-bar__content').trigger('click')
    expect(single.emitted('click')?.[0]?.[0]).toEqual({ index: 0, text: '只有一条' })

    state.content = { width: 400, height: 60 }
    const array = mountBar({ text: ['a', 'b'], direction: 'vertical' })
    await settle()
    expect(array.findAll('.wd-notice-bar__row')).toHaveLength(3)
    expect(array.get('.wd-notice-bar__content').text()).toBe('aba')

    await array.get('.wd-notice-bar__content').trigger('click')
    expect(array.emitted('click')?.[0]?.[0]).toEqual({ index: 0, text: 'a' })

    await array.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    await vi.advanceTimersByTimeAsync(20)
    await settle()

    await array.get('.wd-notice-bar__content').trigger('click')
    expect(array.emitted('click')?.[1]?.[0]).toEqual({ index: 1, text: 'b' })
    expect(array.emitted('next')?.map((item) => item[0])).toEqual([1])
  })

  it('数组横向轮播：先跳到 wrapWidth + 1，再前进到下一项，末尾回到首项', async () => {
    state.wrap = { width: 50, height: 20 }
    state.content = { width: 100, height: 20 }
    const wrapper = mountBar({ text: ['a', 'b', 'c'], speed: 50 })
    await settle()
    expect(css(contentElement(wrapper), 'transform')).toBe('translateX(-100px)')
    expect(css(contentElement(wrapper), 'transition')).toContain('2s')
    expect(css(contentElement(wrapper), 'transition')).toContain('linear 0s')

    for (let cycle = 0; cycle < 3; cycle++) {
      await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
      expect(css(contentElement(wrapper), 'transform')).toBe('translateX(51px)')
      await vi.advanceTimersByTimeAsync(20)
      await settle()
      expect(css(contentElement(wrapper), 'transform')).toBe('translateX(-100px)')
    }
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1, 2, 0])
    expect(wrapper.get('.wd-notice-bar__content').text()).toBe('a')
  })

  it('竖向多条目按行高推进并在末尾瞬时回到顶部；单条不滚动', async () => {
    state.content = { width: 200, height: 60 }
    const wrapper = mountBar({ text: ['a', 'b'], direction: 'vertical' })
    await settle()
    expect(css(contentElement(wrapper), 'transform')).toBe('translateY(-20px)')

    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    expect(css(contentElement(wrapper), 'transform')).toBe('translateY(-20px)')
    await vi.advanceTimersByTimeAsync(20)
    await settle()
    expect(css(contentElement(wrapper), 'transform')).toBe('translateY(-40px)')

    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    expect(css(contentElement(wrapper), 'transform')).toBe('translateY(0px)')
    await vi.advanceTimersByTimeAsync(20)
    await settle()
    expect(css(contentElement(wrapper), 'transform')).toBe('translateY(-20px)')
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1, 0])

    const single = mountBar({ text: ['唯一'], direction: 'vertical' })
    await settle()
    expect(single.findAll('.wd-notice-bar__row')).toHaveLength(1)
    expect(css(contentElement(single), 'transform')).toBe('translateY(0px)')
    await vi.advanceTimersByTimeAsync(5000)
    expect(single.emitted('next')).toBeUndefined()
  })

  it('scrollable、wrapable 与 direction 决定 class 和容器布局', () => {
    const ellipse = mountBar({ scrollable: false, wrapable: false })
    expect(ellipse.classes()).toContain('wd-notice-bar--ellipse')
    expect(ellipse.get('.wd-notice-bar__content').classes()).toContain('wd-notice-bar__content--ellipsis')
    expect(ellipse.get('.wd-notice-bar__text').classes()).toContain('wd-notice-bar__text--ellipsis')
    expect(css(ellipse.get('.wd-notice-bar__wrap').element, 'height')).toBe(tokens['typography-body-line-height-size-main'])

    const wrap = mountBar({ scrollable: false, wrapable: true })
    expect(wrap.classes()).toContain('wd-notice-bar--wrap')
    expect(wrap.classes()).not.toContain('wd-notice-bar--ellipse')
    expect(css(wrap.get('.wd-notice-bar__wrap').element, 'height')).toBe('')
    expect(wrap.get('.wd-notice-bar__content').classes()).toContain('wd-notice-bar__content--wrap')
    expect(css(wrap.get('.wd-notice-bar__text').element, 'white-space')).toBe('')

    const vertical = mountBar({ direction: 'vertical', text: ['a', 'b'] })
    expect(vertical.classes()).toContain('wd-notice-bar--ellipse')
    expect(vertical.get('.wd-notice-bar__content').classes()).toContain('wd-notice-bar__content--vertical')
  })

  it('reset 停止当前轮播并从首项重播；关闭后调用 reset 不显示也不补发 close', async () => {
    state.content = { width: 400, height: 60 }
    const wrapper = mountBar({ text: ['a', 'b', 'c'], direction: 'vertical' })
    await settle()
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    await vi.advanceTimersByTimeAsync(20)
    await settle()
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1])

    barExpose(wrapper).reset()
    await settle()
    // 3 条文案 + 首条克隆共 4 行，行高 60 / 4 = 15px。
    expect(css(contentElement(wrapper), 'transform')).toBe('translateY(-15px)')
    await wrapper.get('.wd-notice-bar__content').trigger('click')
    expect(wrapper.emitted('click')?.at(-1)?.[0]).toEqual({ index: 0, text: 'a' })

    // reset 之前迟到的结束事件不能推进新一段。
    await wrapper.get('.wd-notice-bar__content').trigger('transitionend', { propertyName: 'transform' })
    expect(wrapper.emitted('next')?.map((item) => item[0])).toEqual([1])
  })

  it('speed 非正、空字符串与空数组都不进入循环，也不写非法样式', async () => {
    const zero = mountBar({ text: ['a', 'b'], direction: 'vertical', speed: 0 })
    await settle()
    expect(css(contentElement(zero), 'transform')).toBe('translateY(0px)')
    await vi.advanceTimersByTimeAsync(5000)
    expect(zero.emitted('next')).toBeUndefined()

    const negative = mountBar({ text: 'abc', speed: -1 })
    await settle()
    expect(css(contentElement(negative), 'transform')).toBe('translateX(0px)')
    await vi.advanceTimersByTimeAsync(5000)
    expect(negative.emitted('next')).toBeUndefined()

    state.content = { width: 0, height: 20 }
    const emptyText = mountBar({ text: '' })
    await settle()
    await vi.advanceTimersByTimeAsync(2000)
    expect(emptyText.emitted('next')).toBeUndefined()
    expect(emptyText.get('.wd-notice-bar__content').attributes('style') || '').not.toMatch(/NaN|undefined|Infinity/)

    state.content = { width: 400, height: 20 }
    const emptyArray = mountBar({ text: [] })
    await settle()
    expect(emptyArray.findAll('.wd-notice-bar__row')).toHaveLength(0)
    expect(emptyArray.get('.wd-notice-bar__content').text()).toBe('')
    await emptyArray.get('.wd-notice-bar__content').trigger('click')
    expect(emptyArray.emitted('click')?.[0]?.[0]).toEqual({ index: 0, text: undefined })
  })

  it('原地修改 text 数组会重新解析条目并回到首项', async () => {
    state.content = { width: 400, height: 60 }
    // 使用响应式数组模拟父级 ref 的原地修改；普通数组绕过 Proxy 不会触发深度监听。
    const list = reactive(['a', 'b'])
    const wrapper = mountBar({ text: list, direction: 'vertical' })
    await settle()
    expect(wrapper.findAll('.wd-notice-bar__row')).toHaveLength(3)

    list.push('c')
    await nextTick()
    await settle()
    expect(wrapper.findAll('.wd-notice-bar__row')).toHaveLength(4)
    expect(css(contentElement(wrapper), 'transform')).toBe('translateY(-15px)')
    await wrapper.get('.wd-notice-bar__content').trigger('click')
    expect(wrapper.emitted('click')?.at(-1)?.[0]).toEqual({ index: 0, text: 'a' })
  })

  it('无效 direction 按横向确定性处理，不产生 NaN 或半截动画', async () => {
    const wrapper = mountBar({ text: ['a', 'b'], direction: 'diagonal' as never })
    await settle()
    // 非法方向按横向处理；默认 scrollable=true，因此不是省略号态。
    expect(wrapper.classes()).not.toContain('wd-notice-bar--ellipse')
    expect(wrapper.get('.wd-notice-bar__content').classes()).not.toContain('wd-notice-bar__content--vertical')
    expect(css(contentElement(wrapper), 'transform')).toBe('translateX(-400px)')
  })
})

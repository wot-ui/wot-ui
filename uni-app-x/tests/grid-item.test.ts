import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdGrid from '../uni_modules/wot-ui-x/components/wd-grid/wd-grid.vue'
import WdGridItem from '../uni_modules/wot-ui-x/components/wd-grid-item/wd-grid-item.vue'
import WdBadge from '../uni_modules/wot-ui-x/components/wd-badge/wd-badge.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.unstubAllGlobals()
})

const tokens = resolveTheme()

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

function styleOf(element: Element) {
  return (element as HTMLElement).style
}

function mountItem(props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
  return mount(WdGridItem, { props, slots })
}

function mountInGrid(gridProps: Record<string, unknown>, itemProps: Record<string, unknown> = {}) {
  return mount(WdGrid, {
    props: gridProps,
    slots: { default: () => h(WdGridItem, { text: '文字', ...itemProps }) }
  })
}

describe('GridItem 图标与文字输出', () => {
  it('默认渲染图标、文字与徽标容器', async () => {
    const wrapper = mountItem({ icon: 'image', text: '文字' })
    await flush()
    expect(wrapper.find('.wd-grid-item__wrapper').exists()).toBe(true)
    expect(wrapper.find('.wd-icon').exists()).toBe(true)
    expect(wrapper.find('.wd-icon__glyph').text()).not.toBe('')
    expect(wrapper.find('.wd-grid-item__text').text()).toBe('文字')
  })

  it('图标尺寸与颜色使用 GridItem 图标令牌，Grid.iconSize 与 iconColor 优先', async () => {
    const fallback = mountItem({ icon: 'image', text: '文字' })
    await flush()
    expect(styleOf(fallback.find('.wd-icon').element).width).toBe(tokens['n-32'])
    expect(styleOf(fallback.find('.wd-icon__glyph').element).color).toBe(normalize('color', tokens['icon-secondary']))

    const overridden = mountInGrid({ iconSize: '40px' }, { icon: 'image', iconColor: '#ff0000' })
    await flush()
    expect(styleOf(overridden.find('.wd-icon').element).width).toBe('40px')
    expect(styleOf(overridden.find('.wd-icon__glyph').element).color).toBe('rgb(255, 0, 0)')
  })

  it('icon 插槽替换默认图标，text 插槽替换文字', async () => {
    const iconSlot = mountItem({ icon: 'image', text: '文字' }, { icon: () => h('view', { class: 'slot-icon' }) })
    await flush()
    expect(iconSlot.find('.slot-icon').exists()).toBe(true)
    expect(iconSlot.find('.wd-icon').exists()).toBe(false)
    expect(iconSlot.find('.wd-grid-item__text').text()).toBe('文字')

    const textSlot = mountItem({ icon: 'image', text: '属性文字' }, { text: () => h('text', { class: 'slot-text' }, '插槽文字') })
    await flush()
    expect(textSlot.find('.slot-text').text()).toBe('插槽文字')
    expect(textSlot.find('.wd-grid-item__text').exists()).toBe(false)
  })

  it('默认插槽完全替换图标与文字组合', async () => {
    const wrapper = mountItem({ icon: 'image', text: '文字' }, { default: () => h('image', { class: 'page-grid__image' }) })
    await flush()
    expect(wrapper.find('.page-grid__image').exists()).toBe(true)
    expect(wrapper.find('.wd-grid-item__wrapper').exists()).toBe(false)
    expect(wrapper.find('.wd-grid-item__text').exists()).toBe(false)
  })

  it('ellipsis 输出省略类与单行截断样式', async () => {
    const wrapper = mountItem({ text: '很长很长的文字', ellipsis: true })
    await flush()
    const text = wrapper.find('.wd-grid-item__text')
    expect(text.classes()).toContain('wd-grid-item__text--ellipsis')
    expect(styleOf(text.element).overflow).toBe('hidden')
    expect(styleOf(text.element).textOverflow).toBe('ellipsis')
    expect(styleOf(text.element).whiteSpace).toBe('nowrap')
  })

  it('customText 与 customIcon 作为外部类名下发到对应节点', async () => {
    const wrapper = mountItem({ icon: 'image', text: '文字', customText: 'page-grid__item-text', customIcon: 'page-grid__item-icon' })
    await flush()
    expect(wrapper.find('.wd-grid-item__text').classes()).toContain('page-grid__item-text')
    expect(wrapper.find('.wd-icon').classes()).toContain('page-grid__item-icon')
  })

  it('无父 Grid 的独立项只保留内容，不设置宽度', async () => {
    const wrapper = mountItem({ icon: 'image', text: '文字' })
    await flush()
    expect(styleOf(wrapper.element).width).toBe('')
    expect(wrapper.find('.wd-grid-item__text').text()).toBe('文字')
  })
})

describe('GridItem 徽标参数合并', () => {
  const badgeOf = (wrapper: ReturnType<typeof mountItem>) => wrapper.findComponent(WdBadge)

  it('未传 badgeProps 时 isDot 为 false、max 补 99、value 空缺', async () => {
    const wrapper = mountItem({ icon: 'image' })
    await flush()
    const props = badgeOf(wrapper).props()
    expect(props.isDot).toBe(false)
    expect(props.max).toBe(99)
    expect(props.value).toBeUndefined()
  })

  it('badgeProps 过滤 undefined 后被显式 false/0 覆盖，且不修改输入对象', async () => {
    const input = { shape: 'square' as const, isDot: true, max: 5, value: 7, showZero: false, bgColor: undefined }
    const snapshot = JSON.parse(JSON.stringify(input))
    const wrapper = mountItem({ icon: 'image', isDot: false, value: 0, badgeProps: input })
    await flush()
    const props = badgeOf(wrapper).props()
    expect(props.shape).toBe('square')
    expect(props.isDot).toBe(false)
    expect(props.value).toBe(0)
    expect(props.max).toBe(5)
    expect(props.showZero).toBe(false)
    expect(input).toEqual(snapshot)
  })

  it('未传 isDot 也以 false 覆盖 badgeProps.isDot=true', async () => {
    const wrapper = mountItem({ icon: 'image', badgeProps: { isDot: true, max: 3 } })
    await flush()
    const props = badgeOf(wrapper).props()
    expect(props.isDot).toBe(false)
    expect(props.max).toBe(3)
  })

  it('显式 max 与 value 覆盖 badgeProps，max 为 0 时保留 0', async () => {
    const zero = mountItem({ icon: 'image', max: 0, value: 100, badgeProps: { max: 9 } })
    await flush()
    expect(badgeOf(zero).props().max).toBe(0)
    expect(badgeOf(zero).props().value).toBe(100)

    const merged = mountItem({ icon: 'image', max: 99, value: 100 })
    await flush()
    expect(badgeOf(merged).props().max).toBe(99)
    expect(badgeOf(merged).props().value).toBe(100)
  })
})

describe('GridItem 点击与导航契约', () => {
  it('clickable 为 false 时不 emit、不导航', async () => {
    const navigateTo = vi.fn()
    vi.stubGlobal('uni', { navigateTo })
    const wrapper = mountInGrid({ clickable: false }, { url: '/pages/button/index' })
    await flush()
    await wrapper.find('.wd-grid-item').trigger('click')
    expect(wrapper.findComponent(WdGridItem).emitted('click')).toBeFalsy()
    expect(navigateTo).not.toHaveBeenCalled()
  })

  it('clickable 为 true 时无载荷 click 恰一次，且先于导航', async ({ onTestFinished }) => {
    const originalUni = Object.getOwnPropertyDescriptor(globalThis, 'uni')
    onTestFinished(() => {
      expect(Object.getOwnPropertyDescriptor(globalThis, 'uni')).toEqual(originalUni)
    })
    const calls: string[] = []
    const emitted: { current?: () => unknown[] | undefined } = {}
    const navigateTo = vi.fn(() => calls.push(`click-events:${emitted.current?.()?.length ?? 0}`))
    vi.stubGlobal('uni', { navigateTo })
    const wrapper = mountInGrid({ clickable: true }, { url: '/pages/button/index' })
    await flush()
    const item = wrapper.findComponent(WdGridItem)
    emitted.current = () => item.emitted('click')
    await wrapper.find('.wd-grid-item').trigger('click')
    expect(item.emitted('click')).toHaveLength(1)
    expect(item.emitted('click')?.[0]).toEqual([])
    expect(calls).toEqual(['click-events:1'])
    expect(navigateTo).toHaveBeenCalledWith({ url: '/pages/button/index' })
  })

  it('空 url 只 emit 不导航', async () => {
    const navigateTo = vi.fn()
    vi.stubGlobal('uni', { navigateTo, redirectTo: vi.fn(), switchTab: vi.fn(), reLaunch: vi.fn() })
    const wrapper = mountInGrid({ clickable: true }, {})
    await flush()
    await wrapper.find('.wd-grid-item').trigger('click')
    expect(wrapper.findComponent(WdGridItem).emitted('click')).toHaveLength(1)
    expect(navigateTo).not.toHaveBeenCalled()
  })

  it('四种 linkType 调用对应 uni API 并传 url', async () => {
    const api = { navigateTo: vi.fn(), redirectTo: vi.fn(), switchTab: vi.fn(), reLaunch: vi.fn() }
    vi.stubGlobal('uni', api)
    for (const linkType of ['navigateTo', 'redirectTo', 'switchTab', 'reLaunch'] as const) {
      const wrapper = mountInGrid({ clickable: true }, { url: '/pages/button/index', linkType })
      await flush()
      await wrapper.find('.wd-grid-item').trigger('click')
      expect(api[linkType]).toHaveBeenLastCalledWith({ url: '/pages/button/index' })
    }
    expect(api.navigateTo).toHaveBeenCalledTimes(1)
    expect(api.redirectTo).toHaveBeenCalledTimes(1)
    expect(api.switchTab).toHaveBeenCalledTimes(1)
    expect(api.reLaunch).toHaveBeenCalledTimes(1)
  })

  it('无父 Grid 时保留旧版可点击与可导航意图', async () => {
    const navigateTo = vi.fn()
    vi.stubGlobal('uni', { navigateTo })
    const wrapper = mountItem({ text: '文字', url: '/pages/button/index' })
    await flush()
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(navigateTo).toHaveBeenCalledWith({ url: '/pages/button/index' })
  })

  it('hoverClass 仅 clickable 时生效，自定义值优先', async () => {
    const enabled = mountInGrid({ clickable: true }, {})
    await flush()
    expect(enabled.find('.wd-grid-item__content').attributes('hover-class')).toBe('wd-grid-item__content--hover')

    const custom = mountInGrid({ clickable: true, hoverClass: 'my-hover' }, {})
    await flush()
    expect(custom.find('.wd-grid-item__content').attributes('hover-class')).toBe('my-hover')

    const disabled = mountInGrid({ clickable: false }, {})
    await flush()
    expect(disabled.find('.wd-grid-item__content').attributes('hover-class')).toBe('')
  })

  it('按下时用 hover 背景令牌，松开恢复，非 clickable 不反馈', async () => {
    vi.stubGlobal('uni', {})
    const wrapper = mountInGrid({ clickable: true }, { icon: 'image', text: '文字' })
    await flush()
    const content = wrapper.find('.wd-grid-item__content')
    expectThemeBackground(styleOf(content.element).backgroundColor, 'grid-item-bg', normalize('background-color', tokens['filled-oppo']))
    await wrapper.find('.wd-grid-item').trigger('touchstart')
    expect(wrapper.find('.wd-grid-item__content').classes()).toContain('wd-grid-item__content--hover')
    expectThemeBackground(styleOf(content.element).backgroundColor, 'grid-item-hover-bg', normalize('background-color', tokens['opac-2_04']))
    await wrapper.find('.wd-grid-item').trigger('touchend')
    expect(wrapper.find('.wd-grid-item__content').classes()).not.toContain('wd-grid-item__content--hover')
    expectThemeBackground(styleOf(content.element).backgroundColor, 'grid-item-bg', normalize('background-color', tokens['filled-oppo']))

    const disabled = mountInGrid({ clickable: false }, {})
    await flush()
    await disabled.find('.wd-grid-item').trigger('touchstart')
    expect(disabled.find('.wd-grid-item__content').classes()).not.toContain('wd-grid-item__content--hover')
    expectThemeBackground(
      styleOf(disabled.find('.wd-grid-item__content').element).backgroundColor,
      'grid-item-bg',
      normalize('background-color', tokens['filled-oppo'])
    )
  })

  it('暗色主题的 hover 背景使用局部映射值', async () => {
    vi.stubGlobal('uni', {})
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: () => h(WdGrid, { clickable: true }, { default: () => h(WdGridItem, { icon: 'image', text: '文字' }) }) }
    })
    await flush()
    await wrapper.find('.wd-grid-item').trigger('touchstart')
    expectThemeBackground(
      styleOf(wrapper.find('.wd-grid-item__content').element).backgroundColor,
      'grid-item-hover-bg',
      normalize('background-color', '#FFFFFF0A')
    )
  })
})

describe('GridItem 最近父级与嵌套隔离', () => {
  it('嵌套 Grid 的成员按自己的列数布局，不注册到外层', async () => {
    const wrapper = mount(WdGrid, {
      props: { column: 2, gutter: 10 },
      slots: {
        default: () => [
          h(WdGridItem, { key: 'outer', text: '外层' }),
          h(
            WdGrid,
            { key: 'inner', column: 3 },
            {
              default: () => [
                h(WdGridItem, { key: 'i1', text: '内1' }),
                h(WdGridItem, { key: 'i2', text: '内2' }),
                h(WdGridItem, { key: 'i3', text: '内3' })
              ]
            }
          )
        ]
      }
    })
    await flush()
    const outer = wrapper.find('.wd-grid > .wd-grid__body > .wd-grid-item')
    expect(styleOf(outer.element).width).toBe('50%')
    const inner = wrapper.findAll('.wd-grid__body .wd-grid__body .wd-grid-item')
    expect(inner).toHaveLength(3)
    for (const item of inner) expect(parseFloat(styleOf(item.element).width)).toBeCloseTo(100 / 3, 3)
    // 外层只有 1 个直接成员，第二行间距不会因为内层成员而误加
    expect(styleOf(outer.element).marginTop).toBe('')
  })
})

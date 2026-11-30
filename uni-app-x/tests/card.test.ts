import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdCard from '../uni_modules/wot-ui-x/components/wd-card/wd-card.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { expectedBackground } from './theme-pilot/platform'

enableAutoUnmount(afterEach)

const tokens = resolveTheme()

type StyleHost = { element: Element }

/** jsdom 会把内联样式解析进 CSSOM，这里按属性读取以避开格式归一化。 */
function css(target: StyleHost, property: string): string {
  return (target.element as HTMLElement).style.getPropertyValue(property)
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb()/rgba() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

describe('Card 标题、内容与底部插槽契约', () => {
  it('无 title 且无插槽时不渲染标题区，也不渲染 footer 区', () => {
    const wrapper = mount(WdCard)
    expect(wrapper.classes()).toContain('wd-card')
    expect(wrapper.find('.wd-card__title').exists()).toBe(false)
    expect(wrapper.find('.wd-card__footer').exists()).toBe(false)
    expect(wrapper.find('.wd-card__content').exists()).toBe(true)
  })

  it('title 文本渲染在显式 text 节点，字号、行高、字重和颜色来自旧版映射', () => {
    const wrapper = mount(WdCard, { props: { title: '岳阳楼记' } })
    const title = wrapper.find('.wd-card__title-text')
    expect(title.exists()).toBe(true)
    expect(title.text()).toBe('岳阳楼记')
    expect(css(title, 'color')).toBe(normalize('color', tokens['text-main']))
    expect(css(title, 'font-size')).toBe('18px')
    expect(css(title, 'line-height')).toBe(tokens['typography-body-line-height-size-main'])
    expect(css(title, 'font-weight')).toBe(tokens['font-weight-medium'])
    expect(css(wrapper.find('.wd-card__title'), 'padding')).toBe('12px 16px')
  })

  it('title 插槽优先于 title 文本，两者同时存在时不渲染文本节点', () => {
    const wrapper = mount(WdCard, {
      props: { title: '岳阳楼记' },
      slots: { title: () => h('view', { class: 'slot-title' }, '自定义标题') }
    })
    expect(wrapper.find('.wd-card__title').exists()).toBe(true)
    expect(wrapper.find('.slot-title').exists()).toBe(true)
    expect(wrapper.find('.wd-card__title-text').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('岳阳楼记')
  })

  it('空字符串 title 视为无标题；title 从无到有再清空时标题区同步增删', async () => {
    const empty = mount(WdCard, { props: { title: '' } })
    expect(empty.find('.wd-card__title').exists()).toBe(false)

    const wrapper = mount(WdCard)
    expect(wrapper.find('.wd-card__title').exists()).toBe(false)
    await wrapper.setProps({ title: '生活记录' })
    expect(wrapper.find('.wd-card__title').exists()).toBe(true)
    expect(wrapper.find('.wd-card__title-text').text()).toBe('生活记录')
    await wrapper.setProps({ title: '' })
    expect(wrapper.find('.wd-card__title').exists()).toBe(false)
  })

  it('默认插槽是内容区，footer 插槽单独渲染并带顶部分割线', () => {
    const wrapper = mount(WdCard, {
      slots: {
        default: () => h('text', { class: 'slot-content' }, '至若春和景明'),
        footer: () => h('text', { class: 'slot-footer' }, '阅读全文')
      }
    })
    const content = wrapper.find('.wd-card__content')
    expect(content.find('.slot-content').exists()).toBe(true)
    expect(content.text()).toBe('至若春和景明')
    expect(content.find('.slot-footer').exists()).toBe(false)

    const footer = wrapper.find('.wd-card__footer')
    expect(footer.exists()).toBe(true)
    expect(footer.text()).toBe('阅读全文')
    const border = footer.find('.wd-card__footer-border')
    expect(border.exists()).toBe(true)
    expect(css(border, 'left')).toBe('12px')
    expect(css(border, 'right')).toBe('12px')
    expect(css(border, 'background-color')).toBe(normalize('background-color', tokens['border-main']))
  })

  it('只提供 footer 插槽时仍不渲染标题区', () => {
    const wrapper = mount(WdCard, { slots: { footer: () => h('text', '底部') } })
    expect(wrapper.find('.wd-card__title').exists()).toBe(false)
    expect(wrapper.find('.wd-card__footer').exists()).toBe(true)
  })
})

describe('Card 普通与 rectangle 布局差异', () => {
  it('普通卡片保留左右 16px 外边距、8px 圆角、阴影和内容区内边距', () => {
    const wrapper = mount(WdCard)
    expect(wrapper.classes()).not.toContain('wd-card--rectangle')
    expect(css(wrapper, 'margin-left')).toBe('16px')
    expect(css(wrapper, 'margin-right')).toBe('16px')
    expect(css(wrapper, 'margin-bottom')).toBe('16px')

    const body = wrapper
    expect(css(body, 'background-color')).toBe(expectedBackground('card-bg', tokens['filled-oppo']))
    expect(css(body, 'border-radius')).toBe(tokens['radius-large'])
    expect(css(body, 'box-shadow')).toBe(normalize('box-shadow', tokens['card-shadow']))

    const content = wrapper.find('.wd-card__content')
    expect(css(content, 'padding')).toBe('10px 12px')
    expect(css(content, 'color')).toBe(normalize('color', tokens['text-secondary']))
    expect(css(content, 'font-size')).toBe(tokens['typography-body-size-main'])
    expect(wrapper.find('.wd-card__content-border').exists()).toBe(false)
  })

  it('rectangle 去掉左右外边距、圆角与阴影，并给内容区加上边框', () => {
    const wrapper = mount(WdCard, { props: { type: 'rectangle' } })
    expect(wrapper.classes()).toContain('wd-card--rectangle')
    // rectangle 的左右外边距、圆角与阴影由 SCSS 修饰类固定，逻辑层不再写内联。
    expect(css(wrapper, 'margin-left')).toBe('')
    expect(css(wrapper, 'margin-right')).toBe('')
    expect(css(wrapper, 'margin-bottom')).toBe('16px')

    const body = wrapper
    expect(css(body, 'border-radius')).toBe('')
    expect(css(body, 'box-shadow')).toBe('')

    const border = wrapper.find('.wd-card__content-border')
    expect(border.exists()).toBe(true)
    expect(css(border, 'left')).toBe('12px')
    expect(css(border, 'right')).toBe('12px')
    expect(css(border, 'background-color')).toBe(normalize('background-color', tokens['border-main']))
  })

  it('rectangle 但未提供 footer 时不渲染底部区域和分割线', () => {
    const wrapper = mount(WdCard, { props: { type: 'rectangle', title: '精彩瞬间' } })
    expect(wrapper.find('.wd-card__footer').exists()).toBe(false)
    expect(wrapper.find('.wd-card__footer-border').exists()).toBe(false)
  })
})

describe('Card 自定义类名、样式与动态更新', () => {
  it('custom-class / custom-style 追加到根节点，custom-title/content/footer-class 落到对应容器', () => {
    const wrapper = mount(WdCard, {
      props: {
        title: '宠物档案',
        customClass: 'page-card__card',
        customStyle: 'opacity:0.5;',
        customTitleClass: 'page-card__title',
        customContentClass: 'page-card__content',
        customFooterClass: 'page-card__footer'
      },
      slots: { footer: () => h('text', '分享') }
    })
    expect(wrapper.classes()).toContain('page-card__card')
    expect(css(wrapper, 'opacity')).toBe('0.5')
    expect(wrapper.find('.wd-card__title').classes()).toContain('page-card__title')
    expect(wrapper.find('.wd-card__content').classes()).toContain('page-card__content')
    expect(wrapper.find('.wd-card__footer').classes()).toContain('page-card__footer')
  })

  it('未知 type 按普通卡片渲染，不生成未知修饰类', () => {
    const wrapper = mount(WdCard, { props: { type: 'foo' as never } })
    expect(wrapper.classes()).not.toContain('wd-card--foo')
    expect(css(wrapper, 'margin-left')).toBe('16px')
    expect(css(wrapper, 'margin-right')).toBe('16px')
    expect(wrapper.find('.wd-card__content-border').exists()).toBe(false)
  })

  it('title 与默认插槽内容更新后同步刷新', async () => {
    const content = ref('初始内容')
    const wrapper = mount(WdCard, {
      props: { title: '初始标题' },
      slots: { default: () => h('text', content.value) }
    })
    expect(wrapper.find('.wd-card__content').text()).toBe('初始内容')

    content.value = '更新后的内容'
    await nextTick()
    expect(wrapper.find('.wd-card__content').text()).toBe('更新后的内容')

    await wrapper.setProps({ title: '更新后的标题' })
    expect(wrapper.find('.wd-card__title-text').text()).toBe('更新后的标题')
  })
})

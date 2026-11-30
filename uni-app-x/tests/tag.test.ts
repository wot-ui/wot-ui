import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import WdTag from '../uni_modules/wot-ui-x/components/wd-tag/wd-tag.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { expectedBackground } from './theme-pilot/platform'

// 生成的准入开关可替换：空集合代表「SCSS 未准入，逻辑层输出具体主题值」。
const enabled = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: enabled }))
function enable(token: string, property: string, consumer: string, selector: string) {
  enabled.add([consumer, token, property, selector].join('|'))
}
enableAutoUnmount(afterEach)
afterEach(() => {
  enabled.clear()
  vi.useRealTimers()
})

const root = (wrapper: { get: (selector: string) => { element: HTMLElement } }) => wrapper.get('.wd-tag').element

describe('Tag 展示态契约', () => {
  it('默认 dark variant、default 尺寸与 info 色板', () => {
    const wrapper = mount(WdTag, { slots: { default: '标签' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-tag', 'is-default', 'is-dark']))
    expect(wrapper.get('.wd-tag__text').text()).toBe('标签')
    // default 类型复用 info 色板；dark 变体的文字为 tag-color。
    expect(root(wrapper).style.backgroundColor).toBe('rgb(134, 138, 156)')
    expect(wrapper.get<HTMLElement>('.wd-tag__text').element.style.color).toBe('rgb(255, 255, 255)')
    expect(root(wrapper).style.padding).toBe('3px 6px')
    expect(root(wrapper).style.borderRadius).toBe('2px')
    // 默认无边框由 SCSS 基础类承担，未挂 plain/dashed 修饰类。
    expect(root(wrapper).style.borderWidth).toBe('')
    expect(wrapper.classes()).not.toContain('wd-tag--plain')
    expect(wrapper.get<HTMLElement>('.wd-tag__text').element.style.fontSize).toBe('12px')
  })

  it('light 变体使用浅色背景与类型文字色，类型覆盖完整色板', () => {
    const wrapper = mount(WdTag, { props: { type: 'primary', variant: 'light' }, slots: { default: '标签' } })
    const tokens = resolveTheme()
    expect(root(wrapper).style.backgroundColor).toBe(expectedBackground('tag-primary-light-bg', tokens['tag-primary-light-bg']))
    const solid = mount(WdTag, { props: { type: 'primary', variant: 'dark' } })
    expect(root(solid).style.backgroundColor).toBe(expectedBackground('tag-primary-bg', tokens['tag-primary-bg']))
    expect(wrapper.get<HTMLElement>('.wd-tag__text').element.style.color).toBe('rgb(28, 100, 253)')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['is-primary', 'is-light']))
    const cyan = mount(WdTag, { props: { type: 'cyan', variant: 'dark' }, slots: { default: '青色' } })
    expect(root(cyan).style.backgroundColor).toBe('rgb(34, 184, 207)')
  })

  it('plain/dashed 使用 SCSS 变体类输出真实边框，text 变体无边框', () => {
    const plain = mount(WdTag, { props: { type: 'primary', variant: 'plain' }, slots: { default: '标签' } })
    // 透明背景与边框形态由修饰类承担；边框色仍是未准入落点的具体主题值。
    expect(plain.classes()).toContain('wd-tag--plain')
    expect(root(plain).style.backgroundColor).toBe('')
    expect(root(plain).style.borderWidth).toBe('')
    expect(root(plain).style.borderStyle).toBe('')
    expect(root(plain).style.borderColor).toBe('rgb(28, 100, 253)')
    const dashed = mount(WdTag, { props: { type: 'danger', variant: 'dashed' }, slots: { default: '标签' } })
    expect(dashed.classes()).toContain('wd-tag--dashed')
    expect(root(dashed).style.borderColor).toBe('rgb(241, 70, 70)')
    const text = mount(WdTag, { props: { type: 'success', variant: 'text' }, slots: { default: '标签' } })
    expect(text.classes()).toContain('wd-tag--text')
    expect(root(text).style.borderWidth).toBe('')
    expect(root(text).style.backgroundColor).toBe('')
    expect(text.get<HTMLElement>('.wd-tag__text').element.style.color).toBe('rgb(18, 184, 134)')
  })

  it('尺寸、圆角与标记按令牌解析，mark 优先于 round', () => {
    const small = mount(WdTag, { props: { size: 'small' }, slots: { default: '标签' } })
    expect(root(small).style.padding).toBe('0px 4px')
    expect(small.get<HTMLElement>('.wd-tag__text').element.style.fontSize).toBe('11px')
    const large = mount(WdTag, { props: { size: 'large', round: true }, slots: { default: '标签' } })
    expect(root(large).style.padding).toBe('3px 12px')
    expect(root(large).style.borderRadius).toBe('9999px')
    expect(large.classes()).toContain('is-round')
    const mark = mount(WdTag, { props: { mark: true }, slots: { default: '标签' } })
    expect(root(mark).style.borderRadius).toBe('8px 4px')
    expect(mark.classes()).toContain('is-mark')
    const both = mount(WdTag, { props: { mark: true, round: true }, slots: { default: '标签' } })
    expect(root(both).style.borderRadius).toBe('8px 4px')
  })

  it('color 覆盖文字色，bgColor 在实心变体覆盖背景、在镂空变体只覆盖边框', () => {
    const solid = mount(WdTag, { props: { type: 'primary', color: '#123456', bgColor: '#abcdef' }, slots: { default: '标签' } })
    expect(solid.get<HTMLElement>('.wd-tag__text').element.style.color).toBe('rgb(18, 52, 86)')
    expect(root(solid).style.backgroundColor).toBe('rgb(171, 205, 239)')
    const plain = mount(WdTag, { props: { type: 'primary', variant: 'plain', bgColor: '#abcdef' }, slots: { default: '标签' } })
    // 镂空形态的背景由 SCSS 固定为透明，bgColor 只影响边框。
    expect(root(plain).style.backgroundColor).toBe('')
    expect(plain.classes()).toContain('wd-tag--plain')
    expect(root(plain).style.borderColor).toBe('rgb(171, 205, 239)')
  })

  it('icon 属性与 icon 插槽互斥，插槽优先', () => {
    const withIcon = mount(WdTag, { props: { icon: 'clock-circle' }, slots: { default: '标签' } })
    expect(withIcon.find('.wd-tag__icon').exists()).toBe(true)
    const withSlot = mount(WdTag, {
      props: { icon: 'clock-circle' },
      slots: { default: '标签', icon: () => h('text', '自定义图标') }
    })
    expect(withSlot.get('.wd-tag__icon').text()).toBe('自定义图标')
  })
})

describe('Tag 事件与动态输入', () => {
  it('根节点点击上报 click；关闭只上报 close 且不冒泡成 click', async () => {
    const wrapper = mount(WdTag, { props: { type: 'primary', closable: true }, slots: { default: '标签' } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    await wrapper.get('.wd-tag__close').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    // close 不应冒泡成根 click：否则消费者会误触发跳转等点击回调。
    expect(wrapper.emitted('click')).toHaveLength(1)
    // 组件不自动删除标签，展示态保持。
    expect(wrapper.get('.wd-tag__text').text()).toBe('标签')
  })

  it('点击添加入口切换到原生输入框，且不冒泡成根 click', async () => {
    const wrapper = mount(WdTag, { props: { dynamic: true, type: 'primary' } })
    expect(wrapper.get('.wd-tag__add').text()).toContain('新增标签')
    await wrapper.get('.wd-tag__add').trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
    const input = wrapper.get('input')
    expect(input.attributes('placeholder')).toBe('请输入')
    // 输入态只有一个原生叶子 input，不再保留展示态节点。
    expect(wrapper.element.children).toHaveLength(1)
    expect(wrapper.element.children[0].tagName).toBe('INPUT')
    expect(wrapper.find('.wd-tag__add').exists()).toBe(false)
  })

  it('confirm 上报 { value } 并回到展示态，空值同样上报', async () => {
    const wrapper = mount(WdTag, { props: { dynamic: true } })
    await wrapper.get('.wd-tag__add').trigger('click')
    const input = wrapper.get('input').element
    input.dispatchEvent(new CustomEvent('input', { detail: { value: '新增标签' } }))
    await wrapper.vm.$nextTick()
    input.dispatchEvent(new CustomEvent('confirm', { detail: { value: '新增标签' } }))
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual({ value: '新增标签' })
    expect(wrapper.find('input').exists()).toBe(false)
    await wrapper.get('.wd-tag__add').trigger('click')
    wrapper.get('input').element.dispatchEvent(new CustomEvent('confirm', { detail: {} }))
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('confirm')?.[1]?.[0]).toEqual({ value: '' })
  })

  it('失焦只退出输入态，不产生 confirm；重新进入时清空输入', async () => {
    const wrapper = mount(WdTag, { props: { dynamic: true } })
    await wrapper.get('.wd-tag__add').trigger('click')
    wrapper.get('input').element.dispatchEvent(new CustomEvent('input', { detail: { value: '草稿' } }))
    await wrapper.vm.$nextTick()
    await wrapper.get('input').trigger('blur')
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.emitted('confirm')).toBeUndefined()
    await wrapper.get('.wd-tag__add').trigger('click')
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('')
  })

  it('dynamic 时忽略默认插槽，只渲染添加入口', () => {
    const wrapper = mount(WdTag, { props: { dynamic: true }, slots: { default: '被忽略' } })
    expect(wrapper.text()).not.toContain('被忽略')
    expect(wrapper.get('.wd-tag__add').text()).toContain('新增标签')
  })
})

describe('Tag 与 ConfigProvider 的优先级', () => {
  it('显式 props 覆盖 Provider，显式 false 不被覆盖', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { tag: { round: true, size: 'large', variant: 'light' } },
      slots: { default: () => h(WdTag, { round: false, type: 'primary' }, { default: () => '标签' }) }
    })
    const tag = wrapper.findComponent(WdTag)
    expect(tag.classes()).not.toContain('is-round')
    expect(tag.classes()).toEqual(expect.arrayContaining(['is-large', 'is-light']))
    expect(tag.get<HTMLElement>('.wd-tag').element.style.borderRadius).toBe('2px')
    expect(tag.get<HTMLElement>('.wd-tag').element.style.padding).toBe('3px 6px')
  })

  it('未传 props 时继承 Provider；嵌套 Provider 未提供的字段保持父级值', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { tag: { round: true, size: 'large' } },
      slots: {
        default: () => h(WdConfigProvider, { tag: { size: 'medium' } }, { default: () => h(WdTag, {}, { default: () => '标签' }) })
      }
    })
    const tag = wrapper.findComponent(WdTag)
    expect(tag.classes()).toEqual(expect.arrayContaining(['is-round', 'is-medium']))
    expect(tag.get<HTMLElement>('.wd-tag').element.style.padding).toBe('1px 8px')
    expect(tag.get<HTMLElement>('.wd-tag').element.style.borderRadius).toBe('9999px')
  })

  it('嵌套 Provider 的 round:false 覆盖父级；undefined 字段不抹除父级配置', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { tag: { round: true, size: 'large' } },
      slots: {
        default: () => h(WdConfigProvider, { tag: { round: false, size: undefined } }, { default: () => h(WdTag, {}, { default: () => '标签' }) })
      }
    })
    const tag = wrapper.findComponent(WdTag)
    expect(tag.classes()).not.toContain('is-round')
    expect(tag.classes()).toContain('is-large')
    expect(tag.get<HTMLElement>('.wd-tag').element.style.borderRadius).toBe('2px')
  })

  it('外部类与根样式绑定到根节点', () => {
    const wrapper = mount(WdTag, { props: { customClass: 'outer', customStyle: 'margin-left:8px;' }, slots: { default: '标签' } })
    expect(wrapper.classes()).toContain('outer')
    expect(wrapper.element.style.marginLeft).toBe('8px')
  })
})

describe('Tag SCSS 准入开关（不代表真实绘制）', () => {
  it('启用后内联让位给平坦修饰类，显式 color 仍优先', () => {
    enable('tag-default-padding', 'padding', 'tag.main', '.wd-tag--default-padding')
    enable('tag-radius', 'border-radius', 'tag.main', '.wd-tag--radius')
    enable('tag-info-bg', 'background-color', 'tag.main', '.wd-tag--info-bg')
    enable('tag-color', 'color', 'tag.main', '.wd-tag__text--color')
    enable('tag-default-font-size', 'font-size', 'tag.text', '.wd-tag__text--default-font-size')
    const wrapper = mount(WdTag, { slots: { default: '标签' } })
    const rootElement = root(wrapper)
    expect(rootElement.style.padding).toBe('')
    expect(rootElement.style.borderRadius).toBe('')
    expect(rootElement.style.backgroundColor).toBe('')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-tag--default-padding', 'wd-tag--radius', 'wd-tag--info-bg']))
    const text = wrapper.get<HTMLElement>('.wd-tag__text')
    expect(text.classes()).toEqual(expect.arrayContaining(['wd-tag__text--color', 'wd-tag__text--default-font-size']))
    expect(text.element.style.color).toBe('')
    expect(text.element.style.fontSize).toBe('')
    // 未单独启用的属性仍保留具体值。
    expect(text.element.style.lineHeight).toBe('18px')
    const explicit = mount(WdTag, { props: { color: '#123456' }, slots: { default: '标签' } })
    expect(explicit.get('.wd-tag__text').classes()).not.toContain('wd-tag__text--color')
    expect(explicit.get<HTMLElement>('.wd-tag__text').element.style.color).toBe('rgb(18, 52, 86)')
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import WdEmpty from '../uni_modules/wot-ui-x/components/wd-empty/wd-empty.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
})

const root = (wrapper: { get: (selector: string) => { element: HTMLElement } }) => wrapper.get('.wd-empty').element
const iconProps = (wrapper: { findComponent: (component: unknown) => { props: () => Record<string, unknown> } }) =>
  wrapper.findComponent(WdIcon).props()

describe('Empty 契约（jsdom 只验证逻辑与结构，不代表 Vapor/原生渲染结果）', () => {
  it('默认 icon 为 empty、尺寸 98px、颜色取自 icon-disabled，空 tip 不生成文本节点', () => {
    const wrapper = mount(WdEmpty)
    expect(wrapper.classes()).toContain('wd-empty')
    expect(iconProps(wrapper).name).toBe('empty')
    expect(iconProps(wrapper).size).toBe('98px')
    expect(iconProps(wrapper).color).toBe('#C9CBD4FF')
    expect(wrapper.find('.wd-empty__text').exists()).toBe(false)
    // 没有 image/bottom 插槽时，根节点下只有默认图标一个节点，不留空文本或空插槽包装。
    expect(wrapper.element.children).toHaveLength(1)
    expect(root(wrapper).style.paddingBottom).toBe('24px')
  })

  it('tip 非空时渲染居中文案，字号、行高、间距与字重按旧 SCSS 令牌解析', () => {
    const wrapper = mount(WdEmpty, { props: { tip: '当前搜索无结果' } })
    const container = wrapper.get<HTMLElement>('.wd-empty__text')
    const text = wrapper.get<HTMLElement>('.wd-empty__text-content')
    expect(text.text()).toBe('当前搜索无结果')
    // 间距在文本容器上（旧版同样作用在 view），字号/行高/字重/颜色在原生 text 上。
    expect(container.element.style.marginTop).toBe('12px')
    expect(text.element.style.fontSize).toBe('16px')
    expect(text.element.style.lineHeight).toBe('24px')
    expect(text.element.style.fontWeight).toBe('600')
    expect(text.element.style.color).toBe('rgb(29, 31, 41)')
  })

  it('icon 与 tip 可动态更新，tip 清空后文本节点被移除', async () => {
    const wrapper = mount(WdEmpty, { props: { icon: 'no-wifi', tip: '当前网络不可用' } })
    expect(iconProps(wrapper).name).toBe('no-wifi')
    await wrapper.setProps({ icon: 'no-content', tip: '暂无内容' })
    expect(iconProps(wrapper).name).toBe('no-content')
    expect(wrapper.get('.wd-empty__text-content').text()).toBe('暂无内容')
    await wrapper.setProps({ tip: '' })
    expect(wrapper.find('.wd-empty__text').exists()).toBe(false)
  })

  it('iconSize 保留旧真值判断：数字 0 回退 98px，字符串 0 进入 0px', async () => {
    const wrapper = mount(WdEmpty)
    await wrapper.setProps({ iconSize: 140 })
    expect(iconProps(wrapper).size).toBe('140px')
    await wrapper.setProps({ iconSize: '140' })
    expect(iconProps(wrapper).size).toBe('140px')
    await wrapper.setProps({ iconSize: '10rpx' })
    expect(iconProps(wrapper).size).toBe('10rpx')
    await wrapper.setProps({ iconSize: '' })
    expect(iconProps(wrapper).size).toBe('98px')
    await wrapper.setProps({ iconSize: 0 })
    expect(iconProps(wrapper).size).toBe('98px')
    await wrapper.setProps({ iconSize: '0' })
    expect(iconProps(wrapper).size).toBe('0px')
  })

  it('image 插槽优先于默认图标，且不再渲染 icon 节点', () => {
    const wrapper = mount(WdEmpty, {
      props: { icon: 'no-result', tip: '插槽图片' },
      slots: { image: () => h('text', { class: 'custom-image' }, '自定义图片') }
    })
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    expect(wrapper.get('.custom-image').text()).toBe('自定义图片')
    // 插槽内容直接位于根节点下，没有额外包装层。
    expect(wrapper.element.children[0].className).toBe('custom-image')
  })

  it('bottom 插槽只在有内容时出现，内容直接挂在根节点下', () => {
    const empty = mount(WdEmpty)
    expect(empty.element.children).toHaveLength(1)
    const wrapper = mount(WdEmpty, {
      props: { tip: '当前搜索无结果' },
      slots: { bottom: () => h('view', { class: 'custom-bottom' }, '重新加载') }
    })
    expect(wrapper.get('.custom-bottom').text()).toBe('重新加载')
    // 图标 + 文案 + 底部内容，三者都是根节点的直接子节点，没有额外包装。
    expect(wrapper.element.children).toHaveLength(3)
    expect(wrapper.element.children[2].className).toBe('custom-bottom')
  })

  it('icon 传入图片路径时由 x Icon 渲染 image，而不是字形', () => {
    const wrapper = mount(WdEmpty, { props: { icon: '/static/deepseek-round-4/01/black-mao.png', tip: '查看我的头像' } })
    const image = wrapper.get('image')
    expect(image.attributes('src')).toBe('/static/deepseek-round-4/01/black-mao.png')
    expect(wrapper.find('.wd-icon__glyph').exists()).toBe(false)
  })

  it('customClass 与 customStyle 绑定到根节点，且不与内联 padding 冲突', () => {
    const wrapper = mount(WdEmpty, { props: { customClass: 'outer', customStyle: 'margin-left:8px;' } })
    expect(wrapper.classes()).toContain('outer')
    expect(wrapper.element.style.paddingBottom).toBe('24px')
    expect(wrapper.element.style.marginLeft).toBe('8px')
  })

  it('消费现有主题令牌：Provider 覆盖 icon-disabled 与 text-main 时同步生效', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { iconDisabled: '#123456', textMain: '#654321' } },
      slots: { default: () => h(WdEmpty, { tip: '主题文案' }) }
    })
    expect(iconProps(wrapper).color).toBe('#123456')
    expect(wrapper.get<HTMLElement>('.wd-empty__text-content').element.style.color).toBe('rgb(101, 67, 33)')
  })
})

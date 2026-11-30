import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import WdDivider from '../uni_modules/wot-ui-x/components/wd-divider/wd-divider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const tokens = resolveTheme()

/** 样式断言同时接受 VueWrapper 根节点与 DOMWrapper 查询结果。 */
interface StyleHost {
  element: Element
}

/** jsdom 会把内联样式解析进 CSSOM，这里按属性读取以避开格式归一化。 */
function css(host: StyleHost, property: string): string {
  const element = host.element
  if (!(element instanceof HTMLElement)) {
    throw new TypeError(`样式断言只接受 HTMLElement，实际为 ${element.nodeName}`)
  }
  return element.style.getPropertyValue(property)
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

const content = () => ({ default: () => h('text', '展示文本') })
const beforeLine = (wrapper: ReturnType<typeof mount>) => wrapper.find('.wd-divider__line--before')
const afterLine = (wrapper: ReturnType<typeof mount>) => wrapper.find('.wd-divider__line--after')

describe('Divider 方向、内容位置与线条样式契约', () => {
  it('显式 text 插槽可消费组件颜色，并随 color 更新', async () => {
    const wrapper = mount(WdDivider, {
      props: { color: '#123456' },
      slots: { default: ({ textStyle }: { textStyle: string }) => h('text', { style: textStyle }, '展示文本') }
    })
    expect(css(wrapper.get('text'), 'color')).toBe('rgb(18, 52, 86)')
    await wrapper.setProps({ color: '#abcdef' })
    expect(css(wrapper.get('text'), 'color')).toBe('rgb(171, 205, 239)')
  })
  it('默认无内容时只有一条前置水平实线，不使用伪元素', () => {
    const wrapper = mount(WdDivider)
    expect(wrapper.classes()).toContain('wd-divider')
    expect(wrapper.classes()).toContain('is-hairline')
    expect(beforeLine(wrapper).exists()).toBe(true)
    expect(afterLine(wrapper).exists()).toBe(false)
    expect(wrapper.find('.wd-divider__content').exists()).toBe(false)
    expect(css(beforeLine(wrapper), 'border-color')).toBe(normalize('border-color', tokens['border-main']))
    expect(css(beforeLine(wrapper), 'border-top-width')).toBe('3px')
    expect(css(beforeLine(wrapper), 'border-top-style')).toBe('solid')
    expect(css(beforeLine(wrapper), 'transform')).toContain('scaleY(0.5)')
    expect(css(beforeLine(wrapper), 'margin-right')).toBe('')
  })

  it('默认插槽出现在中间时补齐后置线与左右间距', () => {
    const wrapper = mount(WdDivider, { slots: content() })
    expect(wrapper.classes()).toContain('wd-divider--center')
    expect(wrapper.find('.wd-divider__content').exists()).toBe(true)
    expect(wrapper.find('.wd-divider__content').text()).toBe('展示文本')
    expect(css(beforeLine(wrapper), 'margin-right')).toBe('12px')
    expect(css(afterLine(wrapper), 'margin-left')).toBe('12px')
  })

  it('left 固定前置线占比，right 固定后置线占比', () => {
    const left = mount(WdDivider, { props: { contentPosition: 'left' }, slots: content() })
    expect(left.classes()).toContain('wd-divider--left')
    expect(css(beforeLine(left), 'flex')).toBe('0 0 10%')
    expect(css(afterLine(left), 'flex')).toBe('')

    const right = mount(WdDivider, { props: { contentPosition: 'right' }, slots: content() })
    expect(right.classes()).toContain('wd-divider--right')
    expect(css(beforeLine(right), 'flex')).toBe('')
    expect(css(afterLine(right), 'flex')).toBe('0 0 10%')
  })

  it('left / right 无内容时仍生成后置线；center 无内容时不生成', () => {
    const left = mount(WdDivider, { props: { contentPosition: 'left' } })
    expect(left.find('.wd-divider__content').exists()).toBe(false)
    expect(afterLine(left).exists()).toBe(true)
    expect(css(beforeLine(left), 'flex')).toBe('0 0 10%')

    const center = mount(WdDivider, { props: { contentPosition: 'center' } })
    expect(afterLine(center).exists()).toBe(false)
  })

  it('非法 content-position 按无修饰类的旧行为处理，不生成未知修饰类', () => {
    const wrapper = mount(WdDivider, { props: { contentPosition: 'foo' as never } })
    expect(wrapper.classes()).not.toContain('wd-divider--foo')
    expect(afterLine(wrapper).exists()).toBe(false)
  })

  it('dashed 切换虚线，hairline=false 去掉 0.5 像素变换', () => {
    const wrapper = mount(WdDivider, { props: { dashed: true, hairline: false } })
    expect(css(beforeLine(wrapper), 'border-top-style')).toBe('dashed')
    expect(css(beforeLine(wrapper), 'transform')).toBe('')
  })

  it('vertical 只渲染垂直线且忽略默认插槽与 content-position', () => {
    const wrapper = mount(WdDivider, { props: { vertical: true, contentPosition: 'left' }, slots: content() })
    expect(wrapper.classes()).toContain('wd-divider--vertical')
    expect(wrapper.classes()).not.toContain('wd-divider--left')
    expect(wrapper.find('.wd-divider__content').exists()).toBe(false)
    expect(beforeLine(wrapper).exists()).toBe(false)
    expect(afterLine(wrapper).exists()).toBe(false)
    const line = wrapper.find('.wd-divider__line--vertical')
    expect(line.exists()).toBe(true)
    expect(css(line, 'border-left-width')).toBe('3px')
    expect(css(line, 'border-left-style')).toBe('solid')
    expect(css(line, 'transform')).toContain('scaleX(0.5)')
  })

  it('vertical 的虚线、hairline 与自定义颜色互不影响线色', () => {
    const dashed = mount(WdDivider, { props: { vertical: true, dashed: true, hairline: false } })
    const dashedLine = dashed.find('.wd-divider__line--vertical')
    expect(css(dashedLine, 'border-left-style')).toBe('dashed')
    expect(css(dashedLine, 'transform')).toBe('')

    const colored = mount(WdDivider, { props: { vertical: true, color: '#1989fa' } })
    expect(css(colored, 'color')).toBe(normalize('color', '#1989fa'))
    expect(css(colored.find('.wd-divider__line--vertical'), 'border-color')).toBe(normalize('border-color', tokens['border-main']))
  })

  it('旧库没有 direction 属性：传入 direction 不会切换为垂直模式', () => {
    const wrapper = mount(WdDivider, { props: { direction: 'vertical' } as never })
    expect(wrapper.classes()).not.toContain('wd-divider--vertical')
    expect(beforeLine(wrapper).exists()).toBe(true)
    expect(wrapper.find('.wd-divider__line--vertical').exists()).toBe(false)
  })

  it('color 只作用于内容文字，插槽容器与根节点同步；custom-class / custom-style 追加', () => {
    const wrapper = mount(WdDivider, {
      props: { color: '#4D80F0', customClass: 'page-divider__custom', customStyle: 'margin-top:4px;' },
      slots: content()
    })
    expect(wrapper.classes()).toContain('page-divider__custom')
    expect(css(wrapper, 'color')).toBe(normalize('color', '#4D80F0'))
    expect(css(wrapper, 'margin-top')).toBe('4px')
    expect(css(wrapper.find('.wd-divider__content'), 'color')).toBe(normalize('color', '#4D80F0'))
  })
})

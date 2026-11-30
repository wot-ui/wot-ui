import { supportsCssPilot } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import WdBadge from '../uni_modules/wot-ui-x/components/wd-badge/wd-badge.vue'

// 生成的准入开关可替换：空集合代表「SCSS 未准入，逻辑层输出具体主题值」。
const enabled = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: enabled }))
// 键必须与 SCSS 实际落点逐字一致（基础类或具体修饰类），不能按令牌名推导。
function enable(consumer: string, token: string, property: string, selector: string) {
  enabled.add([consumer, token, property, selector].join('|'))
}
function enableCandidate() {
  enable('badge.content', 'badge-border-radius', 'border-radius', '.wd-badge__content')
  enable('badge.content', 'badge-height', 'height', '.wd-badge__content')
  enable('badge.content', 'badge-min-width', 'min-width', '.wd-badge__content')
  enable('badge.content', 'badge-padding', 'padding', '.wd-badge__content')
  enable('badge.content', 'badge-danger-bg', 'background-color', '.wd-badge__content--danger-bg')
  enable('badge.content', 'badge-dot-size', 'height', '.wd-badge__content--dot')
  enable('badge.text', 'badge-color', 'color', '.wd-badge__text--color')
  enable('badge.text', 'badge-font-size', 'font-size', '.wd-badge__text')
}
enableAutoUnmount(afterEach)
afterEach(() => {
  enabled.clear()
  vi.useRealTimers()
})

const slot = { default: () => '评论' }

describe('Badge 数值语义', () => {
  it('正数、文本与数字字符串都按原值展示', () => {
    expect(
      mount(WdBadge, { props: { value: 12 } })
        .get('.wd-badge__text')
        .text()
    ).toBe('12')
    expect(
      mount(WdBadge, { props: { value: 'new' } })
        .get('.wd-badge__text')
        .text()
    ).toBe('new')
    // '0' 是字符串，与数字 0 不等同。
    expect(
      mount(WdBadge, { props: { value: '0' } })
        .get('.wd-badge__text')
        .text()
    ).toBe('0')
  })

  it('0 需要 showZero，空串与 undefined 不显示', () => {
    expect(
      mount(WdBadge, { props: { value: 0 } })
        .find('.wd-badge__content')
        .exists()
    ).toBe(false)
    expect(
      mount(WdBadge, { props: { value: 0, showZero: true } })
        .get('.wd-badge__text')
        .text()
    ).toBe('0')
    expect(
      mount(WdBadge, { props: { value: '' } })
        .find('.wd-badge__content')
        .exists()
    ).toBe(false)
    expect(mount(WdBadge).find('.wd-badge__content').exists()).toBe(false)
  })

  it('max 仅对 Number 生效，超出显示 {max}+', () => {
    expect(
      mount(WdBadge, { props: { value: 200, max: 99 } })
        .get('.wd-badge__text')
        .text()
    ).toBe('99+')
    expect(
      mount(WdBadge, { props: { value: 200, max: 10 } })
        .get('.wd-badge__text')
        .text()
    ).toBe('10+')
    expect(
      mount(WdBadge, { props: { value: 5, max: 99 } })
        .get('.wd-badge__text')
        .text()
    ).toBe('5')
    // 数字字符串不被 max 截断。
    expect(
      mount(WdBadge, { props: { value: '200', max: 99 } })
        .get('.wd-badge__text')
        .text()
    ).toBe('200')
  })

  it('isDot 只渲染点状标注，且隐藏优先于点状', () => {
    const dot = mount(WdBadge, { props: { isDot: true } })
    expect(dot.find('.wd-badge__text').exists()).toBe(false)
    expect(dot.get<HTMLElement>('.wd-badge__content').element.style.width).toBe('6px')
    expect(dot.get<HTMLElement>('.wd-badge__content').element.style.height).toBe('6px')
    // 点状状态的 padding 0 由 SCSS 修饰类固定，逻辑层不写竞争内联。
    expect(dot.get<HTMLElement>('.wd-badge__content').element.style.padding).toBe('')
    expect(dot.get('.wd-badge__content').classes()).toContain('wd-badge__content--dot')
    expect(
      mount(WdBadge, { props: { isDot: true, hidden: true } })
        .find('.wd-badge__content')
        .exists()
    ).toBe(false)
    expect(
      mount(WdBadge, { props: { value: 3, hidden: true } })
        .find('.wd-badge__content')
        .exists()
    ).toBe(false)
  })
})

describe('Badge 外观与定位', () => {
  it('三种形状使用各自的圆角令牌，气泡不移除实现', () => {
    expect(mount(WdBadge, { props: { value: 1 } }).get<HTMLElement>('.wd-badge__content').element.style.borderRadius).toBe('9999px')
    expect(mount(WdBadge, { props: { value: 1, shape: 'square' } }).get<HTMLElement>('.wd-badge__content').element.style.borderRadius).toBe('4px')
    expect(mount(WdBadge, { props: { value: 1, shape: 'bubble' } }).get<HTMLElement>('.wd-badge__content').element.style.borderRadius).toBe(
      '8px 8px 8px 0px'
    )
  })

  it('类型映射背景色，info 使用浅色背景与深色文字，默认按 danger', () => {
    const primary = mount(WdBadge, { props: { value: 1, type: 'primary' } })
    expect(primary.get<HTMLElement>('.wd-badge__content').element.style.backgroundColor).toBe(
      supportsCssPilot ? 'var(--wot-badge-primary-bg, #1C64FDFF)' : 'rgb(28, 100, 253)'
    )
    const info = mount(WdBadge, { props: { value: 1, type: 'info' } })
    expect(info.get<HTMLElement>('.wd-badge__content').element.style.backgroundColor).toBe('rgb(242, 243, 245)')
    expect(info.get<HTMLElement>('.wd-badge__text').element.style.color).toBe('rgb(78, 83, 105)')
    const fallback = mount(WdBadge, { props: { value: 1 } })
    expect(fallback.get<HTMLElement>('.wd-badge__content').element.style.backgroundColor).toBe('rgb(241, 70, 70)')
    expect(fallback.get<HTMLElement>('.wd-badge__text').element.style.color).toBe('rgb(255, 255, 255)')
  })

  it('bgColor 覆盖背景，border 走平坦修饰类并保留具体描边色', () => {
    const custom = mount(WdBadge, { props: { value: 3, bgColor: 'green' } })
    expect(custom.get<HTMLElement>('.wd-badge__content').element.style.backgroundColor).toBe('green')
    // 显式背景优先于主题类，不挂竞争背景修饰类。
    expect(custom.get('.wd-badge__content').classes()).not.toContain('wd-badge__content--danger-bg')
    const bordered = mount(WdBadge, { props: { value: 1, border: true } })
    const content = bordered.get<HTMLElement>('.wd-badge__content')
    // 描边宽度/样式与盒模型由 SCSS 所有，逻辑层只输出未准入落点的具体颜色。
    expect(content.classes()).toContain('wd-badge__content--border')
    expect(content.element.style.borderWidth).toBe('')
    expect(content.element.style.boxSizing).toBe('')
    expect(content.element.style.borderColor).toBe('rgb(255, 255, 255)')
  })

  it('top/right 正负方向与旧版一致，默认 0', () => {
    const wrapper = mount(WdBadge, { props: { value: 1 } })
    expect(wrapper.get<HTMLElement>('.wd-badge__content').element.style.top).toBe('0px')
    expect(wrapper.get<HTMLElement>('.wd-badge__content').element.style.right).toBe('0px')
    const offset = mount(WdBadge, { props: { value: 1, top: 10, right: -8 } })
    expect(offset.get<HTMLElement>('.wd-badge__content').element.style.top).toBe('10px')
    expect(offset.get<HTMLElement>('.wd-badge__content').element.style.right).toBe('-8px')
    const unit = mount(WdBadge, { props: { value: 1, top: '4px', right: '6px' } })
    expect(unit.get<HTMLElement>('.wd-badge__content').element.style.top).toBe('4px')
    expect(unit.get<HTMLElement>('.wd-badge__content').element.style.right).toBe('6px')
  })

  it('包裹内容时挂绝对定位修饰类并保留内容，独立使用时留在文档流内', () => {
    const wrapped = mount(WdBadge, { props: { value: 2 }, slots: slot })
    const wrappedContent = wrapped.get<HTMLElement>('.wd-badge__content')
    expect(wrapped.text()).toContain('评论')
    // position/z-index 由 SCSS 类承担；transform 在未准入落点仍输出具体值。
    expect(wrappedContent.classes()).toContain('wd-badge__content--wrapped')
    expect(wrappedContent.element.style.position).toBe('')
    expect(wrappedContent.element.style.zIndex).toBe('')
    expect(wrappedContent.element.style.transform).toBe('translateY(-50%) translateX(50%)')
    expect(wrapped.classes()).not.toContain('wd-badge--standalone')
    const standalone = mount(WdBadge, { props: { value: 12 } })
    expect(standalone.classes()).toContain('wd-badge--standalone')
    expect(standalone.get('.wd-badge__content').classes()).not.toContain('wd-badge__content--wrapped')
    expect(standalone.get<HTMLElement>('.wd-badge__content').element.style.position).toBe('')
    expect(standalone.get<HTMLElement>('.wd-badge__content').element.style.transform).toBe('')
  })

  it('外部类与根样式绑定到根节点', () => {
    const wrapper = mount(WdBadge, { props: { value: 1, customClass: 'outer', customStyle: 'margin-right:12px;' } })
    expect(wrapper.classes()).toContain('outer')
    expect(wrapper.element.style.marginRight).toBe('12px')
  })
})

describe('Badge SCSS 准入开关（不代表真实绘制）', () => {
  it('启用后内联让位给平坦修饰类，显式 bgColor 仍优先', () => {
    enableCandidate()
    const wrapper = mount(WdBadge, { props: { value: 1 }, slots: slot })
    const content = wrapper.get<HTMLElement>('.wd-badge__content')
    const text = wrapper.get<HTMLElement>('.wd-badge__text')
    expect(content.classes()).toEqual(expect.arrayContaining(['wd-badge__content', 'wd-badge__content--danger-bg', 'wd-badge__content--wrapped']))
    expect(text.classes()).toEqual(expect.arrayContaining(['wd-badge__text', 'wd-badge__text--color']))
    // 已准入落点不再写竞争内联属性。
    expect(content.element.style.borderRadius).toBe('')
    expect(content.element.style.height).toBe('')
    expect(content.element.style.minWidth).toBe('')
    expect(content.element.style.padding).toBe('')
    expect(content.element.style.backgroundColor).toBe('')
    expect(text.element.style.color).toBe('')
    expect(text.element.style.fontSize).toBe('')
    // 未单独启用的属性仍保留具体值。
    expect(text.element.style.lineHeight).toBe('16px')
    // 显式属性保持最后合并。
    const explicit = mount(WdBadge, { props: { value: 1, bgColor: 'green', top: 4 } })
    expect(explicit.get<HTMLElement>('.wd-badge__content').element.style.backgroundColor).toBe('green')
    expect(explicit.get('.wd-badge__content').classes()).not.toContain('wd-badge__content--danger-bg')
    expect(explicit.get<HTMLElement>('.wd-badge__content').element.style.top).toBe('4px')
  })

  it('未启用时内联保留具体主题值，类名仍然存在', () => {
    const wrapper = mount(WdBadge, { props: { value: 1, type: 'success' } })
    const content = wrapper.get<HTMLElement>('.wd-badge__content')
    expect(content.classes()).toContain('wd-badge__content--success-bg')
    expect(content.element.style.backgroundColor).toBe('rgb(18, 184, 134)')
  })
})

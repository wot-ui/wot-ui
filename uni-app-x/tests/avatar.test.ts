import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import WdAvatar from '../uni_modules/wot-ui-x/components/wd-avatar/wd-avatar.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdImg from '../uni_modules/wot-ui-x/components/wd-img/wd-img.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { avatarFontScale, scaleAvatarLength } from '../uni_modules/wot-ui-x/components/wd-avatar/sizes'

enableAutoUnmount(afterEach)

const theme = resolveTheme()

function normalizeColor(value: string, property: 'color' | 'backgroundColor' = 'backgroundColor') {
  const element = document.createElement('div')
  element.style[property] = value
  return element.style[property]
}

describe('Avatar 尺寸与形状', () => {
  it('默认 normal：尺寸、字号、行高、颜色与圆角来自令牌或组件默认值', () => {
    const wrapper = mount(WdAvatar)
    expect(wrapper.classes()).toContain('wd-avatar')
    expect(wrapper.classes()).toContain('is-round')
    expect(wrapper.classes()).toContain('wd-avatar--normal')
    const style = wrapper.element.style
    expect(style.width).toBe('36px')
    expect(style.height).toBe('36px')
    expect(style.fontSize).toBe('20px')
    expect(style.lineHeight).toBe('28px')
    expect(style.borderRadius).toBe(theme['radius-full'])
    expectThemeBackground(style.backgroundColor, 'avatar-bg', normalizeColor(theme['filled-strong']))
    expect(style.color).toBe(normalizeColor(theme['text-auxiliary'], 'color'))
    expect(style.fontWeight).toBe(theme['font-weight-medium'])
    // 只有已验收的背景可以引用局部变量；几何、文字和边框仍使用具体值。
    for (const property of Array.from(style)) {
      if (property !== 'background-color') expect(style.getPropertyValue(property)).not.toContain('var(')
    }
  })

  it('四个预设尺寸分别输出尺寸、字号和行高', () => {
    const presets = {
      large: { size: 56, fontSize: 24, lineHeight: 34 },
      medium: { size: 48, fontSize: 20, lineHeight: 28 },
      normal: { size: 36, fontSize: 20, lineHeight: 28 },
      small: { size: 24, fontSize: 18, lineHeight: 26 }
    } as const
    for (const [size, preset] of Object.entries(presets)) {
      const wrapper = mount(WdAvatar, { props: { size: size as keyof typeof presets } })
      expect(wrapper.classes()).toContain(`wd-avatar--${size}`)
      expect(wrapper.element.style.width).toBe(`${preset.size}px`)
      expect(wrapper.element.style.height).toBe(`${preset.size}px`)
      expect(wrapper.element.style.fontSize).toBe(`${preset.fontSize}px`)
      expect(wrapper.element.style.lineHeight).toBe(`${preset.lineHeight}px`)
    }
  })

  it('自定义数字/带单位尺寸输出宽高与 45% 字号', () => {
    const numeric = mount(WdAvatar, { props: { size: 80 } })
    expect(numeric.classes()).not.toContain('wd-avatar--80')
    expect(numeric.element.style.width).toBe('80px')
    expect(numeric.element.style.fontSize).toBe('36px')

    const px = mount(WdAvatar, { props: { size: '40px' } })
    expect(px.element.style.width).toBe('40px')
    expect(px.element.style.fontSize).toBe('18px')

    // jsdom 会丢弃 rpx 声明，非 px 单位在纯函数层核对：保留 calc，不输出以 var 为值的变量。
    expect(scaleAvatarLength('100rpx', avatarFontScale)).toBe('calc(100rpx * 0.45)')
  })

  it('size=0 按旧版 truthy 合并回退到 normal，与 Img 的 0 语义不同', () => {
    const wrapper = mount(WdAvatar, { props: { size: 0 } })
    expect(wrapper.classes()).toContain('wd-avatar--normal')
    expect(wrapper.element.style.width).toBe('36px')
    expect(wrapper.element.style.height).toBe('36px')
  })

  it('shape=square 使用小圆角，round 使用全圆角', () => {
    const square = mount(WdAvatar, { props: { shape: 'square' } })
    expect(square.classes()).toContain('is-square')
    expect(square.element.style.borderRadius).toBe(theme['radius-main'])
    const round = mount(WdAvatar, { props: { shape: 'round' } })
    expect(round.element.style.borderRadius).toBe(theme['radius-full'])
  })

  it('bgColor 与 color 组合：仅背景色时文字回退白色，显式文字色优先', () => {
    const bgOnly = mount(WdAvatar, { props: { bgColor: '#1890ff', text: 'A' } })
    expect(bgOnly.element.style.backgroundColor).toBe(normalizeColor('#1890ff'))
    expect(bgOnly.element.style.color).toBe(normalizeColor('#fff', 'color'))

    const both = mount(WdAvatar, { props: { bgColor: '#1890ff', color: '#333333', text: 'A' } })
    expect(both.element.style.color).toBe(normalizeColor('#333333', 'color'))

    const colorOnly = mount(WdAvatar, { props: { color: '#333333', text: 'A' } })
    expect(colorOnly.element.style.color).toBe(normalizeColor('#333333', 'color'))
    expectThemeBackground(colorOnly.element.style.backgroundColor, 'avatar-bg', normalizeColor(theme['filled-strong']))
  })

  it('customClass 与 customStyle 追加到根节点', () => {
    const wrapper = mount(WdAvatar, { props: { customClass: 'custom-avatar', customStyle: 'margin: 10px;' } })
    expect(wrapper.classes()).toContain('custom-avatar')
    expect(wrapper.element.style.margin).toBe('10px')
  })
})

describe('Avatar 内容优先级', () => {
  it('默认插槽 > 图片 > 文本 > 图标', () => {
    const all = mount(WdAvatar, {
      props: { src: 'a.png', text: '张三', icon: 'user' },
      slots: { default: '<view class="custom-content">VIP</view>' }
    })
    expect(all.find('.custom-content').exists()).toBe(true)
    expect(all.findComponent(WdImg).exists()).toBe(false)
    expect(all.find('.wd-avatar__text').exists()).toBe(false)
    expect(all.findComponent(WdIcon).exists()).toBe(false)

    const image = mount(WdAvatar, { props: { src: 'a.png', text: '张三' } })
    expect(image.findComponent(WdImg).exists()).toBe(true)
    expect(image.find('.wd-avatar__text').exists()).toBe(false)

    const text = mount(WdAvatar, { props: { text: '张三', icon: 'user' } })
    expect(text.find('.wd-avatar__text').text()).toBe('张三')
    expect(text.findComponent(WdIcon).exists()).toBe(false)

    const icon = mount(WdAvatar, { props: { icon: 'user' } })
    expect(icon.findComponent(WdIcon).exists()).toBe(true)
  })

  it('图片传 src/mode，错误事件从 wd-img 透传', async () => {
    const wrapper = mount(WdAvatar, { props: { src: 'a.png', mode: 'scaleToFill' } })
    const image = wrapper.findComponent(WdImg)
    expect(image.props('src')).toBe('a.png')
    expect(image.props('mode')).toBe('scaleToFill')
    const event = new Event('error')
    image.vm.$emit('error', event)
    expect(wrapper.emitted('error')?.[0]?.[0]).toBe(event)
  })

  it('图标尺寸继承头像字号，颜色使用 icon-auxiliary 令牌', () => {
    const wrapper = mount(WdAvatar, { props: { icon: 'user', size: 'large' } })
    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('name')).toBe('user')
    expect(icon.props('size')).toBe('24px')
    expect(icon.props('color')).toBe(theme['icon-auxiliary'])
  })

  it('没有内容时不渲染文本/图标/图片容器', () => {
    const wrapper = mount(WdAvatar)
    expect(wrapper.find('.wd-avatar__text').exists()).toBe(false)
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    expect(wrapper.findComponent(WdImg).exists()).toBe(false)
  })
})

describe('Avatar 交互与身份', () => {
  it('点击只派发一次 click，且不携带私有实例', async () => {
    const wrapper = mount(WdAvatar)
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(wrapper.emitted('click')?.[0]).toEqual([])
  })

  it('独立头像不产生成员锚点 id；_internal 不加入父级组', () => {
    const standalone = mount(WdAvatar, { props: { text: 'A' } })
    expect(standalone.attributes('id')).toBeUndefined()
    const internal = mount(WdAvatar, { props: { text: 'A', _internal: true } })
    expect(internal.attributes('id')).toBeUndefined()
  })

  it('不提供图标 class-prefix/css-icon 兼容 prop（x Icon 未迁移该能力）', () => {
    expect((WdAvatar.props as Record<string, unknown>).iconPrefix).toBeUndefined()
    expect((WdAvatar.props as Record<string, unknown>).cssIcon).toBeUndefined()
    expect((WdAvatar.props as Record<string, unknown>).alt).toBeUndefined()
  })
})

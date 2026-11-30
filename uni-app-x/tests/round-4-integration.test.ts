import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdAvatar from '../uni_modules/wot-ui-x/components/wd-avatar/wd-avatar.vue'
import WdAvatarGroup from '../uni_modules/wot-ui-x/components/wd-avatar-group/wd-avatar-group.vue'
import WdImg from '../uni_modules/wot-ui-x/components/wd-img/wd-img.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdCard from '../uni_modules/wot-ui-x/components/wd-card/wd-card.vue'
import WdEmpty from '../uni_modules/wot-ui-x/components/wd-empty/wd-empty.vue'
import type { ConfigProviderThemeVars } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)
const style = (element: Element) => (element as HTMLElement).style
const settle = async () => {
  for (let i = 0; i < 5; i++) await nextTick()
}

describe('第四轮公共集成回归', () => {
  it('Avatar 文本节点显式消费响应式字号、颜色、行高和字重', async () => {
    const vars = ref<ConfigProviderThemeVars>({ avatarFontSize: '30px', avatarLineHeight: '40px', avatarColor: '#123456', avatarFontWeight: '700' })
    const wrapper = mount(() => h(WdConfigProvider, { themeVars: vars.value }, () => h(WdAvatar, { text: 'A' })))
    const textStyle = () => style(wrapper.get('.wd-avatar__text').element)
    expect(textStyle().fontSize).toBe('30px')
    expect(textStyle().lineHeight).toBe('40px')
    expect(textStyle().fontWeight).toBe('700')
    expect(textStyle().color).toBe('rgb(18, 52, 86)')
    vars.value = { avatarFontSize: '18px', avatarColor: '#abcdef' }
    await nextTick()
    expect(textStyle().fontSize).toBe('18px')
    expect(textStyle().color).toBe('rgb(171, 205, 239)')
  })

  it('AvatarGroup 主题尺寸同步影响成员和折叠头像的宽度与负间距', async () => {
    const vars = ref<ConfigProviderThemeVars>({ avatarSizeNormal: '80px' })
    const wrapper = mount(() =>
      h(WdConfigProvider, { themeVars: vars.value }, () =>
        h(WdAvatarGroup, { maxCount: 2 }, () =>
          ['A', 'B', 'C'].map((text) => h(WdAvatar, { key: text, text, customStyle: 'width:90px;margin:10px;padding:5px;' }))
        )
      )
    )
    await settle()
    const avatars = wrapper.findAllComponents(WdAvatar)
    const hidden = avatars.find((avatar) => avatar.classes().includes('is-hidden'))!
    expect(style(hidden.element).width).toBe('0px')
    expect(style(hidden.element).margin).toBe('0px')
    expect(style(hidden.element).padding).toBe('0px')
    const collapsed = avatars.find((avatar) => avatar.props('_internal'))!
    expect(style(collapsed.element).width).toBe('80px')
    expect(style(collapsed.element).marginLeft).toBe('-20px')
    vars.value = { avatarSizeNormal: '40px' }
    await settle()
    expect(style(collapsed.element).width).toBe('40px')
    expect(style(collapsed.element).marginLeft).toBe('-10px')
  })

  it('Img 区分加载和失败态组件令牌', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { imgLoadingBg: '#123456', imgErrorBg: '#abcdef', imgLoadingIconSize: '22px', imgErrorIconSize: '44px' } },
      slots: { default: () => h(WdImg, { src: 'image.png' }) }
    })
    const img = wrapper.findComponent(WdImg)
    expectThemeBackground(style(img.get('.wd-img__loading').element).backgroundColor, 'img-loading-bg', 'rgb(18, 52, 86)')
    expect(img.findComponent(WdIcon).props('size')).toBe('22px')
    await img.get('image').trigger('error')
    expectThemeBackground(style(img.get('.wd-img__error').element).backgroundColor, 'img-error-bg', 'rgb(171, 205, 239)')
    expect(img.findComponent(WdIcon).props('size')).toBe('44px')
  })

  it('Card 组件令牌覆盖表面和标题，customStyle 最后覆盖可见表面', () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        themeVars: {
          cardBg: '#123456',
          cardTitleFontSize: '25px',
          cardRadius: '15px',
          cardContentBorderColor: '#112233',
          cardFooterBorderColor: '#445566'
        }
      },
      slots: {
        default: () => [
          h(WdCard, { title: '主题' }),
          h(
            WdCard,
            { title: '自定义', type: 'rectangle', customStyle: 'background-color:#abcdef;border-radius:9px;box-shadow:none;' },
            { footer: () => h('text', '底部') }
          )
        ]
      }
    })
    const [themed, custom] = wrapper.findAllComponents(WdCard)
    expectThemeBackground(style(themed.element).backgroundColor, 'card-bg', 'rgb(18, 52, 86)')
    expect(style(themed.element).borderRadius).toBe('15px')
    expect(style(themed.get('.wd-card__title-text').element).fontSize).toBe('25px')
    expect(style(custom.element).backgroundColor).toBe('rgb(171, 205, 239)')
    expect(style(custom.element).borderRadius).toBe('9px')
    expect(style(custom.element).boxShadow).toBe('none')
    expect(style(custom.get('.wd-card__content-border').element).backgroundColor).toBe('rgb(17, 34, 51)')
    expect(style(custom.get('.wd-card__footer-border').element).backgroundColor).toBe('rgb(68, 85, 102)')
  })

  it('Empty 默认图标尺寸与文本响应组件令牌', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { emptyIconSize: '120px', emptyTextFontSize: '21px', emptyTextColor: '#123456', emptyPaddingBottom: '30px' } },
      slots: { default: () => h(WdEmpty, { tip: '暂无内容' }) }
    })
    const empty = wrapper.findComponent(WdEmpty)
    expect(empty.findComponent(WdIcon).props('size')).toBe('120px')
    expect(style(empty.element).paddingBottom).toBe('30px')
    expect(style(empty.get('.wd-empty__text-content').element).fontSize).toBe('21px')
    expect(style(empty.get('.wd-empty__text-content').element).color).toBe('rgb(18, 52, 86)')
  })
})

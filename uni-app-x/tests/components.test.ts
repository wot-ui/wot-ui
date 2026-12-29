import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { h } from 'vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import type { ButtonIconPlacement } from '../uni_modules/wot-ui-x'
import { iconCodepoints } from '../uni_modules/wot-ui-x/components/wd-icon/icons.generated'

enableAutoUnmount(afterEach)

describe('Button 行为契约', () => {
  it('正常点击派发一次；切换禁用、加载后不再派发', async () => {
    const wrapper = mount(WdButton, { props: { text: '提交' } })
    expect(wrapper.element.style.opacity).toBe('')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    await wrapper.setProps({ disabled: true })
    expect(Number(wrapper.element.style.opacity)).toBeLessThan(1)
    await wrapper.get('button').trigger('click')
    await wrapper.setProps({ disabled: false, loading: true })
    expect(wrapper.element.style.opacity).toBe('')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(wrapper.find('loading').exists()).toBe(true)
    await wrapper.setProps({ loading: false })
    expect(wrapper.find('loading').exists()).toBe(false)
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(2)
  })
  it('原生按钮与视觉内容为直接兄弟，点击只从原生节点派发', async () => {
    const wrapper = mount(WdButton, { props: { text: '提交', buttonId: 'submit-button', icon: 'plus' } })
    const native = wrapper.get('button')
    expect(wrapper.findAll('button')).toHaveLength(1)
    expect(native.element.parentElement).toBe(wrapper.element)
    expect(wrapper.get('.wd-button__content').element.parentElement).toBe(wrapper.element)
    expect(native.element.children).toHaveLength(0)
    expect(native.attributes('id')).toBe('submit-button')
    expect(wrapper.attributes('id')).toBeUndefined()
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
    await native.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
  it('禁用与加载同时停用原生表单动作，恢复后重新绑定', async () => {
    const wrapper = mount(WdButton, { props: { formType: 'submit', openType: 'agreePrivacyAuthorization' } })
    const native = wrapper.get('button')
    expect(native.attributes('form-type')).toBe('submit')
    for (const state of [{ disabled: true }, { disabled: false, loading: true }]) {
      await wrapper.setProps(state)
      expect(native.element.disabled).toBe(true)
      expect(native.attributes('form-type')).toBeUndefined()
      expect(native.attributes('open-type')).toBeUndefined()
    }
    await wrapper.setProps({ loading: false, formType: 'reset' })
    expect(native.element.disabled).toBe(false)
    expect(native.attributes('form-type')).toBe('reset')
  })
  it('条件编译隔离开放参数，已开始的微信回调不被 loading 吞掉', async () => {
    const wrapper = mount(WdButton, {
      props: {
        openType: 'getPhoneNumber',
        lang: 'en',
        sessionFrom: 'demo',
        sendMessageTitle: '标题',
        sendMessagePath: '/pages/index/index',
        sendMessageImg: '/static/logo.png',
        showMessageCard: true,
        appParameter: 'demo'
      }
    })
    const native = wrapper.get('button')
    const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
    if (platform === 'mp-weixin') {
      expect(native.attributes('open-type')).toBe('getPhoneNumber')
      expect(native.attributes('lang')).toBe('en')
      expect(native.attributes('session-from')).toBe('demo')
      expect(native.attributes('send-message-title')).toBe('标题')
      expect(native.attributes('send-message-path')).toBe('/pages/index/index')
      expect(native.attributes('send-message-img')).toBe('/static/logo.png')
      expect(native.attributes('show-message-card')).toBe('true')
      expect(native.attributes('app-parameter')).toBe('demo')
      await wrapper.setProps({ loading: true })
      for (const name of [
        'getuserinfo',
        'contact',
        'getphonenumber',
        'getrealtimephonenumber',
        'error',
        'launchapp',
        'opensetting',
        'chooseavatar',
        'agreeprivacyauthorization'
      ]) {
        const event = new CustomEvent(name, { detail: { errMsg: 'cancel', code: 'test-code' } })
        native.element.dispatchEvent(event)
        expect(wrapper.emitted(name)?.[0]?.[0]).toBe(event)
      }
    } else {
      expect(native.attributes('open-type')).toBeUndefined()
      expect(native.attributes('session-from')).toBeUndefined()
      await wrapper.setProps({ openType: 'agreePrivacyAuthorization' })
      expect(native.attributes('open-type')).toBe(['app', 'app-harmony'].includes(platform) ? 'agreePrivacyAuthorization' : undefined)
    }
  })
  it('文字插槽优先；仅图标按钮不产生文字容器', () => {
    const wrapper = mount(WdButton, { props: { text: 'fallback' }, slots: { default: '插槽文本' } })
    expect(wrapper.get('.wd-button__text').text()).toBe('插槽文本')
    const iconOnly = mount(WdButton, { props: { icon: 'plus' } })
    expect(iconOnly.find('.wd-button__text').exists()).toBe(false)
    expect(iconOnly.getComponent(WdIcon).props('name')).toBe('plus')
  })
  it('iconPlacement 默认为 start 时图标渲染在文本之前且使用右间距', () => {
    const wrapper = mount(WdButton, { props: { icon: 'download', text: '下载' } })
    const children = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(children).toHaveLength(2)
    expect(children[0].classList.contains('wd-button__icon')).toBe(true)
    expect(children[1].classList.contains('wd-button__text')).toBe(true)
    const iconStyle = (wrapper.get('.wd-button__icon').element as HTMLElement).style
    expect(iconStyle.marginRight).toBe('6px')
    expect(iconStyle.marginLeft).toBe('')
  })
  it('iconPlacement 为 end 时图标渲染在文本之后且使用左间距，可动态切回 start', async () => {
    const placement: ButtonIconPlacement = 'end'
    const wrapper = mount(WdButton, {
      props: { icon: 'right', iconPlacement: placement },
      slots: { default: '下一步' }
    })
    let children = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(children).toHaveLength(2)
    expect(children[0].classList.contains('wd-button__text')).toBe(true)
    expect(children[0].textContent).toBe('下一步')
    expect(children[1].classList.contains('wd-button__icon')).toBe(true)
    let iconStyle = (wrapper.get('.wd-button__icon').element as HTMLElement).style
    expect(iconStyle.marginLeft).toBe('6px')
    expect(iconStyle.marginRight).toBe('')

    await wrapper.setProps({ iconPlacement: 'start' })
    children = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(children[0].classList.contains('wd-button__icon')).toBe(true)
    expect(children[1].classList.contains('wd-button__text')).toBe(true)
    iconStyle = (wrapper.get('.wd-button__icon').element as HTMLElement).style
    expect(iconStyle.marginRight).toBe('6px')
    expect(iconStyle.marginLeft).toBe('')
  })
  it('iconPlacement 为 end 且处于加载态时原生与自定义加载器均位于文本之后', async () => {
    const wrapper = mount(WdButton, {
      props: { text: '下一步', icon: 'right', iconPlacement: 'end', loading: true }
    })
    let children = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(children).toHaveLength(2)
    expect(children[0].classList.contains('wd-button__text')).toBe(true)
    expect(children[1].classList.contains('wd-button__icon')).toBe(true)
    expect(wrapper.find('loading').exists()).toBe(true)
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)

    await wrapper.setProps({ loadingProps: { type: 'dots' } })
    children = Array.from(wrapper.get('.wd-button__content').element.children)
    expect(children[0].classList.contains('wd-button__text')).toBe(true)
    expect(children[1].classList.contains('wd-button__icon')).toBe(true)
    expect(wrapper.findComponent(WdLoading).exists()).toBe(true)
  })
  it('纯图标按钮设置 iconPlacement 为 end 时保持单图标内边距并重置左间距', () => {
    const wrapper = mount(WdButton, { props: { icon: 'right', iconPlacement: 'end', size: 'small' } })
    expect(wrapper.find('.wd-button__text').exists()).toBe(false)
    expect(wrapper.classes()).toContain('wd-button--only-icon-padding-small')
    const iconStyle = (wrapper.get('.wd-button__icon').element as HTMLElement).style
    expect(iconStyle.marginLeft).toBe('0px')
    expect(iconStyle.marginRight).toBe('')
  })
  it('iconPlacement 为 end 时图标左间距响应 ConfigProvider 主题变量覆盖', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { buttonSpacingMedium: '12px' } },
      slots: {
        default: () => h(WdButton, { text: '下一步', icon: 'right', iconPlacement: 'end' })
      }
    })
    const button = wrapper.getComponent(WdButton)
    expect((button.get('.wd-button__icon').element as HTMLElement).style.marginLeft).toBe('12px')
    await wrapper.setProps({ themeVars: { buttonSpacingMedium: '16px' } })
    expect((button.get('.wd-button__icon').element as HTMLElement).style.marginLeft).toBe('16px')
  })
  it.each(['base', 'plain', 'dashed', 'soft', 'subtle', 'text'] as const)('%s 变体具有具体样式值', (variant) => {
    const wrapper = mount(WdButton, { props: { text: '按钮', variant, type: 'success' } })
    const style = wrapper.attributes('style')
    expect(style).not.toMatch(/undefined|var\(/)
    expect(style).toContain('height: 40px')
    if (variant === 'dashed') expect(style).toContain('border-style: dashed')
    if (variant === 'text') expect(style).toContain('background-color: transparent')
  })
})

describe('Provider 响应式继承', () => {
  it('父级更新会传递到嵌套 Provider；局部覆盖保持有效', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'light', themeVars: { primary6: '#123456' }, button: { round: true, size: 'large' } },
      slots: {
        default: () =>
          h(
            WdConfigProvider,
            { button: { size: 'small' } },
            { default: () => [h(WdButton, { text: '继承' }), h(WdButton, { text: '覆盖', round: false })] }
          )
      }
    })
    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons[0].element.style.height).toBe('32px')
    expectThemeBackground(buttons[0].element.style.backgroundColor, 'button-primary-bg', 'rgb(18, 52, 86)')
    expect(buttons[0].element.style.borderRadius).not.toBe(buttons[1].element.style.borderRadius)
    await wrapper.setProps({ themeVars: { primary6: '#abcdef' } })
    expectThemeBackground(buttons[0].element.style.backgroundColor, 'button-primary-bg', 'rgb(171, 205, 239)')
    await wrapper.setProps({ theme: 'dark', themeVars: {} })
    expectThemeBackground(buttons[0].element.style.backgroundColor, 'button-primary-bg', resolveTheme('dark')['button-primary-bg'])
    expect(buttons[0].element.style.height).toBe('32px')
  })
})

describe('Icon 字形与图片', () => {
  it('使用 Unicode 文本，响应 name/size/color 变化并透传点击', async () => {
    const wrapper = mount(WdIcon, { props: { name: 'plus', size: 24, color: '#123456' } })
    expect(wrapper.get('text').text()).toBe(iconCodepoints.plus)
    expect(wrapper.get('text').attributes('style')).toContain('font-size: 24px')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    await wrapper.setProps({ name: '/static/test.png' })
    expect(wrapper.find('text').exists()).toBe(false)
    expect(wrapper.get('image').attributes('src')).toBe('/static/test.png')
  })
  it('未知名称不渲染错误字形', () => {
    expect(
      mount(WdIcon, { props: { name: 'not-a-real-icon' } })
        .get('text')
        .text()
    ).toBe('')
  })
})

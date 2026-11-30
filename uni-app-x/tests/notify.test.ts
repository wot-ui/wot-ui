import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdNotify from '../uni_modules/wot-ui-x/components/wd-notify/wd-notify.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import type { NotifyType, NotifyVariant } from '../uni_modules/wot-ui-x/components/wd-notify/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

describe('Notify 组件契约（jsdom 不代表 Vapor/原生渲染）', { timeout: 10000 }, () => {
  it('默认隐藏、非模态且不锁背景滚动，显式 lockScroll=false', async () => {
    const wrapper = mount(WdNotify)
    await settle()
    const popup = wrapper.getComponent(WdPopup)
    expect(popup.props('modelValue')).toBe(false)
    expect(popup.props('modal')).toBe(false)
    expect(popup.props('lockScroll')).toBe(false)
    expect(wrapper.find('.wd-notify').exists()).toBe(false)
  })

  it.each(['primary', 'success', 'danger', 'warning'] as NotifyType[])('渲染 %s 类型、默认图标和文案', async (type) => {
    const wrapper = mount(WdNotify, { props: { visible: true, type, message: '通知内容' } })
    await settle()
    const root = wrapper.get<HTMLElement>('.wd-notify')
    expect(root.classes()).toContain(`wd-notify--${type}`)
    expect(root.text()).toContain('通知内容')
    const icon = wrapper.get('.wd-notify__prefix').getComponent({ name: 'wd-icon' })
    const expected = {
      primary: 'info-circle-fill',
      success: 'check-circle-fill',
      danger: 'close-circle-fill',
      warning: 'exclamation-circle-fill'
    }[type]
    expect(icon.props('name')).toBe(expected)
  })

  it('floating 保留圆角、左右间距与多层阴影，前缀图标使用类型主色', async () => {
    const wrapper = mount(WdNotify, { props: { visible: true, variant: 'floating' as NotifyVariant, type: 'primary', message: '悬浮' } })
    await settle()
    const root = wrapper.get<HTMLElement>('.wd-notify')
    expect(root.classes()).toContain('wd-notify--floating')
    expect(root.element.style.borderRadius).toBe('8px')
    expect(root.element.style.marginLeft).toBe('12px')
    expect(root.element.style.marginRight).toBe('12px')
    expect(root.element.style.boxShadow).toContain('rgba')
    expect(wrapper.getComponent({ name: 'wd-icon' }).props('color')).toBe(resolveTheme()['primary-6'])
  })

  it('top 使用页面内容区偏移 + safeHeight，bottom 只使用底部偏移', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowTop: 20, windowBottom: 10 }) })
    const top = mount(WdNotify, { props: { visible: true, message: '顶部', safeHeight: 8 } })
    await settle()
    expect(top.getComponent(WdPopup).props('customStyle')).toContain('margin-top:28px')
    const zero = mount(WdNotify, { props: { visible: true, message: '安全高度 0', safeHeight: 0 } })
    await settle()
    expect(zero.getComponent(WdPopup).props('customStyle')).toContain('margin-top:20px')
    const bottom = mount(WdNotify, { props: { visible: true, message: '底部', position: 'bottom', safeHeight: 99 } })
    await settle()
    expect(bottom.getComponent(WdPopup).props('customStyle')).toContain('margin-bottom:10px')
    expect(bottom.getComponent(WdPopup).props('customStyle')).not.toContain('99')
  })

  it('自定义颜色/背景/样式/类名覆盖类型色板，customStyle 保持后置', async () => {
    const wrapper = mount(WdNotify, {
      props: {
        visible: true,
        type: 'danger',
        message: '自定义',
        color: '#ad0000',
        background: '#ffe1e1',
        zIndex: 2000,
        customClass: 'my-notify',
        customStyle: 'opacity:0.9;'
      }
    })
    await settle()
    const root = wrapper.get<HTMLElement>('.wd-notify')
    expect(wrapper.getComponent(WdPopup).props('zIndex')).toBe(2000)
    expect(root.classes()).toContain('my-notify')
    expect(root.element.getAttribute('style')).toContain('rgb(173, 0, 0)')
    expect(root.element.getAttribute('style')).toContain('rgb(255, 225, 225)')
    expect(root.element.getAttribute('style')).toContain('opacity: 0.9')
  })

  it('消息支持数字 0；换行保持旧版单行省略', async () => {
    const zero = mount(WdNotify, { props: { visible: true, message: 0 } })
    await settle()
    expect(zero.get('.wd-notify__text').text()).toBe('0')
    const wrapped = mount(WdNotify, { props: { visible: true, message: '第一行\n第二行' } })
    await settle()
    expect(wrapped.get('.wd-notify__text').text()).toBe('第一行\n第二行')
    expect(wrapped.get<HTMLElement>('.wd-notify__text').element.style.whiteSpace).toBe('nowrap')
  })

  it('closable=true 才渲染 close 插槽；默认关闭只请求父级更新，不擅自改 props', async () => {
    const hidden = mount(WdNotify, {
      props: { visible: true, closable: false },
      slots: { close: '<text class="custom-close">自定义关闭</text>' }
    })
    await settle()
    expect(hidden.find('.custom-close').exists()).toBe(false)

    const wrapper = mount(WdNotify, { props: { visible: true, closable: true } })
    await settle()
    await wrapper.get('.wd-notify__close').trigger('click')
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(true)
  })

  it('close 插槽替换默认图标时不自带关闭行为；父级更新 visible 后才收起', async () => {
    const wrapper = mount(WdNotify, {
      props: { visible: true, closable: true },
      slots: { close: '<text class="custom-close">自定义关闭</text>' }
    })
    await settle()
    expect(wrapper.find('.wd-notify__close').exists()).toBe(false)
    await wrapper.get('.custom-close').trigger('click')
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    await wrapper.setProps({ visible: false })
    await settle()
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(false)
  })

  it('prefix 插槽替换默认图标；默认插槽替换文本', async () => {
    const wrapper = mount(WdNotify, {
      props: { visible: true, type: 'success', message: '默认文本' },
      slots: {
        prefix: '<text class="custom-prefix">前缀</text>',
        default: '<text class="custom-message">插槽内容</text>'
      }
    })
    await settle()
    expect(wrapper.find('.custom-prefix').exists()).toBe(true)
    expect(wrapper.find('.wd-notify__prefix').exists()).toBe(false)
    expect(wrapper.get('.custom-message').text()).toBe('插槽内容')
    expect(wrapper.find('.wd-notify__text').exists()).toBe(false)
  })

  it('click/opened/closed 默认派发；opened/closed 绑在 enter/leave 开始阶段', async () => {
    const wrapper = mount(WdNotify, { props: { visible: true, message: '事件' } })
    await settle()
    await wrapper.get<HTMLElement>('.wd-notify').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(wrapper.emitted('opened')).toEqual([[]])
    expect(wrapper.emitted('closed')).toBeUndefined()

    await wrapper.setProps({ visible: false })
    await settle()
    expect(wrapper.emitted('closed')).toEqual([[]])
  })

  it('默认关闭图标点击会冒泡到根节点，保持旧实现不 stop', async () => {
    const wrapper = mount(WdNotify, { props: { visible: true, closable: true, message: '冒泡' } })
    await settle()
    await wrapper.get('.wd-notify__close').trigger('click')
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('受控组件不因 duration 自动计时，显隐只由 props 决定', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdNotify, { props: { visible: true, message: '受控', duration: 50 } })
    await settle()
    await vi.advanceTimersByTimeAsync(2000)
    await settle()
    expect(wrapper.getComponent(WdPopup).props('modelValue')).toBe(true)
    expect(wrapper.emitted('update:visible')).toBeUndefined()
  })

  it('rootPortal 缺宿主时转发 error 诊断，不伪装成功', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(WdNotify, { props: { visible: true, rootPortal: true, message: '外移' } })
    await settle(12)
    expect(wrapper.find('.wd-notify').exists()).toBe(false)
    expect(wrapper.emitted('error')?.[0]?.[0]).toEqual(expect.objectContaining({ code: 'missing-provider' }))
  })
})

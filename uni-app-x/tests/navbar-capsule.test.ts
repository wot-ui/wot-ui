import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import WdNavbarCapsule from '../uni_modules/wot-ui-x/components/wd-navbar-capsule/wd-navbar-capsule.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const light = resolveTheme()

let navigateBack: ReturnType<typeof vi.fn>
let reLaunch: ReturnType<typeof vi.fn>

beforeEach(() => {
  navigateBack = vi.fn()
  reLaunch = vi.fn()
  vi.stubGlobal('uni', { navigateBack, reLaunch })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

function styleOf(wrapper: ReturnType<typeof mount>, selector: string) {
  return (wrapper.find(selector).element as HTMLElement).style
}

describe('NavbarCapsule 结构与事件', () => {
  it('渲染返回/首页两个可点触点，图标尺寸与颜色显式传入', () => {
    const wrapper = mount(WdNavbarCapsule)
    const items = wrapper.findAll('.wd-navbar-capsule__item')
    expect(items).toHaveLength(2)
    const icons = wrapper.findAllComponents(WdIcon)
    expect(icons.map((icon) => icon.props('name'))).toEqual(['left', 'home'])
    expect(icons.map((icon) => icon.props('size'))).toEqual([light['n-20'], light['n-20']])
    expect(icons.map((icon) => icon.props('color'))).toEqual([light['text-main'], light['text-main']])
    expect(styleOf(wrapper, '.wd-navbar-capsule').width).toBe('88px')
    expect(styleOf(wrapper, '.wd-navbar-capsule').height).toBe('32px')
    expect(styleOf(wrapper, '.wd-navbar-capsule').borderRadius).toBe('16px')
  })

  it('两个触点分别发 back / back-home，均无载荷；点击图标冒泡同样生效', async () => {
    const wrapper = mount(WdNavbarCapsule)
    await wrapper.findAll('.wd-navbar-capsule__item')[0].trigger('click')
    await wrapper.findAll('.wd-navbar-capsule__item')[1].trigger('click')
    expect(wrapper.emitted('back')).toEqual([[]])
    expect(wrapper.emitted('back-home')).toEqual([[]])

    const viaIcon = mount(WdNavbarCapsule)
    await viaIcon.findAll('.wd-icon')[0].trigger('click')
    expect(viaIcon.emitted('back')).toEqual([[]])
    expect(viaIcon.emitted('back-home')).toBeUndefined()
  })

  it('组件只发事件，不调用导航', async () => {
    const wrapper = mount(WdNavbarCapsule)
    await wrapper.findAll('.wd-navbar-capsule__item')[0].trigger('click')
    await wrapper.findAll('.wd-navbar-capsule__item')[1].trigger('click')
    expect(navigateBack).not.toHaveBeenCalled()
    expect(reLaunch).not.toHaveBeenCalled()
  })

  it('边框与分隔线是真实节点且不接收点击，customClass/customStyle 生效', () => {
    const wrapper = mount(WdNavbarCapsule, { props: { customClass: 'my-capsule', customStyle: 'margin-left:4px;' } })
    expect(wrapper.classes()).toContain('my-capsule')
    expect(styleOf(wrapper, '.wd-navbar-capsule').marginLeft).toBe('4px')

    const border = styleOf(wrapper, '.wd-navbar-capsule__border')
    expect(border.borderWidth).toBe(light['n-1'])
    expect(border.borderStyle).toBe('solid')
    expect(border.borderRadius).toBe('16px')
    expect(border.pointerEvents).toBe('none')

    const separator = styleOf(wrapper, '.wd-navbar-capsule__separator')
    expect(separator.width).toBe(light['n-1'])
    expect(separator.height).toBe(light['n-18'])
    expect(separator.marginTop).toBe(`-${Number.parseFloat(light['n-18']) / 2}px`)
    expect(separator.pointerEvents).toBe('none')
  })

  it('主题覆盖 n-20 / text-main 后图标尺寸与颜色跟随', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { n20: '26px', textMain: '#123456' } },
      slots: { default: () => h(WdNavbarCapsule) }
    })
    const icons = wrapper.findAllComponents(WdIcon)
    expect(icons.map((icon) => icon.props('size'))).toEqual(['26px', '26px'])
    expect(icons.map((icon) => icon.props('color'))).toEqual(['#123456', '#123456'])
  })
})

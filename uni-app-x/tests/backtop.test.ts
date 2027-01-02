import { resolve } from 'node:path'
import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type ComponentMountingOptions } from '@vue/test-utils'
import { nextTick } from 'vue'
import { compile } from 'sass'
import { compileStyle } from 'vue/compiler-sfc'
import WdBacktop from '../uni_modules/wot-ui-x/components/wd-backtop/wd-backtop.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'

enableAutoUnmount(afterEach)

let pageScrollTo: ReturnType<typeof vi.fn>

beforeEach(() => {
  pageScrollTo = vi.fn()
  vi.stubGlobal('uni', { pageScrollTo })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountBacktop(props: Record<string, unknown> = {}, slots: ComponentMountingOptions<typeof WdBacktop>['slots'] = {}) {
  return mount(WdBacktop, {
    props: { scrollTop: 0, ...props },
    slots
  })
}

function styleOf(wrapper: ReturnType<typeof mount>) {
  return (wrapper.element as HTMLElement).style
}

/** 只验证调用契约；jsdom 不证明 Vapor / 微信 / App 的原生滚动与动画。 */
describe('Backtop 基础契约', () => {
  it('默认 props 与旧版一致，根节点内联尺寸/边框/定位和显式令牌色', async () => {
    const wrapper = mountBacktop()
    await settle()

    expect(wrapper.props()).toMatchObject({
      scrollTop: 0,
      top: 300,
      duration: 100,
      zIndex: 10,
      iconStyle: '',
      shape: 'circle',
      bottom: 100,
      right: 20,
      customStyle: '',
      customClass: ''
    })
    expect(wrapper.props('text')).toBeUndefined()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-backtop', 'wd-backtop--circle']))

    const style = styleOf(wrapper)
    expect(style.zIndex).toBe('10')
    expect(style.bottom).toBe('100px')
    expect(style.right).toBe('20px')
    expect(style.width).toBe('48px')
    expect(style.height).toBe('48px')
    expectThemeBackground(style.background, 'backtop-bg', 'rgb(255, 255, 255)')
    expect(style.border).toBe('1px solid rgb(229, 230, 235)')
    expect(style.borderRadius).toBe('9999px')
    expect(style.opacity).toBe('0')
    expect(style.display).toBe('none')
    expect(style.animationName).toBe('none')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-in')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-out')

    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('name')).toBe('to-top')
    expect(icon.props('size')).toBe('20px')
    expect(icon.props('color')).toBe('#1D1F29FF')
  })

  it('严格 scrollTop > top：以下、等于均隐藏，以上显示', async () => {
    const wrapper = mountBacktop({ scrollTop: 299 })
    await settle()
    expect(styleOf(wrapper).display).toBe('none')

    await wrapper.setProps({ scrollTop: 300 })
    await settle()
    expect(styleOf(wrapper).display).toBe('none')

    await wrapper.setProps({ scrollTop: 301 })
    await settle()
    expect(styleOf(wrapper).display).toBe('flex')
    expect(styleOf(wrapper).opacity).toBe('1')
    expect(styleOf(wrapper).animationName).toBe('')
    expect(wrapper.classes()).toContain('wd-backtop--fade-in')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-out')

    await wrapper.setProps({ scrollTop: -20 })
    await settle()
    expect(styleOf(wrapper).display).toBe('flex')
    expect(styleOf(wrapper).opacity).toBe('0')
    expect(styleOf(wrapper).animationName).toBe('')
    expect(wrapper.classes()).toContain('wd-backtop--fade-out')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-in')
  })

  it('运行时修改 top 重新判断阈值，显式 0 不被默认值吞掉', async () => {
    const wrapper = mountBacktop({ scrollTop: 500, top: 0 })
    await settle()
    expect(styleOf(wrapper).display).toBe('flex')

    await wrapper.setProps({ top: 600 })
    await settle()
    expect(styleOf(wrapper).opacity).toBe('0')
    expect(styleOf(wrapper).animationName).toBe('')
    expect(wrapper.classes()).toContain('wd-backtop--fade-out')
  })

  it('scoped slot 优先于默认图标和文案，且默认内容完整', async () => {
    const custom = mountBacktop({ scrollTop: 301 }, { default: '<text class="page-backtop__custom-icon">TOP</text>' })
    await settle()
    expect(custom.find('.wd-backtop__content').exists()).toBe(false)
    expect(custom.findComponent(WdIcon).exists()).toBe(false)
    expect(custom.text()).toBe('TOP')

    const withText = mountBacktop({ scrollTop: 301, text: 'TOP' })
    await settle()
    expect(withText.find('.wd-backtop__content').exists()).toBe(true)
    expect(withText.find('.wd-backtop__text').text()).toBe('TOP')
    const textStyle = (withText.find('.wd-backtop__text').element as HTMLElement).style
    expect(textStyle.fontSize).toBe('12px')
    expect(textStyle.lineHeight).toBe('18px')
    expect(textStyle.color).toBe('rgb(29, 31, 41)')
  })

  it('方形与圆形使用各自的令牌圆角', async () => {
    const square = mountBacktop({ scrollTop: 301, shape: 'square' })
    await settle()
    expect(square.classes()).toContain('wd-backtop--square')
    expect(styleOf(square).borderRadius).toBe('4px')

    const circle = mountBacktop({ scrollTop: 301 })
    await settle()
    expect(circle.classes()).toContain('wd-backtop--circle')
    expect(styleOf(circle).borderRadius).toBe('9999px')
  })

  it('customClass/customStyle 生效；customStyle 的 color 显式映射到 Icon', async () => {
    const wrapper = mountBacktop({
      scrollTop: 301,
      customClass: 'page-backtop__custom',
      customStyle: 'background:#1C64FD;color:#FFFFFF;'
    })
    await settle()

    expect(wrapper.classes()).toContain('page-backtop__custom')
    expect(styleOf(wrapper).backgroundColor).toBe('rgb(28, 100, 253)')
    expect(styleOf(wrapper).color).toBe('rgb(255, 255, 255)')
    expect(wrapper.findComponent(WdIcon).props('color')).toBe('#FFFFFF')
  })

  it('iconStyle 的 color/font-size 优先于 customStyle 并传给 Icon 公开 props', async () => {
    const wrapper = mountBacktop({
      scrollTop: 301,
      customStyle: 'color:#FFFFFF;',
      iconStyle: 'color:#FF0000;font-size:30px;margin-top:2px;'
    })
    await settle()

    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('color')).toBe('#FF0000')
    expect(icon.props('size')).toBe('30px')
    expect(icon.props('customStyle')).toContain('margin-top:2px')
  })

  it('定位值与 zIndex 的显式 0 原样输出', async () => {
    const wrapper = mountBacktop({ scrollTop: 301, bottom: 0, right: 0, zIndex: 0 })
    await settle()
    const style = styleOf(wrapper)
    expect(style.zIndex).toBe('0')
    expect(style.bottom).toBe('0px')
    expect(style.right).toBe('0px')
  })
})

describe('Backtop 点击与过渡', () => {
  it('一次点击只调用一次 pageScrollTo，duration 0 原样传递', async () => {
    const wrapper = mountBacktop({ scrollTop: 301, duration: 0 })
    await settle()

    await wrapper.trigger('click')
    await settle()
    expect(pageScrollTo).toHaveBeenCalledTimes(1)
    expect(pageScrollTo).toHaveBeenLastCalledWith({ scrollTop: 0, duration: 0 })

    await wrapper.trigger('click')
    await settle()
    expect(pageScrollTo).toHaveBeenCalledTimes(2)
  })

  it('fade 使用 300ms 关键帧，不依赖 transition', async () => {
    const filename = resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-backtop/index.scss')
    const scoped = compileStyle({ source: compile(filename).css, filename, id: 'data-v-backtop', scoped: true })
    expect(scoped.errors).toEqual([])
    const normalized = scoped.code.replace(/\s+/g, ' ')
    expect(normalized).toContain('@keyframes wd-backtop-fade-in-backtop { from { opacity: 0; } to { opacity: 1; } }')
    expect(normalized).toContain('@keyframes wd-backtop-fade-out-backtop { from { opacity: 1; } to { opacity: 0; } }')
    expect(normalized).toContain('.wd-backtop--fade-in[data-v-backtop] { animation-name: wd-backtop-fade-in-backtop;')
    expect(normalized).toContain('.wd-backtop--fade-out[data-v-backtop] { animation-name: wd-backtop-fade-out-backtop;')

    const wrapper = mountBacktop({ scrollTop: 301 })
    await settle()
    expect(styleOf(wrapper).animationDuration).toBe('300ms')
    expect(styleOf(wrapper).animationName).toBe('')
    expect(wrapper.classes()).toContain('wd-backtop--fade-in')
    expect(styleOf(wrapper).transition).toBe('')
  })

  it('fade 离场结束才隐藏；快速跨阈值会取消旧的隐藏', async () => {
    vi.useFakeTimers()
    const wrapper = mountBacktop({ scrollTop: 0 })
    await settle()
    expect(styleOf(wrapper).display).toBe('none')
    expect(styleOf(wrapper).opacity).toBe('0')
    expect(styleOf(wrapper).animationName).toBe('none')

    await wrapper.setProps({ scrollTop: 301 })
    await settle()
    expect(styleOf(wrapper).display).toBe('flex')
    expect(styleOf(wrapper).opacity).toBe('1')
    expect(styleOf(wrapper).animationName).toBe('')
    expect(wrapper.classes()).toContain('wd-backtop--fade-in')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-out')

    await wrapper.setProps({ scrollTop: 0 })
    await settle()
    expect(styleOf(wrapper).display).toBe('flex')
    expect(styleOf(wrapper).opacity).toBe('0')
    expect(styleOf(wrapper).animationName).toBe('')
    expect(wrapper.classes()).toContain('wd-backtop--fade-out')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-in')

    await vi.advanceTimersByTimeAsync(150)
    await wrapper.setProps({ scrollTop: 301 })
    await settle()
    expect(styleOf(wrapper).opacity).toBe('1')
    expect(styleOf(wrapper).animationName).toBe('')
    expect(wrapper.classes()).toContain('wd-backtop--fade-in')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-out')

    await vi.advanceTimersByTimeAsync(300)
    await settle()
    expect(styleOf(wrapper).display).toBe('flex')
    expect(styleOf(wrapper).opacity).toBe('1')
    await wrapper.trigger('click')
    expect(pageScrollTo).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ scrollTop: 0 })
    await settle()
    await vi.advanceTimersByTimeAsync(299)
    await settle()
    expect(styleOf(wrapper).display).toBe('flex')
    expect(styleOf(wrapper).opacity).toBe('0')
    expect(wrapper.classes()).toContain('wd-backtop--fade-out')
    await vi.advanceTimersByTimeAsync(1)
    await settle()
    expect(styleOf(wrapper).display).toBe('none')
    expect(styleOf(wrapper).opacity).toBe('0')
    expect(styleOf(wrapper).animationName).toBe('none')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-in')
    expect(wrapper.classes()).not.toContain('wd-backtop--fade-out')
  })

  it('过渡中卸载清理计时器，不留下迟到的状态更新', async () => {
    vi.useFakeTimers()
    const wrapper = mountBacktop({ scrollTop: 301 })
    await settle()
    await wrapper.setProps({ scrollTop: 0 })
    await settle()

    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(1000)
    expect(pageScrollTo).not.toHaveBeenCalled()
  })
})

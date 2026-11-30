import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import WdImg from '../uni_modules/wot-ui-x/components/wd-img/wd-img.vue'
import type { ImageMode } from '../uni_modules/wot-ui-x/components/wd-img/types'

enableAutoUnmount(afterEach)

const modes: ImageMode[] = [
  'scaleToFill',
  'aspectFit',
  'aspectFill',
  'widthFix',
  'heightFix',
  'top',
  'bottom',
  'center',
  'left',
  'right',
  'top left',
  'top right',
  'bottom left',
  'bottom right'
]

/** jsdom 会把颜色归一化，用同一引擎生成期望值，避免写死 rgb 字符串。 */
function normalizeColor(value: string, property: 'color' | 'backgroundColor' = 'backgroundColor') {
  const element = document.createElement('div')
  element.style[property] = value
  return element.style[property]
}

function previewMock() {
  const previewImage = vi.fn()
  ;(globalThis as { uni?: unknown }).uni = { previewImage }
  return previewImage
}

describe('Img 默认值与尺寸', () => {
  afterEach(() => {
    delete (globalThis as { uni?: unknown }).uni
  })

  it('默认渲染 loading 占位，不设置宽高；无 src 时不发起图片请求', () => {
    const wrapper = mount(WdImg)
    expect(wrapper.classes()).toContain('wd-img')
    expect(wrapper.find('.wd-img__loading').exists()).toBe(true)
    expect(wrapper.find('.wd-img__error').exists()).toBe(false)
    expect(wrapper.find('image').exists()).toBe(false)
    expect(wrapper.attributes('style')).not.toContain('width')
    expect(wrapper.attributes('style')).not.toContain('height')
    expect(wrapper.find('.wd-img__loading-icon').exists()).toBe(true)
  })

  it('数字与纯数字字符串按 px 输出，显式 0 保留为 0px，不回退默认值', () => {
    const wrapper = mount(WdImg, { props: { width: 100, height: '50' } })
    expect(wrapper.element.style.width).toBe('100px')
    expect(wrapper.element.style.height).toBe('50px')

    const zero = mount(WdImg, { props: { width: 0, height: '0' } })
    expect(zero.element.style.width).toBe('0px')
    expect(zero.element.style.height).toBe('0px')

    const percent = mount(WdImg, { props: { width: '100%', height: '27vw' } })
    expect(percent.element.style.width).toBe('100%')
    expect(percent.element.style.height).toBe('27vw')
  })

  it('radius 输出圆角并裁剪溢出，round 使用全圆角令牌', () => {
    const radius = mount(WdImg, { props: { radius: 8 } })
    expect(radius.element.style.borderRadius).toBe('8px')
    expect(radius.element.style.overflow).toBe('hidden')

    const round = mount(WdImg, { props: { round: true } })
    expect(round.classes()).toContain('is-round')
    expect(round.element.style.borderRadius).toBe('9999px')

    // 显式 radius 优先于 round。
    const both = mount(WdImg, { props: { round: true, radius: 6 } })
    expect(both.element.style.borderRadius).toBe('6px')
  })

  it('customClass、customImage、customStyle 都追加到对应节点', () => {
    const wrapper = mount(WdImg, {
      props: { src: 'a.png', customClass: 'custom-img', customImage: 'custom-image', customStyle: 'margin: 4px;' }
    })
    expect(wrapper.classes()).toContain('custom-img')
    expect(wrapper.get('image').classes()).toContain('custom-image')
    expect(wrapper.element.style.margin).toBe('4px')
  })

  it('全部 mode 原样透传，不改写为 aspectFill，也不依赖旧值映射', () => {
    for (const mode of modes) {
      const wrapper = mount(WdImg, { props: { src: 'a.png', mode } })
      expect(wrapper.get('image').attributes('mode')).toBe(mode)
    }
  })

  it('lazyLoad 透传；长按菜单只在微信条件分支保留', () => {
    const wrapper = mount(WdImg, { props: { src: 'a.png', lazyLoad: true, showMenuByLongpress: true } })
    expect(wrapper.get('image').attributes('lazy-load')).toBe('true')
    const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
    if (platform === 'mp-weixin') expect(wrapper.get('image').attributes('show-menu-by-longpress')).toBe('true')
    else expect(wrapper.get('image').attributes('show-menu-by-longpress')).toBeUndefined()
  })
})

describe('Img 加载与错误状态', () => {
  it('空地址保持加载插槽，设置 src 后加载，清空后恢复占位且不触发 error', async () => {
    const wrapper = mount(WdImg, {
      props: { src: '', width: 100, height: 100 },
      slots: { loading: '<view class="custom-loading">加载中</view>' }
    })
    expect(wrapper.find('image').exists()).toBe(false)
    expect(wrapper.find('.custom-loading').exists()).toBe(true)
    await wrapper.setProps({ src: 'a.png' })
    expect(wrapper.get('image').attributes('mode')).toBe('scaleToFill')
    await wrapper.get('image').trigger('load')
    expect(wrapper.find('.custom-loading').exists()).toBe(false)
    await wrapper.setProps({ src: '' })
    expect(wrapper.find('image').exists()).toBe(false)
    expect(wrapper.find('.custom-loading').exists()).toBe(true)
    const style = wrapper.get<HTMLElement>('.wd-img').element.style
    expect(style.width).toBe('100px')
    expect(style.height).toBe('100px')
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  it('load 事件把状态切到 success 并移除 loading 占位', async () => {
    const wrapper = mount(WdImg, { props: { src: 'a.png' } })
    const event = new Event('load')
    wrapper.get('image').element.dispatchEvent(event)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('load')?.[0]?.[0]).toBe(event)
    expect(wrapper.find('.wd-img__loading').exists()).toBe(false)
    expect(wrapper.find('image').exists()).toBe(true)
  })

  it('error 事件卸载 image，显示错误占位且保留事件对象', async () => {
    const wrapper = mount(WdImg, { props: { src: 'a.png' } })
    const event = new Event('error')
    wrapper.get('image').element.dispatchEvent(event)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('error')?.[0]?.[0]).toBe(event)
    expect(wrapper.find('image').exists()).toBe(false)
    expect(wrapper.find('.wd-img__error').exists()).toBe(true)
    expect(wrapper.find('.wd-img__loading').exists()).toBe(false)
  })

  it('src 变化必须重新进入 loading，新地址可再次触发 error', async () => {
    const wrapper = mount(WdImg, { props: { src: 'a.png' } })
    await wrapper.get('image').trigger('error')
    expect(wrapper.find('.wd-img__error').exists()).toBe(true)

    await wrapper.setProps({ src: 'b.png' })
    expect(wrapper.find('.wd-img__error').exists()).toBe(false)
    expect(wrapper.find('.wd-img__loading').exists()).toBe(true)
    const image = wrapper.get('image')
    expect(image.attributes('src')).toBe('b.png')

    await image.trigger('error')
    expect(wrapper.emitted('error')).toHaveLength(2)
    expect(wrapper.find('.wd-img__error').exists()).toBe(true)
  })

  it('src 变化后再次成功加载时退出 loading，不残留错误态', async () => {
    const wrapper = mount(WdImg, { props: { src: 'a.png' } })
    await wrapper.get('image').trigger('error')
    await wrapper.setProps({ src: 'b.png' })
    await wrapper.get('image').trigger('load')
    expect(wrapper.find('.wd-img__loading').exists()).toBe(false)
    expect(wrapper.find('.wd-img__error').exists()).toBe(false)
    expect(wrapper.emitted('load')).toHaveLength(1)
  })

  it('showLoading/showError 可关闭默认占位，但事件仍派发', async () => {
    const wrapper = mount(WdImg, { props: { src: 'a.png', showLoading: false, showError: false } })
    expect(wrapper.find('.wd-img__loading').exists()).toBe(false)
    await wrapper.get('image').trigger('error')
    expect(wrapper.find('.wd-img__error').exists()).toBe(false)
    expect(wrapper.emitted('error')).toHaveLength(1)
  })

  it('loading/error 插槽按状态渲染自定义内容', async () => {
    const wrapper = mount(WdImg, {
      props: { src: 'a.png' },
      slots: { loading: '<view class="custom-loading">加载中</view>', error: '<view class="custom-error">失败</view>' }
    })
    expect(wrapper.find('.custom-loading').exists()).toBe(true)
    expect(wrapper.find('.wd-img__loading-icon').exists()).toBe(false)
    await wrapper.get('image').trigger('error')
    expect(wrapper.find('.custom-loading').exists()).toBe(false)
    expect(wrapper.find('.custom-error').exists()).toBe(true)
    expect(wrapper.find('.wd-img__error-icon').exists()).toBe(false)
  })

  it('默认占位颜色与图标尺寸来自已有主题令牌', async () => {
    const wrapper = mount(WdImg)
    const loading = wrapper.get<HTMLElement>('.wd-img__loading').element.style
    const theme = (await import('../uni_modules/wot-ui-x/styles/theme')).resolveTheme()
    expectThemeBackground(loading.backgroundColor, 'img-loading-bg', normalizeColor(theme['filled-bottom']))
    expect(loading.color).toBe(normalizeColor(theme['text-placeholder'], 'color'))
    expect(loading.fontSize).toBe(theme['typography-body-size-main'])
  })
})

describe('Img 点击与预览', () => {
  afterEach(() => {
    delete (globalThis as { uni?: unknown }).uni
  })

  it('点击始终派发 click；未成功加载时不预览', async () => {
    const previewImage = previewMock()
    const wrapper = mount(WdImg, { props: { src: 'a.png', enablePreview: true } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(previewImage).not.toHaveBeenCalled()
  })

  it('成功加载后点击按 src 打开预览', async () => {
    const previewImage = previewMock()
    const wrapper = mount(WdImg, { props: { src: 'a.png', enablePreview: true } })
    await wrapper.get('image').trigger('load')
    await wrapper.trigger('click')
    expect(previewImage).toHaveBeenCalledTimes(1)
    expect(previewImage).toHaveBeenCalledWith({ urls: ['a.png'] })
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('previewSrc 优先于 src；enablePreview=false 不预览', async () => {
    const previewImage = previewMock()
    const wrapper = mount(WdImg, { props: { src: 'a.png', previewSrc: 'preview.png', enablePreview: true } })
    await wrapper.get('image').trigger('load')
    await wrapper.trigger('click')
    expect(previewImage).toHaveBeenCalledWith({ urls: ['preview.png'] })

    previewImage.mockClear()
    const disabled = mount(WdImg, { props: { src: 'a.png', enablePreview: false } })
    await disabled.get('image').trigger('load')
    await disabled.trigger('click')
    expect(previewImage).not.toHaveBeenCalled()
    expect(disabled.emitted('click')).toHaveLength(1)
  })

  it('没有 src 时不预览', async () => {
    const previewImage = previewMock()
    const wrapper = mount(WdImg, { props: { enablePreview: true } })
    await wrapper.trigger('click')
    expect(previewImage).not.toHaveBeenCalled()
  })

  it('平台缺少 previewImage 时明确告警，仍派发 click 且不伪造成功', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(WdImg, { props: { src: 'a.png', enablePreview: true } })
    await wrapper.get('image').trigger('load')
    await wrapper.trigger('click')
    expect(warn).toHaveBeenCalledWith('当前平台没有 uni.previewImage，未打开图片预览')
    expect(wrapper.emitted('click')).toHaveLength(1)
    warn.mockRestore()
  })
})

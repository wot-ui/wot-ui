import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdCurtain from '../uni_modules/wot-ui-x/components/wd-curtain/wd-curtain.vue'
import { DEFAULT_IMAGE_SCALE, isPositiveFinite, resolveImageScale, resolveImageStyle } from '../uni_modules/wot-ui-x/components/wd-curtain/image-size'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'

/** 只验证尺寸逻辑契约；jsdom 的 image 不会真正解码图片。 */
enableAutoUnmount(afterEach)
// 机器负载高时单测会超过默认 5s；这里是逻辑等待而不是断言变化。
vi.setConfig({ testTimeout: 30000, hookTimeout: 30000 })

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function dispatchLoad(element: Element, detail?: unknown) {
  element.dispatchEvent(new CustomEvent('load', { detail }))
}

function imageStyle(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('.wd-curtain__image').element as HTMLElement
}

it('关闭占位保留尺寸与偏移的取数回退，自定义字号优先且覆盖可更新', async () => {
  const themeVars = ref({ curtainContentCloseSize: '32px', curtainContentCloseInset: '16px' })
  const customCloseStyle = ref('')
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { themeVars: themeVars.value }, () =>
          h(WdCurtain, { modelValue: true, closePosition: 'bottom', src: '/fixture.png', customCloseStyle: customCloseStyle.value })
        )
    })
  )
  const cases = [
    ['32px', '16px', '', '48px'],
    ['40px', '8px', '', '48px'],
    ['20.5px', '2.5px', '', '23px'],
    ['', '', '', '48px'],
    ['invalid', 'invalid', '', '48px'],
    ['Infinity', '2px', '', '34px'],
    ['4rpx', '6rem', '', '10px'],
    ['32px', '7px', 'font-size:50px;', '57px'],
    ['32px', '5px', 'font-size:invalid;', '37px'],
    ['32px', '16px', 'font-size:0px;', '16px'],
    ['-3px', '5px', '', '2px']
  ] as const
  for (const [size, inset, custom, height] of cases) {
    themeVars.value = { curtainContentCloseSize: size, curtainContentCloseInset: inset }
    customCloseStyle.value = custom
    await settle()
    expect((wrapper.get('.wd-curtain__close-row').element as HTMLElement).style.height, `${size}/${inset}/${custom}`).toBe(height)
  }
})

describe('图片尺寸纯函数', () => {
  it('只接受正有限数', () => {
    expect(isPositiveFinite(280)).toBe(true)
    expect(isPositiveFinite(0)).toBe(false)
    expect(isPositiveFinite(-1)).toBe(false)
    expect(isPositiveFinite(Number.NaN)).toBe(false)
    expect(isPositiveFinite(Number.POSITIVE_INFINITY)).toBe(false)
    expect(isPositiveFinite('280')).toBe(false)
    expect(isPositiveFinite(undefined)).toBe(false)
  })

  it('非法 detail 保留当前比例，不产生 NaN / Infinity', () => {
    expect(resolveImageScale({ width: 1279, height: 1706 })).toBeCloseTo(1279 / 1706, 10)
    expect(resolveImageScale({ width: 600, height: 300 }, 2)).toBe(2)
    expect(resolveImageScale({ width: 0, height: 300 }, 2)).toBe(2)
    expect(resolveImageScale({ width: 300, height: 0 }, 2)).toBe(2)
    expect(resolveImageScale({ width: Number.NaN, height: 300 }, 2)).toBe(2)
    expect(resolveImageScale({ width: 300, height: Number.POSITIVE_INFINITY }, 2)).toBe(2)
    expect(resolveImageScale({}, 2)).toBe(2)
    expect(resolveImageScale(null, 2)).toBe(2)
    expect(resolveImageScale(undefined, 2)).toBe(2)
    // 当前比例本身非法时回到初始值。
    expect(resolveImageScale({ width: 300, height: 300 }, 0)).toBe(1)
    expect(resolveImageScale({ width: 300, height: 300 }, Number.NaN)).toBe(1)
  })

  it('width 未设置、0、负数与非法值都不输出自定义尺寸', () => {
    expect(resolveImageStyle(undefined, 1)).toBe('')
    expect(resolveImageStyle(0, 1)).toBe('')
    expect(resolveImageStyle(-280, 1)).toBe('')
    expect(resolveImageStyle(Number.NaN, 1)).toBe('')
    expect(resolveImageStyle(Number.POSITIVE_INFINITY, 1)).toBe('')
  })

  it('合法 width 使用 width / scale，非法 scale 回退为 1', () => {
    expect(resolveImageStyle(280, 1)).toBe('width:280px;height:280px;')
    expect(resolveImageStyle(280, 0)).toBe('width:280px;height:280px;')
    expect(resolveImageStyle(280, 2)).toBe('width:280px;height:140px;')
    expect(resolveImageStyle(280, 0.5)).toBe('width:280px;height:560px;')
  })

  it('关闭按钮占位高度 = 图标尺寸 + 偏移，令牌映射到已生成基础键', async () => {
    const tokens = Object.fromEntries(Object.entries(resolveTheme()).filter(([name]) => name.startsWith('curtain-')))
    expect(tokens).toEqual({
      'curtain-content-radius': '8px',
      'curtain-content-close-color': '#FFFFFFFF',
      'curtain-content-close-size': '32px',
      'curtain-content-close-inset': '16px'
    })
    const wrapper = mount(WdCurtain, { props: { modelValue: true, closePosition: 'bottom' } })
    await settle()
    expect((wrapper.get('.wd-curtain__close-row').element as HTMLElement).style.height).toBe('48px')
  })
})

describe('Curtain 图片尺寸行为', () => {
  it('load 前高度先等于 width，load 后按宽高比校正', async () => {
    const wrapper = mount(WdCurtain, { props: { modelValue: true, width: 280, src: '/static/demo/curtain/black-mao-1.png' } })
    await settle()
    const image = imageStyle(wrapper)
    expect(image.style.width).toBe('280px')
    expect(image.style.height).toBe('280px')

    dispatchLoad(image, { width: 1279, height: 1706 })
    await settle()
    expect(Number.parseFloat(image.style.height)).toBeCloseTo(280 / (1279 / 1706), 3)
    expect(wrapper.emitted('load')).toEqual([[]])
  })

  it('width 变化后使用当前比例重新计算，不残留旧宽度', async () => {
    const wrapper = mount(WdCurtain, { props: { modelValue: true, width: 280, src: '/static/demo/curtain/black-mao-1.png' } })
    await settle()
    const image = imageStyle(wrapper)
    dispatchLoad(image, { width: 600, height: 300 })
    await settle()
    expect(Number.parseFloat(image.style.height)).toBeCloseTo(140, 3)
    await wrapper.setProps({ width: 360 })
    await settle()
    expect(image.style.width).toBe('360px')
    expect(Number.parseFloat(image.style.height)).toBeCloseTo(180, 3)
  })

  it('快速换 src：比例立即复位，不被上一张图污染', async () => {
    const wrapper = mount(WdCurtain, { props: { modelValue: true, width: 280, src: '/static/demo/curtain/black-mao-1.png' } })
    await settle()
    dispatchLoad(imageStyle(wrapper), { width: 600, height: 300 })
    await settle()
    expect(Number.parseFloat(imageStyle(wrapper).style.height)).toBeCloseTo(140, 3)

    await wrapper.setProps({ src: '/static/deepseek-round-4/01/black-mao.png' })
    await settle()
    // 新图 load 前回到初始比例，高度先等于 width。
    expect(Number.parseFloat(imageStyle(wrapper).style.height)).toBeCloseTo(280, 3)
    dispatchLoad(imageStyle(wrapper), { width: 316, height: 236 })
    await settle()
    expect(Number.parseFloat(imageStyle(wrapper).style.height)).toBeCloseTo(280 / (316 / 236), 3)
  })

  it('换图后旧节点迟到的 load/error 不污染当前比例与事件', async () => {
    const wrapper = mount(WdCurtain, { props: { modelValue: true, width: 280, src: '/old.png' } })
    await settle()
    const oldImage = imageStyle(wrapper)
    await wrapper.setProps({ src: '/new.png' })
    await settle()
    dispatchLoad(imageStyle(wrapper), { width: 280, height: 560 })
    await settle()
    dispatchLoad(oldImage, { width: 600, height: 100 })
    oldImage.dispatchEvent(new Event('error'))
    await settle()
    expect(imageStyle(wrapper).style.height).toBe('560px')
    expect(wrapper.emitted('load')).toEqual([[]])
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  it('无效 load detail 不改变已有比例，也不产生 NaN / Infinity', async () => {
    const wrapper = mount(WdCurtain, { props: { modelValue: true, width: 280, src: '/static/demo/curtain/black-mao-1.png' } })
    await settle()
    const image = imageStyle(wrapper)
    dispatchLoad(image, { width: 600, height: 300 })
    await settle()
    dispatchLoad(image, { width: 600, height: 0 })
    await settle()
    dispatchLoad(image, { width: Number.NaN, height: 300 })
    await settle()
    dispatchLoad(image)
    await settle()
    expect(Number.parseFloat(image.style.height)).toBeCloseTo(140, 3)
    expect(image.getAttribute('style')).not.toContain('NaN')
    expect(image.getAttribute('style')).not.toContain('Infinity')
  })

  it('width=0 或无 width 时保持自然尺寸，只保留圆角', async () => {
    const zero = mount(WdCurtain, { props: { modelValue: true, width: 0, src: '/static/demo/curtain/black-mao-1.png' } })
    await settle()
    expect(imageStyle(zero).style.width).toBe('')
    expect(imageStyle(zero).style.height).toBe('')
    expect(imageStyle(zero).style.borderRadius).toBe('8px')

    const natural = mount(WdCurtain, { props: { modelValue: true, src: '/static/demo/curtain/black-mao-1.png' } })
    await settle()
    expect(imageStyle(natural).style.width).toBe('')
    expect(imageStyle(natural).style.height).toBe('')
  })

  it('error 只派发无 payload 的 error，且保留可重试的图片节点', async () => {
    const wrapper = mount(WdCurtain, { props: { modelValue: true, width: 280, src: '/static/demo/curtain/not-found.png' } })
    await settle()
    await wrapper.get('.wd-curtain__image').trigger('error')
    await settle()
    expect(wrapper.emitted('error')).toEqual([[]])
    expect(wrapper.find('.wd-curtain__image').exists()).toBe(true)
  })

  it('卸载后迟到的 load 不再派发或写入尺寸', async () => {
    let loadCount = 0
    const wrapper = mount(WdCurtain, {
      props: { modelValue: true, width: 280, src: '/static/demo/curtain/black-mao-1.png' },
      attrs: { onLoad: () => loadCount++ }
    })
    await settle()
    const image = wrapper.get('.wd-curtain__image').element
    wrapper.unmount()
    expect(() => dispatchLoad(image, { width: 600, height: 300 })).not.toThrow()
    await settle()
    expect(loadCount).toBe(0)
  })
})

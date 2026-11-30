import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import WdSwiperNav from '../uni_modules/wot-ui-x/components/wd-swiper-nav/wd-swiper-nav.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'

enableAutoUnmount(afterEach)

function mountNav(props: Record<string, unknown> = {}) {
  return mount(WdSwiperNav, { props })
}

describe('SwiperNav 默认值与显示门槛', () => {
  it('默认 current=0、horizontal、minShowNum=2、bottom、无按钮、total=0、dots', () => {
    const wrapper = mountNav()

    // total 0 < minShowNum 2：不渲染指示器，也不渲染控制按钮。
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
    expect(wrapper.findAll('.wd-swiper-nav__btn')).toHaveLength(0)
  })

  it('total >= minShowNum 才显示指示器，默认渲染 dots', () => {
    const wrapper = mountNav({ total: 3, current: 1 })
    const nav = wrapper.get('.wd-swiper-nav')
    expect(nav.classes()).toEqual(
      expect.arrayContaining(['wd-swiper-nav', 'wd-swiper-nav--horizontal', 'wd-swiper-nav--dots', 'wd-swiper-nav--bottom'])
    )
    const dots = wrapper.findAll('.wd-swiper-nav__item--dots')
    expect(dots).toHaveLength(3)
    expect(dots[0].classes()).not.toContain('is-active')
    expect(dots[1].classes()).toContain('is-active')
    expect(dots[1].classes()).toContain('is-horizontal')
    expect(nav.attributes('style')).toContain('bottom: 8px')
  })

  it('minShowNum 可调；total=1、minShowNum=1 时显示单个点', () => {
    const hidden = mountNav({ total: 1 })
    expect(hidden.find('.wd-swiper-nav').exists()).toBe(false)

    const shown = mountNav({ total: 1, minShowNum: 1 })
    expect(shown.findAll('.wd-swiper-nav__item--dots')).toHaveLength(1)
  })

  it('旧版 total=0、minShowNum=0 仍渲染空指示器容器', () => {
    const wrapper = mountNav({ total: 0, minShowNum: 0 })
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(true)
    expect(wrapper.findAll('.wd-swiper-nav__item--dots')).toHaveLength(0)
  })

  it('非法 total 不生成 NaN 节点', () => {
    const wrapper = mountNav({ total: Number.NaN, minShowNum: 0 })
    expect(wrapper.findAll('.wd-swiper-nav__item--dots')).toHaveLength(0)
  })
})

describe('SwiperNav 三种指示器类型', () => {
  it('dots-bar：激活项水平拉宽，非激活项保持点尺寸', () => {
    const wrapper = mountNav({ total: 3, current: 1, type: 'dots-bar' })
    const dots = wrapper.findAll('.wd-swiper-nav__item--dots-bar')
    expect(dots).toHaveLength(3)
    expect(dots[1].attributes('style')).toContain('width: 15px')
    expect(dots[0].attributes('style')).toContain('width: 6px')
  })

  it('dots-bar + vertical：激活项改为拉高', () => {
    const wrapper = mountNav({ total: 2, current: 0, type: 'dots-bar', direction: 'vertical' })
    const dot = wrapper.findAll('.wd-swiper-nav__item--dots-bar')[0]
    expect(dot.attributes('style')).toContain('height: 15px')
    expect(dot.attributes('style')).toContain('width: 6px')
  })

  it('fraction：显示 current+1/total 并带旧版内边距与背景', () => {
    const wrapper = mountNav({ total: 5, current: 2, type: 'fraction', indicatorPosition: 'top-right' })
    expect(wrapper.get('.wd-swiper-nav').classes()).toContain('wd-swiper-nav--fraction')
    expect(wrapper.get('.wd-swiper-nav__fraction-text').text()).toBe('3/5')
    expect(wrapper.findAll('.wd-swiper-nav__item--fraction')).toHaveLength(0)
    const style = wrapper.get('.wd-swiper-nav').attributes('style')
    expect(style).toContain('padding: 2px 6px')
    expect(style).toContain('border-radius: 4px')
    expect(style).toContain('top: 8px')
    expect(style).toContain('right: 8px')
  })

  it('fraction 在 total 小于门槛时同样隐藏', () => {
    const wrapper = mountNav({ total: 1, type: 'fraction' })
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
  })
})

describe('SwiperNav 位置、方向与主题令牌', () => {
  it('8 个位置各自输出具体偏移', () => {
    const bottomRight = mountNav({ total: 2, indicatorPosition: 'bottom-right' })
    expect(bottomRight.get('.wd-swiper-nav').attributes('style')).toContain('right: 8px')
    expect(bottomRight.get('.wd-swiper-nav').attributes('style')).toContain('bottom: 8px')

    const left = mountNav({ total: 2, indicatorPosition: 'left' })
    expect(left.get('.wd-swiper-nav').attributes('style')).toContain('left: 8px')
    expect(left.get('.wd-swiper-nav').attributes('style')).toContain('top: 50%')

    const top = mountNav({ total: 2, indicatorPosition: 'top' })
    expect(top.get('.wd-swiper-nav').attributes('style')).toContain('top: 8px')
    expect(top.get('.wd-swiper-nav').attributes('style')).toContain('translateX(-50%)')

    const topLeft = mountNav({ total: 2, indicatorPosition: 'top-left' })
    expect(topLeft.get('.wd-swiper-nav').attributes('style')).toContain('left: 8px')
    expect(topLeft.get('.wd-swiper-nav').attributes('style')).toContain('top: 8px')
  })

  it('vertical：容器纵向排列，点的间距改为上下', () => {
    const wrapper = mountNav({ total: 2, direction: 'vertical', type: 'dots-bar' })
    expect(wrapper.get('.wd-swiper-nav').classes()).toContain('wd-swiper-nav--vertical')
    const dot = wrapper.findAll('.wd-swiper-nav__item--dots-bar')[0]
    expect(dot.classes()).toContain('is-vertical')
    expect(dot.attributes('style')).toContain('margin: 4px 0px')
  })

  it('默认令牌输出具体颜色：非激活 #C9CBD4、激活 #FFFFFF', () => {
    const wrapper = mountNav({ total: 2, current: 1 })
    const dots = wrapper.findAll('.wd-swiper-nav__item--dots')
    expect(dots[0].attributes('style')).toContain('rgb(201, 203, 212)')
    expect(dots[1].attributes('style')).toContain('rgb(255, 255, 255)')
  })

  it('customClass 与 customStyle 落到指示器根节点', () => {
    const wrapper = mountNav({ total: 2, customClass: 'my-nav', customStyle: 'bottom:2px;' })
    const nav = wrapper.get('.wd-swiper-nav')
    expect(nav.classes()).toContain('my-nav')
    expect(nav.attributes('style')).toContain('bottom: 2px')
  })
})

describe('SwiperNav 控制按钮独立于指示器门槛', () => {
  it('showControls=true、total=0 时仍显示按钮，但不显示指示器', () => {
    const wrapper = mountNav({ showControls: true })
    expect(wrapper.findAll('.wd-swiper-nav__btn')).toHaveLength(2)
    expect(wrapper.find('.wd-swiper-nav').exists()).toBe(false)
  })

  it('点击按钮只 emit change({dir,source})，不修改 current', async () => {
    const wrapper = mountNav({ total: 3, current: 1, showControls: true })
    await wrapper.get('.wd-swiper-nav__btn--prev').trigger('click')
    await wrapper.get('.wd-swiper-nav__btn--next').trigger('click')
    expect(wrapper.emitted('change')).toEqual([[{ dir: 'prev', source: 'nav' }], [{ dir: 'next', source: 'nav' }]])
    expect(wrapper.props('current')).toBe(1)
    expect(wrapper.emitted('update:current')).toBeUndefined()
  })

  it('showControls=false 时不渲染按钮', () => {
    const wrapper = mountNav({ total: 3 })
    expect(wrapper.findAll('.wd-swiper-nav__btn')).toHaveLength(0)
  })

  it('按钮图标使用 left/right、24px 容器与 16px 图标令牌', () => {
    const wrapper = mountNav({ total: 3, showControls: true })
    const icons = wrapper.findAllComponents(WdIcon)
    expect(icons).toHaveLength(2)
    expect(icons[0].props('name')).toBe('left')
    expect(icons[1].props('name')).toBe('right')
    expect(icons[0].props('size')).toBe('16px')
    expect(icons[0].props('color')).toBe('#FFFFFFFF')
    const prev = wrapper.get('.wd-swiper-nav__btn--prev')
    expect(prev.attributes('style')).toContain('width: 24px')
    expect(prev.attributes('style')).toContain('left: 12px')
  })
})

import { afterEach, describe, expect, expectTypeOf, it } from 'vitest'
import type { TabbarItemProps } from '../uni_modules/wot-ui-x'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdTabbar from '../uni_modules/wot-ui-x/components/wd-tabbar/wd-tabbar.vue'
import WdTabbarItem from '../uni_modules/wot-ui-x/components/wd-tabbar-item/wd-tabbar-item.vue'
import WdBadge from '../uni_modules/wot-ui-x/components/wd-badge/wd-badge.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { TABBAR_ITEM_DEFAULT_BADGE_MAX } from '../uni_modules/wot-ui-x/components/wd-tabbar-item/badge'

enableAutoUnmount(afterEach)

const defaultTokens = resolveTheme('light')

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountItem(
  itemProps: Record<string, unknown>,
  tabbarProps: Record<string, unknown> = { modelValue: 0 },
  itemSlots: Record<string, () => unknown> = {}
) {
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(WdTabbar, tabbarProps as never, {
          default: () => [h(WdTabbarItem, itemProps as never, itemSlots)]
        })
    })
  )
  return wrapper
}

function findItem(wrapper: ReturnType<typeof mountItem>) {
  return wrapper.find('.wd-tabbar-item')
}

describe('TabbarItem 内容与颜色', () => {
  it('activeIcon 仅在选中时生效，动态更新和清空后使用最新图标', async () => {
    expectTypeOf<Pick<TabbarItemProps, 'activeIcon'>>().toEqualTypeOf<{ activeIcon?: string }>()
    const icon = ref('home')
    const activeIcon = ref<string>()
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 'home', activeColor: 'red', inactiveColor: 'blue', beforeChange: () => false },
      slots: { default: () => h(WdTabbarItem, { name: 'home', icon: icon.value, activeIcon: activeIcon.value, value: 3 }) }
    })
    await flush()
    const current = () => wrapper.getComponent(WdIcon)
    expect(current().props('name')).toBe('home')
    activeIcon.value = 'home-fill'
    await nextTick()
    expect(current().props('name')).toBe('home-fill')
    expect(current().props('color')).toBe('red')
    expect(current().props('size')).toBe(defaultTokens['n-24'])
    expect(wrapper.getComponent(WdBadge).props('value')).toBe(3)

    icon.value = 'store'
    activeIcon.value = '/static/selected.png'
    await nextTick()
    expect(wrapper.get('.wd-icon__image').attributes('src')).toBe('/static/selected.png')
    activeIcon.value = ''
    await nextTick()
    expect(current().props('name')).toBe('store')

    activeIcon.value = 'home-fill'
    await wrapper.setProps({ modelValue: 'other' })
    expect(current().props('name')).toBe('store')
    icon.value = 'user'
    await wrapper.get('.wd-tabbar-item').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(current().props('name')).toBe('user')
    expect(current().props('color')).toBe('blue')
  })

  it('仅传 activeIcon 时按索引选中才显示图标', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 1 },
      slots: { default: () => h(WdTabbarItem, { activeIcon: 'home-fill' }) }
    })
    await flush()
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    await wrapper.setProps({ modelValue: 0 })
    expect(wrapper.getComponent(WdIcon).props('name')).toBe('home-fill')
    await wrapper.setProps({ modelValue: 1 })
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
  })

  it('选中图标不覆盖作用域图标插槽或默认插槽', async () => {
    const props = { icon: 'home', activeIcon: 'home-fill' }
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0 },
      slots: {
        default: () => [
          h(WdTabbarItem, { ...props, name: 0 }, { icon: ({ active }: { active: boolean }) => h('text', String(active)) }),
          h(WdTabbarItem, { ...props, name: 1 }, () => h('text', '发布'))
        ]
      }
    })
    await flush()
    expect(wrapper.text()).toContain('true')
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    await wrapper.setProps({ modelValue: 1 })
    expect(wrapper.text()).toContain('false')
    expect(wrapper.text()).toContain('发布')
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
  })

  it('渲染 title 与内置图标，颜色/字号/行高显式输出', async () => {
    const wrapper = mountItem({ title: '首页', icon: 'home' })
    await flush()
    const item = findItem(wrapper)
    const title = item.find('.wd-tabbar-item__body-title')
    const icon = item.find('.wd-tabbar-item__body-icon')
    expect(title.text()).toBe('首页')
    expect(title.classes()).toContain('is-active')
    const titleStyle = (title.element as HTMLElement).style
    expect(titleStyle.fontSize).toBe(defaultTokens['typography-label-size-extra-small'])
    expect(titleStyle.lineHeight).toBe(defaultTokens['typography-label-line-height-size-extra-small'])
    expect(titleStyle.color).not.toBe('')
    expect(icon.exists()).toBe(true)
    expect((icon.element as HTMLElement).style.width).toBe(defaultTokens['n-24'])
  })

  it('父级 activeColor/inactiveColor 只作用于图标与文字，未激活项用 inactiveColor', async () => {
    const wrapper = mountItem({ title: '分类', icon: 'store' }, { modelValue: 1, activeColor: '#ff0000', inactiveColor: '#00ff00' })
    await flush()
    const title = wrapper.find('.wd-tabbar-item__body-title')
    expect(title.classes()).toContain('is-inactive')
    expect((title.element as HTMLElement).style.color).toBe('rgb(0, 255, 0)')
    expect(wrapper.find('.wd-icon').exists()).toBe(true)
  })

  it('没有 title 时不渲染标题文本，只有 icon 时仍渲染图标', async () => {
    const wrapper = mountItem({ icon: 'home' })
    await flush()
    expect(wrapper.find('.wd-tabbar-item__body-title').exists()).toBe(false)
    expect(wrapper.find('.wd-tabbar-item__body-icon').exists()).toBe(true)
  })

  it('icon slot 得到 active 并替换内置图标', async () => {
    const wrapper = mountItem({ title: '首页', icon: 'home' }, { modelValue: 0 }, { icon: () => h('text', { class: 'my-icon' }, 'icon') })
    await flush()
    expect(wrapper.find('.my-icon').text()).toBe('icon')
    expect(wrapper.find('.wd-tabbar-item__body-icon').exists()).toBe(false)
  })

  it('default slot 完全替换 Badge/图标/标题', async () => {
    const wrapper = mountItem({ title: '首页', icon: 'home', value: 3 }, { modelValue: 0 }, { default: () => h('text', { class: 'custom' }, '发布') })
    await flush()
    expect(wrapper.find('.custom').text()).toBe('发布')
    expect(wrapper.findComponent(WdBadge).exists()).toBe(false)
    expect(wrapper.find('.wd-tabbar-item__body').exists()).toBe(false)
    expect(wrapper.find('.wd-tabbar-item__body-title').exists()).toBe(false)
  })

  it('显式 0/空串 name 与父级 modelValue 严格相等才激活', async () => {
    const zero = mountItem({ title: '零', name: 0 }, { modelValue: 0 })
    await flush()
    expect(zero.find('.wd-tabbar-item__body-title').classes()).toContain('is-active')

    const stringZero = mountItem({ title: '零', name: 0 }, { modelValue: '0' })
    await flush()
    expect(stringZero.find('.wd-tabbar-item__body-title').classes()).toContain('is-inactive')

    const empty = mountItem({ title: '空串', name: '' }, { modelValue: '' })
    await flush()
    expect(empty.find('.wd-tabbar-item__body-title').classes()).toContain('is-active')
  })

  it('customClass/customStyle 作用在项根节点', async () => {
    const wrapper = mountItem({ title: '首页', customClass: 'my-item', customStyle: 'opacity:0.5;' })
    await flush()
    const item = findItem(wrapper)
    expect(item.classes()).toContain('my-item')
    expect((item.element as HTMLElement).style.opacity).toBe('0.5')
  })
})

describe('TabbarItem 徽标合并', () => {
  function badgePropsOf(wrapper: ReturnType<typeof mountItem>) {
    return wrapper.findComponent(WdBadge).props()
  }

  it('value/max/isDot 透传，缺省 max 补 99', async () => {
    const wrapper = mountItem({ value: 200, isDot: true })
    await flush()
    const badge = badgePropsOf(wrapper)
    expect(badge.value).toBe(200)
    expect(badge.isDot).toBe(true)
    expect(badge.max).toBe(TABBAR_ITEM_DEFAULT_BADGE_MAX)
  })

  it('显式 value/max 覆盖 badgeProps，且 badgeProps 不被调用者以外的合并改写', async () => {
    const source = { type: 'warning', value: 5, max: 50, isDot: true }
    const snapshot = { ...source }
    const wrapper = mountItem({ value: 30, max: 10, badgeProps: source })
    await flush()
    const badge = badgePropsOf(wrapper)
    expect(badge.value).toBe(30)
    expect(badge.max).toBe(10)
    expect(badge.type).toBe('warning')
    // isDot 是 Boolean 默认 false，未传也会覆盖 badgeProps.isDot=true。
    expect(badge.isDot).toBe(false)
    expect(source).toEqual(snapshot)
  })

  it('badgeProps 单独提供时保留其 value/max/isDot', async () => {
    const wrapper = mountItem({ badgeProps: { value: 7, max: 20, isDot: true } })
    await flush()
    const badge = badgePropsOf(wrapper)
    expect(badge.value).toBe(7)
    expect(badge.max).toBe(20)
    // 项自身 isDot 默认 false 仍覆盖 badgeProps。
    expect(badge.isDot).toBe(false)
  })

  it('value 0 与空串保留；undefined 不抹掉 badgeProps 内同名值', async () => {
    const zero = mountItem({ value: 0 })
    await flush()
    expect(badgePropsOf(zero).value).toBe(0)

    const empty = mountItem({ value: '' })
    await flush()
    expect(badgePropsOf(empty).value).toBe('')

    const fallback = mountItem({ badgeProps: { value: 9 } })
    await flush()
    expect(badgePropsOf(fallback).value).toBe(9)
  })

  it('badgeProps 的 undefined 被过滤，false/0 保留', async () => {
    const wrapper = mountItem({ badgeProps: { hidden: false, showZero: true, value: undefined } })
    await flush()
    const badge = badgePropsOf(wrapper)
    expect(badge.hidden).toBe(false)
    expect(badge.showZero).toBe(true)
    expect(badge.value).toBeUndefined()
  })
})

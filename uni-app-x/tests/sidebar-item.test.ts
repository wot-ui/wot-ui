import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSidebar from '../uni_modules/wot-ui-x/components/wd-sidebar/wd-sidebar.vue'
import WdSidebarItem from '../uni_modules/wot-ui-x/components/wd-sidebar-item/wd-sidebar-item.vue'
import { mergeSidebarBadgeProps, SIDEBAR_ITEM_DEFAULT_BADGE_MAX } from '../uni_modules/wot-ui-x/components/wd-sidebar-item/badge'
const SIDEBAR_ITEM_FONT_WEIGHT_ACTIVE = '700'
const SIDEBAR_ITEM_MIN_HEIGHT = '52px'
import { iconCodepoints } from '../uni_modules/wot-ui-x/components/wd-icon/icons.generated'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { BadgeProps } from '../uni_modules/wot-ui-x/components/wd-badge/types'

enableAutoUnmount(afterEach)

const tokens = resolveTheme()

function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

async function flush() {
  for (let index = 0; index < 6; index++) await nextTick()
}

function css(target: { element: Element }, property: string): string {
  return (target.element as HTMLElement).style.getPropertyValue(property)
}

interface ItemOptions {
  label?: string
  value?: number | string
  disabled?: boolean
  badge?: string | number
  badgeProps?: Partial<BadgeProps>
  isDot?: boolean
  max?: number
  icon?: string
  iconPrefix?: string
  cssIcon?: boolean | string
  customClass?: string
  customStyle?: string
}

function renderItem(options: ItemOptions) {
  return h(WdSidebarItem, {
    value: options.value === undefined ? 0 : options.value,
    label: options.label === undefined ? '标签名称' : options.label,
    disabled: options.disabled,
    badge: options.badge,
    badgeProps: options.badgeProps,
    isDot: options.isDot,
    max: options.max,
    icon: options.icon,
    iconPrefix: options.iconPrefix,
    cssIcon: options.cssIcon,
    customClass: options.customClass,
    customStyle: options.customStyle
  })
}

function mountSingle(options: ItemOptions = {}, modelValue?: number | string) {
  return mount(WdSidebar, {
    props: { modelValue: modelValue === undefined ? (options.value === undefined ? 0 : options.value) : modelValue },
    slots: { default: () => renderItem(options) },
    global: { config: { warnHandler: () => {} } }
  })
}

function mountList(items: (ItemOptions & { label: string })[], modelValue: number | string = 0, extra: Record<string, unknown> = {}) {
  return mount(WdSidebar, {
    props: { modelValue, ...extra },
    slots: {
      default: () => items.map((item, index) => h(WdSidebarItem, { key: index, ...item, value: item.value === undefined ? index : item.value }))
    },
    global: { config: { warnHandler: () => {} } }
  })
}

describe('SidebarItem 基础渲染与状态', () => {
  it('渲染标题文本与基础 token', async () => {
    const wrapper = mountSingle({ label: '标签名称' }, 9)
    await flush()
    const item = wrapper.find('.wd-sidebar-item')
    expect(item.exists()).toBe(true)
    expect(item.text()).toContain('标签名称')
    expect(css(item.get('.wd-sidebar-item__content'), 'padding-top')).toBe(normalize('padding-top', tokens['padding-extra-tight']))
    expect(css(item.get('.wd-sidebar-item__content'), 'padding-bottom')).toBe(normalize('padding-bottom', tokens['padding-extra-tight']))
    expect(css(item.get('.wd-sidebar-item__content'), 'padding-left')).toBe(normalize('padding-left', tokens['padding-extra-loose']))
    expect(css(item.get('.wd-sidebar-item__content'), 'padding-right')).toBe(normalize('padding-right', tokens['padding-extra-loose']))
    expect(css(item, 'min-height')).toBe(SIDEBAR_ITEM_MIN_HEIGHT)
    expect(css(item, 'color')).toBe(normalize('color', tokens['text-main']))
    expectThemeBackground(css(item, 'background-color'), 'sidebar-item-bg', normalize('background-color', tokens['filled-bottom']))
    expect(css(item, 'font-size')).toBe(normalize('font-size', tokens['typography-body-size-main']))
    expect(css(item, 'line-height')).toBe(normalize('line-height', tokens['typography-body-line-height-size-main']))
  })

  it('选中项使用主色、加粗、激活背景与真实指示条节点', async () => {
    const wrapper = mountSingle({})
    await flush()
    const item = wrapper.find('.wd-sidebar-item')
    expect(item.classes()).toContain('wd-sidebar-item--active')
    expect(css(item, 'color')).toBe(normalize('color', tokens['primary-6']))
    expectThemeBackground(css(item, 'background-color'), 'sidebar-item-bg-active', normalize('background-color', tokens['filled-oppo']))
    const label = item.find('.wd-sidebar-item__label')
    expect(css(label, 'font-weight')).toBe(SIDEBAR_ITEM_FONT_WEIGHT_ACTIVE)
    const indicator = item.find('.wd-sidebar-item__indicator')
    expect(indicator.exists()).toBe(true)
    expect(css(indicator, 'width')).toBe('2px')
    expect(css(indicator, 'height')).toBe('20px')
    expect(css(indicator, 'background-color')).toBe(normalize('background-color', tokens['primary-6']))
    expect(css(indicator, 'border-radius')).toBe('2px')
  })

  it('禁用项使用禁用色且不带选中态', async () => {
    const wrapper = mountSingle({ disabled: true }, 9)
    await flush()
    const item = wrapper.find('.wd-sidebar-item')
    expect(item.classes()).toContain('wd-sidebar-item--disabled')
    expect(item.classes()).not.toContain('wd-sidebar-item--active')
    expect(css(item, 'color')).toBe(normalize('color', tokens['text-disabled']))
    expect(item.find('.wd-sidebar-item__indicator').exists()).toBe(false)
  })

  it('customClass 与 customStyle 追加到根节点并保持覆盖优先级', async () => {
    const wrapper = mountSingle({ customClass: 'my-sidebar-item', customStyle: 'color:red;' }, 9)
    await flush()
    const item = wrapper.find('.wd-sidebar-item')
    expect(item.classes()).toContain('my-sidebar-item')
    expect(css(item, 'color')).toBe('red')
  })
})

describe('SidebarItem 邻接圆角', () => {
  const three: (ItemOptions & { label: string })[] = [
    { label: 'A', value: 0 },
    { label: 'B', value: 1 },
    { label: 'C', value: 2 }
  ]

  it('选中中间项：前一项右下圆角、后一项右上圆角', async () => {
    const wrapper = mountList(three, 1)
    await flush()
    const items = wrapper.findAll('.wd-sidebar-item')
    expect(items[0].classes()).toContain('wd-sidebar-item--prefix')
    expect(css(items[0], 'border-bottom-right-radius')).toBe(normalize('border-bottom-right-radius', tokens['radius-large']))
    expect(css(items[0], 'border-top-right-radius')).toBe('')
    expect(items[2].classes()).toContain('wd-sidebar-item--suffix')
    expect(css(items[2], 'border-top-right-radius')).toBe(normalize('border-top-right-radius', tokens['radius-large']))
    expect(css(items[2], 'border-bottom-right-radius')).toBe('')
    expect(items[1].classes()).not.toContain('wd-sidebar-item--prefix')
    expect(items[1].classes()).not.toContain('wd-sidebar-item--suffix')
  })

  it('选中首项与末项时只给相邻的一侧圆角', async () => {
    const first = mountList(three, 0)
    await flush()
    const firstItems = first.findAll('.wd-sidebar-item')
    expect(firstItems[0].classes()).not.toContain('wd-sidebar-item--suffix')
    expect(firstItems[1].classes()).toContain('wd-sidebar-item--suffix')

    const last = mountList(three, 2)
    await flush()
    const lastItems = last.findAll('.wd-sidebar-item')
    expect(lastItems[1].classes()).toContain('wd-sidebar-item--prefix')
    expect(lastItems[2].classes()).not.toContain('wd-sidebar-item--prefix')
  })

  it('没有匹配选中项时首项不再误得 suffix 圆角', async () => {
    const wrapper = mountList(three, 99)
    await flush()
    const items = wrapper.findAll('.wd-sidebar-item')
    expect(items[0].classes()).not.toContain('wd-sidebar-item--suffix')
    expect(items[0].classes()).not.toContain('wd-sidebar-item--prefix')
    expect(css(items[0], 'border-top-right-radius')).toBe('')
    expect(items.every((item) => !item.classes().includes('wd-sidebar-item--active'))).toBe(true)
  })

  it('重复 value 都标记选中，邻接仍取顺序中第一个匹配项', async () => {
    const wrapper = mountList(
      [
        { label: 'A', value: 1 },
        { label: 'B', value: 1 },
        { label: 'C', value: 2 }
      ],
      1
    )
    await flush()
    const items = wrapper.findAll('.wd-sidebar-item')
    expect(items[0].classes()).toContain('wd-sidebar-item--active')
    expect(items[1].classes()).toContain('wd-sidebar-item--active')
    expect(items[1].classes()).toContain('wd-sidebar-item--suffix')
  })

  it('成员删除后邻接圆角随新顺序更新', async () => {
    const items = ref<(ItemOptions & { label: string; value: number | string })[]>([
      { label: 'A', value: 0 },
      { label: 'B', value: 1 },
      { label: 'C', value: 2 }
    ])
    const wrapper = mount(WdSidebar, {
      props: { modelValue: 2 },
      slots: { default: () => items.value.map((item, index) => h(WdSidebarItem, { key: index, ...item })) },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    items.value = [items.value[1], items.value[2]]
    await flush()
    const next = wrapper.findAll('.wd-sidebar-item')
    expect(next.map((item) => item.text())).toEqual(['B', 'C'])
    expect(next[0].classes()).toContain('wd-sidebar-item--prefix')
    expect(next[1].classes()).not.toContain('wd-sidebar-item--suffix')
  })
})

describe('SidebarItem 徽标合并不变性', () => {
  it('不修改调用者对象，返回新对象', () => {
    const source: Partial<BadgeProps> = { type: 'warning', value: 55, max: 99 }
    const snapshot = JSON.parse(JSON.stringify(source))
    const merged = mergeSidebarBadgeProps(source, { max: 9, isDot: undefined, value: undefined })
    expect(source).toEqual(snapshot)
    expect(merged).not.toBe(source)
    expect(merged).toEqual({ type: 'warning', value: 55, max: 9 })
  })

  it('只保留显式值：false/0/空串保留，undefined 被过滤且不抹掉桶内值', () => {
    const source = { hidden: false, showZero: false, bgColor: '', value: 0, max: 0, isDot: false, shape: undefined } as Partial<BadgeProps>
    const merged = mergeSidebarBadgeProps(source, { max: undefined, isDot: undefined, value: undefined })
    expect(merged).toEqual({ hidden: false, showZero: false, bgColor: '', value: 0, max: 0, isDot: false })

    const override = mergeSidebarBadgeProps({ max: 5, isDot: true, value: 3 }, { max: undefined, isDot: undefined, value: undefined })
    expect(override).toEqual({ max: 5, isDot: true, value: 3 })
  })

  it('缺省 max 补 99，显式 0 保留', () => {
    expect(mergeSidebarBadgeProps(undefined, { max: undefined, isDot: undefined, value: 5 }).max).toBe(SIDEBAR_ITEM_DEFAULT_BADGE_MAX)
    expect(mergeSidebarBadgeProps({ type: 'primary' }, { max: undefined, isDot: undefined, value: undefined }).max).toBe(99)
    expect(mergeSidebarBadgeProps({}, { max: 0, isDot: undefined, value: 5 }).max).toBe(0)
  })

  it('渲染后不向调用者 badgeProps 写入 max 或任何覆盖值', async () => {
    const source: Partial<BadgeProps> = { type: 'warning', value: 55 }
    const wrapper = mountList([{ label: 'A', value: 0, badgeProps: source }], 0)
    await flush()
    expect(source).toEqual({ type: 'warning', value: 55 })
    expect('max' in source).toBe(false)
    expect(wrapper.find('.wd-badge__text').text()).toBe('55')
  })

  it('显式 badge/isDot/max 覆盖 badgeProps，未传时沿用桶内值', async () => {
    const wrapper = mountList(
      [
        { label: 'A', value: 0, badgeProps: { value: 55, type: 'warning', max: 9 }, max: 99 },
        { label: 'B', value: 1, badgeProps: { isDot: true }, isDot: false, badge: 5 },
        { label: 'C', value: 2, badgeProps: { value: 7, max: 99 } }
      ],
      0
    )
    await flush()
    const badges = wrapper.findAll('.wd-badge')
    expect(badges[0].find('.wd-badge__text').text()).toBe('55')
    expect(badges[1].find('.wd-badge__text').text()).toBe('5')
    expect(badges[2].find('.wd-badge__text').text()).toBe('7')
  })

  it('数字徽标按默认 max=99 截断，数字字符串不截断', async () => {
    const wrapper = mountList(
      [
        { label: 'A', value: 0, badge: 150 },
        { label: 'B', value: 1, badge: '150' }
      ],
      0
    )
    await flush()
    const badges = wrapper.findAll('.wd-badge')
    expect(badges[0].find('.wd-badge__text').text()).toBe('99+')
    expect(badges[1].find('.wd-badge__text').text()).toBe('150')
  })

  it('badgeProps 的类型与点状徽标生效，点状不显示文字', async () => {
    const wrapper = mountList(
      [
        { label: 'A', value: 0, badgeProps: { type: 'warning', value: 55 } },
        { label: 'B', value: 1, isDot: true }
      ],
      0
    )
    await flush()
    const badges = wrapper.findAll('.wd-badge')
    const content = badges[0].find('.wd-badge__content')
    expect((content.element as HTMLElement).style.backgroundColor).toBe(normalize('background-color', tokens['badge-warning-bg']))
    const dot = badges[1].find('.wd-badge__content')
    expect(dot.exists()).toBe(true)
    expect(badges[1].find('.wd-badge__text').exists()).toBe(false)
  })
})

describe('SidebarItem 图标与插槽', () => {
  it('icon 渲染内置图标、使用图标令牌尺寸与右边距', async () => {
    const wrapper = mountSingle({ icon: 'thumb-up' })
    await flush()
    const icon = wrapper.find('.wd-icon')
    expect(icon.exists()).toBe(true)
    expect(css(icon, 'width')).toBe(normalize('width', tokens['n-20']))
    expect(css(icon, 'margin-right')).toBe(normalize('margin-right', tokens['padding-ultra-tight']))
    expect(icon.find('.wd-icon__glyph').text()).toBe(iconCodepoints['thumb-up'])
    expect(icon.find('.wd-icon__glyph').attributes('style')).toContain('color')
  })

  it('icon 插槽优先于 icon 属性', async () => {
    const wrapper = mount(WdSidebar, {
      props: { modelValue: 0 },
      slots: {
        default: () => h(WdSidebarItem, { value: 0, label: 'A', icon: 'thumb-up' }, { icon: () => h('text', { class: 'slot-icon' }, '自定义') })
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    expect(wrapper.find('.slot-icon').exists()).toBe(true)
    expect(wrapper.find('.wd-icon').exists()).toBe(false)
  })

  it('iconPrefix/cssIcon 为 API 对齐保留但不渲染 CSS 图标，icon 仍渲染内置图标', async () => {
    const cssOnly = mountSingle({ cssIcon: 'iconfont icon-star', iconPrefix: 'iconfont' })
    await flush()
    expect(cssOnly.find('.wd-icon').exists()).toBe(false)

    const withName = mountSingle({ icon: 'thumb-up', cssIcon: 'iconfont icon-star', iconPrefix: 'iconfont' })
    await flush()
    expect(withName.find('.wd-icon__glyph').text()).toBe(iconCodepoints['thumb-up'])
  })

  it('独立使用（无父级）不报错、不高亮、点击无事件', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(WdSidebarItem, { props: { label: '独立', value: 0 } })
    await flush()
    expect(wrapper.classes()).not.toContain('wd-sidebar-item--active')
    expect(wrapper.find('.wd-sidebar-item__indicator').exists()).toBe(false)
    await wrapper.trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    warn.mockRestore()
  })
})

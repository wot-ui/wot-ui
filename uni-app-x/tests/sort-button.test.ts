import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSortButton from '../uni_modules/wot-ui-x/components/wd-sort-button/wd-sort-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import type { SortButtonValue } from '../uni_modules/wot-ui-x/components/wd-sort-button/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

it('像素解析保持可接受格式，非像素偏移与圆角回退随主题覆盖更新', async () => {
  const themeVars = ref({ sortButtonRightSize: '16px', sortButtonArrowIconSize: '24px', sortButtonLineHeight: '4px' })
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(WdConfigProvider, { themeVars: themeVars.value }, () => h(WdSortButton, { modelValue: 1, line: true }))
    })
  )
  const cases = [
    ['16px', '24px', '4px', '-4px', '2px'],
    ['20', '12', '5', '4px', '2.5px'],
    [' 16px ', '24px', ' 4px ', '-4px', '2px'],
    ['0px', '0px', '0px', '0px', '0px'],
    ['1.5px', '2px', '1.5px', '-0.25px', '0.75px'],
    ['16rpx', '24px', '2rem', '0px', '9999px'],
    ['calc(16px + 2px)', '24px', 'calc(4px + 2px)', '0px', '9999px'],
    ['', '24px', '', '0px', '9999px'],
    ['16px', 'Infinity', 'invalid', '0px', '9999px'],
    ['16px', '+24px', '1e2', '0px', '9999px'],
    ['16px', '.5px', '4rpx', '0px', '9999px']
  ] as const
  for (const [right, icon, lineHeight, left, radius] of cases) {
    themeVars.value = { sortButtonRightSize: right, sortButtonArrowIconSize: icon, sortButtonLineHeight: lineHeight }
    await nextTick()
    await nextTick()
    const arrows = wrapper.findAll('.wd-sort-button__arrow')
    expect(arrows).toHaveLength(2)
    for (const arrow of arrows) expect((arrow.element as HTMLElement).style.left, `${right}/${icon}`).toBe(left)
    expect((wrapper.get('.wd-sort-button__line').element as HTMLElement).style.borderRadius, lineHeight).toBe(radius)
  }
})

const light = resolveTheme('light')
const dark = resolveTheme('dark')

/** 令牌是 8 位 hex，jsdom 会归一化为 rgb()。 */
function cssColor(value: string): string {
  const hex = value.replace('#', '').slice(0, 6)
  return `rgb(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)})`
}

function lastEmitted<T>(wrapper: ReturnType<typeof mount>, event: string): T | undefined {
  const list = wrapper.emitted(event) as T[][] | undefined
  return list?.[list.length - 1]?.[0]
}

function textOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.get('.wd-sort-button__text').element as HTMLElement
}

function iconAt(wrapper: ReturnType<typeof mount>, index: number) {
  return wrapper.findAllComponents(WdIcon)[index]
}

const cycles: Array<{ name: string; props: Record<string, unknown>; expected: SortButtonValue[] }> = [
  { name: '默认循环 0 → 1 → -1 → 1', props: {}, expected: [1, -1, 1, -1, 1] },
  { name: 'allowReset 循环 0 → 1 → -1 → 0', props: { allowReset: true }, expected: [1, -1, 0, 1, -1] },
  { name: 'descFirst 循环 0 → -1 → 1 → -1', props: { descFirst: true }, expected: [-1, 1, -1, 1, -1] },
  { name: 'allowReset + descFirst 循环 0 → -1 → 1 → 0', props: { allowReset: true, descFirst: true }, expected: [-1, 1, 0, -1, 1] }
]

describe('SortButton 受控循环', () => {
  it.each(cycles)('$name', async ({ props, expected }) => {
    const wrapper = mount(WdSortButton, { props: { modelValue: 0, ...props } })
    for (let index = 0; index < expected.length; index++) {
      const next = expected[index]
      await wrapper.trigger('click')
      // 父级接受更新后，下一次点击必须从新 props 重新计算。
      expect(lastEmitted<SortButtonValue>(wrapper, 'update:modelValue')).toBe(next)
      expect(lastEmitted<{ value: SortButtonValue }>(wrapper, 'change')).toEqual({ value: next })
      expect(wrapper.emitted('update:modelValue')).toHaveLength(index + 1)
      expect(wrapper.emitted('change')).toHaveLength(index + 1)
      await wrapper.setProps({ modelValue: next })
    }
  })

  it('每次点击先 update:modelValue 再 change，各一次且载荷类型正确', async () => {
    const wrapper = mount(WdSortButton)
    await wrapper.trigger('click')
    const businessEvents = Object.keys(wrapper.emitted()).filter((name) => name !== 'click')
    expect(businessEvents).toEqual(['update:modelValue', 'change'])
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([1])
    expect(wrapper.emitted('change')?.[0]).toEqual([{ value: 1 }])
    expect(typeof wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe('number')

    await wrapper.setProps({ modelValue: 1 })
    await wrapper.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([-1])
    expect(wrapper.emitted('change')?.[1]).toEqual([{ value: -1 }])
    expect(wrapper.emitted('update:modelValue')).toHaveLength(2)
    expect(wrapper.emitted('change')).toHaveLength(2)
  })

  it('父级拒绝更新时保持纯受控：重复点击得到相同结果，不私自推进状态', async () => {
    const wrapper = mount(WdSortButton, { props: { modelValue: 0, line: true } })
    await wrapper.trigger('click')
    await wrapper.trigger('click')
    await wrapper.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[1], [1], [1]])
    expect(wrapper.emitted('change')).toEqual([[{ value: 1 }], [{ value: 1 }], [{ value: 1 }]])
    // 父级没有回写 props，视觉仍停留在 0。
    expect(wrapper.get('.wd-sort-button__left').classes()).not.toContain('wd-sort-button__left--active')
    expect(wrapper.get<HTMLElement>('.wd-sort-button__line').element.style.opacity).toBe('0')
    expect(iconAt(wrapper, 0).props('color')).toBe(light['icon-auxiliary'])
    expect(iconAt(wrapper, 1).props('color')).toBe(light['icon-auxiliary'])
  })

  it('外部更新和动态切换 allowReset/descFirst 立即生效，0 是有效值不是缺失值', async () => {
    const wrapper = mount(WdSortButton, { props: { modelValue: 1 } })
    await wrapper.trigger('click')
    expect(lastEmitted<SortButtonValue>(wrapper, 'update:modelValue')).toBe(-1)

    await wrapper.setProps({ modelValue: -1, allowReset: true })
    await wrapper.trigger('click')
    expect(lastEmitted<SortButtonValue>(wrapper, 'update:modelValue')).toBe(0)

    await wrapper.setProps({ modelValue: 0, allowReset: false, descFirst: true })
    await wrapper.trigger('click')
    expect(lastEmitted<SortButtonValue>(wrapper, 'update:modelValue')).toBe(-1)

    await wrapper.setProps({ modelValue: 0, descFirst: false })
    await wrapper.trigger('click')
    expect(lastEmitted<SortButtonValue>(wrapper, 'update:modelValue')).toBe(1)

    // 从非 0 外部重置为 0：应立刻取消文字高亮与下划线。
    await wrapper.setProps({ modelValue: -1, line: true })
    expect(wrapper.get('.wd-sort-button__left').classes()).toContain('wd-sort-button__left--active')
    await wrapper.setProps({ modelValue: 0 })
    expect(wrapper.get('.wd-sort-button__left').classes()).not.toContain('wd-sort-button__left--active')
    expect(wrapper.get<HTMLElement>('.wd-sort-button__line').element.style.opacity).toBe('0')
  })

  it('非法数值仍按旧分支处理，不新增运行时校验', async () => {
    const normal = mount(WdSortButton, { props: { modelValue: 2 as unknown as SortButtonValue } })
    await normal.trigger('click')
    expect(normal.emitted('update:modelValue')?.[0]).toEqual([1])

    const desc = mount(WdSortButton, { props: { modelValue: 2 as unknown as SortButtonValue, descFirst: true } })
    await desc.trigger('click')
    expect(desc.emitted('update:modelValue')?.[0]).toEqual([-1])

    const reset = mount(WdSortButton, { props: { modelValue: 2 as unknown as SortButtonValue, allowReset: true } })
    await reset.trigger('click')
    expect(reset.emitted('update:modelValue')?.[0]).toEqual([0])
  })
})

describe('SortButton 视觉激活映射', () => {
  it('默认空标题、0 状态与 48px 布局', () => {
    const wrapper = mount(WdSortButton)
    expect(wrapper.classes()).toContain('wd-sort-button')
    expect(wrapper.classes()).not.toContain('wd-sort-button--line')
    expect(wrapper.get('.wd-sort-button__text').text()).toBe('')
    expect(wrapper.element.style.height).toBe('48px')
    expect(wrapper.find('.wd-sort-button__line').exists()).toBe(false)

    const left = textOf(wrapper)
    expect(left.style.color).toBe('rgb(78, 83, 105)')
    expect(left.style.fontSize).toBe('14px')
    expect(left.style.lineHeight).toBe('20px')
    expect(left.style.fontWeight).toBe('normal')
    expect(wrapper.get('.wd-sort-button__left').classes()).not.toContain('wd-sort-button__left--active')

    const up = iconAt(wrapper, 0)
    const down = iconAt(wrapper, 1)
    expect(up.props('name')).toBe('caret-up')
    expect(down.props('name')).toBe('caret-down')
    expect(up.props('size')).toBe('24px')
    expect(down.props('size')).toBe('24px')
    expect(up.props('color')).toBe(light['icon-auxiliary'])
    expect(down.props('color')).toBe(light['icon-auxiliary'])
  })

  it('旧源码映射：modelValue=-1 时 caret-up 激活，caret-down 不激活', async () => {
    const wrapper = mount(WdSortButton, { props: { modelValue: -1, title: '价格' } })
    expect(wrapper.get('.wd-sort-button__left').classes()).toContain('wd-sort-button__left--active')
    expect(iconAt(wrapper, 0).props('color')).toBe(light['primary-6'])
    expect(iconAt(wrapper, 1).props('color')).toBe(light['icon-auxiliary'])
    expect(textOf(wrapper).style.color).toBe('rgb(29, 31, 41)')
    expect(textOf(wrapper).style.fontWeight).toBe('600')

    await wrapper.setProps({ modelValue: 1 })
    expect(iconAt(wrapper, 0).props('color')).toBe(light['icon-auxiliary'])
    expect(iconAt(wrapper, 1).props('color')).toBe(light['primary-6'])
  })

  it('文字激活色/字重与箭头容器、缩放、间距显式输出', () => {
    const wrapper = mount(WdSortButton, { props: { modelValue: 1, title: '价格' } })
    const activeText = textOf(wrapper)
    expect(activeText.style.color).toBe('rgb(29, 31, 41)')
    expect(activeText.style.fontWeight).toBe('600')
    expect(activeText.style.whiteSpace).toBe('nowrap')

    const right = wrapper.get('.wd-sort-button__right').element as HTMLElement
    expect(right.style.width).toBe('16px')
    expect(right.style.height).toBe('16px')
    expect(right.style.marginLeft).toBe('6px')

    const up = iconAt(wrapper, 0).element as HTMLElement
    const down = iconAt(wrapper, 1).element as HTMLElement
    expect(up.style.position).toBe('absolute')
    expect(up.style.top).toBe('0px')
    expect(up.style.left).toBe('-4px')
    expect(up.style.transformOrigin).toBe('top')
    expect(up.style.transform).toBe('scale(0.5) translateY(-2px)')
    expect(down.style.position).toBe('absolute')
    expect(down.style.bottom).toBe('0px')
    expect(down.style.left).toBe('-4px')
    expect(down.style.transformOrigin).toBe('bottom')
    expect(down.style.transform).toBe('scale(0.5) translateY(2px)')
  })
})

describe('SortButton 下划线节点', () => {
  it('line 只在非 0 时可见，使用真实节点与 0.15s opacity 过渡', async () => {
    const wrapper = mount(WdSortButton, { props: { line: true, modelValue: 0 } })
    expect(wrapper.classes()).toContain('wd-sort-button--line')
    const line = wrapper.get<HTMLElement>('.wd-sort-button__line')
    expect(line.element.tagName.toLowerCase()).toBe('view')
    expect(line.element.style.position).toBe('absolute')
    expect(line.element.style.width).toBe('24px')
    expect(line.element.style.height).toBe('4px')
    expect(line.element.style.bottom).toBe('2px')
    expect(line.element.style.left).toBe('50%')
    expect(line.element.style.transform).toBe('translate(-50%, 0)')
    expect(line.element.style.backgroundColor).toBe('rgb(28, 100, 253)')
    expect(line.element.style.borderRadius).toBe('2px')
    expect(line.element.style.opacity).toBe('0')
    expect(line.element.style.transitionProperty).toBe('opacity')
    expect(line.element.style.transitionDuration).toBe('0.15s')

    await wrapper.setProps({ modelValue: 1 })
    expect(wrapper.get<HTMLElement>('.wd-sort-button__line').element.style.opacity).toBe('1')
    await wrapper.setProps({ modelValue: -1 })
    expect(wrapper.get<HTMLElement>('.wd-sort-button__line').element.style.opacity).toBe('1')
  })

  it('动态关闭 line 时移除下划线节点与修饰类', async () => {
    const wrapper = mount(WdSortButton, { props: { line: true, modelValue: 1 } })
    expect(wrapper.find('.wd-sort-button__line').exists()).toBe(true)
    await wrapper.setProps({ line: false })
    expect(wrapper.find('.wd-sort-button__line').exists()).toBe(false)
    expect(wrapper.classes()).not.toContain('wd-sort-button--line')
  })
})

describe('SortButton 主题与外部样式', () => {
  it('主题变量可覆盖高度、字号、箭头间距、下划线颜色和激活字重', () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        themeVars: {
          n48: '64px',
          typographyBodySizeMain: '16px',
          spacingUltraTight: '4px',
          primary6: '#123456',
          fontWeightMedium: '700'
        }
      },
      slots: {
        default: () => h(WdSortButton, { modelValue: -1, title: '价格', line: true })
      }
    })
    const sort = wrapper.findComponent(WdSortButton)
    expect(sort.get<HTMLElement>('.wd-sort-button').element.style.height).toBe('64px')
    expect(textOf(sort).style.fontSize).toBe('16px')
    expect(textOf(sort).style.fontWeight).toBe('700')
    expect(iconAt(sort, 0).props('color')).toBe('#123456')
    expect(iconAt(sort, 0).element.style.transform).toBe('scale(0.5) translateY(-4px)')
    expect(sort.get<HTMLElement>('.wd-sort-button__line').element.style.bottom).toBe('4px')
    expect(sort.get<HTMLElement>('.wd-sort-button__line').element.style.backgroundColor).toBe('rgb(18, 52, 86)')
  })

  it('暗色主题自动重算语义色，不需要组件自带暗色分支', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: () => h(WdSortButton, { modelValue: 1, title: '价格', line: true }) }
    })
    const sort = wrapper.findComponent(WdSortButton)
    expect(iconAt(sort, 1).props('color')).toBe(dark['primary-6'])
    expect(iconAt(sort, 0).props('color')).toBe(dark['icon-auxiliary'])
    expect(textOf(sort).style.color).toBe(cssColor(dark['text-main']))
  })

  it('customClass 与 customStyle 落在根节点，用户样式保留覆盖优先级', () => {
    const wrapper = mount(WdSortButton, {
      props: { customClass: 'outer-sort', customStyle: 'height:36px;margin-left:8px;' }
    })
    expect(wrapper.classes()).toContain('outer-sort')
    expect(wrapper.element.style.height).toBe('36px')
    expect(wrapper.element.style.marginLeft).toBe('8px')
  })
})

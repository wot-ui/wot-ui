import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdCollapse from '../uni_modules/wot-ui-x/components/wd-collapse/wd-collapse.vue'
import WdCollapseItem from '../uni_modules/wot-ui-x/components/wd-collapse-item/wd-collapse-item.vue'
import type { CollapseExpose, CollapseToggleAllOptions, CollapseValue } from '../uni_modules/wot-ui-x/components/wd-collapse/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'

enableAutoUnmount(afterEach)

it('查看更多保留 px 行高裁剪，非 px、零和负行高不裁剪，主题覆盖可撤销', async () => {
  const themeVars = ref({ typographyLabelLineHeightSizeLarge: '18px' })
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { themeVars: themeVars.value }, () => h(WdCollapse, { viewmore: true, lineNum: 2 }, () => h('text', '长文本')))
    })
  )
  const cases = [
    ['18px', '36px'],
    ['18.5px', '37px'],
    [' 18px ', '36px'],
    ['0px', ''],
    ['-2px', ''],
    ['1.5rem', ''],
    ['18', ''],
    ['', ''],
    ['calc(10px + 2px)', '']
  ] as const
  for (const [lineHeight, height] of cases) {
    themeVars.value = { typographyLabelLineHeightSizeLarge: lineHeight }
    await flush()
    expect((wrapper.get('.wd-collapse__content').element as HTMLElement).style.height, lineHeight).toBe(height)
  }
  themeVars.value = { typographyLabelLineHeightSizeLarge: '18px' }
  await flush()
  expect((wrapper.get('.wd-collapse__content').element as HTMLElement).style.height).toBe('36px')
})

const tokens = resolveTheme()

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

function items(names: string[], props: Record<string, unknown> = {}) {
  return names.map((name) => h(WdCollapseItem, { key: name, name, title: name, ...props }))
}

function headers(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-collapse-item__header')
}

describe('Collapse 绑定值与事件顺序', () => {
  it('未受控：点击写入内部值，先 update:modelValue 再 change', async () => {
    const order: string[] = []
    const wrapper = mount({
      setup() {
        return () =>
          h(
            WdCollapse,
            {
              'onUpdate:modelValue': (value: CollapseValue) => order.push(`update:${JSON.stringify(value)}`),
              onChange: (payload: { value: CollapseValue }) => order.push(`change:${JSON.stringify(payload.value)}`)
            },
            { default: () => items(['item1', 'item2']) }
          )
      }
    })
    await flush()
    await headers(wrapper)[0].trigger('click')
    await flush()
    expect(order).toEqual(['update:["item1"]', 'change:["item1"]'])
    expect(headers(wrapper)[0].classes()).toContain('is-expanded')
  })

  it('未受控：再次点击同一项从数组中移除该 name', async () => {
    const wrapper = mount(WdCollapse, { slots: { default: () => items(['item1', 'item2']) } })
    await flush()
    await headers(wrapper)[0].trigger('click')
    await flush()
    await headers(wrapper)[0].trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['item1']], [[]]])
    expect(headers(wrapper)[0].classes()).not.toContain('is-expanded')
  })

  it('受控：不回写父值时显示跟随绑定值，且不写本地替代值', async () => {
    const wrapper = mount(WdCollapse, { props: { modelValue: ['item1'] }, slots: { default: () => items(['item1', 'item2']) } })
    await flush()
    expect(headers(wrapper)[0].classes()).toContain('is-expanded')
    await headers(wrapper)[1].trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['item1', 'item2']]])
    expect(headers(wrapper)[1].classes()).not.toContain('is-expanded')
    expect(headers(wrapper)[0].classes()).toContain('is-expanded')
    // 父值未变化：再次点击仍按“收起→展开”从绑定值推导目标
    await headers(wrapper)[1].trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([['item1', 'item2']])
  })

  it('内部默认值：普通模式为空数组、手风琴为空字符串、查看更多为 false', async () => {
    const plain = mount(WdCollapse)
    await flush()
    ;(plain.vm as unknown as CollapseExpose).toggleAll()
    await flush()
    expect(plain.emitted('update:modelValue')).toEqual([[[]]])

    const accordion = mount(WdCollapse, { props: { accordion: true } })
    await flush()
    ;(accordion.vm as unknown as CollapseExpose).toggleAll()
    await flush()
    expect(accordion.emitted('update:modelValue')).toBeUndefined()

    const viewmore = mount(WdCollapse, { props: { viewmore: true } })
    await flush()
    expect(viewmore.find('.wd-collapse__content').exists()).toBe(true)
    expect((viewmore.find('.wd-collapse__content').element as HTMLElement).style.height).toBe(`${2 * 18}px`)
  })

  it('普通模式下非数组绑定值只提示不抛错，并按空数组推导目标', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(WdCollapse, { props: { modelValue: [] as string[] }, slots: { default: () => items(['item1', 'item2']) } })
    await flush()
    await wrapper.setProps({ modelValue: 'item1' as unknown as string[] })
    await flush()
    expect(error).toHaveBeenCalledWith('value must be Array')
    await headers(wrapper)[1].trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['item2']]])
    error.mockRestore()
  })
})

describe('Collapse 手风琴与模式切换', () => {
  it('手风琴：只保留一个 name，重复点击收起为空字符串', async () => {
    const wrapper = mount(WdCollapse, { props: { accordion: true }, slots: { default: () => items(['item1', 'item2']) } })
    await flush()
    await headers(wrapper)[0].trigger('click')
    await flush()
    await headers(wrapper)[1].trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([['item1'], ['item2']])
    expect(headers(wrapper)[0].classes()).not.toContain('is-expanded')
    expect(headers(wrapper)[1].classes()).toContain('is-expanded')
    await headers(wrapper)[1].trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')?.[2]).toEqual([''])
  })

  it('手风琴：非字符串绑定值提示 accordion value must be string', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(WdCollapse, { props: { accordion: true, modelValue: '' as string }, slots: { default: () => items(['item1']) } })
    await flush()
    await wrapper.setProps({ modelValue: ['item1'] as unknown as string })
    await flush()
    expect(error).toHaveBeenCalledWith('accordion value must be string')
    error.mockRestore()
  })

  it('模式切换：未受控时按新模式的默认值重置内部值', async () => {
    const wrapper = mount(WdCollapse, { slots: { default: () => items(['item1']) } })
    await flush()
    await headers(wrapper)[0].trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['item1']]])

    await wrapper.setProps({ accordion: true })
    await flush()
    expect(headers(wrapper)[0].classes()).not.toContain('is-expanded')

    await wrapper.setProps({ viewmore: true })
    await flush()
    expect(wrapper.find('.wd-collapse__content').exists()).toBe(true)
    await wrapper.setProps({ viewmore: false })
    await flush()
    expect(wrapper.find('.wd-collapse__more').exists()).toBe(false)
  })

  it('受控模式下切换模式不覆盖父级绑定值', async () => {
    const wrapper = mount(WdCollapse, { props: { modelValue: ['item1'] }, slots: { default: () => items(['item1']) } })
    await flush()
    await wrapper.setProps({ accordion: true })
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(headers(wrapper)[0].classes()).toContain('is-expanded')
  })
})

describe('Collapse toggleAll', () => {
  it('无参反转、true 全部展开、false 全部收起，均按局部顺序输出', async () => {
    const wrapper = mount(WdCollapse, { props: { modelValue: ['item1'] }, slots: { default: () => items(['item1', 'item2', 'item3']) } })
    await flush()
    const vm = wrapper.vm as unknown as CollapseExpose
    vm.toggleAll()
    await flush()
    vm.toggleAll(true)
    await flush()
    vm.toggleAll(false)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['item2', 'item3']], [['item1', 'item2', 'item3']], [[]]])
  })

  it('对象参数：expanded 与 skipDisabled 组合，禁用项保留现状', async () => {
    const wrapper = mount(WdCollapse, {
      props: { modelValue: ['item1', 'item2'] },
      slots: {
        default: () => [
          h(WdCollapseItem, { key: 'item1', name: 'item1', title: 'item1' }),
          h(WdCollapseItem, { key: 'item2', name: 'item2', title: 'item2', disabled: true }),
          h(WdCollapseItem, { key: 'item3', name: 'item3', title: 'item3' })
        ]
      }
    })
    await flush()
    const vm = wrapper.vm as unknown as CollapseExpose
    vm.toggleAll({ skipDisabled: true })
    await flush()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['item2', 'item3']])
    vm.toggleAll({ expanded: true, skipDisabled: true })
    await flush()
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([['item1', 'item2', 'item3']])
    vm.toggleAll(false)
    await flush()
    expect(wrapper.emitted('update:modelValue')?.[2]).toEqual([[]])
  })

  it('手风琴模式为明确的空操作', async () => {
    const wrapper = mount(WdCollapse, { props: { accordion: true, modelValue: 'item1' }, slots: { default: () => items(['item1', 'item2']) } })
    await flush()
    ;(wrapper.vm as unknown as CollapseExpose).toggleAll(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('toggleAll 通过公开 expose 暴露，同时发出 change 载荷 { value }', async () => {
    const wrapper = mount(WdCollapse, { slots: { default: () => items(['item1']) } })
    await flush()
    expect(typeof (wrapper.vm as unknown as CollapseExpose).toggleAll).toBe('function')
    ;(wrapper.vm as unknown as CollapseExpose).toggleAll({ expanded: true } as CollapseToggleAllOptions)
    await flush()
    expect(wrapper.emitted('change')).toEqual([[{ value: ['item1'] }]])
  })
})

describe('Collapse 主题令牌映射', () => {
  it('深浅主题解析为具体值，浅深两套标题色不同且不含 var()', () => {
    const names = new Set([
      ...Object.keys(tokens).filter((name) => name.startsWith('collapse-')),
      'typography-label-line-height-size-large',
      'icon-main',
      'opacity-disabled',
      'border-main'
    ])
    const light = Object.fromEntries(Object.entries(resolveTheme('light')).filter(([name]) => names.has(name)))
    const dark = Object.fromEntries(Object.entries(resolveTheme('dark')).filter(([name]) => names.has(name)))
    expect(Object.keys(light)).toHaveLength(23)
    expect(Object.keys(dark)).toHaveLength(23)
    expect(Object.values(light).every((value) => value.length > 0 && !value.includes('var('))).toBe(true)
    expect(Object.values(dark).every((value) => value.length > 0 && !value.includes('var('))).toBe(true)
    expect(dark['collapse-item-title-color']).not.toBe(light['collapse-item-title-color'])
    expect(light['collapse-item-body-padding']).toBe('12px 16px')
    expect(light['opacity-disabled']).toBe('0.4')
  })
})

describe('Collapse 查看更多模式', () => {
  it('默认收起：内容按行数×行高裁剪，按钮文案为展开', async () => {
    const wrapper = mount(WdCollapse, { props: { viewmore: true }, slots: { default: () => h('text', '长文本') } })
    await flush()
    const content = wrapper.find('.wd-collapse__content')
    expect(content.classes()).toContain('wd-collapse__content--retract')
    const element = content.element as HTMLElement
    expect(element.style.height).toBe('36px')
    expect(element.style.fontSize).toBe(tokens['collapse-body-font-size'])
    expect(wrapper.find('.wd-collapse__more-text').text()).toBe('展开')
  })

  it('lineNum 改变裁剪高度，展开后不再限制高度', async () => {
    const wrapper = mount(WdCollapse, { props: { viewmore: true, lineNum: 3 }, slots: { default: () => h('text', '长文本') } })
    await flush()
    const content = wrapper.find('.wd-collapse__content').element as HTMLElement
    expect(content.style.height).toBe('54px')
    await wrapper.find('.wd-collapse__more').trigger('click')
    await flush()
    expect(content.style.height).toBe('')
    expect(wrapper.find('.wd-collapse__more-text').text()).toBe('收起')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  })

  it('lineNum 非正数提示错误但不裁剪', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(WdCollapse, { props: { viewmore: true, lineNum: 0 }, slots: { default: () => h('text', '长文本') } })
    await flush()
    expect(error).toHaveBeenCalledWith('lineNum must greater than 0')
    expect((wrapper.find('.wd-collapse__content').element as HTMLElement).style.height).toBe('')
    error.mockRestore()
  })

  it('useMoreSlot 使用 more 插槽并应用 customMoreSlotClass', async () => {
    const wrapper = mount(WdCollapse, {
      props: { viewmore: true, useMoreSlot: true, customMoreSlotClass: 'page-more' },
      slots: { default: () => h('text', '长文本'), more: () => h('view', { class: 'slot-more' }, '显示全部') }
    })
    await flush()
    expect(wrapper.find('.page-more').exists()).toBe(true)
    expect(wrapper.find('.slot-more').text()).toBe('显示全部')
    expect(wrapper.find('.wd-collapse__more-text').exists()).toBe(false)
  })
})

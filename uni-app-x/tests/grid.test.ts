import { expectBoxSides, expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdGrid from '../uni_modules/wot-ui-x/components/wd-grid/wd-grid.vue'
import WdGridItem from '../uni_modules/wot-ui-x/components/wd-grid-item/wd-grid-item.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const tokens = resolveTheme()

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

type GridItemSpec = { key: string; text?: string; icon?: string }

function mountGrid(props: Record<string, unknown> = {}, items: GridItemSpec[] = []) {
  return mount(WdGrid, {
    props,
    slots: {
      default: () => items.map((item) => h(WdGridItem, { key: item.key, text: item.text ?? item.key, icon: item.icon }))
    }
  })
}

function itemsOf(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-grid-item')
}
function styleOf(element: Element) {
  return (element as HTMLElement).style
}
function texts(count: number): GridItemSpec[] {
  return Array.from({ length: count }, (_, index) => ({ key: `k${index}`, text: `文字${index}`, icon: 'image' }))
}

describe('Grid 有效列数与宽度', () => {
  it('未传 column 时按当前成员数等分', async () => {
    const wrapper = mountGrid({}, texts(4))
    await flush()
    const items = itemsOf(wrapper)
    expect(items).toHaveLength(4)
    for (const item of items) {
      expect(styleOf(item.element).width).toBe('25%')
      expect(styleOf(item.element).flexBasis).toBe('25%')
    }
  })

  it('column 为 0 时与未传一致，按成员数等分', async () => {
    const wrapper = mountGrid({ column: 0 }, texts(2))
    await flush()
    expect(itemsOf(wrapper).map((item) => styleOf(item.element).width)).toEqual(['50%', '50%'])
  })

  it('显式 column 决定宽度，且末行不足列仍保持同宽', async () => {
    const wrapper = mountGrid({ column: 3 }, texts(7))
    await flush()
    const widths = itemsOf(wrapper).map((item) => parseFloat(styleOf(item.element).width))
    expect(widths).toHaveLength(7)
    for (const width of widths) expect(width).toBeCloseTo(100 / 3, 3)
  })

  it('空组不产生 100/0、Infinity 或 NaN 样式，追加成员后恢复等分', async () => {
    const items = ref<GridItemSpec[]>([])
    const wrapper = mount(WdGrid, {
      slots: { default: () => items.value.map((item) => h(WdGridItem, { key: item.key, text: item.key })) }
    })
    await flush()
    expect(itemsOf(wrapper)).toHaveLength(0)
    expect(wrapper.attributes('style') || '').not.toMatch(/NaN|Infinity/)

    items.value = [{ key: 'a' }, { key: 'b' }]
    await flush()
    const rendered = itemsOf(wrapper)
    expect(rendered).toHaveLength(2)
    for (const item of rendered) expect(styleOf(item.element).width).toBe('50%')
  })

  it('显式 column 与 gutter 变化后子项同步更新', async () => {
    const wrapper = mountGrid({ column: 2, gutter: 10 }, texts(4))
    await flush()
    expect(styleOf(itemsOf(wrapper)[0].element).width).toBe('50%')
    expect(styleOf(itemsOf(wrapper)[0].element).paddingRight).toBe('10px')
    expect(styleOf(wrapper.element).paddingLeft).toBe('10px')

    await wrapper.setProps({ column: 4, gutter: 20 })
    await flush()
    expect(styleOf(itemsOf(wrapper)[0].element).width).toBe('25%')
    expect(styleOf(itemsOf(wrapper)[0].element).paddingRight).toBe('20px')
    expect(styleOf(wrapper.element).paddingLeft).toBe('20px')
  })

  it('成员增删后自动列数跟着更新，显式 column 不受影响', async () => {
    const items = ref<GridItemSpec[]>(texts(4))
    const wrapper = mount(WdGrid, {
      slots: { default: () => items.value.map((item) => h(WdGridItem, { key: item.key, text: item.key })) }
    })
    await flush()
    expect(styleOf(itemsOf(wrapper)[0].element).width).toBe('25%')

    items.value = items.value.slice(0, 2)
    await flush()
    expect(itemsOf(wrapper).map((item) => styleOf(item.element).width)).toEqual(['50%', '50%'])

    const fixedItems = ref<GridItemSpec[]>(texts(4))
    const fixed = mount(WdGrid, {
      props: { column: 3 },
      slots: { default: () => fixedItems.value.map((item) => h(WdGridItem, { key: item.key, text: item.key })) }
    })
    await flush()
    fixedItems.value = fixedItems.value.slice(0, 2)
    await flush()
    for (const item of itemsOf(fixed)) expect(parseFloat(styleOf(item.element).width)).toBeCloseTo(100 / 3, 3)
  })
})

describe('Grid gutter 与正方形', () => {
  it('未传 gutter 不设置左内边距，显式 0 与 10 都设置', async () => {
    const none = mountGrid({}, texts(2))
    await flush()
    expect(styleOf(none.element).paddingLeft).toBe('')
    expect(styleOf(none.element).paddingTop).toBe('')

    const zero = mountGrid({ gutter: 0 }, texts(2))
    await flush()
    expect(styleOf(zero.element).paddingLeft).toBe('0px')

    const ten = mountGrid({ gutter: 10 }, texts(2))
    await flush()
    expect(styleOf(ten.element).paddingLeft).toBe('10px')
    for (const item of itemsOf(ten)) expect(styleOf(item.element).paddingRight).toBe('10px')
  })

  it('非正方形格子第二行起设置上间距，首行不设置', async () => {
    const wrapper = mountGrid({ gutter: 10, column: 2 }, texts(5))
    await flush()
    const margins = itemsOf(wrapper).map((item) => styleOf(item.element).marginTop)
    expect(margins).toEqual(['', '', '10px', '10px', '10px'])
  })

  it('square 用百分比上内边距撑高，内容绝对定位；gutter 追加右缩进与外层负下边距', async () => {
    const plain = mountGrid({ square: true, column: 4 }, texts(4))
    await flush()
    expect(styleOf(plain.element).marginBottom).toBe('')
    const plainItem = itemsOf(plain)[0]
    expect(styleOf(plainItem.element).paddingTop).toBe('25%')
    expect(styleOf(plainItem.element).paddingBottom).toBe('0px')
    const plainContent = plainItem.find('.wd-grid-item__content')
    expect(styleOf(plainContent.element).position).toBe('absolute')
    expect(styleOf(plainContent.element).height).toBe('100%')

    const gutter = mountGrid({ square: true, column: 4, gutter: 10 }, texts(4))
    await flush()
    expect(styleOf(gutter.element).marginBottom).toBe('-10px')
    const gutterItem = itemsOf(gutter)[0]
    expect(styleOf(gutterItem.element).paddingRight).toBe('10px')
    const gutterContent = gutterItem.find('.wd-grid-item__content')
    expect(styleOf(gutterContent.element).right).toBe('10px')
    expect(styleOf(gutterContent.element).bottom).toBe('10px')
    expect(styleOf(gutterContent.element).height).toBe('auto')
  })
})

describe('Grid border 分隔线', () => {
  it('显式 column 时首行只画右侧、末行补上边线，行末与最后一项不画右边线', async () => {
    const wrapper = mountGrid({ border: true, column: 3 }, texts(6))
    await flush()
    const items = itemsOf(wrapper)
    expect(items.map((item) => item.find('.wd-grid-item__border--top').exists())).toEqual([false, false, false, true, true, true])
    expect(items.map((item) => item.find('.wd-grid-item__border--right').exists())).toEqual([true, true, false, true, true, false])
  })

  it('自动一行时只画右侧边线，最后一项不画', async () => {
    const wrapper = mountGrid({ border: true }, texts(4))
    await flush()
    const items = itemsOf(wrapper)
    expect(items.map((item) => item.find('.wd-grid-item__border--top').exists())).toEqual([false, false, false, false])
    expect(items.map((item) => item.find('.wd-grid-item__border--right').exists())).toEqual([true, true, true, false])
  })

  it('有 gutter 时改为每个内容区域环绕边框，不再输出分隔线节点', async () => {
    const wrapper = mountGrid({ border: true, gutter: 10, column: 2 }, texts(4))
    await flush()
    const items = itemsOf(wrapper)
    expect(wrapper.findAll('.wd-grid-item__border')).toHaveLength(0)
    for (const item of items) {
      const content = item.find('.wd-grid-item__content')
      expect(styleOf(content.element).borderWidth).toBe(tokens['n-1'])
      expect(styleOf(content.element).borderStyle).toBe('solid')
      expect(styleOf(content.element).borderColor).toBe(normalize('border-color', tokens['border-main']))
    }
  })

  it('未开启 border 时不输出任何分隔线', async () => {
    const wrapper = mountGrid({ column: 2 }, texts(4))
    await flush()
    expect(wrapper.findAll('.wd-grid-item__border')).toHaveLength(0)
    expect(styleOf(itemsOf(wrapper)[0].find('.wd-grid-item__content').element).borderWidth).toBe('')
  })
})

describe('Grid 排列方向、居中与间距', () => {
  it('vertical 正常与反转让文字分别补上、下间距', async () => {
    const normal = mountGrid({}, [{ key: 'a', text: '文字', icon: 'image' }])
    await flush()
    expect(styleOf(normal.find('.wd-grid-item__content').element).flexDirection).toBe('column')
    expect(styleOf(normal.find('.wd-grid-item__text').element).marginTop).toBe(tokens['spacing-super-tight'])
    expect(styleOf(normal.find('.wd-grid-item__text').element).marginBottom).toBe('')

    const reverse = mountGrid({ reverse: true }, [{ key: 'a', text: '文字', icon: 'image' }])
    await flush()
    expect(styleOf(reverse.find('.wd-grid-item__content').element).flexDirection).toBe('column-reverse')
    expect(styleOf(reverse.find('.wd-grid-item__text').element).marginBottom).toBe(tokens['spacing-super-tight'])
    expect(styleOf(reverse.find('.wd-grid-item__text').element).marginTop).toBe('')
  })

  it('horizontal 正常与反转让文字分别补左、右间距', async () => {
    const normal = mountGrid({ direction: 'horizontal', center: false }, [{ key: 'a', text: '文字', icon: 'image' }])
    await flush()
    expect(styleOf(normal.find('.wd-grid-item__content').element).flexDirection).toBe('row')
    expect(styleOf(normal.find('.wd-grid-item__text').element).marginLeft).toBe(tokens['spacing-super-tight'])
    expect(styleOf(normal.find('.wd-grid-item__content').element).alignItems).toBe('stretch')

    const reverse = mountGrid({ direction: 'horizontal', reverse: true }, [{ key: 'a', text: '文字', icon: 'image' }])
    await flush()
    expect(styleOf(reverse.find('.wd-grid-item__content').element).flexDirection).toBe('row-reverse')
    expect(styleOf(reverse.find('.wd-grid-item__text').element).marginRight).toBe(tokens['spacing-super-tight'])
  })

  it('只有图标或只有文字时不额外加图标文字间距', async () => {
    const iconOnly = mountGrid({}, [{ key: 'a', icon: 'image', text: '' }])
    await flush()
    expect(iconOnly.find('.wd-grid-item__text').exists()).toBe(false)

    const textOnly = mountGrid({}, [{ key: 'a', text: '只有文字' }])
    await flush()
    expect(styleOf(textOnly.find('.wd-grid-item__text').element).marginTop).toBe('')
  })

  it('center 默认居中，显式 false 时改为拉伸对齐', async () => {
    const center = mountGrid({}, [{ key: 'a', text: '文字' }])
    await flush()
    expect(styleOf(center.find('.wd-grid-item__content').element).alignItems).toBe('center')
    expect(center.find('.wd-grid-item__content').classes()).toContain('is-center')

    const stretch = mountGrid({ center: false }, [{ key: 'a', text: '文字' }])
    await flush()
    expect(styleOf(stretch.find('.wd-grid-item__content').element).alignItems).toBe('stretch')
    expect(stretch.find('.wd-grid-item__content').classes()).not.toContain('is-center')
  })
})

describe('Grid 主题与自定义样式', () => {
  it('内容背景、文字颜色和字号使用语义令牌解析值', async () => {
    const wrapper = mountGrid({}, [{ key: 'a', text: '文字' }])
    await flush()
    const content = wrapper.find('.wd-grid-item__content')
    expectThemeBackground(styleOf(content.element).backgroundColor, 'grid-item-bg', tokens['filled-oppo'])
    const padding = tokens['padding-loose']
    expectBoxSides(styleOf(content.element), 'padding', [padding, padding, padding, padding])
    const text = wrapper.find('.wd-grid-item__text')
    expect(styleOf(text.element).color).toBe(normalize('color', tokens['text-main']))
    expect(styleOf(text.element).fontSize).toBe(tokens['typography-body-size-extra-large'])
    expect(styleOf(text.element).lineHeight).toBe(tokens['typography-body-line-height-size-extra-large'])
  })

  it('bgColor 决定内容背景，customStyle 最后覆盖根样式', async () => {
    const wrapper = mountGrid({ bgColor: '#123456', customStyle: 'background-color:red;' }, [{ key: 'a', text: '文字' }])
    await flush()
    expect(styleOf(wrapper.find('.wd-grid-item__content').element).backgroundColor).toBe('rgb(18, 52, 86)')
    expect(styleOf(wrapper.element).backgroundColor).toBe('red')
  })

  it('customClass 落在 Grid 根节点', async () => {
    const wrapper = mountGrid({ customClass: 'page-grid__grid' }, texts(1))
    await flush()
    expect(wrapper.classes()).toContain('page-grid__grid')
  })
})

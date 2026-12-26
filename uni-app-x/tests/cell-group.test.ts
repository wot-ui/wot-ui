import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, expectTypeOf, it } from 'vitest'
import type { CellGroupProps } from '../uni_modules/wot-ui-x'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { insetWidth } from '../uni_modules/wot-ui-x/components/wd-cell-group/inset-width'

enableAutoUnmount(afterEach)

const tokens = resolveTheme()
const registrationOrder = !process.env.WOT_X_TEST_PLATFORM || process.env.WOT_X_TEST_PLATFORM === 'mp-weixin'

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

describe('CellGroup 标题与插槽', () => {
  it('渲染分组标题和右侧内容', () => {
    const wrapper = mount(WdCellGroup, { props: { title: '交易管理', value: '内容' } })
    expect(wrapper.find('.wd-cell-group__title').exists()).toBe(true)
    expect(wrapper.text()).toContain('交易管理')
    expect(wrapper.text()).toContain('内容')
  })

  it('title / value 插槽优先于同名 props', () => {
    const wrapper = mount(WdCellGroup, {
      props: { title: '属性标题', value: '属性内容' },
      slots: {
        title: () => h('text', '插槽标题'),
        value: () => h('text', '插槽内容')
      }
    })
    expect(wrapper.text()).toContain('插槽标题')
    expect(wrapper.text()).toContain('插槽内容')
    expect(wrapper.text()).not.toContain('属性标题')
    expect(wrapper.text()).not.toContain('属性内容')
  })

  it('没有标题、右侧内容和插槽时不渲染标题区', () => {
    const wrapper = mount(WdCellGroup)
    expect(wrapper.find('.wd-cell-group__title').exists()).toBe(false)
    expect(wrapper.find('.wd-cell-group__body').exists()).toBe(true)
  })

  it('border 只在有标题区时绘制标题下边线', () => {
    const withTitle = mount(WdCellGroup, { props: { title: '标题', border: true } })
    expect(withTitle.find('.wd-cell-group__title-border').exists()).toBe(true)
    const noTitle = mount(WdCellGroup, { props: { border: true } })
    expect(noTitle.find('.wd-cell-group__title-border').exists()).toBe(false)
    const noBorder = mount(WdCellGroup, { props: { title: '标题' } })
    expect(noBorder.find('.wd-cell-group__title-border').exists()).toBe(false)
  })
})

describe('CellGroup 样式与子项', () => {
  it('卡片宽度减去主题的横向留白，支持 margin 简写与函数中的空格', () => {
    expect(insetWidth('16px')).toBe('calc(100% - 16px - 16px)')
    expect(insetWidth('0px 16px')).toBe('calc(100% - 16px - 16px)')
    expect(insetWidth('2px 10px 4px 20px')).toBe('calc(100% - 20px - 10px)')
    expect(insetWidth('0 calc(8px + 2px)')).toBe('calc(100% - calc(8px + 2px) - calc(8px + 2px))')
    expect(insetWidth('0 auto')).toBe('calc(100% - 0px - 0px)')
    const wrapper = mount(WdCellGroup, { props: { insert: true } })
    expect(wrapper.attributes('style')).toContain('width: calc(')
  })
  it('insert 使用圆角、外边距和裁切类', () => {
    const wrapper = mount(WdCellGroup, { props: { insert: true } })
    expect(wrapper.classes()).toContain('wd-cell-group--insert')
    const style = (wrapper.element as HTMLElement).style
    expect(style.borderRadius).toBe(tokens['cell-group-insert-radius'])
    expect(style.margin).toBe(tokens['cell-group-insert-margin'])
    expectThemeBackground(style.backgroundColor, 'cell-group-bg', normalize('background-color', tokens['cell-group-bg']))
  })

  it('深色主题下 bgColor 只覆盖分组背景，清空后恢复主题', async () => {
    expectTypeOf<Pick<CellGroupProps, 'bgColor'>>().toEqualTypeOf<{ bgColor?: string }>()
    const bgColor = ref<string>()
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: {
        default: () =>
          h(WdCellGroup, { title: '交易管理', border: true, insert: true, bgColor: bgColor.value }, () => [
            h(WdCell, { title: '余额' }),
            h('text', { style: 'background-color: red' }, '说明')
          ])
      }
    })
    await flush()
    const group = wrapper.get<HTMLElement>('.wd-cell-group')
    const style = group.element.style
    const darkBackground = resolveTheme('dark')['cell-group-bg']
    expectThemeBackground(style.backgroundColor, 'cell-group-bg', darkBackground)
    const cellStyle = wrapper.get('.wd-cell').attributes('style')
    bgColor.value = 'transparent'
    await nextTick()
    expect(style.backgroundColor).toBe('transparent')
    bgColor.value = '#4d80f0'
    await nextTick()
    expect(style.backgroundColor).toBe(normalize('background-color', '#4d80f0'))
    expect(group.classes()).toContain('wd-cell-group--insert')
    expect(group.find('.wd-cell-group__title-border').exists()).toBe(true)
    expect(wrapper.get('.wd-cell').attributes('style')).toBe(cellStyle)
    expect(wrapper.get<HTMLElement>('.wd-cell-group__body > text').element.style.backgroundColor).toBe('red')
    bgColor.value = ''
    await nextTick()
    expectThemeBackground(style.backgroundColor, 'cell-group-bg', darkBackground)
  })

  it('customStyle 的背景色优先于 bgColor', () => {
    const wrapper = mount(WdCellGroup, { props: { bgColor: 'red', customStyle: 'background-color: blue;' } })
    expect((wrapper.element as HTMLElement).style.backgroundColor).toBe('blue')
  })

  it('自定义类与样式追加到根节点', () => {
    const wrapper = mount(WdCellGroup, { props: { customClass: 'my-group', customStyle: 'color:red;' } })
    expect(wrapper.classes()).toContain('my-group')
    expect((wrapper.element as HTMLElement).style.color).toBe('red')
  })

  it('组 border 传递到直接子 Cell，首项不画线', async () => {
    const wrapper = mount(WdCellGroup, {
      props: { border: true },
      slots: {
        default: () => [h(WdCell, { key: 'a', title: 'A' }), h(WdCell, { key: 'b', title: 'B' })]
      }
    })
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells[0].find('.wd-cell__border').exists()).toBe(false)
    expect(cells[1].find('.wd-cell__border').exists()).toBe(true)
  })

  it('子项追加后按顺序刷新首项与分隔线', async () => {
    const items = ref([{ id: 'a' }, { id: 'b' }])
    const wrapper = mount({
      setup() {
        return () => h(WdCellGroup, { border: true }, { default: () => items.value.map((item) => h(WdCell, { key: item.id, title: item.id })) })
      }
    })
    await flush()
    expect(wrapper.findAll('.wd-cell')).toHaveLength(2)
    expect(wrapper.findAll('.wd-cell')[0].find('.wd-cell__border').exists()).toBe(false)
    expect(wrapper.findAll('.wd-cell')[1].find('.wd-cell__border').exists()).toBe(true)

    items.value.push({ id: 'c' })
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells).toHaveLength(3)
    expect(cells[0].find('.wd-cell__border').exists()).toBe(false)
    expect(cells[1].find('.wd-cell__border').exists()).toBe(true)
    expect(cells[2].find('.wd-cell__border').exists()).toBe(true)
  })
})

describe('CellGroup 动态成员与平台顺序契约', () => {
  function mountList() {
    const items = ref(['a', 'b', 'c'])
    const wrapper = mount({
      setup() {
        return () => h(WdCellGroup, { border: true }, { default: () => items.value.map((id) => h(WdCell, { key: id, title: id })) })
      }
    })
    return { items, wrapper }
  }

  it('删除首项后清除新首项的分隔线，保留其组件身份', async () => {
    const { items, wrapper } = mountList()
    await flush()
    const nextFirstId = wrapper.findAll('.wd-cell')[1].attributes('id')
    items.value.shift()
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells.map((cell) => cell.text())).toEqual(['b', 'c'])
    expect(cells[0].attributes('id')).toBe(nextFirstId)
    expect(cells.map((cell) => cell.find('.wd-cell__border').exists())).toEqual([false, true])
  })

  it('前插新项：App/Web 按渲染顺序，微信按注册顺序排除首项边框', async () => {
    const { items, wrapper } = mountList()
    await flush()
    const originalIds = wrapper.findAll('.wd-cell').map((cell) => cell.attributes('id'))
    items.value.unshift('d')
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells.map((cell) => cell.text())).toEqual(['d', 'a', 'b', 'c'])
    expect(cells.slice(1).map((cell) => cell.attributes('id'))).toEqual(originalIds)
    expect(cells.map((cell) => cell.find('.wd-cell__border').exists())).toEqual(
      registrationOrder ? [true, false, true, true] : [false, true, true, true]
    )
  })

  it('仅重排已有 key 时不重建 Cell，并按平台策略更新边框', async () => {
    const { items, wrapper } = mountList()
    await flush()
    const originalIds = wrapper.findAll('.wd-cell').map((cell) => cell.attributes('id'))
    items.value.reverse()
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells.map((cell) => cell.text())).toEqual(['c', 'b', 'a'])
    expect(cells.map((cell) => cell.attributes('id'))).toEqual(originalIds.reverse())
    expect(cells.map((cell) => cell.find('.wd-cell__border').exists())).toEqual(registrationOrder ? [true, true, false] : [false, true, true])
  })

  it('条件卸载首项再恢复：微信恢复项追加注册，App/Web 恢复页面首项', async () => {
    const { items, wrapper } = mountList()
    await flush()
    const firstId = wrapper.find('.wd-cell').attributes('id')
    items.value.shift()
    await flush()
    items.value.unshift('a')
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells.map((cell) => cell.text())).toEqual(['a', 'b', 'c'])
    expect(cells[0].attributes('id')).not.toBe(firstId)
    expect(cells.map((cell) => cell.find('.wd-cell__border').exists())).toEqual(registrationOrder ? [true, false, true] : [false, true, true])
  })

  it('嵌套 Group 各自维护首项，内组删除不会污染外组顺序', async () => {
    const innerItems = ref(['inner-a', 'inner-b'])
    const wrapper = mount(WdCellGroup, {
      props: { border: true },
      slots: {
        default: () => [
          h(WdCell, { title: 'outer-a' }),
          h(WdCellGroup, { border: true }, { default: () => innerItems.value.map((id) => h(WdCell, { key: id, title: id })) }),
          h(WdCell, { title: 'outer-b' })
        ]
      }
    })
    await flush()
    expect(wrapper.findAll('.wd-cell').map((cell) => cell.find('.wd-cell__border').exists())).toEqual([false, false, true, true])
    innerItems.value.shift()
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect(cells.map((cell) => cell.text())).toEqual(['outer-a', 'inner-b', 'outer-b'])
    expect(cells.map((cell) => cell.find('.wd-cell__border').exists())).toEqual([false, false, true])
  })

  it('普通包装组件内部删除首项时，组能收到成员注销并刷新边框', async () => {
    const items = ref(['a', 'b'])
    const WrappedCells = defineComponent({
      setup() {
        return () =>
          h(
            'view',
            items.value.map((id) => h(WdCell, { key: id, title: id }))
          )
      }
    })
    const wrapper = mount(WdCellGroup, { props: { border: true }, slots: { default: () => h(WrappedCells) } })
    await flush()
    expect(wrapper.findAll('.wd-cell').map((cell) => cell.find('.wd-cell__border').exists())).toEqual([false, true])
    items.value.shift()
    await flush()
    expect(wrapper.findAll('.wd-cell')).toHaveLength(1)
    expect(wrapper.find('.wd-cell').text()).toBe('b')
    expect(wrapper.find('.wd-cell__border').exists()).toBe(false)
  })
})

import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import WdRow from '../uni_modules/wot-ui-x/components/wd-row/wd-row.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import type { RowAlign, RowJustify } from '../uni_modules/wot-ui-x/components/wd-row/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { expectedBackground } from './theme-pilot/platform'

enableAutoUnmount(afterEach)

const css = (element: Element, name: string) => (element as HTMLElement).style.getPropertyValue(name)

describe('Row 对齐边界', () => {
  it('运行时传入映射表外的 CSS 对齐值时透传，切回默认值清除内联对齐', async () => {
    // 模板/JS 调用方可以绕过 TS 枚举；源码明确保留透传分支。
    const wrapper = mount(WdRow, { props: { justify: 'flex-end' as RowJustify, align: 'stretch' as RowAlign } })
    expect(css(wrapper.element, 'justify-content')).toBe('flex-end')
    expect(css(wrapper.element, 'align-items')).toBe('stretch')
    await wrapper.setProps({ justify: 'start', align: 'top' })
    expect(css(wrapper.element, 'justify-content')).toBe('')
    expect(css(wrapper.element, 'align-items')).toBe('')
  })
})

describe('Cell 触摸与无标题内容', () => {
  it.each(['touchend', 'touchcancel'])('%s 恢复按压样式，重复结束不派发 click', async (end) => {
    const wrapper = mount(WdCell, { props: { clickable: true, title: '按压' } })
    const tokens = resolveTheme()
    expect(css(wrapper.element, 'background-color')).toBe(expectedBackground('cell-bg', tokens['cell-bg']))
    await wrapper.trigger('touchstart')
    expect(wrapper.classes()).toContain('is-pressed')
    expect(css(wrapper.element, 'background-color')).toBe(expectedBackground('cell-bg-active', tokens['cell-bg-active']))
    await wrapper.trigger(end)
    await wrapper.trigger(end)
    expect(wrapper.classes()).not.toContain('is-pressed')
    expect(css(wrapper.element, 'background-color')).toBe(expectedBackground('cell-bg', tokens['cell-bg']))
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('普通单元格不显示按压态，动态开启 isLink 后才响应', async () => {
    const wrapper = mount(WdCell)
    await wrapper.trigger('touchstart')
    expect(wrapper.classes()).not.toContain('is-pressed')
    await wrapper.setProps({ isLink: true })
    await wrapper.trigger('touchstart')
    expect(wrapper.classes()).toContain('is-pressed')
    await wrapper.trigger('touchcancel')
    expect(wrapper.classes()).not.toContain('is-pressed')
  })

  it('仅有 label 插槽时仍渲染左区；关闭插槽开关后隐藏空左区', async () => {
    const wrapper = mount(WdCell, { slots: { label: () => h('text', '描述插槽') } })
    expect(wrapper.get('.wd-cell__title').text()).toBe('描述插槽')
    await wrapper.setProps({ useLabelSlot: false })
    expect(wrapper.find('.wd-cell__left').exists()).toBe(false)
    await wrapper.setProps({ label: '描述属性' })
    expect(wrapper.get('.wd-cell__label').text()).toBe('描述属性')
  })

  it('只有 prefix 时不渲染空标题，显式 iconSize=0 不回退默认尺寸', () => {
    const wrapper = mount(WdCell, { props: { prefixIcon: 'settings', iconSize: 0 } })
    expect(wrapper.find('.wd-cell__left').exists()).toBe(true)
    expect(wrapper.find('.wd-cell__title').exists()).toBe(false)
    expect(wrapper.getComponent({ name: 'wd-icon' }).props('size')).toBe('0px')
  })
})

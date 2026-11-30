import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import WdPagination from '../uni_modules/wot-ui-x/components/wd-pagination/wd-pagination.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { formatPaginationMessage } from '../uni_modules/wot-ui-x/components/wd-pagination/message'
import { resolveTotalPage } from '../uni_modules/wot-ui-x/components/wd-pagination/total-page'
import type { PaginationChangePayload, PaginationSlotScope } from '../uni_modules/wot-ui-x/components/wd-pagination/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const lightTokens = resolveTheme('light')
const darkTokens = resolveTheme('dark')

/** jsdom 会把内联样式解析进 CSSOM，这里按属性读取以避开格式归一化。 */
function css(element: Element, property: string): string {
  return (element as HTMLElement).style.getPropertyValue(property)
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb()/rgba() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

/** 取默认渲染的两个原生按钮：0 上一页，1 下一页。 */
async function clickNav(wrapper: ReturnType<typeof mount>, index: 0 | 1) {
  const buttons = wrapper.findAll('button')
  expect(buttons.length).toBeGreaterThan(index)
  await buttons[index].trigger('click')
}

describe('Pagination 总页数计算（纯函数，jsdom 仅验证逻辑）', () => {
  it('pageSize 非有限或 <= 0 时总页数为 0，不产生 NaN/Infinity', () => {
    for (const pageSize of [0, -10, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(resolveTotalPage({ total: 190, totalPage: 5, pageSize })).toBe(0)
    }
  })

  it('total 为有限正数时取 ceil(total / pageSize)，优先于 totalPage', () => {
    expect(resolveTotalPage({ total: 190, totalPage: 5, pageSize: 10 })).toBe(19)
    expect(resolveTotalPage({ total: 19, totalPage: 1, pageSize: 10 })).toBe(2)
    expect(resolveTotalPage({ total: 20, totalPage: 1, pageSize: 10 })).toBe(2)
    expect(resolveTotalPage({ total: 21, totalPage: 1, pageSize: 10 })).toBe(3)
    expect(resolveTotalPage({ total: 19.5, totalPage: 1, pageSize: 10 })).toBe(2)
    expect(resolveTotalPage({ total: 0.5, totalPage: 1, pageSize: 10 })).toBe(1)
  })

  it('total 为 0/负数/非有限时回退 totalPage（默认 1），修正旧版被 0 覆盖', () => {
    expect(resolveTotalPage({ total: 0, totalPage: 1, pageSize: 10 })).toBe(1)
    expect(resolveTotalPage({ total: 0, totalPage: 5, pageSize: 10 })).toBe(5)
    expect(resolveTotalPage({ total: -20, totalPage: 5, pageSize: 10 })).toBe(5)
    expect(resolveTotalPage({ total: Number.NaN, totalPage: 5, pageSize: 10 })).toBe(5)
    expect(resolveTotalPage({ total: Number.POSITIVE_INFINITY, totalPage: 5, pageSize: 10 })).toBe(5)
  })

  it('totalPage 只接受有限非负值并取整数，其余按 0', () => {
    expect(resolveTotalPage({ total: 0, totalPage: 0, pageSize: 10 })).toBe(0)
    expect(resolveTotalPage({ total: 0, totalPage: 2.7, pageSize: 10 })).toBe(2)
    expect(resolveTotalPage({ total: 0, totalPage: -3, pageSize: 10 })).toBe(0)
    expect(resolveTotalPage({ total: 0, totalPage: Number.NaN, pageSize: 10 })).toBe(0)
    expect(resolveTotalPage({ total: 0, totalPage: Number.POSITIVE_INFINITY, pageSize: 10 })).toBe(0)
  })
})

describe('Pagination 默认 message 文案（纯函数）', () => {
  it('total 为真值时保留中间数据段，中文标点与旧 locale 一致', () => {
    expect(formatPaginationMessage(1, 160, 20)).toEqual({
      page: '当前页：1',
      total: '当前数据：160条',
      size: '分页大小：20'
    })
  })

  it('total 为 0/NaN 时中间数据段为空字符串', () => {
    expect(formatPaginationMessage(1, 0, 10).total).toBe('')
    expect(formatPaginationMessage(1, Number.NaN, 10).total).toBe('')
  })
})

describe('Pagination 组件契约（jsdom 仅验证逻辑与结构，不代表 Vapor/原生渲染结果）', () => {
  it('默认 props 与默认渲染：1/1 页、双按钮禁用、无提示、无图标', () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1 } })
    expect(wrapper.props()).toMatchObject({
      modelValue: 1,
      totalPage: 1,
      total: 0,
      pageSize: 10,
      showIcon: false,
      showMessage: false,
      buttonVariant: 'text',
      hideIfOnePage: false
    })
    expect(wrapper.get('.wd-pagination__current').text()).toBe('1')
    expect(wrapper.get('.wd-pagination__total').text()).toBe('1')
    expect(wrapper.find('.wd-pagination__message').exists()).toBe(false)

    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons).toHaveLength(2)
    expect(buttons[0].props()).toMatchObject({ type: 'info', size: 'small', variant: 'text', disabled: true, icon: '', text: '上一页' })
    expect(buttons[1].props()).toMatchObject({ type: 'primary', size: 'small', variant: 'text', disabled: true, icon: '', text: '下一页' })
  })

  it('total 与 pageSize 驱动页码，total=0 时使用 totalPage 回退值', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, total: 190 } })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('19')
    expect(wrapper.findAllComponents(WdButton)[1].props('disabled')).toBe(false)

    // total=0 是旧版“默认 0 覆盖 totalPage”的缺陷点；本轮改为回退 totalPage。
    await wrapper.setProps({ total: 0, totalPage: 5 })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('5')

    await wrapper.setProps({ total: 100, totalPage: 5 })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('10')

    await wrapper.setProps({ pageSize: 25 })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('4')
  })

  it('totalPage 后续更新在 total=0 时生效，total>0 时被计算值覆盖', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, totalPage: 3 } })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('3')
    await wrapper.setProps({ totalPage: 7 })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('7')
    await wrapper.setProps({ total: 30 })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('3')
    await wrapper.setProps({ totalPage: 9 })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('3')
  })

  it('total 负数/非有限按 0，pageSize 非法时总页数为 0 且保持可控显示', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, total: -20, totalPage: 4 } })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('4')

    await wrapper.setProps({ total: Number.NaN })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('4')

    await wrapper.setProps({ total: 190, pageSize: 0 })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('0')
    expect(wrapper.findAllComponents(WdButton)[1].props('disabled')).toBe(true)

    await wrapper.setProps({ pageSize: Number.NaN })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('0')
  })

  it('不静默 clamp modelValue：越界页码原样显示，只在边界阻止事件', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 25, total: 190 } })
    expect(wrapper.get('.wd-pagination__current').text()).toBe('25')
    expect(wrapper.get('.wd-pagination__total').text()).toBe('19')
    expect(wrapper.findAllComponents(WdButton)[1].props('disabled')).toBe(true)
    await clickNav(wrapper, 1)
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('props 变化只重算显示，不自动派发翻页事件', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, total: 100 } })
    await wrapper.setProps({ total: 190, pageSize: 20, totalPage: 4, showIcon: true })
    expect(wrapper.get('.wd-pagination__total').text()).toBe('10')
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('change 先于 update:modelValue，各派发一次且载荷为 { value }', async () => {
    const calls: string[] = []
    const Parent = defineComponent({
      setup() {
        const page = ref(1)
        return () =>
          h(WdPagination, {
            modelValue: page.value,
            total: 190,
            onChange: (payload: PaginationChangePayload) => calls.push(`change:${payload.value}`),
            'onUpdate:modelValue': (value: number) => {
              calls.push(`update:${value}`)
              page.value = value
            }
          })
      }
    })
    const wrapper = mount(Parent)
    await clickNav(wrapper, 1)
    expect(calls).toEqual(['change:2', 'update:2'])
    expect(wrapper.get('.wd-pagination__current').text()).toBe('2')

    await clickNav(wrapper, 0)
    expect(calls).toEqual(['change:2', 'update:2', 'change:1', 'update:1'])
  })

  it('父级不回写时保持原页码，重复点击仍派发同一目标值', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, total: 190 } })
    await clickNav(wrapper, 1)
    expect(wrapper.get('.wd-pagination__current').text()).toBe('1')
    await clickNav(wrapper, 1)
    expect(wrapper.emitted('change')).toEqual([[{ value: 2 }], [{ value: 2 }]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[2], [2]])
  })

  it('首尾边界按钮禁用，禁用态点击不派发；处理器同样守边界', async () => {
    const first = mount(WdPagination, { props: { modelValue: 1, total: 190 } })
    expect(first.findAllComponents(WdButton)[0].props('disabled')).toBe(true)
    expect(first.findAllComponents(WdButton)[1].props('disabled')).toBe(false)
    await clickNav(first, 0)
    expect(first.emitted('change')).toBeUndefined()

    const last = mount(WdPagination, { props: { modelValue: 19, total: 190 } })
    expect(last.findAllComponents(WdButton)[1].props('disabled')).toBe(true)
    await clickNav(last, 1)
    expect(last.emitted('change')).toBeUndefined()
    await clickNav(last, 0)
    expect(last.emitted('change')).toEqual([[{ value: 18 }]])

    // 总页数为 0 时两侧都禁用，直接调用处理器同样不会越过边界。
    const zero = mount(WdPagination, { props: { modelValue: 1, total: 100, pageSize: 0 } })
    expect(zero.findAllComponents(WdButton).map((button) => button.props('disabled'))).toEqual([true, true])
  })

  it('hideIfOnePage 仅隐藏总页数恰好为 1 的情况，0 页不隐藏', async () => {
    const one = mount(WdPagination, { props: { modelValue: 1, total: 10, pageSize: 10, hideIfOnePage: true } })
    expect(one.find('.wd-pagination').exists()).toBe(false)

    // total=0 时回退 default totalPage=1，因此同样只有一页。
    const fallback = mount(WdPagination, { props: { modelValue: 1, hideIfOnePage: true } })
    expect(fallback.find('.wd-pagination').exists()).toBe(false)

    const zero = mount(WdPagination, { props: { modelValue: 1, total: 100, pageSize: 0, hideIfOnePage: true } })
    expect(zero.find('.wd-pagination').exists()).toBe(true)
    expect(zero.get('.wd-pagination__total').text()).toBe('0')

    const many = mount(WdPagination, { props: { modelValue: 1, total: 190, hideIfOnePage: true } })
    expect(many.find('.wd-pagination').exists()).toBe(true)

    const disabled = mount(WdPagination, { props: { modelValue: 1, total: 10, pageSize: 10 } })
    expect(disabled.find('.wd-pagination').exists()).toBe(true)
  })

  it('showIcon 切换图标与文案：图标 left/right，文案清空；默认使用文字', async () => {
    const icons = mount(WdPagination, { props: { modelValue: 1, total: 190, showIcon: true } })
    const iconButtons = icons.findAllComponents(WdButton)
    expect(iconButtons[0].props()).toMatchObject({ icon: 'left', text: '' })
    expect(iconButtons[1].props()).toMatchObject({ icon: 'right', text: '' })

    await icons.setProps({ showIcon: false })
    expect(icons.findAllComponents(WdButton)[0].props()).toMatchObject({ icon: '', text: '上一页' })
    expect(icons.findAllComponents(WdButton)[1].props()).toMatchObject({ icon: '', text: '下一页' })
  })

  it('空字符串 prevText/nextText 回退默认文案，非空覆盖；showIcon 时文案不渲染', async () => {
    const fallback = mount(WdPagination, { props: { modelValue: 1, total: 190, prevText: '', nextText: '' } })
    expect(fallback.findAllComponents(WdButton)[0].props('text')).toBe('上一页')
    expect(fallback.findAllComponents(WdButton)[1].props('text')).toBe('下一页')

    const custom = mount(WdPagination, { props: { modelValue: 1, total: 190, prevText: '上一页', nextText: '下一页' } })
    expect(custom.findAllComponents(WdButton)[0].props('text')).toBe('上一页')

    await custom.setProps({ prevText: 'Previous', nextText: 'Next' })
    expect(custom.findAllComponents(WdButton)[0].props('text')).toBe('Previous')
    expect(custom.findAllComponents(WdButton)[1].props('text')).toBe('Next')

    await custom.setProps({ showIcon: true })
    expect(custom.findAllComponents(WdButton)[0].props('text')).toBe('')
    expect(custom.findAllComponents(WdButton)[1].props('text')).toBe('')
  })

  it('buttonVariant 透传给两个按钮，默认 text', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, total: 190, buttonVariant: 'plain' } })
    for (const button of wrapper.findAllComponents(WdButton)) expect(button.props('variant')).toBe('plain')
    await wrapper.setProps({ buttonVariant: 'dashed' })
    for (const button of wrapper.findAllComponents(WdButton)) expect(button.props('variant')).toBe('dashed')
    await wrapper.setProps({ buttonVariant: undefined })
    for (const button of wrapper.findAllComponents(WdButton)) expect(button.props('variant')).toBe('text')
  })

  it('四个作用域插槽都收到完整参数，且替换默认内容', () => {
    const scopes: Record<string, PaginationSlotScope[]> = { prev: [], size: [], next: [], message: [] }
    const wrapper = mount(WdPagination, {
      props: { modelValue: 3, total: 190, pageSize: 10, showMessage: true },
      slots: {
        prev: (scope: PaginationSlotScope) => {
          scopes.prev.push(scope)
          return h('text', { class: 'slot-prev' }, `prev-${scope.modelValue}`)
        },
        size: (scope: PaginationSlotScope) => {
          scopes.size.push(scope)
          return h('text', { class: 'slot-size' }, `size-${scope.totalPageNum}`)
        },
        next: (scope: PaginationSlotScope) => {
          scopes.next.push(scope)
          return h('text', { class: 'slot-next' }, `next-${scope.modelValue}`)
        },
        message: (scope: PaginationSlotScope) => {
          scopes.message.push(scope)
          return h('text', { class: 'slot-message' }, `message-${scope.total}`)
        }
      }
    })

    const expected = { modelValue: 3, totalPageNum: 19, total: 190, pageSize: 10 }
    for (const name of ['prev', 'size', 'next', 'message'] as const) {
      expect(scopes[name].length).toBeGreaterThan(0)
      expect(scopes[name][0]).toMatchObject(expected)
    }

    expect(wrapper.get('.slot-prev').text()).toBe('prev-3')
    expect(wrapper.get('.slot-size').text()).toBe('size-19')
    expect(wrapper.get('.slot-next').text()).toBe('next-3')
    expect(wrapper.get('.slot-message').text()).toBe('message-190')
    // 对应默认内容被整块替换。
    expect(wrapper.findAllComponents(WdButton)).toHaveLength(0)
    expect(wrapper.find('.wd-pagination__size').exists()).toBe(false)
    expect(wrapper.find('.wd-pagination__message').exists()).toBe(false)
  })

  it('message 插槽只在 showMessage 为 true 时渲染，默认 message 同时让位', async () => {
    const rendered: number[] = []
    const wrapper = mount(WdPagination, {
      props: { modelValue: 1, total: 190, showMessage: false },
      slots: {
        message: () => {
          rendered.push(1)
          return h('text', { class: 'slot-message' }, '自定义提示')
        }
      }
    })
    expect(wrapper.find('.slot-message').exists()).toBe(false)
    expect(rendered).toHaveLength(0)
    expect(wrapper.find('.wd-pagination__message').exists()).toBe(false)

    await wrapper.setProps({ showMessage: true })
    expect(wrapper.get('.slot-message').text()).toBe('自定义提示')
    expect(wrapper.find('.wd-pagination__message').exists()).toBe(false)
  })

  it('没有默认插槽能力：default 插槽不会替换任何区域', () => {
    const wrapper = mount(WdPagination, {
      props: { modelValue: 1, total: 190 },
      slots: { default: () => h('text', { class: 'slot-default' }, '默认插槽') }
    })
    expect(wrapper.find('.slot-default').exists()).toBe(false)
    expect(wrapper.findAllComponents(WdButton)).toHaveLength(2)
    expect(wrapper.get('.wd-pagination__size').text()).toBe('1/19')
  })

  it('默认 message 三段文案与旧 locale 一致，total 为假值时不渲染中间段', async () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, total: 160, pageSize: 20, showMessage: true } })
    expect(wrapper.get('.wd-pagination__message').text()).toBe('当前页：1，当前数据：160条，分页大小：20')

    await wrapper.setProps({ total: 0 })
    expect(wrapper.get('.wd-pagination__message').text()).toBe('当前页：1，分页大小：20')

    await wrapper.setProps({ modelValue: 4, total: 90, pageSize: 30 })
    expect(wrapper.get('.wd-pagination__message').text()).toBe('当前页：4，当前数据：90条，分页大小：30')
  })

  it('customClass 与 customStyle 绑定到根节点，customStyle 保持最终覆盖优先级', () => {
    const wrapper = mount(WdPagination, {
      props: { modelValue: 1, total: 190, customClass: 'outer-pagination', customStyle: 'margin-top:8px;background-color:red;' }
    })
    expect(wrapper.classes()).toContain('wd-pagination')
    expect(wrapper.classes()).toContain('outer-pagination')
    expect(css(wrapper.element, 'margin-top')).toBe('8px')
    expect(css(wrapper.element, 'background-color')).toBe('red')
  })

  it('浅色主题消费现有基础/语义令牌：背景、内边距、页码与提示、按钮最小宽度', () => {
    const wrapper = mount(WdPagination, { props: { modelValue: 1, total: 160, pageSize: 20, showMessage: true } })
    expectThemeBackground(css(wrapper.element, 'background-color'), 'pagination-bg', normalize('background-color', lightTokens['filled-oppo']))
    expect(css(wrapper.element, 'padding')).toBe(lightTokens['padding-loose'])

    expect(css(wrapper.get('.wd-pagination__current').element, 'color')).toBe(normalize('color', lightTokens['primary-6']))
    expect(css(wrapper.get('.wd-pagination__current').element, 'font-size')).toBe(lightTokens['typography-title-size-main'])
    expect(css(wrapper.get('.wd-pagination__current').element, 'line-height')).toBe(lightTokens['typography-title-line-height-size-main'])
    expect(css(wrapper.get('.wd-pagination__total').element, 'color')).toBe(normalize('color', lightTokens['text-main']))
    expect(css(wrapper.get('.wd-pagination__separator').element, 'margin-left')).toBe(lightTokens['spacing-super-tight'])
    expect(css(wrapper.get('.wd-pagination__separator').element, 'margin-right')).toBe(lightTokens['spacing-super-tight'])

    expect(css(wrapper.get('.wd-pagination__message').element, 'margin-top')).toBe(lightTokens['spacing-super-tight'])
    expect(css(wrapper.get('.wd-pagination__message-text').element, 'color')).toBe(normalize('color', lightTokens['text-secondary']))
    expect(css(wrapper.get('.wd-pagination__message-text').element, 'font-size')).toBe(lightTokens['typography-body-size-main'])
    expect(css(wrapper.get('.wd-pagination__message-text').element, 'line-height')).toBe(lightTokens['typography-body-line-height-size-main'])

    for (const button of wrapper.findAllComponents(WdButton)) {
      expect(css(button.element, 'min-width')).toBe(lightTokens['n-64'])
    }
  })

  it('深色 Provider 重新解析语义色：背景与页码、提示色切换到暗色令牌', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: () => h(WdPagination, { modelValue: 1, total: 190, showMessage: true }) }
    })
    const pagination = wrapper.findComponent(WdPagination)
    expectThemeBackground(css(pagination.element, 'background-color'), 'pagination-bg', normalize('background-color', darkTokens['filled-oppo']))
    expect(css(pagination.get('.wd-pagination__current').element, 'color')).toBe(normalize('color', darkTokens['primary-6']))
    expect(css(pagination.get('.wd-pagination__total').element, 'color')).toBe(normalize('color', darkTokens['text-main']))
    expect(css(pagination.get('.wd-pagination__message-text').element, 'color')).toBe(normalize('color', darkTokens['text-secondary']))
  })

  it('Provider themeVars 覆盖基础色后，分页背景与当前页码跟随变化', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { filledOppo: '#101010', primary6: '#123456' } },
      slots: { default: () => h(WdPagination, { modelValue: 1, total: 190 }) }
    })
    const pagination = wrapper.findComponent(WdPagination)
    expectThemeBackground(css(pagination.element, 'background-color'), 'pagination-bg', normalize('background-color', '#101010'))
    expect(css(pagination.get('.wd-pagination__current').element, 'color')).toBe(normalize('color', '#123456'))
  })
})

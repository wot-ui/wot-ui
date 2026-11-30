import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import PaginationPage from '../pages/pagination/index.uvue'
import WdPagination from '../uni_modules/wot-ui-x/components/wd-pagination/wd-pagination.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import { createPaginationDemo, formatCustomMessage } from '../pages/pagination/demo-state'

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub }
}

/** 页面与旧 uni-app/src/subPages/pagination/Index.vue 的七个分页在 DOM 中的顺序与数据。 */
const expectedTotals = [190, 190, 190, 190, 19, 160, 190]
const expectedPageSizes = [10, 10, 10, 10, 10, 20, 10]
// 前六个示例使用默认页码区；第七个的 size 插槽由页面自己渲染。
const expectedDefaultTotalPageText = ['19', '19', '19', '19', '2', '8']

describe('Pagination Demo 页面初值（仅逻辑，不证明原生渲染与路由可达）', () => {
  it('七个分页初值全部为第 1 页，与旧 uni-app/src/subPages/pagination/Index.vue 一致', () => {
    const demo = createPaginationDemo()
    expect([demo.page1.value, demo.page2.value, demo.page3.value, demo.page4.value, demo.page5.value, demo.page6.value, demo.page7.value]).toEqual([
      1, 1, 1, 1, 1, 1, 1
    ])
  })

  it('总数与 page-size 保持旧值与旧顺序：190 / 19 / 160+20 / 190 / 190 / 190 / 190', () => {
    const demo = createPaginationDemo()
    expect([
      demo.total1.value,
      demo.total2.value,
      demo.total3.value,
      demo.pageSize3.value,
      demo.total4.value,
      demo.total5.value,
      demo.total6.value,
      demo.total7.value
    ]).toEqual([190, 19, 160, 20, 190, 190, 190, 190])
  })

  it('七个 change 回调用内存记录替代旧 console.log，不自行改页码', () => {
    const demo = createPaginationDemo()
    demo.handleChange1({ value: 2 })
    demo.handleChange2({ value: 2 })
    demo.handleChange3({ value: 2 })
    demo.handleChange4({ value: 2 })
    demo.handleChange5({ value: 2 })
    demo.handleChange6({ value: 2 })
    demo.handleChange7({ value: 2 })

    expect(demo.changes).toEqual([
      { source: 'page1', value: 2 },
      { source: 'page2', value: 2 },
      { source: 'page3', value: 2 },
      { source: 'page4', value: 2 },
      { source: 'page5', value: 2 },
      { source: 'page6', value: 2 },
      { source: 'page7', value: 2 }
    ])
    // 页码由父级 v-model 接收 update:modelValue 后更新，回调本身不写 page。
    expect([demo.page1.value, demo.page2.value, demo.page3.value, demo.page4.value, demo.page5.value, demo.page6.value, demo.page7.value]).toEqual([
      1, 1, 1, 1, 1, 1, 1
    ])
  })

  it('自定义插槽按钮直接改页面 v-model，不经过组件事件，并守住首尾边界', () => {
    const demo = createPaginationDemo()
    // total=190、默认 page-size=10 → 19 页。
    demo.prevPage7()
    expect(demo.page7.value).toBe(1)
    demo.nextPage7()
    expect(demo.page7.value).toBe(2)

    demo.page7.value = 19
    demo.nextPage7()
    expect(demo.page7.value).toBe(19)
    demo.prevPage7()
    expect(demo.page7.value).toBe(18)

    // 直接改 v-model 不产生任何组件 change 记录。
    expect(demo.changes).toEqual([])
  })

  it('自定义 message 插槽文案还原旧 zh-CN 模板：当前第 N 页，共 M 条数据', () => {
    expect(formatCustomMessage(1, 190)).toBe('当前第1页，共190条数据')
    expect(formatCustomMessage(7, 190)).toBe('当前第7页，共190条数据')
    expect(formatCustomMessage(19, 190)).toBe('当前第19页，共190条数据')
  })
})

describe('Pagination 正式 Demo 页面（jsdom 仅验证页面结构与交互逻辑，不代表原生渲染）', () => {
  function mountPage() {
    return mount(PaginationPage, { global: pageGlobal })
  }

  it('保留旧版三个分组、五个示例标题与顺序', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(['组件类型', '组件变体', '内容形态'])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基本用法',
      '按钮风格',
      'Icon图标',
      '文字提示',
      '自定义插槽'
    ])
  })

  it('七个分页实例的总数、page-size、初值与总页数与旧页面一致', () => {
    const wrapper = mountPage()
    const paginations = wrapper.findAllComponents(WdPagination)
    expect(paginations).toHaveLength(7)
    expect(paginations.map((item) => item.props('modelValue'))).toEqual([1, 1, 1, 1, 1, 1, 1])
    expect(paginations.map((item) => item.props('total'))).toEqual(expectedTotals)
    expect(paginations.map((item) => item.props('pageSize'))).toEqual(expectedPageSizes)
    // 第七个示例用 size 插槽替换了默认页码区，默认 current/total 节点只剩前六个。
    expect(wrapper.findAll('.wd-pagination__current').map((item) => item.text())).toEqual(['1', '1', '1', '1', '1', '1'])
    expect(wrapper.findAll('.wd-pagination__total').map((item) => item.text())).toEqual(expectedDefaultTotalPageText)
  })

  it('按钮风格依次为 plain / dashed / base，Icon 与文字提示示例的开关与旧页面一致', () => {
    const wrapper = mountPage()
    const paginations = wrapper.findAllComponents(WdPagination)
    expect(paginations.slice(1, 4).map((item) => item.props('buttonVariant'))).toEqual(['plain', 'dashed', 'base'])
    expect(paginations.map((item) => item.props('showIcon'))).toEqual([false, false, false, false, true, true, false])
    expect(paginations.map((item) => item.props('showMessage'))).toEqual([false, false, false, false, false, true, true])
  })

  it('默认按钮翻页由 v-model 回写，页码与提示同步更新', async () => {
    const wrapper = mountPage()
    const first = wrapper.findAllComponents(WdPagination)[0]
    await first.findAll('button')[1].trigger('click')
    expect(first.props('modelValue')).toBe(2)
    expect(first.find('.wd-pagination__current').text()).toBe('2')

    await first.findAll('button')[0].trigger('click')
    expect(first.props('modelValue')).toBe(1)

    const message = wrapper.findAllComponents(WdPagination)[5]
    expect(message.find('.wd-pagination__message').text()).toBe('当前页：1，当前数据：160条，分页大小：20')
    await message.findAll('button')[1].trigger('click')
    expect(message.find('.wd-pagination__message').text()).toBe('当前页：2，当前数据：160条，分页大小：20')
  })

  it('自定义插槽替换四个区域：默认按钮消失、danger 按钮直接改 v-model、提示随之更新', async () => {
    const wrapper = mountPage()
    const custom = wrapper.findAllComponents(WdPagination)[6]
    const buttons = custom.findAllComponents(WdButton)
    expect(buttons).toHaveLength(2)
    expect(buttons.map((item) => item.props('type'))).toEqual(['danger', 'danger'])
    expect(buttons.map((item) => item.props('text'))).toEqual(['上一页', '下一页'])
    expect(buttons[0].props('disabled')).toBe(true)

    expect(custom.find('.page-pagination__custom-size').text()).toBe('1/19')
    expect(custom.get('.page-pagination__custom-message').text()).toBe('当前第1页，共190条数据')

    // Button 的 click 由内部原生 button 派发，这里触发真实命中层。
    await custom.findAll('button')[1].trigger('click')
    expect(custom.props('modelValue')).toBe(2)
    expect(custom.find('.page-pagination__custom-size').text()).toBe('2/19')
    expect(custom.get('.page-pagination__custom-message').text()).toBe('当前第2页，共190条数据')
    expect(buttons[0].props('disabled')).toBe(false)
  })
})

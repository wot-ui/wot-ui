import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdTreeSelect from '../uni_modules/wot-ui-x/components/wd-tree-select/wd-tree-select.vue'
import {
  countSelectedInCategory,
  isValidTreeSelectKey,
  normalizeSelectedKeys,
  normalizeTreeOptions,
  resolveActiveCategory,
  resolveSelectedOptions,
  selectOption
} from '../uni_modules/wot-ui-x/components/wd-tree-select/engine'
import type { TreeSelectOption } from '../uni_modules/wot-ui-x/components/wd-tree-select/types'

enableAutoUnmount(afterEach)

const baseOptions: TreeSelectOption[] = [
  {
    value: 'rd',
    label: '研发中心',
    children: [
      { value: 'fe', label: '前端组' },
      { value: 'be', label: '后端组' },
      { value: 'qa', label: '测试组', disabled: true }
    ]
  },
  {
    value: 'design',
    label: '产品设计',
    children: [
      { value: 'pm', label: '产品组' },
      { value: 'ux', label: '交互组' }
    ]
  },
  {
    value: 'disabled-cat',
    label: '禁用分类',
    disabled: true,
    children: [{ value: 'd1', label: '不可选子项' }]
  },
  {
    value: 'empty-cat',
    label: '空分类',
    children: []
  }
]

describe('TreeSelect X 选择引擎', () => {
  it('严格区分 0、空字符串 "" 与 "0"，过滤非法 key', () => {
    expect(isValidTreeSelectKey(0)).toBe(true)
    expect(isValidTreeSelectKey('')).toBe(true)
    expect(isValidTreeSelectKey('0')).toBe(true)
    expect(isValidTreeSelectKey(NaN)).toBe(false)
    expect(isValidTreeSelectKey(null)).toBe(false)
    expect(normalizeSelectedKeys([0, '', '0', 0, NaN], true)).toEqual([0, '', '0'])
  })

  it('处理重复 key、禁用传递与回退解析', () => {
    const dupTree = normalizeTreeOptions([
      {
        value: 'g',
        label: '首个分类',
        children: [
          { value: 'x', label: '首个选项' },
          { value: 'x', label: '重复选项' }
        ]
      },
      {
        value: 'g',
        label: '重复分类',
        children: []
      }
    ])
    expect(dupTree.duplicateCategoryKeys).toEqual(['g'])
    expect(dupTree.duplicateOptionKeys).toEqual(['x'])
    expect(dupTree.optionByKey.get('x')?.label).toBe('首个选项')

    const tree = normalizeTreeOptions(baseOptions)
    const disabledCat = tree.categoryByKey.get('disabled-cat')!
    const outcome = selectOption(tree, undefined, false, 0, disabledCat.children[0], disabledCat)
    expect(outcome.clicked).toBe(false)
    expect(resolveActiveCategory(tree, undefined, undefined, ['ux'])?.key).toBe('design')
    expect(countSelectedInCategory(tree.categoryByKey.get('rd')!, new Set(['fe', 'be']))).toBe(2)
    expect(resolveSelectedOptions(tree, ['ux', 'fe']).map((o) => o.value)).toEqual(['ux', 'fe'])

    const rd = tree.categoryByKey.get('rd')!
    const fractionalAdd = selectOption(tree, [], true, 0.5, rd.children[0], rd)
    expect(fractionalAdd.limitExceeded).toBe(true)
    expect(fractionalAdd.changed).toBe(false)
    const fractionalDeselect = selectOption(tree, ['fe'], true, 0.5, rd.children[0], rd)
    expect(fractionalDeselect.limitExceeded).toBe(false)
    expect(fractionalDeselect.changed).toBe(true)
    expect(fractionalDeselect.nextValue).toEqual([])
  })
})

describe('WdTreeSelect X 组件', () => {
  it('单选模式与受控外部更新', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        modelValue: 'fe'
      }
    })

    const items = wrapper.findAll('.wd-tree-select__item')
    expect(items).toHaveLength(3)
    expect(items[0].classes()).toContain('wd-tree-select__item--selected')

    // 重复点击当前项不触发变更
    await items[0].trigger('click')
    expect(wrapper.emitted('click-option')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    // 选中后端组
    await items[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['be'])
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ value: 'be' })

    await wrapper.setProps({ modelValue: 'be' })
    expect(wrapper.findAll('.wd-tree-select__item')[1].classes()).toContain('wd-tree-select__item--selected')
  })

  it('跨分类多选、取消勾选、max 上限与计数徽标', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        multiple: true,
        max: 2,
        showSelectedCount: true,
        modelValue: ['fe']
      }
    })

    expect(wrapper.find('.wd-tree-select__nav-badge-text').text()).toBe('1')

    await wrapper.findAll('.wd-tree-select__nav-item')[1].trigger('click')
    await wrapper.findAll('.wd-tree-select__item')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['fe', 'pm']])

    await wrapper.setProps({ modelValue: ['fe', 'pm'] })
    await wrapper.findAll('.wd-tree-select__item')[1].trigger('click')
    expect(wrapper.emitted('limit')).toHaveLength(1)

    await wrapper.findAll('.wd-tree-select__item')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([['fe']])
  })

  it('支持 key 为 0 和 "" 与自定义字段名', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: [
          {
            id: 0,
            name: '零',
            items: [
              { id: 0, name: '数字零' },
              { id: '', name: '空串' },
              { id: '0', name: '字符串零' }
            ]
          },
          {
            id: '',
            name: '空分类',
            items: [{ id: 'a', name: 'A' }]
          }
        ],
        nodeKey: 'id',
        labelKey: 'name',
        childrenKey: 'items',
        modelValue: 0
      }
    })

    const rows = wrapper.findAll('.wd-tree-select__item')
    expect(rows[0].classes()).toContain('wd-tree-select__item--selected')
    expect(rows[2].classes()).not.toContain('wd-tree-select__item--selected')

    await rows[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([''])

    await wrapper.findAll('.wd-tree-select__nav-item')[1].trigger('click')
    expect(wrapper.emitted('update:activeCategory')?.[0]).toEqual([''])
  })

  it('禁用态、空态与数据替换行为正确', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: [],
        emptyText: '暂无可选项'
      }
    })
    expect(wrapper.find('.wd-tree-select__empty-text').text()).toBe('暂无可选项')

    await wrapper.setProps({ options: baseOptions })
    await wrapper.findAll('.wd-tree-select__item')[2].trigger('click')
    await wrapper.findAll('.wd-tree-select__nav-item')[2].trigger('click')
    expect(wrapper.emitted('click-option')).toBeUndefined()
    expect(wrapper.emitted('click-category')).toBeUndefined()

    await wrapper.setProps({ disabled: true })
    expect(wrapper.classes()).toContain('wd-tree-select--disabled')
    await wrapper.findAll('.wd-tree-select__nav-item')[1].trigger('click')
    expect(wrapper.emitted('click-category')).toBeUndefined()
  })

  it('自定义插槽、暴露方法与主题 token 具体值（无嵌套 var()）', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        theme: 'dark'
      },
      slots: {
        default: () =>
          h(
            WdTreeSelect,
            {
              options: baseOptions,
              modelValue: 'fe',
              height: 260,
              navWidth: 120
            },
            {
              option: ({ option, selected }: any) => h('view', { class: 'x-slot-opt' }, `${option.label}:${selected ? 'on' : 'off'}`)
            }
          )
      }
    })

    const treeWrapper = wrapper.findComponent(WdTreeSelect)
    expect(treeWrapper.findAll('.x-slot-opt')[0].text()).toBe('前端组:on')

    const rootStyle = treeWrapper.attributes('style') || ''
    expect(rootStyle).toMatch(/height:\s*260px/)
    expect(rootStyle).not.toContain('var(')

    const navStyle = treeWrapper.find('.wd-tree-select__nav').attributes('style') || ''
    expect(navStyle).toMatch(/width:\s*120px/)
    expect(navStyle).not.toContain('var(')

    const vm = treeWrapper.vm as any
    expect(vm.getSelectedOptions().map((item: TreeSelectOption) => item.value)).toEqual(['fe'])

    vm.setActiveCategory('design')
    await nextTick()
    expect(treeWrapper.emitted('update:activeCategory')?.[0]).toEqual(['design'])
  })

  it('resetScroll 与切换分类均触发 scroll-top 从非零偏移复位到 0', async () => {
    const scrollTopHistory: number[] = []
    const ScrollViewStub = {
      name: 'scroll-view',
      props: {
        scrollTop: { type: Number, default: 0 }
      },
      emits: ['scroll'],
      watch: {
        scrollTop(val: number) {
          scrollTopHistory.push(val)
        }
      },
      template: '<div class="wd-tree-select__scroll-stub"><slot /></div>'
    }

    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        modelValue: 'fe'
      },
      global: {
        stubs: {
          'scroll-view': ScrollViewStub
        }
      }
    })

    const content = wrapper.findComponent('.wd-tree-select__content')
    content.vm.$emit('scroll', { detail: { scrollTop: 150 } })
    await nextTick()

    scrollTopHistory.length = 0
    ;(wrapper.vm as any).resetScroll()
    await nextTick()
    await nextTick()
    expect(scrollTopHistory).toEqual([150, 0])

    content.vm.$emit('scroll', { detail: { scrollTop: 88 } })
    await nextTick()
    scrollTopHistory.length = 0
    ;(wrapper.vm as any).setActiveCategory('design')
    await nextTick()
    await nextTick()
    await nextTick()
    expect(scrollTopHistory).toEqual([88, 0])
  })

  it('显式 badge 为 0/空串跳过自动计数，异步数据替换清除失效活动分类', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: [
          { value: 'c1', label: '显式零', badge: 0, children: [{ value: 'a1', label: 'A1' }] },
          { value: 'c2', label: '显式空串', badge: '', children: [{ value: 'a2', label: 'A2' }] },
          { value: 'c3', label: '自动计数', children: [{ value: 'a3', label: 'A3' }] }
        ],
        multiple: true,
        showSelectedCount: true,
        modelValue: ['a1', 'a2', 'a3']
      }
    })

    const navs = wrapper.findAll('.wd-tree-select__nav-item')
    expect(navs[0].find('.wd-tree-select__nav-badge').exists()).toBe(false)
    expect(navs[1].find('.wd-tree-select__nav-badge').exists()).toBe(false)
    expect(navs[2].find('.wd-tree-select__nav-badge-text').text()).toBe('1')

    await navs[2].trigger('click')
    expect(wrapper.findAll('.wd-tree-select__nav-item')[2].classes()).toContain('wd-tree-select__nav-item--active')

    await wrapper.setProps({ options: [{ value: 'new', label: '新分类', children: [{ value: 'n1', label: 'N1' }] }] })
    expect(wrapper.findAll('.wd-tree-select__nav-item')[0].classes()).toContain('wd-tree-select__nav-item--active')
  })
})

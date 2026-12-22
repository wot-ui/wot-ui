import { mount } from '@vue/test-utils'
import { describe, expect, test } from 'vitest'
import { h, nextTick } from 'vue'
import WdTreeSelect from '@/uni_modules/wot-ui/components/wd-tree-select/wd-tree-select.vue'
import {
  countSelectedInCategory,
  isValidTreeSelectKey,
  normalizeSelectedKeys,
  normalizeTreeOptions,
  resolveActiveCategory,
  resolveSelectedOptions,
  selectOption
} from '@/uni_modules/wot-ui/components/wd-tree-select/engine'
import type { TreeSelectOption } from '@/uni_modules/wot-ui/components/wd-tree-select/types'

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

describe('wd-tree-select 纯选择引擎', () => {
  test('key 边界：0、空字符串 "" 与字符串 "0" 严格区分，非法 key 被过滤', () => {
    expect(isValidTreeSelectKey(0)).toBe(true)
    expect(isValidTreeSelectKey('')).toBe(true)
    expect(isValidTreeSelectKey('0')).toBe(true)
    expect(isValidTreeSelectKey(-1)).toBe(true)
    expect(isValidTreeSelectKey(NaN)).toBe(false)
    expect(isValidTreeSelectKey(Infinity)).toBe(false)
    expect(isValidTreeSelectKey(null)).toBe(false)
    expect(isValidTreeSelectKey(undefined)).toBe(false)

    expect(normalizeSelectedKeys(0, false)).toEqual([0])
    expect(normalizeSelectedKeys('', false)).toEqual([''])
    expect(normalizeSelectedKeys([0, '0', '', 0, null as any, undefined as any, NaN], true)).toEqual([0, '0', ''])
  })

  test('重复 key 采用首次出现优先并生成唯一 renderKey', () => {
    const dupOptions: TreeSelectOption[] = [
      {
        value: 'c1',
        label: '分类一',
        children: [
          { value: 'k', label: '首次 K' },
          { value: 'k', label: '重复 K' }
        ]
      },
      {
        value: 'c1',
        label: '重复分类一',
        children: [{ value: 'k2', label: 'K2' }]
      }
    ]
    const tree = normalizeTreeOptions(dupOptions)
    expect(tree.duplicateCategoryKeys).toEqual(['c1'])
    expect(tree.duplicateOptionKeys).toEqual(['k'])
    expect(tree.categoryByKey.get('c1')?.label).toBe('分类一')
    expect(tree.optionByKey.get('k')?.label).toBe('首次 K')
    expect(new Set(tree.categories.map((c) => c.renderKey)).size).toBe(2)
    expect(new Set(tree.categories[0].children.map((o) => o.renderKey)).size).toBe(2)
  })

  test('禁用分类会向子选项传递 disabled，且 selectOption 拒绝变更', () => {
    const tree = normalizeTreeOptions(baseOptions)
    const disabledCat = tree.categoryByKey.get('disabled-cat')!
    const child = disabledCat.children[0]
    expect(child.disabled).toBe(true)

    const outcome = selectOption(tree, undefined, false, 0, child, disabledCat)
    expect(outcome.clicked).toBe(false)
    expect(outcome.changed).toBe(false)
  })

  test('resolveActiveCategory 覆盖受控与非受控回退策略', () => {
    const tree = normalizeTreeOptions(baseOptions)
    expect(resolveActiveCategory(tree, 'design', undefined, [])?.key).toBe('design')
    expect(resolveActiveCategory(tree, 'not-exist', undefined, [])).toBeNull()
    expect(resolveActiveCategory(tree, undefined, undefined, ['ux'])?.key).toBe('design')
    expect(resolveActiveCategory(tree, undefined, 'removed', [])?.key).toBe('rd')

    const allDisabled = normalizeTreeOptions([{ value: 'only', label: '仅一项', disabled: true, children: [] }])
    expect(resolveActiveCategory(allDisabled, undefined, undefined, [])?.key).toBe('only')
    expect(resolveActiveCategory(normalizeTreeOptions([]), undefined, undefined, [])).toBeNull()
  })

  test('正数小数上限（如 max=0.5）拦截新增且仍允许取消已选项', () => {
    const tree = normalizeTreeOptions(baseOptions)
    const rd = tree.categoryByKey.get('rd')!
    const fe = rd.children[0]
    const be = rd.children[1]

    const addBlocked = selectOption(tree, [], true, 0.5, fe, rd)
    expect(addBlocked.limitExceeded).toBe(true)
    expect(addBlocked.changed).toBe(false)
    expect(addBlocked.nextValue).toEqual([])

    const deselectAllowed = selectOption(tree, ['fe'], true, 0.5, fe, rd)
    expect(deselectAllowed.limitExceeded).toBe(false)
    expect(deselectAllowed.changed).toBe(true)
    expect(deselectAllowed.nextValue).toEqual([])

    const addAtCap = selectOption(tree, ['fe'], true, 1.9, be, rd)
    expect(addAtCap.limitExceeded).toBe(true)
    expect(addAtCap.changed).toBe(false)
  })

  test('多选统计与选中节点解析保持顺序且不重复计数', () => {
    const tree = normalizeTreeOptions(baseOptions)
    const set = new Set(['fe', 'be', 'ux', 'unknown'])
    expect(countSelectedInCategory(tree.categoryByKey.get('rd')!, set)).toBe(2)
    expect(resolveSelectedOptions(tree, ['ux', 'unknown', 'fe']).map((o) => o.value)).toEqual(['ux', 'fe'])
  })
})

describe('WdTreeSelect 组件', () => {
  test('单选模式：点击切换选项触发 update:modelValue 与 change，重复点击已选项不重复触发变更', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        modelValue: 'fe'
      }
    })

    const items = wrapper.findAll('.wd-tree-select__item')
    expect(items).toHaveLength(3)
    expect(items[0].classes()).toContain('is-selected')

    // 点击当前已选项：仅 click-option，不触发 update:modelValue / change
    await items[0].trigger('click')
    expect(wrapper.emitted('click-option')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()

    // 点击后端组
    await items[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['be'])
    const changePayload = wrapper.emitted('change')?.[0]?.[0] as any
    expect(changePayload.value).toBe('be')
    expect(changePayload.option.value).toBe('be')
    expect(changePayload.category.value).toBe('rd')

    // 外部受控更新
    await wrapper.setProps({ modelValue: 'be' })
    expect(wrapper.findAll('.wd-tree-select__item')[1].classes()).toContain('is-selected')
  })

  test('跨分类多选、取消勾选、max 上限与 showSelectedCount 徽标', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        multiple: true,
        max: 2,
        showSelectedCount: true,
        modelValue: ['fe']
      }
    })

    // 左侧研发中心展示计数 1
    expect(wrapper.find('.wd-tree-select__nav-badge').text()).toBe('1')

    // 切换到产品设计分类并选中 pm -> 达到 max=2
    const navItems = wrapper.findAll('.wd-tree-select__nav-item')
    await navItems[1].trigger('click')
    expect(wrapper.emitted('change-category')?.[0]?.[0]).toMatchObject({ value: 'design', index: 1 })

    await wrapper.findAll('.wd-tree-select__item')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['fe', 'pm']])

    // 外部更新为 2 项后，再点 ux 触发 limit 不再新增
    await wrapper.setProps({ modelValue: ['fe', 'pm'] })
    await wrapper.findAll('.wd-tree-select__item')[1].trigger('click')
    expect(wrapper.emitted('limit')).toHaveLength(1)
    expect(wrapper.emitted('limit')?.[0]?.[0]).toMatchObject({ max: 2, value: ['fe', 'pm'] })
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

    // 取消勾选 pm 允许成功
    await wrapper.findAll('.wd-tree-select__item')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([['fe']])
  })

  test('支持 key 为 0 和空字符串 "" 以及自定义 node-key/label-key/children-key/disabled-key', async () => {
    const customOptions: TreeSelectOption[] = [
      {
        id: 0,
        name: '零号分类',
        items: [
          { id: 0, name: '数字零' },
          { id: '0', name: '字符串零' },
          { id: '', name: '空串选项' },
          { id: 'locked', name: '锁定项', locked: true }
        ]
      },
      {
        id: '',
        name: '空串分类',
        items: [{ id: 'sub', name: '空串下子项' }]
      }
    ]

    const wrapper = mount(WdTreeSelect, {
      props: {
        options: customOptions,
        nodeKey: 'id',
        labelKey: 'name',
        childrenKey: 'items',
        disabledKey: 'locked',
        modelValue: 0
      }
    })

    const optionRows = wrapper.findAll('.wd-tree-select__item')
    expect(optionRows[0].classes()).toContain('is-selected')
    expect(optionRows[1].classes()).not.toContain('is-selected')
    expect(optionRows[3].classes()).toContain('is-disabled')

    // 点击空字符串选项
    await optionRows[2].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([''])

    // 点击锁定项无事件
    await optionRows[3].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

    // 切换到空串分类
    await wrapper.findAll('.wd-tree-select__nav-item')[1].trigger('click')
    expect(wrapper.emitted('update:activeCategory')?.[0]).toEqual([''])
    expect(wrapper.findAll('.wd-tree-select__item')[0].text()).toContain('空串下子项')
  })

  test('禁用态（整组件、分类、选项）均阻止交互', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        modelValue: 'fe'
      }
    })

    // 禁用选项不可点击
    await wrapper.findAll('.wd-tree-select__item')[2].trigger('click')
    expect(wrapper.emitted('click-option')).toBeUndefined()

    // 禁用分类不可切换
    await wrapper.findAll('.wd-tree-select__nav-item')[2].trigger('click')
    expect(wrapper.emitted('click-category')).toBeUndefined()

    // 整组件禁用
    await wrapper.setProps({ disabled: true })
    expect(wrapper.classes()).toContain('is-disabled')
    await wrapper.findAll('.wd-tree-select__nav-item')[1].trigger('click')
    await wrapper.findAll('.wd-tree-select__item')[1].trigger('click')
    expect(wrapper.emitted('click-category')).toBeUndefined()
    expect(wrapper.emitted('click-option')).toBeUndefined()
  })

  test('空数据、空分类与外部数据替换平滑回退', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: [],
        emptyText: '暂无类目'
      }
    })
    expect(wrapper.find('.wd-tree-select__empty-text').text()).toBe('暂无类目')

    // 替换为有数据列表
    await wrapper.setProps({ options: baseOptions })
    expect(wrapper.findAll('.wd-tree-select__nav-item')).toHaveLength(4)

    // 切换到空子项分类
    await wrapper.findAll('.wd-tree-select__nav-item')[3].trigger('click')
    expect(wrapper.find('.wd-tree-select__empty-text').text()).toBe('暂无类目')

    // 整体替换数据源后原激活分类不存在，非受控自动回退到新首个可用分类
    const replacedOptions: TreeSelectOption[] = [
      {
        value: 'new-cat',
        label: '新分类',
        children: [{ value: 'new-opt', label: '新选项' }]
      }
    ]
    await wrapper.setProps({ options: replacedOptions })
    expect(wrapper.findAll('.wd-tree-select__nav-item')).toHaveLength(1)
    expect(wrapper.findAll('.wd-tree-select__item')[0].text()).toContain('新选项')
  })

  test('显式配置 badge 为 0 或空串时跳过自动计数，未配置时正常显示自动计数', async () => {
    const badgeOptions: TreeSelectOption[] = [
      { value: 'c1', label: '显式零', badge: 0, children: [{ value: 'a1', label: 'A1' }] },
      { value: 'c2', label: '显式空串', badge: '', children: [{ value: 'a2', label: 'A2' }] },
      { value: 'c3', label: '未配置', children: [{ value: 'a3', label: 'A3' }] }
    ]
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: badgeOptions,
        multiple: true,
        showSelectedCount: true,
        modelValue: ['a1', 'a2', 'a3']
      }
    })

    const navItems = wrapper.findAll('.wd-tree-select__nav-item')
    expect(navItems[0].find('.wd-tree-select__nav-badge').exists()).toBe(false)
    expect(navItems[1].find('.wd-tree-select__nav-badge').exists()).toBe(false)
    expect(navItems[2].find('.wd-tree-select__nav-badge').text()).toBe('1')
  })

  test('异步替换数据清除已失效内部活动分类，且禁用已选项不可取消勾选', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        multiple: true,
        modelValue: ['qa']
      }
    })

    // 禁用但已选中的 qa 点击后仍保持锁定，不触发取消勾选
    await wrapper.findAll('.wd-tree-select__item')[2].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    // 手动切换到 design 后替换数据使 design 失效，再恢复原数据不应回弹到旧 ghost 分类
    await wrapper.findAll('.wd-tree-select__nav-item')[1].trigger('click')
    expect(wrapper.findAll('.wd-tree-select__nav-item')[1].classes()).toContain('is-active')

    await wrapper.setProps({
      options: [{ value: 'tmp', label: '临时分类', children: [{ value: 't1', label: 'T1' }] }]
    })
    expect(wrapper.findAll('.wd-tree-select__nav-item')[0].classes()).toContain('is-active')

    await wrapper.setProps({ options: baseOptions, modelValue: ['fe'] })
    expect(wrapper.findAll('.wd-tree-select__nav-item')[0].classes()).toContain('is-active')
  })

  test('受控 activeCategory 外部更新与自定义插槽 #option / #category / #empty', async () => {
    const wrapper = mount(WdTreeSelect, {
      props: {
        options: baseOptions,
        activeCategory: 'rd',
        multiple: true,
        modelValue: ['fe']
      },
      slots: {
        category: ({ category, active, selectedCount }: any) =>
          h('view', { class: 'slot-cat' }, `${category.label}${active ? '*' : ''}(${selectedCount})`),
        option: ({ option, selected }: any) => h('view', { class: 'slot-opt' }, `${option.label}:${selected ? 'Y' : 'N'}`),
        empty: ({ type }: any) => h('view', { class: 'slot-empty' }, `empty-${type}`)
      }
    })

    expect(wrapper.findAll('.slot-cat')[0].text()).toBe('研发中心*(1)')
    expect(wrapper.findAll('.slot-opt')[0].text()).toBe('前端组:Y')

    // 受控模式父组件未同步更新 activeCategory 时界面保持在 rd
    await wrapper.findAll('.wd-tree-select__nav-item')[1].trigger('click')
    expect(wrapper.emitted('update:activeCategory')?.[0]).toEqual(['design'])
    expect(wrapper.findAll('.slot-cat')[0].text()).toBe('研发中心*(1)')

    // 外部更新 activeCategory 切换右侧列表
    await wrapper.setProps({ activeCategory: 'empty-cat' })
    expect(wrapper.find('.slot-empty').text()).toBe('empty-options')
  })

  test('暴露方法 setActiveCategory、getSelectedOptions 与 resetScroll 滚动复位效果', async () => {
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
        multiple: true,
        modelValue: ['fe', 'ux']
      },
      global: {
        stubs: {
          'scroll-view': ScrollViewStub
        }
      }
    })

    const vm = wrapper.vm as any
    expect(vm.getSelectedOptions().map((o: TreeSelectOption) => o.value)).toEqual(['fe', 'ux'])

    const content = wrapper.findComponent('.wd-tree-select__content')
    content.vm.$emit('scroll', { detail: { scrollTop: 180 } })
    await nextTick()

    scrollTopHistory.length = 0
    vm.resetScroll()
    await nextTick()
    await nextTick()
    expect(scrollTopHistory).toEqual([180, 0])

    // 切换分类也会自动触发右侧滚动复位
    content.vm.$emit('scroll', { detail: { scrollTop: 95 } })
    await nextTick()
    scrollTopHistory.length = 0

    vm.setActiveCategory('design')
    await nextTick()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('update:activeCategory')?.[0]).toEqual(['design'])
    expect(wrapper.findAll('.wd-tree-select__item')[0].text()).toContain('产品组')
    expect(scrollTopHistory).toEqual([95, 0])
  })
})

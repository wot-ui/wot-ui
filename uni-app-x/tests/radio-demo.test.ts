import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import RadioPage from '../pages/radio/index.uvue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import { createRadioDemo } from '../pages/radio/demo-state'

/** 仅做 jsdom 结构与交互逻辑对照，不代表 Vapor、H5、微信或 iOS 实际渲染。 */
enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

async function settle(times = 6) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage() {
  return mount(RadioPage, { global: pageGlobal })
}

const expectedValues = [
  1, 3, 5, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 3, 5, 1, 3, 5, 1, 2, 1, 2, 1, 2, 1, 2, 3, 1, 2, 1, 2, 1, 2, 3, 1, 2, 1, 2
]

const expectedCheckedIndexes = [0, 3, 5, 7, 9, 11, 13, 15, 17, 20, 23, 25, 27, 29, 32, 34, 36, 39, 41]

describe('Radio Demo 状态（仅逻辑）', () => {
  it('16 个绑定值全部从 1 开始，change 记录为空', () => {
    const demo = createRadioDemo()
    expect([
      demo.valueBasic.value,
      demo.valueButton.value,
      demo.valueDisabled.value,
      demo.valueReadonly.value,
      demo.valueAllowUncheck.value,
      demo.valuePlacement.value,
      demo.valuePlacementRight.value,
      demo.valueCheckedColor.value,
      demo.valueCheckedColorDot.value,
      demo.valueUnchecked.value,
      demo.valuePriority.value,
      demo.valueCell.value,
      demo.valueCustom.value,
      demo.valueHorizontal.value,
      demo.valueHorizontalDot.value,
      demo.valueHorizontalSquare.value
    ]).toEqual(Array(16).fill(1))
    expect(demo.changes.value).toEqual([])
  })

  it('change 记录替代旧 console.log，不自行改 v-model', () => {
    const demo = createRadioDemo()
    demo.handleChange('basic', { value: 3 })
    demo.handleChange('allowUncheck', { value: null })
    expect(demo.changes.value).toEqual([
      { source: 'basic', value: 3 },
      { source: 'allowUncheck', value: null }
    ])
    expect(demo.valueBasic.value).toBe(1)
    expect(demo.valueAllowUncheck.value).toBe(1)
  })
})

describe('Radio 正式 Demo 页面（jsdom 仅验证结构与交互逻辑）', () => {
  it('保留旧版五个分组与十二个示例顺序', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(['组件类型', '组件状态', '组件样式', '特殊样式', '布局能力'])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基本用法',
      '修改形状--button',
      '禁用',
      '只读状态',
      '允许取消选中',
      '图标位置',
      '修改选中颜色',
      '修改未选中颜色',
      'radio的props比radioGroup的优先级高',
      '结合 Cell 使用',
      '自定义图标',
      '同行展示'
    ])
  })

  it('19 个组、43 个单选项，初值全部为 1', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdRadioGroup)
    const radios = wrapper.findAllComponents(WdRadio)
    expect(groups).toHaveLength(19)
    expect(radios).toHaveLength(43)
    expect(groups.map((item) => item.props('modelValue'))).toEqual(Array(19).fill(1))
    expect(radios.map((item) => item.props('value'))).toEqual(expectedValues)
  })

  it('初态选中项与每个组的第一个 value=1 一致', () => {
    const wrapper = mountPage()
    const radios = wrapper.findAllComponents(WdRadio)
    const checked = radios.map((item, index) => (item.classes().includes('is-checked') ? index : -1)).filter((index) => index >= 0)
    expect(checked).toEqual(expectedCheckedIndexes)
  })

  it('组配置沿用旧示例：type/placement/direction/disabled/readonly/allowUncheck/颜色', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdRadioGroup)
    expect(groups.map((item) => item.props('type'))).toEqual([
      'circle',
      'button',
      'dot',
      'circle',
      'button',
      'square',
      'circle',
      'circle',
      'circle',
      'circle',
      'circle',
      'dot',
      'circle',
      'button',
      'circle',
      'circle',
      'circle',
      'dot',
      'square'
    ])
    expect(groups.map((item) => item.props('placement'))).toEqual([
      'left',
      'left',
      'left',
      'left',
      'left',
      'left',
      'left',
      'left',
      'left',
      'right',
      'left',
      'left',
      'left',
      'left',
      'left',
      'left',
      'left',
      'left',
      'right'
    ])
    expect(groups.map((item) => item.props('direction')).slice(16)).toEqual(['horizontal', 'horizontal', 'horizontal'])
    expect(groups.map((item) => item.props('disabled'))).toEqual([
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      false,
      false
    ])
    expect(groups[6].props('readonly')).toBe(true)
    expect(groups[7].props('allowUncheck')).toBe(true)
    expect(groups.filter((item) => item.props('checkedColor') === '#FA4350').map((item) => groups.indexOf(item))).toEqual([10, 11, 13, 14])
    expect(groups[12].props('uncheckedColor')).toBe('#FA4350')
  })

  it('禁用示例整组禁用，优先级示例的子项显式 false 覆盖组禁用', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdRadioGroup)
    for (const group of groups.slice(2, 6)) {
      expect(group.findAllComponents(WdRadio).every((item) => item.classes().includes('is-disabled'))).toBe(true)
    }

    const priority = groups[13].findAllComponents(WdRadio)
    // 第三项没有显式 disabled，按旧版继承组配置（props 为 undefined，实际禁用）。
    expect(priority.map((item) => item.props('disabled'))).toEqual([false, false, undefined])
    expect(priority.map((item) => item.classes().includes('is-disabled'))).toEqual([false, false, true])
    expect(priority[0].props('checkedColor')).toBe('#000000')
  })

  it('button 形态：选中项有装饰圆，未选中项不渲染', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdRadioGroup)
    const buttonRadios = groups[1].findAllComponents(WdRadio)
    expect(buttonRadios[0].classes()).toContain('is-button')
    expect(buttonRadios[0].find('.wd-radio__shape').exists()).toBe(true)
    expect(buttonRadios[1].find('.wd-radio__shape').exists()).toBe(false)
  })

  it('自定义图标示例使用 star / star-fill 与旧颜色', () => {
    const wrapper = mountPage()
    const custom = wrapper.findAllComponents(WdRadioGroup)[15]
    const icons = custom.findAllComponents(WdIcon)
    expect(icons.map((item) => item.props('name'))).toEqual(['star-fill', 'star'])
    expect(icons.map((item) => item.props('color'))).toEqual(['#FA4350', '#CCCCCC'])
    expect(icons.map((item) => item.props('size'))).toEqual(['22px', '22px'])
  })

  it('结合 Cell：点整行一次选择，直接赋值不捏造 Group change', async () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdRadioGroup)
    const cellGroup = groups[14]
    const cells = cellGroup.findAllComponents(WdCell)
    expect(cells).toHaveLength(2)
    expect(cellGroup.findAllComponents(WdRadio).every((item) => item.classes().includes('wd-radio--no-label'))).toBe(true)

    await cells[1].trigger('click')
    await settle()
    expect(cellGroup.props('modelValue')).toBe(2)
    expect(cellGroup.findAllComponents(WdRadio)[1].classes()).toContain('is-checked')
    expect(cellGroup.emitted('change')).toBeUndefined()

    await cells[0].trigger('click')
    await settle()
    expect(cellGroup.props('modelValue')).toBe(1)

    // 直接点 Cell 内的 Radio：组只发一次 change，点击冒泡到 Cell 的直接赋值不新增事件。
    await cellGroup.findAllComponents(WdRadio)[1].trigger('click')
    await settle()
    expect(cellGroup.props('modelValue')).toBe(2)
    expect(cellGroup.emitted('change')).toHaveLength(1)
  })

  it('allowUncheck 点击已选中项输出 null 并记录 change', async () => {
    const wrapper = mountPage()
    const group = wrapper.findAllComponents(WdRadioGroup)[7]
    await group.findAllComponents(WdRadio)[0].trigger('click')
    await settle()
    expect(group.props('modelValue')).toBeNull()
    expect(group.findAllComponents(WdRadio)[0].classes()).not.toContain('is-checked')
    expect(group.emitted('change')![0][0]).toEqual({ value: null })
  })

  it('valuePlacement 与 valuePlacementRight 是两个独立绑定，各自更新', async () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdRadioGroup)
    await groups[8].findAllComponents(WdRadio)[2].trigger('click')
    await settle()
    expect(groups[8].props('modelValue')).toBe(5)
    expect(groups[9].props('modelValue')).toBe(1)

    await groups[9].findAllComponents(WdRadio)[2].trigger('click')
    await settle()
    expect(groups[9].props('modelValue')).toBe(5)
    expect(groups[9].findAllComponents(WdRadio)[2].classes()).toContain('is-checked')
  })

  it('基本示例记录 change，并允许再次选择其他项', async () => {
    const wrapper = mountPage()
    const group = wrapper.findAllComponents(WdRadioGroup)[0]
    const radios = group.findAllComponents(WdRadio)

    await radios[1].trigger('click')
    await settle()
    expect(group.props('modelValue')).toBe(3)
    expect(radios[1].classes()).toContain('is-checked')

    await radios[0].trigger('click')
    await settle()
    expect(group.props('modelValue')).toBe(1)
    expect(group.emitted('change')).toHaveLength(2)
  })

  it('同行展示组的子项得到 horizontal，placement 右置组得到 right class', () => {
    const wrapper = mountPage()
    const groups = wrapper.findAllComponents(WdRadioGroup)
    expect(groups[16].findAllComponents(WdRadio).every((item) => item.classes().includes('wd-radio--horizontal'))).toBe(true)
    expect(groups[18].findAllComponents(WdRadio).every((item) => item.classes().includes('wd-radio--right'))).toBe(true)
  })
})

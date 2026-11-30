import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import CheckboxPage from '../pages/checkbox/index.uvue'
import { CHECKBOX_LONG_TEXT, createCheckboxDemo } from '../pages/checkbox/demo-state'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdCheckboxGroup from '../uni_modules/wot-ui-x/components/wd-checkbox-group/wd-checkbox-group.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdButton,
    WdCell,
    WdCellGroup,
    WdCheckbox,
    WdCheckboxGroup,
    WdIcon,
    'scroll-view': scrollViewStub
  }
}

async function flush(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage() {
  return mount(CheckboxPage, { global: pageGlobal })
}

function groups(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdCheckboxGroup)
}

/** Demo 分组顺序与旧页一致：value1, value8, value9, value10, value2, value4, value5, value11, value6, value7, value12, value13, value14, value15。 */
function groupAt(wrapper: ReturnType<typeof mount>, index: number) {
  const all = groups(wrapper)
  expect(all.length).toBe(14)
  return all[index]
}

function boxIn(wrapper: ReturnType<typeof mount>, index: number, name: number | string | boolean) {
  const box = groupAt(wrapper, index)
    .findAllComponents(WdCheckbox)
    .find((item) => item.props('name') === name)
  expect(box).toBeTruthy()
  return box!
}

function modelOfDemo(wrapper: ReturnType<typeof mount>, key: string): unknown[] {
  return (wrapper.vm as unknown as Record<string, unknown[]>)[key]
}

function labelOf(box: ReturnType<typeof mount>) {
  const label = box.find('.wd-checkbox__label-text')
  return label.exists() ? label.text() : ''
}

function standaloneBoxes(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdCheckbox).filter((box) => !box.element.closest('.wd-checkbox-group'))
}

function standaloneByLabel(wrapper: ReturnType<typeof mount>, label: string) {
  const box = standaloneBoxes(wrapper).find((item) => labelOf(item) === label)
  expect(box).toBeTruthy()
  return box!
}

describe('Checkbox Demo 状态与旧页初值', () => {
  it('初值与旧 uni-app/src/subPages/checkbox/Index.vue 一致', () => {
    const demo = createCheckboxDemo()
    expect([
      demo.value1.value,
      demo.value2.value,
      demo.value4.value,
      demo.value5.value,
      demo.value6.value,
      demo.value7.value,
      demo.value8.value,
      demo.value9.value,
      demo.value10.value,
      demo.value11.value,
      demo.value12.value,
      demo.value13.value,
      demo.value14.value,
      demo.value15.value
    ]).toEqual([[1], [1], [1], [1], [1], [1], [1], [1], [1], [1, 2], [1], [1], [1], []])
    expect(demo.standaloneCheck.value).toBe(false)
    expect(demo.standaloneTrueValue.value).toBe('no')
    expect(demo.check.value).toBe(false)
    expect(demo.indeterminate.value).toBe(true)
    expect(demo.longText).toBe(CHECKBOX_LONG_TEXT)
    expect(demo.longText).toBe('多选'.repeat(15))
  })

  it('Cell 示例的 toggleCell 直接修改页面数组', () => {
    const demo = createCheckboxDemo()
    expect(demo.value14.value).toEqual([1])
    demo.toggleCell(1)
    expect(demo.value14.value).toEqual([])
    demo.toggleCell(2)
    expect(demo.value14.value).toEqual([2])
    demo.toggleCell(2)
    expect(demo.value14.value).toEqual([])
  })

  it('页面渲染 14 个组、46 个 checkbox 与各分组标题', async () => {
    const wrapper = mountPage()
    await flush()
    expect(groups(wrapper)).toHaveLength(14)
    expect(wrapper.findAllComponents(WdCheckbox)).toHaveLength(46)
    const text = wrapper.text()
    for (const title of [
      '组件类型',
      '基本用法',
      '单独使用',
      '组件状态',
      '禁用状态',
      '半选状态',
      '只读状态',
      '组件变体',
      '勾选在右侧',
      '修改形状: button',
      '同行展示',
      '设置最小选中数量和最大选中数量',
      '自定义选中/非选中值',
      '组件样式',
      '修改选中颜色',
      '修改未选中颜色',
      '自定义图标',
      '大尺寸',
      '特殊样式',
      '结合Cell使用',
      '全选切换',
      '全部切换',
      '全选',
      '全不选',
      '全部切换跳过禁用',
      '全部选中跳过禁用',
      '点赞',
      '投币',
      '一键三连',
      '多选 3(Disabled)'
    ]) {
      expect(text).toContain(title)
    }
    expect(text).toContain(CHECKBOX_LONG_TEXT)
  })

  it('初始选中态与半选状态', async () => {
    const wrapper = mountPage()
    await flush()
    expect(boxIn(wrapper, 0, 1).classes()).toContain('is-checked')
    expect(boxIn(wrapper, 0, 2).classes()).not.toContain('is-checked')
    expect(boxIn(wrapper, 7, 1).classes()).toContain('is-checked')
    expect(boxIn(wrapper, 7, 2).classes()).toContain('is-checked')
    expect(boxIn(wrapper, 7, 3).classes()).not.toContain('is-checked')
    expect(boxIn(wrapper, 13, 1).classes()).not.toContain('is-checked')

    const half = standaloneByLabel(wrapper, '半选状态')
    expect(half.classes()).toContain('is-indeterminate')
    expect(half.classes()).not.toContain('is-checked')
    expect(half.findAllComponents(WdIcon)[0].props('name')).toBe('minus-circle-fill')

    const custom = standaloneBoxes(wrapper).find((box) => box.props('trueValue') === 'yes')!
    expect(custom.props('modelValue')).toBe('no')
    expect(custom.classes()).not.toContain('is-checked')
  })

  it('组内点击更新 v-model，独立点击按 trueValue/falseValue 切换', async () => {
    const wrapper = mountPage()
    await flush()
    await boxIn(wrapper, 0, 2).trigger('click')
    expect(modelOfDemo(wrapper, 'value1')).toEqual([1, 2])
    await boxIn(wrapper, 0, 2).trigger('click')
    expect(modelOfDemo(wrapper, 'value1')).toEqual([1])

    const standalone = standaloneBoxes(wrapper).find((box) => labelOf(box) === '多选 1' && box.props('trueValue') === true)!
    await standalone.trigger('click')
    expect((wrapper.vm as unknown as { standaloneCheck: boolean }).standaloneCheck).toBe(true)

    const customValue = standaloneBoxes(wrapper).find((box) => labelOf(box) === '多选 1' && box.props('trueValue') === 'yes')!
    expect(customValue).toBeTruthy()
    await customValue.trigger('click')
    expect((wrapper.vm as unknown as { standaloneTrueValue: string }).standaloneTrueValue).toBe('yes')
    await customValue.trigger('click')
    expect((wrapper.vm as unknown as { standaloneTrueValue: string }).standaloneTrueValue).toBe('no')
  })

  it('禁用组 / 子项禁用 / 只读组阻止点击，半选点击后取消半选', async () => {
    const wrapper = mountPage()
    await flush()
    await boxIn(wrapper, 1, 2).trigger('click')
    expect(modelOfDemo(wrapper, 'value8')).toEqual([1])
    await boxIn(wrapper, 2, 2).trigger('click')
    expect(modelOfDemo(wrapper, 'value9')).toEqual([1])
    await boxIn(wrapper, 3, 2).trigger('click')
    expect(modelOfDemo(wrapper, 'value10')).toEqual([1])

    const half = standaloneByLabel(wrapper, '半选状态')
    await half.trigger('click')
    expect((wrapper.vm as unknown as { check: boolean }).check).toBe(true)
    expect((wrapper.vm as unknown as { indeterminate: boolean }).indeterminate).toBe(false)
    await flush(4)
    expect(half.classes()).not.toContain('is-indeterminate')
    expect(half.classes()).toContain('is-checked')
  })

  it('button / 横向 / min-max / 大尺寸示例保持旧结构', async () => {
    const wrapper = mountPage()
    await flush()
    const buttonBoxes = groupAt(wrapper, 5).findAllComponents(WdCheckbox)
    expect(buttonBoxes.every((box) => box.classes().includes('is-button'))).toBe(true)
    await buttonBoxes[1].trigger('click')
    expect(modelOfDemo(wrapper, 'value4')).toEqual([1, 2])

    const horizontalBoxes = groupAt(wrapper, 6).findAllComponents(WdCheckbox)
    expect(horizontalBoxes.every((box) => box.classes().includes('wd-checkbox--horizontal'))).toBe(true)

    const sizeGroup = groupAt(wrapper, 11)
    expect(sizeGroup.props('size')).toBe('large')
    expect(sizeGroup.findAllComponents(WdCheckbox).every((box) => !box.classes().includes('is-large'))).toBe(true)

    await boxIn(wrapper, 7, 3).trigger('click')
    expect(modelOfDemo(wrapper, 'value11')).toEqual([1, 2, 3])
    // 达到 max=3：第四项自动禁用，点击无效。
    expect(boxIn(wrapper, 7, 4).classes()).toContain('is-disabled')
    await boxIn(wrapper, 7, 4).trigger('click')
    expect(modelOfDemo(wrapper, 'value11')).toEqual([1, 2, 3])
    // 移除不受 max 限制。
    await boxIn(wrapper, 7, 1).trigger('click')
    expect(modelOfDemo(wrapper, 'value11')).toEqual([2, 3])
  })

  it('选中/未选中颜色与自定义图标使用已解析主题值', async () => {
    const wrapper = mountPage()
    await flush()
    const light = resolveTheme('light')
    const checkedIcon = groupAt(wrapper, 8).findAllComponents(WdCheckbox)[0].findAllComponents(WdIcon)[0]
    expect(checkedIcon.props('color')).toBe(light['danger-main'])
    const uncheckedIcon = groupAt(wrapper, 9).findAllComponents(WdCheckbox)[1].findAllComponents(WdIcon)[0]
    expect(uncheckedIcon.props('color')).toBe(light['danger-main'])

    const customIcons = groupAt(wrapper, 10).findAllComponents(WdCheckbox)
    expect(customIcons[0].findAllComponents(WdIcon)[0].props('name')).toBe('star-fill')
    expect(customIcons[0].findAllComponents(WdIcon)[0].props('color')).toBe(light['danger-main'])
    expect(customIcons[1].findAllComponents(WdIcon)[0].props('name')).toBe('star')
    expect(customIcons[1].findAllComponents(WdIcon)[0].props('color')).toBe(light['text-placeholder'])
  })

  it('深色主题下 Demo 的颜色跟随主题重新解析', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: () => h(CheckboxPage) },
      global: pageGlobal
    })
    await flush()
    const dark = resolveTheme('dark')
    const checkedIcon = groupAt(wrapper, 8).findAllComponents(WdCheckbox)[0].findAllComponents(WdIcon)[0]
    expect(checkedIcon.props('color')).toBe(dark['danger-main'])
    expect(checkedIcon.props('color')).not.toBe(resolveTheme('light')['danger-main'])
  })
})

describe('Checkbox Demo 的 Cell 与 toggleAll 交互', () => {
  it('整行点击一次只切换一次；点击内部 checkbox 不会同时触发 Cell', async () => {
    const wrapper = mountPage()
    await flush()
    const cellGroup = wrapper.findComponent(WdCellGroup)
    const cells = cellGroup.findAllComponents(WdCell)
    expect(cells).toHaveLength(3)

    await cells[0].trigger('click')
    expect(modelOfDemo(wrapper, 'value14')).toEqual([])
    await cells[1].trigger('click')
    expect(modelOfDemo(wrapper, 'value14')).toEqual([2])

    // 点击 Cell 内部 checkbox：.stop 让一次点击只做一次操作（旧版无 stop 会与行点击互相抵消）。
    const cellBoxes = cellGroup.findAllComponents(WdCheckbox)
    await cellBoxes[0].trigger('click')
    expect(modelOfDemo(wrapper, 'value14')).toEqual([2, 1])
    await cellBoxes[0].trigger('click')
    expect(modelOfDemo(wrapper, 'value14')).toEqual([2])
  })

  it('五个 toggleAll 按钮按旧行为输出（含 disabled、按顺序、skipDisabled 保留）', async () => {
    const wrapper = mountPage()
    await flush()
    const toggleItem = wrapper.findAllComponents(DemoGroupItem).find((item) => item.props('title') === '全选切换')!
    const buttons = toggleItem.findAllComponents(WdButton)
    expect(buttons).toHaveLength(5)
    const byText = (label: string) => buttons.find((button) => button.text() === label)!
    const run = async (label: string) => {
      // Button 的根是 fragment，原生 button 才是真实点击载体。
      await byText(label).find('button').trigger('click')
      await flush(6)
      return modelOfDemo(wrapper, 'value15')
    }

    expect(await run('全选')).toEqual([1, 2, 3, 4])
    expect(await run('全不选')).toEqual([])
    // 无参反转包含 disabled 项（旧版不检查 disabled）。
    expect(await run('全部切换')).toEqual([1, 2, 3, 4])
    // skipDisabled 且禁用项原本选中：保留 3，其余反转。
    expect(await run('全部切换跳过禁用')).toEqual([3])
    expect(await run('全不选')).toEqual([])
    await boxIn(wrapper, 13, 2).trigger('click')
    expect(modelOfDemo(wrapper, 'value15')).toEqual([2])
    // 全部选中跳过禁用：禁用项 3 未被选中则不加入。
    expect(await run('全部选中跳过禁用')).toEqual([1, 2, 4])
  })

  it('toggleAll 不受 min / readonly 影响，且组实例 ref 可用', async () => {
    const wrapper = mountPage()
    await flush()
    const group = groupAt(wrapper, 13)
    const instance = group.vm as unknown as { toggleAll: (options?: unknown) => void }
    expect(typeof instance.toggleAll).toBe('function')
    instance.toggleAll({ checked: true, skipDisabled: true })
    await flush(6)
    expect(modelOfDemo(wrapper, 'value15')).toEqual([1, 2, 4])
  })
})

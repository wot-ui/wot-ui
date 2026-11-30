import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import WdRow from '../uni_modules/wot-ui-x/components/wd-row/wd-row.vue'
import WdCol from '../uni_modules/wot-ui-x/components/wd-col/wd-col.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import LayoutPage from '../pages/layout/index.uvue'
import { resolveTheme, type ConfigProviderThemeVars } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.restoreAllMocks()
})

type StyleHost = { element: Element }

/**
 * DOMWrapper.findAllComponents 在 @vue/test-utils 2.4.6 中声明返回 any；
 * 这里用局部结构类型只描述 Demo 用例实际读取的公开能力，避免 any 扩散。
 */
interface TestComponent extends StyleHost {
  props(name: string): unknown
  get(selector: string): StyleHost
  findAll(selector: string): StyleHost[]
  findAllComponents(selector: unknown): TestComponent[]
}

/** 读取 CSSOM 归一化后的内联样式值，避免十六进制颜色与 rgb() 的格式差异。 */
function css(target: StyleHost, property: string): string {
  return (target.element as HTMLElement).style.getPropertyValue(property)
}

/** 交给 CSSOM 归一化期望值，再与组件输出比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

function mountRow(children: unknown[] = [], props: Record<string, unknown> = {}) {
  return mount(WdRow, { props, slots: { default: () => children } })
}

/** 静默 console.error 并返回 spy，用于断言告警发生的时机。 */
function spyConsoleError() {
  return vi.spyOn(console, 'error').mockImplementation(() => {})
}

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

function mountPage(theme: 'light' | 'dark' = 'light', themeVars: ConfigProviderThemeVars = {}) {
  return mount(WdConfigProvider, {
    props: { theme, themeVars },
    slots: { default: () => h(LayoutPage) },
    global: pageGlobal
  })
}

describe('Row 布局契约（Vue/jsdom，不代表 Vapor 原生布局）', () => {
  it('默认渲染 flex 行容器：无 gutter/justify/align 内联样式，保留默认插槽', () => {
    expect(WdRow.props.gutter?.default).toBe(0)
    expect((WdRow.props.justify as { default: string }).default).toBe('start')
    expect((WdRow.props.align as { default: string }).default).toBe('top')

    const wrapper = mountRow([h('text', { class: 'row-content' }, '内容')])
    expect(wrapper.classes()).toContain('wd-row')
    expect(css(wrapper, 'margin-left')).toBe('')
    expect(css(wrapper, 'margin-right')).toBe('')
    expect(css(wrapper, 'justify-content')).toBe('')
    expect(css(wrapper, 'align-items')).toBe('')
    expect(wrapper.get('.row-content').text()).toBe('内容')
  })

  it('gutter 正数只输出左右负 margin；0 不输出，负值告警且不 clamp', () => {
    expect(css(mountRow([], { gutter: 20 }), 'margin-left')).toBe('-10px')
    expect(css(mountRow([], { gutter: 20 }), 'margin-right')).toBe('-10px')
    expect(css(mountRow([], { gutter: 15 }), 'margin-left')).toBe('-7.5px')
    expect(css(mountRow([], { gutter: 0 }), 'margin-left')).toBe('')

    const error = spyConsoleError()
    const negative = mountRow([], { gutter: -20 })
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0][0])).toContain('gutter must be greater than or equal to 0')
    expect(css(negative, 'margin-left')).toBe('')
    expect(css(negative, 'margin-right')).toBe('')
  })

  it('justify 六个枚举逐一映射，默认 start 不写内联 justify-content', () => {
    const cases: Array<[string, string | null]> = [
      ['start', null],
      ['center', 'center'],
      ['end', 'flex-end'],
      ['space-between', 'space-between'],
      ['space-around', 'space-around'],
      ['space-evenly', 'space-evenly']
    ]
    for (const [value, expected] of cases) {
      const wrapper = mountRow([], { justify: value })
      expect(css(wrapper, 'justify-content')).toBe(expected ?? '')
    }
  })

  it('align 默认 top 不写 align-items（保留旧 CSS 默认 stretch），middle/bottom 分别映射', () => {
    expect(css(mountRow([], { align: 'top' }), 'align-items')).toBe('')
    expect(css(mountRow([], { align: 'middle' }), 'align-items')).toBe('center')
    expect(css(mountRow([], { align: 'bottom' }), 'align-items')).toBe('flex-end')
  })

  it('customClass 追加到根节点，customStyle 与内部样式合并并覆盖同名属性', () => {
    const wrapper = mountRow([], {
      justify: 'center',
      customClass: 'custom-row',
      customStyle: 'justify-content:flex-end;align-items:flex-start;'
    })
    expect(wrapper.classes()).toContain('custom-row')
    // Vue 把字符串样式写入 CSSOM，同名属性以 customStyle 的末尾声明为准。
    expect(css(wrapper, 'justify-content')).toBe('flex-end')
    expect(css(wrapper, 'align-items')).toBe('flex-start')
  })
})

describe('Col 栅格契约（百分比内联样式，不是真实宽度布局）', () => {
  it('span 24/12/8/6 输出对应百分比，24 单独输出 100%', () => {
    const cases: Array<[number, string]> = [
      [24, '100%'],
      [12, '50%'],
      [8, '33.33333333333333%'],
      [6, '25%']
    ]
    for (const [span, expected] of cases) {
      expect(WdCol.props.span?.default).toBe(24)
      expect(css(mount(WdCol, { props: { span } }), 'width')).toBe(expected)
    }
  })

  it('span 为 0、负数或超过 24 时不裁剪、不补列宽；挂载不告警', () => {
    const error = spyConsoleError()
    for (const span of [0, -3, 25, 48]) {
      expect(css(mount(WdCol, { props: { span } }), 'width')).toBe('')
    }
    expect(error).not.toHaveBeenCalled()
  })

  it('offset 正数输出 margin-left 百分比，0/负数不输出，超 24 不裁剪', () => {
    expect(WdCol.props.offset?.default).toBe(0)
    expect(css(mount(WdCol, { props: { offset: 4 } }), 'margin-left')).toBe('16.666666666666664%')
    expect(css(mount(WdCol, { props: { offset: 12 } }), 'margin-left')).toBe('50%')
    expect(css(mount(WdCol, { props: { offset: 30 } }), 'margin-left')).toBe('125%')
    expect(css(mount(WdCol, { props: { offset: 0 } }), 'margin-left')).toBe('')
    expect(css(mount(WdCol, { props: { offset: -4 } }), 'margin-left')).toBe('')
  })

  it('负值告警来自非 immediate watch：挂载静默，变化后告警', async () => {
    const error = spyConsoleError()
    const wrapper = mount(WdCol, { props: { span: 12, offset: 0 } })
    expect(error).not.toHaveBeenCalled()

    await wrapper.setProps({ span: -1 })
    expect(error).toHaveBeenCalledTimes(1)
    expect(String(error.mock.calls[0][0])).toContain('span/offset must be greater than or equal to 0')

    await wrapper.setProps({ span: 12, offset: -2 })
    expect(error).toHaveBeenCalledTimes(2)
  })

  it('gutter 20 时子列左右 padding 10px 并保留 background-clip；gutter 0 不输出 padding', () => {
    const wrapper = mountRow([h(WdCol, { span: 12 }), h(WdCol, { span: 12 })], { gutter: 20 })
    for (const col of wrapper.findAllComponents(WdCol)) {
      expect(css(col, 'padding-left')).toBe('10px')
      expect(css(col, 'padding-right')).toBe('10px')
      expect(css(col, 'background-clip')).toBe('content-box')
      expect(css(col, 'width')).toBe('50%')
    }

    const noGutter = mountRow([h(WdCol, { span: 12 })])
    const col = noGutter.findComponent(WdCol)
    expect(css(col, 'padding-left')).toBe('')
    expect(css(col, 'background-clip')).toBe('')
    expect(css(col, 'width')).toBe('50%')
  })

  it('gutter 动态变化同时更新父负 margin 与子 padding', async () => {
    const wrapper = mountRow([h(WdCol, { span: 8 })], { gutter: 20 })
    const col = () => wrapper.findComponent(WdCol)
    expect(css(wrapper, 'margin-left')).toBe('-10px')
    expect(css(col(), 'padding-left')).toBe('10px')

    await wrapper.setProps({ gutter: 40 })
    expect(css(wrapper, 'margin-left')).toBe('-20px')
    expect(css(wrapper, 'margin-right')).toBe('-20px')
    expect(css(col(), 'padding-left')).toBe('20px')

    await wrapper.setProps({ gutter: 0 })
    expect(css(wrapper, 'margin-left')).toBe('')
    expect(css(col(), 'padding-left')).toBe('')
  })

  it('多组 Row 互不影响，嵌套时取最近 Row 的 gutter', () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          [
            h(WdRow, { gutter: 20 }, { default: () => [h(WdCol, { span: 12, id: 'outer-a' })] }),
            h(WdRow, { gutter: 40 }, { default: () => [h(WdCol, { span: 12, id: 'outer-b' })] })
          ]
      })
    )
    const siblings = wrapper.findAllComponents(WdCol)
    expect(css(siblings[0], 'padding-left')).toBe('10px')
    expect(css(siblings[1], 'padding-left')).toBe('20px')

    const nested = mountRow(
      [h(WdCol, { span: 12, id: 'direct' }), h(WdRow, { gutter: 40 }, { default: () => [h(WdCol, { span: 12, id: 'inner' })] })],
      { gutter: 20 }
    )
    const [direct, inner] = nested.findAllComponents(WdCol)
    expect(css(direct, 'padding-left')).toBe('10px')
    expect(css(inner, 'padding-left')).toBe('20px')
  })

  it('脱离 Row 的 Col 取 gutter 0，不报错也不写入 padding', () => {
    const error = spyConsoleError()
    const wrapper = mount(WdCol, { props: { span: 8 } })
    expect(css(wrapper, 'padding-left')).toBe('')
    expect(css(wrapper, 'background-clip')).toBe('')
    expect(css(wrapper, 'width')).toBe('33.33333333333333%')
    expect(error).not.toHaveBeenCalled()
  })

  it('customClass 追加到根节点，customStyle 末尾覆盖内部宽度', () => {
    const wrapper = mount(WdCol, { props: { span: 12, customClass: 'custom-col', customStyle: 'width:10px;padding-top:2px;' } })
    expect(wrapper.classes()).toContain('custom-col')
    expect(css(wrapper, 'width')).toBe('10px')
    expect(css(wrapper, 'padding-top')).toBe('2px')
  })
})

describe('正式 Layout Demo 对照', () => {
  it('保留旧版“布局能力”分组与五个子项顺序', () => {
    const wrapper = mountPage()
    expect(wrapper.find('.demo-group__title').text()).toBe('布局能力')
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基础用法',
      '分栏偏移',
      '分栏间隔',
      'Justify 对齐',
      'Align 对齐'
    ])
    expect(wrapper.findAllComponents(WdRow)).toHaveLength(13)
    expect(wrapper.findAllComponents(WdCol)).toHaveLength(35)
    expect(wrapper.findAll('.page-layout__cell')).toHaveLength(35)
  })

  it('基础用法逐行输出 24/12/8/6 栅格与 span 文案，强弱背景交替', () => {
    const wrapper = mountPage()
    const items = wrapper.findAll('.demo-group-item')
    const rows: TestComponent[] = items[0].findAllComponents(WdRow)
    expect(rows.map((row) => row.findAllComponents(WdCol).length)).toEqual([1, 2, 3, 4])

    const expectedSpans = [24, 12, 12, 8, 8, 8, 6, 6, 6, 6]
    expect(rows.flatMap((row) => row.findAllComponents(WdCol).map((col) => col.props('span')))).toEqual(expectedSpans)

    const texts = items[0].findAll('.page-layout__cell-text').map((text) => text.text())
    expect(texts).toEqual(['span: 24', 'span: 12', 'span: 12', 'span: 8', 'span: 8', 'span: 8', 'span: 6', 'span: 6', 'span: 6', 'span: 6'])

    const cells = items[0].findAll('.page-layout__cell')
    expect(css(cells[0], 'width')).toBe('')
    expect(cells[0].element.parentElement).toBe(rows[0].get('.wd-col').element)
    expect(css(rows[0].get('.wd-col'), 'width')).toBe('100%')
    expect(css(rows[1].get('.wd-col'), 'width')).toBe('50%')
    expect(css(rows[2].get('.wd-col'), 'width')).toBe('33.33333333333333%')
    expect(css(rows[3].get('.wd-col'), 'width')).toBe('25%')
  })

  it('分栏偏移保留 span/offset 文案与 16.67% 左偏移', () => {
    const wrapper = mountPage()
    const item = wrapper.findAll('.demo-group-item')[1]
    const cols: TestComponent[] = item.findAllComponents(WdCol)
    expect(cols.map((col) => [col.props('span'), col.props('offset')])).toEqual([
      [4, 0],
      [8, 4],
      [8, 4],
      [8, 4]
    ])
    expect(css(cols[0], 'width')).toBe('16.666666666666664%')
    expect(css(cols[1], 'margin-left')).toBe('16.666666666666664%')
    expect(css(cols[1], 'width')).toBe('33.33333333333333%')
    expect(item.findAll('.page-layout__cell-text').map((text) => text.text())).toEqual([
      'span: 4',
      'span: 8 offset: 4',
      'span: 8 offset: 4',
      'span: 8 offset: 4'
    ])
  })

  it('分栏间隔使用 gutter=20，父负 margin 与子 padding 同时存在', () => {
    const wrapper = mountPage()
    const item = wrapper.findAll('.demo-group-item')[2]
    const row = item.findComponent(WdRow)
    expect(row.props('gutter')).toBe(20)
    expect(css(row, 'margin-left')).toBe('-10px')
    expect(css(row, 'margin-right')).toBe('-10px')
    for (const col of row.findAllComponents(WdCol)) {
      expect(css(col, 'width')).toBe('33.33333333333333%')
      expect(css(col, 'padding-left')).toBe('10px')
      expect(css(col, 'padding-right')).toBe('10px')
      expect(css(col, 'background-clip')).toBe('content-box')
    }
  })

  it('Justify 对齐四行分别输出 center/end/between/around', () => {
    const wrapper = mountPage()
    const item = wrapper.findAll('.demo-group-item')[3]
    const rows: TestComponent[] = item.findAllComponents(WdRow)
    expect(rows.map((row) => row.props('justify'))).toEqual(['center', 'end', 'space-between', 'space-around'])
    expect(rows.map((row) => css(row, 'justify-content'))).toEqual(['center', 'flex-end', 'space-between', 'space-around'])
    expect(rows.map((row) => row.findAllComponents(WdCol).length)).toEqual([3, 3, 3, 3])
    expect(item.findAll('.page-layout__cell-text').map((text) => text.text())).toEqual([
      'center',
      'center',
      'center',
      'end',
      'end',
      'end',
      'between',
      'between',
      'between',
      'around',
      'around',
      'around'
    ])
  })

  it('Align 对齐保留 60/30/50px 三档高度、middle/bottom 与默认交叉轴差异', () => {
    const wrapper = mountPage()
    const item = wrapper.findAll('.demo-group-item')[4]
    const rows: TestComponent[] = item.findAllComponents(WdRow)
    expect(rows.map((row) => row.props('align'))).toEqual(['middle', 'bottom'])
    expect(rows.map((row) => css(row, 'align-items'))).toEqual(['center', 'flex-end'])

    const heights = ['60px', '30px', '50px']
    for (const row of rows) {
      const cells = row.findAll('.page-layout__cell')
      expect(cells.map((cell) => css(cell, 'min-height'))).toEqual(heights)
      expect(row.findAll('.page-layout__cell-text').map((text) => css(text, 'line-height'))).toEqual(heights)
    }
    expect(item.findAll('.page-layout__cell-text').map((text) => text.text())).toEqual(['middle', 'middle', 'middle', 'bottom', 'bottom', 'bottom'])
  })
})

describe('Demo 令牌消费（最近 Provider、浅色/暗色/局部覆盖）', () => {
  it('浅色默认 Provider 解析为具体令牌值', () => {
    const tokens = resolveTheme('light')
    const wrapper = mountPage('light')
    const cells = wrapper.findAll('.page-layout__cell')
    const texts = wrapper.findAll('.page-layout__cell-text')

    expect(css(cells[0], 'background-color')).toBe(normalize('background-color', tokens['primary-6']))
    expect(css(cells[1], 'background-color')).toBe(normalize('background-color', tokens['filled-strong']))
    expect(css(cells[2], 'background-color')).toBe(normalize('background-color', tokens['filled-content']))
    expect(css(cells[0], 'margin-bottom')).toBe(tokens['spacing-main'])
    expect(css(cells[0], 'border-radius')).toBe(tokens['radius-main'])
    expect(css(texts[0], 'color')).toBe(normalize('color', tokens['text-white']))
    expect(css(texts[1], 'color')).toBe(normalize('color', tokens['text-secondary']))
    expect(css(texts[0], 'font-size')).toBe(tokens['typography-label-size-main'])
    expect(css(texts[0], 'line-height')).toBe('30px')
  })

  it('暗色主题切换后颜色重新解析，尺寸保持不变', () => {
    const light = resolveTheme('light')
    const dark = resolveTheme('dark')
    const wrapper = mountPage('dark')
    const cells = wrapper.findAll('.page-layout__cell')
    const texts = wrapper.findAll('.page-layout__cell-text')

    expect(css(cells[0], 'background-color')).toBe(normalize('background-color', dark['primary-6']))
    expect(css(cells[0], 'background-color')).not.toBe(normalize('background-color', light['primary-6']))
    expect(css(cells[0], 'margin-bottom')).toBe(dark['spacing-main'])
    expect(css(texts[1], 'color')).toBe(normalize('color', dark['text-secondary']))
  })

  it('局部 Provider 覆盖实时生效，且只影响被覆盖的令牌', async () => {
    const wrapper = mountPage('light', { primary6: '#123456', spacingMain: '14px', radiusMain: '6px', filledContent: '#EEEEEE' })
    const cells = () => wrapper.findAll('.page-layout__cell')
    const texts = () => wrapper.findAll('.page-layout__cell-text')

    expect(css(cells()[0], 'background-color')).toBe(normalize('background-color', '#123456'))
    expect(css(cells()[0], 'margin-bottom')).toBe('14px')
    expect(css(cells()[0], 'border-radius')).toBe('6px')
    expect(css(cells()[2], 'background-color')).toBe(normalize('background-color', '#EEEEEE'))
    expect(css(texts()[1], 'color')).toBe(normalize('color', resolveTheme('light')['text-secondary']))

    await wrapper.setProps({ themeVars: { primary6: '#abcdef', spacingMain: '18px' } })
    expect(css(cells()[0], 'background-color')).toBe(normalize('background-color', '#abcdef'))
    expect(css(cells()[0], 'margin-bottom')).toBe('18px')
    expect(css(cells()[0], 'border-radius')).toBe(resolveTheme('light')['radius-main'])
    expect(css(cells()[2], 'background-color')).toBe(normalize('background-color', resolveTheme('light')['filled-content']))
  })
})

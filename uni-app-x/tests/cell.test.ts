import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import { readElementOrder } from '../uni_modules/wot-ui-x/components/wd-cell-group/order'
import { readVNodeOrder } from '../uni_modules/wot-ui-x/components/wd-cell-group/order-vnode'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import type { ComponentInternalInstance } from 'vue'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { compile } from 'sass'

// 生成的准入开关可替换：空集合代表「SCSS 未准入，逻辑层输出具体主题值」。
const themeEnabled = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: themeEnabled }))

enableAutoUnmount(afterEach)
afterEach(() => {
  themeEnabled.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** 没有平台准入条目时，SCSS 仍会为每个落点编译静态默认值。 */
function cellScss(): string {
  const candidates = [
    resolve(process.cwd(), 'uni-app-x/uni_modules/wot-ui-x/components/wd-cell/index.scss'),
    resolve(process.cwd(), 'uni_modules/wot-ui-x/components/wd-cell/index.scss')
  ]
  const file = candidates.find((candidate) => existsSync(candidate))
  if (!file) throw new Error('找不到 wd-cell/index.scss：' + process.cwd())
  return compile(file, { logger: { warn() {}, debug() {} } }).css
}
function rule(css: string, selector: string): string {
  const start = css.indexOf(selector + ' {')
  if (start < 0) return ''
  return css.slice(start, css.indexOf('}', start) + 1)
}

const tokens = resolveTheme()
const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

function mountGroup(props: Record<string, unknown>, children: () => unknown) {
  return mount(WdCellGroup, { props, slots: { default: children } })
}

function borders(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-cell').map((cell) => cell.find('.wd-cell__border').exists())
}

describe('Cell 展示、占位与插槽优先级', () => {
  it('默认渲染标题与内容，普通单元格不触发 click', async () => {
    const wrapper = mount(WdCell, { props: { title: '标题文字', value: '内容' } })
    expect(wrapper.text()).toContain('标题文字')
    expect(wrapper.text()).toContain('内容')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
  })

  it('value 为空才显示 placeholder；数字 0 和字符串 0 都不回退占位符', async () => {
    const wrapper = mount(WdCell, { props: { title: '用户名', placeholder: '请输入用户名', value: '' } })
    expect(wrapper.text()).toContain('请输入用户名')
    await wrapper.setProps({ value: 0 })
    expect(wrapper.text()).toContain('0')
    expect(wrapper.text()).not.toContain('请输入用户名')
    await wrapper.setProps({ value: '0' })
    expect(wrapper.text()).toContain('0')
    await wrapper.setProps({ value: '', placeholder: '请输入内容' })
    expect(wrapper.text()).toContain('请输入内容')
  })

  it('默认插槽优先于 value / placeholder，且不再显示占位符', () => {
    const wrapper = mount(WdCell, {
      props: { title: '标题', value: '', placeholder: '请输入' },
      slots: { default: () => h('text', '自定义内容') }
    })
    expect(wrapper.text()).toContain('自定义内容')
    expect(wrapper.text()).not.toContain('请输入')
  })

  it('prefix / suffix 插槽分别优先于 prefixIcon / suffixIcon', () => {
    const wrapper = mount(WdCell, {
      props: { title: '标题', prefixIcon: 'settings', suffixIcon: 'arrow-right' },
      slots: { prefix: () => h('text', '前缀'), suffix: () => h('text', '后缀') }
    })
    expect(wrapper.text()).toContain('前缀')
    expect(wrapper.text()).toContain('后缀')
    expect(wrapper.find('.wd-cell__prefix').exists()).toBe(false)
    expect(wrapper.find('.wd-cell__suffix').exists()).toBe(false)
  })

  it('title / label 插槽受 useTitleSlot / useLabelSlot 控制，关闭后回退 props', async () => {
    const wrapper = mount(WdCell, {
      props: { title: '属性标题', label: '属性描述' },
      slots: { title: () => h('text', '插槽标题'), label: () => h('text', '插槽描述') }
    })
    expect(wrapper.text()).toContain('插槽标题')
    expect(wrapper.text()).toContain('插槽描述')
    await wrapper.setProps({ useTitleSlot: false, useLabelSlot: false })
    expect(wrapper.text()).toContain('属性标题')
    expect(wrapper.text()).toContain('属性描述')
    expect(wrapper.text()).not.toContain('插槽标题')
    expect(wrapper.text()).not.toContain('插槽描述')
  })

  it('isLink 时箭头替代 suffix 插槽，未开启 isLink 时 suffix 插槽优先', () => {
    const slotted = mount(WdCell, {
      props: { title: '标题' },
      slots: { suffix: () => h('text', '后缀') }
    })
    expect(slotted.text()).toContain('后缀')

    const link = mount(WdCell, {
      props: { title: '标题', isLink: true },
      slots: { suffix: () => h('text', '后缀') }
    })
    expect(link.text()).not.toContain('后缀')
    expect(link.find('.wd-cell__arrow').exists()).toBe(true)
  })

  it('必填星号按位置、隐藏开关和 layout 生效', () => {
    const start = mount(WdCell, { props: { title: '标题', required: true } })
    expect(start.find('.wd-cell__required--left').exists()).toBe(true)
    const end = mount(WdCell, { props: { title: '标题', required: true, asteriskPosition: 'end' } })
    expect(end.find('.wd-cell__required--left').exists()).toBe(false)
    expect(end.findAll('.wd-cell__required')).toHaveLength(1)
    const hidden = mount(WdCell, { props: { title: '标题', required: true, hideAsterisk: true } })
    expect(hidden.find('.wd-cell__required').exists()).toBe(false)
  })
})

describe('Cell 点击与导航契约', () => {
  it('clickable / isLink 触发 click，且只在 isLink + to 时跳转', async () => {
    const navigateTo = vi.fn()
    const redirectTo = vi.fn()
    vi.stubGlobal('uni', { navigateTo, redirectTo })

    const wrapper = mount(WdCell, { props: { title: '标题', to: '/pages/index/index' } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeUndefined()
    expect(navigateTo).not.toHaveBeenCalled()

    await wrapper.setProps({ clickable: true })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(navigateTo).not.toHaveBeenCalled()

    await wrapper.setProps({ isLink: true })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(2)
    expect(navigateTo).toHaveBeenCalledTimes(1)
    expect(navigateTo).toHaveBeenLastCalledWith({ url: '/pages/index/index' })

    await wrapper.setProps({ replace: true })
    await wrapper.trigger('click')
    expect(redirectTo).toHaveBeenCalledTimes(1)
    expect(redirectTo).toHaveBeenLastCalledWith({ url: '/pages/index/index' })
  })

  it('isLink 没有 to 时不跳转，但仍触发 click', async () => {
    const navigateTo = vi.fn()
    vi.stubGlobal('uni', { navigateTo })
    const wrapper = mount(WdCell, { props: { title: '标题', isLink: true } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(navigateTo).not.toHaveBeenCalled()
  })
})

describe('CellGroup 配置继承与局部覆盖', () => {
  it('组 border 只为首项之外绘制分隔线，显式 border 优先', async () => {
    const wrapper = mountGroup({ border: true }, () => [
      h(WdCell, { key: 'a', title: 'A' }),
      h(WdCell, { key: 'b', title: 'B' }),
      h(WdCell, { key: 'c', title: 'C', border: false })
    ])
    await flush()
    expect(borders(wrapper)).toEqual([false, true, false])
  })

  it('组 border 关闭时，单元格显式 border=true 仍绘制', async () => {
    const wrapper = mountGroup({}, () => [h(WdCell, { key: 'a', title: 'A', border: true }), h(WdCell, { key: 'b', title: 'B' })])
    await flush()
    expect(borders(wrapper)).toEqual([true, false])
  })

  it('center / size / titleWidth / layout / valueAlign 从组继承，显式 false/0 覆盖', async () => {
    const wrapper = mountGroup({ center: true, size: 'large', titleWidth: 100, valueAlign: 'left' }, () => [
      h(WdCell, { key: 'a', title: 'A' }),
      // @ts-expect-error 验证运行时空字符串覆盖；公开 CellSize 只允许 large。
      h(WdCell, { key: 'b', title: 'B', center: false, valueAlign: 'center', titleWidth: 0, size: '' })
    ])
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    const firstWrapper = cells[0].find('.wd-cell__wrapper')
    const secondWrapper = cells[1].find('.wd-cell__wrapper')
    expect((firstWrapper.element as HTMLElement).style.alignItems).toBe('center')
    expect((firstWrapper.element as HTMLElement).style.flexDirection).toBe('row')
    expect((cells[0].element as HTMLElement).style.padding).toBe(tokens['cell-padding-large'])
    expect((cells[0].find('.wd-cell__left').element as HTMLElement).style.minWidth).toBe('100px')
    expect((cells[0].find('.wd-cell__right').element as HTMLElement).style.marginTop).toBe('')
    expect((cells[0].find('.wd-cell__value').element as HTMLElement).style.textAlign).toBe('left')

    expect((secondWrapper.element as HTMLElement).style.alignItems).toBe('flex-start')
    expect((secondWrapper.element as HTMLElement).style.flexDirection).toBe('row')
    expect((cells[1].element as HTMLElement).style.padding).toBe(tokens['cell-padding'])
    expect((cells[1].find('.wd-cell__left').element as HTMLElement).style.minWidth).toBe('0px')
    expect((cells[1].find('.wd-cell__right').element as HTMLElement).style.marginTop).toBe('')
    expect((cells[1].find('.wd-cell__value').element as HTMLElement).style.textAlign).toBe('center')
  })

  it('layout=vertical 从组继承并让右侧内容顶部留白，显式 horizontal 覆盖', async () => {
    const wrapper = mountGroup({ layout: 'vertical' }, () => [
      h(WdCell, { key: 'a', title: 'A' }),
      h(WdCell, { key: 'b', title: 'B', layout: 'horizontal' })
    ])
    await flush()
    const cells = wrapper.findAll('.wd-cell')
    expect((cells[0].find('.wd-cell__wrapper').element as HTMLElement).style.flexDirection).toBe('column')
    expect((cells[0].find('.wd-cell__right').element as HTMLElement).style.marginTop).toBe(tokens['cell-vertical-padding-top'])
    expect((cells[0].find('.wd-cell__value').element as HTMLElement).style.textAlign).toBe('left')
    expect((cells[1].find('.wd-cell__wrapper').element as HTMLElement).style.flexDirection).toBe('row')
    expect((cells[1].find('.wd-cell__right').element as HTMLElement).style.marginTop).toBe('')
  })

  it('嵌套 CellGroup 各自解析首项，外层 border 不越过内层边界', async () => {
    const wrapper = mountGroup({ border: true }, () => [
      h(WdCell, { key: 'outer', title: '外层' }),
      h(
        WdCellGroup,
        { key: 'inner', border: true },
        {
          default: () => [h(WdCell, { key: 'i1', title: '内层1' }), h(WdCell, { key: 'i2', title: '内层2' })]
        }
      )
    ])
    await flush()
    expect(borders(wrapper)).toEqual([false, false, true])
  })
})

describe('CellGroup 动态首项', () => {
  function mountDynamic(ids: string[]) {
    const items = ref(ids.map((id) => ({ id })))
    const wrapper = mount({
      setup() {
        return () => h(WdCellGroup, { border: true }, { default: () => items.value.map((item) => h(WdCell, { key: item.id, title: item.id })) })
      }
    })
    return { wrapper, items }
  }

  it('删除首项后新的首项不画线，后续项保持分隔线', async () => {
    const { wrapper, items } = mountDynamic(['a', 'b', 'c'])
    await flush()
    expect(borders(wrapper)).toEqual([false, true, true])
    items.value.splice(0, 1)
    await flush()
    expect(wrapper.findAll('.wd-cell')[0].text()).toContain('b')
    expect(borders(wrapper)).toEqual([false, true])
  })

  it('在末尾追加单元格时新项画线', async () => {
    const { wrapper, items } = mountDynamic(['a', 'b'])
    await flush()
    expect(borders(wrapper)).toEqual([false, true])
    items.value.push({ id: 'c' })
    await flush()
    expect(borders(wrapper)).toEqual([false, true, true])
  })

  it('在首项前插入时，Web/App 按渲染顺序更新；微信保持注册顺序并记录差异', async () => {
    const { wrapper, items } = mountDynamic(['a', 'b'])
    await flush()
    expect(borders(wrapper)).toEqual([false, true])
    items.value.unshift({ id: 'z' })
    await flush()
    const titles = wrapper.findAll('.wd-cell').map((cell) => cell.text())
    expect(titles).toHaveLength(3)
    // DOM/渲染顺序在两种策略下都是 z、a、b；差异体现在首项判定。
    expect(titles[0]).toContain('z')
    expect(titles[1]).toContain('a')
    expect(titles[2]).toContain('b')
    if (platform === 'mp-weixin') {
      // 微信沿用注册顺序基线：a 仍是首项（无分隔线），后注册的 z 画线。
      expect(borders(wrapper)).toEqual([true, false, true])
    } else {
      expect(borders(wrapper)).toEqual([false, true, true])
    }
  })
})

describe('顺序读取器', () => {
  it('readElementOrder 深度优先读取元素 id', () => {
    const tree = {
      id: 'root',
      children: [
        { id: 'a', children: [] },
        { id: '', children: [{ id: 'b', children: [] }] }
      ]
    }
    expect(readElementOrder(tree)).toEqual(['root', 'a', 'b'])
  })

  it('readElementOrder 跳过缺失的子节点并保留其余节点顺序', () => {
    const children = { 0: { id: 'a', children: [] }, 2: { id: 'b', children: [] }, length: 3 }
    expect(readElementOrder({ id: 'root', children })).toEqual(['root', 'a', 'b'])
  })

  it('readVNodeOrder 穿过包装组件并只读取已渲染子树', () => {
    const leaf = (id: string) => ({ __v_isVNode: true, props: { id }, children: [] })
    const wrapper = (children: unknown[]) => ({ __v_isVNode: true, props: {}, component: { subTree: { __v_isVNode: true, props: {}, children } } })
    const fake = {
      subTree: { __v_isVNode: true, props: {}, children: [leaf('a'), wrapper([leaf('b')])] }
    } as unknown as ComponentInternalInstance
    expect(readVNodeOrder(fake)).toEqual(['a', 'b'])
  })

  it('顺序来源不可用时返回 null，交由注册顺序兜底', () => {
    expect(readElementOrder(null)).toBeNull()
    expect(readVNodeOrder(null)).toBeNull()
    expect(readVNodeOrder({} as ComponentInternalInstance)).toBeNull()
    expect(readElementOrder({ id: 'root', children: [] })).toEqual(['root'])
  })
})

describe('Cell 纵向布局右侧（旧版 flex:none 语义）', () => {
  it('SCSS 修饰类恢复 flex:0 0 auto，并保留 margin-top 令牌落点', () => {
    const css = cellScss()
    // 基础规则仍让右侧参与横向分配。
    expect(rule(css, '.wd-cell__right')).toContain('flex: 1;')
    const vertical = rule(css, '.wd-cell__right--vertical')
    expect(vertical).toContain('flex: 0 0 auto;')
    expect(vertical).toContain('margin-top: 16px;')
    // 修饰类必须在基础规则之后，才能覆盖 flex:1。
    expect(css.indexOf('.wd-cell__right--vertical')).toBeGreaterThan(css.indexOf('.wd-cell__right {'))
  })

  it('纵向渲染挂修饰类并由令牌输出间距，横向不挂类也不输出间距', () => {
    const vertical = mount(WdCell, { props: { title: 'Title', value: 'Value', label: 'Label', layout: 'vertical', prefixIcon: 'add' } })
    const right = vertical.get<HTMLElement>('.wd-cell__right')
    expect(vertical.classes()).toContain('wd-cell')
    expect(right.classes()).toContain('wd-cell__right')
    expect(right.classes()).toContain('wd-cell__right--vertical')
    // flex 已由 SCSS 基础/修饰类承担，逻辑层不再重复内联。
    expect(right.element.style.getPropertyValue('flex')).toBe('')
    expect(right.element.style.marginTop).toBe(tokens['cell-vertical-padding-top'])

    const horizontal = mount(WdCell, { props: { title: 'Title', value: 'Value', layout: 'horizontal' } })
    const horizontalRight = horizontal.get<HTMLElement>('.wd-cell__right')
    expect(horizontalRight.classes()).not.toContain('wd-cell__right--vertical')
    expect(horizontalRight.element.style.marginTop).toBe('')
  })

  it('准入后间距内联退出，修饰类与 SCSS 值接管', () => {
    themeEnabled.add('cell.root|cell-vertical-padding-top|margin-top|.wd-cell__right--vertical')
    const wrapper = mount(WdCell, { props: { title: 'Title', value: 'Value', layout: 'vertical' } })
    const right = wrapper.get<HTMLElement>('.wd-cell__right')
    expect(right.classes()).toContain('wd-cell__right--vertical')
    expect(right.element.style.marginTop).toBe('')
    expect(rule(cellScss(), '.wd-cell__right--vertical')).toContain('flex: 0 0 auto;')
  })

  it('显式 customStyle 仍最后追加在根节点', () => {
    const wrapper = mount(WdCell, { props: { title: 'Title', value: 'Value', layout: 'vertical', customStyle: 'margin-bottom: 4px;' } })
    expect(wrapper.element.style.marginBottom).toBe('4px')
    expect(wrapper.get<HTMLElement>('.wd-cell__right').element.style.marginTop).toBe(tokens['cell-vertical-padding-top'])
  })
})

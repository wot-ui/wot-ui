import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SkeletonPage from '../pages/skeleton/index.uvue'
import WdGrid from '../uni_modules/wot-ui-x/components/wd-grid/wd-grid.vue'
import WdGridItem from '../uni_modules/wot-ui-x/components/wd-grid-item/wd-grid-item.vue'
import WdSkeleton from '../uni_modules/wot-ui-x/components/wd-skeleton/wd-skeleton.vue'
import WdSwitch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import type { SkeletonRowCol } from '../uni_modules/wot-ui-x/components/wd-skeleton/types'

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

function mountPage() {
  return mount(SkeletonPage, { global: pageGlobal })
}

function css(target: { element: Element }, property: string): string {
  return (target.element as HTMLElement).style.getPropertyValue(property)
}

/** 与旧 uni-app/src/subPages/skeleton/Index.vue 的数据逐项一致。 */
const expectedGrid: SkeletonRowCol[] = [
  [
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' },
    { width: '48px', height: '48px' }
  ],
  [
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' },
    { width: '48px', height: '16px' }
  ]
]

const expectedImageGroup: SkeletonRowCol[] = [{ height: '171px' }, 1, { width: '107px' }, [{ width: '93px' }, { width: '32px', marginLeft: '41px' }]]

describe('Skeleton 正式 Demo 对照（jsdom 仅验证页面数据、结构与样式串，不代表原生渲染）', () => {
  it('保留旧版三个分组与十个示例顺序，主题顺序为头像/图片/文本/段落', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(['组件类型', '组件样式', '特殊样式'])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '头像骨架屏',
      '图片骨架屏',
      '文本骨架屏',
      '段落骨架屏',
      '宫格骨架屏',
      '单元格骨架屏',
      '图片组合骨架屏',
      '渐变加载动画',
      '闪烁加载动画',
      '插槽内容'
    ])

    const skeletons = wrapper.findAllComponents(WdSkeleton)
    expect(skeletons).toHaveLength(15)
    expect(skeletons.slice(0, 4).map((item) => item.props('theme'))).toEqual(['avatar', 'image', 'text', 'paragraph'])
  })

  it('宫格保留 2 行 × 5 列 48px/16px 数据，末行末列间距按索引归零', () => {
    const wrapper = mountPage()
    const skeleton = wrapper.findAllComponents(WdSkeleton)[4]
    expect(skeleton.props('rowCol')).toEqual(expectedGrid)

    const rows = skeleton.findAll('.wd-skeleton__row')
    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.findAll('.wd-skeleton__col').length)).toEqual([5, 5])
    expect(rows[0].findAll('.wd-skeleton__col').map((col) => css(col, 'width'))).toEqual(['48px', '48px', '48px', '48px', '48px'])
    expect(rows[0].findAll('.wd-skeleton__col').map((col) => css(col, 'height'))).toEqual(['48px', '48px', '48px', '48px', '48px'])
    expect(rows[1].findAll('.wd-skeleton__col').map((col) => css(col, 'height'))).toEqual(['16px', '16px', '16px', '16px', '16px'])
    // 第一行有下边距（spacing-loose=12px），最后一行归零。
    expect(css(rows[0], 'margin-bottom')).toBe('12px')
    expect(css(rows[1], 'margin-bottom')).toBe('0px')
    for (const row of rows) expect(row.findAll('.wd-skeleton__col').at(-1)?.classes()).toContain('wd-skeleton__col--last')
  })

  it('单元格骨架保留圆形/矩形 48px 与右侧两行文本的 50%/100%、12px 左距', () => {
    const wrapper = mountPage()
    const skeletons = wrapper.findAllComponents(WdSkeleton)
    const circle = skeletons[5]
    const rect = skeletons[7]
    expect(circle.props('rowCol')).toEqual([{ size: '48px', type: 'circle' }])
    expect(rect.props('rowCol')).toEqual([{ size: '48px', type: 'rect' }])

    for (const item of [skeletons[6], skeletons[8]]) {
      expect(item.props('rowCol')).toEqual([{ width: '50%' }, { width: '100%' }])
      expect(item.props('customStyle')).toEqual({ width: '0px', flex: 1, marginLeft: '12px' })
      expect(css(item, 'width')).toBe('0px')
      expect(css(item, 'flex-grow')).toBe('1')
      expect(css(item, 'margin-left')).toBe('12px')
      expect(item.findAll('.wd-skeleton__row')).toHaveLength(2)
    }

    expect(css(circle, 'width')).toBe('48px')
    expect(css(circle, 'flex-shrink')).toBe('0')
    expect(css(rect, 'width')).toBe('48px')
    const circleCol = circle.get('.wd-skeleton__col')
    expect(circleCol.classes()).toContain('wd-skeleton--type-circle')
    expect(css(circleCol, 'width')).toBe('48px')
    expect(css(circleCol, 'height')).toBe('48px')
    const rectCol = rect.get('.wd-skeleton__col')
    expect(rectCol.classes()).toContain('wd-skeleton--type-rect')
    expect(css(rectCol, 'width')).toBe('48px')
    expect(css(rectCol, 'height')).toBe('48px')
  })

  it('图片组合保留 171px 主块、107px 图与 93px+32px/41px 左距，第二组仅上边距 20px', () => {
    const wrapper = mountPage()
    const skeletons = wrapper.findAllComponents(WdSkeleton)
    const first = skeletons[9]
    const second = skeletons[10]
    expect(first.props('rowCol')).toEqual(expectedImageGroup)
    expect(second.props('rowCol')).toEqual(expectedImageGroup)
    expect(second.props('customStyle')).toEqual({ marginTop: '20px' })
    expect(css(second, 'margin-top')).toBe('20px')

    const rows = first.findAll('.wd-skeleton__row')
    expect(rows).toHaveLength(4)
    expect(rows.map((row) => row.findAll('.wd-skeleton__col').length)).toEqual([1, 1, 1, 2])
    expect(css(rows[0].get('.wd-skeleton__col'), 'height')).toBe('171px')
    expect(css(rows[1].get('.wd-skeleton__col'), 'height')).toBe('16px')
    expect(css(rows[2].get('.wd-skeleton__col'), 'width')).toBe('107px')
    const tailCols = rows[3].findAll('.wd-skeleton__col')
    expect(tailCols.map((col) => css(col, 'width'))).toEqual(['93px', '32px'])
    expect(css(tailCols[1], 'margin-left')).toBe('41px')
  })

  it('渐变/闪烁示例使用真实动画节点，circle 不带动画', () => {
    const wrapper = mountPage()
    const skeletons = wrapper.findAllComponents(WdSkeleton)
    const gradient = skeletons[11]
    const circle = skeletons[12]
    const flashed = skeletons[13]

    expect(gradient.props('animation')).toBe('gradient')
    expect(gradient.props('theme')).toBe('paragraph')
    expect(gradient.findAll('.wd-skeleton__gradient')).toHaveLength(4)
    expect(gradient.findAll('.wd-skeleton__flashed')).toHaveLength(0)

    expect(circle.props('animation')).toBe('')
    expect(circle.findAll('.wd-skeleton__gradient')).toHaveLength(0)
    expect(circle.findAll('.wd-skeleton__flashed')).toHaveLength(0)

    expect(flashed.props('animation')).toBe('flashed')
    expect(flashed.props('theme')).toBe('paragraph')
    expect(flashed.findAll('.wd-skeleton__flashed')).toHaveLength(4)
    expect(flashed.findAll('.wd-skeleton__gradient')).toHaveLength(0)
    expect(flashed.findAll('.wd-skeleton--animation-flashed').length).toBeGreaterThan(0)
  })

  it('插槽布尔切换：初始开关打开且 loading=true 显示骨架，点击真实 Switch 后显示 Grid，再次点击恢复', async () => {
    const wrapper = mountPage()
    const slotSkeleton = wrapper.findAllComponents(WdSkeleton)[14]
    expect(slotSkeleton.props('rowCol')).toEqual(expectedGrid)
    expect(slotSkeleton.props('loading')).toBe(true)
    expect(wrapper.findComponent(WdGrid).exists()).toBe(false)
    expect(slotSkeleton.find('.wd-skeleton__content').exists()).toBe(true)
    expect(slotSkeleton.find('.wd-skeleton__slot').exists()).toBe(false)

    const switches = wrapper.findAllComponents(WdSwitch)
    expect(switches).toHaveLength(1)
    const toggle = switches[0]
    expect(toggle.props('modelValue')).toBe(true)
    expect(toggle.get('.wd-switch').classes()).toContain('is-active')
    // 先点击视觉层，确认没有额外原生按钮承接同一次切换。
    await toggle.get('.wd-switch').trigger('click')
    await nextTick()

    expect(toggle.props('modelValue')).toBe(false)
    expect(toggle.get('.wd-switch').classes()).toContain('is-inactive')
    expect(wrapper.findComponent(WdGrid).exists()).toBe(true)
    expect(wrapper.findAllComponents(WdGridItem)).toHaveLength(5)
    expect(slotSkeleton.find('.wd-skeleton__content').exists()).toBe(false)
    expect(slotSkeleton.find('.wd-skeleton__slot').exists()).toBe(true)

    await toggle.get('.wd-switch').trigger('click')
    await nextTick()
    expect(toggle.props('modelValue')).toBe(true)
    expect(wrapper.findComponent(WdGrid).exists()).toBe(false)
    expect(slotSkeleton.find('.wd-skeleton__content').exists()).toBe(true)
    expect(slotSkeleton.find('.wd-skeleton__slot').exists()).toBe(false)
  })

  it('Demo 全部列样式无 NaN/Infinity/undefined/空声明，尺寸均为合法 px 或百分比', () => {
    const wrapper = mountPage()
    const cols = wrapper.findAll('.wd-skeleton__col')
    expect(cols.length).toBeGreaterThan(30)

    for (const col of cols) {
      const style = col.attributes('style') || ''
      expect(style).not.toMatch(/NaN|Infinity|undefined/)
      expect(style).not.toMatch(/:\s*;/)
      const width = css(col, 'width')
      const height = css(col, 'height')
      if (width) expect(width).toMatch(/^-?\d+(\.\d+)?(px|%)?$/)
      if (height) expect(height).toMatch(/^-?\d+(\.\d+)?(px|%)?$/)
    }
  })
})

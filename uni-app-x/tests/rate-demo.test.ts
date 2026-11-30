import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import RatePage from '../pages/rate/index.uvue'
import WdRate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import { APP_GRADIENT_NOTE, FIRE_COLOR, SEGMENT_GRADIENTS, SINGLE_GRADIENT, THUMB_COLOR, createRateDemo } from '../pages/rate/demo-state'

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'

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

/** 旧 uni-app/src/subPages/rate/Index.vue 的十一个评分初值，按页面出现顺序。 */
const expectedValues = [5, 3, 2, 3, 4, 3, 3, 5, 2.5, 3, 3.5]
const expectedGroups = ['组件类型', '组件状态', '组件样式', '特殊样式']
const expectedItems = [
  '基本用法',
  '只读状态 readonly',
  '禁用状态',
  '修改选中颜色',
  '修改icon和选中颜色',
  '修改size、space',
  '允许半选',
  '允许清空评分'
]

function mountPage() {
  return mount(RatePage, { global: pageGlobal })
}

describe('Rate Demo 状态（与旧 uni-app/src/subPages/rate/Index.vue 对齐）', () => {
  it('十一个初值与旧页面逐项一致', () => {
    const demo = createRateDemo()
    expect([
      demo.basicValue.value,
      demo.readonlyValue.value,
      demo.disabledValue.value,
      demo.colorValue.value,
      demo.gradientValue.value,
      demo.fireValue.value,
      demo.thumbValue.value,
      demo.sizeValue.value,
      demo.halfValue.value,
      demo.clearableValue.value,
      demo.clearableHalfValue.value
    ]).toEqual(expectedValues)
  })

  it('change 回调只记录旧值，不自行修改 v-model', () => {
    const demo = createRateDemo()
    demo.handleChange({ value: 2.5 })
    demo.handleChange({ value: 0 })
    expect(demo.changes).toEqual([{ value: 2.5 }, { value: 0 }])
    expect(demo.basicValue.value).toBe(5)
  })

  it('渐变输入原样保留旧页面字符串，Fire 保持真实图标名大小写', () => {
    expect(SINGLE_GRADIENT).toBe('linear-gradient(180deg, rgba(255, 238, 0, 1) 0%, rgba(250, 176, 21, 1) 100%)')
    expect(SEGMENT_GRADIENTS).toEqual([
      'linear-gradient(180deg, rgba(255, 238, 0, 1) 0%, rgba(250, 176, 21, 1) 100%)',
      'linear-gradient(315deg, rgba(245, 34, 34, 1) 0%, rgba(255, 117, 102, 1) 100%)'
    ])
    expect(FIRE_COLOR).toBe('var(--wot-red-6)')
    expect(THUMB_COLOR).toBe('var(--wot-green-6)')
  })
})

describe('Rate Demo 页面结构与交互初值（仅逻辑，不证明原生渲染与路由可达）', () => {
  it('保持旧分组、示例标题与顺序', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(expectedGroups)
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual(expectedItems)
  })

  it('十一个评分的 modelValue 与页面顺序一致', () => {
    const wrapper = mountPage()
    expect(wrapper.findAllComponents(WdRate).map((item) => item.props('modelValue'))).toEqual(expectedValues)
  })

  it('只读、禁用、半选与清空属性映射到对应示例', () => {
    const rates = mountPage().findAllComponents(WdRate)
    expect(rates[1].props('readonly')).toBe(true)
    expect(rates[2].props('disabled')).toBe(true)
    expect(rates[8].props('allowHalf')).toBe(true)
    expect(rates[9].props('clearable')).toBe(true)
    expect(rates[10].props('clearable')).toBe(true)
    expect(rates[10].props('allowHalf')).toBe(true)
  })

  it('颜色示例保留原渐变输入，图标与尺寸示例保留旧参数', () => {
    const rates = mountPage().findAllComponents(WdRate)
    expect(rates[3].props('activeColor')).toBe(SINGLE_GRADIENT)
    expect(rates[4].props('activeColor')).toEqual(SEGMENT_GRADIENTS)
    expect(rates[5].props('icon')).toBe('Fire')
    expect(rates[5].props('activeIcon')).toBe('Fire')
    expect(rates[5].props('activeColor')).toBe(FIRE_COLOR)
    expect(rates[5].props('block')).toBe(true)
    expect(rates[6].props('icon')).toBe('thumb-down-fill')
    expect(rates[6].props('activeIcon')).toBe('thumb-up-fill')
    expect(rates[6].props('activeColor')).toBe(THUMB_COLOR)
    expect(rates[7].props('size')).toBe('36')
    expect(rates[7].props('space')).toBe('12px')
  })

  it('渐变降级说明只在 App 分支出现，且明确纯色降级', () => {
    const wrapper = mountPage()
    const note = wrapper.find('.page-rate__note')
    if (['app', 'app-harmony'].includes(platform)) {
      expect(note.exists()).toBe(true)
      expect(note.text()).toBe(APP_GRADIENT_NOTE)
      expect(note.text()).toContain('纯色')
    } else {
      expect(note.exists()).toBe(false)
    }
  })
})

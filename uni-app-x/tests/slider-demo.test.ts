import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SliderPage from '../pages/slider/index.uvue'
import WdSlider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'
import { SLIDER_MARKS, SLIDER_OBJECT_MARKS, createSliderDemo } from '../pages/slider/demo-state'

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

/** 旧 uni-app/src/subPages/slider/Index.vue 的十六个正式初值，按页面出现顺序。 */
const expectedValues: Array<number | number[]> = [30, [20, 60], 70, 25, 65, 30, 5, 50, 50, 30, 25, [20, 60], 50, 65, [20, 60], 50, 40, 0.3, 30, 40]

const expectedGroups = ['组件类型', '组件状态', '组件样式', '布局能力', 'uni-app x 扩展与验证']
const expectedItems = [
  '基础用法',
  '双向滑块',
  '禁用状态',
  '显示极值',
  '管道样式',
  '指定步长',
  '指定选择范围',
  '刻度标记',
  '刻度标记（管道）',
  '垂直方向',
  '垂直 + 管道',
  '对象刻度标记',
  '小数步长',
  '零尺寸与显式重测',
  '取消手势'
]

function mountPage() {
  return mount(SliderPage, { global: pageGlobal })
}

describe('Slider Demo 状态（与旧 uni-app/src/subPages/slider/Index.vue 对齐）', () => {
  it('十六个正式初值与四个诊断初值逐项一致', () => {
    const demo = createSliderDemo()
    const values = [
      demo.basicValue.value,
      demo.rangeValue.value,
      demo.disabledValue.value,
      demo.extremeValue.value,
      demo.capsuleValue.value,
      demo.stepValue.value,
      demo.limitValue.value,
      demo.marksValue.value,
      demo.marksCapsuleValue.value,
      demo.verticalValue.value,
      demo.verticalExtremeValue.value,
      demo.verticalRangeValue.value,
      demo.verticalMarksValue.value,
      demo.verticalCapsuleValue.value,
      demo.verticalCapsuleRangeValue.value,
      demo.verticalCapsuleMarksValue.value,
      demo.objectMarksValue.value,
      demo.decimalValue.value,
      demo.probeValue.value,
      demo.cancelValue.value
    ]
    expect(values).toEqual(expectedValues)
    expect(SLIDER_MARKS).toEqual([0, 25, 50, 75, 100])
    expect(SLIDER_OBJECT_MARKS).toEqual({ 0: '0%', 25: '25%', 50: '50%', 75: '75%', 100: '100%' })
  })

  it('零尺寸诊断默认正常宽度，切换后回到 0%，不自动重测', () => {
    const demo = createSliderDemo()
    expect(demo.probeWidth.value).toBe('100%')
    demo.toggleProbeWidth()
    expect(demo.probeWidth.value).toBe('0%')
    demo.toggleProbeWidth()
    expect(demo.probeWidth.value).toBe('100%')
  })
})

describe('Slider Demo 页面结构与属性映射（仅逻辑，不证明原生渲染与路由可达）', () => {
  it('保持旧分组与示例顺序，诊断示例放在正式示例之后', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((node) => node.text())).toEqual(expectedGroups)
    expect(wrapper.findAll('.demo-group-item__title').map((node) => node.text())).toEqual(expectedItems)
  })

  it('二十个滑块的 modelValue 与页面顺序一致', () => {
    const wrapper = mountPage()
    expect(wrapper.findAllComponents(WdSlider).map((item) => item.props('modelValue'))).toEqual(expectedValues)
  })

  it('禁用、极值、胶囊、步长、范围与刻度属性映射到对应示例', () => {
    const sliders = mountPage().findAllComponents(WdSlider)

    expect(sliders[1].props('range')).toBe(true)
    expect(sliders[2].props('disabled')).toBe(true)
    expect(sliders[3].props('showExtremeValue')).toBe(true)
    expect(sliders[4].props('theme')).toBe('capsule')
    expect(sliders[5].props('step')).toBe(10)
    expect(sliders[6].props('min')).toBe(-10)
    expect(sliders[6].props('max')).toBe(10)
    expect(sliders[6].props('showExtremeValue')).toBe(true)
    expect(sliders[7].props('marks')).toEqual(SLIDER_MARKS)
    expect(sliders[7].props('step')).toBe(25)
    expect(sliders[8].props('marks')).toEqual(SLIDER_MARKS)
    expect(sliders[8].props('step')).toBe(25)
    expect(sliders[8].props('theme')).toBe('capsule')
  })

  it('垂直四例与竖向胶囊三例保留 vertical/range/marks 组合', () => {
    const sliders = mountPage().findAllComponents(WdSlider)

    expect([sliders[9], sliders[10], sliders[11], sliders[12]].map((item) => item.props('vertical'))).toEqual([true, true, true, true])
    expect(sliders[10].props('showExtremeValue')).toBe(true)
    expect(sliders[11].props('range')).toBe(true)
    expect(sliders[12].props('marks')).toEqual(SLIDER_MARKS)
    expect(sliders[12].props('step')).toBe(25)

    expect([sliders[13], sliders[14], sliders[15]].map((item) => item.props('vertical'))).toEqual([true, true, true])
    expect([sliders[13], sliders[14], sliders[15]].map((item) => item.props('theme'))).toEqual(['capsule', 'capsule', 'capsule'])
    expect(sliders[14].props('range')).toBe(true)
    expect(sliders[14].props('showExtremeValue')).toBe(true)
    expect(sliders[15].props('marks')).toEqual(SLIDER_MARKS)
  })

  it('额外对象 marks、小数步长与诊断 props 位于正式示例之后', () => {
    const sliders = mountPage().findAllComponents(WdSlider)

    expect(sliders[16].props('marks')).toEqual(SLIDER_OBJECT_MARKS)
    expect(sliders[16].props('step')).toBe(10)
    expect(sliders[17].props('min')).toBe(0)
    expect(sliders[17].props('max')).toBe(1)
    expect(sliders[17].props('step')).toBe(0.1)
    expect(sliders[18].props('step')).toBe(10)
    expect(sliders[19].props('step')).toBe(10)
  })

  it('两处垂直容器分别保留四例与三例，零尺寸探针默认 100% 宽', () => {
    const wrapper = mountPage()
    const containers = wrapper.findAll('.page-slider__vertical-demo')
    expect(containers).toHaveLength(2)
    expect(containers[0].findAllComponents(WdSlider)).toHaveLength(4)
    expect(containers[1].findAllComponents(WdSlider)).toHaveLength(3)

    const probe = wrapper.find('.page-slider__probe')
    expect((probe.element as HTMLElement).style.width).toBe('100%')
  })

  it('诊断说明与取消手势文案可见', () => {
    const wrapper = mountPage()
    const items = wrapper.findAll('.demo-group-item')
    const probe = items.find((item) => item.find('.demo-group-item__title').text() === '零尺寸与显式重测')!
    const cancel = items.find((item) => item.find('.demo-group-item__title').text() === '取消手势')!
    expect(probe.text()).toContain('initSlider')
    expect(cancel.text()).toContain('touchcancel')
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

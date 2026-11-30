import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { resolveSliderSpacing } from '../uni_modules/wot-ui-x/components/wd-slider/style-length'
import WdSlider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'
import {
  alignSliderValue,
  normalizeSliderRange,
  normalizeSliderValue,
  positionToSliderValue,
  resolveSliderConfig,
  resolveSliderScales,
  updateSliderValue
} from '../uni_modules/wot-ui-x/components/wd-slider/value'

enableAutoUnmount(afterEach)

interface TestRect {
  left: number
  top: number
  width: number
  height: number
}

let currentRect: TestRect

/** 只模拟组件真实使用的 selector query 形态；不是原生测量或真手势。 */
function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      const query = {
        in() {
          return query
        },
        select() {
          return { boundingClientRect: () => query }
        },
        exec(callback: (rects: unknown) => void) {
          callback([currentRect])
        }
      }
      return query
    }
  })
}

beforeEach(() => {
  currentRect = { left: 0, top: 0, width: 200, height: 40 }
  stubUni()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 8) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

function mountSlider(props: Record<string, unknown> = {}) {
  return mount(WdSlider, { props })
}

function inlineStyle(wrapper: ReturnType<typeof mountSlider>, selector: string) {
  return (wrapper.find(selector).element as HTMLElement).style
}

function touchPayload(clientX: number, clientY = 20) {
  return { touches: [{ clientX, clientY }] }
}

describe('Slider 边界与步长（纯逻辑）', () => {
  it('非有限 min/max/step 回退并记录诊断，最大最小相等时固定 min', () => {
    const config = resolveSliderConfig({ min: Number.NaN, max: Number.POSITIVE_INFINITY, step: 0, range: false })
    expect(config.min).toBe(0)
    expect(config.max).toBe(100)
    expect(config.step).toBe(1)
    expect(config.scope).toBe(100)
    expect(config.disabled).toBe(false)
    expect(config.diagnostics).toEqual(['min-not-finite', 'max-not-finite', 'step-invalid'])

    const equal = resolveSliderConfig({ min: 7, max: 7, step: 1, range: false })
    expect(equal.scope).toBe(0)
    expect(equal.disabled).toBe(false)
    expect(updateSliderValue(80, equal)).toBe(7)
    expect(positionToSliderValue(120, 200, equal)).toBe(7)
  })

  it('max 小于 min 时禁用交互并把上限收到有限 min', () => {
    const config = resolveSliderConfig({ min: 50, max: 10, step: 1, range: false })
    expect(config.min).toBe(50)
    expect(config.max).toBe(50)
    expect(config.scope).toBe(0)
    expect(config.disabled).toBe(true)
    expect(config.diagnostics).toEqual(['max-less-than-min'])
  })

  it('步长对齐后再次 clamp，修复非整步越界', () => {
    const config = resolveSliderConfig({ min: 5, max: 100, step: 10, range: false })
    // 旧实现 round(9.5) * 10 + 5 = 105，未回收。
    expect(alignSliderValue(100, config)).toBe(100)
    expect(alignSliderValue(99, config)).toBe(95)

    const triple = resolveSliderConfig({ min: 0, max: 100, step: 3, range: false })
    expect(alignSliderValue(100, triple)).toBe(99)
  })

  it('小数步长收敛浮点尾巴并按步长取整', () => {
    const decimal = resolveSliderConfig({ min: 0, max: 1, step: 0.1, range: false })
    expect(alignSliderValue(0.30000000000000004, decimal)).toBe(0.3)
    expect(alignSliderValue(0.36, decimal)).toBe(0.4)
    expect(alignSliderValue(0.94, decimal)).toBe(0.9)

    const quarter = resolveSliderConfig({ min: 0, max: 1, step: 0.25, range: false })
    expect(alignSliderValue(0.3, quarter)).toBe(0.25)
    expect(alignSliderValue(0.4, quarter)).toBe(0.5)
  })

  it('范围值排序、截断，短数组与非有限项回退 [min, max]', () => {
    const config = resolveSliderConfig({ min: 0, max: 100, step: 1, range: true })
    expect(normalizeSliderRange([60, 20], config)).toEqual([20, 60])
    expect(normalizeSliderRange([-10, 120], config)).toEqual([0, 100])
    expect(normalizeSliderRange([60], config)).toEqual([0, 100])
    expect(normalizeSliderRange([Number.NaN, 60], config)).toEqual([0, 100])
    expect(normalizeSliderRange('60,20', config)).toEqual([0, 100])

    const shifted = resolveSliderConfig({ min: 10, max: 20, step: 1, range: true })
    expect(normalizeSliderRange([100, -100], shifted)).toEqual([10, 20])
  })

  it('单值与范围更新都保证顺序和边界', () => {
    const single = resolveSliderConfig({ min: 0, max: 100, step: 1, range: false })
    expect(normalizeSliderValue(-5, single)).toBe(0)
    expect(normalizeSliderValue(120, single)).toBe(100)
    expect(normalizeSliderValue(Number.NaN, single)).toBe(0)
    expect(normalizeSliderValue([30, 60], single)).toBe(30)

    const range = resolveSliderConfig({ min: 0, max: 100, step: 10, range: true })
    expect(updateSliderValue([72, 18], range)).toEqual([20, 70])
    expect(updateSliderValue(30, range)).toEqual([0, 100])
  })

  it('位置换算拒绝零尺寸与非有限坐标，scope 为 0 时不做除法', () => {
    const config = resolveSliderConfig({ min: 0, max: 100, step: 1, range: false })
    expect(positionToSliderValue(100, 200, config)).toBe(50)
    expect(positionToSliderValue(-20, 200, config)).toBe(0)
    expect(positionToSliderValue(260, 200, config)).toBe(100)
    expect(positionToSliderValue(100, 0, config)).toBeNull()
    expect(positionToSliderValue(Number.NaN, 200, config)).toBeNull()
    expect(positionToSliderValue(100, Number.POSITIVE_INFINITY, config)).toBeNull()

    const fixed = resolveSliderConfig({ min: 5, max: 5, step: 1, range: false })
    expect(positionToSliderValue(100, 200, fixed)).toBe(5)
  })

  it('刻度支持数组与对象，非有限标记值被跳过', () => {
    const config = resolveSliderConfig({ min: 0, max: 100, step: 1, range: false })
    expect(resolveSliderScales([0, 50, 100], config)).toEqual([
      { value: 0, label: '0', position: 0, key: '0-0' },
      { value: 50, label: '50', position: 50, key: '50-1' },
      { value: 100, label: '100', position: 100, key: '100-2' }
    ])
    const objectScales = resolveSliderScales({ 0: '起点', 50: '中点', 100: '' }, config)
    expect(objectScales.map((item) => item.label)).toEqual(['起点', '中点', ''])
    expect(resolveSliderScales([0, Number.NaN, 100], config)).toHaveLength(2)
    expect(resolveSliderScales(undefined, config)).toEqual([])
  })
})

describe('Slider 渲染与受控值（jsdom 契约，不代表原生渲染）', () => {
  it('默认渲染单滑块与横向主题类，初始值为 min', async () => {
    const wrapper = mountSlider()
    await settle()
    expect(wrapper.classes()).toContain('wd-slider')
    expect(wrapper.classes()).toContain('wd-slider--horizontal')
    expect(wrapper.classes()).toContain('wd-slider--theme-default')
    expect(wrapper.findAll('.wd-slider__dot')).toHaveLength(1)
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('0%')
    expect(inlineStyle(wrapper, '.wd-slider__dot').left).toBe('0%')
  })

  it('modelValue 驱动进度条与滑块位置，外部更新会回发 update:modelValue', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('30%')
    expect(inlineStyle(wrapper, '.wd-slider__dot').left).toBe('30%')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ modelValue: 60 })
    await settle()
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('60%')
    expect(wrapper.emitted('update:modelValue')).toEqual([[60]])
  })

  it('范围模式渲染两端并在外部越界时截断排序', async () => {
    const wrapper = mountSlider({ modelValue: [60, 20], range: true })
    await settle()
    expect(wrapper.findAll('.wd-slider__dot')).toHaveLength(2)
    expect(inlineStyle(wrapper, '.wd-slider__line').left).toBe('20%')
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('40%')
    expect(wrapper.findAll('.wd-slider__dot').map((dot) => (dot.element as HTMLElement).style.left)).toEqual(['20%', '60%'])

    await wrapper.setProps({ modelValue: [120, -10] })
    await settle()
    expect(inlineStyle(wrapper, '.wd-slider__line').left).toBe('0%')
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('100%')
  })

  it('禁用态不发拖动/点击事件，也不改变值', async () => {
    const wrapper = mountSlider({ modelValue: 30, disabled: true })
    await settle()
    expect(wrapper.classes()).toContain('is-disabled')
    expect((wrapper.element as HTMLElement).style.opacity).toBe('0.4')

    const dot = wrapper.find('.wd-slider__dot')
    await dot.trigger('touchstart', touchPayload(100))
    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 150 })
    await settle()
    expect(wrapper.emitted('dragstart')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('30%')
  })

  it('显示极值、胶囊主题与垂直方向映射到对应类名', async () => {
    const wrapper = mountSlider({ modelValue: 25, min: -10, max: 10, showExtremeValue: true, theme: 'capsule', vertical: true })
    await settle()
    expect(wrapper.findAll('.wd-slider__value').map((node) => node.text())).toEqual(['-10', '10'])
    expect(wrapper.classes()).toContain('wd-slider--theme-capsule')
    expect(wrapper.classes()).toContain('wd-slider--vertical')
    expect(wrapper.classes()).toContain('wd-slider--with-extreme')
    expect((wrapper.element as HTMLElement).style.height).toBe('248px')
  })

  it('max 小于 min 时禁用交互、显示有限 min 并给一次诊断', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountSlider({ modelValue: 0, min: 50, max: 10, showExtremeValue: true })
    await settle()
    expect(wrapper.classes()).toContain('is-disabled')
    expect(wrapper.findAll('.wd-slider__value').map((node) => node.text())).toEqual(['50', '50'])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('max 小于 min'))

    await wrapper.find('.wd-slider__bar').trigger('click', { clientX: 100 })
    await settle()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('数组与对象刻度都渲染文案，激活态按当前值判断', async () => {
    const wrapper = mountSlider({ modelValue: 50, marks: [0, 25, 50, 75, 100], step: 25 })
    await settle()
    const items = wrapper.findAll('.wd-slider__scale-item')
    expect(items.map((item) => item.text())).toEqual(['0', '25', '50', '75', '100'])
    expect(items.map((item) => item.classes().includes('is-active'))).toEqual([true, true, true, false, false])

    await wrapper.setProps({ marks: { 0: '起点', 50: '中点', 100: '终点' } })
    await settle()
    expect(wrapper.findAll('.wd-slider__scale-item').map((item) => item.text())).toEqual(['起点', '中点', '终点'])
  })

  it('气泡 never 不渲染、always 两端可见、normal 只显示活动端', async () => {
    const never = mountSlider({ range: true, modelValue: [20, 60], popoverVisible: 'never' })
    await settle()
    expect(never.findAll('.wd-slider__dot-popover')).toHaveLength(0)

    const always = mountSlider({ range: true, modelValue: [20, 60], popoverVisible: 'always' })
    await settle()
    expect(always.findAll('.wd-slider__dot-popover')).toHaveLength(2)
    expect(always.findAll('.wd-slider__dot-popover.is-visible')).toHaveLength(2)

    const normal = mountSlider({ range: true, modelValue: [20, 60], popoverVisible: 'normal' })
    await settle()
    expect(normal.findAll('.wd-slider__dot-popover.is-visible')).toHaveLength(0)
    await normal.findAll('.wd-slider__dot')[1].trigger('touchstart', touchPayload(120))
    expect(normal.findAll('.wd-slider__dot-popover.is-visible')).toHaveLength(1)
    expect(normal.findAll('.wd-slider__dot-popover.is-visible')[0].text()).toContain('60')
  })

  it('range 开关、min/max 动态变化会重新规范化当前值', async () => {
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    await wrapper.setProps({ range: true })
    await settle()
    expect(wrapper.findAll('.wd-slider__dot')).toHaveLength(2)
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('100%')

    await wrapper.setProps({ range: false })
    await settle()
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('0%')

    await wrapper.setProps({ modelValue: 80, max: 50 })
    await settle()
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('100%')

    await wrapper.setProps({ min: -10, max: 10 })
    await settle()
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('100%')
  })

  it('非有限 model 与 max==min 不写 NaN/Infinity，结果固定 min', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountSlider({ modelValue: Number.NaN, min: 7, max: 7, showExtremeValue: true })
    await settle()
    const style = wrapper.find('.wd-slider__bar').attributes('style') || ''
    expect(style).not.toMatch(/NaN|Infinity/)
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('0%')
    expect(wrapper.findAll('.wd-slider__value').map((node) => node.text())).toEqual(['7', '7'])
  })

  it('范围短数组回退 [min, max] 并给出一次诊断', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountSlider({ modelValue: [60], range: true })
    await settle()
    expect(inlineStyle(wrapper, '.wd-slider__line').left).toBe('0%')
    expect(inlineStyle(wrapper, '.wd-slider__line').width).toBe('100%')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('range 模式'))
  })

  it('暴露 initSlider 并可在零尺寸后重测', async () => {
    currentRect = { left: 0, top: 0, width: 0, height: 0 }
    const wrapper = mountSlider({ modelValue: 30 })
    await settle()
    expect((wrapper.vm as unknown as { initSlider: () => void }).initSlider).toBeTypeOf('function')

    currentRect = { left: 0, top: 0, width: 200, height: 40 }
    ;(wrapper.vm as unknown as { initSlider: () => void }).initSlider()
    await settle()
    await wrapper.find('.wd-slider__dot').trigger('touchstart', touchPayload(100))
    await wrapper.find('.wd-slider__dot').trigger('touchmove', touchPayload(150))
    await wrapper.find('.wd-slider__dot').trigger('touchend')
    await settle()
    expect(wrapper.emitted('change')).toEqual([[55]])
  })
})

describe('Slider 组件令牌消费', () => {
  it('按基础与组件覆盖递归生成具体间距，保留四边 padding', () => {
    const values = resolveTheme('dark', {
      sliderDotSize: '40px',
      spacingTight: '9px',
      sliderDotPopoverPadding: '2px 4px 6px 8px',
      sliderBarRadius: '7px'
    })
    expect(values['slider-dot-size']).toBe('40px')
    expect(resolveSliderSpacing(values['slider-marks-desc-spacing'])).toBe('29px')
    expect(resolveSliderSpacing(values['slider-marks-desc-capsule-spacing'])).toBe('44px')
    expect(values['slider-dot-popover-padding']).toBe('2px 4px 6px 8px')
    expect(values['slider-bar-radius']).toBe('7px')
    expect(values['slider-bar-bg']).toBe(resolveTheme('dark')['filled-strong'])
    expect(values['slider-bar-bg']).not.toBe(resolveTheme('light')['filled-strong'])
  })

  it('局部 provider 的圆角、滑块尺寸、气泡四边 padding 与标记间距到达实际节点', async () => {
    const Host = defineComponent({
      setup: () => () =>
        h(
          WdConfigProvider,
          {
            themeVars: {
              sliderBarRadius: '7px',
              sliderDotSize: '32px',
              sliderDotPopoverPadding: '2px 4px 6px 8px',
              sliderMarksDescSpacing: '37px'
            }
          },
          { default: () => h(WdSlider, { modelValue: 30, marks: [0, 50, 100], popoverVisible: 'always' }) }
        )
    })
    const wrapper = mount(Host)
    await settle()
    const style = (selector: string) => (wrapper.find(selector).element as HTMLElement).style
    expect(style('.wd-slider__bar').borderRadius).toBe('7px')
    expect(style('.wd-slider__dot-slider').width).toBe('32px')
    expect(style('.wd-slider__dot-popover-text').padding).toBe('2px 4px 6px 8px')
    expect(style('.wd-slider__scale-desc').top).toBe('37px')
  })

  it('普通横向与胶囊纵向的刻度间距分别接收主题计算值和更新', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark', themeVars: { sliderDotSize: '40px', spacingTight: '9px' } },
      slots: {
        default: () => [
          h(WdSlider, { modelValue: 30, marks: [0, 50, 100], customClass: 'horizontal-slider' }),
          h(WdSlider, { modelValue: 30, marks: [0, 50, 100], theme: 'capsule', vertical: true, customClass: 'vertical-slider' })
        ]
      }
    })
    await settle()
    const horizontal = wrapper.get<HTMLElement>('.horizontal-slider .wd-slider__scale-desc').element.style
    const vertical = wrapper.get<HTMLElement>('.vertical-slider .wd-slider__scale-desc').element.style
    expect(horizontal.top).toBe('29px')
    expect(vertical.right).toBe('44px')

    await wrapper.setProps({ themeVars: { sliderMarksDescSpacing: 'calc(10.5px / 2 + 2px)', sliderMarksDescCapsuleSpacing: '37px' } })
    await settle()
    expect(horizontal.top).toBe('7.25px')
    expect(vertical.right).toBe('37px')
  })
})

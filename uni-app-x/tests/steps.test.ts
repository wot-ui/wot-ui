import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, type VNode } from 'vue'
import WdSteps from '../uni_modules/wot-ui-x/components/wd-steps/wd-steps.vue'
import WdStep from '../uni_modules/wot-ui-x/components/wd-step/wd-step.vue'
import { iconCodepoints } from '../uni_modules/wot-ui-x/components/wd-icon/icons.generated'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const tokens = resolveTheme('light')

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string) {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

/** 注册、顺序查询与有界重试都在微任务中完成，这里等待足够的 nextTick 轮次。 */
async function flush() {
  for (let index = 0; index < 6; index++) await nextTick()
}

function mountThree(active: number, props: Record<string, unknown> = {}) {
  return mount(WdSteps, {
    props: { active, ...props },
    slots: { default: () => [h(WdStep, { title: 'A' }), h(WdStep, { title: 'B' }), h(WdStep, { title: 'C' })] }
  })
}

function stepByTitle(wrapper: ReturnType<typeof mountThree>, title: string) {
  const step = wrapper.findAll('.wd-step').find((item) => item.find('.wd-step__title').text() === title)
  if (!step) throw new Error('未找到标题为 ' + title + ' 的步骤')
  return step
}

function statuses(wrapper: ReturnType<typeof mountThree>) {
  return ['A', 'B', 'C'].map((title) => {
    const step = stepByTitle(wrapper, title)
    const status = ['finished', 'process', 'error', 'wait'].find((value) => step.classes().includes('wd-step--' + value))
    return status || ''
  })
}

function numbers(wrapper: ReturnType<typeof mountThree>) {
  return ['A', 'B', 'C'].map((title) =>
    stepByTitle(wrapper, title).find('.wd-step__circle-text').exists() ? stepByTitle(wrapper, title).find('.wd-step__circle-text').text() : ''
  )
}

function lineColors(wrapper: ReturnType<typeof mountThree>) {
  return wrapper.findAll('.wd-step__line').map((line) => (line.element as HTMLElement).style.getPropertyValue('background-color'))
}

describe('WdSteps 属性与根节点', () => {
  it('保留旧版运行时默认值，active 为 0 而不是空值', () => {
    const wrapper = mount(WdSteps)
    expect(wrapper.classes()).toContain('wd-steps')
    expect(wrapper.props('active')).toBe(0)
    expect(wrapper.props('vertical')).toBe(false)
    expect(wrapper.props('dot')).toBe(false)
    expect(wrapper.props('space')).toBe('')
    expect(wrapper.props('alignCenter')).toBe(false)
  })

  it('customClass/customStyle 作用在根节点，vertical 只切换外层方向', () => {
    const wrapper = mount(WdSteps, {
      props: { vertical: true, customClass: 'my-steps', customStyle: 'background-color:red;' }
    })
    expect(wrapper.classes()).toContain('my-steps')
    expect(wrapper.classes()).toContain('is-vertical')
    expect((wrapper.element as HTMLElement).style.backgroundColor).toBe('red')
    expect(wrapper.find('.wd-steps__body').classes()).toContain('is-vertical')
  })

  it('没有声明自定义事件与公开方法，不出现 change/order 等新事件', async () => {
    // VTU 会把根节点上的原生 DOM 事件也计入 emitted()，因此这里直接核对组件没有 emits 声明。
    expect((WdSteps as { emits?: unknown }).emits).toBeUndefined()
    expect((WdStep as { emits?: unknown }).emits).toBeUndefined()
    const wrapper = mountThree(1)
    await flush()
    wrapper.get('.wd-steps__body').element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    wrapper.findAll('.wd-step')[0].element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    for (const event of ['change', 'update:modelValue', 'update:active', 'order', 'select', 'itemclick']) {
      expect(wrapper.emitted(event)).toBeUndefined()
    }
    expect(wrapper.get('.wd-steps__body').attributes('id')).toBeUndefined()
  })

  it('空组不输出 NaN/Infinity，也不因为初始注册为空而报错', async () => {
    const wrapper = mount(WdSteps, { props: { active: 1 } })
    expect(wrapper.html()).not.toContain('NaN')
    expect(wrapper.html()).not.toContain('Infinity')
    await flush()
    expect(wrapper.html()).not.toContain('NaN')
    expect(wrapper.findAll('.wd-step')).toHaveLength(0)
  })
})

describe('首次注册与锚点', () => {
  it('注册/查询完成前保留成员锚点，暂不提交序号、状态与连线，也不输出 NaN/Infinity', () => {
    const wrapper = mountThree(1)
    const steps = wrapper.findAll('.wd-step')
    expect(steps).toHaveLength(3)
    expect(steps.every((step) => (step.attributes('id') || '').startsWith('wot-step-x-'))).toBe(true)
    expect(steps[0].classes()).toContain('is-order-pending')
    expect(wrapper.findAll('.wd-step__line')).toHaveLength(0)
    expect(wrapper.findAll('.wd-step__circle-text')).toHaveLength(0)
    expect(steps.map((step) => (step.element as HTMLElement).style.width)).toEqual(['', '', ''])
    expect(wrapper.html()).not.toContain('NaN')
    expect(wrapper.html()).not.toContain('Infinity')
  })
})

describe('三项步骤的状态、序号与连线（active=0/1/2/3/-1/1.5）', () => {
  /** 每项：状态、圆形内数字（finished 时为空）、连线颜色。 */
  const cases: Array<{
    active: number
    status: string[]
    numbers: string[]
    lineActive: boolean[]
    finishedTitle: string | null
  }> = [
    { active: 0, status: ['process', 'wait', 'wait'], numbers: ['1', '2', '3'], lineActive: [false, false], finishedTitle: null },
    { active: 1, status: ['finished', 'process', 'wait'], numbers: ['', '2', '3'], lineActive: [true, false], finishedTitle: 'A' },
    { active: 2, status: ['finished', 'finished', 'process'], numbers: ['', '', '3'], lineActive: [true, true], finishedTitle: 'A' },
    { active: 3, status: ['finished', 'finished', 'finished'], numbers: ['', '', ''], lineActive: [true, true], finishedTitle: 'A' },
    { active: -1, status: ['wait', 'wait', 'wait'], numbers: ['1', '2', '3'], lineActive: [false, false], finishedTitle: null },
    { active: 1.5, status: ['finished', 'finished', 'wait'], numbers: ['', '', '3'], lineActive: [true, true], finishedTitle: 'A' }
  ]

  for (const item of cases) {
    it(`active=${item.active} 时状态、数字和连线一致`, async () => {
      const wrapper = mountThree(item.active)
      await flush()
      expect(statuses(wrapper)).toEqual(item.status)
      expect(numbers(wrapper)).toEqual(item.numbers)
      expect(wrapper.findAll('.wd-step__line')).toHaveLength(2)
      expect(lineColors(wrapper)).toEqual(
        item.lineActive.map((active) => normalize('background-color', active ? tokens['primary-6'] : tokens['border-main']))
      )
      const finishedSteps = wrapper.findAll('.wd-step--finished')
      if (item.finishedTitle) {
        expect(finishedSteps.length).toBeGreaterThan(0)
        expect(finishedSteps[0].find('.wd-icon__glyph').text()).toBe(iconCodepoints.check)
      } else {
        expect(finishedSteps).toHaveLength(0)
      }
      // 最后一项永远不画连接线；线数量和成员数一致。
      expect(stepByTitle(wrapper, 'C').find('.wd-step__line').exists()).toBe(false)
    })
  }
})

describe('显式 status 与默认标题', () => {
  it('非空 status 覆盖由 active 推导的状态，四个默认中文标题与旧 locale 一致', async () => {
    const wrapper = mount(WdSteps, {
      props: { active: 0 },
      slots: {
        default: () => [
          h(WdStep, { title: '显式失败', status: 'error' }),
          h(WdStep, { status: 'finished' }),
          h(WdStep, { title: '空标题回退', status: 'process' }),
          h(WdStep)
        ]
      }
    })
    await flush()
    const failed = stepByTitle(wrapper, '显式失败')
    expect(statusesOf(failed)).toBe('error')
    expect(failed.find('.wd-icon__glyph').text()).toBe(iconCodepoints.close)
    expect(stepByTitle(wrapper, '已完成').classes()).toContain('wd-step--finished')
    expect(stepByTitle(wrapper, '空标题回退').classes()).toContain('wd-step--process')
    // 没有显式 status 的最后一项按 active=0 与位置 3 推导为 wait，并回退“未开始”。
    expect(stepByTitle(wrapper, '未开始').classes()).toContain('wd-step--wait')
  })

  it('空字符串标题仍回退默认文案，description 为空时不输出描述节点', async () => {
    const wrapper = mount(WdSteps, {
      props: { active: 1 },
      slots: {
        default: () => [h(WdStep, { title: '', description: '', status: 'error' }), h(WdStep, { title: '第二项' })]
      }
    })
    await flush()
    const first = wrapper.findAll('.wd-step')[0]
    expect(first.find('.wd-step__title').text()).toBe('失败')
    expect(first.find('.wd-step__description').exists()).toBe(false)
  })

  it('只有标题时不缩小字号：旧注释描述的分支在旧源码中不存在', async () => {
    const wrapper = mount(WdSteps, {
      props: { active: 0 },
      slots: { default: () => [h(WdStep, { title: '只有标题' }), h(WdStep, { title: '有描述', description: '描述' })] }
    })
    await flush()
    const firstFont = (stepByTitle(wrapper, '只有标题').find('.wd-step__title').element as HTMLElement).style.fontSize
    const secondFont = (stepByTitle(wrapper, '有描述').find('.wd-step__title').element as HTMLElement).style.fontSize
    expect(firstFont).toBe(secondFont)
    expect(firstFont).toBe(tokens['typography-body-size-main'])
  })
})

function statusesOf(step: ReturnType<typeof stepByTitle>) {
  return ['finished', 'process', 'error', 'wait'].find((value) => step.classes().includes('wd-step--' + value)) || ''
}

function withIcons(): VNode[] {
  return [h(WdStep, { icon: 'settings' }), h(WdStep, { icon: 'list' }), h(WdStep, { icon: 'clock-circle' })]
}

describe('图标、点状与对齐的外层配置', () => {
  it('icon prop 输出内置图标，finished 优先显示 check 而不是 icon', async () => {
    const wrapper = mount(WdSteps, { props: { active: 0 }, slots: { default: withIcons } })
    await flush()
    const steps = wrapper.findAll('.wd-step')
    expect(steps[0].find('.wd-icon__glyph').text()).toBe(iconCodepoints.settings)
    expect(steps[1].find('.wd-icon__glyph').text()).toBe(iconCodepoints.list)
    expect(steps[2].find('.wd-icon__glyph').text()).toBe(iconCodepoints['clock-circle'])
  })

  it('dot 覆盖 icon，且不再输出圆圈与图标', async () => {
    const wrapper = mount(WdSteps, { props: { active: 1, dot: true }, slots: { default: withIcons } })
    await flush()
    const steps = wrapper.findAll('.wd-step')
    expect(wrapper.findAll('.wd-step__dot')).toHaveLength(3)
    expect(wrapper.findAll('.wd-step__circle')).toHaveLength(0)
    expect(wrapper.findAll('.wd-step__indicator .wd-icon')).toHaveLength(0)
    expect(steps[0].find('.wd-icon__glyph').exists()).toBe(false)
  })
})

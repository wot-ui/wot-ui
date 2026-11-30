import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

/** 准入开关由测试直接控制：默认空集合等价生产现状，只有本文件新增用例按需加入。 */
const enabledKeys = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../uni_modules/wot-ui-x/styles/generated/theme-style.generated')>()),
  themeStyleEnabled: enabledKeys
}))
import WdStep from '../uni_modules/wot-ui-x/components/wd-step/wd-step.vue'
import WdSteps from '../uni_modules/wot-ui-x/components/wd-steps/wd-steps.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const light = resolveTheme('light')
const dark = resolveTheme('dark')

async function flush() {
  for (let index = 0; index < 6; index++) await nextTick()
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string) {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

function css(element: Element, property: string) {
  return (element as HTMLElement).style.getPropertyValue(property)
}

function mountThree(active: number, props: Record<string, unknown> = {}, titles: string[] = ['A', 'B', 'C']) {
  return mount(WdSteps, {
    props: { active, ...props },
    slots: { default: () => titles.map((title) => h(WdStep, { title })) }
  })
}

function stepByTitle(wrapper: VueWrapper, title: string) {
  const step = wrapper.findAll('.wd-step').find((item) => item.find('.wd-step__title').text() === title)
  if (!step) throw new Error('未找到标题为 ' + title + ' 的步骤')
  return step
}

describe('独立 Step 的旧边界', () => {
  it('无父级时状态 wait、数字 0、默认标题“未开始”，不输出连接线和宽度', () => {
    const wrapper = mount(WdStep)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-step', 'wd-step--wait']))
    expect(wrapper.find('.wd-step__circle-text').text()).toBe('0')
    expect(wrapper.find('.wd-step__title').text()).toBe('未开始')
    expect(wrapper.find('.wd-step__line').exists()).toBe(false)
    expect((wrapper.element as HTMLElement).style.width).toBe('')
    expect(wrapper.attributes('style') || '').not.toContain('NaN')
  })

  it('title/description/icon/status 运行时都没有默认值', () => {
    const wrapper = mount(WdStep)
    expect(wrapper.props('title')).toBeUndefined()
    expect(wrapper.props('description')).toBeUndefined()
    expect(wrapper.props('icon')).toBeUndefined()
    expect(wrapper.props('status')).toBeUndefined()
  })

  it('title/description 为空字符串时标题回退默认文案，描述节点不渲染', () => {
    const wrapper = mount(WdStep, { props: { title: '', description: '' } })
    expect(wrapper.find('.wd-step__title').text()).toBe('未开始')
    expect(wrapper.find('.wd-step__description').exists()).toBe(false)
  })

  it('title/description 非空时输出显式 text 节点并带具体字号颜色', () => {
    const wrapper = mount(WdStep, { props: { title: '自定义标题', description: '自定义描述' } })
    const title = wrapper.find('.wd-step__title')
    const description = wrapper.find('.wd-step__description')
    expect(title.text()).toBe('自定义标题')
    expect(description.text()).toBe('自定义描述')
    expect(css(title.element, 'font-size')).toBe(light['typography-body-size-main'])
    expect(css(title.element, 'font-weight')).toBe(light['font-weight-regular'])
    expect(css(title.element, 'color')).toBe(normalize('color', light['text-secondary']))
    expect(css(description.element, 'font-size')).toBe(light['typography-label-size-main'])
    expect(css(description.element, 'font-weight')).toBe(light['font-weight-regular'])
  })

  it('customClass/customStyle 作用于根节点，customStyle 末尾覆盖内部计算样式', async () => {
    const wrapper = mountThree(1, { space: '120px' })
    await flush()
    expect(wrapper.findAll('.wd-step')[0].classes()).toContain('wd-step')
    const custom = mount(WdStep, { props: { customClass: 'my-step', customStyle: 'color:red;' } })
    expect(custom.classes()).toContain('my-step')
    expect(css(custom.element, 'color')).toBe('red')

    const overridden = mount(WdSteps, {
      props: { active: 1, space: '120px' },
      slots: {
        default: () => [h(WdStep, { customStyle: 'width:50%;' }), h(WdStep), h(WdStep)]
      }
    })
    await flush()
    expect((overridden.findAll('.wd-step')[0].element as HTMLElement).style.width).toBe('50%')
  })

  it('没有声明自定义事件与公开方法，点击不出现 change/order 等新事件', async () => {
    expect((WdStep as { emits?: unknown }).emits).toBeUndefined()
    const wrapper = mount(WdStep)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    for (const event of ['change', 'update:modelValue', 'order', 'click:step']) {
      expect(wrapper.emitted(event)).toBeUndefined()
    }
  })
})

describe('三个具名插槽与指示器优先级', () => {
  it('title/description 插槽各覆盖默认内容，不额外渲染默认 text', async () => {
    const wrapper = mount(WdStep, {
      props: { title: '默认标题', description: '默认描述' },
      slots: {
        title: '<text class="slot-title">标题插槽</text>',
        description: '<text class="slot-description">描述插槽</text>'
      }
    })
    expect(wrapper.find('.slot-title').text()).toBe('标题插槽')
    expect(wrapper.find('.slot-description').text()).toBe('描述插槽')
    expect(wrapper.find('.wd-step__title').exists()).toBe(false)
    expect(wrapper.find('.wd-step__description').exists()).toBe(false)
  })

  it('icon 插槽优先于 icon prop；dot 又优先于两者', async () => {
    const iconSlot = mount(WdStep, {
      props: { icon: 'settings' },
      slots: { icon: '<text class="slot-icon">图标</text>' }
    })
    expect(iconSlot.find('.slot-icon').text()).toBe('图标')
    expect(iconSlot.find('.wd-icon').exists()).toBe(false)

    const propIcon = mount(WdStep, { props: { icon: 'settings' } })
    expect(propIcon.find('.wd-icon').exists()).toBe(true)

    const dot = mount(WdSteps, {
      props: { dot: true, active: 1 },
      slots: {
        default: () => [h(WdStep, { icon: 'settings' }, { icon: () => h('text', { class: 'slot-icon' }, '图标') }), h(WdStep), h(WdStep)]
      }
    })
    await flush()
    expect(dot.findAll('.wd-step__dot')).toHaveLength(3)
    expect(dot.find('.slot-icon').exists()).toBe(false)
    expect(dot.find('.wd-step__indicator .wd-icon').exists()).toBe(false)
  })
})

describe('vertical/alignCenter/space 与宽度', () => {
  it('横向默认按 100/成员数% 分配宽度，space 直接作为 CSS 值', async () => {
    const auto = mountThree(1)
    await flush()
    const widths = auto.findAll('.wd-step').map((step) => (step.element as HTMLElement).style.width)
    expect(widths).toEqual([100 / 3 + '%', 100 / 3 + '%', 100 / 3 + '%'])

    const spaced = mountThree(1, { space: '120px' })
    await flush()
    expect(spaced.findAll('.wd-step').map((step) => (step.element as HTMLElement).style.width)).toEqual(['120px', '120px', '120px'])

    // 原类型为字符串，不擅自数字化：'30%' 原样生效，'30' 也不补单位。
    const raw = mountThree(1, { space: '30%' })
    await flush()
    expect((raw.findAll('.wd-step')[0].element as HTMLElement).style.width).toBe('30%')
  })

  it('纵向 space 作用于高度而不是宽度，未设置时不输出内联尺寸', async () => {
    const vertical = mountThree(1, { vertical: true, space: '80px' })
    await flush()
    const steps = vertical.findAll('.wd-step')
    expect(steps[0].classes()).toContain('is-vertical')
    expect((steps[0].element as HTMLElement).style.height).toBe('80px')
    expect((steps[0].element as HTMLElement).style.width).toBe('')

    const autoHeight = mountThree(1, { vertical: true })
    await flush()
    expect((autoHeight.findAll('.wd-step')[0].element as HTMLElement).style.height).toBe('')
  })

  it('alignCenter 只在横向生效，纵向时被忽略', async () => {
    const horizontal = mountThree(1, { alignCenter: true })
    await flush()
    expect(horizontal.findAll('.wd-step')[0].classes()).toContain('is-center')
    expect(horizontal.findAll('.wd-step__content')[0].classes()).toContain('is-center')
    expect((horizontal.findAll('.wd-step__title')[0].element as HTMLElement).style.textAlign).toBe('center')
    expect(css(horizontal.findAll('.wd-step__header')[0].element, 'justify-content')).toBe('center')
    const plain = mountThree(1)
    await flush()
    expect(css(plain.findAll('.wd-step__header')[0].element, 'justify-content')).toBe('')

    const vertical = mountThree(1, { vertical: true, alignCenter: true })
    await flush()
    expect(vertical.findAll('.wd-step')[0].classes()).not.toContain('is-center')
    expect((vertical.findAll('.wd-step__title')[0].element as HTMLElement).style.textAlign).toBe('left')
  })
})

describe('连接线几何与状态颜色', () => {
  it('横向普通连线从指示器右侧加间距开始，纵向连线缩放到亚像素宽度', async () => {
    const horizontal = mountThree(1)
    await flush()
    const line = horizontal.find('.wd-step__line')
    expect(css(line.element, 'left')).toBe('26px')
    expect(css(line.element, 'right')).toBe('8px')
    expect(css(line.element, 'height')).toBe(light['stroke-main'])
    expect(css(line.element, 'background-color')).toBe(normalize('background-color', light['primary-6']))

    const centered = mountThree(1, { alignCenter: true })
    await flush()
    expect(css(centered.find('.wd-step__line').element, 'left')).toBe('calc(50% + 17px)')

    const centeredDot = mountThree(1, { alignCenter: true, dot: true })
    await flush()
    expect(css(centeredDot.find('.wd-step__line').element, 'left')).toBe('calc(50% + 13px)')

    const vertical = mountThree(1, { vertical: true })
    await flush()
    const verticalLine = vertical.find('.wd-step__line')
    expect(css(verticalLine.element, 'top')).toBe('26px')
    expect(css(verticalLine.element, 'bottom')).toBe('8px')
    expect(css(verticalLine.element, 'width')).toBe(light['stroke-main'])
    expect(css(verticalLine.element, 'transform')).toBe('scaleX(0.5)')

    const verticalDot = mountThree(1, { vertical: true, dot: true })
    await flush()
    expect(css(verticalDot.find('.wd-step__line').element, 'top')).toBe('18px')
  })

  it('圆圈与圆点的背景、边框和文字颜色按状态取值，使用真实节点边框', async () => {
    const wrapper = mountThree(1)
    await flush()
    const finishedCircle = stepByTitle(wrapper, 'A').find('.wd-step__circle')
    const processCircle = stepByTitle(wrapper, 'B').find('.wd-step__circle')
    const waitCircle = stepByTitle(wrapper, 'C').find('.wd-step__circle')
    expect(css(finishedCircle.element, 'background-color')).toBe(normalize('background-color', light['primary-1']))
    expect(css(finishedCircle.element, 'border-color')).toBe(normalize('border-color', light['primary-6']))
    expect(css(finishedCircle.element, 'border-width')).toBe(light['stroke-main'])
    expectThemeBackground(css(processCircle.element, 'background-color'), 'step-process-bg', normalize('background-color', light['primary-6']))
    expect(css(processCircle.element, 'border-width')).toBe('')
    expectThemeBackground(css(waitCircle.element, 'background-color'), 'step-circle-bg', normalize('background-color', light['filled-strong']))
    expect(css(stepByTitle(wrapper, 'B').find('.wd-step__circle-text').element, 'color')).toBe(normalize('color', light['text-white']))
    expect(css(stepByTitle(wrapper, 'C').find('.wd-step__circle-text').element, 'color')).toBe(normalize('color', light['text-secondary']))

    const dotWrapper = mountThree(1, { dot: true })
    await flush()
    const finishedDot = stepByTitle(dotWrapper, 'A').find('.wd-step__dot')
    const processDot = stepByTitle(dotWrapper, 'B').find('.wd-step__dot')
    const waitDot = stepByTitle(dotWrapper, 'C').find('.wd-step__dot')
    expect(css(finishedDot.element, 'background-color')).toBe(normalize('background-color', light['primary-3']))
    expect(css(finishedDot.element, 'border-color')).toBe(normalize('border-color', light['primary-6']))
    expect(css(processDot.element, 'background-color')).toBe(normalize('background-color', light['primary-6']))
    expect(css(processDot.element, 'border-color')).toBe(normalize('border-color', light['primary-3']))
    expect(css(waitDot.element, 'background-color')).toBe(normalize('background-color', light['filled-strong']))
    expect(css(waitDot.element, 'border-width')).toBe('')
  })

  it('标题状态色：process 为主色、error 为危险色、wait/finished 为次要文字色', async () => {
    const wrapper = mount(WdSteps, {
      props: { active: 1 },
      slots: {
        default: () => [h(WdStep, { title: '完成' }), h(WdStep, { title: '进行' }), h(WdStep, { title: '失败', status: 'error' })]
      }
    })
    await flush()
    expect(css(stepByTitle(wrapper, '完成').find('.wd-step__title').element, 'color')).toBe(normalize('color', light['text-secondary']))
    expect(css(stepByTitle(wrapper, '进行').find('.wd-step__title').element, 'color')).toBe(normalize('color', light['primary-6']))
    expect(css(stepByTitle(wrapper, '失败').find('.wd-step__title').element, 'color')).toBe(normalize('color', light['danger-main']))
  })
})

describe('主题：浅暗与局部主色覆盖落到具体节点', () => {
  it('dark 主题重新解析 circle/dot/title/line 的颜色，不只改根属性', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: {
        default: () =>
          h(WdSteps, { active: 1, dot: true }, { default: () => [h(WdStep, { title: 'A' }), h(WdStep, { title: 'B' }), h(WdStep, { title: 'C' })] })
      }
    })
    await flush()
    expect(css(stepByTitle(wrapper, 'C').find('.wd-step__dot').element, 'background-color')).toBe(
      normalize('background-color', dark['filled-strong'])
    )
    expect(css(stepByTitle(wrapper, 'A').find('.wd-step__dot').element, 'background-color')).toBe(normalize('background-color', dark['primary-3']))
    expect(css(stepByTitle(wrapper, 'B').find('.wd-step__dot').element, 'border-color')).toBe(normalize('border-color', dark['primary-3']))
    expect(css(stepByTitle(wrapper, 'B').find('.wd-step__title').element, 'color')).toBe(normalize('color', dark['primary-6']))
    expect(css(wrapper.find('.wd-step__line').element, 'background-color')).toBe(normalize('background-color', dark['primary-6']))
  })

  it('局部 blue6 覆盖同时影响圆圈、点、图标、标题和连接线', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { blue6: '#123456' } },
      slots: {
        default: () => h(WdSteps, { active: 1 }, { default: () => [h(WdStep, { title: 'A' }), h(WdStep, { title: 'B' }), h(WdStep, { title: 'C' })] })
      }
    })
    await flush()
    expectThemeBackground(
      css(stepByTitle(wrapper, 'B').find('.wd-step__circle').element, 'background-color'),
      'step-process-bg',
      normalize('background-color', '#123456')
    )
    expect(css(stepByTitle(wrapper, 'B').find('.wd-step__title').element, 'color')).toBe(normalize('color', '#123456'))
    expect(css(wrapper.find('.wd-step__line').element, 'background-color')).toBe(normalize('background-color', '#123456'))
    expect(css(stepByTitle(wrapper, 'A').find('.wd-step__circle').element, 'border-color')).toBe(normalize('border-color', '#123456'))

    const withIcon = mount(WdConfigProvider, {
      props: { themeVars: { blue6: '#123456' } },
      slots: {
        default: () => h(WdSteps, { active: 1 }, { default: () => [h(WdStep, { icon: 'settings' }), h(WdStep), h(WdStep)] })
      }
    })
    await flush()
    expect(css(withIcon.find('.wd-step__indicator .wd-icon__glyph').element, 'color')).toBe(normalize('color', '#123456'))
  })
})

interface ProbeRecord {
  revision: string
  emit: (values: Record<string, string>, revision?: string) => void
}

/** 用桩替换公共探针，只验证「回执 → 最终色」的接线与 revision 保护，不冒充真实渲染。 */
function probeCollector() {
  const probes: ProbeRecord[] = []
  const Resolver = defineComponent({
    props: { properties: { type: Array, default: () => [] }, revision: { type: String, default: '' } },
    setup(props, { emit }) {
      probes.push({ revision: props.revision as string, emit: (values, revision) => emit('resolved', values, revision) })
      return () => null
    }
  })
  return { probes, Resolver }
}

describe('Step 圆内默认图标最终色适配（finished/error 无 text 节点）', () => {
  const finishedKey = 'step.circle-text|step-circle-text-finished-color|color|.wd-step__circle-text--finished'
  const errorKey = 'step.circle-text|step-error-color|color|.wd-step__circle-text--error'
  afterEach(() => enabledKeys.clear())
  function mountIcon(status: 'finished' | 'error' | 'wait' | 'process', options: Record<string, unknown> = {}) {
    const { probes, Resolver } = probeCollector()
    const wrapper = mount(WdStep, {
      props: { status, title: 'A', ...options },
      global: { stubs: { WotStyleResolver: Resolver } }
    })
    return { wrapper, probes }
  }
  const glyphColor = (wrapper: VueWrapper) => css(wrapper.find('.wd-icon__glyph').element, 'color')

  it('finished 的探针回执改写到 wd-icon glyph 的最终色，图标带字面基础类', async () => {
    enabledKeys.add(finishedKey)
    const { wrapper, probes } = mountIcon('finished')
    await flush()
    expect(probes).toHaveLength(1)
    expect(probes[0].revision).toContain('step-circle-text-finished-color')
    // 图标用独立的 circle-icon 字面类承接 outputs 登记；circle-text 仍只属于序号文字。
    expect(wrapper.find('.wd-icon').classes()).toContain('wd-step__circle-icon')
    expect(wrapper.find('.wd-icon').classes()).not.toContain('wd-step__circle-text')
    probes[0].emit({ color: 'rgb(1, 2, 3)' }, probes[0].revision)
    await flush()
    expect(glyphColor(wrapper)).toBe(normalize('color', 'rgb(1, 2, 3)'))
  })

  it('旧 revision 的回执被拒绝，不覆盖当前主题值', async () => {
    enabledKeys.add(finishedKey)
    const { wrapper, probes } = mountIcon('finished')
    await flush()
    const current = glyphColor(wrapper)
    expect(current).toBe(normalize('color', light['step-circle-text-finished-color']))
    probes[0].emit({ color: 'rgb(9, 9, 9)' }, 'stale-revision')
    await flush()
    expect(glyphColor(wrapper)).toBe(current)
  })

  it('error 的探针回执同样改变 glyph 最终色', async () => {
    enabledKeys.add(errorKey)
    const { wrapper, probes } = mountIcon('error')
    await flush()
    expect(probes).toHaveLength(1)
    expect(probes[0].revision).toContain('step-error-color')
    probes[0].emit({ color: 'rgb(4, 5, 6)' }, probes[0].revision)
    await flush()
    expect(glyphColor(wrapper)).toBe(normalize('color', 'rgb(4, 5, 6)'))
  })

  it('wait/process、dot、自定义 icon 与 icon 插槽都不创建探针', async () => {
    enabledKeys.add(finishedKey)
    enabledKeys.add(errorKey)
    for (const status of ['wait', 'process'] as const) {
      const { probes } = mountIcon(status)
      await flush()
      expect(probes).toHaveLength(0)
    }
    const custom = mountIcon('finished', { icon: 'settings' })
    await flush()
    expect(custom.probes).toHaveLength(0)
    const slot = probeCollector()
    mount(WdStep, {
      props: { status: 'finished', title: 'A' },
      slots: { icon: () => h('text', 'X') },
      global: { stubs: { WotStyleResolver: slot.Resolver } }
    })
    await flush()
    expect(slot.probes).toHaveLength(0)
    const dot = probeCollector()
    mount(WdSteps, {
      props: { active: 0, dot: true },
      slots: { default: () => [h(WdStep, { title: 'A' }), h(WdStep, { title: 'B' })] },
      global: { stubs: { WotStyleResolver: dot.Resolver } }
    })
    await flush()
    expect(dot.probes).toHaveLength(0)
  })

  it('关闭 CSS 时图标仍是当前 themeVars 的具体值', async () => {
    const { wrapper, probes } = mountIcon('finished')
    await flush()
    expect(probes).toHaveLength(0)
    expect(glyphColor(wrapper)).toBe(normalize('color', light['step-circle-text-finished-color']))
    const themed = mount(WdConfigProvider, {
      props: { themeVars: { stepCircleTextFinishedColor: '#123456' } },
      slots: { default: () => h(WdStep, { status: 'finished', title: 'A' }) }
    })
    await flush()
    expect(css(themed.find('.wd-icon__glyph').element, 'color')).toBe(normalize('color', '#123456'))
    const { wrapper: errorStep } = mountIcon('error')
    await flush()
    expect(glyphColor(errorStep)).toBe(normalize('color', light['step-error-color']))
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import InputNumberPage from '../pages/input-number/index.uvue'
import WdInputNumber from '../uni_modules/wot-ui-x/components/wd-input-number/wd-input-number.vue'
import { INPUT_NUMBER_ASYNC_DELAY, createInputNumberDemo } from '../pages/input-number/demo-state'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = { components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub } }

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

const EXPECTED_GROUPS = ['组件类型', '组件状态', '组件变体', '组件样式', '特殊用法', 'uni-app x 扩展与验证']
const EXPECTED_ITEMS = [
  '基本使用',
  '禁用',
  '禁用输入框',
  '禁用减号按钮',
  '禁用加号按钮',
  '圆角样式',
  '设置步长',
  '限制最大最小值',
  '设置小数精度',
  '输入严格为步数的倍数',
  '严格步进+边界限制',
  '修改输入框宽度',
  '无输入框',
  '允许空值，并设置 placeholder',
  '非允许空值但可临时删除',
  '键盘弹起不上推页面',
  '非立即更新模式',
  '初始化时自动修正',
  '异步变更',
  '长按加减',
  '异常步进与精度的确定性保护'
]

function mountPage() {
  return mount(InputNumberPage, { global: pageGlobal })
}

describe('InputNumber Demo 页面结构（仅逻辑与 DOM，不证明原生渲染/路由）', () => {
  it('分组与条目顺序逐项对齐旧 uni-app/src/subPages/inputNumber/Index.vue', () => {
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(EXPECTED_GROUPS)
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual(EXPECTED_ITEMS)
    expect(wrapper.findAllComponents(WdInputNumber)).toHaveLength(36)
  })

  it('旧完整 Demo 的初值：range 由 1 修正为 3，updateOnInit 修正为 4，其余保持旧值', async () => {
    const wrapper = mountPage()
    await flush()
    // 按旧页声明顺序定位：0-3 基础、4-7 禁用、8 禁用输入、9-10 减号、11-12 加号、
    // 13-16 圆角、17 步长、18 范围、19 精度、20 严格步数、21 严格边界、22 宽度、
    // 23 无输入框、24 allowNull、25 临时删除、26 上推、27 立即、28 非立即、
    // 29 自动修正、30 不修正、31 异步、32 长按、33-35 边界诊断。
    const numbers = wrapper.findAllComponents(WdInputNumber)
    const range = numbers[18]
    expect(range.props('modelValue')).toBe(3)
    expect(range.get('input').element.value).toBe('3')

    const strictBounds = numbers[21]
    expect(strictBounds.props('modelValue')).toBe(4)
    expect(strictBounds.get('input').element.value).toBe('4')

    const fixOn = numbers[29]
    const fixOff = numbers[30]
    expect(fixOn.props('updateOnInit')).toBe(true)
    expect(fixOn.props('modelValue')).toBe(4)
    expect(fixOn.get('input').element.value).toBe('4')
    expect(fixOff.props('updateOnInit')).toBe(false)
    expect(fixOff.props('modelValue')).toBe(1)
    expect(fixOff.get('input').element.value).toBe('1')

    const allowNull = numbers[24]
    expect(allowNull.props('allowNull')).toBe(true)
    expect(allowNull.props('modelValue')).toBe('')
    expect(allowNull.get('input').element.value).toBe('')

    const disabled = numbers.filter((item) => item.props('disabled') === true)
    expect(disabled).toHaveLength(4)
    expect(disabled.every((item) => item.props('modelValue') === 2)).toBe(true)
  })

  it('严格步进示例说明与旧源码的半值取整一致', () => {
    const wrapper = mountPage()
    const labels = wrapper.findAll('.page-input-number__label').map((item) => item.text())
    expect(labels).toContain('值：4（步进值 2，最小值 3，最大值 15）')
    const tips = wrapper.findAll('.page-input-number__tip-text').map((item) => item.text())
    expect(tips).toContain('输入 1 → 4（≥3 的最小 2 的倍数）')
    expect(tips).toContain('输入 5 → 6（最接近的 2 的倍数）')
    expect(tips).toContain('输入 17 → 14（≤15 的最大 2 的倍数）')
    expect(tips).toContain('尝试删除输入框中的所有内容，然后点击其他地方失焦')
  })

  it('主题、圆角、宽度与无输入框示例使用与旧页相同的 props', () => {
    const wrapper = mountPage()
    const numbers = wrapper.findAllComponents(WdInputNumber)
    expect(numbers.filter((item) => item.props('theme') === 'primary').length).toBeGreaterThanOrEqual(4)
    expect(numbers.filter((item) => item.props('theme') === 'outline').length).toBeGreaterThanOrEqual(3)
    expect(numbers.filter((item) => item.props('theme') === 'outline-split').length).toBeGreaterThanOrEqual(3)
    expect(numbers.filter((item) => item.props('round') === true)).toHaveLength(4)
    expect(numbers.filter((item) => item.props('withoutInput') === true)).toHaveLength(1)
    expect(numbers.filter((item) => item.props('adjustPosition') === false)).toHaveLength(1)
    expect(numbers.filter((item) => item.props('inputWidth') === '70px')).toHaveLength(2)
    expect(numbers.filter((item) => item.props('precision') === 1 && item.props('step') === 0.1)).toHaveLength(1)
    expect(numbers.filter((item) => item.props('immediateChange') === false)).toHaveLength(1)
    expect(numbers.filter((item) => item.props('longPress') === true)).toHaveLength(1)
  })

  it('点击基础示例的加号：页面值推进且记录 change', async () => {
    const wrapper = mountPage()
    await flush()
    const first = wrapper.findAllComponents(WdInputNumber)[0]
    await first.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(first.props('modelValue')).toBe(2)
    expect(first.get('input').element.value).toBe('2')
  })
})

describe('InputNumber Demo 异步变更与长按', () => {
  it('异步变更展示“正在更新到{目标值}”，500ms 后才更新且状态清除', async () => {
    vi.useFakeTimers()
    const wrapper = mountPage()
    await flush()
    const numbers = wrapper.findAllComponents(WdInputNumber)
    const asyncNumber = numbers.find((item) => typeof item.props('beforeChange') === 'function')
    expect(asyncNumber).toBeTruthy()
    await asyncNumber!.get('input').trigger('input', { detail: { value: '2' } })
    await flush()
    expect(wrapper.get('.page-input-number__async').text()).toBe('正在更新到2')
    expect(asyncNumber!.props('modelValue')).toBe(1)

    await vi.advanceTimersByTimeAsync(INPUT_NUMBER_ASYNC_DELAY - 1)
    await flush()
    expect(wrapper.get('.page-input-number__async').text()).toBe('正在更新到2')
    expect(asyncNumber!.props('modelValue')).toBe(1)

    await vi.advanceTimersByTimeAsync(1)
    await flush()
    expect(wrapper.find('.page-input-number__async').exists()).toBe(false)
    expect(asyncNumber!.props('modelValue')).toBe(2)
    expect(asyncNumber!.get('input').element.value).toBe('2')
  })

  it('长按加减示例按 600ms 起步，松手后的 click 不额外步进', async () => {
    vi.useFakeTimers()
    const wrapper = mountPage()
    await flush()
    const longPressNumber = wrapper.findAllComponents(WdInputNumber).find((item) => item.props('longPress') === true)
    expect(longPressNumber).toBeTruthy()
    const add = longPressNumber!.get('.wd-input-number__add')
    await add.trigger('touchstart')
    await vi.advanceTimersByTimeAsync(600)
    await flush()
    expect(longPressNumber!.props('modelValue')).toBe(2)
    await add.trigger('touchend')
    await add.trigger('click')
    await flush()
    expect(longPressNumber!.props('modelValue')).toBe(2)
  })
})

describe('InputNumber Demo 状态机', () => {
  it('初值与旧页逐项一致', () => {
    const demo = createInputNumberDemo()
    expect([
      demo.themeDefault.value,
      demo.themePrimary.value,
      demo.themeOutlineSplit.value,
      demo.themeOutline.value,
      demo.disabled.value,
      demo.disableInput.value,
      demo.disableMinusDefault.value,
      demo.disableMinusPrimary.value,
      demo.disablePlusDefault.value,
      demo.disablePlusPrimary.value,
      demo.roundDefault.value,
      demo.roundPrimary.value,
      demo.roundOutlineSplit.value,
      demo.roundOutline.value,
      demo.step.value,
      demo.range.value,
      demo.precision.value,
      demo.stepStrict.value,
      demo.strictBounds.value,
      demo.inputWidth.value,
      demo.withoutInput.value,
      demo.allowNull.value,
      demo.tempEmpty.value,
      demo.adjustPosition.value,
      demo.immediate.value,
      demo.notImmediate.value,
      demo.updateOnInit.value,
      demo.noUpdateOnInit.value,
      demo.asyncChange.value,
      demo.longPress.value
    ]).toEqual([1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, '1.2', 1, 4, 2, 1, '', 1, 1, 1, 1, 1, 1, 1, 1])
    expect(INPUT_NUMBER_ASYNC_DELAY).toBe(500)
  })

  it('异步状态在 500ms 后清除，多次调用以最后的目标值为准', async () => {
    vi.useFakeTimers()
    const demo = createInputNumberDemo()
    const first = demo.beforeChange(2)
    expect(demo.asyncStatus.value).toBe('正在更新到2')
    await vi.advanceTimersByTimeAsync(300)
    const second = demo.beforeChange(3)
    expect(demo.asyncStatus.value).toBe('正在更新到3')
    await vi.advanceTimersByTimeAsync(200)
    await expect(first).resolves.toBe(true)
    // 较旧的请求结束时不抢先清掉最新目标的状态。
    expect(demo.asyncStatus.value).toBe('正在更新到3')
    await vi.advanceTimersByTimeAsync(300)
    await expect(second).resolves.toBe(true)
    expect(demo.asyncStatus.value).toBe('')
  })

  it('dispose 清理定时器与状态；change 记录只保存载荷值', async () => {
    vi.useFakeTimers()
    const demo = createInputNumberDemo()
    void demo.beforeChange(5)
    demo.handleChange({ value: 6 })
    demo.handleChange({ value: '' })
    expect(demo.changes).toEqual([{ value: 6 }, { value: '' }])
    demo.dispose()
    expect(demo.asyncStatus.value).toBe('')
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(1000)
    expect(demo.asyncStatus.value).toBe('')
  })
})

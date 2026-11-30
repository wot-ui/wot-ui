import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdInputNumber from '../uni_modules/wot-ui-x/components/wd-input-number/wd-input-number.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'

enableAutoUnmount(afterEach)

it('主题线宽原值减半，空值和无效值回退，并随覆盖更新图形偏移', async () => {
  const themeVars = ref({ inputNumberIconSize: '20px', inputNumberIconWeight: '3px' })
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(WdConfigProvider, { themeVars: themeVars.value }, () => h(WdInputNumber, { modelValue: 1 }))
    })
  )
  const cases = [
    ['3px', '1.5px', '9.25px'],
    ['4px', '2px', '9px'],
    ['0px', '0px', '10px'],
    ['4rpx', '2px', '9px'],
    ['4rem', '2px', '9px'],
    ['', '1.5px', '9.25px'],
    ['invalid', '1.5px', '9.25px'],
    ['Infinity', '1.5px', '9.25px'],
    ['calc(4px + 2px)', '1.5px', '9.25px']
  ] as const
  for (const [input, weight, offset] of cases) {
    themeVars.value = { inputNumberIconSize: '20px', inputNumberIconWeight: input }
    await flush()
    const lines = wrapper.findAll('.wd-input-number__line-h')
    expect(lines).toHaveLength(2)
    for (const line of lines) {
      expect((line.element as HTMLElement).style.height, input).toBe(weight)
      expect((line.element as HTMLElement).style.top, input).toBe(offset)
    }
    const vertical = wrapper.get('.wd-input-number__line-v').element as HTMLElement
    expect(vertical.style.width, input).toBe(weight)
    expect(vertical.style.left, input).toBe(offset)
  }
})

afterEach(() => {
  vi.useRealTimers()
})

type Value = string | number

/** 用 render 函数模拟 v-model，避免依赖运行时模板编译。 */
function mountControlled(initial: Value, extra: Record<string, unknown> = {}) {
  const value = ref<Value>(initial)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(WdInputNumber, {
            ...extra,
            modelValue: value.value,
            'onUpdate:modelValue': (next: Value) => {
              value.value = next
            }
          })
      }
    })
  )
  return { wrapper, number: wrapper.findComponent(WdInputNumber), value }
}

function mountStatic(initial: Value, extra: Record<string, unknown> = {}) {
  return mount(WdInputNumber, { props: { modelValue: initial, ...extra } })
}

async function flush() {
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

function deferred() {
  let resolve!: (value: boolean) => void
  let reject!: (error?: unknown) => void
  const promise = new Promise<boolean>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function type(number: ReturnType<typeof mount> | any, value: string) {
  await number.get('input').trigger('input', { detail: { value } })
  await flush()
}

/** jsdom 的 focus/blur 是 UIEvent，detail 只读；直接派发 CustomEvent 承载原生桥接载荷。 */
async function dispatchDetail(target: any, eventName: string, value: string | Record<string, unknown>) {
  const detail = typeof value === 'string' ? { value } : value
  target.element.dispatchEvent(new CustomEvent(eventName, { detail }))
  await flush()
}

async function blur(number: any, value: string) {
  await dispatchDetail(number.get('input'), 'blur', value)
}

/** VTU 会把原生 input 事件也记录进 emitted；比较组件事件顺序时排除它。 */
function eventNames(number: any) {
  return Object.keys(number.emitted()).filter((name) => name !== 'input')
}

describe('InputNumber 渲染与结构（原生键盘/焦点另行验收）', () => {
  it('input 是叶子；外层 view 承载样式，加减按钮为兄弟节点', () => {
    const { number } = mountControlled(1, { customClass: 'my-class', customStyle: 'background: red;' })
    expect(number.classes()).toEqual(expect.arrayContaining(['wd-input-number', 'wd-input-number--default', 'my-class']))
    expect(number.attributes('style')).toContain('background: red;')
    const input = number.get('input')
    expect(input.element.children).toHaveLength(0)
    expect(input.element.parentElement?.classList.contains('wd-input-number__inner')).toBe(true)
    expect(number.findAll('.wd-input-number__action')).toHaveLength(2)
    expect(number.get('.wd-input-number__sub').element.children.length).toBeGreaterThan(0)
    expect(number.get('.wd-input-number__add').findAll('.wd-input-number__line-h, .wd-input-number__line-v').length).toBe(2)
  })

  it('原生属性透传：type / placeholder / adjust-position / disabled', () => {
    const { number } = mountControlled(1, { inputType: 'number', placeholder: '请输入', adjustPosition: false })
    const input = number.get('input')
    expect(input.attributes('type')).toBe('number')
    expect(input.attributes('placeholder')).toBe('请输入')
    expect(input.attributes('adjust-position')).toBe('false')
    const disabled = mountStatic(1, { disabled: true })
    expect(disabled.get('input').element.disabled).toBe(true)
    const inputDisabled = mountStatic(1, { disableInput: true })
    expect(inputDisabled.get('input').element.disabled).toBe(true)
  })

  it('withoutInput 移除 input，仍保留可操作按钮', async () => {
    const { number } = mountControlled(1, { withoutInput: true, step: 2 })
    expect(number.find('input').exists()).toBe(false)
    expect(number.classes()).toContain('is-without-input')
    await number.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(number.emitted('update:modelValue')).toEqual([[3]])
  })

  it('inputWidth 数字补 px、带单位字符串原样使用', () => {
    expect(mountStatic(1, { inputWidth: 70 }).get('input').element.style.width).toBe('70px')
    expect(mountStatic(1, { inputWidth: '90px' }).get('input').element.style.width).toBe('90px')
    expect(mountStatic(1).get('input').element.style.width).toBe('36px')
  })

  it('precision 决定显示格式：0 为数字，>0 为定点字符串', () => {
    expect(mountStatic(5).get('input').element.value).toBe('5')
    expect(mountStatic(1, { precision: 1 }).get('input').element.value).toBe('1.0')
    expect(mountStatic(1, { precision: 2 }).get('input').element.value).toBe('1.00')
    expect(mountStatic('1.2', { precision: 1 }).get('input').element.value).toBe('1.2')
  })
})

describe('InputNumber 初始化修正', () => {
  it('updateOnInit=true 只在格式化结果不同时发一次 update，不发 change', () => {
    const wrapper = mountStatic(1, { min: 3, max: 15, step: 2, stepStrictly: true })
    expect(wrapper.emitted('update:modelValue')).toEqual([[4]])
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.get('input').element.value).toBe('4')
  })

  it('precision>0 的初始化回写载荷是格式化字符串（旧行为）', () => {
    const wrapper = mountStatic(1, { precision: 1 })
    expect(wrapper.emitted('update:modelValue')).toEqual([['1.0']])
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.get('input').element.value).toBe('1.0')
  })

  it('同值与 allowNull 空串不触发初始化回写', () => {
    expect(mountStatic(4, { min: 3, max: 15, step: 2, stepStrictly: true }).emitted('update:modelValue')).toBeUndefined()
    const empty = mountStatic('', { allowNull: true })
    expect(empty.emitted('update:modelValue')).toBeUndefined()
    expect(empty.get('input').element.value).toBe('')
  })

  it('updateOnInit=false 只格式化显示，不修正值也不回写', () => {
    const wrapper = mountStatic(1, { min: 3, max: 15, step: 2, stepStrictly: true, updateOnInit: false })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.get('input').element.value).toBe('1')
    const decimal = mountStatic(1, { precision: 2, updateOnInit: false })
    expect(decimal.emitted('update:modelValue')).toBeUndefined()
    expect(decimal.get('input').element.value).toBe('1.00')
  })
})

describe('InputNumber 按钮、步进与边界', () => {
  it('正常提交顺序为 update 在前、change 在后，载荷为 number', async () => {
    const { number, value } = mountControlled(1, { step: 1 })
    await number.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(Object.keys(number.emitted())).toEqual(['update:modelValue', 'change'])
    expect(number.emitted('update:modelValue')).toEqual([[2]])
    expect(number.emitted('change')).toEqual([[{ value: 2 }]])
    expect(value.value).toBe(2)
    expect(number.get('input').element.value).toBe('2')
    await number.get('.wd-input-number__sub').trigger('click')
    await flush()
    expect(value.value).toBe(1)
  })

  it('precision=1 / step=0.1 连续步进不出现浮点误差', async () => {
    const { number, value } = mountControlled('1.2', { precision: 1, step: 0.1 })
    for (let index = 0; index < 3; index++) {
      await number.get('.wd-input-number__add').trigger('click')
      await flush()
    }
    expect(value.value).toBe(1.5)
    expect(number.get('input').element.value).toBe('1.5')
    expect(number.emitted('update:modelValue')).toEqual([[1.3], [1.4], [1.5]])
  })

  it('严格步进+边界：输入 1→4、17→14，网格按 0 的倍数计算', async () => {
    const { number, value } = mountControlled(4, { min: 3, max: 15, step: 2, stepStrictly: true })
    await type(number, '1')
    expect(value.value).toBe(4)
    expect(number.get('input').element.value).toBe('4')
    await type(number, '17')
    expect(value.value).toBe(14)
    expect(number.get('input').element.value).toBe('14')
  })

  it('边界处按钮禁用且点击不产生事件', async () => {
    const max = mountStatic(5, { max: 5 })
    expect(max.get('.wd-input-number__add').classes()).toContain('is-disabled')
    await max.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(max.emitted('update:modelValue')).toBeUndefined()
    const min = mountStatic(1, { min: 1 })
    expect(min.get('.wd-input-number__sub').classes()).toContain('is-disabled')
    await min.get('.wd-input-number__sub').trigger('click')
    await flush()
    expect(min.emitted('update:modelValue')).toBeUndefined()
  })

  it('禁用输入不等于禁用按钮；disableMinus/disablePlus 相互独立', async () => {
    const inputOnly = mountStatic(5, { disableInput: true })
    await inputOnly.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(inputOnly.emitted('update:modelValue')).toEqual([[6]])

    const minus = mountStatic(5, { disableMinus: true })
    expect(minus.get('.wd-input-number__sub').classes()).toContain('is-disabled')
    await minus.get('.wd-input-number__sub').trigger('click')
    await minus.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(minus.emitted('update:modelValue')).toEqual([[6]])

    const plus = mountStatic(5, { disablePlus: true })
    await plus.get('.wd-input-number__add').trigger('click')
    await plus.get('.wd-input-number__sub').trigger('click')
    await flush()
    expect(plus.emitted('update:modelValue')).toEqual([[4]])
  })

  it('disabled 同时禁用输入与加减，样式与事件都不生效', async () => {
    const wrapper = mountStatic(5, { disabled: true })
    expect(wrapper.get('input').element.disabled).toBe(true)
    expect(wrapper.get('.wd-input-number__sub').classes()).toContain('is-disabled')
    expect(wrapper.get('.wd-input-number__add').classes()).toContain('is-disabled')
    await wrapper.get('.wd-input-number__add').trigger('click')
    await wrapper.get('.wd-input-number__sub').trigger('click')
    await type(wrapper.findComponent(WdInputNumber), '9')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('InputNumber 输入中间态与失焦', () => {
  it('临时空串允许停留，失焦修正为最小值并保持原始 blur 载荷', async () => {
    const { number, value } = mountControlled(5, { min: 1 })
    await type(number, '')
    expect(number.get('input').element.value).toBe('')
    expect(number.emitted('update:modelValue')).toBeUndefined()
    await blur(number, '')
    expect(value.value).toBe(1)
    expect(number.emitted('update:modelValue')).toEqual([[1]])
    expect(number.emitted('change')).toEqual([[{ value: 1 }]])
    expect(number.emitted('blur')).toEqual([[{ value: '' }]])
    expect(number.get('input').element.value).toBe('1')
  })

  it('小数、负号、小数点结尾等中间态不会被一次输入强制修正', async () => {
    const { number } = mountControlled('5.00', { precision: 2 })
    await type(number, '1.')
    expect(number.get('input').element.value).toBe('1.')
    await type(number, '-.')
    expect(number.get('input').element.value).toBe('-0.')
    await type(number, '-')
    expect(number.get('input').element.value).toBe('-')
    expect(number.emitted('update:modelValue')).toBeUndefined()
    await blur(number, '-')
    expect(number.emitted('update:modelValue')).toEqual([[1]])
    expect(number.emitted('blur')).toEqual([[{ value: '-' }]])
    expect(number.get('input').element.value).toBe('1.00')
  })

  it('immediateChange=false 时输入不提交，失焦和按钮才提交', async () => {
    const { number, value } = mountControlled(1, { immediateChange: false })
    await type(number, '5')
    expect(number.get('input').element.value).toBe('5')
    expect(value.value).toBe(1)
    expect(number.emitted('update:modelValue')).toBeUndefined()
    await blur(number, '5')
    expect(value.value).toBe(5)
    expect(number.emitted('update:modelValue')).toEqual([[5]])
  })

  it('allowNull 空串即时提交空串，数据载荷为 ""', async () => {
    const { number, value } = mountControlled(1, { allowNull: true, precision: 0 })
    await type(number, '')
    expect(value.value).toBe('')
    expect(number.emitted('update:modelValue')).toEqual([['']])
    expect(number.emitted('change')).toEqual([[{ value: '' }]])
  })

  it('非数字字符被清理，同值输入只刷新显示不发事件', async () => {
    const { number } = mountControlled(5)
    await type(number, 'abc5def')
    expect(number.get('input').element.value).toBe('5')
    expect(number.emitted('update:modelValue')).toBeUndefined()
  })

  it('focus 转发原生 detail，blur 载荷是原始输入而不是校正值', async () => {
    const { number } = mountControlled(5)
    await dispatchDetail(number.get('input'), 'focus', { value: '5', height: 220 })
    expect(number.emitted('focus')).toEqual([[{ value: '5', height: 220 }]])
    await blur(number, '7.6')
    expect(number.emitted('blur')).toEqual([[{ value: '7.6' }]])
    expect(number.emitted('update:modelValue')).toEqual([[8]])
    // 同步提交时 update/change 先于 blur；异步拦截时 blur 先（见异步用例）。
    expect(eventNames(number).filter((name) => name !== 'focus')).toEqual(['update:modelValue', 'change', 'blur'])
  })

  it('precision=0 时负号与小数点仍可停留，失焦才修正', async () => {
    const { number } = mountControlled(5)
    await type(number, '-')
    expect(number.get('input').element.value).toBe('-')
    await type(number, '.')
    expect(number.get('input').element.value).toBe('.')
    expect(number.emitted('update:modelValue')).toBeUndefined()
    await blur(number, '.')
    expect(number.emitted('update:modelValue')).toEqual([[1]])
    expect(number.get('input').element.value).toBe('1')
  })

  it('纯负号中间态按旧版直接回到最小值，不叠加步长', async () => {
    const { number, value } = mountControlled('5.00', { precision: 2 })
    await type(number, '-')
    expect(number.get('input').element.value).toBe('-')
    expect(number.emitted('update:modelValue')).toBeUndefined()
    await number.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(value.value).toBe(1)
    expect(number.emitted('update:modelValue')).toEqual([[1]])
    expect(number.get('input').element.value).toBe('1.00')
  })
})

describe('InputNumber beforeChange 与异步乱序', () => {
  it('同步返回 false 阻止提交并恢复已接受显示', async () => {
    const { number, value } = mountControlled(5, { beforeChange: () => false })
    await type(number, '7')
    expect(value.value).toBe(5)
    expect(number.emitted('update:modelValue')).toBeUndefined()
    expect(number.get('input').element.value).toBe('5')
  })

  it('同步抛错按拒绝处理，不向外抛异常', async () => {
    const beforeChange = vi.fn(() => {
      throw new Error('boom')
    })
    const { number } = mountControlled(5, { beforeChange })
    await type(number, '7')
    expect(beforeChange).toHaveBeenCalledWith(7)
    expect(number.emitted('update:modelValue')).toBeUndefined()
    expect(number.get('input').element.value).toBe('5')
  })

  it('异步拦截完成晚于 blur：blur 先发，update/change 后发且载荷不变', async () => {
    const gate = deferred()
    const beforeChange = vi.fn(() => gate.promise)
    const { number, value } = mountControlled('1.0', { precision: 1, immediateChange: false, beforeChange })
    await type(number, '2.')
    await blur(number, '2.')
    expect(beforeChange).toHaveBeenCalledWith(2)
    expect(eventNames(number)).toEqual(['blur'])
    expect(number.emitted('blur')).toEqual([[{ value: '2.' }]])
    gate.resolve(true)
    await flush()
    expect(value.value).toBe(2)
    expect(number.emitted('update:modelValue')).toEqual([[2]])
    expect(number.emitted('change')).toEqual([[{ value: 2 }]])
    expect(eventNames(number)).toEqual(['blur', 'update:modelValue', 'change'])
    expect(number.get('input').element.value).toBe('2.0')
  })

  it('较旧 Promise 不能覆盖较新输入（latest wins）', async () => {
    const gates: Array<ReturnType<typeof deferred>> = []
    const beforeChange = vi.fn(() => {
      const gate = deferred()
      gates.push(gate)
      return gate.promise
    })
    const { number, value } = mountControlled(1, { beforeChange })
    await type(number, '2')
    await type(number, '3')
    expect(beforeChange).toHaveBeenCalledTimes(2)
    gates[0].resolve(true)
    await flush()
    expect(value.value).toBe(1)
    expect(number.emitted('update:modelValue')).toBeUndefined()
    gates[1].resolve(true)
    await flush()
    expect(value.value).toBe(3)
    expect(number.emitted('update:modelValue')).toEqual([[3]])
    expect(number.get('input').element.value).toBe('3')
  })

  it('异步拒绝不发事件；非聚焦态恢复最近已接受的值', async () => {
    const gate = deferred()
    const { number } = mountControlled(5, { beforeChange: () => gate.promise })
    await type(number, '7')
    gate.resolve(false)
    await flush()
    expect(number.emitted('update:modelValue')).toBeUndefined()
    expect(number.get('input').element.value).toBe('5')
  })

  it('聚焦中拒绝变更时保留用户中间态，失焦后再恢复已接受值', async () => {
    const beforeChange = vi.fn(() => false)
    const { number } = mountControlled(5, { beforeChange })
    await dispatchDetail(number.get('input'), 'focus', '')
    await type(number, '7')
    expect(number.get('input').element.value).toBe('7')
    expect(number.emitted('update:modelValue')).toBeUndefined()
    await blur(number, '7')
    expect(number.get('input').element.value).toBe('5')
  })

  it('异步拒绝时 Promise reject 也按取消处理', async () => {
    const gate = deferred()
    const { number } = mountControlled(5, { beforeChange: () => gate.promise })
    await type(number, '7')
    gate.reject(new Error('rejected'))
    await flush()
    expect(number.emitted('update:modelValue')).toBeUndefined()
    expect(number.get('input').element.value).toBe('5')
  })

  it('外部 modelValue 变化使旧异步任务失效', async () => {
    const gate = deferred()
    const wrapper = mountStatic(1, { beforeChange: () => gate.promise })
    await type(wrapper, '5')
    expect(gate.promise).toBeTruthy()
    await wrapper.setProps({ modelValue: 9 })
    gate.resolve(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.get('input').element.value).toBe('9')
  })

  it('卸载使未完成决策失效，不再发事件', async () => {
    const gate = deferred()
    const wrapper = mountStatic(1, { beforeChange: () => gate.promise })
    await wrapper.get('.wd-input-number__add').trigger('click')
    wrapper.unmount()
    gate.resolve(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('InputNumber 非法 props 的确定性保护', () => {
  it('step=0 按 1 处理，不输出 NaN', async () => {
    const { number, value } = mountControlled(5, { step: 0, min: 3, max: 10 })
    await number.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(value.value).toBe(6)
    expect(number.get('input').element.value).toBe('6')
  })

  it('precision 非整数按 0 处理，初始化修正仍为有限数', () => {
    // 非整数 precision 向下取整（与旧版 toFixed 的整数截断一致）；非数字按 0。
    const fractional = mountStatic('1.6', { precision: '1.5' })
    expect(fractional.emitted('update:modelValue')).toBeUndefined()
    expect(fractional.get('input').element.value).toBe('1.6')
    const invalid = mountStatic('1.6', { precision: 'abc' })
    expect(invalid.emitted('update:modelValue')).toEqual([[2]])
    expect(invalid.get('input').element.value).toBe('2')
  })

  it('min>max 收敛为下界，不产生 NaN/Infinity', async () => {
    const wrapper = mountStatic(5, { min: 10, max: 3 })
    expect(wrapper.emitted('update:modelValue')).toEqual([[10]])
    expect(wrapper.get('input').element.value).toBe('10')
    await wrapper.get('.wd-input-number__add').trigger('click')
    await flush()
    expect(wrapper.get('input').element.value).toBe('10')
  })
})

describe('InputNumber 本轮异步回归', () => {
  it.each(['-', '.', '', '5'])('新输入 %s 作废旧决策，即使它不触发新提交', async (latest) => {
    const gate = deferred()
    const { number, value } = mountControlled(5, { beforeChange: () => gate.promise })
    await type(number, '7')
    await type(number, latest)
    gate.resolve(true)
    await flush()
    expect(value.value).toBe(5)
    expect(number.emitted('change')).toBeUndefined()
    expect(number.get('input').element.value).toBe(latest)
  })

  it('blur 改回已接受值也取消旧异步提交', async () => {
    const gate = deferred()
    const { number, value } = mountControlled(5, { beforeChange: () => gate.promise })
    await type(number, '7')
    await blur(number, '5')
    gate.resolve(true)
    await flush()
    expect(value.value).toBe(5)
    expect(number.emitted('change')).toBeUndefined()
  })
})

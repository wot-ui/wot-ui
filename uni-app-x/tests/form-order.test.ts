import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import { alignOrder, readElementOrder } from '../uni_modules/wot-ui-x/components/wd-form/order'
import type { FormItemElement } from '../uni_modules/wot-ui-x/components/wd-form/order'
import type { FormExpose, FormSchema } from '../uni_modules/wot-ui-x/components/wd-form/types'

enableAutoUnmount(afterEach)

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
/** 微信按注册顺序兼容基线；App/Web 读实际元素树/VNode 顺序。 */
const registrationOrder = platform === 'mp-weixin'
/** 只有 App/Web 分支存在“查询失败必须明确降级”的契约。 */
const queryStrategy = platform === 'app' || platform === 'app-harmony' || platform === 'h5'

const probe = vi.hoisted(() => ({
  element: null as null | (() => string[] | null),
  vnode: null as null | (() => string[] | null),
  calls: 0
}))

vi.mock('../uni_modules/wot-ui-x/components/wd-form/order', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-form/order')>()
  return {
    ...actual,
    readElementOrder: (root: FormItemElement | null) => {
      probe.calls++
      return probe.element ? probe.element() : actual.readElementOrder(root)
    }
  }
})

vi.mock('../uni_modules/wot-ui-x/components/wd-form/order-vnode', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../uni_modules/wot-ui-x/components/wd-form/order-vnode')>()
  return {
    ...actual,
    readVNodeOrder: (instance: Parameters<typeof actual.readVNodeOrder>[0]) => {
      probe.calls++
      return probe.vnode ? probe.vnode() : actual.readVNodeOrder(instance)
    }
  }
})

const global = { components: { WdForm, WdFormItem, WdCell, WdToast } }

async function flush(times = 14) {
  for (let index = 0; index < times; index++) await nextTick()
}

function borders(wrapper: ReturnType<typeof mount>): unknown[] {
  return wrapper.findAllComponents(WdCell).map((cell) => cell.props('border'))
}

function toastText(wrapper: ReturnType<typeof mount>): string {
  const msg = wrapper.find('.wd-toast__msg')
  return msg.exists() ? msg.text() : ''
}

function formVm(wrapper: ReturnType<typeof mount>): FormExpose {
  return wrapper.findComponent({ ref: 'form' }).vm as unknown as FormExpose
}

interface ListOptions {
  items: string[]
  valid?: string[]
  /** model 的完整字段集合；插入项必须事先存在于 model 中，schema 才能为它产出 issue。 */
  universe?: string[]
  errorType?: 'toast' | 'message'
}

function createSchema(valid: string[]): FormSchema {
  return {
    validate: (model) =>
      Object.keys(model)
        .filter((key) => valid.indexOf(key) === -1)
        .map((key) => ({ path: [key], message: `${key} 必填` }))
  }
}

/** 列表宿主：key 稳定，用来观察插入、删除与纯 key 重排在三种策略下的差异。 */
function mountList(options: ListOptions) {
  const schema = createSchema(options.valid || [])
  const model: Record<string, string> = {}
  for (const item of options.universe || options.items) model[item] = ''
  return mount({
    components: global.components,
    template: `
      <wd-form ref="form" :model="model" :schema="schema" :error-type="errorType" border>
        <wd-form-item v-for="item in items" :key="item" :title="item" :prop="item" />
      </wd-form>
    `,
    data() {
      return { model, items: options.items.slice(), schema, errorType: options.errorType || 'toast' }
    }
  })
}

function setItems(wrapper: ReturnType<typeof mount>, items: string[]) {
  ;(wrapper.vm as unknown as { items: string[] }).items = items
}

describe('Form 顺序工具', () => {
  it('readElementOrder 深度优先读取 id/getAttribute，空根返回 null', () => {
    const tree: FormItemElement = {
      id: 'form',
      children: [
        { id: 'a', children: [] },
        { id: '', children: [{ getAttribute: (name: string) => (name === 'id' ? 'b' : null), children: [] }] }
      ]
    }
    expect(readElementOrder(tree)).toEqual(['form', 'a', 'b'])
    expect(readElementOrder(null)).toBeNull()
    expect(readElementOrder({ children: [] } as unknown as FormItemElement)).toEqual([])
  })

  it('alignOrder 只接受本表单注册 id，并区分三类失败', () => {
    expect(alignOrder(['b', 'a'], ['a', 'b'])).toEqual({ ids: ['b', 'a'] })
    expect(alignOrder(['foreign', 'a'], ['a'])).toEqual({ ids: ['a'] })
    expect(alignOrder(null, ['a'])).toEqual({ ids: null, failure: 'query-failed' })
    expect(alignOrder(['a', 'a'], ['a'])).toEqual({ ids: null, failure: 'duplicate-id' })
    expect(alignOrder(['a'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
  })
})

describe('Form 首项边框与顺序策略（契约测试，不证明原生渲染）', () => {
  afterEach(() => {
    probe.element = null
    probe.vnode = null
    probe.calls = 0
  })

  it('基础 A/B/C：首项不画线，后续项画线', async () => {
    const wrapper = mountList({ items: ['a', 'b', 'c'] })
    await flush()
    expect(borders(wrapper)).toEqual([false, true, true])
  })

  it('删除首项后，剩余首项不画线', async () => {
    const wrapper = mountList({ items: ['a', 'b', 'c'] })
    await flush()
    setItems(wrapper, ['b', 'c'])
    await flush()
    expect(borders(wrapper)).toEqual([false, true])
  })

  it('删除后恢复同名项：追加进成员集合，不重建身份', async () => {
    const wrapper = mountList({ items: ['a', 'b', 'c'] })
    await flush()
    setItems(wrapper, ['b', 'c'])
    await flush()
    setItems(wrapper, ['b', 'c', 'a'])
    await flush()
    expect(borders(wrapper)).toEqual([false, true, true])
  })

  it('中间插入新项：三种策略都不影响首项边框', async () => {
    const wrapper = mountList({ items: ['a', 'b', 'c'] })
    await flush()
    setItems(wrapper, ['a', 'd', 'b', 'c'])
    await flush()
    expect(borders(wrapper)).toEqual([false, true, true, true])
  })

  it('纯 key 重排后的首条错误：App/Web 跟随渲染顺序，微信保持注册顺序', async () => {
    const wrapper = mountList({ items: ['a', 'b', 'c'], valid: ['a'] })
    await flush()
    setItems(wrapper, ['c', 'a', 'b'])
    await flush()
    await formVm(wrapper).validate()
    await flush()
    if (registrationOrder) {
      // 注册顺序仍是 a、b、c；a 合法，因此首条错误来自 b。
      expect(toastText(wrapper)).toBe('b 必填')
    } else {
      // 渲染顺序变成 c、a、b；a 合法，因此首条错误来自 c。
      expect(toastText(wrapper)).toBe('c 必填')
    }
  })

  it('中间插入新项后的首条错误：微信追加到末尾，App/Web 按渲染位置', async () => {
    const wrapper = mountList({ items: ['a', 'b', 'c'], valid: ['a'], universe: ['a', 'b', 'c', 'd'] })
    await flush()
    setItems(wrapper, ['a', 'd', 'b', 'c'])
    await flush()
    await formVm(wrapper).validate()
    await flush()
    if (registrationOrder) {
      expect(toastText(wrapper)).toBe('b 必填')
    } else {
      expect(toastText(wrapper)).toBe('d 必填')
    }
  })

  it('重复 prop 只产生一次提示，顺序按首次出现的表单项', async () => {
    const schema: FormSchema = {
      validate: () => [
        { path: ['dup'], message: '重复字段必填' },
        { path: ['x'], message: 'x 必填' }
      ]
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" error-type="toast">
          <wd-form-item title="x" prop="x" />
          <wd-form-item title="dup-1" prop="dup" />
          <wd-form-item title="dup-2" prop="dup" />
        </wd-form>
      `,
      data() {
        return { model: { x: '', dup: '' }, schema }
      }
    })
    await flush()
    await formVm(wrapper).validate()
    await flush()
    expect(toastText(wrapper)).toBe('x 必填')
  })

  it('嵌套 Form 的表单项不参与外层顺序与首条错误', async () => {
    const outerSchema: FormSchema = {
      validate: () => [{ path: ['inner'], message: '内层消息不该出现在外层' }]
    }
    const innerSchema: FormSchema = {
      validate: () => [{ path: ['inner'], message: '内层必填' }]
    }
    const wrapper = mount({
      components: global.components,
      template: `
        <wd-form ref="form" :model="model" :schema="schema" error-type="toast">
          <wd-form-item title="外层" prop="outer" />
          <wd-form ref="innerForm" :model="model" :schema="innerSchema" error-type="message">
            <wd-form-item title="内层" prop="inner" />
          </wd-form>
        </wd-form>
      `,
      data() {
        return { model: { outer: '', inner: '' }, schema: outerSchema, innerSchema }
      }
    })
    await flush()
    const result = await formVm(wrapper).validate()
    expect(result).toEqual({ valid: true, errors: [] })
    await flush()
    expect(toastText(wrapper)).toBe('')
    const innerForm = wrapper.findComponent({ ref: 'innerForm' }).vm as unknown as FormExpose
    const innerResult = await innerForm.validate()
    expect(innerResult.errors.map((error) => error.prop)).toEqual(['inner'])
  })
})

describe('Form 顺序查询失败与恢复', () => {
  afterEach(() => {
    probe.element = null
    probe.vnode = null
    probe.calls = 0
    vi.restoreAllMocks()
  })

  it.skipIf(!queryStrategy)('查询失败时回退注册顺序并告警一次，不把旧顺序当成功', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountList({ items: ['a', 'b', 'c'], valid: ['a'] })
    await flush()
    // 先取得一次真实顺序，制造“曾经成功”的场景。
    expect(probe.calls).toBeGreaterThan(0)
    setItems(wrapper, ['c', 'a', 'b'])
    await flush()
    probe.element = () => null
    probe.vnode = () => null
    setItems(wrapper, ['b', 'a', 'c'])
    await flush(24)
    expect(warn.mock.calls.some((call) => String(call[0]).includes('顺序不可用'))).toBe(true)
    // 回退注册顺序（a、b、c）后，a 合法，首条错误来自 b，而不是失败前最后一次树顺序的 c。
    await formVm(wrapper).validate()
    await flush()
    expect(toastText(wrapper)).toBe('b 必填')
  })

  it.skipIf(!queryStrategy)('不完整结果同样按失败处理', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountList({ items: ['a', 'b'] })
    await flush()
    probe.element = () => ['wd-form-item-unknown']
    probe.vnode = () => ['wd-form-item-unknown']
    setItems(wrapper, ['a', 'b'])
    await flush(24)
    expect(warn.mock.calls.some((call) => String(call[0]).includes('只返回部分已注册成员'))).toBe(true)
    expect(borders(wrapper)).toEqual([false, true])
  })

  it.skipIf(!queryStrategy)('恢复完整查询后重新按真实顺序排序', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountList({ items: ['a', 'b', 'c'], valid: ['a'] })
    await flush()
    probe.element = () => null
    probe.vnode = () => null
    setItems(wrapper, ['c', 'a', 'b'])
    await flush(24)
    expect(warn).toHaveBeenCalled()
    const warnCount = warn.mock.calls.length
    probe.element = null
    probe.vnode = null
    setItems(wrapper, ['c', 'b', 'a'])
    await flush(24)
    // 恢复后不再重复告警，说明顺序重新可信。
    expect(warn.mock.calls.length).toBe(warnCount)
    await formVm(wrapper).validate()
    await flush()
    expect(toastText(wrapper)).toBe('c 必填')
  })

  it.skipIf(queryStrategy)('微信不触发元素树/VNode 查询，顺序始终是注册顺序', async () => {
    const wrapper = mountList({ items: ['a', 'b', 'c'] })
    await flush()
    setItems(wrapper, ['c', 'b', 'a'])
    await flush()
    expect(probe.calls).toBe(0)
    // 微信顺序 = 注册顺序（a、b、c），纯 key 重排不改变注册位置：
    // 首项边框属于注册首个成员 a，因此渲染顺序 c、b、a 上看到的边框是 [true, true, false]。
    expect(borders(wrapper)).toEqual([true, true, false])
  })
})

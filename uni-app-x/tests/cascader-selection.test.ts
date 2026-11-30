import { describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { cascaderProps, type CascaderOption, type CascaderProps } from '../uni_modules/wot-ui-x/components/wd-cascader/types'
import { createCascaderSelection, findCascaderPath } from '../uni_modules/wot-ui-x/components/wd-cascader/selection'

const options = () => [
  {
    value: 0,
    text: '零',
    children: [
      { value: 1, text: '一' },
      { value: 2, text: '二', disabled: true }
    ]
  },
  { value: 'b', text: '乙', children: [{ value: 'c', text: '丙' }] }
]
function setup(overrides: Partial<CascaderProps> = {}) {
  const defaults: Record<string, unknown> = {}
  for (const [name, definition] of Object.entries(cascaderProps)) {
    if (definition && 'default' in definition) {
      defaults[name] = typeof definition.default === 'function' ? definition.default() : definition.default
    }
  }
  const props = reactive({ ...defaults, options: options(), ...overrides }) as CascaderProps
  const confirmed = vi.fn()
  const state = createCascaderSelection(props, confirmed)
  state.reset(true)
  return { props, confirmed, state }
}
const pendingLoader = () => {
  const requests: { option: CascaderOption | null; level: number; resolve: (children: CascaderOption[]) => void }[] = []
  const load = vi.fn((option: CascaderOption | null, level: number, resolve: (children: CascaderOption[]) => void) =>
    requests.push({ option, level, resolve })
  )
  return { requests, load }
}
const selected = (state: ReturnType<typeof createCascaderSelection>) => state.selectedOptions.value.map((option) => option.value)

describe('Cascader 路径与数据契约', () => {
  it.each([0, 1, 'c'])('恢复静态值 %s（包括零）', (value) => {
    const { state, confirmed } = setup({ modelValue: value })
    expect(selected(state).slice(-1)[0]).toBe(value)
    expect(confirmed).not.toHaveBeenCalled()
  })
  it('静态数组按旧版末级值 DFS 回显，确认仍返回标量', () => {
    const { state, confirmed } = setup({ modelValue: [0, 1] })
    expect(selected(state)).toEqual([0, 1])
    state.finish()
    expect(confirmed).toHaveBeenCalledWith({ value: 1, selectedOptions: expect.any(Array) })
  })
  it('找不到值保留未选择根列表，空列表没有非法活动列', () => {
    const { state, props } = setup({ modelValue: 'unknown' })
    expect(selected(state)).toEqual([])
    expect(state.tabs.value).toHaveLength(1)
    props.options = []
    state.reset(true)
    expect(state.tabs.value).toEqual([])
    expect(state.activeTab.value).toBe(0)
  })
  it('点击父级展开，禁用不变，叶子只确认一次', () => {
    const { state, confirmed } = setup()
    state.choose(0, 0)
    expect(state.activeTab.value).toBe(1)
    state.choose(1, 1)
    expect(selected(state)).toEqual([0])
    state.choose(1, 0)
    expect(confirmed).toHaveBeenCalledTimes(1)
    expect(confirmed.mock.calls[0][0].value).toBe(1)
  })
  it('修改祖先截断全部后代', () => {
    const { state } = setup({ modelValue: 1 })
    state.choose(0, 1)
    expect(selected(state)).toEqual(['b'])
    expect(state.tabs.value[1].options[0].value).toBe('c')
  })
  it('任意级可以确认父级，也可取消选中后提交空值', () => {
    const { state, confirmed } = setup({ checkStrictly: true })
    state.choose(0, 0)
    expect(confirmed).not.toHaveBeenCalled()
    state.finish()
    expect(confirmed.mock.calls[0][0].value).toBe(0)
    state.choose(0, 0)
    expect(selected(state)).toEqual([])
    expect(state.tabs.value).toHaveLength(1)
    state.finish()
    expect(confirmed.mock.calls[1][0].value).toBe('')
  })
  it('保留旧 checkStrictly 叶子自动确认实际行为', () => {
    const { state, confirmed } = setup({ checkStrictly: true })
    state.choose(0, 0)
    state.choose(1, 0)
    expect(confirmed.mock.calls[0][0].value).toBe(1)
  })
  it('自定义 value/children/isLeaf 键、数字零与提示属性保留', () => {
    const { state, confirmed } = setup({
      options: [{ id: 0, name: '根', items: [{ id: 8, name: '终点', leaf: true, note: '提示' }] }],
      valueKey: 'id',
      childrenKey: 'items',
      textKey: 'name',
      tipKey: 'note',
      isLeafKey: 'leaf',
      modelValue: 8
    })
    expect(state.selectedOptions.value.map((item) => item.id)).toEqual([0, 8])
    state.choose(1, 0)
    expect(confirmed.mock.calls[0][0].selectedOptions[1].note).toBe('提示')
  })
  it('动态数据替换和深层删除重建，外部值清空后回到根列', () => {
    const { props, state } = setup({ modelValue: 1 })
    props.options[0].children = []
    state.reset(true)
    expect(selected(state)).toEqual([])
    props.options = options()
    state.reset(true)
    expect(selected(state)).toEqual([0, 1])
    props.modelValue = ''
    state.reset()
    expect(selected(state)).toEqual([])
    expect(state.tabs.value).toHaveLength(1)
  })
  it('DFS 按声明顺序返回完整路径', () => {
    expect(findCascaderPath(options(), 'c', 'value', 'children')?.map((item) => item.value)).toEqual(['b', 'c'])
    expect(findCascaderPath(options(), 'missing', 'value', 'children')).toBeNull()
  })
})

describe('Cascader 异步恢复、缓存与竞态', () => {
  it('无初值加载根，逐级加载，空子数组确认完整路径', () => {
    const { requests, load } = pendingLoader()
    const { state, confirmed } = setup({ options: [], lazyLoad: load })
    expect(requests[0].option).toBeNull()
    expect(state.loadingTabs.value).toEqual([0])
    requests[0].resolve([{ value: 0, text: '根' }])
    state.choose(0, 0)
    expect(requests[1].level).toBe(1)
    expect(state.loadingTabs.value).toEqual([1])
    requests[1].resolve([])
    expect(confirmed.mock.calls[0][0].value).toEqual([0])
    expect(state.activeTab.value).toBe(0)
  })
  it('异步完整路径逐级回显，过程及结束均不提交', () => {
    const { requests, load } = pendingLoader()
    const { state, confirmed } = setup({ options: [], lazyLoad: load, modelValue: ['a', 'b', 'c'] })
    expect(state.canConfirm.value).toBe(false)
    requests[0].resolve([{ value: 'a' }])
    requests[1].resolve([{ value: 'b' }])
    requests[2].resolve([{ value: 'c', isLeaf: true }])
    expect(selected(state)).toEqual(['a', 'b', 'c'])
    expect(state.activeTab.value).toBe(2)
    expect(state.canConfirm.value).toBe(true)
    expect(confirmed).not.toHaveBeenCalled()
  })
  it.each([{ children: [] }, { children: [{ value: 'other' }] }])('恢复中无匹配数据停止而不确认：%j', ({ children }) => {
    const { requests, load } = pendingLoader()
    const { state, confirmed } = setup({ options: [], lazyLoad: load, modelValue: ['a', 'b'] })
    requests[0].resolve([{ value: 'a' }])
    requests[1].resolve(children)
    expect(state.tabs.value).toHaveLength(children.length ? 2 : 1)
    expect(state.restoring.value).toBe(false)
    expect(state.loadingTabs.value).toEqual([])
    expect(confirmed).not.toHaveBeenCalled()
  })
  it('显式叶子不发请求；缓存 children=[] 也不重载', () => {
    const { load } = pendingLoader()
    const { state, confirmed } = setup({
      options: [
        { value: 'leaf', isLeaf: true },
        { value: 'cached', children: [] }
      ],
      lazyLoad: load
    })
    state.choose(0, 0)
    state.choose(0, 1)
    expect(load).not.toHaveBeenCalled()
    expect(confirmed.mock.calls.map((call) => call[0].value)).toEqual([['leaf'], ['cached']])
  })
  it('重复 resolve 忽略且不修改 props 树', () => {
    const { requests, load } = pendingLoader()
    const input = [{ value: 'a' }]
    const { state, props } = setup({ options: input, lazyLoad: load })
    state.choose(0, 0)
    requests[0].resolve([{ value: 'one' }])
    requests[0].resolve([{ value: 'two' }])
    expect(state.tabs.value[1].options[0].value).toBe('one')
    expect(props.options).toEqual(input)
    expect(props.options[0].children).toBeUndefined()
    state.reset()
    state.choose(0, 0)
    expect(load).toHaveBeenCalledTimes(1)
  })
  it('祖先 A/B 快切时晚到 A 不覆盖 B，不错误提交', () => {
    const { requests, load } = pendingLoader()
    const { state, confirmed } = setup({ options: [{ value: 'a' }, { value: 'b' }], lazyLoad: load })
    state.choose(0, 0)
    state.choose(0, 1)
    requests[1].resolve([{ value: 'b1' }])
    requests[0].resolve([])
    expect(selected(state)).toEqual(['b'])
    expect(state.tabs.value[1].options[0].value).toBe('b1')
    expect(confirmed).not.toHaveBeenCalled()
  })
  it('恢复中可改选已加载的祖先，中断旧恢复', () => {
    const { requests, load } = pendingLoader()
    const { state } = setup({ options: [{ value: 'a' }, { value: 'b' }], lazyLoad: load, modelValue: ['a', 'a1'] })
    state.choose(0, 1)
    requests[0].resolve([{ value: 'a1' }])
    requests[1].resolve([{ value: 'b1' }])
    expect(selected(state)).toEqual(['b'])
    expect(state.restoring.value).toBe(false)
    expect(state.tabs.value[1].options[0].value).toBe('b1')
  })
  it.each(['reset', 'cancel', 'suspend', 'dispose'] as const)('%s 后旧回调不写入缓存或状态', (action) => {
    const { requests, load } = pendingLoader()
    const { state, confirmed } = setup({ options: [{ value: 'a' }], lazyLoad: load })
    state.choose(0, 0)
    state[action]()
    const snapshot = JSON.stringify(state.tabs.value)
    requests[0].resolve([])
    expect(JSON.stringify(state.tabs.value)).toBe(snapshot)
    expect(confirmed).not.toHaveBeenCalled()
    expect(state.loadingTabs.value).toEqual([])
  })
  it('关闭重开根加载，旧根响应不能覆盖新根', () => {
    const { requests, load } = pendingLoader()
    const { state } = setup({ options: [], lazyLoad: load })
    state.reset(false, false)
    state.reset(false, true)
    requests[1].resolve([{ value: 'new' }])
    requests[0].resolve([{ value: 'old' }])
    expect(state.tabs.value[0].options[0].value).toBe('new')
  })
  it('动态 options 与 modelValue 更新取消旧路径，空值重置根列表', () => {
    const { requests, load } = pendingLoader()
    const { props, state } = setup({ options: [], lazyLoad: load, modelValue: ['old', 'leaf'] })
    props.options = [{ value: 'new', children: [{ value: 0 }] }]
    props.modelValue = ['new', 0]
    state.reset(true)
    requests[0].resolve([{ value: 'old' }])
    expect(selected(state)).toEqual(['new', 0])
    props.modelValue = []
    state.reset()
    expect(selected(state)).toEqual([])
  })
  it('loader 同步异常退出 loading/restoring，重试可继续', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { props, state } = setup({
      options: [],
      lazyLoad: () => {
        throw new Error('offline')
      },
      modelValue: ['a']
    })
    expect(state.restoring.value).toBe(false)
    expect(state.loadingTabs.value).toEqual([])
    props.lazyLoad = (_option, _level, resolve) => resolve([{ value: 'a' }])
    state.reset()
    expect(selected(state)).toEqual(['a'])
    warn.mockRestore()
  })
})

describe('Cascader 确认拦截', () => {
  it('同步 false 拦截，传入末级值和完整选项', () => {
    const beforeConfirm = vi.fn(() => false)
    const { state, confirmed } = setup({ modelValue: 1, beforeConfirm })
    state.finish()
    expect(beforeConfirm).toHaveBeenCalledWith(1, expect.arrayContaining([expect.objectContaining({ value: 0 })]))
    expect(confirmed).not.toHaveBeenCalled()
    expect(state.confirming.value).toBe(false)
  })
  it('异步允许只提交一次，重复确认不并发调用', async () => {
    let resolve!: (value: boolean) => void
    const beforeConfirm = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    )
    const { state, confirmed } = setup({ modelValue: 1, beforeConfirm })
    state.finish()
    state.finish()
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    resolve(true)
    await flushPromises()
    expect(confirmed).toHaveBeenCalledTimes(1)
  })
  it.each(['cancel', 'suspend', 'dispose', 'reset', 'choose'] as const)('%s 使旧 Promise 确认失效', async (action) => {
    let resolve!: (value: boolean) => void
    const { state, confirmed } = setup({
      modelValue: 1,
      beforeConfirm: () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    })
    state.finish()
    if (action === 'choose') state.choose(0, 1)
    else state[action]()
    resolve(true)
    await flushPromises()
    expect(confirmed).not.toHaveBeenCalled()
  })
  it('Promise 拒绝不提交、释放校验状态；同步抛错可恢复', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { props, state, confirmed } = setup({ modelValue: 1, beforeConfirm: () => Promise.reject(new Error('rejected')) })
    state.finish()
    await flushPromises()
    expect(state.confirming.value).toBe(false)
    props.beforeConfirm = () => {
      throw new Error('thrown')
    }
    state.finish()
    expect(state.confirming.value).toBe(false)
    expect(confirmed).not.toHaveBeenCalled()
    warn.mockRestore()
  })
})

describe('Cascader dispose 数据释放', () => {
  it('卸载清空内部状态且不能重新加载，不改变已交付载荷或调用方树', () => {
    const input = options()
    const { state, props, confirmed } = setup({ options: input, modelValue: 1 })
    state.finish()
    const payload = confirmed.mock.calls[0][0]
    const delivered = JSON.stringify(payload)
    const source = JSON.stringify(input)
    state.dispose()
    expect(state.tabs.value).toEqual([])
    expect(state.selectedOptions.value).toEqual([])
    expect(state.activeTab.value).toBe(0)
    expect(state.canConfirm.value).toBe(false)
    props.options = [{ value: 'new' }]
    state.resume()
    state.reset(true)
    state.choose(0, 0)
    state.finish()
    expect(state.tabs.value).toEqual([])
    expect(confirmed).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(payload)).toBe(delivered)
    expect(JSON.stringify(input)).toBe(source)
  })
  it('卸载后的 lazy 结果不能重建选项或确认', () => {
    const { requests, load } = pendingLoader()
    const { state, confirmed } = setup({ options: [{ value: 'a' }], lazyLoad: load })
    state.choose(0, 0)
    expect(state.loadingTabs.value).toEqual([1])
    state.dispose()
    requests[0].resolve([{ value: 'late', isLeaf: true }])
    state.reset(true)
    expect(state.tabs.value).toEqual([])
    expect(state.selectedOptions.value).toEqual([])
    expect(state.loadingTabs.value).toEqual([])
    expect(confirmed).not.toHaveBeenCalled()
  })
})

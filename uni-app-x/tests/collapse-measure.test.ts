import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdCollapse from '../uni_modules/wot-ui-x/components/wd-collapse/wd-collapse.vue'
import WdCollapseItem from '../uni_modules/wot-ui-x/components/wd-collapse-item/wd-collapse-item.vue'
import {
  createCollapseHeightReader,
  readCollapseBodyHeight,
  resolveCollapseBodyHeight
} from '../uni_modules/wot-ui-x/components/wd-collapse-item/measure'

enableAutoUnmount(afterEach)

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

function header(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-collapse-item__header')
}

function wrapperOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-collapse-item__wrapper').element as HTMLElement
}

describe('CollapseItem 高度测量：纯解析与查询', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('只接受正有限高度，0 / 负数 / NaN / 缺失都视为未就绪', () => {
    expect(resolveCollapseBodyHeight({ height: 60 })).toBe(60)
    expect(resolveCollapseBodyHeight({ height: '42' })).toBe(42)
    expect(resolveCollapseBodyHeight({ height: 0 })).toBeNull()
    expect(resolveCollapseBodyHeight({ height: -1 })).toBeNull()
    expect(resolveCollapseBodyHeight({ height: Number.NaN })).toBeNull()
    expect(resolveCollapseBodyHeight({})).toBeNull()
    expect(resolveCollapseBodyHeight(null)).toBeNull()
  })

  it('readCollapseBodyHeight：使用实例作用域与单个内容选择器', () => {
    const scope = { marker: true }
    const selectors: string[] = []
    let receivedScope: unknown
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in(value: unknown) {
            receivedScope = value
            return query
          },
          select(selector: string) {
            selectors.push(selector)
            return { boundingClientRect: () => query }
          },
          exec(callback: (value: unknown) => void) {
            callback([{ height: 60 }])
          }
        }
        return query
      }
    })
    let result: number | null | undefined
    readCollapseBodyHeight(scope, 'body-node', (value) => (result = value))
    expect(receivedScope).toBe(scope)
    expect(selectors).toEqual(['#body-node'])
    expect(result).toBe(60)

    let empty: number | null | undefined
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = { in: () => query, select: () => ({ boundingClientRect: () => query }), exec: (cb: (value: unknown) => void) => cb([]) }
        return query
      }
    })
    readCollapseBodyHeight(scope, 'body-node', (value) => (empty = value))
    expect(empty).toBeNull()
  })

  it('查询不可用或同步抛错都回调 null，不向外抛出', () => {
    vi.unstubAllGlobals()
    let missing: number | null | undefined
    readCollapseBodyHeight({}, 'body-node', (value) => (missing = value))
    expect(missing).toBeNull()

    vi.stubGlobal('uni', {
      createSelectorQuery() {
        throw new Error('query failed')
      }
    })
    let failed: number | null | undefined
    readCollapseBodyHeight({}, 'body-node', (value) => (failed = value))
    expect(failed).toBeNull()
  })
})

describe('CollapseItem 高度测量：请求生命周期', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('正常返回归一化高度', async () => {
    const reader = createCollapseHeightReader((done) => done(72))
    await expect(reader.measure()).resolves.toBe(72)
    reader.dispose()
  })

  it('超时按 null 结束，超时后晚到回调无效', async () => {
    vi.useFakeTimers()
    let late: ((height: number | null) => void) | undefined
    const reader = createCollapseHeightReader((done) => {
      late = done
    })
    const pending = reader.measure()
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeNull()
    // 迟到的原生回调不得复活已结束的请求
    late?.(40)
    expect(vi.getTimerCount()).toBe(0)
    reader.dispose()
  })

  it('新请求让旧请求立即以 null 结束；dispose 之后不再产生结果', async () => {
    vi.useFakeTimers()
    const callbacks: Array<(height: number | null) => void> = []
    const reader = createCollapseHeightReader((done) => callbacks.push(done))
    const first = reader.measure()
    const second = reader.measure()
    await expect(first).resolves.toBeNull()
    callbacks[1](96)
    await expect(second).resolves.toBe(96)

    const third = reader.measure()
    reader.dispose()
    await expect(third).resolves.toBeNull()
    callbacks[2](120)
    await expect(reader.measure()).resolves.toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })
})

interface MeasureState {
  height: number | null
  mode: 'sync' | 'defer' | 'none'
  queries: number
  selectors: string[]
  callbacks: Array<(value: unknown) => void>
}

const state: MeasureState = { height: 60, mode: 'sync', queries: 0, selectors: [], callbacks: [] }

function resetState(mode: MeasureState['mode'] = 'sync', height: number | null = 60) {
  state.height = height
  state.mode = mode
  state.queries = 0
  state.selectors = []
  state.callbacks = []
}

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      state.queries++
      let root: Element | undefined
      const selectors: string[] = []
      const query = {
        in(scope: { $el?: Element }) {
          root = scope.$el
          return query
        },
        select(selector: string) {
          selectors.push(selector)
          state.selectors.push(selector)
          return { boundingClientRect: () => query }
        },
        exec(callback: (value: unknown) => void) {
          const exists = selectors.length === 1 && !!root?.querySelector(selectors[0])
          const value = state.height === null || !exists ? null : [{ height: state.height }]
          if (state.mode === 'defer') state.callbacks.push(callback)
          else if (state.mode === 'none') return
          else callback(value)
        }
      }
      return query
    }
  })
}

function mountItem() {
  return mount(WdCollapse, { slots: { default: () => [h(WdCollapseItem, { name: 'a', title: 'A' })] } })
}

describe('CollapseItem 高度动画（jsdom 契约）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetState()
    stubUni()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('展开先固定实测高度，动画结束后回到 auto', async () => {
    const wrapper = mountItem()
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(state.selectors[0]).toMatch(/^#wot-collapse-item-x-\d+-body$/)
    expect(wrapperOf(wrapper).style.height).toBe('60px')
    expect(wrapperOf(wrapper).style.transitionDuration).toBe('300ms')
    expect(vi.getTimerCount()).toBe(1)

    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(wrapperOf(wrapper).style.height).toBe('')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('收起先固定当前高度再归零', async () => {
    const wrapper = mountItem()
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(wrapperOf(wrapper).style.height).toBe('')

    await header(wrapper).trigger('click')
    await flush()
    expect(wrapperOf(wrapper).style.height).toBe('0px')
    expect(state.queries).toBe(2)
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(wrapperOf(wrapper).style.height).toBe('0px')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('量到 0 高度时不固定高度，避免把有内容的面板裁成 0', async () => {
    resetState('sync', 0)
    const wrapper = mountItem()
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(header(wrapper).classes()).toContain('is-expanded')
    expect(wrapperOf(wrapper).style.height).toBe('')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('测量不可用时直接切换，不产生动画计时器', async () => {
    vi.unstubAllGlobals()
    const wrapper = mountItem()
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(header(wrapper).classes()).toContain('is-expanded')
    expect(wrapperOf(wrapper).style.height).toBe('')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('测量超时后按无高度展开，不永久等待', async () => {
    resetState('none')
    const wrapper = mountItem()
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(header(wrapper).classes()).not.toContain('is-expanded')
    await vi.advanceTimersByTimeAsync(500)
    await flush()
    expect(header(wrapper).classes()).toContain('is-expanded')
    expect(wrapperOf(wrapper).style.height).toBe('')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('卸载后完成测量与动画结束回调都不回写', async () => {
    resetState('defer')
    const wrapper = mountItem()
    await flush()
    await header(wrapper).trigger('click')
    expect(state.callbacks).toHaveLength(1)
    wrapper.unmount()
    state.callbacks[0]([{ height: 80 }])
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('动画中快速反转：清掉旧计时器并从当前状态重新测量', async () => {
    const wrapper = mountItem()
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(wrapperOf(wrapper).style.height).toBe('60px')

    await header(wrapper).trigger('click')
    await flush()
    expect(wrapperOf(wrapper).style.height).toBe('0px')
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(vi.getTimerCount()).toBe(0)
    expect(wrapperOf(wrapper).style.height).toBe('0px')
  })
})

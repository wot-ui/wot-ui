import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdNotify from '../uni_modules/wot-ui-x/components/wd-notify/wd-notify.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import { resetNotifyDefaultOptions, setNotifyDefaultOptions, useNotify } from '../uni_modules/wot-ui-x/components/wd-notify/index'
import type { NotifyOptions } from '../uni_modules/wot-ui-x/components/wd-notify/types'

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers()
  resetNotifyDefaultOptions()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  resetNotifyDefaultOptions()
})

async function settle(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms)
  await settle()
}

function notifyFor(wrapper: ReturnType<typeof mount>, selector: string) {
  const notify = wrapper.findAllComponents(WdNotify).find((item) => item.props('selector') === selector)
  expect(notify, `selector ${selector}`).toBeTruthy()
  return notify!
}

function visibleOf(wrapper: ReturnType<typeof mount>, selector: string) {
  return notifyFor(wrapper, selector).getComponent(WdPopup).props('modelValue') as boolean
}

function textOf(wrapper: ReturnType<typeof mount>, selector: string) {
  const text = notifyFor(wrapper, selector).find('.wd-notify__text')
  return text.exists() ? text.text() : ''
}

type NotifyApi = ReturnType<typeof useNotify>
type NotifyListeners = Record<string, (...args: unknown[]) => void>

function createHost(selectors: string[] = ['a', 'b'], listeners: NotifyListeners = {}) {
  const apis: Record<string, NotifyApi> = {}
  const Host = defineComponent({
    setup() {
      for (const selector of selectors) apis[selector] = useNotify(selector)
      return () =>
        h(
          'view',
          selectors.map((selector) => h(WdNotify, { selector, key: selector, ...listeners }))
        )
    }
  })
  return { wrapper: mount(Host), apis }
}

describe('Notify 服务契约（jsdom 仅验证逻辑，不代表 Vapor/原生）', { timeout: 15000 }, () => {
  it('同 setup 重复 useNotify 复用首个 provider，后代注入不另建通道', async () => {
    let first!: NotifyApi
    let second!: NotifyApi
    let child!: NotifyApi
    const Child = defineComponent({
      setup() {
        child = useNotify('a')
        return () => h(WdNotify, { selector: 'a' })
      }
    })
    const Host = defineComponent({
      setup() {
        first = useNotify('a')
        second = useNotify('a')
        return () => h(Child)
      }
    })
    const wrapper = mount(Host)
    await settle()

    first.showNotify('来自第一个 handle')
    await settle()
    expect(textOf(wrapper, 'a')).toBe('来自第一个 handle')

    second.showNotify('来自第二个 handle')
    await settle()
    expect(textOf(wrapper, 'a')).toBe('来自第二个 handle')

    // 后代拿到的仍是同一个通道，close 一次即关闭。
    child.closeNotify()
    await settle()
    expect(visibleOf(wrapper, 'a')).toBe(false)
    expect(first).toBeTruthy()
    expect(second).toBeTruthy()
  })

  it('不同 selector 状态与计时器隔离，关闭一个不影响另一个', async () => {
    const { wrapper, apis } = createHost()
    await settle()
    apis.a.showNotify({ message: 'A', duration: 100 })
    apis.b.showNotify({ message: 'B', duration: 300 })
    await settle()
    expect(visibleOf(wrapper, 'a')).toBe(true)
    expect(visibleOf(wrapper, 'b')).toBe(true)

    await advance(100)
    expect(visibleOf(wrapper, 'a')).toBe(false)
    expect(visibleOf(wrapper, 'b')).toBe(true)
    expect(textOf(wrapper, 'b')).toBe('B')

    await advance(200)
    expect(visibleOf(wrapper, 'b')).toBe(false)
  })

  it('正 duration 改为 0 时清掉旧计时请求，通知保持常驻', async () => {
    const { wrapper, apis } = createHost(['a'])
    await settle()
    apis.a.showNotify({ message: '旧', duration: 500 })
    await settle()
    await advance(100)
    apis.a.showNotify({ message: '新', duration: 0 })
    await settle()
    await advance(2000)
    expect(visibleOf(wrapper, 'a')).toBe(true)
    expect(textOf(wrapper, 'a')).toBe('新')
    apis.a.closeNotify()
    await settle()
    expect(visibleOf(wrapper, 'a')).toBe(false)
  })

  it('closeNotify 清理旧 timer，不会关闭随后打开的常驻通知', async () => {
    const { wrapper, apis } = createHost(['a'])
    await settle()
    apis.a.showNotify({ message: '第一个', duration: 100 })
    await advance(50)
    apis.a.closeNotify()
    await settle()
    apis.a.showNotify({ message: '第二个', duration: 0 })
    await settle()
    await advance(500)
    expect(visibleOf(wrapper, 'a')).toBe(true)
    expect(textOf(wrapper, 'a')).toBe('第二个')
  })

  it('duration<=0 常驻；0 与负数都不安排关闭', async () => {
    const { wrapper, apis } = createHost(['a'])
    await settle()
    apis.a.showNotify({ message: '零', duration: 0 })
    await advance(4000)
    expect(visibleOf(wrapper, 'a')).toBe(true)
    apis.a.showNotify({ message: '负数', duration: -1 })
    await advance(4000)
    expect(visibleOf(wrapper, 'a')).toBe(true)
    expect(textOf(wrapper, 'a')).toBe('负数')
  })

  it('不同页面使用相同 selector 也互相隔离，卸载旧页后新页不受旧 timer 影响', async () => {
    const page1 = createHost(['a'])
    await settle()
    page1.apis.a.showNotify({ message: '页面一', duration: 100 })
    await settle()

    const page2 = createHost(['a'])
    await settle()
    page2.apis.a.showNotify({ message: '页面二', duration: 0 })
    await settle()
    expect(visibleOf(page1.wrapper, 'a')).toBe(true)
    expect(visibleOf(page2.wrapper, 'a')).toBe(true)

    await advance(100)
    expect(visibleOf(page1.wrapper, 'a')).toBe(false)
    expect(visibleOf(page2.wrapper, 'a')).toBe(true)

    page1.wrapper.unmount()
    page1.apis.a.showNotify('已卸载页面')
    await advance(200)
    expect(visibleOf(page2.wrapper, 'a')).toBe(true)
    expect(textOf(page2.wrapper, 'a')).toBe('页面二')
  })

  it('卸载前未到期的 timer 不会影响重新挂载的同 selector', async () => {
    const first = createHost(['a'])
    await settle()
    first.apis.a.showNotify({ message: '旧实例', duration: 100 })
    await settle()
    expect(visibleOf(first.wrapper, 'a')).toBe(true)
    first.wrapper.unmount()

    const second = createHost(['a'])
    await settle()
    second.apis.a.showNotify({ message: '新实例', duration: 0 })
    await settle()
    await advance(500)
    expect(visibleOf(second.wrapper, 'a')).toBe(true)
    expect(textOf(second.wrapper, 'a')).toBe('新实例')
  })

  it('卸载提供者时清理计时，不调用卸载后的 onClosed', async () => {
    const onClosed = vi.fn()
    setNotifyDefaultOptions({ onClosed, duration: 100 })
    const host = createHost(['a'])
    await settle()
    host.apis.a.showNotify({ message: '卸载前显示' })
    await settle()
    expect(visibleOf(host.wrapper, 'a')).toBe(true)
    host.wrapper.unmount()
    await advance(300)
    expect(onClosed).not.toHaveBeenCalled()
  })

  it('默认配置 set/reset 保留显式 false/0/空串，不修改调用方对象，函数按引用保留', async () => {
    const onClick = vi.fn()
    const input: NotifyOptions = { type: 'success', duration: 0, closable: false, color: '', background: '', onClick }
    const snapshot = { ...input }
    setNotifyDefaultOptions(input)
    expect(input).toEqual(snapshot)
    expect(input.onClick).toBe(onClick)

    const { wrapper, apis } = createHost(['a'])
    await settle()
    apis.a.showNotify({ message: '默认' })
    await settle()
    expect(visibleOf(wrapper, 'a')).toBe(true)
    expect(notifyFor(wrapper, 'a').find('.wd-notify--success').exists()).toBe(true)
    expect(notifyFor(wrapper, 'a').find('.wd-notify__close').exists()).toBe(false)
    await advance(3500)
    expect(visibleOf(wrapper, 'a')).toBe(true)
    await notifyFor(wrapper, 'a').get('.wd-notify').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('默认配置只影响后续 show，不改变活动通知；reset 恢复 danger/3000', async () => {
    const { wrapper, apis } = createHost(['a'])
    await settle()
    apis.a.showNotify({ message: '旧状态' })
    await settle()
    expect(notifyFor(wrapper, 'a').find('.wd-notify--danger').exists()).toBe(true)

    setNotifyDefaultOptions({ type: 'success', duration: 0, closable: true })
    await settle()
    expect(notifyFor(wrapper, 'a').find('.wd-notify--danger').exists()).toBe(true)
    expect(textOf(wrapper, 'a')).toBe('旧状态')

    apis.a.showNotify({ message: '新默认' })
    await settle()
    expect(notifyFor(wrapper, 'a').find('.wd-notify--success').exists()).toBe(true)
    expect(notifyFor(wrapper, 'a').find('.wd-notify__close').exists()).toBe(true)
    await advance(3500)
    expect(visibleOf(wrapper, 'a')).toBe(true)

    resetNotifyDefaultOptions()
    apis.a.showNotify({ message: '恢复默认', duration: 100 })
    await settle()
    expect(notifyFor(wrapper, 'a').find('.wd-notify--danger').exists()).toBe(true)
    expect(textOf(wrapper, 'a')).toBe('恢复默认')
    await advance(100)
    expect(visibleOf(wrapper, 'a')).toBe(false)
  })

  it('回调存在时替代 opened/closed/click，平台事件不双发', async () => {
    const onOpened = vi.fn()
    const onClosed = vi.fn()
    const onClick = vi.fn()
    const emitOpened = vi.fn()
    const emitClosed = vi.fn()
    const emitClick = vi.fn()
    setNotifyDefaultOptions({ onOpened, onClosed, onClick, duration: 100 })

    const { wrapper, apis } = createHost(['a'], {
      onOpened: emitOpened,
      onClosed: emitClosed,
      onClick: emitClick
    })
    await settle()
    apis.a.showNotify({ message: '回调' })
    await settle()
    expect(onOpened).toHaveBeenCalledTimes(1)
    expect(emitOpened).toHaveBeenCalledTimes(0)

    await notifyFor(wrapper, 'a').get('.wd-notify').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(emitClick).toHaveBeenCalledTimes(0)

    await advance(100)
    expect(onClosed).toHaveBeenCalledTimes(1)
    expect(emitClosed).toHaveBeenCalledTimes(0)
  })

  it('同一通道被两个组件消费时共享一份状态，只按通道计时并各自同步事件', async () => {
    const apis: Record<string, NotifyApi> = {}
    const Host = defineComponent({
      setup() {
        apis.a = useNotify('a')
        return () => h('view', [h(WdNotify, { selector: 'a', key: 'first' }), h(WdNotify, { selector: 'a', key: 'second' })])
      }
    })
    const wrapper = mount(Host)
    await settle()
    const all = wrapper.findAllComponents(WdNotify)
    expect(all).toHaveLength(2)

    apis.a.showNotify({ message: '共享', duration: 100 })
    await settle()
    expect(all[0].find('.wd-notify__text').text()).toBe('共享')
    expect(all[1].find('.wd-notify__text').text()).toBe('共享')
    expect(all[0].getComponent(WdPopup).props('modelValue')).toBe(true)
    expect(all[1].getComponent(WdPopup).props('modelValue')).toBe(true)

    await advance(100)
    expect(all[0].getComponent(WdPopup).props('modelValue')).toBe(false)
    expect(all[1].getComponent(WdPopup).props('modelValue')).toBe(false)
    for (const notify of all) {
      const updates = notify.emitted('update:visible') || []
      expect(updates[0]).toEqual([true])
      expect(updates[updates.length - 1]).toEqual([false])
      expect(updates.filter((item) => item[0] === false)).toHaveLength(1)
    }
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import { useToast } from '../uni_modules/wot-ui-x/components/wd-toast'
import type { Toast } from '../uni_modules/wot-ui-x/components/wd-toast/types'

import { createAnimationClock } from './animation-clock'

enableAutoUnmount(afterEach)
let animationClock: ReturnType<typeof createAnimationClock>

beforeEach(() => {
  vi.useFakeTimers()
  animationClock = createAnimationClock()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** 等待 controller → 组件 → wd-transition 的连续 pre-flush 与 nextTick。 */
async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function isShown(wrapper: ReturnType<typeof mount>) {
  const transition = wrapper.find('.wd-transition')
  return transition.exists() && (transition.element as HTMLElement).style.opacity === '1'
}

/** 在原定截止点校验关闭请求；完整可见性仍由 isShown 检查真实 opacity。 */
function transitionShow(wrapper: ReturnType<typeof mount>) {
  return wrapper.getComponent(WdTransition).props('show')
}

function styleOf(selector: string, wrapper: ReturnType<typeof mount>) {
  const element = wrapper.find(selector)
  return element.exists() ? (element.element as HTMLElement).style : null
}

function messageOf(wrapper: ReturnType<typeof mount>, className: string) {
  const root = wrapper.find(`.${className}`)
  if (!root.exists()) return ''
  const msg = root.find('.wd-toast__msg')
  return msg.exists() ? msg.text() : ''
}

interface ToastSpec {
  selector?: string
  props?: Record<string, unknown>
}

/** 每个 provider 代表一个页面 setup；通道与 timer 都应只属于该实例。 */
function mountProvider(specs: ToastSpec[] = [{}]) {
  const handles: Toast[] = []
  const Provider = defineComponent({
    name: 'ToastTestProvider',
    setup() {
      const toasts = specs.map((spec) => useToast(spec.selector || ''))
      handles.push(...toasts)
      return () =>
        h(
          'div',
          { class: 'test-provider' },
          specs.map((spec, index) =>
            h(WdToast, {
              selector: spec.selector || '',
              ...(spec.props || {}),
              customClass: `toast-${index}`
            })
          )
        )
    }
  })
  const wrapper = mount(Provider)
  return { wrapper, handles }
}

describe('useToast 提供者身份隔离', () => {
  it('同一 setup 重复 useToast(selector) 复用第一个提供者，不覆盖通道', async () => {
    const handles: Toast[] = []
    const Provider = defineComponent({
      name: 'RepeatProvider',
      setup() {
        handles.push(useToast('same'), useToast('same'))
        return () => h('div', h(WdToast, { selector: 'same', customClass: 'toast-same' }))
      }
    })
    const wrapper = mount(Provider)
    handles[0].show('第一个句柄')
    await flush()
    expect(messageOf(wrapper, 'toast-same')).toBe('第一个句柄')

    handles[1].show('第二个句柄')
    await flush()
    expect(messageOf(wrapper, 'toast-same')).toBe('第二个句柄')
    await animationClock.advance(300)
    expect(isShown(wrapper)).toBe(true)
  })

  it('后代组件调用 useToast 共享祖先通道，不另建旁路', async () => {
    const handles: { child?: Toast } = {}
    const Child = defineComponent({
      name: 'ToastChild',
      setup() {
        handles.child = useToast()
        return () => h('span', { class: 'toast-child' })
      }
    })
    const Provider = defineComponent({
      name: 'DescendantProvider',
      setup() {
        // 页面自身先建立通道，后代再次调用时只能注入共享。
        useToast()
        return () => h('div', [h(Child), h(WdToast, { customClass: 'toast-desc' })])
      }
    })
    const wrapper = mount(Provider)
    handles.child!.show({ msg: '后代共享', duration: 0 })
    await flush()
    expect(messageOf(wrapper, 'toast-desc')).toBe('后代共享')
    await animationClock.advance(300)
    expect(isShown(wrapper)).toBe(true)
  })

  it('同一页内不同 selector 互不影响', async () => {
    const { wrapper, handles } = mountProvider([{ selector: '' }, { selector: 'other' }])
    handles[0].show({ msg: '主通道', duration: 0 })
    await flush()
    expect(messageOf(wrapper, 'toast-0')).toBe('主通道')
    expect(messageOf(wrapper, 'toast-1')).toBe('')

    handles[1].show({ msg: '第二通道', duration: 0 })
    await flush()
    expect(messageOf(wrapper, 'toast-0')).toBe('主通道')
    expect(messageOf(wrapper, 'toast-1')).toBe('第二通道')
  })

  it('两个页面使用相同 selector 时状态与 timer 隔离', async () => {
    const pageA = mountProvider([{ selector: '' }])
    const pageB = mountProvider([{ selector: '' }])

    pageA.handles[0].show({ msg: '页面 A', duration: 1000 })
    await flush()
    await animationClock.advance(300)
    expect(isShown(pageA.wrapper)).toBe(true)
    expect(isShown(pageB.wrapper)).toBe(false)

    await animationClock.advance(699)
    expect(transitionShow(pageA.wrapper)).toBe(true)
    expect(isShown(pageA.wrapper)).toBe(true)
    await animationClock.advance(1)
    await flush()
    expect(transitionShow(pageA.wrapper)).toBe(false)
    await animationClock.advance(300)
    expect(isShown(pageA.wrapper)).toBe(false)
    expect(isShown(pageB.wrapper)).toBe(false)

    pageB.handles[0].show({ msg: '页面 B', duration: 2000 })
    await flush()
    await animationClock.advance(300)
    expect(isShown(pageB.wrapper)).toBe(true)
    await animationClock.advance(1699)
    await flush()
    expect(isShown(pageB.wrapper)).toBe(true)
    expect(transitionShow(pageB.wrapper)).toBe(true)
    await animationClock.advance(1)
    await flush()
    expect(transitionShow(pageB.wrapper)).toBe(false)
    await animationClock.advance(300)
    expect(isShown(pageB.wrapper)).toBe(false)
  })

  it('卸载后旧句柄与 timer 不影响新实例，且无残留 timer', async () => {
    const first = mountProvider([{ selector: '' }])
    first.handles[0].show({ msg: '旧实例', duration: 2000 })
    await flush()
    await animationClock.advance(500)
    first.wrapper.unmount()
    // 卸载时 controller 与 transition 都应清理定时器。
    expect(vi.getTimerCount()).toBe(0)

    first.handles[0].show({ msg: '迟到的旧句柄', duration: 1000 })
    await animationClock.advance(5000)
    await flush()
    expect(vi.getTimerCount()).toBe(0)

    const second = mountProvider([{ selector: '' }])
    second.handles[0].show({ msg: '新实例', duration: 1000 })
    await flush()
    await animationClock.advance(300)
    expect(isShown(second.wrapper)).toBe(true)
    await animationClock.advance(699)
    expect(transitionShow(second.wrapper)).toBe(true)
    await animationClock.advance(1)
    await flush()
    expect(transitionShow(second.wrapper)).toBe(false)
    await animationClock.advance(300)
    expect(isShown(second.wrapper)).toBe(false)
  })
})

describe('useToast 计时与选项契约', () => {
  it('show 默认 2000ms，success 1500ms，其余快捷方法 2000ms', async () => {
    for (const [method, duration] of [
      ['show', 2000],
      ['success', 1500],
      ['error', 2000],
      ['warning', 2000],
      ['info', 2000]
    ] as const) {
      const { wrapper, handles } = mountProvider([{ selector: '' }])
      handles[0][method]('计时')
      await flush()
      await animationClock.advance(duration - 1)
      await flush()
      expect(isShown(wrapper), `${method} 在 ${duration - 1}ms 应仍显示`).toBe(true)
      expect(transitionShow(wrapper), `${method} 在 ${duration - 1}ms 不应发起关闭`).toBe(true)
      await animationClock.advance(1)
      await flush()
      expect(transitionShow(wrapper), `${method} 在 ${duration}ms 应发起关闭`).toBe(false)
      await animationClock.advance(300)
      expect(isShown(wrapper), `${method} 在 ${duration + 300}ms 应完成离场`).toBe(false)
      wrapper.unmount()
    }
  })

  it('loading 默认无限、带遮罩，close 后才隐藏并释放遮罩点击', async () => {
    const { wrapper, handles } = mountProvider([{ selector: '' }])
    handles[0].loading('加载中')
    await flush()
    expect(wrapper.find('.wd-overlay').exists()).toBe(true)
    expect(styleOf('.wd-toast-root', wrapper)?.pointerEvents).toBe('auto')
    await animationClock.advance(20000)
    await flush()
    expect(isShown(wrapper)).toBe(true)

    handles[0].close()
    await flush()
    expect(transitionShow(wrapper)).toBe(false)
    await animationClock.advance(300)
    await flush()
    expect(isShown(wrapper)).toBe(false)
    expect(styleOf('.wd-toast-root', wrapper)?.pointerEvents).toBe('none')
  })

  it('duration<=0 不自动关闭；正 duration 后改 0 会取消旧 timer', async () => {
    const { wrapper, handles } = mountProvider([{ selector: '' }])
    handles[0].show({ msg: '常驻', duration: 0 })
    await flush()
    await animationClock.advance(10000)
    await flush()
    expect(isShown(wrapper)).toBe(true)

    handles[0].close()
    await flush()
    await animationClock.advance(300)
    await flush()

    handles[0].show({ msg: '先短后常驻', duration: 500 })
    await flush()
    await animationClock.advance(200)
    handles[0].show({ msg: '常驻替换', duration: 0 })
    await flush()
    await animationClock.advance(10000)
    await flush()
    expect(isShown(wrapper)).toBe(true)
    expect(messageOf(wrapper, 'toast-0')).toBe('常驻替换')
  })

  it('每次 show 先取消上一轮 timer，不被旧时长提前关闭', async () => {
    const { wrapper, handles } = mountProvider([{ selector: '' }])
    handles[0].show({ msg: '第一次', duration: 3000 })
    await flush()
    await animationClock.advance(1000)
    handles[0].show({ msg: '第二次', duration: 5000 })
    await flush()
    // 第一次的 3000ms 到了也不能关闭第二次。
    await animationClock.advance(2500)
    await flush()
    expect(isShown(wrapper)).toBe(true)
    expect(messageOf(wrapper, 'toast-0')).toBe('第二次')
    await animationClock.advance(2499)
    expect(transitionShow(wrapper)).toBe(true)
    expect(isShown(wrapper)).toBe(true)
    await animationClock.advance(1)
    await flush()
    expect(transitionShow(wrapper)).toBe(false)
    await animationClock.advance(300)
    expect(isShown(wrapper)).toBe(false)
  })

  it('调用 options 覆盖快捷方法默认值，duration=0 也生效', async () => {
    const { wrapper, handles } = mountProvider([{ selector: '' }])
    handles[0].success({ msg: '成功常驻', duration: 0 })
    await flush()
    await animationClock.advance(10000)
    await flush()
    expect(isShown(wrapper)).toBe(true)

    handles[0].success({ msg: '成功 500', duration: 500 })
    await flush()
    await animationClock.advance(499)
    await flush()
    expect(isShown(wrapper)).toBe(true)
    expect(transitionShow(wrapper)).toBe(true)
    await animationClock.advance(1)
    await flush()
    expect(transitionShow(wrapper)).toBe(false)
    await animationClock.advance(300)
    expect(isShown(wrapper)).toBe(false)
  })

  it('显式 false、0、空串优先于组件 props', async () => {
    const { wrapper, handles } = mountProvider([{ selector: '', props: { cover: true, msg: 'props 文案', zIndex: 100 } }])
    handles[0].show({ msg: '', cover: false, zIndex: 0, duration: 0 })
    await flush()
    expect(messageOf(wrapper, 'toast-0')).toBe('')
    expect(wrapper.find('.wd-overlay').exists()).toBe(false)
    expect(styleOf('.wd-toast-root', wrapper)?.zIndex).toBe('0')
    expect(styleOf('.wd-toast-root', wrapper)?.pointerEvents).toBe('none')
  })

  it('下一次 show 不粘连上一轮未提供的配置，回落到 props', async () => {
    const { wrapper, handles } = mountProvider([{ selector: '', props: { msg: 'props 文案' } }])
    handles[0].show({ duration: 0 })
    await flush()
    expect(messageOf(wrapper, 'toast-0')).toBe('props 文案')

    handles[0].show({ msg: '本轮文案', duration: 0 })
    await flush()
    expect(messageOf(wrapper, 'toast-0')).toBe('本轮文案')

    handles[0].show({ duration: 0 })
    await flush()
    expect(messageOf(wrapper, 'toast-0')).toBe('props 文案')
  })

  it('不修改调用方对象，函数与嵌套引用原样保留', async () => {
    const opened = vi.fn()
    const closed = vi.fn()
    const options = { msg: '函数保留', duration: 0, opened, closed }
    const { wrapper, handles } = mountProvider([{ selector: '' }])
    handles[0].show(options)
    await flush()
    expect(options).toEqual({ msg: '函数保留', duration: 0, opened, closed })
    await animationClock.advance(300)
    expect(opened).toHaveBeenCalledTimes(1)
    handles[0].close()
    await flush()
    await animationClock.advance(300)
    expect(closed).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.wd-toast__msg').text()).toBe('函数保留')
  })

  it('close 幂等，closed 只触发一次', async () => {
    const closed = vi.fn()
    const { wrapper, handles } = mountProvider([{ selector: '' }])
    handles[0].show({ msg: '关闭', duration: 0, closed })
    await flush()
    await animationClock.advance(300)
    handles[0].close()
    handles[0].close()
    await flush()
    await animationClock.advance(300)
    await flush()
    expect(closed).toHaveBeenCalledTimes(1)
    await animationClock.advance(5000)
    await flush()
    expect(closed).toHaveBeenCalledTimes(1)
    expect(isShown(wrapper)).toBe(false)
  })
})

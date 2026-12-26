import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { provideGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import WdSlideVerify from '../uni_modules/wot-ui-x/components/wd-slide-verify/wd-slide-verify.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'

/**
 * wd-slide-verify 的逻辑契约测试：只证明状态、事件、几何与清理逻辑。
 * selector query 与触摸事件都用桩替代，不代表 Vapor、原生测量或真实手势；
 * iOS 模拟器、H5、微信小程序的真实拖动/回弹/重置由 Codex 三端验收。
 */

const pageHooks = vi.hoisted(() => ({ show: [] as Array<() => void>, hide: [] as Array<() => void> }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

interface TestRect {
  left: number
  top: number
  width: number
  height: number
}

type MeasureMode = 'sync' | 'pending' | 'error' | 'empty'

let currentRect: TestRect = { left: 0, top: 0, width: 300, height: 40 }
let measureMode: MeasureMode = 'sync'
let pendingExecs: Array<(rects: unknown) => void> = []
const wrappers: VueWrapper[] = []

/** 只模拟组件真实使用的 selector query 形态；不是原生测量。 */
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
          if (measureMode === 'error') throw new Error('query failed')
          if (measureMode === 'pending') {
            pendingExecs.push(callback)
            return
          }
          if (measureMode === 'empty') {
            callback([])
            return
          }
          callback([currentRect])
        }
      }
      return query
    }
  })
}

async function flush(times = 8) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

async function resolveFirstPending(rect: TestRect) {
  const callback = pendingExecs.shift()
  callback?.([rect])
  await flush()
}

async function mountVerify(props: Record<string, unknown> = {}, options: Record<string, unknown> = {}) {
  const wrapper = mount(WdSlideVerify, { props, ...options })
  wrappers.push(wrapper as VueWrapper)
  await flush()
  return wrapper
}

function button(wrapper: VueWrapper) {
  return wrapper.find('.wd-slide-verify__button')
}

function promptText(wrapper: VueWrapper) {
  return wrapper
    .findAll('.wd-slide-verify__text, .wd-slide-verify__track-text')
    .map((node) => node.text())
    .join('')
}

function track(wrapper: VueWrapper) {
  return wrapper.find('.wd-slide-verify__track').element as HTMLElement
}

function root(wrapper: VueWrapper) {
  return wrapper.element as HTMLElement
}

function touchStartPayload(clientX: number, identifier = 0) {
  return { touches: [{ clientX, clientY: 12, identifier }] }
}

function touchMovePayload(clientX: number, identifier = 0) {
  return { touches: [{ clientX, clientY: 12, identifier }] }
}

function touchEndPayload(identifier = 0, clientX = 0) {
  return { touches: [], changedTouches: [{ clientX, clientY: 12, identifier }] }
}

async function touchStart(wrapper: VueWrapper, clientX = 0, identifier = 0) {
  await button(wrapper).trigger('touchstart', touchStartPayload(clientX, identifier))
}

async function touchMove(wrapper: VueWrapper, clientX: number, identifier = 0) {
  await button(wrapper).trigger('touchmove', touchMovePayload(clientX, identifier))
}

async function touchEnd(wrapper: VueWrapper, identifier = 0, clientX = 0) {
  await button(wrapper).trigger('touchend', touchEndPayload(identifier, clientX))
}

async function dragTo(wrapper: VueWrapper, distance: number) {
  await touchStart(wrapper, 0)
  await touchMove(wrapper, distance)
  await touchEnd(wrapper, 0, distance)
}

beforeEach(() => {
  currentRect = { left: 0, top: 0, width: 300, height: 40 }
  measureMode = 'sync'
  pendingExecs = []
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  stubUni()
})

afterEach(() => {
  while (wrappers.length > 0) {
    const wrapper = wrappers.pop()
    try {
      wrapper?.unmount()
    } catch {
      /* 卸载测试已手动卸载 */
    }
  }
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('默认渲染与主题令牌', () => {
  it('渲染旧结构、默认文案与令牌样式', async () => {
    const wrapper = await mountVerify()
    expect(wrapper.classes()).toContain('wd-slide-verify')
    expect(wrapper.find('.wd-slide-verify__text').exists()).toBe(true)
    expect(wrapper.find('.wd-slide-verify__track').exists()).toBe(true)
    expect(wrapper.find('.wd-slide-verify__button').exists()).toBe(true)
    expect(wrapper.find('.wd-slide-verify__text-inner').text()).toBe('向右滑动验证')
    expect(promptText(wrapper)).toBe('向右滑动验证')

    expect(root(wrapper).style.height).toBe('40px')
    expectThemeBackground(root(wrapper).style.background, 'slide-verify-bg', 'rgb(247, 248, 250)')
    expect(root(wrapper).style.borderRadius).toBe('8px')

    expect(track(wrapper).style.width).toBe('40px')
    expect(track(wrapper).style.height).toBe('40px')
    expect(track(wrapper).style.transition).toBe('none')

    const element = button(wrapper).element as HTMLElement
    expect(element.style.width).toBe('40px')
    expect(element.style.height).toBe('40px')
    expect(element.style.borderWidth).toBe('1px')
    expect(element.style.borderColor).toBe('rgb(242, 243, 245)')
    expect(element.style.boxShadow).toContain('2px 8px')

    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('name')).toBe('double-right')
    expect(icon.props('size')).toBe('20px')
    expect(icon.props('color')).toBe('#4E5369FF')
    await dragTo(wrapper, 260)
    expect(promptText(wrapper)).toBe('验证通过')
    expect(wrapper.find<HTMLElement>('.wd-slide-verify__track-text-inner').element.style.color).toBe('rgb(255, 255, 255)')
  })

  it('自定义文案、空字符串回落与 customClass/customStyle 覆盖', async () => {
    const wrapper = await mountVerify({
      text: '自定义提示',
      successText: '通过',
      customClass: 'my-slide-verify',
      customStyle: 'background:#123456;border-radius:2px;'
    })
    expect(wrapper.find('.wd-slide-verify__text-inner').text()).toBe('自定义提示')
    await dragTo(wrapper, 260)
    expect(promptText(wrapper)).toBe('通过')
    expect(wrapper.classes()).toContain('my-slide-verify')
    expect(root(wrapper).style.background).toBe('rgb(18, 52, 86)')
    expect(root(wrapper).style.borderRadius).toBe('2px')

    const fallback = await mountVerify({ text: '', successText: '' })
    expect(fallback.find('.wd-slide-verify__text-inner').text()).toBe('向右滑动验证')
    await touchStart(fallback)
    await touchMove(fallback, 260)
    expect(promptText(fallback)).toBe('向右滑动验证')
    await fallback.setProps({ text: '继续拖动', slideText: '' })
    expect(promptText(fallback)).toBe('继续拖动')
    await touchEnd(fallback)
    expect(promptText(fallback)).toBe('验证通过')
  })

  it('使用 backgroundColor / activeBackgroundColor 覆盖，位置为 0 时激活区域透明', async () => {
    const wrapper = await mountVerify({ backgroundColor: '#000000', activeBackgroundColor: '#ffffff' })
    expect(root(wrapper).style.background).toBe('rgb(0, 0, 0)')
    expect(track(wrapper).style.background).toBe('transparent')
    await touchStart(wrapper)
    await touchMove(wrapper, 100)
    expect(track(wrapper).style.background).toBe('rgb(255, 255, 255)')
    await touchEnd(wrapper)
  })
})

describe('测量与拖动几何', () => {
  it('按实测宽高计算最大位移：拖动中宽度 = 位移 + 滑块尺寸', async () => {
    const wrapper = await mountVerify()
    await touchStart(wrapper)
    await touchMove(wrapper, 100)
    expect(track(wrapper).style.width).toBe('140px')
    expect(wrapper.classes()).toContain('is-dragging')
    await touchMove(wrapper, 260)
    expect(track(wrapper).style.width).toBe('300px')
    await touchEnd(wrapper)
    expect(wrapper.emitted('success')).toHaveLength(1)
    // 旧版 success/fail 无 payload，x 保持一致。
    expect(wrapper.emitted('success')?.[0]).toEqual([])
    expect(wrapper.classes()).toContain('is-success')
    const successIcon = wrapper.find('.wd-slide-verify__button-icon--success')
    expect(successIcon.exists()).toBe(true)
    // 成功图标尺寸落点类必须落在真实图标节点上（颜色/尺寸最终值另由受控探针回填）。
    expect(successIcon.classes()).toContain('wd-slide-verify__button-icon--success-size')
  })

  it('负向拖动限制在 0，向上超出终点限制在 maxPosition', async () => {
    const wrapper = await mountVerify()
    await touchStart(wrapper)
    await touchMove(wrapper, -80)
    expect(track(wrapper).style.width).toBe('40px')
    await touchEnd(wrapper)
    expect(wrapper.emitted('fail')).toHaveLength(1)
    expect(wrapper.emitted('success')).toBeUndefined()

    const over = await mountVerify()
    await touchStart(over)
    await touchMove(over, 9999)
    expect(track(over).style.width).toBe('300px')
    await touchEnd(over)
    expect(over.emitted('success')).toHaveLength(1)
  })

  it('滑到容差范围仍显示拖动提示，抬手才显示成功，失败与重置恢复初始提示', async () => {
    const wrapper = await mountVerify({ text: '请拖动', slideText: '正在验证', successText: '已通过' })
    expect(promptText(wrapper)).toBe('请拖动')
    await touchStart(wrapper)
    await touchMove(wrapper, 249)
    expect(promptText(wrapper)).toBe('正在验证')
    await touchEnd(wrapper)
    expect(promptText(wrapper)).toBe('请拖动')
    expect(wrapper.emitted('fail')).toHaveLength(1)
    await touchStart(wrapper)
    await touchMove(wrapper, 250)
    expect(promptText(wrapper)).toBe('正在验证')
    expect(wrapper.emitted('success')).toBeUndefined()
    await touchEnd(wrapper)
    expect(promptText(wrapper)).toBe('已通过')
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(promptText(wrapper)).toBe('已通过')
    wrapper.vm.reset()
    await nextTick()
    expect(promptText(wrapper)).toBe('请拖动')
  })

  it.each(['touchcancel', 'disabled', 'reset'])('%s 中断拖动后恢复提示，不触发结果事件', async (action) => {
    const wrapper = await mountVerify({ text: '请拖动', slideText: '正在验证' })
    await touchStart(wrapper)
    await touchMove(wrapper, 260)
    if (action === 'touchcancel') await button(wrapper).trigger('touchcancel')
    if (action === 'disabled') await wrapper.setProps({ disabled: true })
    if (action === 'reset') wrapper.vm.reset()
    await touchEnd(wrapper)
    expect(promptText(wrapper)).toBe('请拖动')
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toBeUndefined()
    await wrapper.setProps({ disabled: false })
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('拖动提示独立使用当前主题值，不借用常态或成功态的 CSS 开关', async () => {
    const color = ref('#123456')
    const slideText = ref('滑动中')
    const wrapper = mount(
      defineComponent({
        setup() {
          provideGlobalConfig(() => ({
            themeVars: {
              slideVerifyTextColor: '#112233',
              slideVerifySuccessTextColor: color.value,
              slideVerifyTextFontSize: '17px',
              slideVerifyTextLineHeight: '23px'
            }
          }))
          return () => h(WdSlideVerify, { slideText: slideText.value })
        }
      })
    )
    wrappers.push(wrapper)
    await flush()
    const label = () => wrapper.get<HTMLElement>('.wd-slide-verify__text-inner')
    await touchStart(wrapper)
    expect(label().element.style.color).toBe('rgb(17, 34, 51)')
    expect(label().element.style.fontSize).toBe('17px')
    expect(label().element.style.lineHeight).toBe('23px')
    expect(label().classes()).not.toContain('wd-slide-verify__text-inner--color')
    await touchMove(wrapper, 240)
    expect(label().element.style.color).toBe('rgb(18, 52, 86)')
    expect(label().classes()).not.toContain('wd-slide-verify__track-text-inner--color')
    color.value = '#abcdef'
    slideText.value = ''
    await nextTick()
    expect(label().text()).toBe('向右滑动验证')
    expect(label().element.style.color).toBe('rgb(171, 205, 239)')
    await button(wrapper).trigger('touchcancel')
    expect(label().classes()).not.toContain('wd-slide-verify__text-inner--dragging')
  })

  it.each([
    { name: '轻触起点', moves: [], tolerance: undefined, pass: false },
    { name: '拖到终点后回到起点', moves: [8, 0], tolerance: undefined, pass: false },
    { name: '有限容差大于行程时轻触', moves: [], tolerance: 25, pass: false },
    { name: '向右拖动 1px', moves: [1], tolerance: undefined, pass: true },
    { name: '尚未进入容差范围', moves: [1], tolerance: 6, pass: false },
    { name: '刚好进入容差范围', moves: [2], tolerance: 6, pass: true },
    { name: '正无穷容差允许起点', moves: [], tolerance: Number.POSITIVE_INFINITY, pass: true }
  ])('8px 行程：$name', async ({ moves, tolerance, pass }) => {
    currentRect.width = 48
    const wrapper = await mountVerify({ tolerance })
    await touchStart(wrapper)
    for (const x of moves) await touchMove(wrapper, x)
    await touchEnd(wrapper)
    expect(wrapper.emitted(pass ? 'success' : 'fail')).toHaveLength(1)
    expect(wrapper.emitted(pass ? 'fail' : 'success')).toBeUndefined()
    expect(promptText(wrapper)).toBe(pass ? '验证通过' : '向右滑动验证')
  })

  it('容差边界：tolerance 10 时 250 成功、249 失败', async () => {
    const success = await mountVerify({ tolerance: 10 })
    await dragTo(success, 250)
    expect(success.emitted('success')).toHaveLength(1)
    expect(success.emitted('fail')).toBeUndefined()

    const fail = await mountVerify({ tolerance: 10 })
    await dragTo(fail, 249)
    expect(fail.emitted('fail')).toHaveLength(1)
    expect(fail.emitted('fail')?.[0]).toEqual([])
    expect(fail.emitted('success')).toBeUndefined()
    expect(track(fail).style.width).toBe('40px')
    expect(track(fail).style.transition).toBe('all 0.3s ease')
  })

  it('tolerance 0 必须精确到终点；负数与 NaN 始终不通过', async () => {
    const exact = await mountVerify({ tolerance: 0 })
    await dragTo(exact, 260)
    expect(exact.emitted('success')).toHaveLength(1)

    const near = await mountVerify({ tolerance: 0 })
    await dragTo(near, 259)
    expect(near.emitted('fail')).toHaveLength(1)

    const negative = await mountVerify({ tolerance: -1 })
    await dragTo(negative, 260)
    expect(negative.emitted('success')).toBeUndefined()
    expect(negative.emitted('fail')).toHaveLength(1)

    const notANumber = await mountVerify({ tolerance: Number.NaN })
    await dragTo(notANumber, 260)
    expect(notANumber.emitted('success')).toBeUndefined()
    expect(notANumber.emitted('fail')).toHaveLength(1)
  })

  it('成功一次后不再重复拖动或重复发 success', async () => {
    const wrapper = await mountVerify()
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toHaveLength(1)
    await touchStart(wrapper, 0)
    expect(wrapper.classes()).not.toContain('is-dragging')
    await touchMove(wrapper, 100)
    expect(track(wrapper).style.width).toBe('300px')
    await touchEnd(wrapper)
    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(wrapper.emitted('fail')).toBeUndefined()
  })

  it('一次手势最多发一次 fail，没有 touchstart 的 touchend 不产生事件', async () => {
    const wrapper = await mountVerify()
    await touchEnd(wrapper)
    expect(wrapper.emitted('fail')).toBeUndefined()
    await dragTo(wrapper, 100)
    expect(wrapper.emitted('fail')).toHaveLength(1)
    await touchEnd(wrapper)
    expect(wrapper.emitted('fail')).toHaveLength(1)
    expect(wrapper.emitted('success')).toBeUndefined()
  })

  it('多指加入时继续跟踪发起手指，其它手指抬起不结束拖动', async () => {
    const wrapper = await mountVerify()
    await touchStart(wrapper, 0, 0)
    await button(wrapper).trigger('touchmove', {
      touches: [
        { clientX: 100, clientY: 12, identifier: 1 },
        { clientX: 80, clientY: 12, identifier: 0 }
      ]
    })
    expect(track(wrapper).style.width).toBe('120px')
    await button(wrapper).trigger('touchend', {
      touches: [{ clientX: 80, clientY: 12, identifier: 0 }],
      changedTouches: [{ clientX: 100, clientY: 12, identifier: 1 }]
    })
    expect(wrapper.classes()).toContain('is-dragging')
    expect(wrapper.emitted('fail')).toBeUndefined()
    await touchMove(wrapper, 260, 0)
    await touchEnd(wrapper, 0, 260)
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('touchcancel 回到起点且不算成功、不发 success/fail，300ms 后关闭过渡', async () => {
    vi.useFakeTimers()
    const wrapper = await mountVerify()
    await touchStart(wrapper)
    await touchMove(wrapper, 200)
    expect(track(wrapper).style.width).toBe('240px')
    await button(wrapper).trigger('touchcancel', { touches: [], changedTouches: [{ clientX: 200, clientY: 12, identifier: 0 }] })
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toBeUndefined()
    expect(track(wrapper).style.width).toBe('40px')
    expect(track(wrapper).style.transition).toBe('all 0.3s ease')
    await vi.advanceTimersByTimeAsync(299)
    expect(track(wrapper).style.transition).toBe('all 0.3s ease')
    await vi.advanceTimersByTimeAsync(1)
    expect(track(wrapper).style.transition).toBe('none')
  })

  it('从 0 拖动到容差前松手 fail，回弹计时结束后可再次完整拖动成功', async () => {
    vi.useFakeTimers()
    const wrapper = await mountVerify({ tolerance: 10 })
    await dragTo(wrapper, 120)
    expect(wrapper.emitted('fail')).toHaveLength(1)
    expect(track(wrapper).style.width).toBe('40px')
    await vi.advanceTimersByTimeAsync(300)
    expect(track(wrapper).style.transition).toBe('none')
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('回弹期间再次拖动会取消上一轮过渡并继续验证', async () => {
    vi.useFakeTimers()
    const wrapper = await mountVerify({ tolerance: 10 })
    await dragTo(wrapper, 120)
    expect(track(wrapper).style.transition).toBe('all 0.3s ease')
    await touchStart(wrapper, 0)
    expect(track(wrapper).style.transition).toBe('none')
    await touchMove(wrapper, 260)
    expect(track(wrapper).style.width).toBe('300px')
    await touchEnd(wrapper)
    expect(wrapper.emitted('success')).toHaveLength(1)
  })
})

describe('禁用与动态禁用', () => {
  it('disabled 不响应触摸、不拖动、不成功，并应用禁用透明度', async () => {
    const wrapper = await mountVerify({ disabled: true })
    expect(wrapper.classes()).toContain('is-disabled')
    expect(root(wrapper).style.opacity).toBe('0.4')
    await touchStart(wrapper)
    expect(wrapper.classes()).not.toContain('is-dragging')
    await touchMove(wrapper, 260)
    await touchEnd(wrapper)
    expect(track(wrapper).style.width).toBe('40px')
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toBeUndefined()
  })

  it('拖动中途切换 disabled：立即结束拖动、回到起点且不发事件；恢复后可继续', async () => {
    const wrapper = await mountVerify()
    await touchStart(wrapper)
    await touchMove(wrapper, 200)
    expect(track(wrapper).style.width).toBe('240px')
    await wrapper.setProps({ disabled: true })
    await flush()
    expect(wrapper.classes()).not.toContain('is-dragging')
    expect(track(wrapper).style.width).toBe('40px')
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toBeUndefined()
    await touchEnd(wrapper)
    expect(wrapper.emitted('fail')).toBeUndefined()

    await wrapper.setProps({ disabled: false })
    await flush()
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toHaveLength(1)
  })
})

describe('reset / init / 隐藏恢复 / 卸载', () => {
  it('reset 清除成功状态、回到 0 并重启 300ms 过渡，可重复调用', async () => {
    vi.useFakeTimers()
    const wrapper = await mountVerify()
    await dragTo(wrapper, 260)
    expect(wrapper.classes()).toContain('is-success')
    wrapper.vm.reset()
    await nextTick()
    expect(wrapper.classes()).not.toContain('is-success')
    expect(track(wrapper).style.width).toBe('40px')
    expect(track(wrapper).style.transition).toBe('all 0.3s ease')
    wrapper.vm.reset()
    await vi.advanceTimersByTimeAsync(299)
    expect(track(wrapper).style.transition).toBe('all 0.3s ease')
    await vi.advanceTimersByTimeAsync(1)
    expect(track(wrapper).style.transition).toBe('none')
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toHaveLength(2)
  })

  it('init 返回 Promise 并按新尺寸更新可拖动距离', async () => {
    const wrapper = await mountVerify()
    await expect(wrapper.vm.init()).resolves.toBeUndefined()
    currentRect = { left: 0, top: 0, width: 200, height: 40 }
    await wrapper.vm.init()
    await flush()
    await dragTo(wrapper, 160)
    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(track(wrapper).style.width).toBe('200px')
  })

  it('并发 init 只提交最新测量结果，迟到的旧结果被忽略', async () => {
    measureMode = 'pending'
    const wrapper = await mountVerify()
    const second = wrapper.vm.init()
    await flush()
    await resolveFirstPending({ left: 0, top: 0, width: 300, height: 40 })
    await resolveFirstPending({ left: 0, top: 0, width: 200, height: 40 })
    await expect(second).resolves.toBeUndefined()
    await dragTo(wrapper, 9999)
    expect(track(wrapper).style.width).toBe('200px')
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('测量超时后不判成功，init 仍会结束', async () => {
    vi.useFakeTimers()
    measureMode = 'pending'
    const wrapper = await mountVerify()
    await vi.advanceTimersByTimeAsync(500)
    await flush()
    const pending = wrapper.vm.init()
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeUndefined()
    await flush()
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toHaveLength(1)
  })

  it('查询失败与零尺寸都不判成功，并提示未获得有效尺寸', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    measureMode = 'error'
    const failed = await mountVerify({ tolerance: 999 })
    await dragTo(failed, 260)
    expect(failed.emitted('success')).toBeUndefined()
    expect(failed.emitted('fail')).toHaveLength(1)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('未获得有效尺寸'))

    measureMode = 'sync'
    currentRect = { left: 0, top: 0, width: 0, height: 0 }
    const zero = await mountVerify({ tolerance: 999 })
    await dragTo(zero, 260)
    expect(zero.emitted('success')).toBeUndefined()
    expect(zero.emitted('fail')).toHaveLength(1)

    currentRect = { left: 0, top: 0, width: 40, height: 40 }
    const noDistance = await mountVerify({ tolerance: 10 })
    await dragTo(noDistance, 100)
    expect(noDistance.emitted('success')).toBeUndefined()
    expect(noDistance.emitted('fail')).toHaveLength(1)
  })

  it('挂载时零尺寸会在手势开始时补测，恢复后下一次拖动可成功', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    currentRect = { left: 0, top: 0, width: 0, height: 0 }
    const wrapper = await mountVerify()
    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toHaveLength(1)

    currentRect = { left: 0, top: 0, width: 300, height: 40 }
    await touchStart(wrapper)
    await flush()
    await touchEnd(wrapper)
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toHaveLength(2)

    await dragTo(wrapper, 260)
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('页面隐藏中断拖动且不发事件，恢复后重新测量可继续验证', async () => {
    const wrapper = await mountVerify()
    await touchStart(wrapper)
    await touchMove(wrapper, 200)
    expect(track(wrapper).style.width).toBe('240px')
    expect(pageHooks.hide).toHaveLength(1)
    pageHooks.hide[0]()
    await flush()
    expect(wrapper.classes()).not.toContain('is-dragging')
    expect(track(wrapper).style.width).toBe('40px')
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toBeUndefined()
    await touchEnd(wrapper)
    expect(wrapper.emitted('fail')).toBeUndefined()

    currentRect = { left: 0, top: 0, width: 240, height: 40 }
    pageHooks.show[0]()
    await flush()
    await dragTo(wrapper, 200)
    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(track(wrapper).style.width).toBe('240px')
  })

  it('卸载会终结在途 init Promise，迟到测量不再提交', async () => {
    measureMode = 'pending'
    const wrapper = await mountVerify()
    const pending = wrapper.vm.init()
    wrapper.unmount()
    await expect(pending).resolves.toBeUndefined()
    const late = pendingExecs.shift()
    expect(() => late?.([{ left: 0, top: 0, width: 300, height: 40 }])).not.toThrow()
    await flush()
  })
})

describe('插槽与图标能力', () => {
  it('四个插槽优先于默认内容，success-icon 在成功后出现', async () => {
    const wrapper = await mountVerify(
      { text: '初始属性', successText: '成功属性' },
      {
        slots: {
          text: '<view class="custom-text">Slot Text</view>',
          'success-text': '<view class="custom-success-text">Success Slot</view>',
          icon: '<view class="custom-icon">Icon Slot</view>',
          'success-icon': '<view class="custom-success-icon">OK</view>'
        }
      }
    )
    expect(wrapper.find('.custom-text').text()).toBe('Slot Text')
    expect(wrapper.find('.custom-success-text').exists()).toBe(false)
    expect(wrapper.find('.custom-icon').text()).toBe('Icon Slot')
    expect(wrapper.find('.custom-success-icon').exists()).toBe(false)
    expect(wrapper.find('.wd-slide-verify__text-inner').exists()).toBe(false)

    await touchStart(wrapper)
    await touchMove(wrapper, 260)
    expect(wrapper.text()).toContain('Slot Text')
    await wrapper.setProps({ slideText: '正在验证' })
    expect(wrapper.text()).toContain('正在验证')
    expect(wrapper.text()).not.toContain('Slot Text')
    expect(wrapper.find('.custom-success-text').exists()).toBe(false)
    await touchEnd(wrapper)
    expect(wrapper.get('.custom-success-text').text()).toBe('Success Slot')
    expect(wrapper.text()).not.toContain('成功属性')
    expect(wrapper.text()).not.toContain('Slot Text')
    expect(wrapper.find('.custom-success-icon').text()).toBe('OK')
    expect(wrapper.find('.custom-icon').exists()).toBe(false)
  })

  it('icon / successIcon / iconSize / successIconSize 映射到 wd-icon', async () => {
    const wrapper = await mountVerify({ icon: 'star', successIcon: 'success', iconSize: 30, successIconSize: '12' })
    expect(wrapper.findComponent(WdIcon).props('name')).toBe('star')
    expect(wrapper.findComponent(WdIcon).props('size')).toBe('30px')
    await dragTo(wrapper, 260)
    const successIcon = wrapper.findComponent(WdIcon)
    expect(successIcon.props('name')).toBe('success')
    expect(successIcon.props('size')).toBe('12px')
    expect(successIcon.props('color')).toBe('#12B886FF')

    const fallback = await mountVerify({ iconSize: 0 })
    expect(fallback.findComponent(WdIcon).props('size')).toBe('20px')
  })

  it('图片路径交给 wd-icon 的 image 分支', async () => {
    const wrapper = await mountVerify({ icon: '/static/icons/drag.png' })
    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('name')).toBe('/static/icons/drag.png')
    expect(icon.find('image').exists()).toBe(true)
  })

  it('cssIcon/iconPrefix 生成旧版类名，不伪造 Icon 透传', async () => {
    const css = await mountVerify({ icon: 'i-carbon-arrow-right', successIcon: 'i-carbon-checkmark', cssIcon: true })
    const cssNode = css.find<HTMLElement>('.wd-slide-verify__button-icon')
    expect(cssNode.classes()).toContain('wd-icon--css')
    expect(cssNode.classes()).toContain('i-carbon-arrow-right')
    expect(cssNode.element.style.width).toBe('20px')
    expect(css.findComponent(WdIcon).exists()).toBe(false)
    await dragTo(css, 260)
    const cssSuccess = css.find('.wd-slide-verify__button-icon--success')
    expect(cssSuccess.classes()).toContain('i-carbon-checkmark')

    const custom = await mountVerify({ icon: 'i-carbon-arrow-right', cssIcon: 'fish-icon' })
    expect(custom.find('.wd-slide-verify__button-icon').classes()).toContain('fish-icon')

    const prefix = await mountVerify({ icon: 'arrow-right', iconPrefix: 'fish' })
    const prefixNode = prefix.find('.wd-slide-verify__button-icon')
    expect(prefixNode.classes()).toEqual(expect.arrayContaining(['fish', 'fish-arrow-right']))
    expect(prefix.findComponent(WdIcon).exists()).toBe(false)

    const builtinPrefix = await mountVerify({ icon: 'arrow-right', iconPrefix: 'wd-icon' })
    expect(builtinPrefix.findComponent(WdIcon).exists()).toBe(true)
  })
})

describe('滑动验证的触点归属', () => {
  function finger(identifier: number, clientX: number) {
    return { identifier, clientX, clientY: 12 }
  }

  it.each(['touchend', 'touchcancel'])('第二指 %s 不会结束发起手指的拖动', async (action) => {
    const wrapper = await mountVerify({ slideText: '正在验证' })
    const slider = button(wrapper)
    const first = finger(0, 10)
    const middle = finger(0, 120)
    const other = finger(5, 126)
    const end = finger(0, 270)
    await slider.trigger('touchstart', { touches: [first], changedTouches: [first] })
    await slider.trigger('touchmove', { touches: [middle] })
    await slider.trigger('touchstart', { touches: [middle, other], changedTouches: [other] })
    await slider.trigger('touchmove', { touches: [finger(5, 279), middle], changedTouches: [finger(5, 279)] })
    expect((wrapper.get('.wd-slide-verify__track').element as HTMLElement).style.width).toBe('150px')
    await slider.trigger('touchmove', { touches: [end, other], changedTouches: [end] })
    await slider.trigger(action, { touches: [end], changedTouches: [other] })
    expect(wrapper.classes()).toContain('is-dragging')
    expect(wrapper.get('.wd-slide-verify__text').text()).toBe('正在验证')
    expect(wrapper.emitted('fail')).toBeUndefined()
    expect(wrapper.emitted('success')).toBeUndefined()
    await slider.trigger('touchend', { touches: [], changedTouches: [end] })
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it.each(['disabled', 'reset'])('%s 后新一轮跟踪新触点，忽略旧指的释放和迟到的取消', async (action) => {
    const wrapper = await mountVerify({ slideText: '正在验证' })
    const slider = button(wrapper)
    const old = finger(0, 120)
    const next = finger(5, 10)
    const end = finger(5, 270)
    await slider.trigger('touchstart', { touches: [old] })
    if (action === 'reset') {
      wrapper.vm.reset()
      await wrapper.vm.$nextTick()
    } else {
      await wrapper.setProps({ disabled: true })
      await wrapper.setProps({ disabled: false })
    }
    await slider.trigger('touchstart', { touches: [old, next], changedTouches: [next] })
    await slider.trigger('touchend', { touches: [next], changedTouches: [old] })
    expect(wrapper.classes()).toContain('is-dragging')
    expect(wrapper.emitted('fail')).toBeUndefined()
    await slider.trigger('touchmove', { touches: [end] })
    await slider.trigger('touchcancel', { changedTouches: [old] })
    expect(wrapper.classes()).toContain('is-dragging')
    await slider.trigger('touchend', { touches: [], changedTouches: [end] })
    expect(wrapper.emitted('success')).toHaveLength(1)
  })

  it('无 identifier 的单指事件可取消、重试并通过', async () => {
    const wrapper = await mountVerify({ slideText: '正在验证' })
    const slider = button(wrapper)
    const first = { clientX: 10, clientY: 12 }
    const last = { clientX: 270, clientY: 12 }
    await slider.trigger('touchstart', { touches: [first] })
    await slider.trigger('touchcancel', { touches: [], changedTouches: [first] })
    expect(wrapper.emitted('fail')).toBeUndefined()
    expect(wrapper.classes()).not.toContain('is-dragging')
    await slider.trigger('touchstart', { touches: [first] })
    await slider.trigger('touchmove', { touches: [last] })
    await slider.trigger('touchend', { touches: [], changedTouches: [] })
    expect(wrapper.emitted('success')).toHaveLength(1)
  })
})

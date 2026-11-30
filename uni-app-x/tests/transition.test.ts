import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { compile } from 'sass'
import { compileStyle } from 'vue/compiler-sfc'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import type { TransitionName } from '../uni_modules/wot-ui-x/components/wd-transition/types'

const app = ['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')
enableAutoUnmount(afterEach)
let frameClock = 0
let frameSequence = 0
const pendingFrames = new Map<number, FrameRequestCallback>()
async function prepareFrames() {
  await nextTick()
  for (let step = 0; step < 2; step++) {
    const callbacks = [...pendingFrames.values()]
    pendingFrames.clear()
    for (const callback of callbacks) callback(frameClock)
    await nextTick()
  }
}
beforeEach(() => {
  frameClock = 0
  pendingFrames.clear()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pendingFrames.set(++frameSequence, callback)
    return frameSequence
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pendingFrames.delete(id))
})
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
async function finish(ms = 300) {
  await prepareFrames()
  const end = frameClock + ms
  while (frameClock < end) {
    const increment = Math.min(16, end - frameClock)
    frameClock += increment
    await vi.advanceTimersByTimeAsync(increment)
    await prepareFrames()
  }
  await vi.advanceTimersByTimeAsync(0)
  await prepareFrames()
}
const frames: [TransitionName, string, string][] = [
  ['fade', 'translateX(0%)', '0'],
  ['fade-up', 'translateY(100%)', '0'],
  ['fade-down', 'translateY(-100%)', '0'],
  ['fade-left', 'translateX(-100%)', '0'],
  ['fade-right', 'translateX(100%)', '0'],
  ['slide-up', 'translateY(100%)', '1'],
  ['slide-down', 'translateY(-100%)', '1'],
  ['slide-left', 'translateX(-100%)', '1'],
  ['slide-right', 'translateX(100%)', '1'],
  ['zoom-in', 'scale(0.8)', '0'],
  ['zoom-out', 'scale(1.2)', '0']
]
describe('Transition 原型（逻辑和 CSS 产物，不代表原生动画）', () => {
  it.runIf(app)('App 首次和再次进入先提交隐藏起点，准备期间反向及卸载取消帧任务', async () => {
    const wrapper = mount(WdTransition, { props: { show: true, name: 'zoom-in', lazyRender: true } })
    await nextTick()
    const root = wrapper.get<HTMLElement>('.wd-transition')
    expect(root.element.style.opacity).toBe('0')
    expect(root.element.style.transform).toBe('scale(0.8)')
    expect(root.element.style.transitionDuration).toBe('0ms')
    expect(wrapper.emitted('enter')).toHaveLength(1)
    const firstFrame = [...pendingFrames.values()]
    pendingFrames.clear()
    firstFrame.forEach((callback) => callback(frameClock))
    await nextTick()
    expect(root.element.style.opacity).toBe('0')
    await prepareFrames()
    expect(root.element.style.opacity).toBe('0')
    expect(root.element.style.animationName).toBe('none')
    await finish(150)
    expect(Number(root.element.style.opacity)).toBeGreaterThan(0)
    expect(Number(root.element.style.opacity)).toBeLessThan(1)
    expect(root.element.style.transform).not.toBe('scale(0.8)')
    expect(root.element.style.transform).not.toBe('scale(1)')
    await finish(150)
    expect(root.element.style.opacity).toBe('1')
    await wrapper.setProps({ show: false })
    await finish()
    expect(root.element.style.display).toBe('none')
    await wrapper.setProps({ show: true })
    await nextTick()
    expect(root.element.style.opacity).toBe('0')
    expect(pendingFrames.size).toBe(1)
    await wrapper.setProps({ show: false })
    expect(pendingFrames.size).toBe(0)
    await finish()
    expect(wrapper.emitted('after-enter')).toHaveLength(1)
    expect(wrapper.emitted('after-leave')).toHaveLength(2)
    await wrapper.setProps({ show: true })
    wrapper.unmount()
    expect(pendingFrames.size).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })
  it.runIf(app)('App 不销毁时重复进出保留目标态，快速反向不重置可见起点', async () => {
    const wrapper = mount(WdTransition, { props: { show: true, name: 'slide-up', destroy: false } })
    await finish()
    const root = wrapper.get<HTMLElement>('.wd-transition')
    for (let i = 0; i < 3; i++) {
      await wrapper.setProps({ show: false })
      await finish(100)
      const interruptedTransform = root.element.style.transform
      await wrapper.setProps({ show: true })
      await nextTick()
      expect(root.element.style.transform).toBe(interruptedTransform)
      expect(pendingFrames.size).toBe(1)
      await finish()
      expect(root.element.style.transform).toBe('translateY(0%)')
      expect(root.element.style.display).toBe('')
    }
    expect(wrapper.emitted('after-leave')).toBeUndefined()
    await wrapper.setProps({ show: false })
    await finish()
    expect(root.element.style.transform).toBe('translateY(100%)')
    expect(root.element.style.display).toBe('')
    expect(wrapper.emitted('after-enter')).toHaveLength(4)
  })
  it('样式隔离后每种动画引用仍与实际关键帧同名', () => {
    const css = compile(resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-transition/index.scss')).css
    const scoped = compileStyle({ source: css, filename: 'wd-transition/index.scss', id: 'data-v-r17', scoped: true })
    expect(scoped.errors).toEqual([])
    for (const [name] of frames)
      for (const phase of ['enter', 'leave']) {
        expect(scoped.code).toContain(`animation-name: wd-transition-${name}-${phase}-r17;`)
        expect(scoped.code).toContain(`@keyframes wd-transition-${name}-${phase}-r17`)
      }
  })
  it('默认预渲染并隐藏；完整生命周期按序且 click 无参数', async () => {
    const calls: string[] = []
    const wrapper = mount(WdTransition, {
      props: {
        onBeforeEnter: () => calls.push('before-enter'),
        onEnter: () => calls.push('enter'),
        onAfterEnter: () => calls.push('after-enter'),
        onBeforeLeave: () => calls.push('before-leave'),
        onLeave: () => calls.push('leave'),
        onAfterLeave: () => calls.push('after-leave')
      },
      slots: { default: '<text>内容</text>' }
    })
    expect(wrapper.text()).toBe('内容')
    expect(wrapper.element.style.display).toBe('none')
    expect(calls).toEqual([])
    await wrapper.setProps({ show: true })
    await nextTick()
    expect(wrapper.element.style.display).toBe('')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toEqual([[]])
    await finish(299)
    expect(calls).toEqual(['before-enter', 'enter'])
    await finish(1)
    await wrapper.setProps({ show: false })
    await nextTick()
    expect(wrapper.element.style.display).toBe('')
    await finish()
    expect(wrapper.element.style.display).toBe('none')
    expect(calls).toEqual(['before-enter', 'enter', 'after-enter', 'before-leave', 'leave', 'after-leave'])
  })
  it.each(frames)('%s 的 CSS 进出关键帧与离场终态保持一致', async (name, transform, opacity) => {
    const css = compile(resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-transition/index.scss')).css
    const escaped = name.replaceAll('-', '\\-')
    const enter = css.match(new RegExp(`@keyframes wd-transition-${escaped}-enter \\{([\\s\\S]*?)\\n\\}`))?.[1]
    const leave = css.match(new RegExp(`@keyframes wd-transition-${escaped}-leave \\{([\\s\\S]*?)\\n\\}`))?.[1]
    const identity = name.endsWith('up') || name.endsWith('down') ? 'translateY(0%)' : name.startsWith('zoom') ? 'scale(1)' : 'translateX(0%)'
    expect(enter).toContain(`to {\n    transform: ${identity};\n    opacity: 1;`)
    expect(leave).toContain(`from {\n    transform: ${identity};\n    opacity: 1;`)
    expect(enter).toContain(`from {\n    transform: ${transform};\n    opacity: ${opacity};`)
    expect(leave).toContain(`to {\n    transform: ${transform};\n    opacity: ${opacity};`)
    const wrapper = mount(WdTransition, { props: { show: true, name, destroy: false } })
    await nextTick()
    if (app) {
      await prepareFrames()
      expect(wrapper.element.style.transitionDuration).toBe('0ms')
      expect(wrapper.element.style.transitionDuration).toBe('0ms')
      expect(wrapper.element.style.animationName).toBe('none')
    } else {
      expect(wrapper.classes()).toContain(`wd-transition--${name}-enter`)
      expect(wrapper.element.style.animationName).toBe('')
    }
    await finish()
    expect(wrapper.element.style.transform).toBe(identity)
    expect(wrapper.element.style.opacity).toBe('1')
    await wrapper.setProps({ show: false })
    await nextTick()
    if (!app) expect(wrapper.classes()).toContain(`wd-transition--${name}-leave`)
    await finish()
    expect(wrapper.element.style.transform).toBe(transform)
    expect(wrapper.element.style.opacity).toBe(opacity)
    expect(wrapper.element.style.display).toBe('')
    expect(wrapper.element.style.animationName).toBe('none')
  })
  it('懒渲染只影响首次挂载，destroy 隐藏后保留插槽实例', async () => {
    const created = vi.fn(),
      disposed = vi.fn()
    const Child = defineComponent({
      setup() {
        created()
        return () => h('text', '子组件')
      },
      unmounted: disposed
    })
    const wrapper = mount(WdTransition, { props: { lazyRender: true, duration: false }, slots: { default: () => h(Child) } })
    expect(created).not.toHaveBeenCalled()
    await wrapper.setProps({ show: true })
    await finish(0)
    expect(created).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ show: false })
    await finish(0)
    expect(wrapper.element.style.display).toBe('none')
    expect(disposed).not.toHaveBeenCalled()
    await wrapper.setProps({ show: true })
    await finish(0)
    expect(created).toHaveBeenCalledTimes(1)
    wrapper.unmount()
    expect(disposed).toHaveBeenCalledTimes(1)
  })
  it('进出时长独立，快速反向丢弃过期完成；动画中变更名称时长下次生效', async () => {
    const wrapper = mount(WdTransition, { props: { show: true, name: 'fade', duration: { enter: 100, leave: 200 } } })
    await nextTick()
    await finish(50)
    await wrapper.setProps({ show: false })
    await nextTick()
    await finish(50)
    expect(wrapper.emitted('after-enter')).toBeUndefined()
    await wrapper.setProps({ show: true })
    await nextTick()
    await wrapper.setProps({ name: 'zoom-in', duration: 500 })
    if (app) expect(wrapper.element.style.transitionDuration).toBe('0ms')
    else {
      expect(wrapper.classes()).toContain('wd-transition--fade-enter')
      expect(wrapper.element.style.animationDuration).toBe('100ms')
    }
    await finish(100)
    expect(wrapper.emitted('after-enter')).toHaveLength(1)
    expect(wrapper.emitted('after-leave')).toBeUndefined()
    await wrapper.setProps({ show: false })
    await nextTick()
    if (app) expect(wrapper.element.style.transitionDuration).toBe('0ms')
    else expect(wrapper.classes()).toContain('wd-transition--zoom-in-leave')
    await finish(499)
    expect(wrapper.element.style.display).toBe('')
    await finish(1)
    expect(wrapper.element.style.display).toBe('none')
    expect(wrapper.emitted('after-leave')).toHaveLength(1)
  })
  it.each([
    [false, 0],
    [true, 300],
    [-1, 0],
    [NaN, 300],
    [Infinity, 300]
  ] as const)('duration=%s 归一为 %s ms', async (duration, ms) => {
    const wrapper = mount(WdTransition, { props: { show: true, duration } })
    await nextTick()
    await prepareFrames()
    expect(app ? wrapper.element.style.transitionDuration : wrapper.element.style.animationDuration).toBe(`${app ? 0 : ms}ms`)
    await finish(ms)
    expect(wrapper.emitted('after-enter')).toHaveLength(1)
  })
  it('卸载和同批显隐不遗留完成事件或计时器，子节点事件不提前结束', async () => {
    const wrapper = mount(WdTransition, { props: { show: true }, slots: { default: '<text>内容</text>' } })
    await nextTick()
    await wrapper.get('text').trigger('animationend')
    await wrapper.get('text').trigger('transitionend')
    expect(wrapper.emitted('after-enter')).toBeUndefined()
    await wrapper.setProps({ show: false })
    await nextTick()
    wrapper.unmount()
    await finish(1000)
    expect(wrapper.emitted('after-enter')).toBeUndefined()
    expect(wrapper.emitted('after-leave')).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    const immediate = mount(WdTransition, { props: { show: true } })
    immediate.unmount()
    await nextTick()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('自定义样式及触摸开关有效；非法名称明确诊断并回退 fade', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(WdTransition, {
      props: { show: true, name: 'invalid' as TransitionName, customClass: 'custom', customStyle: 'width:80px;' }
    })
    await nextTick()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('单个内置动画'))
    expect(wrapper.classes()).toContain('custom')
    expect(wrapper.element.style.width).toBe('80px')
    const allowed = new Event('touchmove', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowed)
    expect(allowed.defaultPrevented).toBe(false)
    await wrapper.setProps({ disableTouchMove: true })
    const blocked = new Event('touchmove', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(blocked)
    expect(blocked.defaultPrevented).toBe(true)
  })
})

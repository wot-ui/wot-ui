import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import WdSignature from '../uni_modules/wot-ui-x/components/wd-signature/wd-signature.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import type { SignatureResult } from '../uni_modules/wot-ui-x/components/wd-signature/types'
import { isThemeStyleEnabled } from '../uni_modules/wot-ui-x/styles/theme-style'
import {
  createHarness,
  createJpegHeaderBase64,
  createPngBase64,
  fireTouch,
  flush,
  type Fake2DContext,
  type Harness
} from './signature-fixtures/signature-harness'

/**
 * wd-signature 组件契约：初始化/DPR、触点换算、事件顺序、历史步长与每笔参数、
 * 重绘/旋转/卸载、导出成功失败与尺寸校验。
 *
 * 仍是 Vue/jsdom + Canvas 指令桩：证明逻辑与竞态，不代表 Vapor、原生 Canvas、真实像素
 * 或连续触摸；这些由 Codex 在 iOS/H5/微信真实操作验收。
 */
enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: () => {}
}))

let harness: Harness
const isAndroidTest = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(1000)
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  harness = createHarness()
  vi.stubGlobal('uni', harness.uni)
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function mountSignature(props: Record<string, unknown> = {}, options: { slots?: Record<string, unknown> } = {}) {
  const wrapper = mount(WdSignature, { props: props as never, slots: options.slots as never })
  await flush()
  return wrapper
}

function canvasElement(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('canvas').element
}

function lastContext(): Fake2DContext {
  return harness.state.contexts[harness.state.contexts.length - 1]
}

function drawStroke(wrapper: ReturnType<typeof mount>, from: [number, number], to: [number, number], time = 1000) {
  const element = canvasElement(wrapper)
  vi.setSystemTime(time)
  fireTouch(element, 'touchstart', [from])
  vi.setSystemTime(time + 16)
  fireTouch(element, 'touchmove', [to])
  fireTouch(element, 'touchend', [to])
}

function buttons(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-button')
}

function buttonLabel(wrapper: ReturnType<typeof mount>, index: number) {
  return buttons(wrapper)[index].find('.wd-button__text').text()
}

function isButtonDisabled(wrapper: ReturnType<typeof mount>, index: number) {
  return buttons(wrapper)[index].find('button').attributes('disabled') !== undefined
}

async function clickButton(wrapper: ReturnType<typeof mount>, index: number) {
  await buttons(wrapper)[index].find('button').trigger('click')
  await flush()
}

/** 记录作用域插槽参数，用于断言历史与 canUndo/canRedo 契约。 */
function createProbe() {
  const state = { text: '' }
  const slot = (slotProps: Record<string, unknown>) => {
    const history = slotProps.historyList as unknown[]
    state.text = `${history.length}|${slotProps.canUndo}|${slotProps.canRedo}|${slotProps.currentStep}`
    return h('text', { class: 'signature-probe' }, state.text)
  }
  return { state, slot }
}

function probeValues(probe: { state: { text: string } }) {
  const [history, canUndo, canRedo, currentStep] = probe.state.text.split('|')
  return { history: Number(history), canUndo: canUndo === 'true', canRedo: canRedo === 'true', currentStep: Number(currentStep) }
}

function confirmResults(wrapper: ReturnType<typeof mount>): SignatureResult[] {
  return (wrapper.emitted('confirm') ?? []).map((args) => args[0] as SignatureResult)
}

describe('渲染与默认操作区', () => {
  it('主题边框覆盖保留带透明度的颜色，并遵守原有 CSS 准入', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { signatureBorder: '2px solid #12345680' } },
      slots: { default: () => h(WdSignature) }
    })
    await flush()

    const content = wrapper.get<HTMLElement>('.wd-signature__content')
    const enabled = isThemeStyleEnabled('signature-border', 'signature.content', 'border', '.wd-signature__content')
    expect(content.element.style.borderWidth).toBe(enabled ? '' : '2px')
    expect(content.element.style.borderColor).toBe(enabled ? '' : 'rgba(18, 52, 86, 0.502)')

    await wrapper.setProps({ themeVars: { signatureBorder: '3px dashed #1238' } })
    await flush()
    expect(content.element.style.borderStyle).toBe(enabled ? '' : 'dashed')
    expect(content.element.style.borderWidth).toBe(enabled ? '' : '3px')
    expect(content.element.style.borderColor).toBe(enabled ? '' : 'rgba(17, 34, 51, 0.533)')
  })

  it('渲染 canvas 与默认清空/确认按钮，默认宽 100%、高 150px', async () => {
    const wrapper = await mountSignature()
    expect(wrapper.classes()).toContain('wd-signature')
    const canvas = wrapper.find('canvas')
    expect(canvas.exists()).toBe(true)
    expect(canvas.attributes('id')).toMatch(/^wd-signature-/)
    expect(canvas.attributes('style')).toContain('width: 100%')
    expect(canvas.attributes('style')).toContain('height: 150px')
    expect(buttons(wrapper).map((_, index) => buttonLabel(wrapper, index))).toEqual(['清空', '确认'])
    expect(wrapper.find('.wd-signature__footer-items').exists()).toBe(true)
  })

  it('enableHistory 追加撤销/恢复且按历史上限禁用；自定义文案覆盖默认值', async () => {
    const wrapper = await mountSignature({ enableHistory: true, revokeText: '撤回', clearText: '清除', confirmText: '确定' })
    expect(buttons(wrapper).map((_, index) => buttonLabel(wrapper, index))).toEqual(['撤回', '恢复', '清除', '确定'])
    expect(isButtonDisabled(wrapper, 0)).toBe(true)
    expect(isButtonDisabled(wrapper, 1)).toBe(true)
  })

  it('undoText/redoText 保持旧版“声明但未消费”，不影响按钮文案', async () => {
    const wrapper = await mountSignature({ enableHistory: true, undoText: '旧撤销', redoText: '旧恢复' })
    expect(buttons(wrapper).map((_, index) => buttonLabel(wrapper, index))).toEqual(['撤销', '恢复', '清空', '确认'])
  })

  it('默认按钮之间使用组件令牌间距', async () => {
    const wrapper = await mountSignature({ enableHistory: true })
    expect(buttons(wrapper)[1].attributes('style')).toMatch(/margin-left:\s*8px/)
    expect(buttons(wrapper)[0].attributes('style') ?? '').not.toMatch(/margin-left:\s*8px/)
  })

  it('作用域插槽替换默认操作区并提供旧版参数名', async () => {
    const probe = createProbe()
    const wrapper = await mountSignature({ enableHistory: true }, { slots: { footer: probe.slot } })
    expect(wrapper.find('.signature-probe').exists()).toBe(true)
    expect(wrapper.find('.wd-signature__footer-items').exists()).toBe(false)
    expect(probeValues(probe)).toEqual({ history: 0, canUndo: false, canRedo: false, currentStep: 0 })
  })
})

describe('初始化、DPR 与异步保护', () => {
  it('按实测矩形与 DPR 设置位图、重置变换并只 scale 一次', async () => {
    harness = createHarness({ rect: { left: 10, top: 20, width: 300, height: 150 }, pixelRatio: 2 })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    const context = lastContext()

    expect(harness.state.measureCalls).toBeGreaterThanOrEqual(1)
    expect(harness.state.acquireCalls).toHaveLength(1)
    expect(harness.state.acquireCalls[0].id).toBe(wrapper.find('canvas').attributes('id'))
    expect(context.canvas.width).toBe(600)
    expect(context.canvas.height).toBe(300)
    expect(context.scales).toEqual([[2, 2]])
    expect(context.transforms[0]).toEqual([1, 0, 0, 1, 0, 0])
    expect(context.ops[0]).toMatchObject({ type: 'clearRect', width: 300, height: 150 })
  })

  it('显式 width/height 优先于实测矩形，背景透明时不铺底', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 120, height: 80 }, pixelRatio: 1 })
    vi.stubGlobal('uni', harness.uni)
    await mountSignature({ width: 300, height: 200 })
    const context = lastContext()
    expect(context.canvas.width).toBe(300)
    expect(context.canvas.height).toBe(200)
    expect(context.ops.some((op) => op.type === 'fillRect')).toBe(false)
  })

  it('backgroundColor 存在时按画布尺寸铺底', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 }, pixelRatio: 1 })
    vi.stubGlobal('uni', harness.uni)
    await mountSignature({ backgroundColor: '#f5f5f5' })
    const context = lastContext()
    expect(context.ops[1]).toMatchObject({ type: 'fillRect', x: 0, y: 0, width: 300, height: 150, fillStyle: '#f5f5f5' })
  })

  it('上下文失败后由 @ready 重试，不把失败留成永久 pending', async () => {
    harness = createHarness({ acquire: 'fail' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    expect(harness.state.contexts).toHaveLength(0)
    expect(wrapper.find('canvas').exists()).toBe(true)

    harness.state.acquire = 'success'
    await wrapper.find('canvas').trigger('ready')
    await flush()
    expect(harness.state.contexts).toHaveLength(1)
    expect(lastContext().ops.some((op) => op.type === 'clearRect')).toBe(true)
  })

  it('上下文超时后结束等待，晚到回调不产生绘制', async () => {
    harness = createHarness({ acquire: 'hang' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    expect(harness.state.acquireCalls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(1000)
    await flush()
    expect(harness.state.contexts).toHaveLength(0)

    harness.resolvePendingAcquire()
    await flush()
    expect(harness.state.contexts).toHaveLength(0)
    expect(wrapper.find('canvas').exists()).toBe(true)
  })

  it('卸载后清理窗口监听、取消晚到测量，不再重绘', async () => {
    harness = createHarness({ measureDelay: true })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    expect(harness.state.resizeHandlers).toHaveLength(1)
    const resizeHandler = harness.state.resizeHandlers[0]
    const measureCalls = harness.state.measureCalls
    wrapper.unmount()
    expect(harness.state.resizeHandlers).toHaveLength(0)
    harness.state.rect = { left: 0, top: 0, width: 10, height: 10 }
    harness.resolvePendingMeasure()
    resizeHandler()
    await flush()
    expect(harness.state.measureCalls).toBe(measureCalls)
    expect(harness.state.contexts).toHaveLength(0)
  })

  it('多实例使用不同 canvas id 与独立上下文', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const first = await mountSignature()
    const second = await mountSignature()
    expect(first.find('canvas').attributes('id')).not.toBe(second.find('canvas').attributes('id'))
    expect(harness.state.contexts).toHaveLength(2)

    drawStroke(first, [0, 0], [30, 30])
    await flush()
    expect(harness.state.contexts[0].pathOps().length).toBeGreaterThan(0)
    expect(harness.state.contexts[1].pathOps()).toHaveLength(0)
  })
})

describe('触摸坐标、连续笔迹与事件', () => {
  it('浏览器TouchList可连续落笔，不能取消的结束事件不调用preventDefault', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    const element = canvasElement(wrapper)
    const events = [
      ['touchstart', 10, 20],
      ['touchmove', 80, 60],
      ['touchend', 80, 60]
    ] as const
    for (const [type, clientX, clientY] of events) {
      vi.setSystemTime(Date.now() + 16)
      const event = new Event(type, { cancelable: type !== 'touchend' })
      const list = { 0: { clientX, clientY }, length: 1, item: () => ({ clientX, clientY }) }
      Object.defineProperty(event, 'touches', { value: type === 'touchend' ? { length: 0 } : list })
      Object.defineProperty(event, 'changedTouches', { value: list })
      const prevent = vi.spyOn(event, 'preventDefault')
      element.dispatchEvent(event)
      if (type === 'touchend') expect(prevent).not.toHaveBeenCalled()
      else expect(prevent).toHaveBeenCalled()
    }
    await flush()
    expect(wrapper.emitted('start')).toHaveLength(1)
    expect(wrapper.emitted('signing')).toHaveLength(1)
    expect(wrapper.emitted('end')).toHaveLength(1)
    expect(lastContext().ops.find((op) => op.type === 'lineTo')).toMatchObject({ x: 80, y: 60 })
  })

  it('按实测矩形换算 client 坐标并发出 start/signing/end', async () => {
    harness = createHarness({ rect: { left: 10, top: 20, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    const element = canvasElement(wrapper)

    vi.setSystemTime(1000)
    const startEvent = fireTouch(element, 'touchstart', [[15, 25]])
    vi.setSystemTime(1016)
    const moveEvent = fireTouch(element, 'touchmove', [[30, 45]])
    const endEvent = fireTouch(element, 'touchend', [[30, 45]])
    await flush()

    expect(wrapper.emitted('start')?.[0]?.[0]).toBe(startEvent)
    expect(wrapper.emitted('signing')?.[0]?.[0]).toBe(moveEvent)
    expect(wrapper.emitted('end')?.[0]?.[0]).toBe(endEvent)
    expect((startEvent as Event & { preventDefault: () => void }).preventDefault).toHaveBeenCalled()
    const context = lastContext()
    const lineTo = context.ops.find((op) => op.type === 'lineTo')
    expect(lineTo).toMatchObject({ x: 20, y: 25 })
    expect(context.ops.find((op) => op.type === 'moveTo')).toMatchObject({ x: 5, y: 5 })
  })

  it('重复点与相同时间戳不追加点位，避免抖动噪声', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    const element = canvasElement(wrapper)

    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[10, 10]])
    vi.setSystemTime(1016)
    fireTouch(element, 'touchmove', [[20, 20]])
    fireTouch(element, 'touchmove', [[20, 20]])
    fireTouch(element, 'touchmove', [[30, 30]])
    await flush()

    expect(wrapper.emitted('signing')).toHaveLength(1)
    expect(lastContext().ops.filter((op) => op.type === 'lineTo')).toHaveLength(1)
  })

  it('缺少 touches/clientX 的事件被忽略', async () => {
    const wrapper = await mountSignature()
    const element = canvasElement(wrapper)
    const event = new Event('touchstart', { bubbles: true, cancelable: true })
    Object.assign(event, { touches: [] })
    element.dispatchEvent(event)
    await flush()
    expect(wrapper.emitted('start')).toBeUndefined()
    expect(lastContext().pathOps()).toHaveLength(0)
  })

  it('touchcancel 按结束当前笔迹处理并保留已画内容', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ enableHistory: true })
    const element = canvasElement(wrapper)
    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[10, 10]])
    vi.setSystemTime(1016)
    fireTouch(element, 'touchmove', [[40, 40]])
    fireTouch(element, 'touchcancel', [[40, 40]])
    await flush()

    expect(wrapper.emitted('end')).toHaveLength(1)
    expect(wrapper.emitted('clear')).toBeUndefined()
  })

  it('单击（只有起点）在抬起时补一个圆点并计入历史', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const probe = createProbe()
    const wrapper = await mountSignature({ enableHistory: true }, { slots: { footer: probe.slot } })
    const element = canvasElement(wrapper)

    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[30, 40]])
    fireTouch(element, 'touchend', [[30, 40]])
    await flush()

    expect(lastContext().ops.some((op) => op.type === 'arc')).toBe(true)
    expect(probeValues(probe)).toMatchObject({ history: 1, canUndo: true })
  })

  it('disabled 时忽略新的落笔；禁用切换中途只截断后续点位', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const probe = createProbe()
    const wrapper = await mountSignature({ enableHistory: true, disabled: true }, { slots: { footer: probe.slot } })
    const element = canvasElement(wrapper)

    fireTouch(element, 'touchstart', [[10, 10]])
    fireTouch(element, 'touchmove', [[20, 20]])
    fireTouch(element, 'touchend', [[20, 20]])
    await flush()
    expect(wrapper.emitted('start')).toBeUndefined()
    expect(probeValues(probe).history).toBe(0)

    await wrapper.setProps({ disabled: false })
    vi.setSystemTime(2000)
    fireTouch(element, 'touchstart', [[10, 10]])
    vi.setSystemTime(2016)
    fireTouch(element, 'touchmove', [[20, 20]])
    await wrapper.setProps({ disabled: true })
    vi.setSystemTime(2032)
    fireTouch(element, 'touchmove', [[60, 60]])
    fireTouch(element, 'touchend', [[60, 60]])
    await flush()

    expect(wrapper.emitted('signing')).toHaveLength(1)
    expect(probeValues(probe).history).toBe(1)
    // 禁用只阻止新笔迹，历史上限与撤销仍可用（旧版语义）。
    expect(probeValues(probe).canUndo).toBe(true)
  })

  it('首次触摸时矩形未就绪：测量完成后补上起点与最近一次移动', async () => {
    harness = createHarness({ measureDelay: true, rect: { left: 10, top: 20, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    const element = canvasElement(wrapper)
    expect(harness.state.contexts).toHaveLength(0)

    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[30, 50]])
    expect(wrapper.emitted('start')).toBeUndefined()

    vi.setSystemTime(1016)
    fireTouch(element, 'touchmove', [[50, 70]])
    harness.resolvePendingMeasure()
    await flush()

    expect(wrapper.emitted('start')).toHaveLength(1)
    expect(wrapper.emitted('signing')).toHaveLength(1)
    expect(lastContext().ops.find((op) => op.type === 'lineTo')).toMatchObject({ x: 40, y: 50 })
  })
})

describe('历史步长与每笔参数', () => {
  it('落笔时快照颜色/宽度，重绘使用每笔自己的参数', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ enableHistory: true, penColor: '#ff0000', lineWidth: 3 })
    const element = canvasElement(wrapper)

    drawStroke(wrapper, [0, 0], [20, 20], 1000)
    await wrapper.setProps({ penColor: '#0000ff', lineWidth: 7 })
    drawStroke(wrapper, [40, 40], [60, 60], 2000)
    await flush()

    const context = lastContext()
    const strokes = context.ops.filter((op) => op.type === 'stroke') as unknown as { strokeStyle: string; lineWidth: number }[]
    expect(strokes.map((op) => [op.strokeStyle, op.lineWidth])).toEqual([
      ['#ff0000', 3],
      ['#0000ff', 7]
    ])

    context.ops.length = 0
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    await flush()
    const redrawn = context.ops.filter((op) => op.type === 'stroke') as unknown as { strokeStyle: string; lineWidth: number }[]
    expect(redrawn.map((op) => [op.strokeStyle, op.lineWidth])).toEqual([['#ff0000', 3]])
  })

  it('笔锋参数按每一笔快照：中途切换 pressure 不改变已画笔迹的重绘形态', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ enableHistory: true, pressure: true, minWidth: 1, maxWidth: 6 })
    const element = canvasElement(wrapper)
    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[0, 0]])
    vi.setSystemTime(1100)
    fireTouch(element, 'touchmove', [[15, 0]])
    vi.setSystemTime(1200)
    fireTouch(element, 'touchmove', [[30, 0]])
    fireTouch(element, 'touchend', [[30, 0]])
    await flush()
    await wrapper.setProps({ pressure: false })
    await flush()

    const context = lastContext()
    context.ops.length = 0
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    expect(context.ops.some((op) => op.type === 'quadraticCurveTo')).toBe(true)

    // 反向：普通笔迹在 pressure 打开后重绘仍保持直线段。
    await wrapper.setProps({ pressure: false })
    drawStroke(wrapper, [0, 40], [30, 40], 2000)
    await wrapper.setProps({ pressure: true })
    context.ops.length = 0
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    expect(context.ops.filter((op) => op.type === 'lineTo')).toHaveLength(1)
  })

  it('step=3 时按步长撤销/恢复，边界与 currentStep 同步', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const probe = createProbe()
    const wrapper = await mountSignature({ enableHistory: true, step: 3 }, { slots: { footer: probe.slot } })
    const element = canvasElement(wrapper)

    for (let index = 0; index < 5; index++) {
      drawStroke(wrapper, [index * 10, 0], [index * 10 + 5, 5], 1000 + index * 100)
    }
    await flush()
    expect(probeValues(probe)).toMatchObject({ history: 5, currentStep: 5, canUndo: true, canRedo: false })
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    await flush()
    expect(probeValues(probe)).toMatchObject({ history: 2, currentStep: 2, canUndo: true, canRedo: true })
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    expect(probeValues(probe)).toMatchObject({ history: 5, currentStep: 5, canUndo: true, canRedo: false })
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    await flush()
    expect(probeValues(probe)).toMatchObject({ history: 0, currentStep: 0, canUndo: false, canRedo: true })

    // 新笔清空重做记录（旧版契约）。
    drawStroke(wrapper, [0, 60], [20, 60], 5000)
    await flush()
    expect(probeValues(probe)).toMatchObject({ history: 1, canUndo: true, canRedo: false })
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    expect(probeValues(probe).history).toBe(1)
  })

  it('enableHistory=false 时公开 revoke/restore 仍可用（旧版运行时无开关）', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const probe = createProbe()
    const wrapper = await mountSignature({}, { slots: { footer: probe.slot } })
    drawStroke(wrapper, [0, 0], [10, 10], 1000)
    await flush()
    expect(probeValues(probe).history).toBe(1)
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    await flush()
    expect(probeValues(probe)).toMatchObject({ history: 0, canRedo: true })
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    expect(probeValues(probe).history).toBe(1)
  })

  it('step 大于历史数量时一次清空，恢复时同理', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const probe = createProbe()
    const wrapper = await mountSignature({ enableHistory: true, step: 9 }, { slots: { footer: probe.slot } })
    drawStroke(wrapper, [0, 0], [10, 10], 1000)
    drawStroke(wrapper, [0, 20], [10, 30], 2000)
    await flush()
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    await flush()
    expect(probeValues(probe).history).toBe(0)
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    expect(probeValues(probe).history).toBe(2)
  })

  it('step=0 不产生撤销/恢复动作', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const probe = createProbe()
    const wrapper = await mountSignature({ enableHistory: true, step: 0 }, { slots: { footer: probe.slot } })
    drawStroke(wrapper, [0, 0], [10, 10], 1000)
    await flush()
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    await flush()
    expect(probeValues(probe).history).toBe(1)
  })

  it('clear 重置历史、重做与 currentStep 并发出 clear 事件', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const probe = createProbe()
    const wrapper = await mountSignature({ enableHistory: true, backgroundColor: '#f5f5f5' }, { slots: { footer: probe.slot } })
    drawStroke(wrapper, [0, 0], [10, 10], 1000)
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    await flush()
    expect(probeValues(probe).canRedo).toBe(true)
    ;(wrapper.vm as unknown as { clear: () => void }).clear()
    await flush()
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(probeValues(probe)).toEqual({ history: 0, canUndo: false, canRedo: false, currentStep: 0 })
    const context = lastContext()
    expect(context.ops[context.ops.length - 1]).toMatchObject({ type: 'fillRect', fillStyle: '#f5f5f5' })
  })
})

describe('重绘语义回归（指令级、带容差）', () => {
  it('笔锋仅收到两个点时仍显示短线，撤回恢复保持一致', async () => {
    const wrapper = await mountSignature({ enableHistory: true, pressure: true })
    const context = lastContext()
    context.ops.length = 0
    drawStroke(wrapper, [20, 30], [60, 70])
    await flush()
    const live = context.pathOps()
    expect(live.some((op) => op.type === 'lineTo')).toBe(true)
    context.ops.length = 0
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    expect(context.pathOps().filter((op) => op.type !== 'clearRect' && op.type !== 'fillRect')).toEqual(live)
  })

  it('笔锋笔迹的重绘指令与实时绘制逐项一致（浮点容差）', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ enableHistory: true, pressure: true, minWidth: 1, maxWidth: 6 })
    const element = canvasElement(wrapper)
    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[0, 0]])
    vi.setSystemTime(1016)
    fireTouch(element, 'touchmove', [[12, 4]])
    vi.setSystemTime(1032)
    fireTouch(element, 'touchmove', [[28, 12]])
    vi.setSystemTime(1048)
    fireTouch(element, 'touchmove', [[40, 26]])
    fireTouch(element, 'touchend', [[40, 26]])
    await flush()

    const context = lastContext()
    const liveOps = context.pathOps().filter((op) => op.type !== 'clearRect' && op.type !== 'fillRect')
    expect(liveOps.some((op) => op.type === 'quadraticCurveTo')).toBe(true)

    context.ops.length = 0
    ;(wrapper.vm as unknown as { revoke: () => void }).revoke()
    ;(wrapper.vm as unknown as { restore: () => void }).restore()
    await flush()
    const redrawnOps = context.pathOps().filter((op) => op.type !== 'clearRect' && op.type !== 'fillRect')

    expect(redrawnOps.map((op) => op.type)).toEqual(liveOps.map((op) => op.type))
    for (let index = 0; index < liveOps.length; index++) {
      const live = liveOps[index]
      const redrawn = redrawnOps[index]
      expect(redrawn.type).toBe(live.type)
      for (const key of ['x', 'y', 'cpx', 'cpy']) {
        if (typeof live[key] === 'number') expect(Math.abs((redrawn[key] as number) - (live[key] as number))).toBeLessThan(1e-6)
      }
      if (typeof live.lineWidth === 'number') expect(redrawn.lineWidth).toBe(live.lineWidth)
      if (typeof live.strokeStyle === 'string') expect(redrawn.strokeStyle).toBe(live.strokeStyle)
    }
  })

  it('onHide 中途离页后 onShow 重绘包含未结束的当前笔迹', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    const element = canvasElement(wrapper)
    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[0, 0]])
    vi.setSystemTime(1016)
    fireTouch(element, 'touchmove', [[20, 20]])
    await flush()

    pageHooks.hide[0]()
    const context = lastContext()
    context.ops.length = 0
    pageHooks.show[0]()
    await flush()
    expect(context.ops.some((op) => op.type === 'lineTo')).toBe(true)

    fireTouch(element, 'touchend', [[20, 20]])
    await flush()
    expect(wrapper.emitted('end')).toHaveLength(1)
  })

  it('disableScroll=true 阻止冒泡/默认行为，false 时放行', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ disableScroll: true })
    const element = canvasElement(wrapper)
    const event = fireTouch(element, 'touchstart', [[0, 0]])
    expect((event as Event & { stopPropagation: () => void }).stopPropagation).toHaveBeenCalled()

    await wrapper.setProps({ disableScroll: false })
    const passthrough = fireTouch(element, 'touchmove', [[10, 10]])
    expect((passthrough as Event & { stopPropagation: () => void }).stopPropagation).not.toHaveBeenCalled()
  })
})

describe('重绘、尺寸变化与生命周期', () => {
  it('init(true) 重测尺寸并按历史重绘（旧版只铺背景，x 修正）', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ enableHistory: true })
    drawStroke(wrapper, [0, 0], [30, 30], 1000)
    await flush()

    harness.state.rect = { left: 0, top: 0, width: 200, height: 100 }
    ;(wrapper.vm as unknown as { init: (force?: boolean) => void }).init(true)
    await flush()

    const context = lastContext()
    expect(context.canvas.width).toBe(200)
    expect(context.canvas.height).toBe(100)
    const clearIndex = context.ops.map((op) => op.type).lastIndexOf('clearRect')
    const pathAfter = context.ops.slice(clearIndex).filter((op) => op.type === 'lineTo')
    expect(pathAfter).toHaveLength(1)
  })

  it('窗口 resize 重新读取 DPR、位图尺寸并重绘', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 }, pixelRatio: 1 })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    drawStroke(wrapper, [0, 0], [30, 30], 1000)
    harness.state.rect = { left: 0, top: 0, width: 375, height: 200 }
    harness.state.pixelRatio = 2
    harness.state.resizeHandlers[0]()
    await flush()
    const context = lastContext()
    expect(context.canvas.width).toBe(750)
    expect(context.canvas.height).toBe(400)
    expect(context.scales[context.scales.length - 1]).toEqual([2, 2])
  })

  it('onShow 重新测量并重绘，onHide 不抛错', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    drawStroke(wrapper, [0, 0], [30, 30], 1000)
    pageHooks.hide[0]()
    harness.state.rect = { left: 0, top: 0, width: 320, height: 160 }
    pageHooks.show[0]()
    await flush()
    expect(lastContext().canvas.width).toBe(320)
    expect(lastContext().canvas.height).toBe(160)
  })

  it('背景色变更立即重绘，无需等待撤销/恢复', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    await wrapper.setProps({ backgroundColor: '#f5f5f5' })
    await flush()
    const context = lastContext()
    expect(context.ops[context.ops.length - 1]).toMatchObject({ type: 'fillRect', fillStyle: '#f5f5f5' })
  })

  it('旋转参数按实际 pivot/origin 换算触点', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 375, height: 764 } })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({
      width: 764,
      height: 327,
      touchRotation: { angle: -90, pivotX: 187.5, pivotY: 406, originX: 358, originY: 135.5 }
    })
    const element = canvasElement(wrapper)
    vi.setSystemTime(1000)
    fireTouch(element, 'touchstart', [[102, 664]])
    vi.setSystemTime(1016)
    fireTouch(element, 'touchmove', [[102, 644]])
    fireTouch(element, 'touchend', [[122, 664]])
    await flush()

    const context = lastContext()
    const moveTo = context.ops.find((op) => op.type === 'moveTo') as unknown as { x: number; y: number }
    const lineTo = context.ops.find((op) => op.type === 'lineTo') as unknown as { x: number; y: number }
    expect(moveTo.x).toBeCloseTo(100)
    expect(moveTo.y).toBeCloseTo(50)
    expect(lineTo.x).toBeCloseTo(120)
    expect(lineTo.y).toBeCloseTo(50)
  })
})

describe('导出：真实图片、背景、质量与尺寸', () => {
  it('Web 导出返回 PNG data URL，上报逻辑尺寸 × exportScale', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 300, height: 150 }, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ exportScale: 2 })
    drawStroke(wrapper, [0, 0], [30, 30], 1000)
    await clickButton(wrapper, 1)

    const results = confirmResults(wrapper)
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ success: true, width: 600, height: 300 })
    expect(results[0].tempFilePath.startsWith('data:image/png;base64,')).toBe(true)
    // 导出后恢复屏幕位图，导出期间按 exportScale 临时放大。
    expect(lastContext().canvas.width).toBe(300)
    expect(lastContext().scales).toContainEqual([2, 2])
  })

  it('JPG + 透明背景先合成白色，并透传 quality', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ fileType: 'jpg', quality: 0.5 })
    const context = lastContext()
    context.ops.length = 0
    drawStroke(wrapper, [0, 0], [30, 30], 1000)
    context.ops.length = 0
    await clickButton(wrapper, 1)

    const call = context.canvas.calls[context.canvas.calls.length - 1]
    expect(call).toMatchObject({ type: 'image/jpeg', quality: 0.5 })
    const exportOps = context.ops
    const fillIndex = exportOps.findIndex((op) => op.type === 'fillRect')
    const firstPath = exportOps.findIndex((op) => op.type === 'moveTo')
    expect(exportOps[fillIndex]).toMatchObject({ fillStyle: '#FFFFFF' })
    expect(fillIndex).toBeLessThan(firstPath)
    expect(confirmResults(wrapper)[0]).toMatchObject({ success: true, width: 64, height: 32 })
  })

  it('DPR 与 exportScale 共同决定真实像素，上报尺寸不含 DPR', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 100, height: 50 }, pixelRatio: 3, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ exportScale: 2 })
    await clickButton(wrapper, 1)
    const results = confirmResults(wrapper)
    expect(results[0]).toMatchObject({ success: true, width: 200, height: 100 })
    // FakeElement 按导出时的位图尺寸生成 PNG，说明导出确实用了 100×2×3。
    expect(lastContext().canvas.calls).toHaveLength(1)
  })

  it('空画布也导出透明 PNG（旧版成功语义），不因空白判失败', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    await clickButton(wrapper, 1)
    expect(confirmResults(wrapper)[0]).toMatchObject({ success: true, width: 64, height: 32 })
  })

  it('导出尺寸与期望不一致时 success=false，不把 data URL 当有效图片', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 1, platform: 'web' })
    harness.state.dataUrlFactory = () => `data:image/png;base64,${createPngBase64(10, 10)}`
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    await clickButton(wrapper, 1)
    expect(confirmResults(wrapper)[0]).toMatchObject({ success: false, tempFilePath: '', width: 64, height: 32 })
  })

  it('canvas 不支持 toDataURL 时明确失败', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 1, platform: 'web', canvas: 'unsupported' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    await clickButton(wrapper, 1)
    expect(confirmResults(wrapper)[0]).toMatchObject({ success: false, tempFilePath: '' })
  })

  it('未初始化完成时 confirm 返回失败结果，不上报假路径', async () => {
    harness = createHarness({ acquire: 'fail' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ width: 300, height: 150 })
    ;(wrapper.vm as unknown as { confirm: () => void }).confirm()
    await flush()
    expect(confirmResults(wrapper)[0]).toMatchObject({ success: false, tempFilePath: '', width: 300, height: 150 })
  })

  it('连续 confirm 串行执行并各自回传结果', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 1, platform: 'web' })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature()
    ;(wrapper.vm as unknown as { confirm: () => void }).confirm()
    ;(wrapper.vm as unknown as { confirm: () => void }).confirm()
    await flush(20)
    expect(confirmResults(wrapper)).toHaveLength(2)
    expect(confirmResults(wrapper).every((result) => result.success)).toBe(true)
  })

  it('App 导出写盘期间卸载：不再 emit confirm，也不留下迟到的成功结果', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 1, platform: 'app' })
    const pendingWrites: (() => void)[] = []
    const files = new Map<string, string>()
    const uniMock = harness.uni as Record<string, unknown>
    uniMock.env = { CACHE_PATH: '/cache' }
    uniMock.getFileSystemManager = () => ({
      writeFile: (options: { filePath: string; data: string; success?: () => void }) => {
        files.set(options.filePath, options.data)
        pendingWrites.push(() => options.success?.())
      },
      getFileInfo: (options: { filePath: string; success?: (result: { size: number }) => void }) => {
        const data = files.get(options.filePath)
        options.success?.({ size: data ? Buffer.from(data, 'base64').length : 0 })
      },
      readFile: (options: { filePath: string; success?: (result: { data: string }) => void }) => {
        options.success?.({ data: files.get(options.filePath) ?? '' })
      },
      unlink: () => {}
    })
    vi.stubGlobal('uni', uniMock)
    const wrapper = await mountSignature()
    ;(wrapper.vm as unknown as { confirm: () => void }).confirm()
    await flush()
    expect(pendingWrites).toHaveLength(1)

    wrapper.unmount()
    pendingWrites[0]()
    await flush(20)
    expect(wrapper.emitted('confirm')).toBeUndefined()
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'mp-alipay').each(['png', 'jpg'] as const)('支付宝从签名画布按倍率和质量导出 %s', async (fileType) => {
    harness = createHarness({ platform: 'mp-alipay', rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 2 })
    const bytes = fileType === 'png' ? createPngBase64(256, 128) : createJpegHeaderBase64(256, 128)
    const path = `https://resource/signature.${fileType}`
    const unlink = vi.fn()
    harness.uni.getFileSystemManager = () => ({
      writeFile: vi.fn(),
      unlink,
      readFile: ({ success }: { success: (result: unknown) => void }) => success({ data: bytes }),
      getFileInfo: ({ success }: { success: (result: unknown) => void }) => success({ size: Buffer.from(bytes, 'base64').length })
    })
    vi.stubGlobal('uni', harness.uni)
    const wrapper = await mountSignature({ fileType, quality: 0.7, exportScale: 2 })
    drawStroke(wrapper, [2, 2], [30, 20])
    const output = vi.fn(async (options: { success: (result: unknown) => void }) => {
      options.success({ apFilePath: path })
      return { tempFilePath: path }
    })
    Object.assign(lastContext().canvas, { toTempFilePath: output })
    wrapper.vm.confirm()
    await flush(30)
    expect(output).toHaveBeenCalledWith(expect.objectContaining({ destWidth: 256, destHeight: 128, fileType, quality: 0.7 }))
    expect(confirmResults(wrapper)).toEqual([{ success: true, tempFilePath: path, width: 128, height: 64 }])
    expect(unlink).not.toHaveBeenCalled()
  })

  it('WeChat 导出走 canvasToTempFilePath，并按 exportScale 指定目标像素', async () => {
    harness = createHarness({ rect: { left: 0, top: 0, width: 64, height: 32 }, pixelRatio: 2, platform: 'mp-weixin' })
    const pngBase64 = createPngBase64(128, 64)
    const files = new Map<string, string>([['/tmp/signature.png', pngBase64]])
    const uniMock = harness.uni as Record<string, unknown>
    const calls: { width?: number; height?: number; destWidth?: number; destHeight?: number; fileType?: string; quality?: number }[] = []
    uniMock.getFileSystemManager = () => ({
      writeFile: () => {},
      getFileInfo: (options: { filePath: string; success?: (result: { size: number }) => void }) => {
        const data = files.get(options.filePath)
        options.success?.({ size: data ? Buffer.from(data, 'base64').length : 0 })
      },
      readFile: (options: { filePath: string; success?: (result: { data: string }) => void }) => {
        options.success?.({ data: files.get(options.filePath) ?? '' })
      },
      unlink: (options: { filePath: string; success?: () => void }) => {
        files.delete(options.filePath)
        options.success?.()
      }
    })
    uniMock.canvasToTempFilePath = (options: {
      width?: number
      height?: number
      destWidth?: number
      destHeight?: number
      fileType?: string
      quality?: number
      success?: (result: { tempFilePath: string }) => void
    }) => {
      calls.push(options)
      options.success?.({ tempFilePath: '/tmp/signature.png' })
    }
    vi.stubGlobal('uni', uniMock)

    const wrapper = await mountSignature()
    await clickButton(wrapper, 1)

    expect(calls).toHaveLength(1)
    // 源区域为当前位图 64×2 / 32×2；目标为 128×64（exportScale=1，DPR=2）。
    expect(calls[0]).toMatchObject({ width: 128, height: 64, destWidth: 128, destHeight: 64, fileType: 'png' })
    expect(confirmResults(wrapper)[0]).toMatchObject({ success: true, width: 64, height: 32, tempFilePath: '/tmp/signature.png' })
  })
})

describe('滚动后的坐标与原生导出画布', () => {
  it('每笔读取当前元素矩形，父容器滚动后起点仍落在触点下', async () => {
    const wrapper = await mountSignature()
    const canvas = canvasElement(wrapper) as HTMLCanvasElement
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ left: 20, top: -100, width: 300, height: 150 } as DOMRect)
    drawStroke(wrapper, [30, -90], [50, -70])
    await flush()
    expect(lastContext().ops).toContainEqual({ type: 'moveTo', x: 10, y: 10 })
    expect(lastContext().ops).toContainEqual({ type: 'lineTo', x: 30, y: 30 })
  })

  it('微信 Canvas 的局部 x/y 不受初始 boundingClientRect 影响', async () => {
    const wrapper = await mountSignature()
    const canvas = canvasElement(wrapper)
    const event = new Event('touchstart', { bubbles: true })
    Object.defineProperty(event, 'touches', { value: [{ x: 12, y: 24, clientX: 212, clientY: 324 }] })
    canvas.dispatchEvent(event)
    fireTouch(canvas, 'touchend', [[212, 324]])
    await flush()
    expect(lastContext().ops).toContainEqual(expect.objectContaining({ type: 'arc', x: 12, y: 24 }))
  })

  it('App 放大导出使用独立画布，完成后清理且保持主画布尺寸', async () => {
    harness.state.platform = 'app'
    harness.uni.env = { CACHE_PATH: '/cache' }
    harness.uni.getFileSystemManager = () => ({
      writeFile: (options: { fail?: (error: unknown) => void }) => options.fail?.({ errMsg: 'test file failure' })
    })
    const wrapper = await mountSignature({ width: 300, height: 150, exportScale: 2 })
    const original = lastContext()
    ;(wrapper.vm as unknown as { confirm: () => void }).confirm()
    await flush()
    if (isAndroidTest) await vi.advanceTimersByTimeAsync(120)
    expect(harness.state.acquireCalls).toHaveLength(2)
    expect(harness.state.acquireCalls[1].id).not.toBe(harness.state.acquireCalls[0].id)
    expect(original.canvas.width).toBe(300)
    expect(original.canvas.height).toBe(150)
    expect(wrapper.findAll('canvas')).toHaveLength(1)
  })

  it.skipIf(!isAndroidTest)('Android 原倍率 PNG 直接读取可见画布，无需重放', async () => {
    harness.state.platform = 'app'
    harness.uni.env = { CACHE_PATH: '/cache' }
    const writeFile = vi.fn()
    harness.uni.getFileSystemManager = () => ({ writeFile })
    const wrapper = await mountSignature()
    drawStroke(wrapper, [10, 20], [60, 40])
    const visible = lastContext()
    const originalOps = visible.ops.slice()
    ;(wrapper.vm as unknown as { confirm: () => void }).confirm()
    await flush()

    expect(harness.state.contexts).toEqual([visible])
    expect(visible.ops).toEqual(originalOps)
    expect(visible.canvas.calls).toHaveLength(1)
    expect(writeFile).toHaveBeenCalledTimes(1)
  })

  it.skipIf(!isAndroidTest)('Android 画板直读尺寸异常时，回退为同一笔迹快照的两轮重放', async () => {
    harness.state.platform = 'app'
    harness.uni.env = { CACHE_PATH: '/cache' }
    harness.uni.getFileSystemManager = () => ({
      writeFile: (options: { fail?: (error: unknown) => void }) => options.fail?.({ errMsg: 'test file failure' })
    })
    const wrapper = await mountSignature()
    drawStroke(wrapper, [10, 20], [60, 40])
    const invalidSnapshot = vi.fn(() => `data:image/png;base64,${createPngBase64(10, 10)}`)
    lastContext().canvas.toDataURL = invalidSnapshot
    ;(wrapper.vm as unknown as { confirm: () => void }).confirm()
    await flush()
    expect(invalidSnapshot).toHaveBeenCalledTimes(1)
    expect(harness.state.contexts).toHaveLength(2)
    const exportContext = lastContext()
    const firstPass = exportContext.pathOps()
    expect(firstPass).toContainEqual({ type: 'moveTo', x: 10, y: 20 })
    expect(exportContext.canvas.calls).toHaveLength(0)

    drawStroke(wrapper, [120, 50], [160, 80], 2000)
    await vi.advanceTimersByTimeAsync(120)
    expect(exportContext.pathOps()).toEqual([...firstPass, ...firstPass])
    expect(exportContext.canvas.calls).toHaveLength(1)
  })
})

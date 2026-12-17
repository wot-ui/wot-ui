import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import WdWatermark from '../uni_modules/wot-ui-x/components/wd-watermark/wd-watermark.vue'
import { resolveWatermarkTokens } from '../uni_modules/wot-ui-x/components/wd-watermark/local-tokens'
import type { ResolvedTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { createWatermarkRuntime, type WatermarkRuntime } from './watermark-fixtures/fake-canvas'

/**
 * wd-watermark 的逻辑契约测试。
 *
 * Canvas 用记录指令的桩替代：只能证明几何、换行、DPR、异步代次与清理逻辑，
 * 不等于 Vapor / 原生 Canvas 通过；真实像素、原生平铺、点击穿透与滚动由 Codex
 * 在 iOS 模拟器、H5、微信开发者工具实际验收。
 */
enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback)
}))

let runtime: WatermarkRuntime

beforeEach(() => {
  vi.useFakeTimers()
  runtime = createWatermarkRuntime()
  runtime.install()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 10) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
  await vi.advanceTimersByTimeAsync(0)
}

async function mountWatermark(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdWatermark, { props: props as never })
  await flush()
  return wrapper
}

/** jsdom 会把内联 style 规范化为 `position: fixed; left: 0px;`，断言前去掉空白。 */
function compactStyle(style: string) {
  return style.replace(/\s+/g, '')
}

function context() {
  expect(runtime.contexts.length).toBeGreaterThan(0)
  return runtime.contexts[runtime.contexts.length - 1]
}

describe('主题令牌', () => {
  it('优先 watermark-opacity，缺失回退 opacity-dimmer，再兜底 0.6', () => {
    const theme = (values: Record<string, string>) => values as unknown as ResolvedTheme
    expect(resolveWatermarkTokens(theme({ 'watermark-opacity': '0.25', 'opacity-dimmer': '0.6' })).opacity).toBe('0.25')
    expect(resolveWatermarkTokens(theme({ 'opacity-dimmer': '0.4' })).opacity).toBe('0.4')
    expect(resolveWatermarkTokens(theme({})).opacity).toBe('0.6')
    expect(resolveWatermarkTokens(theme({ 'watermark-opacity': 'oops', 'opacity-dimmer': '0.6' })).opacity).toBe('0.6')
  })
})

describe('默认值与根节点样式', () => {
  it('默认属性与旧源码一致', async () => {
    const wrapper = await mountWatermark()
    expect(wrapper.props('content')).toBe('')
    expect(wrapper.props('image')).toBe('')
    expect(wrapper.props('imageHeight')).toBe(100)
    expect(wrapper.props('imageWidth')).toBe(100)
    expect(wrapper.props('gutterX')).toBe(0)
    expect(wrapper.props('gutterY')).toBe(0)
    expect(wrapper.props('width')).toBe(100)
    expect(wrapper.props('height')).toBe(100)
    expect(wrapper.props('fullScreen')).toBe(true)
    expect(wrapper.props('color')).toBe('#C9CBD4')
    expect(wrapper.props('size')).toBe(14)
    expect(wrapper.props('fontStyle')).toBe('normal')
    expect(wrapper.props('fontWeight')).toBe('normal')
    expect(wrapper.props('fontFamily')).toBe('PingFang SC')
    expect(wrapper.props('rotate')).toBe(-25)
    expect(wrapper.props('zIndex')).toBe(1100)
    expect(wrapper.props('opacity')).toBeUndefined()
    expect(wrapper.props('layout')).toBe('grid')
  })

  it('根节点输出 fixed/z-index/opacity/pointer-events，customStyle 最后拼接', async () => {
    const wrapper = await mountWatermark({ customStyle: 'background-color:red;' })
    const style = compactStyle(wrapper.attributes('style') || '')
    expect(style).toContain('position:fixed')
    expect(style).toContain('left:0')
    expect(style).toContain('right:0')
    expect(style).toContain('top:0')
    expect(style).toContain('bottom:0')
    expect(style).toContain('overflow:hidden')
    expect(style).toContain('pointer-events:none')
    expect(style).toContain('z-index:1100')
    // 未传 opacity 时消费主题 opacity-dimmer，具体值 0.6；jsdom 会把它格式化成 opacity: 0.6。
    expect(style).toContain('opacity:0.6')
    expect(style.endsWith('background-color:red;')).toBe(true)
    expect(wrapper.classes()).toContain('wd-watermark')
    expect(wrapper.classes()).toContain('is-fullscreen')
    expect(wrapper.attributes('style') || '').not.toContain('background-image')
    expect(wrapper.attributes('style') || '').not.toContain('background-repeat')
  })

  it('fullScreen=false 使用 absolute；customClass 追加到根节点', async () => {
    const wrapper = await mountWatermark({ fullScreen: false, customClass: 'demo-watermark' })
    expect(wrapper.classes()).not.toContain('is-fullscreen')
    expect(wrapper.classes()).toContain('demo-watermark')
    expect(compactStyle(wrapper.attributes('style') || '')).toContain('position:absolute')
  })

  it('opacity 显式 0 原样输出，仍然绘制 canvas 内容', async () => {
    const wrapper = await mountWatermark({ opacity: 0, content: 'wot-ui' })
    expect(compactStyle(wrapper.attributes('style') || '')).toContain('opacity:0')
    expect(context().clears.length).toBeGreaterThan(0)
    expect(context().fills.length).toBeGreaterThan(0)
  })

  it('只有一个 canvas 节点，不随内容增长创建平铺节点', async () => {
    const wrapper = await mountWatermark({ content: 'wot-ui' })
    expect(wrapper.findAll('canvas')).toHaveLength(1)
  })
})

describe('grid / staggered 与 gutter 几何', () => {
  it('grid：tile=width+gutterX，内容居中于 width/height 内容区', async () => {
    await mountWatermark({ content: 'x', width: 100, height: 100, gutterX: 20, gutterY: 10 })
    const ctx = context()
    // 区域 300×200，tile 120×110 → 3 列 × 2 行。
    expect(ctx.translates).toEqual([
      [50, 50],
      [170, 50],
      [290, 50],
      [50, 160],
      [170, 160],
      [290, 160]
    ])
    expect(ctx.clips).toEqual([
      [0, 0, 120, 110],
      [120, 0, 120, 110],
      [240, 0, 120, 110],
      [0, 110, 120, 110],
      [120, 110, 120, 110],
      [240, 110, 120, 110]
    ])
  })

  it('staggered：2×2 block 只在左上/右下绘制，重复后相邻行水平错开一个 tile', async () => {
    runtime.rect = { width: 400, height: 300 }
    await mountWatermark({ content: 'x', width: 100, height: 100, layout: 'staggered' })
    const ctx = context()
    expect(ctx.translates).toEqual([
      [50, 50],
      [150, 150],
      [250, 50],
      [350, 150],
      [50, 250],
      [150, 350],
      [250, 250],
      [350, 350]
    ])
    expect(ctx.clips).toEqual([
      [0, 0, 200, 200],
      [200, 0, 200, 200],
      [0, 200, 200, 200],
      [200, 200, 200, 200]
    ])
  })

  it('旋转按角度转换为弧度；rotate=0 不倾斜', async () => {
    await mountWatermark({ content: 'x', rotate: 0 })
    expect(context().rotates.every((value) => value === 0)).toBe(true)

    runtime.rect = { width: 100, height: 100 }
    const wrapper = await mountWatermark({ content: 'y', rotate: -90 })
    const ctx = context()
    expect(ctx.rotates[0]).toBeCloseTo(-Math.PI / 2)
    wrapper.unmount()
  })

  it('病态小 tile 限制总绘制块数，避免无限增长', async () => {
    runtime.rect = { width: 390, height: 844 }
    await mountWatermark({ content: 'x', width: 1, height: 1 })
    const ctx = context()
    expect(ctx.translates.length).toBeGreaterThan(0)
    expect(ctx.translates.length).toBeLessThanOrEqual(4096)
    expect(ctx.clips.length).toBeLessThanOrEqual(4096)
  })
})

describe('文字换行、字体与颜色', () => {
  it('纯颜色重绘复用矩形，图片复用当前加载结果且失败后允许重试', async () => {
    const wrapper = await mountWatermark({ fullScreen: false, content: '水印', image: '/a.png' })
    const queries = runtime.queryCalls
    const images = runtime.images.length
    await wrapper.setProps({ color: '#ff0000', rotate: 15 })
    await flush()
    expect(runtime.queryCalls).toBe(queries)
    expect(runtime.images).toHaveLength(images)
    runtime.imageBehavior = () => 'error'
    await wrapper.setProps({ image: '/broken.png' })
    await flush()
    const failedImages = runtime.images.length
    runtime.imageBehavior = () => 'load'
    await wrapper.setProps({ color: '#00ff00' })
    await flush()
    expect(runtime.images).toHaveLength(failedImages + 1)
    await wrapper.setProps({ customStyle: 'width:500px;' })
    await flush()
    expect(runtime.queryCalls).toBeGreaterThan(queries)
  })
  it('按字符换行，中文与长词都不断词', async () => {
    runtime.rect = { width: 100, height: 100 }
    await mountWatermark({ content: 'abcdefghijklm', width: 100, height: 100 })
    const ctx = context()
    expect(ctx.fills.map((item) => item.text)).toEqual(['abcdefghij', 'klm'])
    // 行高 = 14×1.2 = 16.8；整体垂直居中。
    expect(ctx.translates[0]).toEqual([50, 50])
    expect(ctx.fills[0].y).toBeCloseTo(-8.4)
    expect(ctx.fills[1].y).toBeCloseTo(8.4)
  })

  it('中文长文本换行与旧版一致', async () => {
    runtime.rect = { width: 90, height: 100 }
    await mountWatermark({ content: '多行文字水印测试自动换行效果展示', width: 90, height: 100 })
    const ctx = context()
    // 每行 9 个汉字（9×10=90 不超过 90），第 10 个字符触发换行。
    expect(ctx.fills.map((item) => item.text)).toEqual(['多行文字水印测试自', '动换行效果展示'])
  })

  it('fontStyle/fontWeight/fontFamily/size/color 全部进入绘制指令', async () => {
    runtime.rect = { width: 100, height: 100 }
    await mountWatermark({
      content: 'x',
      width: 100,
      height: 100,
      fontStyle: 'italic',
      fontWeight: 700,
      fontFamily: 'Arial',
      size: 18,
      color: '#ff0000'
    })
    const ctx = context()
    expect(ctx.fills[0].font).toBe('italic normal 700 18px Arial')
    expect(ctx.fills[0].fillStyle).toBe('#ff0000')
    expect(ctx.fills[0].text).toBe('x')
  })

  it('空内容清空旧图，不再绘制文字', async () => {
    runtime.rect = { width: 100, height: 100 }
    const wrapper = await mountWatermark({ content: 'old', width: 100, height: 100 })
    const ctx = context()
    const clearsAfterFirstPaint = ctx.clears.length
    const fillsAfterFirstPaint = ctx.fills.length
    expect(fillsAfterFirstPaint).toBeGreaterThan(0)

    await wrapper.setProps({ content: '' })
    await flush()

    expect(ctx.clears.length).toBeGreaterThan(clearsAfterFirstPaint)
    expect(ctx.fills.length).toBe(fillsAfterFirstPaint)
  })
})

describe('图片水印与图文优先级', () => {
  it('图片优先于文字，base64/网络地址原样传递给 createImage', async () => {
    await mountWatermark({
      image: 'data:image/png;base64,abc',
      content: '这段文字不应绘制',
      imageWidth: 38,
      imageHeight: 38
    })
    const ctx = context()
    expect(ctx.fills).toHaveLength(0)
    expect(runtime.images[0].src).toBe('data:image/png;base64,abc')
    expect(ctx.drawImages[0]).toMatchObject({ x: -19, y: -19, width: 38, height: 38 })
  })

  it('网络图片不追加 timestamp 等查询参数', async () => {
    const wrapper = await mountWatermark({ image: 'https://wot-ui.cn/logo.svg?sig=abc', content: '' })
    if (process.env.WOT_X_TEST_PLATFORM === 'app' || process.env.WOT_X_TEST_PLATFORM === 'app-harmony') {
      expect(wrapper.find('image').attributes('src')).toBe('https://wot-ui.cn/logo.svg?sig=abc')
      expect(runtime.images).toHaveLength(0)
    } else {
      expect(runtime.images[0].src).toBe('https://wot-ui.cn/logo.svg?sig=abc')
    }
  })

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'app')('SVG失败透明、换源可恢复，并可切回Canvas文字', async () => {
    const wrapper = await mountWatermark({ image: '/a.svg', imageWidth: 38, imageHeight: 38 })
    expect(wrapper.find('canvas').exists()).toBe(false)
    const image = wrapper.find('image')
    expect(image.attributes('style')).toContain('rotate(-25deg)')
    await image.trigger('error')
    expect(wrapper.findAll('image')).toHaveLength(0)
    await wrapper.setProps({ image: '/b.svg', layout: 'staggered' })
    await flush()
    expect(wrapper.findAll('image').length).toBeGreaterThan(0)
    expect(wrapper.findAll('image').every((item) => item.attributes('src') === '/b.svg')).toBe(true)
    await wrapper.setProps({ image: '', content: 'restored' })
    await flush()
    expect(wrapper.findAll('image')).toHaveLength(0)
    expect(wrapper.find('canvas').exists()).toBe(true)
    expect(context().fills.length).toBeGreaterThan(0)
  })

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'app')('病态小tile的原生SVG节点数量有界', async () => {
    const wrapper = await mountWatermark({ image: '/a.svg', width: 1, height: 1, layout: 'staggered' })
    expect(wrapper.findAll('image').length).toBeLessThanOrEqual(512)
    expect(wrapper.findAll('image').length).toBeGreaterThan(0)
  })

  it.skipIf(process.env.WOT_X_TEST_PLATFORM !== 'app')('SVG切换A到B再回A时忽略第一代A的迟到错误', async () => {
    const wrapper = await mountWatermark({ image: '/a.svg' })
    const oldImage = wrapper.find('image')
    await wrapper.setProps({ image: '/b.svg' })
    await wrapper.setProps({ image: '/a.svg' })
    await flush()
    const currentImage = wrapper.find('image')
    expect(currentImage.element).not.toBe(oldImage.element)
    await oldImage.trigger('error')
    expect(wrapper.findAll('image').length).toBeGreaterThan(0)
    await currentImage.trigger('error')
    expect(wrapper.findAll('image')).toHaveLength(0)
  })

  it('图片加载失败时清空画布，不绘制上一帧或假成功', async () => {
    runtime.imageBehavior = () => 'error'
    await mountWatermark({ image: 'https://example.com/broken.png', content: 'fallback text' })
    const ctx = context()
    expect(ctx.drawImages).toHaveLength(0)
    expect(ctx.fills).toHaveLength(0)
    expect(ctx.clears.length).toBeGreaterThan(0)
  })

  it('图片加载超时后结束等待并保持透明', async () => {
    runtime.imageBehavior = () => 'hang'
    await mountWatermark({ image: 'https://example.com/slow.png' })
    const ctx = context()
    await vi.advanceTimersByTimeAsync(10000)
    await flush()
    expect(ctx.drawImages).toHaveLength(0)
    expect(ctx.clears.length).toBeGreaterThan(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('快速切换图片时只有最新地址可以落笔，旧图晚到被丢弃', async () => {
    runtime.imageBehavior = () => 'hang'
    const wrapper = await mountWatermark({ image: 'https://example.com/a.png' })
    expect(runtime.pendingImages.map((item) => item.src)).toEqual(['https://example.com/a.png'])

    await wrapper.setProps({ image: 'https://example.com/b.png' })
    await flush()
    expect(runtime.pendingImages.map((item) => item.src)).toEqual(['https://example.com/a.png', 'https://example.com/b.png'])

    runtime.resolvePendingImage(1, true)
    await flush()
    const ctx = context()
    // 默认 300×200 区域、100×100 tile → 6 个 drawImage 指令。
    expect(ctx.drawImages.length).toBeGreaterThan(0)
    expect(ctx.drawImages.every((item) => item.image === runtime.images[1])).toBe(true)
    const drawsAfterLatest = ctx.drawImages.length

    runtime.resolvePendingImage(0, true)
    await flush()
    expect(ctx.drawImages).toHaveLength(drawsAfterLatest)
  })

  it('卸载后迟到的图片不再绘制', async () => {
    runtime.imageBehavior = () => 'hang'
    const wrapper = await mountWatermark({ image: 'https://example.com/a.png' })
    const ctx = context()
    wrapper.unmount()
    runtime.resolvePendingImage(0, true)
    await flush()
    expect(ctx.drawImages).toHaveLength(0)
  })

  it('图片切换为空字符串时回到文字绘制', async () => {
    const wrapper = await mountWatermark({ image: 'https://example.com/a.png' })
    const ctx = context()
    expect(ctx.drawImages.length).toBeGreaterThan(0)

    await wrapper.setProps({ image: '', content: 'text again' })
    await flush()
    expect(ctx.fills.length).toBeGreaterThan(0)
    expect(ctx.fills[0].text).toBe('text again')
  })
})

describe('DPR、测量与动态 props', () => {
  it('DPR=2 时位图按 2 倍设置，变换只 scale 一次，字号仍为逻辑值', async () => {
    runtime.dpr = 2
    await mountWatermark({ content: 'wot-ui' })
    const ctx = context()
    expect(ctx.canvas.width).toBe(600)
    expect(ctx.canvas.height).toBe(400)
    expect(ctx.scales).toEqual([[2, 2]])
    expect(ctx.translates[0]).toEqual([50, 50])
    expect(ctx.fills[0].font).toBe('normal normal normal 14px PingFang SC')
  })

  it('动态修改宽度/间距/布局/字号/颜色后按新值重建', async () => {
    const wrapper = await mountWatermark({ content: 'x' })
    await wrapper.setProps({
      width: 150,
      gutterX: 10,
      layout: 'staggered',
      rotate: 0,
      size: 20,
      color: '#ff0000',
      fontFamily: 'Arial',
      fontStyle: 'italic',
      fontWeight: 700
    })
    await flush()
    const ctx = context()
    // 第一次绘制仍保留在记录里；只看最近一次重建新增的两条指令。
    expect(ctx.translates.slice(-2)).toEqual([
      [75, 50],
      [235, 150]
    ])
    expect(ctx.fills[ctx.fills.length - 1].font).toBe('italic normal 700 20px Arial')
    expect(ctx.fills[ctx.fills.length - 1].fillStyle).toBe('#ff0000')
    expect(ctx.rotates.slice(-2).every((value) => value === 0)).toBe(true)
  })

  it('局部测量失败时保持透明，不无限等待', async () => {
    runtime.queryMode = 'fail'
    runtime.rect = null
    await mountWatermark({ fullScreen: false, content: 'x' })
    const ctx = context()
    await vi.advanceTimersByTimeAsync(1000)
    await flush()
    expect(ctx.clears).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('全屏测量失败时回退窗口尺寸', async () => {
    runtime.queryMode = 'fail'
    runtime.rect = null
    runtime.windowSize = { width: 360, height: 720 }
    await mountWatermark({ content: 'x' })
    await vi.advanceTimersByTimeAsync(500)
    await flush()
    const ctx = context()
    expect(ctx.canvas.width).toBe(360)
    expect(ctx.canvas.height).toBe(720)
    expect(ctx.clears.length).toBeGreaterThan(0)
  })

  it('Canvas 上下文获取失败后，@ready 可重新尝试创建', async () => {
    runtime.acquireMode = 'fail'
    const wrapper = await mountWatermark({ content: 'x' })
    expect(runtime.acquireCalls.length).toBe(1)
    expect(runtime.contexts).toHaveLength(0)

    runtime.acquireMode = 'success'
    await wrapper.find('canvas').trigger('ready')
    await flush()

    expect(runtime.contexts.length).toBe(1)
    expect(context().clears.length).toBeGreaterThan(0)
  })

  it('首次获取上下文未完成时收到 @ready，随后失败会重试一次并绘制', async () => {
    runtime.acquireMode = 'hang'
    const wrapper = await mountWatermark({ content: 'x' })
    await wrapper.find('canvas').trigger('ready')
    await wrapper.find('canvas').trigger('ready')
    expect(runtime.acquireCalls).toHaveLength(1)

    runtime.acquireMode = 'success'
    runtime.completeAcquire(false)
    await flush()

    expect(runtime.acquireCalls).toHaveLength(2)
    expect(context().fills.length).toBeGreaterThan(0)
  })

  it('首次获取成功时不会因获取期间的 @ready 重复初始化', async () => {
    runtime.acquireMode = 'hang'
    const wrapper = await mountWatermark({ content: 'x' })
    await wrapper.find('canvas').trigger('ready')
    runtime.completeAcquire(true)
    await flush()

    expect(runtime.acquireCalls).toHaveLength(1)
    expect(context().fills.length).toBeGreaterThan(0)
  })

  it('上下文获取超时后结束等待，迟到 success 不落笔', async () => {
    runtime.acquireMode = 'hang'
    await mountWatermark({ content: 'x' })
    await vi.advanceTimersByTimeAsync(1200)
    await flush()
    runtime.completeAcquire(true)
    await flush()
    for (const ctx of runtime.contexts) expect(ctx.clears).toHaveLength(0)
  })

  it('窗口 resize 后重新测量并按新尺寸绘制', async () => {
    await mountWatermark({ content: 'x' })
    const ctx = context()
    const queryCallsBefore = runtime.queryCalls
    runtime.rect = { width: 320, height: 240 }
    runtime.emitWindowResize()
    await vi.advanceTimersByTimeAsync(20)
    await flush()
    expect(runtime.queryCalls).toBeGreaterThan(queryCallsBefore)
    expect(ctx.canvas.width).toBe(320)
    expect(ctx.canvas.height).toBe(240)
  })

  it.skipIf((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin')('微信快照失败清除旧图，后续更新可恢复', async () => {
    const wrapper = await mountWatermark({ content: 'first' })
    expect(wrapper.find('image').attributes('src')).toBe(runtime.snapshot)
    expect(wrapper.find('canvas').attributes('style')).toContain('left: -10000px')
    runtime.snapshot = new Error('snapshot failed')
    await wrapper.setProps({ content: 'second' })
    await flush()
    expect(wrapper.find('image').exists()).toBe(false)
    runtime.snapshot = 'data:image/png;base64,bmV3'
    await wrapper.setProps({ content: 'third' })
    await flush()
    expect(wrapper.find('image').attributes('src')).toBe(runtime.snapshot)
    runtime.snapshot = 'data:,'
    await wrapper.setProps({ content: 'invalid snapshot' })
    await flush()
    expect(wrapper.find('image').exists()).toBe(false)
  })

  it('UniResizeObserver 尺寸变化触发重绘，卸载时断开', async () => {
    const observers: { callback: () => void; observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> }[] = []
    class FakeUniResizeObserver {
      observe = vi.fn()
      disconnect = vi.fn()
      constructor(callback: () => void) {
        observers.push({ callback, observe: this.observe, disconnect: this.disconnect })
      }
    }
    vi.stubGlobal('UniResizeObserver', FakeUniResizeObserver)

    const wrapper = await mountWatermark({ content: 'x' })
    if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin') {
      expect(observers).toHaveLength(0)
      runtime.rect = { width: 280, height: 180 }
      runtime.emitWindowResize()
      await vi.advanceTimersByTimeAsync(20)
      await flush()
      expect(context().canvas.width).toBe(280)
      expect(context().canvas.height).toBe(180)
      return
    }
    expect(observers).toHaveLength(1)
    expect(observers[0].observe).toHaveBeenCalled()

    runtime.rect = { width: 280, height: 180 }
    observers[0].callback()
    await vi.advanceTimersByTimeAsync(20)
    await flush()
    expect(context().canvas.width).toBe(280)
    expect(context().canvas.height).toBe(180)

    wrapper.unmount()
    expect(observers[0].disconnect).toHaveBeenCalled()
  })

  it('页面隐藏时丢弃迟到结果，恢复后按当前 props 重建', async () => {
    runtime.imageBehavior = () => 'hang'
    const wrapper = await mountWatermark({ image: 'https://example.com/a.png' })
    const ctx = context()
    pageHooks.hide.forEach((callback) => callback())
    runtime.resolvePendingImage(0, true)
    await flush()
    expect(ctx.drawImages).toHaveLength(0)

    await wrapper.setProps({ image: '', content: 'resumed' })
    pageHooks.show.forEach((callback) => callback())
    await flush()
    expect(ctx.fills.length).toBeGreaterThan(0)
    expect(ctx.fills[0].text).toBe('resumed')
  })
})

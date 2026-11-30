const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')

async function dragVerification(page, fraction) {
  const native = ['android', 'ios'].includes(process.env.UNI_OS_NAME)
  let left = 0
  let top = 0
  let rootSize
  let buttonSize
  for (const selector of ['.fixture', '.wd-slide-verify', '.wd-slide-verify__track', '.wd-slide-verify__button']) {
    const node = await page.$(selector)
    if (!node) throw new Error(`缺少拖动节点 ${selector}`)
    const offset = await node.offset()
    left = native ? left + offset.left : offset.left
    top = native ? top + offset.top : offset.top
    if (selector === '.wd-slide-verify') rootSize = await node.size()
    if (selector === '.wd-slide-verify__button') buttonSize = await node.size()
  }
  expect(rootSize.width).toBeGreaterThan(buttonSize.width)
  const info = await program.systemInfo()
  const viewport = await page.size()
  const start = {
    x: left + buttonSize.width / 2,
    y: top + buttonSize.height / 2 + (native ? info.screenHeight - viewport.height : 0)
  }
  const end = { x: start.x + (rootSize.width - buttonSize.width) * fraction, y: start.y }
  console.log('verification gesture', JSON.stringify({ start, end, rootSize, buttonSize }))
  if (native) await program.device.swipe(start.x, start.y, end.x, end.y, { duration: 700 })
  else {
    const button = await page.$('.wd-slide-verify__button')
    const point = (ratio) => ({
      identifier: 1,
      pageX: start.x + (end.x - start.x) * ratio,
      pageY: start.y,
      clientX: start.x + (end.x - start.x) * ratio,
      clientY: start.y
    })
    await button.touchstart({ touches: [point(0)], changedTouches: [point(0)] })
    for (let index = 1; index <= 8; index++) await button.touchmove({ touches: [point(index / 8)], changedTouches: [point(index / 8)] })
    await button.touchend({ touches: [], changedTouches: [point(1)] })
  }
}

async function waitTrackWidth(page, expected) {
  const deadline = Date.now() + 5000
  let width
  while (Date.now() < deadline) {
    width = (await (await page.$('.wd-slide-verify__track')).size()).width
    if (Math.abs(width - expected) < 1) return
    await page.waitFor(100)
  }
  throw new Error(`验证轨道宽度预期 ${expected}，实际 ${width}`)
}
defineCases('slide-verify', [
  {
    id: 'slide-verify.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-slide-verify__text-inner',
        expected: '滑动验证'
      },
      {
        kind: 'size',
        selector: '.wd-slide-verify',
        property: 'width',
        expected: 280,
        tolerance: 1
      }
    ]
  },
  {
    id: 'slide-verify.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-slide-verify__text-inner',
        expected: '滑动验证'
      },
      {
        kind: 'size',
        selector: '.wd-slide-verify',
        property: 'width',
        expected: 280,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-slide-verify__text-inner',
        expected: '请拖动滑块'
      }
    ]
  }
])

describe('SlideVerify 手势与公开复位', () => {
  captureAfterEach('slide-verify-gesture')
  testCase('[slide-verify.success-reset] 拖至终点成功后公开复位并再次验证', async () => {
    const page = await openFixture('slide-verify')
    await (await page.$('#change')).tap()
    await dragVerification(page, 1)
    await page.waitFor(async () => (await textOf(page, '#events')) === 'success:1;fail:0')
    await waitTrackWidth(page, 280)
    await (await page.$('#reset')).tap()
    const buttonWidth = (await (await page.$('.wd-slide-verify__button')).size()).width
    await waitTrackWidth(page, buttonWidth)
    await dragVerification(page, 1)
    await page.waitFor(async () => (await textOf(page, '#events')) === 'success:2;fail:0')
    await waitTrackWidth(page, 280)
  })
  testCase('[slide-verify.short-drag] 未达到终点回弹且仅派发一次失败', async () => {
    const page = await openFixture('slide-verify')
    await (await page.$('#change')).tap()
    await dragVerification(page, 0.4)
    await page.waitFor(async () => (await textOf(page, '#events')) === 'success:0;fail:1')
    const buttonWidth = (await (await page.$('.wd-slide-verify__button')).size()).width
    await waitTrackWidth(page, buttonWidth)
  })
  testCase('[slide-verify.disabled-drag] 禁用时完整拖动不通过且不派发失败', async () => {
    const page = await openFixture('slide-verify')
    await dragVerification(page, 1)
    expect(await textOf(page, '#events')).toBe('success:0;fail:0')
    const buttonWidth = (await (await page.$('.wd-slide-verify__button')).size()).width
    await waitTrackWidth(page, buttonWidth)
  })
})

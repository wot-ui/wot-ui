const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, waitText, textOf, captureAfterEach } = require('./helpers/page')

async function swipeBounds(page) {
  const native = ['android', 'ios'].includes(process.env.UNI_OS_NAME)
  let left = 0
  let top = 0
  let root
  for (const selector of ['.fixture', '.wd-swipe-action']) {
    root = await page.$(selector)
    if (!root) throw new Error(`缺少手势节点 ${selector}`)
    const offset = await root.offset()
    left = native ? left + offset.left : offset.left
    top = native ? top + offset.top : offset.top
  }
  const size = await root.size()
  const viewport = await page.size()
  const info = await program.systemInfo()
  return { native, root, left, top: top + (native ? info.screenHeight - viewport.height : 0), size }
}

async function swipeAction(page, direction) {
  const { native, root, left, top, size } = await swipeBounds(page)
  const start = { x: left + size.width * 0.5, y: top + size.height * 0.5 }
  const delta = direction === 'right' ? -100 : 100
  console.log('swipe action gesture', JSON.stringify({ start, delta, size }))
  if (native) await program.device.swipe(start.x, start.y, start.x + delta, start.y, { duration: 700 })
  else {
    const point = (ratio) => ({ identifier: 1, pageX: start.x + delta * ratio, pageY: start.y, clientX: start.x + delta * ratio, clientY: start.y })
    await root.touchstart({ touches: [point(0)], changedTouches: [point(0)] })
    for (let index = 1; index <= 6; index++) await root.touchmove({ touches: [point(index / 6)], changedTouches: [point(index / 6)] })
    await root.touchend({ touches: [], changedTouches: [point(1)] })
  }
}

async function tapAction(page, position) {
  const { native, root, left, top, size } = await swipeBounds(page)
  const x = left + (position === 'right' ? size.width - 40 : position === 'left' ? 40 : size.width / 2)
  const y = top + size.height / 2
  if (native) await program.device.tap(x, y)
  else {
    const point = { identifier: 1, pageX: x, pageY: y, clientX: x, clientY: y }
    await root.touchstart({ touches: [point], changedTouches: [point] })
    await root.touchend({ touches: [], changedTouches: [point] })
    await (await page.$(position === 'inside' ? '.wd-swipe-action__content' : `.wd-swipe-action__${position}`)).tap()
  }
}

async function expectOffset(page, x) {
  await steps(page, [{ kind: 'translate', selector: '.wd-swipe-action__wrapper', expected: { x, y: 0 }, tolerance: 1 }])
}
defineCases('swipe-action', [
  {
    id: 'swipe-action.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'translate',
        selector: '.wd-swipe-action__wrapper',
        expected: { x: 0, y: 0 }
      }
    ]
  },
  {
    id: 'swipe-action.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'translate',
        selector: '.wd-swipe-action__wrapper',
        expected: { x: 0, y: 0 }
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'translate',
        selector: '.wd-swipe-action__wrapper',
        expected: { x: -80, y: 0 }
      },
      {
        kind: 'tap',
        selector: '.wd-swipe-action__right'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'right'
      }
    ]
  }
])

describe('SwipeAction 设备手势与关闭拦截', () => {
  captureAfterEach('swipe-action-gesture')
  testCase('[swipe-action.swipe-both] 左右滑动展开操作区点击后关闭且回传正确位置', async () => {
    const page = await openFixture('swipe-action')
    await swipeAction(page, 'right')
    await waitText(page, '#status', 'right')
    await expectOffset(page, -80)
    await tapAction(page, 'right')
    await waitText(page, '#status', 'close')
    await waitText(page, '#result', 'right')
    await expectOffset(page, 0)
    await swipeAction(page, 'left')
    await waitText(page, '#status', 'left')
    await expectOffset(page, 80)
    await tapAction(page, 'left')
    await waitText(page, '#status', 'close')
    await waitText(page, '#result', 'left')
    await waitText(page, '#clicks', 'clicks:2')
    await expectOffset(page, 0)
  })
  testCase('[swipe-action.before-close] 拒绝关闭保持展开异步允许后才关闭并派发点击', async () => {
    const page = await openFixture('swipe-action')
    await (await page.$('#change')).tap()
    await expectOffset(page, -80)
    await (await page.$('#deny')).tap()
    await tapAction(page, 'right')
    await waitText(page, '#guard', 'click:right:deny')
    expect(await textOf(page, '#status')).toBe('right')
    expect(await textOf(page, '#clicks')).toBe('clicks:0')
    await expectOffset(page, -80)
    await (await page.$('#allow')).tap()
    await tapAction(page, 'right')
    await waitText(page, '#guard', 'click:right:async-allow')
    await waitText(page, '#status', 'close')
    await waitText(page, '#clicks', 'clicks:1')
    await expectOffset(page, 0)
  })
  testCase('[swipe-action.disabled-gesture] 禁用时拖动不展开解除后可展开且公开关闭有效', async () => {
    const page = await openFixture('swipe-action')
    await (await page.$('#disable')).tap()
    await swipeAction(page, 'right')
    expect(await textOf(page, '#status')).toBe('close')
    await expectOffset(page, 0)
    await (await page.$('#disable')).tap()
    await swipeAction(page, 'right')
    await waitText(page, '#status', 'right')
    await expectOffset(page, -80)
    await (await page.$('#close')).tap()
    await waitText(page, '#status', 'close')
    expect(await textOf(page, '#clicks')).toBe('clicks:0')
    await expectOffset(page, 0)
  })
})

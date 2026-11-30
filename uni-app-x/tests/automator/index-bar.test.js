const { defineCases, steps, sameColor } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function expectActive(page, label) {
  const deadline = Date.now() + 5000
  let actual
  while (Date.now() < deadline) {
    for (const node of await page.$$('.wd-index-bar__index-text')) {
      if ((await node.text()) !== label) continue
      actual = await node.style('color')
      if (sameColor(actual, '#ffffff')) return
    }
    await page.waitFor(100)
  }
  throw new Error(`激活索引预期 ${label}，实际 ${actual}`)
}

async function anchorTop(page, index) {
  if (process.env.UNI_OS_NAME === 'ios') {
    const scroll = await page.$('.wd-index-bar__content')
    const scrollTop = Number(await scroll.property('scrollTop'))
    if (!Number.isFinite(scrollTop)) throw new Error('原生 scrollTop 非有限数')
    return -scrollTop
  }
  const anchor = (await page.$$('.wd-index-anchor'))[index]
  if (!anchor) throw new Error(`缺少索引锚点 ${index}`)
  return (await anchor.offset()).top
}

async function expectScrolledTo(page, index, initialTop) {
  const deadline = Date.now() + 5000
  let top = initialTop
  while (Date.now() < deadline) {
    top = await anchorTop(page, index)
    if (top < initialTop - 300) return
    await page.waitFor(100)
  }
  throw new Error(`索引点击未证明实际滚动：初始 ${initialTop}，当前 ${top}`)
}
defineCases('index-bar', [
  {
    id: 'index-bar.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-index-anchor__text',
        expected: 'A'
      },
      {
        kind: 'count',
        selector: '.wd-index-bar__index',
        expected: 1
      }
    ]
  },
  {
    id: 'index-bar.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-index-anchor__text',
        expected: 'A'
      },
      {
        kind: 'count',
        selector: '.wd-index-bar__index',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-index-anchor__text',
        expected: 'B'
      },
      {
        kind: 'count',
        selector: '.wd-index-bar__index',
        expected: 2
      }
    ]
  }
])

describe('IndexBar 实际滚动定位', () => {
  captureAfterEach('index-bar-scroll')
  testCase('[index-bar.click-scroll] 点击末组索引实际滚动到锚点并可返回首组', async () => {
    const page = await openFixture('index-bar')
    await steps(page, [
      { kind: 'tap', selector: '#scrolling' },
      { kind: 'count', selector: '.wd-index-bar__index', expected: 3 }
    ])
    const initial = await anchorTop(page, 2)
    const indexes = await page.$$('.wd-index-bar__index')
    await indexes[2].tap()
    await expectActive(page, 'C')
    await expectScrolledTo(page, 2, initial)
    await indexes[0].tap()
    await expectActive(page, 'A')
    const deadline = Date.now() + 5000
    let current
    while (Date.now() < deadline) {
      current = await anchorTop(page, 2)
      if (Math.abs(current - initial) < 2) break
      await page.waitFor(100)
    }
    expect(Math.abs(current - initial)).toBeLessThan(2)
    console.log('index-bar click scroll', JSON.stringify({ initial, restored: current }))
  })
  testCase('[index-bar.sidebar-drag] 侧边栏从首项拖至末项改变激活索引并实际滚动', async () => {
    const page = await openFixture('index-bar')
    await steps(page, [
      { kind: 'tap', selector: '#scrolling' },
      { kind: 'count', selector: '.wd-index-bar__index', expected: 3 }
    ])
    const initial = await anchorTop(page, 2)
    const native = process.env.UNI_OS_NAME === 'ios'
    let left = 0
    let top = 0
    const sidebar = await page.$('.wd-index-bar__sidebar')
    for (const selector of ['.fixture', '#index-container', '.wd-index-bar', '.wd-index-bar__sidebar']) {
      const offset = await (await page.$(selector)).offset()
      left = native ? left + offset.left : offset.left
      top = native ? top + offset.top : offset.top
    }
    const size = await sidebar.size()
    const info = await program.systemInfo()
    const viewport = await page.size()
    const start = { x: left + size.width / 2, y: top + size.height / 6 + (native ? info.screenHeight - viewport.height : 0) }
    const end = { x: start.x, y: start.y + (size.height * 2) / 3 }
    console.log('index-bar sidebar gesture', JSON.stringify({ start, end, size }))
    if (native) await program.device.swipe(start.x, start.y, end.x, end.y, { duration: 700 })
    else {
      const point = (ratio) => ({
        identifier: 1,
        clientX: start.x,
        pageX: start.x,
        clientY: start.y + (end.y - start.y) * ratio,
        pageY: start.y + (end.y - start.y) * ratio
      })
      await sidebar.touchstart({ touches: [point(0)], changedTouches: [point(0)] })
      for (let index = 1; index <= 6; index++) await sidebar.touchmove({ touches: [point(index / 6)], changedTouches: [point(index / 6)] })
      await sidebar.touchend({ touches: [], changedTouches: [point(1)] })
    }
    await expectActive(page, 'C')
    await expectScrolledTo(page, 2, initial)
  })
})

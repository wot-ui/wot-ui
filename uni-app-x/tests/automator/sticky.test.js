const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')

async function moveScroll(page, reverse) {
  const scroll = await page.$('#scroll-area')
  if (process.env.UNI_OS_NAME !== 'ios') {
    await scroll.scrollTo(0, reverse ? 0 : 300)
    return
  }
  const rootOffset = await (await page.$('.fixture')).offset()
  const offset = await scroll.offset()
  const size = await scroll.size()
  const info = await program.systemInfo()
  const viewport = await page.size()
  const x = rootOffset.left + offset.left + size.width * 0.75
  const top = rootOffset.top + offset.top + info.screenHeight - viewport.height
  const startY = top + size.height * (reverse ? 0.15 : 0.85)
  const endY = top + size.height * (reverse ? 0.85 : 0.15)
  console.log('sticky scroll gesture', JSON.stringify({ x, startY, endY, size }))
  await program.device.swipe(x, startY, x, endY, { duration: 900 })
}
defineCases('sticky', [
  {
    id: 'sticky.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '粘性内容'
      },
      {
        kind: 'size',
        selector: '.wd-sticky',
        property: 'height',
        expected: 40,
        tolerance: 1
      }
    ]
  },
  {
    id: 'sticky.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '#content',
        expected: '粘性内容'
      },
      {
        kind: 'size',
        selector: '.wd-sticky',
        property: 'height',
        expected: 40,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'size',
        selector: '.wd-sticky',
        property: 'height',
        expected: 80,
        tolerance: 1
      }
    ]
  }
])

describe('Sticky 实际滚动吸顶', () => {
  captureAfterEach('sticky-scroll')
  testCase('[sticky.scroll-enter-leave] 真实滚动进入吸顶并返回顶部恢复自然布局', async () => {
    const page = await openFixture('sticky')
    await steps(page, [
      { kind: 'tap', selector: '#scrolling' },
      { kind: 'style', selector: '.wd-sticky', property: 'position', expected: 'relative' }
    ])
    await moveScroll(page, false)
    await steps(page, [{ kind: 'style', selector: '.wd-sticky', property: 'position', expected: 'fixed', timeout: 8000 }])
    expect(Number(await textOf(page, '#scroll-top'))).toBeGreaterThan(160)
    console.log(
      'sticky actual fixed',
      JSON.stringify({ scrollTop: await textOf(page, '#scroll-top'), top: await (await page.$('.wd-sticky')).style('top') })
    )
    await moveScroll(page, true)
    await steps(page, [{ kind: 'style', selector: '.wd-sticky', property: 'position', expected: 'relative', timeout: 8000 }])
    expect(Number(await textOf(page, '#scroll-top'))).toBeLessThan(160)
  })
})

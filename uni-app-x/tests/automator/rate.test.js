const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')

async function swipeRate(page, reverse = false) {
  const native = process.env.UNI_OS_NAME === 'ios'
  const rate = await page.$('.wd-rate')
  const rateOffset = await rate.offset()
  const rootOffset = await (await page.$('.fixture')).offset()
  const items = await page.$$('.wd-rate__item')
  const first = await items[0].offset()
  const last = await items[items.length - 1].offset()
  const size = await items[0].size()
  const info = await program.systemInfo()
  const viewport = await page.size()
  const baseX = native ? rootOffset.left + rateOffset.left : 0
  const baseY = native ? rootOffset.top + rateOffset.top + info.screenHeight - viewport.height : 0
  const left = baseX + first.left + size.width * 0.25
  const right = baseX + last.left + size.width * 0.25
  const y = baseY + first.top + size.height / 2
  const start = reverse ? right : left
  const end = reverse ? left : right
  console.log('rate actual swipe', JSON.stringify({ start, end, y, size, native }))
  if (native) {
    await program.device.swipe(start, y, end, y, { duration: 1000 })
  } else {
    const point = (fraction) => {
      const clientX = start + (end - start) * fraction
      return { identifier: 1, clientX, clientY: y, pageX: clientX, pageY: y, screenX: clientX, screenY: y }
    }
    await rate.touchstart({ touches: [point(0)], changedTouches: [point(0)] })
    await page.waitFor(150)
    for (let index = 1; index <= 12; index++) {
      await rate.touchmove({ touches: [point(index / 12)], changedTouches: [point(index / 12)] })
      await page.waitFor(40)
    }
    await rate.touchend({ touches: [], changedTouches: [point(1)] })
  }
}
defineCases('rate', [
  {
    id: 'rate.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-rate__zone--rest'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:0'
      }
    ]
  },
  {
    id: 'rate.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '.wd-rate__zone--rest'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:0'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '.wd-rate__zone--rest'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:1'
      },
      {
        kind: 'tap',
        selector: '.wd-rate__zone--rest'
      },
      {
        kind: 'text',
        selector: '#value',
        expected: 'value:0'
      }
    ]
  }
])

describe('Rate 半星点击与保护状态', () => {
  captureAfterEach('rate-half')
  testCase('[rate.half-boundaries] 半星实际热区与填充宽度对应仅重复最小分清空禁用只读阻止事件', async () => {
    const page = await openFixture('rate')
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '#half' },
      { kind: 'count', selector: '.wd-rate__zone--half', expected: 5 },
      { kind: 'tap', selector: '.wd-rate__zone--half', index: 0 },
      { kind: 'text', selector: '#value', expected: 'value:0.5' },
      { kind: 'text', selector: '#events', expected: 'changes:1;last:0.5' },
      { kind: 'ratio', selector: '.wd-rate__fill--half', parentSelector: '.wd-rate__item', expected: 0.5, tolerance: 0.02 },
      { kind: 'tap', selector: '.wd-rate__zone--half', index: 0 },
      { kind: 'text', selector: '#value', expected: 'value:0' },
      { kind: 'count', selector: '.wd-rate__fill', expected: 0 },
      { kind: 'tap', selector: '.wd-rate__zone--half', index: 2 },
      { kind: 'text', selector: '#value', expected: 'value:2.5' },
      { kind: 'count', selector: '.wd-rate__fill', expected: 3 },
      { kind: 'tap', selector: '.wd-rate__zone--half', index: 2 },
      { kind: 'text', selector: '#events', expected: 'changes:4;last:2.5' },
      { kind: 'text', selector: '#value', expected: 'value:2.5' },
      { kind: 'tap', selector: '#disabled' },
      { kind: 'tap', selector: '.wd-rate__zone--rest', index: 4 },
      { kind: 'text', selector: '#events', expected: 'changes:4;last:2.5' },
      { kind: 'tap', selector: '#disabled' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '.wd-rate__zone--rest', index: 4 },
      { kind: 'text', selector: '#events', expected: 'changes:4;last:2.5' },
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '.wd-rate__zone--rest', index: 4 },
      { kind: 'text', selector: '#value', expected: 'value:5' },
      { kind: 'text', selector: '#events', expected: 'changes:5;last:5' },
      { kind: 'count', selector: '.wd-rate__fill', expected: 5 }
    ])
  })

  testCase('[rate.swipe-selection] 实际横向滑动往返选择半星拖动最小值不清空禁用后不变', async () => {
    const page = await openFixture('rate')
    await steps(page, [
      { kind: 'tap', selector: '#change' },
      { kind: 'tap', selector: '#half' }
    ])
    await swipeRate(page)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: 'value:4.5' },
      { kind: 'count', selector: '.wd-rate__fill', expected: 5 },
      { kind: 'ratio', selector: '.wd-rate__fill--half', parentSelector: '.wd-rate__item', expected: 0.5, tolerance: 0.02 }
    ])
    await swipeRate(page, true)
    await steps(page, [{ kind: 'text', selector: '#value', expected: 'value:0.5' }])
    const events = await (await page.$('#events')).text()
    expect(events).toMatch(/^changes:[1-9]\d*;last:0\.5$/)
    await steps(page, [{ kind: 'tap', selector: '#disabled' }])
    await swipeRate(page)
    await steps(page, [
      { kind: 'text', selector: '#value', expected: 'value:0.5' },
      { kind: 'text', selector: '#events', expected: events }
    ])
  })
})

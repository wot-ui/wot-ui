const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')

async function dragSlider(page, { startRatio = 0.2, endRatio = 0.8, vertical = false, thumbIndex = 0 } = {}) {
  const selectors = ['.fixture', '.wd-slider', '.wd-slider__bar', '.wd-slider__track']
  const local = ['android', 'ios'].includes(process.env.UNI_OS_NAME)
  let left = 0
  let top = 0
  let track
  for (const selector of selectors) {
    const node = await page.$(selector)
    if (!node) throw new Error(`缺少手势定位节点 ${selector}`)
    const offset = await node.offset()
    left = local ? left + offset.left : offset.left
    top = local ? top + offset.top : offset.top
    track = await node.size()
  }
  expect(vertical ? track.height : track.width).toBeGreaterThan(100)
  const info = await program.systemInfo()
  const viewport = await page.size()
  const chrome = local ? info.screenHeight - viewport.height : 0
  const start = { x: left + track.width * (vertical ? 0.5 : startRatio), y: top + track.height * (vertical ? startRatio : 0.5) + chrome }
  const end = { x: vertical ? start.x : left + track.width * endRatio, y: vertical ? top + track.height * endRatio + chrome : start.y }
  console.log('slider device gesture', JSON.stringify({ start, end, track, info, viewport }))
  if (local) await program.device.swipe(start.x, start.y, end.x, end.y, { duration: 700 })
  else {
    const thumb = (await page.$$('.wd-slider__dot'))[thumbIndex]
    if (!thumb) throw new Error('缺少滑块触摸目标')
    const point = (fraction) => {
      const x = start.x + (end.x - start.x) * fraction
      const y = start.y + (end.y - start.y) * fraction
      return { identifier: 1, pageX: x, pageY: y, clientX: x, clientY: y }
    }
    await thumb.touchstart({ touches: [point(0)], changedTouches: [point(0)] })
    for (let index = 1; index <= 6; index++) {
      const position = point(index / 6)
      await thumb.touchmove({ touches: [position], changedTouches: [position] })
    }
    await thumb.touchend({ touches: [], changedTouches: [point(1)] })
  }
}

defineCases('slider', [
  {
    id: 'slider.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-slider__value--min',
        expected: '0'
      },
      {
        kind: 'text',
        selector: '.wd-slider__value--max',
        expected: '100'
      },
      {
        kind: 'count',
        selector: '.wd-slider__dot-slider',
        expected: 1
      }
    ]
  },
  {
    id: 'slider.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-slider__value--min',
        expected: '0'
      },
      {
        kind: 'text',
        selector: '.wd-slider__value--max',
        expected: '100'
      },
      {
        kind: 'count',
        selector: '.wd-slider__dot-slider',
        expected: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-slider__dot-slider',
        expected: 2
      }
    ]
  }
])

describe('slider 设备拖动', () => {
  captureAfterEach('slider-gesture')
  testCase('[slider.drag] 拖动滑块回写步长值并派发完整手势事件', async () => {
    const page = await openFixture('slider')
    await dragSlider(page)
    await page.waitFor(async () => Number(await textOf(page, '#slider-value')) === 80)
    expect(await textOf(page, '#slider-last-change')).toBe('80')
    const events = await textOf(page, '#slider-events')
    expect(events).toMatch(/^starts:1;moves:[1-9]\d*;ends:1;changes:1$/)
  })
  testCase('[slider.disabled-drag] 禁用滑块忽略设备拖动且不派发事件', async () => {
    const page = await openFixture('slider')
    await (await page.$('#disable')).tap()
    await dragSlider(page)
    expect(await textOf(page, '#slider-value')).toBe('20')
    expect(await textOf(page, '#slider-events')).toBe('starts:0;moves:0;ends:0;changes:0')
  })
  testCase('[slider.vertical-drag] 纵向滑块向下拖动回写步长值', async () => {
    const page = await openFixture('slider')
    await (await page.$('#vertical')).tap()
    await page.waitFor(async () => (await textOf(page, '#slider-layout')) === 'vertical;initial')
    await dragSlider(page, { vertical: true })
    await page.waitFor(async () => (await textOf(page, '#slider-value')) === '80')
    expect(await textOf(page, '#slider-last-change')).toBe('80')
  })
  testCase('[slider.range-drag] 双滑块分别拖动且事件回传完整区间', async () => {
    const page = await openFixture('slider')
    await (await page.$('#change')).tap()
    await page.waitFor(async () => (await textOf(page, '#slider-value')) === '[20,80]')
    await dragSlider(page, { endRatio: 0.5 })
    await page.waitFor(async () => (await textOf(page, '#slider-value')) === '[50,80]')
    await dragSlider(page, { startRatio: 0.8, endRatio: 1, thumbIndex: 1 })
    await page.waitFor(async () => (await textOf(page, '#slider-value')) === '[50,100]')
    expect(await textOf(page, '#slider-last-change')).toBe('[50,100]')
    expect(await textOf(page, '#slider-events')).toMatch(/^starts:2;moves:[1-9]\d*;ends:2;changes:2$/)
  })
  testCase('[slider.min-endpoint] 拖至最小端点后回写零值', async () => {
    const page = await openFixture('slider')
    await dragSlider(page, { endRatio: 0 })
    await page.waitFor(async () => (await textOf(page, '#slider-value')) === '0')
    expect(await textOf(page, '#slider-last-change')).toBe('0')
  })
  testCase('[slider.resize-drag] 宽度变化后公开重新测量恢复正确拖动比例', async () => {
    const page = await openFixture('slider')
    await (await page.$('#resize')).tap()
    await page.waitFor(async () => (await textOf(page, '#slider-layout')) === 'horizontal;resized')
    await page.waitFor(async () => Math.abs((await (await page.$('.wd-slider')).size()).width - 240) < 1)
    await dragSlider(page)
    await page.waitFor(async () => (await textOf(page, '#slider-value')) === '80')
    expect(await textOf(page, '#slider-last-change')).toBe('80')
  })
})

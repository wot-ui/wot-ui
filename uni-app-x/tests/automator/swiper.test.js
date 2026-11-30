const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')

async function swipeTrack(page, vertical, reverse = false, probe = false) {
  const native = process.env.UNI_OS_NAME === 'ios'
  let left = 0
  let top = 0
  let track
  for (const selector of probe ? ['.fixture', '#native-probe'] : ['.fixture', '.wd-swiper', '.wd-swiper__track']) {
    track = await page.$(selector)
    if (!track) throw new Error(`缺少轮播定位节点 ${selector}`)
    const offset = await track.offset()
    left = native ? left + offset.left : offset.left
    top = native ? top + offset.top : offset.top
  }
  const size = await track.size()
  const info = await program.systemInfo()
  const viewport = await page.size()
  const chrome = native ? info.screenHeight - viewport.height : 0
  const startRatio = reverse ? 0.15 : 0.85
  const endRatio = reverse ? 0.85 : 0.15
  const start = { x: left + size.width * (vertical ? 0.25 : startRatio), y: top + size.height * (vertical ? startRatio : 0.5) + chrome }
  const end = { x: left + size.width * (vertical ? 0.25 : endRatio), y: top + size.height * (vertical ? endRatio : 0.5) + chrome }
  console.log('swiper gesture', JSON.stringify({ vertical, reverse, size, start, end }))
  if (native) await program.device.swipe(start.x, start.y, end.x, end.y, { duration: 700 })
  else {
    await page.callMethod('dispatchTrackMouse', 'mousedown', start.x, start.y)
    for (let index = 1; index <= 8; index++) {
      await page.waitFor(30)
      await page.callMethod('dispatchTrackMouse', 'mousemove', start.x + ((end.x - start.x) * index) / 8, start.y + ((end.y - start.y) * index) / 8)
    }
    await page.callMethod('dispatchTrackMouse', 'mouseup', end.x, end.y)
  }
}

async function expectSlide(page, index) {
  await steps(page, [
    { kind: 'text', selector: '.wd-swiper-nav__fraction-text', expected: `${index + 1}/2` },
    { kind: 'text', selector: '#current', expected: `current:${index}` },
    { kind: 'text', selector: '#change-event', expected: `${index}:touch` },
    { kind: 'text', selector: '#finish-event', expected: `${index}:touch` }
  ])
}
defineCases('swiper', [
  {
    id: 'swiper.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-swiper-nav__fraction-text',
        expected: '1/2'
      },
      {
        kind: 'size',
        selector: '.wd-swiper__track',
        property: 'height',
        expected: 180,
        tolerance: 1
      }
    ]
  },
  {
    id: 'swiper.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-swiper-nav__fraction-text',
        expected: '1/2'
      },
      {
        kind: 'size',
        selector: '.wd-swiper__track',
        property: 'height',
        expected: 180,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-swiper-nav__fraction-text',
        expected: '2/2'
      }
    ]
  }
])

describe('Swiper 实际手势切换', () => {
  captureAfterEach('swiper-gesture')
  testCase('[swiper.horizontal-gesture] 横向双向拖动同步索引指示器和动画终态事件', async () => {
    const page = await openFixture('swiper')
    await steps(page, [{ kind: 'text', selector: '.wd-swiper-nav__fraction-text', expected: '1/2' }])
    await swipeTrack(page, false)
    await expectSlide(page, 1)
    await swipeTrack(page, false, true)
    await expectSlide(page, 0)
  })
  testCase('[swiper.vertical-gesture] 切换纵向后上下拖动同步索引和动画终态事件', async () => {
    const page = await openFixture('swiper')
    await (await page.$('#vertical')).tap()
    await steps(page, [
      { kind: 'text', selector: '#direction', expected: 'vertical' },
      { kind: 'text', selector: '.wd-swiper-nav__fraction-text', expected: '1/2' }
    ])
    await page.waitFor(300)
    await swipeTrack(page, true)
    await expectSlide(page, 1)
    await swipeTrack(page, true, true)
    await expectSlide(page, 0)
  })
  testCase('[swiper.vertical-initial] 初始纵向实例实际拖动切换索引与动画终态', async () => {
    const page = await openFixture('swiper')
    await (await page.$('#initial-vertical')).tap()
    await steps(page, [
      { kind: 'text', selector: '#direction', expected: 'vertical' },
      { kind: 'text', selector: '.wd-swiper-nav__fraction-text', expected: '1/2' }
    ])
    await page.waitFor(300)
    await swipeTrack(page, true)
    await expectSlide(page, 1)
  })
  testCase('[swiper.native-vertical-control] 无 Wot 原生 view 实际纵向触摸派发开始移动和结束', async () => {
    const page = await openFixture('swiper')
    await (await page.$('#probe')).tap()
    await steps(page, [{ kind: 'laidOut', selector: '#native-probe', expected: true }])
    if (process.env.UNI_OS_NAME === 'ios') await swipeTrack(page, true, false, true)
    else {
      const probe = await page.$('#native-probe')
      const point = { identifier: 1, clientX: 100, clientY: 100, pageX: 100, pageY: 100 }
      await probe.touchstart({ touches: [point], changedTouches: [point] })
      await probe.touchmove({ touches: [{ ...point, clientY: 30, pageY: 30 }], changedTouches: [] })
      await probe.touchend({ touches: [], changedTouches: [point] })
    }
    console.log('native vertical touch control', await textOf(page, '#touches'))
    expect(await textOf(page, '#touches')).toMatch(/^starts:1;moves:[1-9]\d*;ends:1;cancels:0$/)
  })
})

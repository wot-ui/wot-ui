const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const { screenshotColor } = require('./helpers/screenshot-color')

async function expectLoadedPixels(page, label) {
  const info = await program.systemInfo()
  const ratio = Number(info.pixelRatio || info.devicePixelRatio || 1)
  const deadline = Date.now() + 6000
  let count
  while (Date.now() < deadline) {
    count = (await screenshotColor(label, [43, 153, 57])).count
    if (count > 2000 * ratio * ratio) return
    await page.waitFor(100)
  }
  throw new Error(`加载成功后没有足够实际图片像素 count=${count} ratio=${ratio}`)
}
defineCases('img', [
  {
    id: 'img.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'count',
        selector: '.wd-img__loading',
        expected: 1
      },
      {
        kind: 'size',
        selector: '.wd-img',
        property: 'width',
        expected: 100,
        tolerance: 1
      },
      {
        kind: 'size',
        selector: '.wd-img',
        property: 'height',
        expected: 80,
        tolerance: 1
      }
    ]
  },
  {
    id: 'img.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'count',
        selector: '.wd-img__loading',
        expected: 1
      },
      {
        kind: 'size',
        selector: '.wd-img',
        property: 'width',
        expected: 100,
        tolerance: 1
      },
      {
        kind: 'size',
        selector: '.wd-img',
        property: 'height',
        expected: 80,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'count',
        selector: '.wd-img__error',
        expected: 1
      },
      {
        kind: 'text',
        selector: '#events',
        expected: 'errors:1'
      }
    ]
  }
])

describe('Img 实际成功加载与恢复', () => {
  captureAfterEach('img-load-recovery')
  testCase('[img.load-recover-empty] 本地图片真实load失败后重新加载恢复清空回loading', async () => {
    const page = await openFixture('img')
    await steps(page, [
      { kind: 'tap', selector: '#valid' },
      { kind: 'text', selector: '#loads', expected: 'loads:1' },
      { kind: 'count', selector: '.wd-img__loading', expected: 0 },
      { kind: 'count', selector: '.wd-img__error', expected: 0 },
      { kind: 'count', selector: '.wd-img__image', expected: 1 }
    ])
    await expectLoadedPixels(page, 'img-loaded-first')
    await steps(page, [
      { kind: 'tap', selector: '#invalid' },
      { kind: 'text', selector: '#events', expected: 'errors:1' },
      { kind: 'count', selector: '.wd-img__image', expected: 0 },
      { kind: 'count', selector: '.wd-img__error', expected: 1 },
      { kind: 'tap', selector: '#valid' },
      { kind: 'text', selector: '#loads', expected: 'loads:2' },
      { kind: 'count', selector: '.wd-img__error', expected: 0 }
    ])
    await expectLoadedPixels(page, 'img-loaded-recovered')
    await steps(page, [
      { kind: 'tap', selector: '#empty' },
      { kind: 'count', selector: '.wd-img__image', expected: 0 },
      { kind: 'count', selector: '.wd-img__loading', expected: 1 },
      { kind: 'text', selector: '#loads', expected: 'loads:2' },
      { kind: 'text', selector: '#events', expected: 'errors:1' }
    ])
  })
})

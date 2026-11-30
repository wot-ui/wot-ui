const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const { screenshotColor } = require('./helpers/screenshot-color')

async function waitImageColor(page, name, color, present) {
  const deadline = Date.now() + 6000
  let count
  while (Date.now() < deadline) {
    count = (await screenshotColor(name, color, [0.1, 0.25, 0.9, 0.75])).count
    if (present ? count > 1000 : count < 100) return
    await page.waitFor(100)
  }
  throw new Error(`预览实际画面颜色不符，present:${present} count:${count}`)
}

async function swipeGallery(page, reverse) {
  const native = process.env.UNI_OS_NAME === 'ios'
  const info = await program.systemInfo()
  const viewport = await page.size()
  const width = native ? info.screenWidth : viewport.width
  const start = { x: width * (reverse ? 0.15 : 0.85), y: (native ? info.screenHeight : viewport.height) * 0.5 }
  const end = { x: width * (reverse ? 0.85 : 0.15), y: start.y }
  console.log('preview actual swipe', JSON.stringify({ start, end, native }))
  if (native) await program.device.swipe(start.x, start.y, end.x, end.y, { duration: 700 })
  else {
    await page.callMethod('dispatchGalleryMouse', 'mousedown', start.x, start.y)
    for (let index = 1; index <= 8; index++) {
      await page.waitFor(40)
      await page.callMethod('dispatchGalleryMouse', 'mousemove', start.x + ((end.x - start.x) * index) / 8, start.y)
    }
    await page.callMethod('dispatchGalleryMouse', 'mouseup', end.x, end.y)
  }
}
defineCases('image-preview', [
  {
    id: 'image-preview.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '#indicator',
        expected: '1 / 2'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-image-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-image-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      },
      {
        kind: 'count',
        selector: '.wd-image-preview',
        expected: 0
      }
    ]
  },
  {
    id: 'image-preview.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      {
        kind: 'text',
        selector: '#indicator',
        expected: '1 / 2'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-image-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-image-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      },
      {
        kind: 'count',
        selector: '.wd-image-preview',
        expected: 0
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-image-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-image-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:2'
      }
    ]
  },
  {
    id: 'image-preview.request-close',
    title: '关闭监听器与独立请求回调各触发一次',
    steps: [
      {
        kind: 'tap',
        selector: '#request'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-image-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-image-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:1'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-image-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-image-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:2'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:1'
      }
    ]
  },
  {
    id: 'image-preview.same-close',
    title: '共用函数的监听器和请求回调仅触发一次',
    steps: [
      {
        kind: 'tap',
        selector: '#same'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-image-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-image-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:1'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:0'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'laidOut', selector: '.wd-image-preview__close', expected: true },
      {
        kind: 'tap',
        selector: '.wd-image-preview__close'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'closed:2'
      },
      {
        kind: 'text',
        selector: '#callbacks',
        expected: 'callbacks:0'
      }
    ]
  }
])

describe('ImagePreview 实际切图与画面', () => {
  captureAfterEach('image-preview-gesture')
  testCase('[image-preview.swipe-images] 不同图片往返滑动同步索引事件实际画面且不误关闭', async () => {
    const page = await openFixture('image-preview')
    await steps(page, [
      { kind: 'tap', selector: '#gesture' },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'text', selector: '#indicator', expected: '1 / 2' }
    ])
    await waitImageColor(page, 'preview-green-before', [43, 153, 57], true)
    await swipeGallery(page, false)
    await steps(page, [
      { kind: 'text', selector: '#indicator', expected: '2 / 2' },
      { kind: 'text', selector: '#last-index', expected: 'index:1' },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'text', selector: '#result', expected: 'closed:0' }
    ])
    await waitImageColor(page, 'preview-cat-after', [217, 192, 170], true)
    await waitImageColor(page, 'preview-green-absent', [43, 153, 57], false)
    await swipeGallery(page, true)
    await steps(page, [
      { kind: 'text', selector: '#indicator', expected: '1 / 2' },
      { kind: 'text', selector: '#last-index', expected: 'index:0' },
      { kind: 'text', selector: '#opened', expected: 'opened:true' },
      { kind: 'text', selector: '#result', expected: 'closed:0' }
    ])
    await waitImageColor(page, 'preview-green-restored', [43, 153, 57], true)
    await steps(page, [
      { kind: 'tap', selector: '.wd-image-preview__close' },
      { kind: 'text', selector: '#result', expected: 'closed:1' },
      { kind: 'count', selector: '.wd-image-preview', expected: 0 }
    ])
  })
})

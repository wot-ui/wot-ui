const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

async function circlePixels(page, label, accepts) {
  const native = process.env.UNI_OS_NAME === 'ios'
  const circle = await page.$('.wd-circle')
  const offset = await circle.offset()
  const size = await circle.size()
  const root = await (await page.$('.fixture')).offset()
  const info = await program.systemInfo()
  const viewport = await page.size()
  const width = native ? info.screenWidth : viewport.width
  const height = native ? info.screenHeight : viewport.height
  const left = offset.left + (native ? root.left : 0)
  const top = offset.top + (native ? root.top + info.screenHeight - viewport.height : 0)
  const region = [left / width, top / height, (left + size.width) / width, (top + size.height) / height]
  const ratio = Number(info.pixelRatio || info.devicePixelRatio || 1)
  const directory = path.resolve(__dirname, '../../.automator/screenshots')
  fs.mkdirSync(directory, { recursive: true })
  const deadline = Date.now() + 6000
  let result
  while (Date.now() < deadline) {
    const file = path.join(directory, `circle-${label}-${Date.now()}.png`)
    await program.screenshot({ path: file })
    result = JSON.parse(
      execFileSync('python3', [path.join(__dirname, 'helpers/circle-pixels.py'), JSON.stringify(region)], {
        input: fs.readFileSync(file),
        timeout: 10000
      }).toString()
    )
    console.log('circle real pixels', JSON.stringify({ file: path.basename(file), region, ratio, ...result }))
    if (accepts(result, ratio * ratio)) return result
    await page.waitFor(100)
  }
  throw new Error(`Circle actual pixel output mismatch ${label}: ${JSON.stringify(result)}`)
}
defineCases('circle', [
  {
    id: 'circle.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'text',
        selector: '.wd-circle__text',
        expected: '开始'
      },
      {
        kind: 'size',
        selector: 'canvas',
        property: 'width',
        expected: 120,
        tolerance: 1
      }
    ]
  },
  {
    id: 'circle.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'text',
        selector: '.wd-circle__text',
        expected: '开始'
      },
      {
        kind: 'size',
        selector: 'canvas',
        property: 'width',
        expected: 120,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'text',
        selector: '.wd-circle__text',
        expected: '完成'
      },
      {
        kind: 'size',
        selector: 'canvas',
        property: 'width',
        expected: 160,
        tolerance: 1
      }
    ]
  }
])

describe('Circle 实际画布边界与方向', () => {
  captureAfterEach('circle-render')
  testCase('[circle.pixel-boundaries-direction] 零进度圆点四分之一方向与完整圆环有实际像素证据', async () => {
    const page = await openFixture('circle')
    await steps(page, [{ kind: 'tap', selector: '#pixels' }])
    const zero = await circlePixels(
      page,
      'zero',
      (result, scale) => result.red > 20 * scale && result.red < 150 * scale && result.track > 1500 * scale
    )
    await steps(page, [{ kind: 'tap', selector: '#quarter' }])
    const clockwise = await circlePixels(page, 'clockwise-quarter', (result, scale) => result.right > 500 * scale && result.left < 150 * scale)
    await steps(page, [{ kind: 'tap', selector: '#reverse' }])
    const reverse = await circlePixels(page, 'reverse-quarter', (result, scale) => result.left > 500 * scale && result.right < 150 * scale)
    await steps(page, [{ kind: 'tap', selector: '#full' }])
    const full = await circlePixels(page, 'full', (result, scale) => result.red > 2500 * scale && result.track < 100 * scale)
    expect(full.red).toBeGreaterThan(zero.red * 15)
    expect(clockwise.right).toBeGreaterThan(clockwise.left * 3)
    expect(reverse.left).toBeGreaterThan(reverse.right * 3)
    await steps(page, [{ kind: 'tap', selector: '#zero' }])
    await circlePixels(page, 'reset-zero', (result, scale) => result.red > 20 * scale && result.red < 150 * scale && result.track > 1500 * scale)
  })
})

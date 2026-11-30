const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

async function watermarkPixels(page, label, accepts) {
  const area = await page.$('#watermark-area')
  const offset = await area.offset()
  const size = await area.size()
  const root = await (await page.$('.fixture')).offset()
  const info = await program.systemInfo()
  const viewport = await page.size()
  const native = process.env.UNI_OS_NAME === 'ios'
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
    const file = path.join(directory, `watermark-${label}-${Date.now()}.png`)
    await program.screenshot({ path: file })
    result = JSON.parse(
      execFileSync('python3', [path.join(__dirname, 'helpers/watermark-pixels.py'), JSON.stringify(region)], {
        input: fs.readFileSync(file),
        timeout: 10000
      }).toString()
    )
    console.log('watermark real pixels', JSON.stringify({ file: path.basename(file), region, ratio, ...result }))
    if (accepts(result, ratio * ratio)) return result
    await page.waitFor(100)
  }
  throw new Error(`Watermark actual output mismatch ${label}: ${JSON.stringify(result)}`)
}
defineCases('watermark', [
  {
    id: 'watermark.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'style',
        selector: '.wd-watermark',
        property: 'opacity',
        expected: '0.4'
      },
      {
        kind: 'size',
        selector: '.wd-watermark',
        property: 'width',
        expected: 200,
        tolerance: 1
      }
    ]
  },
  {
    id: 'watermark.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'style',
        selector: '.wd-watermark',
        property: 'opacity',
        expected: '0.4'
      },
      {
        kind: 'size',
        selector: '.wd-watermark',
        property: 'width',
        expected: 200,
        tolerance: 1
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'style',
        selector: '.wd-watermark',
        property: 'opacity',
        expected: '0.8'
      }
    ]
  }
])

describe('Watermark 实际文字和图片输出', () => {
  captureAfterEach('watermark-render')
  testCase('[watermark.text-pixels] 文字实际像素旋转透明清空及卸载恢复', async () => {
    const page = await openFixture('watermark')
    await steps(page, [{ kind: 'tap', selector: '#pixels' }])
    const horizontal = await watermarkPixels(
      page,
      'text',
      (result, scale) => result.red > 150 * scale && result.firstTile?.width > result.firstTile?.height * 2
    )
    await steps(page, [{ kind: 'tap', selector: '#rotate' }])
    const vertical = await watermarkPixels(
      page,
      'rotated',
      (result, scale) => result.red > 150 * scale && result.firstTile?.height > result.firstTile?.width * 2
    )
    expect(vertical.red / horizontal.red).toBeGreaterThan(0.7)
    expect(vertical.red / horizontal.red).toBeLessThan(1.3)
    await steps(page, [{ kind: 'tap', selector: '#transparent' }])
    await watermarkPixels(page, 'transparent', (result) => result.nonwhite === 0)
    await steps(page, [
      { kind: 'tap', selector: '#transparent' },
      { kind: 'tap', selector: '#clear' }
    ])
    await watermarkPixels(page, 'empty', (result) => result.nonwhite === 0)
    await steps(page, [{ kind: 'tap', selector: '#text' }])
    await watermarkPixels(page, 'restored', (result, scale) => result.red > 150 * scale)
    await steps(page, [
      { kind: 'tap', selector: '#visible' },
      { kind: 'count', selector: '.wd-watermark', expected: 0 }
    ])
    await watermarkPixels(page, 'unmounted', (result) => result.nonwhite === 0)
    await steps(page, [
      { kind: 'tap', selector: '#visible' },
      { kind: 'count', selector: '.wd-watermark', expected: 1 }
    ])
    await watermarkPixels(page, 'remounted', (result, scale) => result.red > 150 * scale)
  })

  testCase('[watermark.image-pixels] PNG及SVG实际输出坏图片清空与恢复', async () => {
    const page = await openFixture('watermark')
    await steps(page, [
      { kind: 'tap', selector: '#pixels' },
      { kind: 'tap', selector: '#png' }
    ])
    await watermarkPixels(page, 'png', (result, scale) => result.green > 1000 * scale && result.red === 0)
    await steps(page, [{ kind: 'tap', selector: '#invalid' }])
    await watermarkPixels(page, 'failed', (result) => result.nonwhite === 0)
    await steps(page, [{ kind: 'tap', selector: '#png' }])
    await watermarkPixels(page, 'png-recovery', (result, scale) => result.green > 1000 * scale)
    await steps(page, [{ kind: 'tap', selector: '#svg' }])
    await watermarkPixels(page, 'svg', (result, scale) => result.svg > 100 * scale && result.green === 0)
    await steps(page, [{ kind: 'tap', selector: '#text' }])
    await watermarkPixels(page, 'image-to-text', (result, scale) => result.red > 150 * scale && result.svg === 0 && result.green === 0)
  })
})

const { defineCases, steps } = require('./helpers/assertions')
const { testCase, openFixture, textOf, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

async function confirmCrop(page, rotated) {
  await steps(page, [
    { kind: 'tap', selector: '#show' },
    { kind: 'text', selector: '#loaded', expected: 'loaded:1' },
    { kind: 'ratio', selector: '.wd-img-cropper__cut-body', expected: 1.5, tolerance: 0.02 }
  ])
  const cut = await (await page.$('.wd-img-cropper__cut-body')).size()
  if (rotated) {
    await steps(page, [{ kind: 'tap', selector: '.wd-img-cropper__rotate' }])
    const image = await page.$('.wd-img-cropper__img')
    const deadline = Date.now() + 5000
    let transformed = false
    let transform
    while (Date.now() < deadline) {
      transform = String(await image.style('transform'))
      const matrix = transform.match(/^matrix(3d)?\(([^)]+)\)$/)
      if (matrix) {
        const values = matrix[2].split(',').map(Number)
        const secondColumn = matrix[1] ? 4 : 2
        transformed = Math.abs(values[0]) < 0.001 && Math.abs(values[secondColumn + 1]) < 0.001 && values[1] < 0 && values[secondColumn] > 0
      } else transformed = /rotate\(\s*(?:-90|270)deg\s*\)/.test(transform)
      if (transformed) break
      await page.waitFor(100)
    }
    console.log('cropper rotation style', transform)
    expect(transformed).toBe(true)
  }
  const footer = await page.$('.wd-img-cropper__footer-btn')
  const confirm = (await footer.$('.wd-button__native')) || (await page.$('.wd-button__native'))
  if (!confirm) throw new Error('缺少裁剪确认原生按钮')
  await confirm.tap()
  await steps(page, [
    { kind: 'text', selector: '#exported', expected: 'success', timeout: 15000 },
    { kind: 'text', selector: '#result', expected: 'open:false;cancelled:0' },
    { kind: 'text', selector: '#error', expected: '' }
  ])
  const bytes = Buffer.from(await textOf(page, '#file-data'), 'base64')
  const directory = path.resolve(__dirname, '../../.automator/screenshots')
  fs.mkdirSync(directory, { recursive: true })
  const file = path.join(directory, `cropped-${rotated ? 'rotated' : 'plain'}-${Date.now()}.png`)
  fs.writeFileSync(file, bytes)
  const result = JSON.parse(execFileSync('python3', [path.join(__dirname, 'helpers/cropped-image.py')], { input: bytes, timeout: 10000 }).toString())
  expect(Math.abs(result.width - Math.round(cut.width * 2))).toBeLessThanOrEqual(1)
  expect(Math.abs(result.height - Math.round(cut.height * 2))).toBeLessThanOrEqual(1)
  expect(Math.abs(result.width / result.height - 1.5)).toBeLessThan(0.02)
  expect(result.greenPixels).toBeGreaterThan(1000)
  expect(await textOf(page, '#export-size')).toBe(`${result.width}x${result.height}`)
  console.log('cropper actual image', JSON.stringify({ file: path.basename(file), cut, ...result }))
}
defineCases('img-cropper', [
  {
    id: 'img-cropper.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'settle' },
      {
        kind: 'ratio',
        selector: '.wd-img-cropper__cut-body',
        expected: 1.5,
        tolerance: 0.02
      },
      {
        kind: 'tap',
        selector: '.wd-img-cropper__cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancelled:1'
      }
    ]
  },
  {
    id: 'img-cropper.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'settle' },
      {
        kind: 'ratio',
        selector: '.wd-img-cropper__cut-body',
        expected: 1.5,
        tolerance: 0.02
      },
      {
        kind: 'tap',
        selector: '.wd-img-cropper__cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancelled:1'
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#show'
      },
      { kind: 'settle' },
      {
        kind: 'tap',
        selector: '.wd-img-cropper__cancel'
      },
      {
        kind: 'text',
        selector: '#result',
        expected: 'open:false;cancelled:2'
      }
    ]
  }
])

describe('ImgCropper 实际图片导出', () => {
  captureAfterEach('img-cropper-export')
  testCase('[img-cropper.confirm-export] 确认导出真实非空图片尺寸比例和载荷一致并关闭', async () => {
    await confirmCrop(await openFixture('img-cropper'), false)
  })
  testCase('[img-cropper.rotate-export] 点击旋转后实际导出图片并保留裁剪比例', async () => {
    await confirmCrop(await openFixture('img-cropper'), true)
  })
})

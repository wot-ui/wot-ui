const { defineCases } = require('./helpers/assertions')
const { testCase, openFixture, waitText, textOf, captureAfterEach } = require('./helpers/page')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

async function writeStroke(page) {
  const native = ['android', 'ios'].includes(process.env.UNI_OS_NAME)
  let left = 0
  let top = 0
  let canvas
  for (const selector of ['.fixture', '.wd-signature', '.wd-signature__content', '.wd-signature__content-canvas']) {
    const node = await page.$(selector)
    if (!node) throw new Error(`缺少签名手势节点 ${selector}`)
    const offset = await node.offset()
    left = native ? left + offset.left : offset.left
    top = native ? top + offset.top : offset.top
    canvas = node
  }
  const size = await canvas.size()
  const info = await program.systemInfo()
  const viewport = await page.size()
  const chrome = native ? info.screenHeight - viewport.height : 0
  const point = (ratio) => ({
    identifier: 1,
    clientX: left + size.width * (0.15 + ratio * 0.7),
    clientY: top + size.height * (0.25 + ratio * 0.5) + chrome,
    pageX: left + size.width * (0.15 + ratio * 0.7),
    pageY: top + size.height * (0.25 + ratio * 0.5) + chrome
  })
  console.log('signature stroke coordinates', JSON.stringify({ start: point(0), end: point(1), size }))
  if (native) await program.device.swipe(point(0).clientX, point(0).clientY, point(1).clientX, point(1).clientY, { duration: 700 })
  else {
    await canvas.touchstart({ touches: [point(0)], changedTouches: [point(0)] })
    for (let index = 1; index <= 10; index++) {
      await page.waitFor(20)
      await canvas.touchmove({ touches: [point(index / 10)], changedTouches: [point(index / 10)] })
    }
    await canvas.touchend({ touches: [], changedTouches: [point(1)] })
  }
}

async function exportSignature(page, name, sequence) {
  await (await page.$('#confirm')).tap()
  await waitText(page, '#exports', `exports:${sequence}`)
  await waitText(page, '#result', 'success')
  const bytes = Buffer.from(await textOf(page, '#file-data'), 'base64')
  const directory = path.resolve(__dirname, '../../.automator/screenshots')
  fs.mkdirSync(directory, { recursive: true })
  const file = path.join(directory, `signature-export-${name}-${Date.now()}.png`)
  fs.writeFileSync(file, bytes)
  const result = JSON.parse(
    execFileSync('python3', [path.join(__dirname, 'helpers/signature-image.py')], { input: bytes, timeout: 10000 }).toString()
  )
  await waitText(page, '#export-size', '280x160')
  const info = await program.systemInfo()
  const ratio = Number(info.pixelRatio || info.devicePixelRatio)
  expect(ratio).toBeGreaterThan(0)
  expect(result.width).toBe(Math.round(280 * ratio))
  expect(result.height).toBe(Math.round(160 * ratio))
  console.log('signature exported image', JSON.stringify({ file: path.basename(file), ...result }))
  return result.redPixels
}
defineCases('signature', [
  {
    id: 'signature.initial',
    title: '初始内容与布局符合公开属性',
    steps: [
      {
        kind: 'tap',
        selector: '#confirm'
      },
      {
        kind: 'png',
        selector: '#file-data',
        expected: true
      }
    ]
  },
  {
    id: 'signature.update',
    title: '外部属性切换更新实际渲染结果',
    steps: [
      {
        kind: 'tap',
        selector: '#confirm'
      },
      {
        kind: 'png',
        selector: '#file-data',
        expected: true
      },
      {
        kind: 'tap',
        selector: '#change'
      },
      {
        kind: 'tap',
        selector: '#clear'
      },
      {
        kind: 'text',
        selector: '#cleared',
        expected: 'cleared:1'
      },
      {
        kind: 'tap',
        selector: '#confirm'
      },
      {
        kind: 'png',
        selector: '#file-data',
        expected: true
      }
    ]
  }
])

describe('Signature 实际书写与历史', () => {
  captureAfterEach('signature-drawing')
  testCase('[signature.draw-history] 实际书写导出有色笔迹撤销后空白恢复后重现再清空', async () => {
    const page = await openFixture('signature')
    await writeStroke(page)
    await waitText(page, '#history-step', 'step:1')
    expect(await textOf(page, '#events')).toMatch(/^starts:1;moves:[1-9]\d*;ends:1$/)
    const drawn = await exportSignature(page, 'drawn', 1)
    expect(drawn).toBeGreaterThan(100)
    await (await page.$('#undo')).tap()
    await waitText(page, '#history-step', 'step:0')
    expect(await exportSignature(page, 'undone', 2)).toBe(0)
    await (await page.$('#redo')).tap()
    await waitText(page, '#history-step', 'step:1')
    expect(await exportSignature(page, 'restored', 3)).toBeGreaterThan(100)
    await (await page.$('#clear')).tap()
    await waitText(page, '#cleared', 'cleared:1')
    await waitText(page, '#history-step', 'step:0')
    expect(await exportSignature(page, 'cleared', 4)).toBe(0)
  })
  testCase('[signature.disabled-stroke] 禁用画板拒绝笔迹及事件并导出空白', async () => {
    const page = await openFixture('signature')
    await (await page.$('#disable')).tap()
    await writeStroke(page)
    expect(await textOf(page, '#events')).toBe('starts:0;moves:0;ends:0')
    expect(await textOf(page, '#history-step')).toBe('step:0')
    expect(await exportSignature(page, 'disabled', 1)).toBe(0)
  })
})

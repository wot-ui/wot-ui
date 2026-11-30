const { testCase, openFixture, captureAfterEach } = require('./page')

async function element(page, selector, wait = false) {
  let node = await page.$(selector)
  const deadline = Date.now() + 6000
  while (!node && wait && Date.now() < deadline) {
    await page.waitFor(100)
    node = await page.$(selector)
  }
  if (!node) throw new Error(`缺少被测节点 ${selector}`)
  return node
}

async function observe(page, step) {
  if (step.kind === 'count') return (await page.$$(step.selector)).length
  let node
  try {
    node = step.index === undefined ? await element(page, step.selector) : (await page.$$(step.selector))[step.index]
  } catch (error) {
    if (step.kind === 'laidOut') return false
    throw error
  }
  if (!node) {
    if (step.kind === 'laidOut') return false
    throw new Error(`缺少被测节点 ${step.selector}[${step.index}]`)
  }
  if (step.kind === 'ratio') {
    const size = await node.size()
    if (!step.parentSelector) return size.width > 0 && size.height > 0 ? size.width / size.height : 0
    const parent = await element(page, step.parentSelector)
    const parentSize = await parent.size()
    return parentSize.width > 0 ? size.width / parentSize.width : 0
  }
  if (step.kind === 'offsetRatio') {
    const parent = await element(page, step.parentSelector)
    const parentSize = await parent.size()
    const parentOffset = await parent.offset()
    if (!(parentSize.width > 0)) return 0
    const offset = await node.offset()
    const local = ['ios', 'android', 'harmony', 'harmonyos'].includes(String(process.env.UNI_OS_NAME).toLowerCase())
    return (local ? offset.left : offset.left - parentOffset.left) / parentSize.width
  }
  if (step.kind === 'translate') {
    const value = String(await node.style('transform')).trim()
    if (!value || value === 'none') return { x: 0, y: 0 }
    const matrix = value.match(/^matrix(3d)?\((.+)\)$/)
    if (matrix) {
      const parts = matrix[2].split(',').map((entry) => Number(entry.trim()))
      return matrix[1] ? { x: parts[12], y: parts[13] } : { x: parts[4], y: parts[5] }
    }
    const translate = value.match(/^translate(?:3d|X|Y)?\((.+)\)$/)
    if (translate) {
      const parts = translate[1].split(',').map((entry) => Number.parseFloat(entry.trim()))
      if (/^translateY/.test(value)) return { x: 0, y: parts[0] }
      return { x: parts[0] || 0, y: parts[1] || 0 }
    }
    throw new Error(`无法解析 transform: ${value}`)
  }
  if (step.kind === 'laidOut') {
    const size = await node.size()
    return size.width > 0 && size.height > 0
  }
  if (step.kind === 'png') {
    const bytes = Buffer.from(await node.text(), 'base64')
    if (bytes.length < 33 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return false
    if (bytes.readUInt32BE(16) <= 0 || bytes.readUInt32BE(20) <= 0) return false
    const chunks = []
    let ended = false
    for (let offset = 8; offset + 12 <= bytes.length; ) {
      const length = bytes.readUInt32BE(offset)
      if (offset + length + 12 > bytes.length) return false
      const type = bytes.toString('ascii', offset + 4, offset + 8)
      if (type === 'IDAT') chunks.push(bytes.subarray(offset + 8, offset + 8 + length))
      if (type === 'IEND') ended = true
      offset += length + 12
    }
    if (!ended || chunks.length === 0) return false
    const pixels = require('node:zlib').inflateSync(Buffer.concat(chunks))
    return pixels.length > 0
  }
  if (step.kind === 'qr') {
    const fs = require('node:fs')
    const path = require('node:path')
    const { execFileSync } = require('node:child_process')
    const bytes = Buffer.from(await node.text(), 'base64')
    const directory = path.resolve(__dirname, '../../../.automator/exports')
    fs.mkdirSync(directory, { recursive: true })
    const file = path.join(directory, `qr-code-${Date.now()}.png`)
    fs.writeFileSync(file, bytes)
    const output = execFileSync(process.execPath, [path.resolve(__dirname, '../../../pages/qr-code/decode-export.mjs'), file, step.expected], {
      encoding: 'utf8',
      timeout: 10000
    })
    fs.writeFileSync(`${file}.txt`, output)
    return step.expected
  }
  if (step.kind === 'text') return node.text()
  if (step.kind === 'style') return node.style(step.property)
  if (step.kind === 'value') return node.value()
  if (step.kind === 'property') return node.property(step.property)
  if (step.kind === 'size') return (await node.size())[step.property]
  throw new Error(`未知断言 ${step.kind}`)
}

function colorChannels(value) {
  const input = String(value).trim().toLowerCase()
  const hex = input.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/)
  if (hex) {
    const digits = hex[1].length <= 4 ? [...hex[1]].map((part) => part + part).join('') : hex[1]
    const channels = [0, 2, 4].map((offset) => Number.parseInt(digits.slice(offset, offset + 2), 16))
    return [...channels, digits.length === 8 ? Number.parseInt(digits.slice(6, 8), 16) / 255 : 1]
  }
  const rgb = input.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/)
  const rgba = input.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d*\.?\d+)\s*\)$/)
  const match = rgb || rgba
  if (!match) return null
  const channels = match.slice(1, 4).map(Number)
  const alpha = rgba ? Number(rgba[4]) : 1
  return channels.every((channel) => channel <= 255) && alpha <= 1 ? [...channels, alpha] : null
}

function sameColor(actual, expected) {
  const actualColor = colorChannels(actual)
  const expectedColor = colorChannels(expected)
  return Boolean(actualColor && expectedColor && actualColor.every((channel, index) => Math.abs(channel - expectedColor[index]) < 0.000001))
}

async function steps(page, entries) {
  for (const step of entries) {
    if (step.kind === 'screen-clear' || step.kind === 'screen-occupied') {
      const { screenshotColor } = require('./screenshot-color')
      const deadline = Date.now() + (step.timeout ?? 6000)
      let matched = false
      let fraction
      while (Date.now() < deadline) {
        fraction = (await screenshotColor(step.kind, [255, 255, 255], [0.05, 0.55, 0.95, 0.94])).fraction
        matched = step.kind === 'screen-clear' ? fraction > 0.999 : fraction < 0.99
        if (matched) break
        await page.waitFor(100)
      }
      if (!matched) throw new Error(`${step.kind} 未在截止前达到截图终态，白色像素比例 ${fraction}`)
      continue
    }
    if (step.kind === 'settle') {
      await page.waitFor(step.ms ?? 400)
      continue
    }
    if (step.kind === 'input') {
      const native = await element(page, step.selector)
      if (process.env.UNI_PLATFORM === 'h5') await program.keyboardInput({ text: step.text })
      else if (process.env.UNI_OS_NAME === 'android') await program.adbCommand(`input text ${step.text}`)
      else if (['harmony', 'harmonyos'].includes(process.env.UNI_OS_NAME)) {
        const info = await program.systemInfo()
        const root = step.rootSelector ? await element(page, step.rootSelector) : null
        const rootOffset = root ? await root.offset() : { left: 0, top: 0 }
        const offset = await native.offset()
        const size = await native.size()
        const viewport = await page.size()
        const x = rootOffset.left + offset.left + size.width / 2
        const y = info.screenHeight - viewport.height + rootOffset.top + offset.top + size.height / 2
        await program.device.keyboard.input(step.text, { x, y })
      } else if (process.env.UNI_OS_NAME === 'ios') await program.device.keyboard.input(step.text)
      else await native.input(step.text)
      continue
    }
    if (step.kind === 'deviceTapCenter') {
      const info = await program.systemInfo()
      const player = await element(page, step.selector || '.wd-video-preview__player', true)
      if (['web', 'h5', 'mp-weixin'].includes(String(info.uniPlatform).toLowerCase())) {
        await player.tap()
        continue
      }
      // 原生播放器控制栏的播放键在视频内左下角；按视频实际尺寸与窗口居中位置换算屏幕坐标。
      const size = await player.size()
      const isIos = String(info.uniPlatform).toLowerCase() === 'app' && String(info.osName).toLowerCase() === 'ios'
      const x = isIos ? size.width / 2 : size.width * 0.06
      const y = isIos
        ? info.screenHeight - info.windowHeight + (info.windowHeight - size.height) / 2 + size.height / 2
        : info.screenHeight - info.windowHeight + (info.windowHeight - size.height) / 2 + size.height * 0.91
      console.log('video player tap', JSON.stringify({ info, size, x, y, isIos }))
      await program.device.tap(x, y)
      continue
    }
    if (step.kind === 'tap') {
      if (step.index === undefined) await (await element(page, step.selector, true)).tap()
      else {
        const nodes = await page.$$(step.selector)
        if (!nodes[step.index]) throw new Error(`缺少被测节点 ${step.selector}[${step.index}]`)
        await nodes[step.index].tap()
      }
      continue
    }
    if (step.kind === 'qr') {
      expect(await observe(page, step)).toBe(step.expected)
      continue
    }
    let actual
    const matches = () => {
      if (step.kind === 'style' && (step.property === 'color' || step.property.endsWith('-color'))) {
        return sameColor(actual, step.expected)
      }
      if (step.kind === 'count' && step.atLeast) return Number(actual) >= step.expected
      if (step.kind === 'translate') {
        const tolerance = step.tolerance ?? 0.01
        return (
          Math.abs(Number(actual?.x) - Number(step.expected.x)) <= tolerance && Math.abs(Number(actual?.y) - Number(step.expected.y)) <= tolerance
        )
      }
      if (step.tolerance !== undefined) return Number.isFinite(Number(actual)) && Math.abs(Number(actual) - step.expected) <= step.tolerance
      return actual === step.expected
    }
    try {
      const deadline = Date.now() + (step.timeout ?? 6000)
      let observationError
      do {
        try {
          actual = await observe(page, step)
          observationError = undefined
        } catch (error) {
          observationError = error
        }
        if (!observationError && matches()) break
        if (Date.now() >= deadline) throw observationError || new Error(`状态等待超过 ${step.timeout ?? 6000}ms`)
        await page.waitFor(100)
      } while (Date.now() <= deadline)
      if (observationError || !matches()) throw observationError || new Error(`状态等待超过 ${step.timeout ?? 6000}ms`)
    } catch (error) {
      throw new Error(`${JSON.stringify(step)}，实际 ${JSON.stringify(actual)}；${String(error)}`)
    }
    expect(matches()).toBe(true)
  }
}

function defineCases(suite, cases) {
  const { isSelectedCase } = require('./page')
  const selected = cases.filter((entry) => isSelectedCase(entry.id))
  if (!selected.length) return
  describe(`${suite} 原生组件回归`, () => {
    captureAfterEach(suite)
    for (const entry of selected) {
      testCase(`[${entry.id}] ${entry.title}`, async () => {
        const page = await openFixture(suite)
        await steps(page, entry.steps)
      })
    }
  })
}
module.exports = { element, steps, defineCases, sameColor }

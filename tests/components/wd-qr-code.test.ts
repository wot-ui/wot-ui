import { flushPromises, mount } from '@vue/test-utils'
import { createCanvasContextMock } from '../mocks/canvas-context'
import jsQR from 'jsqr'
import { createCipheriv, createDecipheriv, createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import WdQrCode from '@/uni_modules/wot-ui/components/wd-qr-code/wd-qr-code.vue'
import { generateQRCode, QRErrorCorrectLevel } from '@/uni_modules/wot-ui/components/wd-qr-code/qrcode'

const isWechat = process.env.UNI_PLATFORM === 'mp-weixin'
let context: ReturnType<typeof createCanvasContextMock>

function getExpectedCanvasSize(size: number) {
  const shouldUsePixelRatio = process.env.UNI_PLATFORM === 'mp-alipay'
  return size * (shouldUsePixelRatio ? uni.getSystemInfoSync().pixelRatio || 1 : 1)
}

function renderModulesToImageData(modules: boolean[][], moduleScale = 8, quietZone = 4) {
  const moduleCount = modules.length
  const imageSize = (moduleCount + quietZone * 2) * moduleScale
  const data = new Uint8ClampedArray(imageSize * imageSize * 4)

  for (let y = 0; y < imageSize; y++) {
    for (let x = 0; x < imageSize; x++) {
      const moduleRow = Math.floor(y / moduleScale) - quietZone
      const moduleCol = Math.floor(x / moduleScale) - quietZone
      const isDark = moduleRow >= 0 && moduleRow < moduleCount && moduleCol >= 0 && moduleCol < moduleCount && modules[moduleRow][moduleCol]
      const color = isDark ? 0 : 255
      const offset = (y * imageSize + x) * 4

      data[offset] = color
      data[offset + 1] = color
      data[offset + 2] = color
      data[offset + 3] = 255
    }
  }

  return {
    data,
    width: imageSize,
    height: imageSize
  }
}

function decodeQRCodeText(text: string, errorCorrectLevel = QRErrorCorrectLevel.H) {
  const qrCode = generateQRCode(text, { errorCorrectLevel })
  const imageData = renderModulesToImageData(qrCode.modules)
  const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'dontInvert'
  })

  return decoded?.data
}

function toBase64Url(value: Buffer) {
  return value.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  return Buffer.from(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='), 'base64')
}

function getEncryptionKey(label: string) {
  return createHash('sha256').update(`wd-qr-code:${label}`).digest()
}

function encryptAesGcm(text: string) {
  const iv = Buffer.from('123456789012')
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey('gcm'), iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return `gcm.${toBase64Url(Buffer.concat([iv, authTag, encrypted]))}`
}

function decryptAesGcm(payload: string) {
  const data = fromBase64Url(payload.replace(/^gcm\./, ''))
  const iv = data.subarray(0, 12)
  const authTag = data.subarray(12, 28)
  const encrypted = data.subarray(28)
  const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey('gcm'), iv)

  decipher.setAuthTag(authTag)
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
}

function encryptAesCbc(text: string) {
  const iv = Buffer.from('1234567890abcdef')
  const cipher = createCipheriv('aes-256-cbc', getEncryptionKey('cbc'), iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])

  return `cbc.${Buffer.concat([iv, encrypted]).toString('hex')}`
}

function decryptAesCbc(payload: string) {
  const data = Buffer.from(payload.replace(/^cbc\./, ''), 'hex')
  const iv = data.subarray(0, 16)
  const encrypted = data.subarray(16)
  const decipher = createDecipheriv('aes-256-cbc', getEncryptionKey('cbc'), iv)

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
}

const errorCorrectLevels = [
  ['L', QRErrorCorrectLevel.L],
  ['M', QRErrorCorrectLevel.M],
  ['Q', QRErrorCorrectLevel.Q],
  ['H', QRErrorCorrectLevel.H]
] as const

const closedLoopCases = [
  ['uuid with H error correction', '66d1a39d-7535-41bc-9a5b-469715a1a38e', QRErrorCorrectLevel.H],
  ['website url', 'https://wot-ui.cn/component/qr-code.html', QRErrorCorrectLevel.M],
  ['url with query', 'https://example.com/search?q=wot-ui&from=qr-code#section-1', QRErrorCorrectLevel.Q],
  ['mailto url', 'mailto:support@example.com?subject=wot-ui-qr-code', QRErrorCorrectLevel.M],
  ['telephone url', 'tel:+8613800138000', QRErrorCorrectLevel.L],
  ['sms url', 'smsto:+8613800138000:Wot UI QR code test', QRErrorCorrectLevel.M],
  ['geo location', 'geo:31.2304,121.4737?q=People%27s%20Square', QRErrorCorrectLevel.M],
  ['ipv6 url', 'https://[2001:db8::1]/qr-code?mode=test', QRErrorCorrectLevel.Q],
  ['international url', 'https://例子.测试/二维码?q=你好', QRErrorCorrectLevel.H],
  ['deep link url', 'wotui://qr-code/detail?id=66d1a39d-7535-41bc-9a5b-469715a1a38e', QRErrorCorrectLevel.Q],
  ['data url', 'data:text/plain;charset=utf-8,Wot%20UI%20QR%20Code', QRErrorCorrectLevel.M],
  ['wifi payload', 'WIFI:T:WPA;S:wot-ui-demo;P:pa55word123;;', QRErrorCorrectLevel.Q],
  ['wifi escaped payload', 'WIFI:T:WPA;S:wot\\;ui\\:demo;P:pa\\\\55word123;;', QRErrorCorrectLevel.Q],
  ['otpauth payload', 'otpauth://totp/WotUI:demo@example.com?secret=JBSWY3DPEHPK3PXP&issuer=WotUI', QRErrorCorrectLevel.M],
  ['mecard payload', 'MECARD:N:张三,李四;TEL:+8613800138000;EMAIL:zhangsan@example.com;NOTE:Wot UI QR;;', QRErrorCorrectLevel.H],
  ['vcard payload', 'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Wot UI\r\nTEL:+8613800138000\r\nEMAIL:support@example.com\r\nEND:VCARD', QRErrorCorrectLevel.Q],
  [
    'calendar payload',
    'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nSUMMARY:Wot UI QR\r\nDTSTART:20260101T090000Z\r\nEND:VEVENT\r\nEND:VCALENDAR',
    QRErrorCorrectLevel.H
  ],
  ['json payload', '{"id":"66d1a39d-7535-41bc-9a5b-469715a1a38e","scope":"qr-code","enabled":true}', QRErrorCorrectLevel.Q],
  ['xml payload', '<qr-code><id>66d1a39d-7535-41bc-9a5b-469715a1a38e</id><enabled>true</enabled></qr-code>', QRErrorCorrectLevel.Q],
  ['csv payload', 'id,name,enabled\r\n66d1a39d-7535-41bc-9a5b-469715a1a38e,Wot UI,true', QRErrorCorrectLevel.M],
  ['chinese text', '你好，Wot UI 二维码组件', QRErrorCorrectLevel.H],
  ['japanese text', 'こんにちは、Wot UI QRコード', QRErrorCorrectLevel.H],
  ['emoji text', 'QR 😀😃😄 unicode test', QRErrorCorrectLevel.Q],
  ['emoji with zero width joiner', '👨‍👩‍👧‍👦 QR code', QRErrorCorrectLevel.H],
  ['combining characters', 'Cafe\u0301 e\u0301lan\u0301 Wot UI', QRErrorCorrectLevel.Q],
  ['numeric text', '012345678901234567890123456789', QRErrorCorrectLevel.L],
  ['whitespace text', 'line one\nline two\twith tab and trailing spaces  ', QRErrorCorrectLevel.M],
  ['windows line endings', 'line one\r\nline two\r\nline three', QRErrorCorrectLevel.M],
  ['mixed symbols', 'Wot UI QR: 1234-ABCD_~!*()[]{}', QRErrorCorrectLevel.M],
  ['long text', 'Wot UI QR Code closed-loop scan test with a longer payload for version auto detection.', QRErrorCorrectLevel.Q]
] as const

const crossLevelCases = [
  '66d1a39d-7535-41bc-9a5b-469715a1a38e',
  'https://wot-ui.cn/component/qr-code.html',
  '你好，Wot UI 二维码组件',
  'QR 😀 unicode'
].flatMap((text) => errorCorrectLevels.map(([levelName, errorCorrectLevel]) => [`${text} ${levelName}`, text, errorCorrectLevel] as const))

const encryptedRoundTripCases = [
  ['aes-gcm short L', 'short', QRErrorCorrectLevel.L, encryptAesGcm, decryptAesGcm],
  ['aes-gcm uuid M', '66d1a39d-7535-41bc-9a5b-469715a1a38e', QRErrorCorrectLevel.M, encryptAesGcm, decryptAesGcm],
  ['aes-gcm unicode Q', '你好，Wot UI QR 😀 unicode payload', QRErrorCorrectLevel.Q, encryptAesGcm, decryptAesGcm],
  ['aes-gcm medium H', 'gcm-high-correction-'.repeat(4), QRErrorCorrectLevel.H, encryptAesGcm, decryptAesGcm],
  ['aes-cbc short L', 'short', QRErrorCorrectLevel.L, encryptAesCbc, decryptAesCbc],
  ['aes-cbc url M', 'https://wot-ui.cn/component/qr-code.html?token=encrypted', QRErrorCorrectLevel.M, encryptAesCbc, decryptAesCbc],
  ['aes-cbc unicode Q', '多语言 encrypted payload こんにちは QR', QRErrorCorrectLevel.Q, encryptAesCbc, decryptAesCbc],
  ['aes-cbc medium H', 'cbc-high-correction-'.repeat(4), QRErrorCorrectLevel.H, encryptAesCbc, decryptAesCbc]
] as const

const lengthRoundTripCases = [
  ['empty', '', QRErrorCorrectLevel.L],
  ['one character', 'a', QRErrorCorrectLevel.H],
  ['version 1 H boundary', 'a'.repeat(7), QRErrorCorrectLevel.H],
  ['version 2 H boundary', 'a'.repeat(14), QRErrorCorrectLevel.H],
  ['version 5 H boundary', 'a'.repeat(44), QRErrorCorrectLevel.H],
  ['medium L payload', 'm'.repeat(180), QRErrorCorrectLevel.L],
  ['medium M payload', 'm'.repeat(120), QRErrorCorrectLevel.M],
  ['medium Q payload', 'q'.repeat(90), QRErrorCorrectLevel.Q],
  ['medium H payload', 'h'.repeat(70), QRErrorCorrectLevel.H],
  ['long L payload', 'l'.repeat(700), QRErrorCorrectLevel.L],
  ['long M payload', 'm'.repeat(500), QRErrorCorrectLevel.M],
  ['long Q payload', 'q'.repeat(350), QRErrorCorrectLevel.Q],
  ['long H payload', 'h'.repeat(250), QRErrorCorrectLevel.H]
] as const

beforeAll(() => {
  ;(globalThis as any).uni = {
    ...(globalThis as any).uni,
    createCanvasContext: vi.fn(() => context),
    canvasToTempFilePath: vi.fn((options: Record<string, any>) => {
      options.success?.({ tempFilePath: '/tmp/wd-qr-code.png', filePath: '/tmp/wd-qr-code.png' })
    }),
    getImageInfo: vi.fn((options: Record<string, any>) => {
      options.success?.({ path: options.src })
    })
  }
})

beforeEach(() => {
  vi.clearAllMocks()
  context = createCanvasContextMock()
  if (isWechat) {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D)
  }
})

afterEach(() => {
  vi.useRealTimers()
  if (isWechat) vi.mocked(HTMLCanvasElement.prototype.getContext).mockRestore()
})

describe('WdQrCode', () => {
  test('二维码算法使用 ESM 命名导出', () => {
    const result = generateQRCode('https://wot-ui.cn', {
      errorCorrectLevel: QRErrorCorrectLevel.M
    })

    expect(result.moduleCount).toBeGreaterThan(0)
    expect(result.modules).toHaveLength(result.moduleCount)
    expect(result.errorCorrectLevel).toBe(QRErrorCorrectLevel.M)
  })

  test.each([...closedLoopCases, ...crossLevelCases])('生成的二维码可以被通用解码器识别: %s', (_name, text, errorCorrectLevel) => {
    expect(decodeQRCodeText(text, errorCorrectLevel)).toBe(text)
  })

  test.each(encryptedRoundTripCases)('加密内容生成二维码后可以扫码并解密还原: %s', (_name, text, errorCorrectLevel, encrypt, decrypt) => {
    const encryptedText = encrypt(text)
    const decodedText = decodeQRCodeText(encryptedText, errorCorrectLevel)

    expect(decodedText).toBe(encryptedText)
    expect(decrypt(decodedText || '')).toBe(text)
  })

  test.each(lengthRoundTripCases)('不同长度字符串可以生成可识别二维码: %s', (_name, text, errorCorrectLevel) => {
    expect(decodeQRCodeText(text, errorCorrectLevel)).toBe(text)
  })

  test('UUID 使用 H 纠错等级时可以用 version 5 生成可识别二维码', () => {
    const text = '66d1a39d-7535-41bc-9a5b-469715a1a38e'
    const qrCode = generateQRCode(text, {
      typeNumber: 5,
      errorCorrectLevel: QRErrorCorrectLevel.H
    })
    const imageData = renderModulesToImageData(qrCode.modules)
    const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'dontInvert'
    })

    expect(qrCode.moduleCount).toBe(37)
    expect(decoded?.data).toBe(text)
  })

  test('指定过小版本号时抛出容量溢出错误', () => {
    expect(() =>
      generateQRCode('66d1a39d-7535-41bc-9a5b-469715a1a38e', {
        typeNumber: 4,
        errorCorrectLevel: QRErrorCorrectLevel.H
      })
    ).toThrow(/code length overflow/)
  })

  test('超过 QRCode 最大容量时抛出错误', () => {
    expect(() =>
      generateQRCode('a'.repeat(3000), {
        errorCorrectLevel: QRErrorCorrectLevel.H
      })
    ).toThrow('Too long data')
  })

  test('二维码算法不包含 CommonJS 导出', () => {
    const source = readFileSync(resolve('uni-app/src/uni_modules/wot-ui/components/wd-qr-code/qrcode.ts'), 'utf8')

    expect(source).not.toMatch(/\bmodule\.exports\b/)
  })

  test('size 为零时立即报错，恢复有效尺寸后可以导出', async () => {
    const wrapper = mount(WdQrCode, { props: { text: '12345', size: 0 } })
    await expect(wrapper.vm.exportImage()).rejects.toThrow('QR code size must be a positive finite number')
    if (isWechat) expect(uni.createSelectorQuery).not.toHaveBeenCalled()
    expect(wrapper.emitted('error')).toHaveLength(1)
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()

    await wrapper.setProps({ size: 200 })
    await expect(wrapper.vm.exportImage()).resolves.toBe('/tmp/wd-qr-code.png')
    expect(wrapper.emitted('error')).toHaveLength(1)
    wrapper.unmount()
  })

  test.runIf(process.env.UNI_PLATFORM === 'h5')('弹窗内零尺寸画布恢复后才绘制并导出最新内容', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdQrCode, { props: { text: '12345' } })
    const canvas = wrapper.get('canvas').element
    canvas.width = 0
    canvas.height = 0
    const exporting = wrapper.vm.exportImage()
    await vi.advanceTimersByTimeAsync(20)
    expect(context.clearRect).not.toHaveBeenCalled()
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()

    await wrapper.setProps({ text: '67890' })
    canvas.width = 400
    await Promise.resolve()
    expect(context.clearRect).not.toHaveBeenCalled()
    canvas.height = 200
    await vi.advanceTimersByTimeAsync(20)
    await expect(exporting).resolves.toBe('/tmp/wd-qr-code.png')
    expect(context.clearRect).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('error')).toBeUndefined()
    wrapper.unmount()
  })

  test.runIf(process.env.UNI_PLATFORM === 'h5')('隐藏期间反复更新码值不延长导出期限，重新显示后仍可绘制', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdQrCode, { props: { text: '12345' } })
    const canvas = wrapper.get('canvas').element
    canvas.width = 0
    const exporting = expect(wrapper.vm.exportImage()).rejects.toThrow('Canvas size timed out')
    for (const value of ['12346', '12347', '12348', '12349']) {
      await vi.advanceTimersByTimeAsync(1000)
      await wrapper.setProps({ text: value })
    }
    await vi.advanceTimersByTimeAsync(999)
    expect(wrapper.emitted('error')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.emitted('error')).toHaveLength(1)
    await exporting
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()
    canvas.width = 400
    const recovery = wrapper.vm.exportImage()
    await vi.advanceTimersByTimeAsync(20)
    await expect(recovery).resolves.toBe('/tmp/wd-qr-code.png')
    wrapper.unmount()
  })

  test('当前背景图和 Logo 都在导出前绘制', async () => {
    const wrapper = mount(WdQrCode, {
      props: { text: '12345', backgroundImage: 'background.png', logo: 'logo.png', logoWidth: 40, logoHeight: 40 }
    })
    await wrapper.vm.exportImage()
    expect(context.drawImage.mock.calls).toEqual([
      ['background.png', 0, 0, 200, 200],
      ['logo.png', 80, 80, 40, 40]
    ])
    expect(wrapper.emitted('error')).toBeUndefined()
    wrapper.unmount()
  })

  test.each(['logo', 'backgroundImage'] as const)('过期的 %s 加载回调不会覆盖新的二维码', async (prop) => {
    let finish!: () => void
    vi.mocked(uni.getImageInfo).mockImplementationOnce((options: any) => {
      finish = () => options.success({ path: 'old.png' })
    })
    const wrapper = mount(WdQrCode, { props: { text: '12345', [prop]: 'old.png' } })
    const exporting = wrapper.vm.exportImage()
    await flushPromises()
    await wrapper.setProps({ text: '67890', [prop]: '' })
    await expect(exporting).resolves.toBe('/tmp/wd-qr-code.png')
    expect(uni.canvasToTempFilePath).toHaveBeenCalledTimes(1)
    const fills = context.fillRect.mock.calls.length
    finish()
    await flushPromises()
    expect(context.drawImage).not.toHaveBeenCalled()
    expect(context.fillRect).toHaveBeenCalledTimes(fills)
    expect(wrapper.emitted('error')).toBeUndefined()
    wrapper.unmount()
  })

  test('图片加载期间卸载会结束正在等待的导出', async () => {
    vi.mocked(uni.getImageInfo).mockImplementationOnce(() => {})
    const wrapper = mount(WdQrCode, { props: { text: '12345', logo: 'old.png' } })
    const exporting = expect(wrapper.vm.exportImage()).rejects.toThrow(/disposed/)
    await flushPromises()
    expect(uni.getImageInfo).toHaveBeenCalled()
    wrapper.unmount()
    await exporting
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  test('Logo 持续未返回时导出超时，恢复后忽略旧回调', async () => {
    vi.useFakeTimers()
    let finish!: () => void
    vi.mocked(uni.getImageInfo).mockImplementationOnce((options: any) => {
      finish = () => options.success({ path: 'old.png' })
    })
    const wrapper = mount(WdQrCode, { props: { text: '12345', logo: 'old.png' } })
    const exporting = expect(wrapper.vm.exportImage()).rejects.toThrow('QR code image load timed out')
    await vi.advanceTimersByTimeAsync(5000)
    expect(wrapper.emitted('error')).toHaveLength(1)
    await exporting
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()
    await wrapper.setProps({ logo: '' })
    const recovery = wrapper.vm.exportImage()
    await vi.advanceTimersByTimeAsync(20)
    await expect(recovery).resolves.toBe('/tmp/wd-qr-code.png')
    finish()
    await vi.advanceTimersByTimeAsync(20)
    expect(context.drawImage).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  test.runIf(process.env.UNI_PLATFORM === 'h5')('隐藏期间卸载不再绘制或导出', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdQrCode, { props: { text: '12345' } })
    const canvas = wrapper.get('canvas').element
    canvas.width = 0
    const exporting = expect(wrapper.vm.exportImage()).rejects.toThrow(/disposed/)
    await vi.advanceTimersByTimeAsync(20)
    wrapper.unmount()
    canvas.width = 400
    await exporting
    expect(context.clearRect).not.toHaveBeenCalled()
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()
  })

  test.runIf(isWechat)('微信原生图片没有返回时导出可切换到新绘制', async () => {
    const image = { onload: vi.fn() }
    const canvas = Object.assign(document.createElement('canvas'), { createImage: vi.fn(() => image) })
    const query = uni.createSelectorQuery()
    vi.mocked(query.select('canvas').node).mockImplementationOnce((callback) => {
      callback({ node: canvas })
      return query
    })
    vi.mocked(uni.createSelectorQuery).mockReturnValueOnce(query)
    const wrapper = mount(WdQrCode, { props: { text: '12345', logo: 'https://example.com/logo.png' } })
    const exporting = wrapper.vm.exportImage()
    await flushPromises()
    expect(canvas.createImage).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ logo: '', text: '67890' })
    await expect(exporting).resolves.toBe('/tmp/wd-qr-code.png')
    image.onload()
    await flushPromises()
    expect(context.drawImage).not.toHaveBeenCalled()
    expect(wrapper.emitted('error')).toBeUndefined()
    wrapper.unmount()
  })

  test.runIf(isWechat)('微信节点尚未返回时尺寸变为零，立即拒绝导出并忽略迟到的节点', async () => {
    let complete!: (res: { node: HTMLCanvasElement }) => void
    const query = uni.createSelectorQuery()
    vi.mocked(query.select('canvas').node).mockImplementationOnce((callback) => {
      complete = callback
      return query
    })
    vi.mocked(uni.createSelectorQuery).mockReturnValueOnce(query)
    const wrapper = mount(WdQrCode, { props: { text: '12345' } })
    const exporting = expect(wrapper.vm.exportImage()).rejects.toThrow('QR code size must be a positive finite number')
    await flushPromises()
    await wrapper.setProps({ size: 0 })
    await flushPromises()
    expect(wrapper.emitted('error')).toHaveLength(1)
    await exporting
    complete({ node: wrapper.get('canvas').element })
    await flushPromises()
    expect(context.fillRect).not.toHaveBeenCalled()
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()

    await wrapper.setProps({ size: 200 })
    await expect(wrapper.vm.exportImage()).resolves.toBe('/tmp/wd-qr-code.png')
    expect(wrapper.emitted('error')).toHaveLength(1)
    wrapper.unmount()
  })

  test.runIf(isWechat)('立即导出等待微信异步返回 2D 画布', async () => {
    let complete!: (res: { node: HTMLCanvasElement }) => void
    const query = uni.createSelectorQuery()
    vi.mocked(query.select('canvas').node).mockImplementationOnce((callback) => {
      complete = callback
      return query
    })
    vi.mocked(uni.createSelectorQuery).mockReturnValueOnce(query)
    const wrapper = mount(WdQrCode, { props: { text: '12345' } })
    const exporting = wrapper.vm.exportImage()
    await flushPromises()
    expect(uni.canvasToTempFilePath).not.toHaveBeenCalled()
    complete({ node: wrapper.get('canvas').element })
    await expect(exporting).resolves.toBe('/tmp/wd-qr-code.png')
    expect(context.fillRect).toHaveBeenCalled()
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  test('导出失败保留原始错误并触发一次 error', async () => {
    const error = new Error('export failed')
    vi.mocked(uni.canvasToTempFilePath).mockImplementationOnce((options: any) => options.fail(error))
    const wrapper = mount(WdQrCode, { props: { text: '12345' } })
    await expect(wrapper.vm.exportImage()).rejects.toBe(error)
    expect(wrapper.emitted('error')).toEqual([[error]])
  })

  test.runIf(isWechat)('节点暂时缺失时重新查询并完成导出', async () => {
    vi.useFakeTimers()
    const query = uni.createSelectorQuery()
    vi.mocked(query.select('canvas').node).mockImplementationOnce((callback) => {
      callback({ node: null })
      return query
    })
    vi.mocked(uni.createSelectorQuery).mockClear().mockReturnValueOnce(query)
    const wrapper = mount(WdQrCode, { props: { text: '12345' } })
    const exporting = wrapper.vm.exportImage()
    await vi.advanceTimersByTimeAsync(50)
    await expect(exporting).resolves.toBe('/tmp/wd-qr-code.png')
    expect(uni.createSelectorQuery).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('error')).toBeUndefined()
  })

  test('基本渲染', async () => {
    const wrapper = mount(WdQrCode, {
      props: {
        text: 'https://wot-ui.cn'
      }
    })

    await flushPromises()

    expect(wrapper.classes()).toContain('wd-qr-code')
    const canvas = wrapper.find('canvas')
    expect(canvas.exists()).toBe(true)
    expect(canvas.attributes('id')).toBeTruthy()
    if (isWechat) {
      expect(canvas.attributes('type')).toBe('2d')
      expect(canvas.element.getContext).toHaveBeenCalledWith('2d')
      expect(canvas.element.width).toBe(400)
      expect(canvas.element.height).toBe(400)
      expect(context.scale).toHaveBeenCalledWith(2, 2)
    } else {
      expect(canvas.attributes('canvas-id')).toBe(canvas.attributes('id'))
      const expectedCanvasSize = String(getExpectedCanvasSize(200))
      expect(canvas.attributes('width')).toBe(expectedCanvasSize)
      expect(canvas.attributes('height')).toBe(expectedCanvasSize)
      expect(vi.mocked(uni.createCanvasContext).mock.calls[0][0]).toBe(canvas.attributes('id'))
      expect(context.draw).toHaveBeenCalledWith(false, expect.any(Function))
    }

    // 默认方块按连续区间合并绘制，避免支付宝模拟器逐码点传递 Canvas 指令。
    expect(context.fillRect.mock.calls.length).toBeGreaterThan(1)
    expect(context.fillRect.mock.calls.length).toBeLessThan(300)
  })

  test('圆角码点使用单次路径批量填充', async () => {
    mount(WdQrCode, {
      props: {
        text: 'https://wot-ui.cn',
        dotType: 'rounded'
      }
    })

    await flushPromises()

    expect(context.beginPath).toHaveBeenCalledTimes(1)
    expect(context.fill).toHaveBeenCalledTimes(1)
  })

  test('点击时触发 click 事件', async () => {
    const wrapper = mount(WdQrCode, {
      props: {
        text: 'https://wot-ui.cn'
      }
    })

    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  test('支持导出二维码图片', async () => {
    const wrapper = mount(WdQrCode, {
      props: {
        text: 'https://wot-ui.cn',
        enableGradient: true,
        gradientColors: ['#111111', '#999999']
      }
    })

    await Promise.resolve()
    const tempFilePath = await (wrapper.vm as any).exportImage()
    const exportOptions = vi.mocked(uni.canvasToTempFilePath).mock.calls[0][0]

    expect(tempFilePath).toBe('/tmp/wd-qr-code.png')
    expect(uni.canvasToTempFilePath).toHaveBeenCalled()
    expect(exportOptions).toMatchObject({
      width: isWechat ? 400 : 200,
      height: isWechat ? 400 : 200,
      destWidth: 400,
      destHeight: 400
    })
    if (isWechat) expect(exportOptions.canvas).toBe(wrapper.get('canvas').element)
    expect(context.createLinearGradient).toHaveBeenCalled()
  })
})

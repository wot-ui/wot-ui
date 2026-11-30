import { describe, expect, it } from 'vitest'
import { readPngBase64Size, readPngSize } from '../uni_modules/wot-ui-x/adapters/canvas'

/** 仅构造尺寸解析所需的头部，不把它作为可解码图片使用。 */
function createHeader(width = 840, height = 700, bodyLength = 0) {
  const bytes = Buffer.alloc(24 + bodyLength, 91)
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82])
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  return bytes.toString('base64')
}

describe('Canvas PNG 头部与完整 base64 正文校验', () => {
  it.each([0, 1, 2, 3, 31, 1000, 65536])('正文 %i 字节时仍解析相同像素尺寸', (length) => {
    expect(readPngBase64Size(createHeader(840, 700, length))).toEqual({ width: 840, height: 700 })
  })

  it('头部之后或正文尾部的非法字符不能被前缀解码忽略', () => {
    const base64 = createHeader(200, 100, 2000).replace(/=+$/, '')
    for (const index of [32, 128, base64.length - 1]) {
      for (const invalid of ['!', '-', '_', ' ', '\n', '\t', '中']) {
        expect(readPngBase64Size(base64.slice(0, index) + invalid + base64.slice(index + 1))).toBeNull()
      }
    }
    expect(readPngBase64Size(base64.slice(0, 40) + '=' + base64.slice(41))).toBeNull()
  })

  it('不足 24 字节的头部和非法长度余数被拒绝', () => {
    const base64 = createHeader()
    for (let length = 0; length < 32; length++) {
      expect(readPngBase64Size(base64.slice(0, length))).toBeNull()
    }
    expect(readPngBase64Size(base64 + 'A')).toBeNull()
  })

  it('保留未补齐 padding 与既有尾部 padding 接受规则', () => {
    const base64 = createHeader(12, 24, 1)
    for (const input of [base64, base64.replace(/=+$/, ''), base64 + '===']) {
      expect(readPngBase64Size(input)).toEqual({ width: 12, height: 24 })
    }
  })

  it('PNG 签名和 IHDR 类型损坏仍被拒绝', () => {
    for (const index of [0, 1, 2, 3, 4, 5, 6, 7, 12, 13, 14, 15]) {
      const bytes = Buffer.from(createHeader(), 'base64')
      bytes[index] ^= 0xff
      expect(readPngBase64Size(bytes.toString('base64'))).toBeNull()
    }
  })

  it('尺寸按无符号 32 位读取，交付层另行校验期望尺寸', () => {
    expect(readPngBase64Size(createHeader(0xffffffff, 0))).toEqual({ width: 0xffffffff, height: 0 })
  })

  it('data URL 保留空白归一化，同时拒绝错误 MIME 与非法正文', () => {
    const base64 = createHeader(200, 100, 100)
    expect(readPngSize('DATA:image/png;charset=utf-8;base64,' + base64.replace(/.{20}/g, '$&\n'))).toEqual({ width: 200, height: 100 })
    expect(readPngSize('data:image/jpeg;base64,' + base64)).toBeNull()
    expect(readPngSize('data:image/png;base64,' + base64 + '!')).toBeNull()
  })
})

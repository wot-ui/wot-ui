#!/usr/bin/env node
/**
 * 独立校验导出的二维码 PNG。
 *
 * 不导入 wd-qr-code 或适配器，只用 Node 内置 zlib 解析 PNG，
 * 再用 jsqr 解码，避免“API 返回成功”被误当成可扫描。
 *
 * 用法：
 *   node uni-app-x/pages/qr-code/decode-export.mjs ./sample.png "https://wot-ui.cn"
 *   node uni-app-x/pages/qr-code/decode-export.mjs ./sample.data-url.txt "https://wot-ui.cn"
 *
 * 第二个参数省略时只打印解码内容；提供时严格比较并在不一致时退出码 1。
 */
import fs from 'node:fs'
import { inflateSync } from 'node:zlib'
import jsQR from 'jsqr'

const [, , input, expected] = process.argv
if (!input) {
  console.error('用法: node decode-export.mjs <png文件|data-url文本> [期望文本]')
  process.exit(2)
}

const raw = fs.readFileSync(input, 'utf8')
const bytes = raw.trim().startsWith('data:image/')
  ? Buffer.from(raw.trim().replace(/^data:image\/png;base64,/, ''), 'base64')
  : fs.readFileSync(input)

const png = decodePng(bytes)
console.log(`PNG: ${png.width}x${png.height}, colorType=${png.colorType}`)
const decoded = decodeQr(png)
if (!decoded) {
  console.error('解码失败：未识别到二维码')
  process.exit(1)
}
console.log(`解码内容: ${decoded}`)
if (expected !== undefined && decoded !== expected) {
  console.error(`内容不一致：期望 ${expected}`)
  process.exit(1)
}

function decodeQr({ width, height, data }) {
  const border = Math.ceil(Math.max(width, height) / 6)
  const paddedWidth = width + border * 2
  const paddedHeight = height + border * 2
  const padded = new Uint8ClampedArray(paddedWidth * paddedHeight * 4).fill(255)
  for (let y = 0; y < height; y++) {
    padded.set(data.slice(y * width * 4, (y + 1) * width * 4), ((y + border) * paddedWidth + border) * 4)
  }
  return jsQR(padded, paddedWidth, paddedHeight, { inversionAttempts: 'dontInvert' })?.data
}

function decodePng(bytes) {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]
  for (let index = 0; index < signature.length; index++) {
    if (bytes[index] !== signature[index]) throw new Error('不是 PNG 文件')
  }
  let offset = 8
  let width = 0
  let height = 0
  let bitDepth = 0
  let colorType = 0
  const idat = []
  while (offset < bytes.length) {
    const length = readUint32(bytes, offset)
    const type = bytes.toString('ascii', offset + 4, offset + 8)
    const data = bytes.subarray(offset + 8, offset + 8 + length)
    offset += 12 + length
    if (type === 'IHDR') {
      width = readUint32(data, 0)
      height = readUint32(data, 4)
      bitDepth = data[8]
      colorType = data[9]
      if (data[12] !== 0) throw new Error('不支持交错 PNG')
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
  }
  const packedGray = colorType === 0 && [1, 2, 4].includes(bitDepth)
  if (bitDepth !== 8 && !packedGray) throw new Error(`不支持位深 ${bitDepth}`)
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 0 ? 1 : 0
  if (channels === 0) throw new Error(`不支持颜色类型 ${colorType}`)
  const raw = inflateSync(Buffer.concat(idat))
  const stride = Math.ceil((width * channels * bitDepth) / 8)
  const filterBytes = Math.max(1, Math.ceil((channels * bitDepth) / 8))
  const output = new Uint8ClampedArray(width * height * 4)
  let previous = Buffer.alloc(stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const source = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    const target = Buffer.alloc(stride)
    for (let index = 0; index < stride; index++) {
      const left = index >= filterBytes ? target[index - filterBytes] : 0
      const up = previous[index]
      const upLeft = index >= filterBytes ? previous[index - filterBytes] : 0
      let value = source[index]
      if (filter === 1) value += left
      else if (filter === 2) value += up
      else if (filter === 3) value += Math.floor((left + up) / 2)
      else if (filter === 4) value += paeth(left, up, upLeft)
      else if (filter !== 0) throw new Error(`不支持过滤类型 ${filter}`)
      target[index] = value & 0xff
    }
    previous = target
    for (let x = 0; x < width; x++) {
      const sourceOffset = x * channels
      const targetOffset = (y * width + x) * 4
      if (packedGray) {
        const mask = (1 << bitDepth) - 1
        const sample = (target[Math.floor((x * bitDepth) / 8)] >> (8 - bitDepth - ((x * bitDepth) % 8))) & mask
        const gray = Math.round((sample * 255) / mask)
        output.set([gray, gray, gray, 255], targetOffset)
        continue
      }
      output[targetOffset] = target[sourceOffset]
      output[targetOffset + 1] = target[channels === 1 ? sourceOffset : sourceOffset + 1]
      output[targetOffset + 2] = target[channels === 1 ? sourceOffset : sourceOffset + 2]
      output[targetOffset + 3] = channels === 4 ? target[sourceOffset + 3] : 255
    }
  }
  return { width, height, colorType, data: output }
}

function paeth(left, up, upLeft) {
  const estimate = left + up - upLeft
  const leftDistance = Math.abs(estimate - left)
  const upDistance = Math.abs(estimate - up)
  const upLeftDistance = Math.abs(estimate - upLeft)
  if (leftDistance <= upDistance && leftDistance <= upLeftDistance) return left
  if (upDistance <= upLeftDistance) return up
  return upLeft
}

function readUint32(source, offset) {
  return ((source[offset] << 24) | (source[offset + 1] << 16) | (source[offset + 2] << 8) | source[offset + 3]) >>> 0
}

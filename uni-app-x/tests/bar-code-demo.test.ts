import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { deflateSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import BarCodePage from '../pages/bar-code/index.uvue'
import WdBarCode from '../uni_modules/wot-ui-x/components/wd-bar-code/wd-bar-code.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'

/**
 * BarCode Demo 契约：旧版分组/条目顺序、示例数据、导出预览、错误反馈与诊断项。
 * jsdom 只证明模板与状态映射；真实画布、连续导出与三端显示由 Codex 验收。
 */
enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

let toasts: { title: string; icon?: string }[] = []
let contexts: FakeContext[] = []

class FakeContext {
  canvas = { width: 0, height: 0 }
  fillStyle = ''
  font = ''
  textAlign = 'left'
  scaleX = 1
  scaleY = 1
  fillRectCalls: [number, number, number, number][] = []
  clearRectCalls: [number, number, number, number][] = []
  fillTextCalls: string[] = []

  setTransform() {
    this.scaleX = 1
    this.scaleY = 1
  }

  scale(x: number, y: number) {
    this.scaleX *= x
    this.scaleY *= y
  }

  clearRect(x: number, y: number, width: number, height: number) {
    this.clearRectCalls.push([x, y, width, height])
  }

  fillRect(x: number, y: number, width: number, height: number) {
    this.fillRectCalls.push([x, y, width, height])
  }

  fillText(text: string) {
    this.fillTextCalls.push(text)
  }

  measureText(text: string) {
    const size = Number(/([\d.]+)px/.exec(this.font)?.[1] || 10)
    return { width: Array.from(text).length * size * 0.6 }
  }

  toDataURL(type?: string) {
    if (type !== undefined) throw new Error('unexpected type')
    return encodeWhitePng(this.canvas.width, this.canvas.height)
  }
}

const uniMock = {
  getWindowInfo: () => ({ pixelRatio: 1 }),
  getDeviceInfo: () => ({ devicePixelRatio: 1 }),
  getSystemInfoSync: () => ({ pixelRatio: 1, uniPlatform: 'web' }),
  getAppBaseInfo: () => ({ uniPlatform: 'web' }),
  createCanvasContextAsync(options: { success?: (context: unknown) => void }) {
    const context = new FakeContext()
    contexts.push(context)
    options.success?.({
      getContext: () => context,
      toDataURL: (type?: string) => context.toDataURL(type)
    })
  },
  showToast(options: { title: string; icon?: string }) {
    toasts.push(options)
  }
}

beforeEach(() => {
  toasts = []
  contexts = []
  vi.stubGlobal('uni', uniMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function mountPage() {
  const wrapper = mount(BarCodePage, {
    global: {
      components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub }
    }
  })
  await flushPromises()
  await nextTick()
  await flushPromises()
  return wrapper
}

function groups(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(DemoGroup).map((group) => group.props('title') as string)
}

function itemTitles(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(DemoGroupItem).map((item) => item.props('title') as string)
}

function barCodes(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdBarCode)
}

/** 去掉图标字体的私有区字形，只比较可见文案。 */
function labelOf(text: string) {
  return text.replace(/[\uE000-\uF8FF]/g, '').trim()
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  const found = wrapper.findAllComponents(WdButton).find((button) => labelOf(button.text()) === text)
  if (!found) throw new Error(`未找到按钮：${text}`)
  return found
}

async function click(wrapper: ReturnType<typeof mount>, text: string) {
  buttonByText(wrapper, text).vm.$emit('click')
  await flushPromises()
  await nextTick()
  await flushPromises()
}

describe('BarCode Demo 结构与旧页对齐', () => {
  it('保留旧版四个分组，扩展验证合并置底', async () => {
    const wrapper = await mountPage()
    expect(groups(wrapper)).toEqual(['组件类型', '组件变体', '组件样式', '特殊样式', 'uni-app x 扩展与验证'])
    expect(itemTitles(wrapper)).toEqual([
      '基础用法',
      '常见格式',
      '导出图片',
      '文字位置',
      '文字间距',
      '隐藏文字',
      '自定义颜色',
      '自定义尺寸',
      '数字大小',
      '字体样式',
      '支持格式',
      '特殊格式尺寸',
      'DPR 与导出尺寸',
      '非法值恢复',
      '快速重绘与导出竞态',
      '卸载与重复导出',
      '自定义文本'
    ])
  })

  it('每个展示中的条码都完成绘制（含 17 种格式）', async () => {
    const wrapper = await mountPage()
    const all = barCodes(wrapper)
    // 旧页 38 个实例 + 自定义文本 2 个 + 诊断 4 个。
    expect(all.length).toBe(44)
    expect(contexts.length).toBe(44)
    expect(contexts.every((context) => context.fillRectCalls.length > 0)).toBe(true)
    // 旧页有两例隐藏文字（隐藏文字、紧凑尺寸），其余均应绘制文本。
    expect(contexts.filter((context) => context.fillTextCalls.length > 0).length).toBeGreaterThanOrEqual(42)
  })

  it('常见格式与完整格式列表沿用旧数据', async () => {
    const wrapper = await mountPage()
    const formats = barCodes(wrapper).map((item) => ({
      format: item.props('format') as string,
      value: String(item.props('value'))
    }))
    expect(formats).toEqual(
      expect.arrayContaining([
        { format: 'EAN13', value: '690123456789' },
        { format: 'CODE39', value: 'CODE39' },
        { format: 'ITF14', value: '1234567890123' },
        { format: 'CODE128', value: 'CODE128' },
        { format: 'CODE128A', value: 'CODE128A' },
        { format: 'CODE128B', value: 'CODE128B' },
        { format: 'CODE128C', value: '123456' },
        { format: 'EAN8', value: '1234567' },
        { format: 'UPC', value: '12345678901' },
        { format: 'UPCE', value: '123456' },
        { format: 'MSI', value: '123456' },
        { format: 'MSI10', value: '123456' },
        { format: 'MSI11', value: '123456' },
        { format: 'MSI1010', value: '123456' },
        { format: 'MSI1110', value: '123456' },
        { format: 'pharmacode', value: '1234' },
        { format: 'codabar', value: 'A123456A' }
      ])
    )
    // 17 种支持格式 + 常见格式 3 个 + 特殊尺寸 3 个 + 基础/导出/变体等示例。
    expect(formats.length).toBeGreaterThanOrEqual(23)
  })

  it('保存文字位置、间距、隐藏、颜色、尺寸与字体示例', async () => {
    const wrapper = await mountPage()
    const all = barCodes(wrapper)
    expect(all.some((item) => item.props('textPosition') === 'top')).toBe(true)
    expect(all.some((item) => item.props('textPosition') === 'bottom')).toBe(true)
    expect(all.some((item) => item.props('textMargin') === 10)).toBe(true)
    expect(all.some((item) => item.props('displayValue') === false)).toBe(true)
    expect(all.some((item) => item.props('lineColor') === '#4D80F0' && item.props('background') === '#E0EAFF')).toBe(true)
    expect(all.some((item) => item.props('width') === 260 && item.props('height') === 80)).toBe(true)
    expect(all.some((item) => item.props('width') === 320 && item.props('height') === 50)).toBe(true)
    expect(all.some((item) => item.props('height') === 140)).toBe(true)
    expect(all.some((item) => item.props('height') === 60 && item.props('displayValue') === false)).toBe(true)
    expect(all.some((item) => item.props('fontSize') === 14)).toBe(true)
    expect(all.some((item) => item.props('fontSize') === 24)).toBe(true)
    expect(all.some((item) => item.props('fontOptions') === 'bold italic')).toBe(true)
    expect(all.some((item) => item.props('fontOptions') === 'bold' && item.props('fontSize') === 18)).toBe(true)
    expect(all.some((item) => item.props('text') === 'WOT-UI' && item.props('format') === 'EAN13')).toBe(true)
  })

  it('特殊格式尺寸沿用旧值', async () => {
    const wrapper = await mountPage()
    const sizes = barCodes(wrapper)
      .filter((item) => (item.props('width') as number) > 200)
      .map((item) => [item.props('format'), item.props('width'), item.props('height')])
    expect(sizes).toEqual(
      expect.arrayContaining([
        ['EAN8', 240, 140],
        ['UPC', 280, 150],
        ['UPCE', 220, 130]
      ])
    )
  })
})

describe('BarCode Demo 交互与反馈', () => {
  it('导出图片后在页面内展示结果并提示成功', async () => {
    const wrapper = await mountPage()
    expect(wrapper.find('.page-bar-code__export-image image').exists()).toBe(false)

    await click(wrapper, '导出图片')
    const image = wrapper.find('.page-bar-code__export-image image')
    expect(image.exists()).toBe(true)
    expect(String(image.attributes('src'))).toContain('data:image/png;base64,')
    expect(wrapper.text()).toContain('PNG 200x100')
    expect(toasts.at(-1)?.title).toBe('导出成功')
  })

  it('非法值探针触发 valid/error 并拒绝导出，恢复后重新绘制', async () => {
    const wrapper = await mountPage()
    const probe = barCodes(wrapper).find((item) => String(item.props('value')) === '12345670')!
    expect(probe).toBeTruthy()

    await click(wrapper, '写入非法值')
    expect(String(probe.props('value'))).toBe('12345671')
    await flushPromises()
    expect(wrapper.text()).toContain('valid：false')
    expect(wrapper.text()).toContain('错误次数：1')

    await click(wrapper, '导出探针')
    expect(wrapper.text()).toContain('Invalid barcode value')

    await click(wrapper, '恢复有效值')
    await flushPromises()
    expect(wrapper.text()).toContain('valid：true')
  })

  it('快速切换后导出使用最后一次内容', async () => {
    vi.useFakeTimers()
    const wrapper = await mountPage()
    await click(wrapper, '快速切换 8 次')
    await vi.advanceTimersByTimeAsync(400)
    await nextTick()
    expect(wrapper.text()).toContain('RACE-8')
    expect(wrapper.text()).toContain('尺寸：230x110')

    await click(wrapper, '立即导出当前')
    expect(wrapper.text()).toContain('竞态导出：RACE-8')
  })

  it('清空内容后导出失败，恢复后可以再次导出', async () => {
    const wrapper = await mountPage()
    await click(wrapper, '清空')
    expect(wrapper.text()).toContain('当前内容：（空）')

    await click(wrapper, '立即导出当前')
    expect(wrapper.text()).toContain('Barcode value is empty')

    await click(wrapper, '恢复')
    await click(wrapper, '立即导出当前')
    expect(wrapper.text()).toContain('竞态导出：RACE-RESTORED')
  })

  it('卸载/重新挂载与连续导出', async () => {
    const wrapper = await mountPage()
    const before = barCodes(wrapper).length
    await click(wrapper, '卸载实例')
    expect(barCodes(wrapper).length).toBe(before - 1)

    await click(wrapper, '重新挂载')
    expect(barCodes(wrapper).length).toBe(before)

    await click(wrapper, '连续导出两次')
    expect(wrapper.text()).toContain('连续导出：PNG 220x100')
    expect(wrapper.text().match(/PNG 220x100/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('DPR 导出读取真实 PNG 尺寸', async () => {
    const wrapper = await mountPage()
    await click(wrapper, '导出 DPR 样本')
    expect(wrapper.text()).toContain('PNG 220x120（逻辑 220x120，DPR 1）')
  })
})

/* -------------------------------------------------------------------------- */
/* 测试专用 PNG 生成。 */
/* -------------------------------------------------------------------------- */

function encodeWhitePng(width: number, height: number) {
  const safeWidth = Math.max(1, Math.round(width))
  const safeHeight = Math.max(1, Math.round(height))
  const stride = safeWidth * 4
  const raw = new Uint8Array((stride + 1) * safeHeight).fill(255)
  for (let y = 0; y < safeHeight; y++) raw[y * (stride + 1)] = 0
  const header = new Uint8Array(13)
  writeUint32(header, 0, safeWidth)
  writeUint32(header, 4, safeHeight)
  header[8] = 8
  header[9] = 6
  const idat = new Uint8Array(deflateSync(raw))
  return (
    'data:image/png;base64,' +
    Buffer.from(concatBytes([PNG_SIGNATURE, pngChunk('IHDR', header), pngChunk('IDAT', idat), pngChunk('IEND', new Uint8Array(0))])).toString(
      'base64'
    )
  )
}

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index++) {
    let value = index
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    table[index] = value >>> 0
  }
  return table
})()

function pngChunk(type: string, data: Uint8Array) {
  const typeBytes = new Uint8Array([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)])
  const body = concatBytes([typeBytes, data])
  const chunk = new Uint8Array(body.length + 8)
  writeUint32(chunk, 0, data.length)
  chunk.set(body, 4)
  writeUint32(chunk, chunk.length - 4, crc32(body))
  return chunk
}

function crc32(data: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function concatBytes(chunks: Uint8Array[]) {
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0)
  const result = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }
  return result
}

function writeUint32(target: Uint8Array, offset: number, value: number) {
  target[offset] = (value >>> 24) & 0xff
  target[offset + 1] = (value >>> 16) & 0xff
  target[offset + 2] = (value >>> 8) & 0xff
  target[offset + 3] = value & 0xff
}

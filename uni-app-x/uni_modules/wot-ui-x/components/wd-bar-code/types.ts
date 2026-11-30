import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 编码阶段固定使用 2 作为模块单位；实际模块宽度由整体宽度除以模块数得到。 */
export const DEFAULT_BAR_CODE_LINE_WIDTH = 2
export const DEFAULT_BAR_CODE_WIDTH = 200
export const DEFAULT_BAR_CODE_HEIGHT = 100

/** 编码器 `value` 的最大长度，按 UTF-16 长度计算，与旧实现一致。 */
export const MAX_BAR_CODE_VALUE_LENGTH = 128

export type BarCodeFormat =
  | 'auto'
  | 'CODE128'
  | 'CODE128A'
  | 'CODE128B'
  | 'CODE128C'
  | 'EAN13'
  | 'EAN8'
  | 'UPC'
  | 'UPCE'
  | 'CODE39'
  | 'ITF14'
  | 'MSI'
  | 'MSI10'
  | 'MSI11'
  | 'MSI1010'
  | 'MSI1110'
  | 'pharmacode'
  | 'codabar'

export type BarCodeTextAlign = 'left' | 'center' | 'right'

export type BarCodeTextPosition = 'bottom' | 'top'

export const BAR_CODE_FORMATS = [
  'auto',
  'CODE128',
  'CODE128A',
  'CODE128B',
  'CODE128C',
  'EAN13',
  'EAN8',
  'UPC',
  'UPCE',
  'CODE39',
  'ITF14',
  'MSI',
  'MSI10',
  'MSI11',
  'MSI1010',
  'MSI1110',
  'pharmacode',
  'codabar'
] as const

/** 严格匹配旧版格式白名单，大小写敏感。 */
export function isValidBarCodeFormat(format: string): format is BarCodeFormat {
  return (BAR_CODE_FORMATS as readonly string[]).includes(format)
}

export const barCodeProps = {
  ...baseProps,
  /**
   * 条形码内容；`0` 与 `''` 不同，空字符串不绘制，数字 0 仍会编码。
   * 类型: string | number
   */
  value: { type: [String, Number] as PropType<string | number>, required: true as const },
  /**
   * 条形码格式。
   * 类型: BarCodeFormat
   * 可选值: auto、CODE128、CODE128A、CODE128B、CODE128C、EAN13、EAN8、UPC、UPCE、CODE39、ITF14、MSI、MSI10、MSI11、MSI1010、MSI1110、pharmacode、codabar
   * 默认值: 'auto'
   */
  format: { type: String as PropType<BarCodeFormat>, default: 'auto' },
  /**
   * 条形码整体宽度（含左右边距），必须为有限正数。
   * 类型: number
   * 默认值: 200
   */
  width: { type: Number, default: DEFAULT_BAR_CODE_WIDTH },
  /**
   * 条形码整体高度，包含上下边距、条和文本。
   * 类型: number
   * 默认值: 100
   */
  height: { type: Number, default: DEFAULT_BAR_CODE_HEIGHT },
  /**
   * 自定义显示文本，默认使用编码器生成的文本（包含自动补充的校验位）。
   * 类型: string
   * 默认值: ''
   */
  text: { type: String, default: '' },
  /**
   * 字体。
   * 类型: string
   * 默认值: 'monospace'
   */
  font: { type: String, default: 'monospace' },
  /**
   * 条码文本的最大字号；文本超出可用宽度时自动缩小。
   * 类型: number
   * 默认值: 20
   */
  fontSize: { type: Number, default: 20 },
  /**
   * 字体样式。
   * 类型: string
   * 可选值: 'bold'、'italic'、'bold italic'
   * 默认值: ''
   */
  fontOptions: { type: String, default: '' },
  /**
   * 文本与条码的间距，必须为有限非负数。
   * 类型: number
   * 默认值: 2
   */
  textMargin: { type: Number, default: 2 },
  /**
   * 背景色；空字符串表示不填充背景。
   * 类型: string
   * 默认值: '#ffffff'
   */
  background: { type: String, default: '#ffffff' },
  /**
   * 线条颜色。
   * 类型: string
   * 默认值: '#000000'
   */
  lineColor: { type: String, default: '#000000' },
  /**
   * 四周边距，必须为有限非负数。
   * 类型: number
   * 默认值: 10
   */
  margin: { type: Number, default: 10 },
  /**
   * 上边距，显式 0 保留；未设置时使用 margin。
   * 类型: number
   * 默认值: undefined
   */
  marginTop: { type: Number, default: undefined as number | undefined },
  /**
   * 下边距，显式 0 保留；未设置时使用 margin。
   * 类型: number
   * 默认值: undefined
   */
  marginBottom: { type: Number, default: undefined as number | undefined },
  /**
   * 左边距，显式 0 保留；未设置时使用 margin。
   * 类型: number
   * 默认值: undefined
   */
  marginLeft: { type: Number, default: undefined as number | undefined },
  /**
   * 右边距，显式 0 保留；未设置时使用 margin。
   * 类型: number
   * 默认值: undefined
   */
  marginRight: { type: Number, default: undefined as number | undefined },
  /**
   * 是否显示文本。
   * 类型: boolean
   * 默认值: true
   */
  displayValue: { type: Boolean, default: true },
  /**
   * 文本对齐方式；EAN13、EAN8、UPC、UPCE 的默认数字保持分段居中。
   * 类型: BarCodeTextAlign
   * 可选值: 'left'、'center'、'right'
   * 默认值: 'center'
   */
  textAlign: { type: String as PropType<BarCodeTextAlign>, default: 'center' },
  /**
   * 文本位置。
   * 类型: BarCodeTextPosition
   * 可选值: 'bottom'、'top'
   * 默认值: 'bottom'
   */
  textPosition: { type: String as PropType<BarCodeTextPosition>, default: 'bottom' }
}

export type BarCodeProps = ExtractPropTypes<typeof barCodeProps>

export type BarCodeExpose = {
  /**
   * 导出当前条形码 PNG。Web 返回可直接显示的 PNG data URL；App/微信返回可供
   * image 与要求本地文件路径的 API 消费的本地 PNG 路径。导出会等待调用时的
   * 最新绘制完成；非法输入、平台缺少导出能力、写盘失败或卸载都会明确 reject。
   * 已成功交付的路径不会因组件卸载被删除，调用方按需自行清理。
   */
  exportImage: () => Promise<string>
}

export type BarCodeInstance = ComponentPublicInstance<BarCodeProps, BarCodeExpose>

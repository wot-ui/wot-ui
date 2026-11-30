import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

export type QrCodeCorrectLevel = 'L' | 'M' | 'Q' | 'H'

export const qrCodeProps = {
  ...baseProps,
  /**
   * 二维码内容；空字符串只绘制浅色底，不生成模块。
   * 类型: string
   * 默认值: ''
   */
  text: { type: String, default: '' },
  /**
   * 二维码逻辑尺寸，单位为 px。
   * 类型: number
   * 默认值: 200
   */
  size: { type: Number, default: 200 },
  /**
   * 纠错级别；未知值按 'H' 处理，与旧实现一致。
   * 类型: QrCodeCorrectLevel
   * 可选值: 'L' | 'M' | 'Q' | 'H'
   * 默认值: 'H'
   */
  correctLevel: { type: String as PropType<QrCodeCorrectLevel>, default: 'H' },
  /**
   * 二维码深色部分颜色。
   * 类型: string
   * 默认值: '#000000'
   */
  colorDark: { type: String, default: '#000000' },
  /**
   * 二维码浅色部分颜色，同时作为画布底色。
   * 类型: string
   * 默认值: '#FFFFFF'
   */
  colorLight: { type: String, default: '#FFFFFF' },
  /**
   * 二维码外边距，单位为 px；必须大于等于 0 且小于 size / 2。
   * 类型: number
   * 默认值: 0
   */
  margin: { type: Number, default: 0 },
  /**
   * Logo 图片地址；加载失败会触发 error，二维码本身继续保留。
   * 类型: string
   * 默认值: ''
   */
  logo: { type: String, default: '' },
  /**
   * Logo 宽度，单位为 px。
   * 类型: number
   * 默认值: 70
   */
  logoWidth: { type: Number, default: 70 },
  /**
   * Logo 高度，单位为 px。
   * 类型: number
   * 默认值: 70
   */
  logoHeight: { type: Number, default: 70 },
  /**
   * Canvas ID；不传时按实例生成稳定且不冲突的 id。
   * 类型: string
   * 默认值: ''
   */
  canvasId: { type: String, default: '' }
}

export type QrCodeProps = ExtractPropTypes<typeof qrCodeProps>

export type QrCodeExpose = {
  /**
   * 导出当前二维码 PNG。Web 返回可显示的 PNG data URL；App/微信返回可供
   * image 及要求本地文件路径的 API 消费的本地 PNG 路径。等待最新绘制完成，
   * 写盘后再次校验生命周期；失败明确 reject。已交付路径不会因卸载被删除，
   * 调用方负责在缓存/临时文件失效前使用，并按需自行清理。
   */
  exportImage: () => Promise<string>
}

export type QrCodeInstance = ComponentPublicInstance<QrCodeProps, QrCodeExpose>

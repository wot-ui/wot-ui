import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 进度条端点形状，与旧版可选值一致。 */
export type StrokeLinecapType = 'butt' | 'round' | 'square'

/**
 * 进度条颜色：
 * - 字符串：纯色；
 * - 对象：以 0–100 的百分比为键、颜色为值的渐变停止点，绘制为从右到左的线性渐变。
 */
export type CircleColor = string | Record<string, string>

export const circleProps = {
  ...baseProps,
  /**
   * 当前进度（0–100）。
   * 旧组件没有 `update:modelValue` 回写，也没有进度回传事件；x 保持只读展示语义，不新增事件。
   * 类型: number
   * 默认值: 0
   */
  modelValue: { type: Number, default: 0 },
  /**
   * 圆环直径，单位为 px。
   * 类型: number
   * 默认值: 120
   */
  size: { type: Number, default: 120 },
  /**
   * 进度条颜色，传入对象格式可以定义渐变色。
   * 类型: string | Record<string, string>
   * 默认值: '#1C64FD'
   */
  color: { type: [String, Object] as PropType<CircleColor>, default: '#1C64FD' },
  /**
   * 轨道颜色。
   * 类型: string
   * 默认值: '#F2F3F5'
   */
  layerColor: { type: String, default: '#F2F3F5' },
  /**
   * 轨道填充颜色；设置后轨道描边按完整宽度绘制，并用该颜色填充轨道路径。
   * 类型: string
   * 默认值: ''
   */
  fill: { type: String, default: '' },
  /**
   * 动画速度，单位为进度/秒；小于等于 0 或大于 1000 时不做补间，直接绘制目标值。
   * 类型: number
   * 默认值: 50
   */
  speed: { type: Number, default: 50 },
  /**
   * 圆环中央文字；非空时优先于默认插槽。
   * 类型: string
   * 默认值: ''
   */
  text: { type: String, default: '' },
  /**
   * 环中心内置文字字号，仅对 text 生效；数字按 px 处理，App 原生端仅支持 px / rpx，Web 与小程序支持常见 CSS 字号单位，留空或不支持的值回退主题默认。
   * 类型: string | number
   * 默认值: ''
   */
  textSize: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 环中心内置文字颜色，仅对 text 生效；留空时沿用既有主题与颜色规则（须为具体颜色值）。
   * 类型: string
   * 默认值: ''
   */
  textColor: { type: String, default: '' },
  /**
   * 进度条宽度，单位为 px。
   * 类型: number
   * 默认值: 18
   */
  strokeWidth: { type: Number, default: 18 },
  /**
   * 进度条端点的形状。
   * 类型: 'butt' | 'round' | 'square'
   * 默认值: 'round'
   */
  strokeLinecap: { type: String as PropType<StrokeLinecapType>, default: 'round' },
  /**
   * 是否顺时针增加。
   * 类型: boolean
   * 默认值: true
   */
  clockwise: { type: Boolean, default: true }
}

export type CircleProps = ExtractPropTypes<typeof circleProps>

import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps, makeBooleanProp, makeNumberProp, makeStringProp } from '../../common/props'

// 进度条端点的形状，可选值为 "butt" | "round" | "square"
export type StrokeLinecapType = 'butt' | 'round' | 'square'

export const circleProps = {
  ...baseProps,
  /**
   * 当前进度
   */
  modelValue: makeNumberProp(0),
  /**
   * 圆环直径，默认单位为 px
   */
  size: makeNumberProp(120),
  /**
   * 进度条颜色，传入对象格式可以定义渐变色
   */
  color: {
    type: [String, Object] as PropType<string | Record<string, string>>,
    default: '#1C64FD'
  },
  /**
   * 轨道颜色
   */
  layerColor: makeStringProp('#F2F3F5'),
  /**
   * 填充颜色
   */
  fill: String,
  /**
   * 动画速度（单位为 rate/s）
   */
  speed: makeNumberProp(50),
  /**
   * 文字
   */
  text: String,
  /**
   * 环中心内置文字字号，仅对 text 生效；数字默认按 px 处理，支持带单位字符串，留空或非法值沿用主题默认
   */
  textSize: {
    type: [String, Number] as PropType<string | number>,
    default: ''
  },
  /**
   * 环中心内置文字颜色，仅对 text 生效；留空时沿用既有主题与颜色规则
   */
  textColor: makeStringProp(''),
  /**
   * 进度条宽度 单位px
   */
  strokeWidth: makeNumberProp(18),
  /**
   * 进度条端点的形状，可选值为 "butt" | "round" | "square"
   */
  strokeLinecap: makeStringProp<StrokeLinecapType>('round'),
  /**
   * 是否顺时针增加
   */
  clockwise: makeBooleanProp(true)
}

export type CircleProps = ExtractPropTypes<typeof circleProps>

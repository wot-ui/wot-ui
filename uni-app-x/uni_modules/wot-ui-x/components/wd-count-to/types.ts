import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 主题类型，决定默认文字颜色（经 wd-text 的 type 解析）。 */
export type CountToType = 'default' | 'primary' | 'success' | 'warning' | 'error'

/** CountTo 组件属性定义，默认值与旧版 types.ts 一致。 */
export const countToProps = {
  ...baseProps,
  /**
   * 文本颜色，优先于 type。
   * 默认值: ''
   */
  color: { type: String, default: '' },
  /**
   * 主题类型。
   * 可选值: 'default' | 'primary' | 'success' | 'warning' | 'error'
   * 默认值: 'default'
   */
  type: { type: String as PropType<CountToType>, default: 'default' },
  /**
   * 起始值；非有限数按 0 处理。
   * 默认值: 0
   */
  startVal: { type: Number, default: 0 },
  /**
   * 最终值；非有限数按 0 处理。
   * 默认值: 2024
   */
  endVal: { type: Number, default: 2024 },
  /**
   * 从起始值到结束值数字变动的时间，单位毫秒；小于等于 0 时直接显示终值。
   * 默认值: 3000
   */
  duration: { type: Number, default: 3000 },
  /**
   * 是否自动开始；reset 后同样按此值决定是否继续。
   * 默认值: true
   */
  autoStart: { type: Boolean, default: true },
  /**
   * 保留的小数位数，需大于等于 0；负数与非整数在运行时收敛到合法区间。
   * 默认值: 0
   */
  decimals: {
    type: Number,
    required: false,
    default: 0,
    validator(value: number) {
      return value >= 0
    }
  },
  /**
   * 小数点符号。
   * 默认值: '.'
   */
  decimal: { type: String, default: '.' },
  /**
   * 千分位分隔符；空字符串表示不分隔。
   * 默认值: ','
   */
  separator: { type: String, default: ',' },
  /**
   * 前缀，也可使用 prefix 插槽覆盖。
   * 默认值: ''
   */
  prefix: { type: String, default: '' },
  /**
   * 后缀，也可使用 suffix 插槽覆盖。
   * 默认值: ''
   */
  suffix: { type: String, default: '' },
  /**
   * 是否使用缓动动画效果；关闭后按线性变化。
   * 默认值: true
   */
  useEasing: { type: Boolean, default: true }
}

export type CountToProps = ExtractPropTypes<typeof countToProps>

/** 组件暴露的方法；卸载后调用不再产生回调。 */
export type CountToExpose = {
  /** 开始或继续计数，重复调用不会建立第二个循环。 */
  start: () => void
  /** 暂停计数并保留当前进度。 */
  pause: () => void
  /** 按最新 duration 重设；autoStart 为 true 时重设后继续。 */
  reset: () => void
}

export type CountToInstance = ComponentPublicInstance<CountToProps, CountToExpose>

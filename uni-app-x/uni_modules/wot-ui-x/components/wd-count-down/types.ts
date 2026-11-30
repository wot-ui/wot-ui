import type { ComponentPublicInstance, ExtractPropTypes } from 'vue'
import { baseProps } from '../../common/props'

/**
 * CountDown 组件属性定义。
 * `time` 与旧版一致为必填 Number，运行时没有默认值；旧注释中的“默认值 0”不是实现行为。
 */
export const countDownProps = {
  ...baseProps,
  /**
   * 倒计时时长，单位毫秒。
   * 类型: number
   * 必需: 是
   */
  time: { type: Number, required: true as const },
  /**
   * 是否开启毫秒级刷新。创建计时器后固定，运行中修改需要重设组件才能生效（与旧版一致）。
   * 默认值: false
   */
  millisecond: { type: Boolean, default: false },
  /**
   * 时间格式化模板，支持 DD / HH / mm / ss / S / SS / SSS。
   * 默认值: 'HH:mm:ss'
   */
  format: { type: String, default: 'HH:mm:ss' },
  /**
   * 是否自动开始；reset 后同样按此值决定是否继续。
   * 默认值: true
   */
  autoStart: { type: Boolean, default: true }
}

export type CountDownProps = ExtractPropTypes<typeof countDownProps>

/** 组件暴露的方法；卸载后调用不再产生回调。 */
export type CountDownExpose = {
  /** 开始或继续倒计时，重复调用不会建立第二个循环。 */
  start: () => void
  /** 暂停倒计时并保留剩余时间。 */
  pause: () => void
  /** 按最新 time 重设；autoStart 为 true 时重设后继续。 */
  reset: () => void
}

export type CountDownInstance = ComponentPublicInstance<CountDownProps, CountDownExpose>

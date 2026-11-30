import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 输入框值变化前的回调函数类型定义
 * @param value 输入框的新值
 * @returns 返回布尔值或 Promise<boolean>，用于控制是否允许值的变化
 */
export type InputNumberBeforeChange = (value: number | string) => boolean | Promise<boolean>

/**
 * 计数器主题类型
 * - default: 无边框，简洁风格
 * - outline: 有边框描边
 * - outline-split: 有边框，按钮分离
 * - primary: 圆形主色按钮
 */
export type InputNumberTheme = 'default' | 'outline' | 'outline-split' | 'primary'

/** 操作方向：加号 / 减号 */
export type InputNumberOperation = 'add' | 'sub'

/**
 * 原生输入框类型
 * - number: 数字键盘（官方文档：number 为数字键盘）
 * - digit: 带小数点的数字键盘
 */
export type InputNumberInputType = 'number' | 'digit'

export const inputNumberProps = {
  ...baseProps,
  /**
   * 绑定值。允许 number 或 string（精度显示、allowNull 空串、输入中间态会以 string 传递）。
   */
  modelValue: { type: [Number, String] as PropType<number | string>, required: true as const },
  /**
   * 最小值
   */
  min: { type: Number, default: 1 },
  /**
   * 最大值
   */
  max: { type: Number, default: Number.MAX_SAFE_INTEGER },
  /**
   * 步进值
   */
  step: { type: Number, default: 1 },
  /**
   * 是否严格按照步进值递增或递减（0 的倍数网格，不是从 min 开始）
   */
  stepStrictly: { type: Boolean, default: false },
  /**
   * 数值精度
   */
  precision: { type: [Number, String] as PropType<number | string>, default: 0 },
  /**
   * 是否禁用
   */
  disabled: { type: Boolean, default: false },
  /**
   * 是否禁用输入框（不影响加减按钮）
   */
  disableInput: { type: Boolean, default: false },
  /**
   * 是否禁用减号按钮
   */
  disableMinus: { type: Boolean, default: false },
  /**
   * 是否禁用加号按钮
   */
  disablePlus: { type: Boolean, default: false },
  /**
   * 是否不显示输入框
   */
  withoutInput: { type: Boolean, default: false },
  /**
   * 输入框宽度，数字补 px，已带单位的字符串原样使用
   */
  inputWidth: { type: [Number, String] as PropType<string | number>, default: undefined },
  /**
   * 是否允许为空
   */
  allowNull: { type: Boolean, default: false },
  /**
   * 输入框占位符
   */
  placeholder: { type: String, default: '' },
  /**
   * 原生属性，键盘弹起时，是否自动上推页面
   */
  adjustPosition: { type: Boolean, default: true },
  /**
   * 输入值变化前的回调函数，返回 `false` 可阻止输入，支持返回 `Promise`
   */
  beforeChange: { type: Function as PropType<InputNumberBeforeChange>, default: undefined },
  /**
   * 是否开启长按加减手势（600ms 起步，250ms 重复）
   */
  longPress: { type: Boolean, default: false },
  /**
   * 是否立即响应输入变化，false 时仅在失焦和按钮点击时更新
   */
  immediateChange: { type: Boolean, default: true },
  /**
   * 是否在初始化时更新 v-model 为修正后的值
   * true: 自动修正并更新 v-model
   * false: 保持原始值不修正，但仍会进行显示格式化
   */
  updateOnInit: { type: Boolean, default: true },
  /**
   * 输入框类型。官方文档：number 为数字键盘，digit 带小数点；inputmode 已废弃，这里不透传。
   */
  inputType: { type: String as PropType<InputNumberInputType>, default: 'digit' },
  /**
   * 主题风格
   */
  theme: { type: String as PropType<InputNumberTheme>, default: 'default' },
  /**
   * 是否圆形按钮
   */
  round: { type: Boolean, default: false }
}

export type InputNumberProps = ExtractPropTypes<typeof inputNumberProps>

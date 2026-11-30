import type { ExtractPropTypes, PropType } from 'vue'

/** 内部 Key 的类型；与旧版一致，空串表示普通文本键。 */
export type KeyboardKeyType = '' | 'delete' | 'extra' | 'close'

/**
 * Keyboard 内部 Key 的 props。
 *
 * `color` 不是公开 API：Keyboard 把已解析的文字色传给 Key，避免原生 text 依赖父级继承。
 */
export const keyProps = {
  /**
   * 按键类型。
   * 默认值: ''
   */
  type: { type: String as PropType<KeyboardKeyType>, default: '' },
  /**
   * 按键文本，数字 0 正常显示。
   * 默认值: ''
   */
  text: { type: [String, Number] as PropType<string | number>, default: '' },
  /**
   * 是否占据两列。
   * 默认值: false
   */
  wider: { type: Boolean, default: false },
  /**
   * 是否为大按键（右侧栏）。
   * 默认值: false
   */
  large: { type: Boolean, default: false },
  /**
   * 是否显示加载状态；只影响展示，不阻止按键。
   * 默认值: false
   */
  loading: { type: Boolean, default: false },
  /**
   * 是否为车牌键盘模式。
   * 默认值: false
   */
  isCar: { type: Boolean, default: false },
  /**
   * 按键文字颜色，由 Keyboard 注入。
   * 默认值: ''
   */
  color: { type: String, default: '' }
}

export type KeyProps = ExtractPropTypes<typeof keyProps>

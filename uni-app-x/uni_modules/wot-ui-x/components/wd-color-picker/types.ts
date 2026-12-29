import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import { defaultColor, defaultColorFormats, defaultColorPresets } from './constants'

/**
 * 颜色输出格式
 */
export type ColorPickerFormat = 'hex' | 'hexa' | 'rgb' | 'rgba' | 'hsl' | 'hsla'

/**
 * 颜色选择器模式
 */
export type ColorPickerMode = 'basic' | 'advanced'

/**
 * 预设色块形状
 */
export type ColorPickerShape = 'circle' | 'square'

/**
 * 预设颜色项
 */
export type ColorPickerPreset = {
  /** 颜色名称 */
  label: string
  /** 颜色值 */
  value: string
}

/**
 * 预设颜色入参项（支持字符串色值或对象）
 */
export type ColorPickerPresetInput = string | ColorPickerPreset

/**
 * 内部 HSV 颜色模型
 */
export type ColorPickerHsv = {
  /** 色相，范围 0-360 */
  h: number
  /** 饱和度，范围 0-100 */
  s: number
  /** 明度，范围 0-100 */
  v: number
  /** 透明度，范围 0-1 */
  a: number
}

/**
 * RGB 颜色模型
 */
export type ColorPickerRgb = {
  /** 红色，范围 0-255 */
  r: number
  /** 绿色，范围 0-255 */
  g: number
  /** 蓝色，范围 0-255 */
  b: number
  /** 透明度，范围 0-1 */
  a: number
}

/**
 * HSL 颜色模型
 */
export type ColorPickerHsl = {
  /** 色相，范围 0-360 */
  h: number
  /** 饱和度，范围 0-100 */
  s: number
  /** 亮度，范围 0-100 */
  l: number
  /** 透明度，范围 0-1 */
  a: number
}

/**
 * 弹窗确认前校验函数
 */
export type ColorPickerBeforeConfirm = (value: string) => boolean | Promise<boolean>

export { defaultColor, defaultColorFormats, defaultColorPresets }

export const colorPickerProps = {
  ...baseProps,
  /**
   * 绑定的颜色值
   * 默认值: '#2f65f6'
   */
  modelValue: { type: String, default: defaultColor },
  /**
   * 标题
   * 默认值: ''
   */
  title: { type: String, default: '' },
  /**
   * 颜色输出格式
   * 可选值: 'hex' | 'hexa' | 'rgb' | 'rgba' | 'hsl' | 'hsla'
   * 默认值: 'hex'
   */
  format: { type: String as PropType<ColorPickerFormat>, default: 'hex' },
  /**
   * 可切换的颜色输出格式列表
   * 默认值: defaultColorFormats
   */
  formats: {
    type: Array as PropType<ColorPickerFormat[]>,
    default: () => defaultColorFormats
  },
  /**
   * 颜色选择器面板模式
   * 可选值: 'basic' | 'advanced'
   * 默认值: 'advanced'
   */
  mode: { type: String as PropType<ColorPickerMode>, default: 'advanced' },
  /**
   * 预设色板列表
   * 默认值: defaultColorPresets
   */
  presets: {
    type: Array as PropType<ColorPickerPresetInput[]>,
    default: () => defaultColorPresets
  },
  /**
   * 预设色块形状
   * 可选值: 'circle' | 'square'
   * 默认值: 'square'
   */
  presetShape: { type: String as PropType<ColorPickerShape>, default: 'square' },
  /**
   * 是否显示预设色板
   * 默认值: true
   */
  showPresets: { type: Boolean, default: true },
  /**
   * 是否显示自定义取色面板（色板、色相与透明度条）
   * 默认值: true
   */
  showCustom: { type: Boolean, default: true },
  /**
   * 是否支持透明度
   * 默认值: true
   */
  showAlpha: { type: Boolean, default: true },
  /**
   * 是否显示当前颜色预览（advanced 模式生效）
   * 默认值: true
   */
  showPreview: { type: Boolean, default: true },
  /**
   * 是否显示颜色值输入框（advanced 模式生效）
   * 默认值: true
   */
  showInput: { type: Boolean, default: true },
  /**
   * 是否显示输出格式切换（advanced 模式生效）
   * 默认值: true
   */
  showFormatSwitch: { type: Boolean, default: true },
  /**
   * 是否显示复制颜色按钮（advanced 模式生效）
   * 默认值: true
   */
  showCopy: { type: Boolean, default: true },
  /**
   * 是否禁用
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 是否只读
   * 默认值: false
   */
  readonly: { type: Boolean, default: false },
  /**
   * 颜色更新或确认时是否触发表单校验
   * 默认值: true
   */
  validateEvent: { type: Boolean, default: true },
  /**
   * 是否启用弹窗模式
   * 默认值: false
   */
  popup: { type: Boolean, default: false },
  /**
   * 弹窗显隐状态（popup 为 true 时生效，支持 v-model:visible）
   * 默认值: false
   */
  visible: { type: Boolean, default: false },
  /**
   * 弹窗确认按钮文案
   * 默认值: ''
   */
  confirmButtonText: { type: String, default: '' },
  /**
   * 弹窗取消按钮文案
   * 默认值: ''
   */
  cancelButtonText: { type: String, default: '' },
  /**
   * 弹窗确认前校验函数，接收当前色值，返回 boolean 或 Promise<boolean>
   */
  beforeConfirm: Function as PropType<ColorPickerBeforeConfirm>,
  /**
   * 弹窗模式下点击蒙层是否关闭并取消
   * 默认值: true
   */
  closeOnClickModal: { type: Boolean, default: true },
  /**
   * 弹窗模式下是否适配底部安全区
   * 默认值: true
   */
  safeAreaInsetBottom: { type: Boolean, default: true },
  /**
   * 弹窗层级
   * 默认值: 15
   */
  zIndex: { type: Number, default: 15 },
  /**
   * 弹窗是否脱离页面层级渲染
   * 默认值: false
   */
  rootPortal: { type: Boolean, default: false }
}

/**
 * 颜色选择器事件类型定义
 */
export type ColorPickerEmits = {
  /** 更新绑定值时触发 */
  'update:modelValue': [value: string]
  /** 更新输出格式时触发 */
  'update:format': [value: ColorPickerFormat]
  /** 更新弹窗显隐状态时触发 */
  'update:visible': [value: boolean]
  /** 颜色变化时触发 */
  change: [value: string]
  /** 自定义颜色变化时触发 */
  customChange: [value: string]
  /** 复制颜色值成功时触发 */
  copy: [value: string]
  /** 弹窗打开时触发 */
  open: []
  /** 弹窗点击确认时触发 */
  confirm: [value: string]
  /** 弹窗点击取消或关闭时触发 */
  cancel: []
}

/**
 * 颜色选择器暴露方法
 */
export type ColorPickerExpose = {
  /** 重新测量取色色板与滑轨尺寸 */
  updateRect: () => Promise<void>
  /** 打开弹窗（popup 模式下生效） */
  open: () => void
  /** 关闭弹窗并回滚草稿值（popup 模式下生效） */
  close: () => void
}

export type ColorPickerProps = ExtractPropTypes<typeof colorPickerProps>

export type ColorPickerInstance = ComponentPublicInstance<ColorPickerExpose, ColorPickerProps>

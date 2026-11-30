import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 分段器主题类型；运行时仍接受任意字符串，不新增校验拒绝旧边界。
 */
export type SegmentedTheme = 'card' | 'outline'

/**
 * 分段器对象选项：payload 原样交给 label 插槽与事件，不做序列化或裁剪。
 */
export interface SegmentedOption {
  /** 选项值 */
  value: string | number
  /** 是否禁用该选项 */
  disabled?: boolean
  /** 自定义数据，可用于插槽渲染 */
  payload?: any
}

/**
 * 分段器属性定义。value 与 options 保留旧版必需声明，options 运行时仍有工厂默认 []。
 */
export const segmentedProps = {
  ...baseProps,

  /**
   * 当前选中的值，使用 v-model:value 绑定。
   * 类型: string | number
   * 必需: 是
   */
  value: { type: [String, Number] as PropType<string | number>, required: true },

  /**
   * 数据集合。
   * 类型: string[] | number[] | SegmentedOption[]
   * 必需: 是
   * 默认值: []
   */
  options: {
    type: Array as PropType<string[] | number[] | SegmentedOption[]>,
    required: true,
    default: () => []
  },

  /**
   * 是否禁用整个分段器。组件本地禁用，不继承 Form。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },

  /**
   * 分段器主题样式。
   * 可选值: 'card' | 'outline'
   * 默认值: 'card'
   */
  theme: { type: String as PropType<SegmentedTheme>, default: 'card' },

  /**
   * 切换选项时是否触发振动反馈；由 value 变化触发，默认关闭。
   * 默认值: false
   */
  vibrateShort: { type: Boolean, default: false }
}

/** 分段器组件 Props 类型 */
export type SegmentedProps = ExtractPropTypes<typeof segmentedProps>

/** 分段器组件暴露的方法 */
export type SegmentedExpose = {
  /**
   * 重新测量当前选中项并更新滑块位置。
   * @param animation 是否启用过渡动画，默认为 true
   */
  updateActiveStyle: (animation?: boolean) => void
}

/** 分段器组件实例类型 */
export type SegmentedInstance = ComponentPublicInstance<SegmentedProps, SegmentedExpose>

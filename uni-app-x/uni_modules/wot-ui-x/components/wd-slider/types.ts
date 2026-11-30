import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/**
 * 滑块值类型：单滑块为数字，双滑块为数字数组。
 * 运行时允许非法值，组件会规范化并记录诊断，不会把 NaN/Infinity 写入样式或事件。
 */
export type SliderValue = number | number[]

/** 滑块风格；运行时未知值按 default 处理。 */
export type SliderTheme = 'default' | 'capsule'

/** 气泡显示模式；正常拖动时只显示活动端，always 显示两端，never 不渲染节点。 */
export type SliderPopoverVisible = 'always' | 'normal' | 'never'

/**
 * 刻度标记：
 * - 数组：`[0, 25, 50, 75, 100]`，每个值都显示数字文案；
 * - 对象：`{ 0: '0%', 50: '50%' }`，值作为文案。
 */
export type SliderMarks = number[] | Record<number, string>

/**
 * 滑块属性定义，保留旧 wd-slider 的全部公开 props。
 * 禁用按自身、FormItem、Form 的优先级继承，配置非法时也禁用交互。
 */
export const sliderProps = {
  ...baseProps,

  /**
   * 绑定值：单滑块为 number，双滑块为 number[]。
   * 类型: number | number[]
   * 默认值: 0
   */
  modelValue: {
    type: [Number, Array] as PropType<SliderValue>,
    default: 0
  },

  /**
   * 最小值。
   * 默认值: 0
   */
  min: { type: Number, default: 0 },

  /**
   * 最大值。
   * 默认值: 100
   */
  max: { type: Number, default: 100 },

  /**
   * 步长；小于等于 0 或非有限值时回退 1。
   * 默认值: 1
   */
  step: { type: Number, default: 1 },

  /**
   * 是否双向滑块模式。
   * 默认值: false
   */
  range: { type: Boolean, default: false },

  /**
   * 是否垂直展示；垂直时最小值在顶部，往下递增。
   * 默认值: false
   */
  vertical: { type: Boolean, default: false },

  /**
   * 滑块风格。
   * 可选值: 'default' | 'capsule'
   * 默认值: 'default'
   */
  theme: { type: String as PropType<SliderTheme>, default: 'default' },

  /**
   * 是否禁用；只阻止新的组件交互，不继承 Form。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },

  /**
   * 是否显示最大最小值文本。
   * 默认值: false
   */
  showExtremeValue: { type: Boolean, default: false },

  /**
   * 气泡显示模式。
   * 可选值: 'always' | 'normal' | 'never'
   * 默认值: 'normal'
   */
  popoverVisible: { type: String as PropType<SliderPopoverVisible>, default: 'normal' },

  /**
   * 刻度标记，支持数组与对象两种形式。
   * 默认值: undefined
   */
  marks: { type: [Array, Object] as PropType<SliderMarks>, default: undefined },

  /**
   * 进度条激活态颜色；空串使用主题默认色。
   * 默认值: ''
   */
  activeColor: { type: String, default: '' },

  /**
   * 进度条未激活态颜色；空串使用主题默认色。
   * 默认值: ''
   */
  inactiveColor: { type: String, default: '' }
}

/** 拖动事件载荷。 */
export interface SliderDragEvent {
  /** 当前滑块值，数组载荷为副本。 */
  value: SliderValue
}

/** 滑块事件：拖动事件载荷为对象，change/update:modelValue 为原值。 */
export type SliderEmits = {
  /** 开始拖动滑块时触发 */
  dragstart: [event: SliderDragEvent]
  /** 拖动滑块过程中触发 */
  dragmove: [event: SliderDragEvent]
  /** 结束或取消拖动时触发 */
  dragend: [event: SliderDragEvent]
  /** 拖动结束或点击轨道后触发 */
  change: [value: SliderValue]
  /** 内部值变化后由 watcher 异步触发，用于 v-model 绑定 */
  'update:modelValue': [value: SliderValue]
}

/** 滑块暴露的方法。 */
export type SliderExpose = {
  /**
   * 重新测量轨道尺寸。
   * 初始隐藏、0 尺寸或布局变化后调用；测量失败时保持 0 尺寸，不做除法。
   */
  initSlider: () => void
}

/** 滑块组件 Props 类型。 */
export type SliderProps = ExtractPropTypes<typeof sliderProps>

/** 滑块组件实例类型。 */
export type SliderInstance = ComponentPublicInstance<SliderProps, SliderExpose>

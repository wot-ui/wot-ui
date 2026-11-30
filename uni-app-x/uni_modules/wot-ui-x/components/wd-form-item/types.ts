import type { ComputedRef, ExtractPropTypes, InjectionKey, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { CellAsteriskPosition, CellLayout, CellSize, CellValueAlign } from '../wd-cell/types'
import type { FormValidateEvent, FormValidateTrigger } from '../wd-form/types'

/**
 * FormItem 提供给内部控件的校验上下文。
 * prop 用 ComputedRef：props.prop 的后续变化与注册值保持一致，不是 setup 时的快照。
 */
export type FormItemValidateProvide = {
  prop: ComputedRef<string | undefined>
  shouldTrigger: (event: FormValidateEvent) => boolean
  validateByTrigger: (event: FormValidateEvent) => Promise<void>
}

/** 唯一校验注入键；内部控件与 helper 只认这一份定义。 */
export const formItemValidateKey: InjectionKey<FormItemValidateProvide | null> = Symbol('wd-form-item-validate-x')

/**
 * FormItem 提供给内部控件的禁用上下文。
 * undefined 表示未显式设置，交给 Form.disabled；false 是显式覆盖。
 */
export type FormItemDisabledProvide = {
  disabled: ComputedRef<boolean | undefined>
}

/** 唯一禁用注入键。 */
export const formItemDisabledKey: InjectionKey<FormItemDisabledProvide> = Symbol('wd-form-item-disabled-x')

export const formItemProps = {
  ...baseProps,
  /**
   * 表单域 model 字段名；支持点路径与数组下标（如 `users.0.name`）。
   * 类型: string
   */
  prop: String,
  /**
   * 左侧标题。
   * 类型: string
   */
  title: String,
  /**
   * 右侧展示值，配合 placeholder 判断是否显示占位文字；数字 0 正常显示。
   * 类型: string | number
   */
  value: [String, Number] as PropType<string | number>,
  /**
   * 值为空（''/null/undefined）时显示的占位文字，需与 value 配合使用。
   * 类型: string
   */
  placeholder: String,
  /**
   * 前置图标名称，沿用 x Icon 的内置图标名或图片路径。
   * 类型: string
   */
  prefixIcon: String,
  /**
   * 图标尺寸，数字按 px 处理。
   * 类型: string | number
   */
  iconSize: [String, Number] as PropType<string | number>,
  /**
   * 标题下方的描述信息。
   * 类型: string
   */
  label: String,
  /**
   * 是否开启点击反馈。
   * 默认值: false
   */
  clickable: { type: Boolean, default: false },
  /**
   * 是否展示右侧箭头并开启点击反馈。
   * 默认值: false
   */
  isLink: { type: Boolean, default: false },
  /**
   * 是否禁用表单项；禁用时不触发点击事件，未设置时继承 Form。
   * 默认值: 继承 Form
   */
  disabled: { type: Boolean, default: undefined as boolean | undefined },
  // ========== 可继承属性（使用 undefined 默认值，保留“未设置”与 false/0 的差别）==========
  /**
   * 单元格大小，可选值: 'large'
   * 类型: CellSize
   */
  size: String as PropType<CellSize>,
  /**
   * 是否展示边框线；未设置时首项外的表单项继承 Form.border。
   * 默认值: 继承 Form
   */
  border: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 左侧标题宽度；显式 0 会保留。
   * 类型: string | number
   */
  titleWidth: [String, Number] as PropType<string | number>,
  /**
   * 是否使内容垂直居中；未设置时继承 Form。
   * 默认值: 继承 Form
   */
  center: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 是否必填；显式 true 直接生效，false 不会阻止 schema.isRequired。
   * 默认值: 继承 schema.isRequired
   */
  required: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 校验触发时机；设置后覆盖 Form.validateTrigger，空数组表示不自动触发。
   * 类型: 'change' | 'blur' | 'submit' | Array
   */
  validateTrigger: [String, Array] as PropType<FormValidateTrigger | FormValidateTrigger[]>,
  /**
   * 单元格布局方式；未设置时继承 Form，再回落到 horizontal。
   * 可选值: 'horizontal' | 'vertical'
   */
  layout: String as PropType<CellLayout>,
  /**
   * 右侧内容对齐方式；未设置时继承 Form，再回落到 left。
   * 可选值: 'left' | 'right' | 'center'
   */
  valueAlign: String as PropType<CellValueAlign>,
  /**
   * 是否超出隐藏显示省略号；未设置时继承 Form。
   * 默认值: 继承 Form
   */
  ellipsis: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 必填星号位置；未设置时继承 Form，再回落到 start。
   * 可选值: 'start' | 'end'
   */
  asteriskPosition: String as PropType<CellAsteriskPosition>,
  /**
   * 是否隐藏必填星号；未设置时继承 Form。
   * 默认值: 继承 Form
   */
  hideAsterisk: { type: Boolean, default: undefined as boolean | undefined },
  /**
   * 前置图标自定义样式类。
   * 默认值: ''
   */
  customPrefixClass: { type: String, default: '' },
  /**
   * label 使用 slot 时的自定义样式类。
   * 默认值: ''
   */
  customLabelClass: { type: String, default: '' },
  /**
   * value 使用 slot 时的自定义样式类。
   * 默认值: ''
   */
  customValueClass: { type: String, default: '' },
  /**
   * title 使用 slot 时的自定义样式类。
   * 默认值: ''
   */
  customTitleClass: { type: String, default: '' }
}

export type FormItemProps = ExtractPropTypes<typeof formItemProps>

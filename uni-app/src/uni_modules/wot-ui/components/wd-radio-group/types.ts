/*
 * @Author: weisheng
 * @Date: 2025-05-08 22:54:27
 * @LastEditTime: 2026-03-25 16:22:03
 * @LastEditors: weisheng
 * @Description:
 * @FilePath: /wot-ui/src/uni_modules/wot-ui/components/wd-radio-group/types.ts
 * 记得注释
 */
import { type ExtractPropTypes, type InjectionKey } from 'vue'
import type { RadioDirection, RadioPlacement, RadioType } from '../wd-radio/types'
import { baseProps, makeBooleanProp, makeStringProp } from '../../common/props'

export const radioGroupProps = {
  ...baseProps,
  /**
   * 会自动选中value对应的单选框
   */
  modelValue: [String, Number, Boolean],
  /**
   * 单选框类型
   * 可选值: dot | circle | square | button
   * 默认值: circle
   */
  type: makeStringProp<RadioType>('circle'),
  /**
   * 选中的颜色
   */
  checkedColor: String,
  /**
   * 未选中状态的颜色
   */
  uncheckedColor: String,
  /**
   * 是否禁用
   * 默认值: false
   */
  disabled: makeBooleanProp(false),
  /**
   * 是否只读
   * 默认值: false
   */
  readonly: makeBooleanProp(false),
  /**
   * 图标位置
   * 可选值: 'left' | 'right'
   * 默认值: left
   */
  placement: makeStringProp<RadioPlacement>('left'),
  /**
   * 布局方向
   * 可选值: 'horizontal' | 'vertical'
   * 默认值: 未指定时按子项实际类型决定，button 横排，其他类型纵排
   */
  direction: makeStringProp<RadioDirection>('vertical'),
  /**
   * 是否允许取消选中
   * 默认值: false
   */
  allowUncheck: makeBooleanProp(false)
}

// 组件保留未传方向的状态，公开配置与注入值仍使用原有的 vertical 默认值。
export const radioGroupInputProps = { ...radioGroupProps, direction: radioGroupProps.direction.type }

export type RadioProps = ExtractPropTypes<typeof radioGroupProps>

export type RadioGroupProvide = {
  props: Partial<RadioProps>
  hasDirection?: () => boolean
  updateValue: (value: string | number | boolean | null) => void
}

export const RADIO_GROUP_KEY: InjectionKey<RadioGroupProvide> = Symbol('wd-radio-group')

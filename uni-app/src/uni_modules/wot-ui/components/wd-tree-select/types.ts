import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps, makeArrayProp, makeBooleanProp, makeNumberProp, makeNumericProp, makeStringProp } from '../../common/props'

/** 树形选择器节点唯一标识类型（支持 0 和空字符串 ''，按严格相等 === 比较） */
export type TreeSelectKey = string | number

/** 树形选择器受控绑定值类型（单选为单值或 undefined，多选为 key 数组或 undefined） */
export type TreeSelectModelValue = TreeSelectKey | TreeSelectKey[] | undefined

/** 树形选择器节点数据结构（第一层为左侧分类，第二层 children 为右侧可选项） */
export type TreeSelectOption = {
  /** 节点唯一标识，字段名可通过 node-key 自定义 */
  value?: TreeSelectKey
  /** 节点展示文案，字段名可通过 label-key 自定义 */
  label?: string
  /** 子节点列表（仅左侧分类节点使用），字段名可通过 children-key 自定义 */
  children?: TreeSelectOption[]
  /** 是否禁用该节点，字段名可通过 disabled-key 自定义 */
  disabled?: boolean
  /** 左侧分类项徽标文案（可选） */
  badge?: string | number
  /** 左侧分类项是否展示红点（可选） */
  dot?: boolean
  /** 允许携带任意业务扩展字段 */
  [key: string]: any
}

/** 选中项变化事件载荷 */
export type TreeSelectChangePayload = {
  /** 最新选中值（单选为 key，多选为 key 数组） */
  value: TreeSelectKey | TreeSelectKey[]
  /** 本次点击的选项节点 */
  option: TreeSelectOption
  /** 本次点击选项所属的分类节点 */
  category: TreeSelectOption
  /** 当前所有已匹配到的选中选项对象列表 */
  selectedOptions: TreeSelectOption[]
}

/** 分类切换 / 点击事件载荷 */
export type TreeSelectCategoryPayload = {
  /** 分类节点 key */
  value: TreeSelectKey
  /** 分类节点对象 */
  category: TreeSelectOption
  /** 分类在 options 中的下标 */
  index: number
}

/** 选项点击事件载荷 */
export type TreeSelectOptionClickPayload = {
  /** 选项节点 key */
  value: TreeSelectKey
  /** 选项节点对象 */
  option: TreeSelectOption
  /** 所属分类节点对象 */
  category: TreeSelectOption
  /** 选项在当前分类 children 中的下标 */
  index: number
  /** 点击后该选项是否处于选中状态 */
  selected: boolean
}

/** 超出多选上限事件载荷 */
export type TreeSelectLimitPayload = {
  /** 最大可选数量 */
  max: number
  /** 当前已选中的 key 数组 */
  value: TreeSelectKey[]
  /** 触发超限的选项节点 */
  option: TreeSelectOption
}

export const treeSelectProps = {
  ...baseProps,
  /**
   * 选中项的 key（单选为单值，多选为数组；0 和空字符串 '' 均为有效 key，undefined 表示未选）
   * 类型: string | number | (string | number)[] | undefined
   * 默认值: undefined
   */
  modelValue: {
    type: [String, Number, Array] as PropType<TreeSelectModelValue>,
    default: undefined
  },
  /**
   * 树形选项数据（第一层为左侧主分类，第二层 children 为右侧可选项）
   * 类型: TreeSelectOption[]
   * 默认值: []
   */
  options: makeArrayProp<TreeSelectOption>(),
  /**
   * 当前激活的左侧分类 key；传入后为受控模式，不传（undefined）时由组件内部非受控维护
   * 类型: string | number | undefined
   * 默认值: undefined
   */
  activeCategory: {
    type: [String, Number] as PropType<TreeSelectKey | undefined>,
    default: undefined
  },
  /**
   * 是否开启多选模式（支持跨分类多选）
   * 类型: boolean
   * 默认值: false
   */
  multiple: makeBooleanProp(false),
  /**
   * 多选模式下最大可选数量，0 表示不限制
   * 类型: number
   * 默认值: 0
   */
  max: makeNumberProp(0),
  /**
   * 是否禁用整个选择器
   * 类型: boolean
   * 默认值: false
   */
  disabled: makeBooleanProp(false),
  /**
   * 节点唯一标识字段名
   * 类型: string
   * 默认值: 'value'
   */
  nodeKey: makeStringProp('value'),
  /**
   * 节点展示文案字段名
   * 类型: string
   * 默认值: 'label'
   */
  labelKey: makeStringProp('label'),
  /**
   * 子节点数组字段名
   * 类型: string
   * 默认值: 'children'
   */
  childrenKey: makeStringProp('children'),
  /**
   * 节点禁用标记字段名
   * 类型: string
   * 默认值: 'disabled'
   */
  disabledKey: makeStringProp('disabled'),
  /**
   * 组件整体高度，数字默认按 px 处理
   * 类型: number | string
   * 默认值: 300
   */
  height: makeNumericProp(300),
  /**
   * 左侧分类导航宽度，数字默认按 px 处理
   * 类型: number | string
   * 默认值: 114
   */
  navWidth: makeNumericProp(114),
  /**
   * 右侧选中态图标名称（wd-icon 图标名）
   * 类型: string
   * 默认值: 'check'
   */
  selectedIcon: makeStringProp('check'),
  /**
   * 空态提示文案，为空时读取内置国际化文案
   * 类型: string
   * 默认值: ''
   */
  emptyText: makeStringProp(''),
  /**
   * 多选模式下是否在左侧分类项自动展示已选数量徽标（节点未显式传 badge/dot 时生效）
   * 类型: boolean
   * 默认值: false
   */
  showSelectedCount: makeBooleanProp(false)
}

export type TreeSelectProps = ExtractPropTypes<typeof treeSelectProps>

/** 组件暴露的方法 */
export type TreeSelectExpose = {
  /** 切换当前激活分类（受控模式下派发 update:activeCategory，非受控模式下直接更新内部激活分类） */
  setActiveCategory: (key: TreeSelectKey) => void
  /** 将右侧选项列表滚动位置重置到顶部 */
  resetScroll: () => void
  /** 获取当前已选中的选项节点对象列表 */
  getSelectedOptions: () => TreeSelectOption[]
}

export type TreeSelectInstance = ComponentPublicInstance<TreeSelectExpose, TreeSelectProps>

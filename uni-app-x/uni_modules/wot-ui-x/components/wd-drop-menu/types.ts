import type { ComputedRef, ExtractPropTypes, InjectionKey, Ref } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'

/** 菜单展开方向；无效值按旧版实际分支视作向上，并保留控制台诊断。 */
export type DropDirection = 'up' | 'down'

/** 菜单标题区属性，默认值与旧版 wd-drop-menu 一致。 */
export const dropMenuProps = {
  ...baseProps,
  /**
   * 弹框层级。旧版该属性未传到子项，遮罩也写死 12；目标版同时传给遮罩和面板。
   * 类型: number
   * 默认值: 12
   */
  zIndex: { type: Number, default: 12 },
  /**
   * 菜单展开方向，可选值为 up 或 down。
   * 类型: string
   * 默认值: 'down'
   */
  direction: { type: String, default: 'down' },
  /**
   * 是否展示蒙层。
   * 类型: boolean
   * 默认值: true
   */
  modal: { type: Boolean, default: true },
  /**
   * 是否点击蒙层时关闭。
   * 类型: boolean
   * 默认值: true
   */
  closeOnClickModal: { type: Boolean, default: true },
  /**
   * 菜单展开收起动画时间，单位 ms。
   * 类型: number
   * 默认值: 200
   */
  duration: { type: Number, default: 200 }
}

/** 菜单标题区属性类型。 */
export type DropMenuProps = ExtractPropTypes<typeof dropMenuProps>

/** 一次展开前测量结果；offset 是菜单边缘到视口对应边缘的距离。 */
export interface DropMenuBox {
  /** down 为菜单 bottom，up 为窗口底部到菜单 top 的距离。 */
  offset: number
  /** 面板可用的最大高度；窗口尺寸不可用时为 null，由局部样式兜底。 */
  available: number | null
}

/** 子项提交给标题栏的展示快照；由子项显式推送，父级渲染不直接读取子项 props。 */
export interface DropMenuItemData {
  title: string
  icon: string
  iconSize: string | number | undefined
  disabled: boolean
}

/**
 * 子项注册描述。只暴露显式方法与开关，不保存 Vue 实例、私有字段或虚拟节点。
 * 关闭态也会注册，因此菜单标题和排序锚点在面板收起后仍然存在。
 */
export interface DropMenuItemEntry {
  id: string
  disabled: () => boolean
  open: () => Promise<boolean>
  close: () => Promise<boolean>
}

/** 父级向子项提供的配置、定位测量、展开状态和互斥入口。 */
export interface DropMenuProvide {
  props: Readonly<DropMenuProps>
  direction: ComputedRef<DropDirection>
  /** down 为菜单 bottom，up 为窗口高度减菜单 top。 */
  offset: Ref<number>
  /** 当前方向下可用的面板高度；窗口尺寸不可用时为 null。 */
  available: Ref<number | null>
  /** 每次展开前重新测量；新请求取消旧请求，迟到结果不提交。 */
  measure: () => Promise<DropMenuBox | null>
  /** 子项同步实际展开状态；overlay/active 样式和父级互斥都依赖它。 */
  setOpen: (id: string, open: boolean, rootPortal: boolean) => void
  /** 子项推送标题/图标/禁用快照；父级只在内容变化时更新，避免渲染环。 */
  update: (id: string, data: DropMenuItemData) => void
  /** 关闭当前已展开项；用于同页互斥与遮罩点击，必须经过 beforeToggle。 */
  closeOpen: () => Promise<boolean>
}

/** DropMenu 注入键；嵌套菜单按最近父级隔离。 */
export const dropMenuKey: InjectionKey<ChildrenContext<DropMenuProvide, DropMenuItemEntry>> = Symbol('wd-drop-menu-x')

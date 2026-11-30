import type { ComponentPublicInstance, ExtractPropTypes, InjectionKey, PropType, ShallowRef } from 'vue'
import { baseProps } from '../../common/props'
import type { ChildrenContext } from '../../composables/use-children'
import type { CellAsteriskPosition, CellLayout, CellSize, CellValueAlign } from '../wd-cell/types'

/**
 * schema 返回的单条问题；path 允许数组下标，最终在表单层拼成点路径。
 * 结构类型，不依赖 zod 或其他校验库的运行时。
 */
export type FormSchemaIssue = {
  path: Array<string | number>
  message: string
}

/**
 * 表单 schema：validate 同步返回问题数组或返回 Promise；isRequired 可选。
 * 旧实现用 Promise.resolve 兼容同步返回值，这里保持同一契约。
 */
export type FormSchema = {
  validate: (model: Record<string, any>) => FormSchemaIssue[] | Promise<FormSchemaIssue[]>
  isRequired?: (path: string) => boolean | undefined
}

/** 自动校验时机；与旧版 FORM_VALIDATE_EVENTS 一致。 */
export const FORM_VALIDATE_EVENTS = ['change', 'blur', 'submit'] as const

export type FormValidateEvent = (typeof FORM_VALIDATE_EVENTS)[number]

export type FormValidateTrigger = FormValidateEvent

/** 展示与返回共用的错误条目；prop 为 schema 的点路径。 */
export type ErrorMessage = {
  prop: string
  message: string
}

/** validate() 的结果；与是否应用 UI 无关。 */
export type FormValidateResult = {
  valid: boolean
  errors: ErrorMessage[]
}

/** 顺序可信度：pending 尚未取到，ready 已核实，unavailable 只回落到注册顺序。 */
export type FormOrderState = 'pending' | 'ready' | 'unavailable'

/**
 * 子表单项注册描述：只暴露稳定身份和当前 prop 读取函数，
 * 不传递 Vue 实例，props.prop 的后续变化也能被父级读到。
 */
export interface FormEntry {
  id: string
  getProp: () => string | undefined
  getValidationVersion?: () => number
}

/** Form 向 FormItem 暴露的上下文；不含内部实例或 VNode。 */
export interface FormContext {
  /** 供 FormItem 继承的配置；只读引用。 */
  props: Readonly<FormProps>
  /** 当前各字段的展示消息；key 为表单项 prop。 */
  errorMessages: Record<string, string>
  validate: (prop?: string | string[]) => Promise<FormValidateResult>
  /** 当前成员顺序；pending/unavailable 时为注册顺序。 */
  order: ShallowRef<readonly string[]>
  orderState: ShallowRef<FormOrderState>
  entryOf: (id: string) => FormEntry | undefined
  /** 成员在顺序表中的位置；未注册或顺序未就绪时为 -1。 */
  positionOf: (id: string) => number
  /** 自动触发时的 schema 失败诊断入口；validate() 本身仍以拒绝告知调用方。 */
  reportSchemaError: (error: unknown) => void
}

/** 唯一注入键：Form 与 FormItem 都只用这一份定义。 */
export const formKey: InjectionKey<ChildrenContext<FormContext, FormEntry>> = Symbol('wd-form-x')

/** schema 执行失败（同步抛出或 Promise 拒绝）时用于拒绝 validate() 的错误类型。 */
export const FORM_SCHEMA_ERROR_NAME = 'FormSchemaError'

export function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null
}

/**
 * 按点路径读取模型值（与旧 common/util.getPropByPath 一致）：
 * 逐段读取，任一段为空即返回 undefined，异常也收敛为 undefined。
 * 数组下标按字符串键读取（`users.0.name`），不解析中括号语法。
 */
export function getPropByPath(obj: any, path: string): any {
  const keys: string[] = path.split('.')
  try {
    return keys.reduce((acc: any, key: string) => (acc !== undefined && acc !== null ? acc[key] : undefined), obj)
  } catch {
    return undefined
  }
}

export const formProps = {
  ...baseProps,
  /**
   * 表单数据对象。
   * 类型: object
   */
  model: { type: Object as PropType<Record<string, any>>, required: true as const },
  /**
   * 表单校验规则；不传时 validate() 合法通过。
   * 类型: FormSchema
   */
  schema: Object as PropType<FormSchema>,
  /**
   * 校验触发时机，`submit` 只响应显式 validate()。
   * 类型: 'change' | 'blur' | 'submit' | Array
   * 默认值: 'submit'
   */
  validateTrigger: {
    type: [String, Array] as PropType<FormValidateTrigger | FormValidateTrigger[]>,
    default: 'submit'
  },
  /**
   * 是否在 model 变化时清除校验提示（只清提示，不改 model）。
   * 默认值: true
   */
  resetOnChange: { type: Boolean, default: true },
  /**
   * 错误提示方式。
   * 可选值: 'toast' | 'message' | 'none'
   * 默认值: 'message'
   */
  errorType: { type: String as PropType<'toast' | 'message' | 'none'>, default: 'message' },
  /**
   * 是否禁用表单内支持禁用态的表单控件。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  // ========== 可被 FormItem 继承的公共配置 ==========
  /**
   * 是否展示边框线；FormItem 未显式设置时，首项外的表单项使用该值。
   * 默认值: false
   */
  border: { type: Boolean, default: false },
  /**
   * 是否使内容垂直居中。
   * 默认值: false
   */
  center: { type: Boolean, default: false },
  /**
   * 单元格大小，可选值: 'large'
   * 类型: CellSize
   */
  size: String as PropType<CellSize>,
  /**
   * 左侧标题宽度；FormItem 未显式设置时使用该值，未设置回落到 98px。
   * 类型: string | number
   */
  titleWidth: [String, Number] as PropType<string | number>,
  /**
   * 单元格布局方式。
   * 可选值: 'horizontal' | 'vertical'
   */
  layout: String as PropType<CellLayout>,
  /**
   * 右侧内容对齐方式；未设置回落到 left。
   * 可选值: 'left' | 'right' | 'center'
   */
  valueAlign: String as PropType<CellValueAlign>,
  /**
   * 必填星号位置；未设置回落到 start。
   * 可选值: 'start' | 'end'
   */
  asteriskPosition: String as PropType<CellAsteriskPosition>,
  /**
   * 是否隐藏必填星号。
   * 默认值: false
   */
  hideAsterisk: { type: Boolean, default: false },
  /**
   * 是否超出隐藏显示省略号。
   * 默认值: false
   */
  ellipsis: { type: Boolean, default: false }
}

export type FormProps = ExtractPropTypes<typeof formProps>

/** 通过模板 ref 调用的公开方法；不含 rules/submit/resetModel 等旧版不存在的 API。 */
export type FormExpose = {
  /**
   * 表单校验。
   * @param prop 指定校验字段或字段数组；不传时校验全部已注册字段
   * @returns 校验结果；schema 抛错或拒绝时该 Promise 拒绝
   */
  validate: (prop?: string | string[]) => Promise<FormValidateResult>
  /**
   * 重置表单项的提示文字；不重置 model。
   */
  reset: () => void
}

export type FormInstance = ComponentPublicInstance<FormProps, FormExpose>

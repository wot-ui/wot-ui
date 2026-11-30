import type { ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'
import type { LoadingProps } from '../wd-loading/types'

/** 开关形状。 */
export type SwitchShape = 'round' | 'square'

/** 开关值；状态判断一律使用严格相等，`0`、`'0'`、`false` 是三种不同身份。 */
export type SwitchValue = boolean | string | number

/** 旧版 beforeChange：返回真值或 resolve 真值才切换，返回假值、reject 或同步抛错都不切换。 */
export type SwitchBeforeChange = (value: SwitchValue) => boolean | Promise<boolean>

/** 加载配置项，只取 x Loading 已公开的字段。 */
export type SwitchLoadingProps = Partial<LoadingProps>

/**
 * Switch 属性定义。
 *
 * 旧版的 classPrefix 与 active/inactive/action 四个 CSS 图标属性依赖 Icon 的 classPrefix/cssIcon，
 * x Icon 尚未迁移这两项能力；本轮不声明这些属性（声明后也不会生效），差异记录在 01-handoff.md。
 */
export const switchProps = {
  ...baseProps,
  /**
   * 绑定值，与 activeValue / inactiveValue 严格相等时决定状态。
   * 类型: boolean | string | number
   * 默认值: false
   */
  modelValue: {
    type: [Boolean, String, Number] as PropType<SwitchValue>,
    default: false
  },
  /**
   * 是否禁用；阻止新交互并使待决 beforeChange 请求失效。
   * 默认值: false
   */
  disabled: { type: Boolean, default: false },
  /**
   * 非激活状态操作按钮图标，沿用 x Icon 的内置图标名或图片路径。
   * 类型: string
   */
  inactiveActionIcon: String,
  /**
   * 激活状态操作按钮图标，沿用 x Icon 的内置图标名或图片路径。
   * 类型: string
   */
  activeActionIcon: String,
  /**
   * 激活状态图标，设置后将忽略 activeText。
   * 类型: string
   */
  activeIcon: String,
  /**
   * 非激活状态图标，设置后将忽略 inactiveText。
   * 类型: string
   */
  inactiveIcon: String,
  /**
   * 激活状态文本。
   * 类型: string
   * 默认值: ''
   */
  activeText: { type: String, default: '' },
  /**
   * 非激活状态文本。
   * 类型: string
   * 默认值: ''
   */
  inactiveText: { type: String, default: '' },
  /**
   * 激活值，与 modelValue 严格相等时进入激活态。
   * 类型: boolean | string | number
   * 默认值: true
   */
  activeValue: {
    type: [Boolean, String, Number] as PropType<SwitchValue>,
    default: true
  },
  /**
   * 非激活值，与 modelValue 严格相等时进入非激活态。
   * 类型: boolean | string | number
   * 默认值: false
   */
  inactiveValue: {
    type: [Boolean, String, Number] as PropType<SwitchValue>,
    default: false
  },
  /**
   * 激活态背景色，须为具体颜色值；留空时使用主题 primary-6。
   * 类型: string
   */
  activeColor: String,
  /**
   * 非激活态背景色，须为具体颜色值；留空时使用主题 filled-strong。
   * 类型: string
   */
  inactiveColor: String,
  /**
   * 尺寸，数字按 px 处理，也接受 px 字符串；其它单位本轮按主题默认 26px 渲染。
   * 类型: string | number
   */
  size: [String, Number] as PropType<string | number>,
  /**
   * 形状。
   * 可选值: 'round' | 'square'
   * 默认值: 'round'
   */
  shape: { type: String as PropType<SwitchShape>, default: 'round' },
  /**
   * 是否显示加载中，加载中同样阻止新的交互。
   * 默认值: false
   */
  loading: { type: Boolean, default: false },
  /**
   * 加载配置项；只转发 x Loading 支持的字段，undefined 被过滤，显式 false/0/空串保留，
   * 不修改调用者传入的对象。默认 type 为 spinner，size 随开关尺寸的 0.5 倍。
   * 默认值: undefined
   */
  loadingProps: Object as PropType<SwitchLoadingProps>,
  /**
   * 在改变前执行的函数，接收目标值；返回假值、reject 或同步抛错都不切换。
   * 类型: (value: boolean | string | number) => boolean | Promise<boolean>
   * 默认值: undefined
   */
  beforeChange: Function as PropType<SwitchBeforeChange>
}

/** Switch 组件属性类型。 */
export type SwitchProps = ExtractPropTypes<typeof switchProps>

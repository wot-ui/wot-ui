import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 导出图片格式；与旧版 `fileType` 的可选值一致。 */
export type SignatureFileType = 'png' | 'jpg'

/** 旧版 canvas 宽高支持数字与带单位字符串；本组件保持同一输入形态。 */
const numericProp = [Number, String]

/**
 * 画布被父级 CSS 旋转时的触点反变换参数（x 专属）。
 *
 * 旧版横屏页依赖 pages.json 的 `pageOrientation` 做整页横屏；uni-app x 当前只支持
 * `globalStyle.pageOrientation`（会旋转整个应用），本任务不允许改全局设备方向，
 * 因此横屏 Demo 用 CSS 旋转舞台实现。舞台旋转后，触摸事件的 `clientX/clientY`
 * 仍是屏幕坐标，必须按实际画布坐标反变换，否则落笔位置会错。
 *
 * 只在 `angle !== 0` 时使用；`angle === 0`（默认）继续用实测画布矩形换算。
 */
export type SignatureTouchRotation = {
  /** 顺时针旋转角度（deg）；0 表示画布未旋转，直接按实测矩形换算。 */
  angle: number
  /** 旋转中心在屏幕（client）坐标系中的 x；缺省时用实测画布矩形中心。 */
  pivotX?: number
  /** 旋转中心在屏幕（client）坐标系中的 y；缺省时用实测画布矩形中心。 */
  pivotY?: number
  /** 旋转中心在画布本地坐标系中的 x；缺省时用画布水平中心。 */
  originX?: number
  /** 旋转中心在画布本地坐标系中的 y；缺省时用画布垂直中心。 */
  originY?: number
}

export const signatureProps = {
  ...baseProps,

  /**
   * 签名笔颜色。
   * 类型: string
   * 默认值: '#000'
   */
  penColor: {
    type: String,
    default: '#000'
  },

  /**
   * 签名笔宽度；笔锋模式下作为回退宽度。
   * 类型: number
   * 默认值: 3
   */
  lineWidth: {
    type: Number,
    default: 3
  },

  /**
   * 保存按钮的文本。
   * 类型: string
   * 默认值: 内置中文 '确认'
   */
  confirmText: String,

  /**
   * 清除按钮的文本。
   * 类型: string
   * 默认值: 内置中文 '清空'
   */
  clearText: String,

  /**
   * 撤回按钮的文本。
   * 类型: string
   * 默认值: 内置中文 '撤销'
   */
  revokeText: String,

  /**
   * 恢复按钮的文本。
   * 类型: string
   * 默认值: 内置中文 '恢复'
   */
  restoreText: String,

  /**
   * 导出图片的类型。
   * 类型: 'png' | 'jpg'
   * 可选值: 'png' | 'jpg'
   * 默认值: 'png'
   */
  fileType: {
    type: String as PropType<SignatureFileType>,
    default: 'png'
  },

  /**
   * 导出图片的质量，0 ~ 1；PNG 忽略该值。
   * 类型: number
   * 可选值: 0 ~ 1
   * 默认值: 1
   */
  quality: {
    type: Number,
    default: 1
  },

  /**
   * 导出图片的缩放比例；结果中的宽高按“逻辑尺寸 × exportScale”上报。
   * 类型: number
   * 默认值: 1
   */
  exportScale: {
    type: Number,
    default: 1
  },

  /**
   * 是否禁用签名板；仅阻止新的笔迹，不影响 clear/revoke/restore/confirm。
   * 类型: boolean
   * 默认值: false
   */
  disabled: {
    type: Boolean,
    default: false
  },

  /**
   * 画布高度。
   * 类型: string | number
   * 默认值: 150px（旧版为 canvas 元素默认高度）
   */
  height: numericProp,

  /**
   * 画布宽度。
   * 类型: string | number
   * 默认值: 100%（旧版 CSS 宽度）
   */
  width: numericProp,

  /**
   * 画板背景色；未设置或透明色时画布保持透明。
   * 类型: string
   * 默认值: -
   */
  backgroundColor: String,

  /**
   * 是否阻止画布上的触摸继续冒泡/触发页面滚动；原生端能力有限，见模块说明。
   * 类型: boolean
   * 默认值: true
   */
  disableScroll: {
    type: Boolean,
    default: true
  },

  /**
   * 是否开启历史记录；关闭时默认操作区不渲染撤回/恢复按钮，但公开方法仍可调用（同旧版）。
   * 类型: boolean
   * 默认值: false
   */
  enableHistory: {
    type: Boolean,
    default: false
  },

  /**
   * 撤回和恢复的步长。
   * 类型: number
   * 默认值: 1
   */
  step: {
    type: Number,
    default: 1
  },

  /**
   * 撤销按钮文本。
   * 类型: string
   * 旧版声明但未消费，x 保留声明以对齐 props 表面，不新增行为。
   */
  undoText: String,

  /**
   * 恢复按钮文本。
   * 类型: string
   * 旧版声明但未消费，x 保留声明以对齐 props 表面，不新增行为。
   */
  redoText: String,

  /**
   * 是否开启笔锋模式；笔锋由书写速度模拟，不读取硬件压感。
   * 类型: boolean
   * 默认值: false
   */
  pressure: {
    type: Boolean,
    default: false
  },

  /**
   * 笔锋模式下的最大笔触宽度。
   * 类型: number
   * 默认值: 6
   */
  maxWidth: {
    type: Number,
    default: 6
  },

  /**
   * 笔锋模式下的最小笔触宽度。
   * 类型: number
   * 默认值: 2
   */
  minWidth: {
    type: Number,
    default: 2
  },

  /**
   * 最小速度阈值。
   * 类型: number
   * 默认值: 1.5
   */
  minSpeed: {
    type: Number,
    default: 1.5
  },

  /**
   * 画布被父级 CSS 旋转时的触点反变换参数（x 专属，旧版无此参数）。
   * 类型: SignatureTouchRotation
   * 默认值: undefined（等价 angle 0）
   */
  touchRotation: {
    type: Object as PropType<SignatureTouchRotation>,
    default: undefined
  }
}

/**
 * 签名结果；字段与旧版保持一致。
 */
export type SignatureResult = {
  /** 生成图片的临时路径；失败时为空字符串 */
  tempFilePath: string
  /** 是否成功生成图片 */
  success: boolean
  /** 生成图片的宽度（逻辑尺寸 × exportScale） */
  width: number
  /** 生成图片的高度（逻辑尺寸 × exportScale） */
  height: number
}

/**
 * 签名线条；每笔保存落笔当时的颜色/宽度/背景/笔锋参数。
 */
export interface Line {
  /** 线条轨迹点序列 */
  points: Point[]
  /** 线条颜色 */
  color: string
  /** 线条宽度 */
  width: number
  /** 线条背景色 */
  backgroundColor?: string
  /** 是否为压感笔迹 */
  isPressure?: boolean
}

/**
 * 签名点位坐标。
 */
export interface Point {
  /** X 轴坐标 */
  x: number
  /** Y 轴坐标 */
  y: number
  /** 时间戳 (ms) */
  t: number
  /** 移动速度 (px/ms) */
  speed?: number
  /** 与前一点距离 (px) */
  distance?: number
  /** 当前点线宽 */
  lineWidth?: number
  /** 贝塞尔控制点 lastX1 */
  lastX1?: number
  /** 贝塞尔控制点 lastY1 */
  lastY1?: number
  /** 贝塞尔控制点 lastX2 */
  lastX2?: number
  /** 贝塞尔控制点 lastY2 */
  lastY2?: number
  /** 是否为线条起点 */
  isFirstPoint?: boolean
}

/**
 * 签名组件暴露的方法；与旧版一致，`init` 仍为同步返回 void 的异步初始化入口。
 */
export type SignatureExpose = {
  /**
   * 初始化签名板
   * @param forceUpdate 是否强制重新获取节点尺寸并重绘，默认 false
   */
  init: (forceUpdate?: boolean) => void
  /**
   * 清空签名内容
   */
  clear: () => void
  /**
   * 确认签名，生成图片临时路径并触发 'confirm' 事件
   */
  confirm: () => void
  /**
   * 恢复一次撤销的操作
   */
  restore: () => void
  /**
   * 撤销一次签笔记录
   */
  revoke: () => void
}

/**
 * 签名组件 Props
 */
export type SignatureProps = ExtractPropTypes<typeof signatureProps>

/**
 * 签名组件实例
 */
export type SignatureInstance = ComponentPublicInstance<SignatureProps, SignatureExpose>

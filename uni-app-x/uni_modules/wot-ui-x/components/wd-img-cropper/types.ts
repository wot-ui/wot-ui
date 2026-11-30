import type { ComponentPublicInstance, ExtractPropTypes, PropType } from 'vue'
import { baseProps } from '../../common/props'

/** 导出图片格式；与旧版 `fileType` 的可选值一致（`jpeg` 等价于 `jpg`）。 */
export type ImgCropperFileType = 'png' | 'jpg' | 'jpeg'

/** 数字或带单位字符串；旧版 `imgWidth/imgHeight` 允许 `300`、`300px`、`30%`。 */
const numericProp = [Number, String]

/**
 * 图片加载错误：旧版 imgloaderror 有两种来源。
 * - `uni.getImageInfo` 失败时回传 `{ src }`；
 * - `image` 元素 error 时原样回传平台事件。
 */
export type ImgCropperLoadError = unknown

/** 裁剪成功的返回；字段与旧版 confirm payload 完全一致。 */
export interface ImgCropperResult {
  /** 生成图片的临时路径或 Web data URL（旧版 H5 的 tempFilePath 即为 base64） */
  tempFilePath: string
  /** 生成图片的实际像素宽度 */
  width: number
  /** 生成图片的实际像素高度 */
  height: number
}

/** 导出失败阶段（x 专属 error 事件，旧版没有失败事件）。 */
export type ImgCropperErrorStage = 'load' | 'export'

/** 导出/加载失败的明确原因；不返回假成功。 */
export interface ImgCropperErrorPayload {
  stage: ImgCropperErrorStage
  code: string
  message: string
  /** 加载失败时回传图片来源 */
  src?: string
}

export const imgCropperProps = {
  ...baseProps,

  /**
   * 打开图片裁剪组件。
   * 类型: boolean
   * 默认值: false
   */
  modelValue: { type: Boolean, default: false },

  /**
   * 取消按钮文案。
   * 类型: string
   * 默认值: 内置中文 '取消'
   */
  cancelButtonText: String,

  /**
   * 确认按钮文案。
   * 类型: string
   * 默认值: 内置中文 '完成'
   */
  confirmButtonText: String,

  /**
   * 是否禁用旋转功能；禁用时隐藏旋转按钮且 setRotate 不生效。
   * 类型: boolean
   * 默认值: false
   */
  disabledRotate: { type: Boolean, default: false },

  /**
   * 导出文件类型；`jpeg` 按 `jpg` 处理。
   * 类型: 'png' | 'jpg' | 'jpeg'
   * 默认值: 'png'
   */
  fileType: { type: String as PropType<ImgCropperFileType>, default: 'png' },

  /**
   * 导出图片质量，范围 (0, 1]；PNG 忽略，越界值按平台说明当作 1。
   * 类型: number
   * 默认值: 1
   */
  quality: { type: Number, default: 1 },

  /**
   * 导出图片的缩放倍数；导出像素 = 裁剪框逻辑尺寸 × exportScale。
   * 类型: number
   * 默认值: 2
   */
  exportScale: { type: Number, default: 2 },

  /**
   * 图片源路径。
   * 类型: string
   * 默认值: ''
   */
  imgSrc: { type: String, default: '' },

  /**
   * 图片初始宽度；支持 number（px）、`300`、`300px`、`30%`。
   * 类型: string | number
   * 默认值: ''
   */
  imgWidth: { type: numericProp, default: '' },

  /**
   * 图片初始高度；支持 number（px）、`300`、`300px`、`30%`。
   * 类型: string | number
   * 默认值: ''
   */
  imgHeight: { type: numericProp, default: '' },

  /**
   * 图片最大缩放倍数；非法值视为不设上限，实际下限仍为保证覆盖裁剪框。
   * 类型: number
   * 默认值: 3
   */
  maxScale: { type: Number, default: 3 },

  /**
   * 裁剪框宽高比，格式 `width:height`。
   * 类型: string
   * 默认值: '1:1'
   */
  aspectRatio: { type: String, default: '1:1' }
}

export type ImgCropperProps = ExtractPropTypes<typeof imgCropperProps>

export type ImgCropperExpose = {
  /**
   * 切换图片过渡动画效果
   * @param animation 是否启用动画，或包含 value 的 ref 对象
   */
  revertIsAnimation: (animation: boolean | { value: boolean }) => void
  /**
   * 重置图片的缩放、角度与位置到初始状态
   */
  resetImg: () => void
  /**
   * 旋转图片
   * @param angle 旋转角度；非 90 倍数按最接近的 90 度取整（旧版 watch 语义）
   */
  setRotate: (angle: number) => void
}

export type ImgCropperInstance = ComponentPublicInstance<ImgCropperProps, ImgCropperExpose>

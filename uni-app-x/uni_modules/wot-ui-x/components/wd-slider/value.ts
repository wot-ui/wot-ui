/**
 * Slider 的纯值逻辑：边界解析、范围排序、步长对齐与刻度定位。
 * 不访问 DOM、uni API 或 Vue 内部字段，供组件与测试共用。
 */
import type { SliderMarks, SliderValue } from './types'

/** 配置级诊断码；组件只对每个码输出一次 console.warn。 */
export type SliderDiagnostic = 'min-not-finite' | 'max-not-finite' | 'step-invalid' | 'max-less-than-min'

export interface SliderConfigInput {
  min: number
  max: number
  step: number
  range: boolean
}

export interface SliderConfig {
  /** 是否为双向范围模式 */
  range: boolean
  /** 规范化后的最小值，始终有限 */
  min: number
  /** 规范化后的最大值，始终有限 */
  max: number
  /** 规范化后的步长，始终有限且大于 0 */
  step: number
  /** max - min；max < min 时为 0 */
  scope: number
  /** max < min 时为 true；组件据此禁用交互并把结果固定为 min */
  disabled: boolean
  diagnostics: SliderDiagnostic[]
}

export interface SliderScaleItem {
  value: number
  label: string
  /** 相对轨道的百分比位置；scope 为 0 时统一为 0 */
  position: number
  key: string
}

export function isSliderNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** 收敛 10 位小数，消除 0.1 + 0.2 一类的浮点尾巴。 */
export function roundSliderNumber(value: number): number {
  if (!Number.isFinite(value)) return 0
  const rounded = parseFloat(value.toFixed(10))
  return Object.is(rounded, -0) ? 0 : rounded
}

export function clampSliderValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * 规范化边界与步长：
 * - 非有限 min/max 分别回退 0/100；
 * - step 非有限或 <= 0 回退 1；
 * - max < min 时把 max 收到 min、禁用交互并保留诊断；
 * - max == min 不禁用，但 scope 为 0，结果固定 min。
 */
export function resolveSliderConfig(input: SliderConfigInput): SliderConfig {
  const diagnostics: SliderDiagnostic[] = []

  let min = input.min
  if (!isSliderNumber(min)) {
    diagnostics.push('min-not-finite')
    min = 0
  }

  let max = input.max
  if (!isSliderNumber(max)) {
    diagnostics.push('max-not-finite')
    max = 100
  }

  let step = input.step
  if (!isSliderNumber(step) || step <= 0) {
    diagnostics.push('step-invalid')
    step = 1
  }

  let disabled = false
  if (max < min) {
    diagnostics.push('max-less-than-min')
    max = min
    disabled = true
  }

  return { min, max, step, range: input.range, scope: max - min, disabled, diagnostics }
}

/**
 * 把值对齐到 `min + round((value - min) / step) * step`。
 * 对齐后必须再 clamp 一次：旧实现只对齐不回收，`min=5/max=100/step=10` 会得到 105。
 */
export function alignSliderValue(value: number, config: SliderConfig): number {
  if (!isSliderNumber(value)) return config.min
  const clamped = clampSliderValue(value, config.min, config.max)
  const steps = Math.round((clamped - config.min) / config.step)
  const aligned = roundSliderNumber(config.min + steps * config.step)
  return roundSliderNumber(clampSliderValue(aligned, config.min, config.max))
}

/**
 * 规范化范围值：只取前两项，逐项 clamp 后排序。
 * 非数组、长度不足 2、任一项非有限值时回退 [min, max]。
 */
export function normalizeSliderRange(value: unknown, config: SliderConfig): [number, number] {
  if (!Array.isArray(value) || value.length < 2 || !isSliderNumber(value[0]) || !isSliderNumber(value[1])) {
    return [config.min, config.max]
  }
  let left = clampSliderValue(value[0], config.min, config.max)
  let right = clampSliderValue(value[1], config.min, config.max)
  if (left > right) [left, right] = [right, left]
  return [left, right]
}

/**
 * 规范化外部传入的 modelValue：
 * - range 模式：非数组回退 [min, max]，数组按 normalizeSliderRange 处理；
 * - 单值模式：数字 clamp；数组取首项；其余回退 min。
 */
export function normalizeSliderValue(value: unknown, config: SliderConfig): SliderValue {
  if (config.range) return normalizeSliderRange(value, config)
  if (isSliderNumber(value)) return clampSliderValue(value, config.min, config.max)
  if (Array.isArray(value) && isSliderNumber(value[0])) return clampSliderValue(value[0], config.min, config.max)
  return config.min
}

/**
 * 用户交互后的值：规范化、对齐步长；范围两端对齐后仍保证 left <= right。
 * 外部 modelValue 不自动对齐，只有拖动/点击/边界变更时才走这里。
 */
export function updateSliderValue(value: unknown, config: SliderConfig): SliderValue {
  if (config.range) {
    const [left, right] = normalizeSliderRange(value, config)
    let alignedLeft = alignSliderValue(left, config)
    let alignedRight = alignSliderValue(right, config)
    if (alignedLeft > alignedRight) [alignedLeft, alignedRight] = [alignedRight, alignedLeft]
    return [alignedLeft, alignedRight]
  }
  return alignSliderValue(normalizeSliderValue(value, config) as number, config)
}

/**
 * 轨道坐标转值；尺寸缺失、非有限或 <= 0 时返回 null，调用方不得做除法或伪造拖动。
 * scope 为 0 时不做除法，直接返回固定 min。
 */
export function positionToSliderValue(position: number, trackSize: number, config: SliderConfig): number | null {
  if (!isSliderNumber(position) || !isSliderNumber(trackSize) || trackSize <= 0) return null
  if (config.scope <= 0) return config.min
  return alignSliderValue(config.min + (position / trackSize) * config.scope, config)
}

/** 数组按元素比较，其余按严格相等；用于避免重复 emit 与循环回写。 */
export function isSameSliderValue(left: SliderValue, right: SliderValue): boolean {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => value === right[index])
  }
  return left === right
}

/** 事件载荷使用副本，避免调用方修改组件内部数组。 */
export function cloneSliderValue(value: SliderValue): SliderValue {
  return Array.isArray(value) ? [...value] : value
}

/**
 * 刻度列表：数组标记同时显示数字文案，对象标记使用对象值作为文案。
 * 非有限标记值直接跳过，不生成 NaN% 定位。
 */
export function resolveSliderScales(marks: SliderMarks | null | undefined, config: SliderConfig): SliderScaleItem[] {
  if (marks === undefined || marks === null) return []

  const entries: Array<{ value: number; label: string }> = []
  if (Array.isArray(marks)) {
    for (const value of marks) {
      if (!isSliderNumber(value)) continue
      entries.push({ value, label: String(value) })
    }
  } else if (typeof marks === 'object') {
    const labels = marks as Record<string, string>
    for (const key of Object.keys(labels)) {
      const value = Number(key)
      if (!isSliderNumber(value)) continue
      entries.push({ value, label: String(labels[key] ?? '') })
    }
  }

  return entries.map((entry, index) => ({
    value: entry.value,
    label: entry.label,
    position: config.scope <= 0 ? 0 : ((entry.value - config.min) / config.scope) * 100,
    key: `${entry.value}-${index}`
  }))
}

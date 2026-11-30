import type { SwitchLoadingProps } from './types'

/** 旧版强制加载指示器为 spinner，避免继承 Loading 默认的 circular。 */
const SWITCH_LOADING_TYPE = 'spinner'

/** 旧版通过 deep 类给加载指示器加的内部类；仍与调用者的 customSpinnerClass 合并。 */
const SWITCH_ACTION_LOADING_CLASS = 'wd-switch__action-loading'

/**
 * 只转发 x Loading 真实声明过的字段。
 * 旧 Loading 的 `inheritColor` 等字段在 x 尚未迁移，这里既不声明也不透传，
 * 避免出现"传了但实际无效"的兼容假象；x Loading 后续新增字段时同步维护此清单。
 */
export const SWITCH_LOADING_PROP_KEYS = ['customClass', 'customStyle', 'customSpinnerClass', 'type', 'color', 'size', 'direction', 'text'] as const

function isDefined(value: unknown): boolean {
  return value !== undefined && value !== null
}

/**
 * 生成交给 wd-loading 的属性对象：
 * - 不修改调用者传入的对象，只读取已知字段并新建结果对象；
 * - 过滤 undefined，保留显式 false / 0 / 空串；
 * - 默认 type 为 spinner，size 由开关尺寸显式传入，不依赖 deep 修改 font-size；
 * - 调用者的 customSpinnerClass 与内部类合并。
 */
export function resolveSwitchLoadingProps(source: SwitchLoadingProps | undefined, defaultSize: string): Record<string, unknown> {
  const overrides: Record<string, unknown> = {}
  if (source && typeof source === 'object') {
    for (const key of SWITCH_LOADING_PROP_KEYS) {
      const value = (source as Record<string, unknown>)[key]
      if (value !== undefined) overrides[key] = value
    }
  }
  const customSpinnerClass = [isDefined(overrides.customSpinnerClass) ? overrides.customSpinnerClass : '', SWITCH_ACTION_LOADING_CLASS]
    .filter(Boolean)
    .join(' ')
  return {
    ...overrides,
    customSpinnerClass,
    type: isDefined(overrides.type) ? overrides.type : SWITCH_LOADING_TYPE,
    size: isDefined(overrides.size) ? overrides.size : defaultSize
  }
}

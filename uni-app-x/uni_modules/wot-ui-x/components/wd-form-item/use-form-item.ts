import { computed, inject, type ComputedRef } from 'vue'
import { formItemDisabledKey, formItemValidateKey } from './types'
import type { FormValidateEvent } from '../wd-form/types'

/**
 * FormItem 向内部控件暴露的校验句柄（内部 helper，供已有表单控件接入）。
 *
 * - `prop` 为当前字段路径的响应式引用，取值为 setup 之后的最新能源；
 * - `shouldTrigger(event)` 只回答“当前触发时机是否包含该事件”，显式 validate() 不受它限制；
 * - `validateByTrigger(event)` 在无 prop/未命中触发时机时安全无操作，永不抛出；
 * - `validateOnBlur()` 是真实 blur 事件的接入点。
 */
export type FormItemValidateHandle = {
  prop: ComputedRef<string | undefined>
  shouldTrigger: (event: FormValidateEvent) => boolean
  validateByTrigger: (event: FormValidateEvent) => Promise<void>
  validateOnBlur: () => Promise<void>
}

const EMPTY_PROP = computed(() => undefined)

/** 没有 FormItem 上下文时返回安全的空句柄，独立使用的控件行为不变。 */
export function useFormItemValidate(): FormItemValidateHandle {
  const context = inject(formItemValidateKey, null)
  if (!context) {
    return {
      prop: EMPTY_PROP,
      shouldTrigger: () => false,
      validateByTrigger: async () => {},
      validateOnBlur: async () => {}
    }
  }
  return {
    prop: context.prop,
    shouldTrigger: context.shouldTrigger,
    validateByTrigger: context.validateByTrigger,
    validateOnBlur: () => context.validateByTrigger('blur')
  }
}

/**
 * 当前是否处于 FormItem 上下文。
 *
 * Input/Textarea 的旧实现是 `isDef(props.compact) ? compact : isDef(formItemValidate)`，
 * 即“未显式传 compact 且存在 FormItem 时自动 compact”。x 的 compact 目前默认 false，
 * 无法区分未传与 false；接入时需要把默认值改为 undefined，再用本函数补足回退。
 */
export function useInFormItem(): boolean {
  return inject(formItemValidateKey, null) !== null
}

/**
 * FormItem 的禁用引用（内部 helper）；没有 FormItem 时返回 null，
 * 控件应先看自身 disabled，再沿用 useFormDisabled 的统一优先级。
 */
export function useFormItemDisabled(): ComputedRef<boolean | undefined> | null {
  const context = inject(formItemDisabledKey, null)
  return context ? context.disabled : null
}

import { computed, inject, type ComputedRef } from 'vue'
import { formKey, isDefined } from './types'
import { formItemDisabledKey } from '../wd-form-item/types'

/**
 * 表单禁用继承（内部 helper，供已有表单控件接入）。
 *
 * 优先级与旧 `useFormDisabled` 完全一致：
 * 1. 控件自身 disabled 为真优先；
 * 2. 其次已定义的 FormItem.disabled（false 可覆盖 Form.disabled=true）；
 * 3. 最后 Form.disabled。
 * 控件自身传 false 不等于解除父级禁用，只表示“自身没有额外禁用”。
 *
 * 只读取公开注入的上下文，不访问实例、VNode 或全局状态；没有 Form/FormItem 时返回 false。
 * 注意：Radio/Checkbox 等已有 Group 的 min/max/readonly/批量逻辑仍需各自保留，
 * 不能把这里的结果机械替代原有分支。
 */
export function useFormDisabled(props: { disabled?: boolean | null }): ComputedRef<boolean> {
  const form = inject(formKey, null)
  const formItem = inject(formItemDisabledKey, null)

  return computed(() => {
    if (props.disabled) return true
    if (formItem && isDefined(formItem.disabled.value)) return formItem.disabled.value
    return Boolean(form?.value.props.disabled)
  })
}

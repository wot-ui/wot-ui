import { defineComponent, h, type PropType } from 'vue'
import { useFormDisabled } from '../../uni_modules/wot-ui-x/components/wd-form/use-form-disabled'
import { useFormItemValidate, useInFormItem } from '../../uni_modules/wot-ui-x/components/wd-form-item/use-form-item'

/**
 * 测试探针：不是九类真实控件，也不代表正式接线。
 *
 * 只消费 Form / FormItem 公开的 helper：
 * - `useFormDisabled(props)` 证明禁用优先级；
 * - `useFormItemValidate()` 证明 prop 响应式、trigger 命中与 blur 入口可被真实事件调用。
 *
 * 真实 Input/Textarea/InputNumber 等接线由 Codex 完成，探针通过不等于控件已继承。
 */
export const FormProbeControl = defineComponent({
  name: 'form-probe-control',
  props: {
    /** 语义同真实控件：undefined 表示未传；false 不得解除父 Form 禁用。 */
    disabled: { type: Boolean, default: undefined as boolean | undefined },
    /** 仅为对齐真实控件的取值 prop，探针不渲染它。 */
    modelValue: { type: String, default: '' }
  },
  setup(props) {
    const effectiveDisabled = useFormDisabled(props as { disabled?: boolean | null })
    const validate = useFormItemValidate()

    function blur() {
      void validate.validateOnBlur()
    }

    return () =>
      h(
        'div',
        {
          class: ['probe-control', effectiveDisabled.value ? 'is-disabled' : ''].filter(Boolean).join(' '),
          'data-disabled': String(effectiveDisabled.value),
          'data-prop': validate.prop.value ?? '',
          'data-change': String(validate.shouldTrigger('change')),
          'data-blur': String(validate.shouldTrigger('blur')),
          'data-submit': String(validate.shouldTrigger('submit'))
        },
        [h('button', { class: 'probe-blur', type: 'button', onClick: blur }, 'blur')]
      )
  }
})

/** 普通包装组件：验证注入可以穿过一层组件边界，且仍连最近的 Form/FormItem。 */
export const FormProbeWrapper = defineComponent({
  name: 'form-probe-wrapper',
  setup() {
    return () => h('div', { class: 'probe-wrapper' }, [h(FormProbeControl, { class: 'probe-wrapped' })])
  }
})

/** 自动 compact 探针：证明控件可以区分“处于 FormItem 内”与独立使用。 */
export const FormProbeCompact = defineComponent({
  name: 'form-probe-compact',
  setup() {
    const inFormItem = useInFormItem()
    return () => h('div', { class: 'probe-compact', 'data-in-form-item': String(inFormItem) })
  }
})

/** 独立使用（无 Form/FormItem）的探针，用于确认空上下文安全。 */
export const StandaloneProbe = defineComponent({
  name: 'standalone-probe',
  setup() {
    const validate = useFormItemValidate()
    return () =>
      h('div', {
        class: 'standalone-probe',
        'data-prop': String(validate.prop.value),
        'data-change': String(validate.shouldTrigger('change')),
        'data-blur': String(validate.shouldTrigger('blur'))
      })
  }
})

/** 便于测试直接引用的探针组件集合。 */
export const probeComponents = {
  FormProbeControl,
  FormProbeWrapper,
  FormProbeCompact,
  StandaloneProbe
}

export type ProbeComponents = typeof probeComponents
export type ProbeControlProps = {
  disabled?: boolean
  modelValue?: string
}
export type ProbeHostProps = {
  components: ProbeComponents
  props?: PropType<ProbeControlProps>
}

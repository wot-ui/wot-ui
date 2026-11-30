import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import FormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import { useFormItemDisabled, useFormItemValidate } from '../uni_modules/wot-ui-x/components/wd-form-item/use-form-item'

enableAutoUnmount(afterEach)

const Consumer = defineComponent({
  setup() {
    const disabled = useFormItemDisabled()
    const validation = useFormItemValidate()
    return () =>
      h(
        'button',
        {
          'data-disabled': disabled === null ? 'no-context' : String(disabled.value),
          onClick: async () => {
            await validation.validateByTrigger('change')
            await validation.validateOnBlur()
          }
        },
        'validate'
      )
  }
})

describe('FormItem 控件上下文', () => {
  it('独立控件可安全请求 change/blur 校验，不创建禁用上下文', async () => {
    const wrapper = mount(Consumer)
    expect(wrapper.attributes('data-disabled')).toBe('no-context')
    await expect(wrapper.trigger('click')).resolves.toBeUndefined()
  })

  it('最近 FormItem 的禁用引用随 props 更新，内层显式 false 不受外层引用覆盖', async () => {
    const wrapper = mount(FormItem, {
      props: { disabled: true },
      slots: { default: () => [h(Consumer), h(FormItem, { disabled: false }, { default: () => h(Consumer) })] }
    })
    const values = () => wrapper.findAll('button').map((button) => button.attributes('data-disabled'))
    expect(values()).toEqual(['true', 'false'])
    await wrapper.setProps({ disabled: undefined })
    await nextTick()
    expect(values()).toEqual(['undefined', 'false'])
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import Form from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import Item from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import Input from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import Textarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'
import InputNumber from '../uni_modules/wot-ui-x/components/wd-input-number/wd-input-number.vue'
import Switch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import Rate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import Slider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'
import Checkbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import CheckboxGroup from '../uni_modules/wot-ui-x/components/wd-checkbox-group/wd-checkbox-group.vue'
import Radio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import RadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import Upload from '../uni_modules/wot-ui-x/components/wd-upload/wd-upload.vue'
import Toast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import { useToast } from '../uni_modules/wot-ui-x/components/wd-toast'
import type { FormExpose, FormSchemaIssue } from '../uni_modules/wot-ui-x/components/wd-form/types'

vi.mock('@dcloudio/uni-app', () => ({ onHide: () => {}, onShow: () => {} }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
async function settle() {
  for (let i = 0; i < 8; i++) await nextTick()
}
const controls = [Input, Textarea, InputNumber, Switch, Rate, Slider, Checkbox, Radio, Upload]
function host(component: any, controlProps: any = {}, itemProps: any = {}, formProps: any = {}) {
  const disabled = ref(true)
  const controlRef = ref<any>()
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          Form,
          { model: { value: '' }, disabled: disabled.value, ...formProps },
          {
            default: () =>
              h(
                Item,
                { prop: 'value', ...itemProps },
                {
                  default: () =>
                    h(component, {
                      ref: controlRef,
                      ...(component === Upload
                        ? {}
                        : {
                            modelValue:
                              component === Switch ? false : component === InputNumber || component === Slider || component === Rate ? 1 : ''
                          }),
                      ...controlProps
                    })
                }
              )
          }
        )
    })
  )
  return { wrapper, disabled, controlRef, control: wrapper.findComponent(component) }
}

describe('Form 真实九控件接线', () => {
  it.each(controls.map((component) => [component.name, component]))(
    '%s 自身 false 不解除 Form；Item false 可覆盖，自身 true 优先',
    async (_, component) => {
      const a = host(component, { disabled: false })
      await settle()
      const native = a.control.find('input,textarea')
      if (native.exists()) expect(native.attributes('disabled')).toBeDefined()
      else expect(a.control.html()).toMatch(/(?:is-disabled|evoke--disabled)/)
      a.disabled.value = false
      await settle()
      if (native.exists()) expect(native.attributes('disabled')).toBeUndefined()
      const b = host(component, { disabled: false }, { disabled: false })
      await settle()
      expect(
        b.control.find('input,textarea').exists()
          ? b.control.find('input,textarea').attributes('disabled')
          : /(?:is-disabled|evoke--disabled)/.test(b.control.html())
      ).toBeFalsy()
      const c = host(component, { disabled: true }, { disabled: false })
      await settle()
      expect(c.control.html()).toMatch(/(?:disabled|evoke--disabled)/)
    }
  )

  it.each([Input, Textarea])('%s 自动 compact 与显式 false', async (component) => {
    const a = host(component, {}, {}, { disabled: false })
    expect(a.control.attributes('style')).toContain('padding: 0px')
    const b = host(component, { compact: false }, {}, { disabled: false })
    expect(b.control.attributes('style')).not.toContain('padding: 0px')
    const solo = mount(component)
    expect(solo.attributes('style')).not.toContain('padding: 0px')
  })

  it.each([Input, Textarea, InputNumber])('%s 真实 blur 事件先发出，然后只校验一次', async (component) => {
    vi.useFakeTimers()
    const order: string[] = []
    const schema = {
      validate: vi.fn(() => {
        order.push('validate')
        return [{ path: ['value'], message: '必填' }]
      })
    }
    const a = host(component, { onBlur: () => order.push('blur') }, {}, { disabled: false, schema, validateTrigger: 'blur' })
    await settle()
    a.control.find('input,textarea').element.dispatchEvent(new CustomEvent('blur', { detail: { value: '', cursor: 0 } }))
    await vi.advanceTimersByTimeAsync(160)
    await settle()
    expect(order).toEqual(['blur', 'validate'])
    expect(a.wrapper.find('.wd-form-item__error-text').text()).toBe('必填')
  })

  it.each([
    [Checkbox, CheckboxGroup, { name: 1 }, []],
    [Radio, RadioGroup, { value: 1 }, 2]
  ])('Group 与 Item 的覆盖不混淆', async (component: any, group: any, option: any, model: any) => {
    const own = ref<boolean | undefined>()
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            Form,
            { model: {}, disabled: true },
            {
              default: () =>
                h(
                  Item,
                  { disabled: false },
                  {
                    default: () =>
                      h(group, { modelValue: model, disabled: true }, { default: () => h(component, { ...option, disabled: own.value }) })
                  }
                )
            }
          )
      })
    )
    const child = wrapper.findComponent(component)
    await child.trigger('click')
    expect(wrapper.findComponent(group).emitted('update:modelValue')).toBeUndefined()
    own.value = false
    await settle()
    await child.trigger('click')
    expect(wrapper.findComponent(group).emitted('update:modelValue')).toHaveLength(1)
  })

  it('嵌套 Form 截断外层 Item 的 disabled/blur/compact 上下文', async () => {
    const validate = vi.fn(() => [])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            Form,
            { model: {}, disabled: true, validateTrigger: 'blur', schema: { validate } },
            { default: () => h(Item, { prop: 'outer' }, { default: () => h(Form, { model: {}, disabled: false }, { default: () => h(Input) }) }) }
          )
      })
    )
    const input = wrapper.findComponent(Input)
    expect(input.find('input').attributes('disabled')).toBeUndefined()
    expect(input.attributes('style')).not.toContain('padding: 0px')
    vi.useFakeTimers()
    await input.find('input').trigger('blur')
    await vi.advanceTimersByTimeAsync(160)
    expect(validate).not.toHaveBeenCalled()
  })

  it('Switch 禁用再恢复仍作废旧 beforeChange', async () => {
    let resolve!: (value: boolean) => void
    const a = host(Switch, {
      beforeChange: () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    })
    a.disabled.value = false
    await settle()
    await a.control.trigger('click')
    a.disabled.value = true
    await settle()
    a.disabled.value = false
    await settle()
    resolve(true)
    await settle()
    expect(a.control.emitted('update:modelValue')).toBeUndefined()
  })

  it('InputNumber 禁用作废待决步进并停止长按', async () => {
    let resolve!: (value: boolean) => void
    const a = host(InputNumber, {
      beforeChange: () =>
        new Promise<boolean>((done) => {
          resolve = done
        })
    })
    a.disabled.value = false
    await settle()
    await a.control.find('.wd-input-number__add').trigger('click')
    a.disabled.value = true
    await settle()
    resolve(true)
    await settle()
    expect(a.control.emitted('change')).toBeUndefined()
  })

  it('禁用 Upload 阻止选择/删除/重试，但已启动上传仍返回 success', async () => {
    let uploadOptions: any
    const choose = vi.fn()
    vi.stubGlobal('uni', { chooseImage: choose, chooseMedia: choose, chooseFile: choose })
    const a = host(Upload, {
      fileList: [{ uid: 'file', url: 'a.jpg', status: 'pending' }],
      uploadMethod: (_: any, __: any, options: any) => {
        uploadOptions = options
        return { abort: vi.fn() }
      }
    })
    await a.control.find('.wd-upload__evoke').trigger('click')
    await settle()
    expect(choose).not.toHaveBeenCalled()
    a.disabled.value = false
    await settle()
    a.controlRef.value.submit()
    await settle()
    expect(uploadOptions).toBeDefined()
    a.disabled.value = true
    await settle()
    uploadOptions.onSuccess({ data: 'ok', statusCode: 200 })
    await settle()
    expect(a.control.emitted('success')).toHaveLength(1)
    expect(a.control.find('.wd-upload__close').exists()).toBe(false)
  })
})

describe('Form 并发与隔离修复', () => {
  function pendingHost() {
    const calls: Array<(issues: FormSchemaIssue[]) => void> = []
    const field = ref('a')
    const visible = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            Form,
            { model: {}, schema: { validate: () => new Promise<FormSchemaIssue[]>((resolve) => calls.push(resolve)) } },
            { default: () => [visible.value ? h(Item, { prop: field.value }) : null, h(Item, { prop: 'b' })] }
          )
      })
    )
    return { wrapper, calls, field, visible, form: wrapper.findComponent(Form).vm as unknown as FormExpose }
  }
  it('后发成功即使此前没有错误 key，也阻止早发错误回写', async () => {
    const a = pendingHost()
    await settle()
    const old = a.form.validate('a')
    const latest = a.form.validate('a')
    a.calls[1]([])
    await latest
    a.calls[0]([{ path: ['a'], message: '旧错误' }])
    await old
    await settle()
    expect(a.wrapper.find('.wd-form-item__error-text').exists()).toBe(false)
  })
  it('旧结果在较新请求仍 pending 时也不能显示；不同字段互不取消', async () => {
    const a = pendingHost()
    await settle()
    const old = a.form.validate('a')
    const latest = a.form.validate('a')
    const other = a.form.validate('b')
    a.calls[0]([{ path: ['a'], message: '旧错误' }])
    await old
    await settle()
    expect(a.wrapper.find('.wd-form-item__error-text').exists()).toBe(false)
    a.calls[2]([{ path: ['b'], message: 'B' }])
    await other
    a.calls[1]([{ path: ['a'], message: 'A' }])
    await latest
    await settle()
    expect(a.wrapper.findAll('.wd-form-item__error-text').map((n) => n.text())).toEqual(['A', 'B'])
  })
  it('prop 改出再改回或卸载重建，同名新项不接收旧结果', async () => {
    for (const change of ['prop', 'unmount']) {
      const a = pendingHost()
      await settle()
      const request = a.form.validate()
      if (change === 'prop') {
        a.field.value = 'other'
        await settle()
        a.field.value = 'a'
      } else {
        a.visible.value = false
        await settle()
        a.visible.value = true
      }
      await settle()
      a.calls[0]([
        { path: ['a'], message: '旧A' },
        { path: ['b'], message: 'B' }
      ])
      await request
      await settle()
      expect(a.wrapper.findAll('.wd-form-item__error-text').map((n) => n.text())).toEqual(['B'])
    }
  })
  it('共享页面 Toast 通道下每个 Form 的 selector 独立', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          useToast()
          return () =>
            h('div', [
              h(
                Form,
                { model: {}, errorType: 'toast', schema: { validate: () => [{ path: ['a'], message: 'A' }] } },
                { default: () => h(Item, { prop: 'a' }) }
              ),
              h(Form, { model: {}, errorType: 'toast' }, { default: () => h(Item, { prop: 'b' }) })
            ])
        }
      })
    )
    await settle()
    expect(new Set(wrapper.findAllComponents(Toast).map((t) => t.props('selector'))).size).toBe(2)
    await (wrapper.findAllComponents(Form)[0].vm as unknown as FormExpose).validate()
    await settle()
    expect(wrapper.findAllComponents(Toast)[1].find('.wd-toast__msg').exists()).toBe(false)
  })
})

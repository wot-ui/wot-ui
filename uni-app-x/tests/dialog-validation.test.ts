import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'
import { resolvePromptInputValue, testInputPattern, validatePromptOptions } from '../uni_modules/wot-ui-x/components/wd-dialog/dialog-options'
import { useDialog, type Dialog, type DialogResult } from '../uni_modules/wot-ui-x/components/wd-dialog'
import { DIALOG_DEFAULT_OPTIONS } from '../uni_modules/wot-ui-x/components/wd-dialog/dialog-options'

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const pageGlobal = { components: { 'scroll-view': scrollViewStub } }

function outcome(promise: Promise<DialogResult>) {
  return promise.then(
    (value) => ({ status: 'resolved' as const, value }),
    (reason) => ({ status: 'rejected' as const, value: reason })
  )
}

async function flush(times = 6) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountHarness() {
  let api!: Dialog
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useDialog()
        return () => h(WdDialog)
      }
    }),
    { global: pageGlobal }
  )
  return { wrapper, api }
}

async function clickConfirm(wrapper: ReturnType<typeof mountHarness>['wrapper']) {
  await wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__native').trigger('click')
}

async function typeInput(wrapper: ReturnType<typeof mountHarness>['wrapper'], value: string) {
  await wrapper.get('input').trigger('input', { detail: { value } })
}

function baseOptions() {
  return { ...DIALOG_DEFAULT_OPTIONS }
}

describe('Dialog prompt 初值与校验（旧契约对照）', () => {
  it('初值优先级 inputValue > textareaProps.modelValue > inputProps.modelValue，显式 0/空串有效', () => {
    expect(
      resolvePromptInputValue({ ...baseOptions(), inputValue: 0, inputProps: { modelValue: 'input' }, textareaProps: { modelValue: 'area' } })
    ).toBe(0)
    expect(resolvePromptInputValue({ ...baseOptions(), inputValue: '', inputProps: { modelValue: 'input' } })).toBe('')
    expect(resolvePromptInputValue({ ...baseOptions(), textareaProps: { modelValue: 3 }, inputProps: { modelValue: 'input' } })).toBe(3)
    expect(resolvePromptInputValue({ ...baseOptions(), inputProps: { modelValue: 'input' } })).toBe('input')
    expect(resolvePromptInputValue({ ...baseOptions(), textareaProps: {} })).toBe('')
    expect(resolvePromptInputValue(baseOptions())).toBe('')
  })

  it('全局/粘连正则重复校验稳定，且不修改调用方 lastIndex', () => {
    const globalPattern = /a/g
    globalPattern.lastIndex = 2
    expect(testInputPattern(globalPattern, 'a')).toBe(true)
    expect(testInputPattern(globalPattern, 'a')).toBe(true)
    expect(globalPattern.lastIndex).toBe(2)

    const stickyPattern = /a/y
    stickyPattern.lastIndex = 1
    expect(testInputPattern(stickyPattern, 'ba')).toBe(false)
    expect(testInputPattern(stickyPattern, 'ba')).toBe(false)
    expect(stickyPattern.lastIndex).toBe(1)
  })

  it('字符串 validator 结果按旧 truthy 语义通过，空值/0/false 失败', () => {
    expect(validatePromptOptions({ ...baseOptions(), inputValidate: () => '错误信息' }, 'x')).toBe(true)
    expect(validatePromptOptions({ ...baseOptions(), inputValidate: () => '' }, 'x')).toBe(false)
    // @ts-expect-error 故意提供公开类型之外的返回值，验证运行时校验。
    expect(validatePromptOptions({ ...baseOptions(), inputValidate: () => 0 }, 'x')).toBe(false)
    expect(validatePromptOptions({ ...baseOptions(), inputValidate: () => false }, 'x')).toBe(false)
    // @ts-expect-error 故意提供公开类型之外的返回值，验证运行时校验。
    expect(validatePromptOptions({ ...baseOptions(), inputValidate: () => undefined }, 'x')).toBe(false)
    expect(validatePromptOptions(baseOptions(), 'x')).toBe(true)
  })

  it('正则失败时不再调用函数校验', () => {
    const validate = vi.fn(() => true)
    expect(validatePromptOptions({ ...baseOptions(), inputPattern: /^\d+$/, inputValidate: validate }, 'abc')).toBe(false)
    expect(validate).not.toHaveBeenCalled()
  })

  it('prompt 校验失败不调用 beforeConfirm、显示错误；修正后可确认', async () => {
    const beforeConfirm = vi.fn(() => true)
    const { wrapper, api } = mountHarness()
    const pending = outcome(
      api.prompt({
        title: '至少 5 位',
        inputPattern: /.{5,}/,
        inputError: '输入内容不能少于5个字符',
        beforeConfirm
      })
    )
    await flush()
    await clickConfirm(wrapper)
    await flush()
    expect(wrapper.get('.wd-dialog__input-error-text').text()).toBe('输入内容不能少于5个字符')
    expect(beforeConfirm).not.toHaveBeenCalled()
    let settled = false
    pending.then(() => (settled = true))
    await flush()
    expect(settled).toBe(false)

    await typeInput(wrapper, 'abcde')
    await clickConfirm(wrapper)
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: 'abcde' } })
    expect(beforeConfirm).toHaveBeenCalledTimes(1)
    expect(beforeConfirm).toHaveBeenCalledWith('abcde')
  })

  it('输入清空只清错误，错误提示回退旧默认文案', async () => {
    const { wrapper, api } = mountHarness()
    api.prompt({ title: '必填', inputPattern: /^\d+$/ }).catch(() => {})
    await flush()
    await clickConfirm(wrapper)
    await flush()
    expect(wrapper.get('.wd-dialog__input-error-text').text()).toBe('输入的数据不合法')
    await typeInput(wrapper, '')
    await flush()
    expect(wrapper.find('.wd-dialog__input-error').exists()).toBe(false)
    api.close()
  })

  it('显式 showErr/inputError 初始错误可见，关闭后下次打开清除', async () => {
    const { wrapper, api } = mountHarness()
    api.prompt({ title: '初始错误', showErr: true, inputError: '初始错误文案' }).catch(() => {})
    await flush()
    expect(wrapper.get('.wd-dialog__input-error-text').text()).toBe('初始错误文案')
    api.close()

    api.prompt({ title: '再次打开' }).catch(() => {})
    await flush()
    expect(wrapper.find('.wd-dialog__input-error').exists()).toBe(false)
  })

  it('textareaProps 存在（含空对象）选 textarea，未传则选 input，并保留初值', async () => {
    const { wrapper, api } = mountHarness()
    api.prompt({ title: '多行', textareaProps: { placeholder: '多行输入', modelValue: '初始多行' } }).catch(() => {})
    await flush()
    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.find('input').exists()).toBe(false)
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('初始多行')
    api.close()

    api.prompt({ title: '单行', textareaProps: {} }).catch(() => {})
    await flush()
    expect(wrapper.find('textarea').exists()).toBe(true)
    api.close()

    api.prompt({ title: '单行 input', inputProps: { modelValue: '初始单行' } }).catch(() => {})
    await flush()
    expect(wrapper.find('input').exists()).toBe(true)
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('初始单行')
  })

  it('inputValue 显式 0/空串覆盖 inputProps.modelValue', async () => {
    const { wrapper, api } = mountHarness()
    api.prompt({ title: '零值', inputValue: 0, inputProps: { modelValue: 'x' } }).catch(() => {})
    await flush()
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('0')
    api.close()

    api.prompt({ title: '空串', inputValue: '', inputProps: { modelValue: 'x' } }).catch(() => {})
    await flush()
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('')
  })

  it('关闭后下次打开不残留输入与错误状态', async () => {
    const { wrapper, api } = mountHarness()
    const first = outcome(api.prompt({ title: '第一次', inputPattern: /^\d+$/ }))
    await flush()
    await clickConfirm(wrapper)
    await flush()
    expect(wrapper.find('.wd-dialog__input-error').exists()).toBe(true)
    await typeInput(wrapper, '123')
    await flush()
    api.close()
    expect(await first).toEqual({ status: 'rejected', value: { action: 'close' } })

    api.prompt({ title: '第二次' }).catch(() => {})
    await flush()
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('')
    expect(wrapper.find('.wd-dialog__input-error').exists()).toBe(false)
    api.close()
  })

  it('函数校验字符串结果通过、数字/false 阻断', async () => {
    const { wrapper, api } = mountHarness()
    const stringResult = outcome(api.prompt({ title: '字符串', inputValidate: () => '错误提示' }))
    await flush()
    await typeInput(wrapper, '任意')
    await clickConfirm(wrapper)
    expect(await stringResult).toEqual({ status: 'resolved', value: { action: 'confirm', value: '任意' } })

    const falseResult = outcome(api.prompt({ title: '失败', inputValidate: () => false }))
    await flush()
    await clickConfirm(wrapper)
    await flush()
    let settled = false
    falseResult.then(() => (settled = true))
    await flush()
    expect(settled).toBe(false)
    api.close()
  })

  it('非 prompt 类型不执行输入校验', async () => {
    const { wrapper, api } = mountHarness()
    const pending = outcome(api.confirm({ title: 'confirm', inputPattern: /^\d+$/, inputValidate: () => false }))
    await flush()
    await clickConfirm(wrapper)
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
  })

  it('调用方 RegExp 的 lastIndex 不被校验修改', async () => {
    const pattern = /a/g
    pattern.lastIndex = 3
    const { wrapper, api } = mountHarness()
    const pending = outcome(api.prompt({ title: '正则对象', inputPattern: pattern }))
    await flush()
    await typeInput(wrapper, 'a')
    await clickConfirm(wrapper)
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: 'a' } })
    expect(pattern.lastIndex).toBe(3)
  })
})

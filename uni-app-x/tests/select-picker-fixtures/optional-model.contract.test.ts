import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import OptionalModel from './optional-model.vue'
import WdSelectPicker from '../../uni_modules/wot-ui-x/components/wd-select-picker/wd-select-picker.vue'

describe('SelectPicker 可选 modelValue Vue 编译契约', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('省略、可空 v-model 与 beforeConfirm 空值均能通过 Vue 类型检查', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }) })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(OptionalModel, { global: { stubs: { 'scroll-view': true } } })
    const pickers = wrapper.findAllComponents(WdSelectPicker)
    expect(pickers).toHaveLength(4)
    expect(pickers.every((picker) => picker.props('modelValue') === undefined)).toBe(true)
    expect(warn.mock.calls.some(([message]) => String(message).includes('Missing required prop: "modelValue"'))).toBe(false)
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import WdTextarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { resolveCheckboxLength } from '../uni_modules/wot-ui-x/components/wd-checkbox/style-length'
import { resolveRadioLength } from '../uni_modules/wot-ui-x/components/wd-radio/style-length'
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
})
describe('第十轮集成回归（逻辑契约，非设备证据）', () => {
  it.each(['checkbox', 'radio'] as const)('%s 复合文字显式绑定插槽样式，主题切换保留强调色', async (name) => {
    const slots = {
      default: ({ labelStyle }: { labelStyle: string }) => [
        h('text', { class: 'normal-label', style: labelStyle }, '跟随主题'),
        h('text', { class: 'accent-label', style: labelStyle + 'color:#ff6600;font-size:18px' }, '强调')
      ]
    }
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'light' },
      slots: {
        default: () =>
          name === 'checkbox'
            ? h(WdCheckbox, { modelValue: true }, slots)
            : h(WdRadioGroup, { modelValue: 1 }, { default: () => h(WdRadio, { value: 1 }, slots) })
      }
    })
    const normal = () => (wrapper.get('.normal-label').element as HTMLElement).style
    const accent = () => (wrapper.get('.accent-label').element as HTMLElement).style
    const labelTag = wrapper.get(`.wd-${name}__label-text`).element.tagName.toLowerCase()
    expect(labelTag).toBe((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin' ? 'view' : 'text')
    const lightColor = normal().color
    expect(lightColor).not.toBe('')
    await wrapper.setProps({ theme: 'dark' })
    expect(normal().color).not.toBe(lightColor)
    expect(accent().color).toBe('rgb(255, 102, 0)')
    expect(accent().fontSize).toBe('18px')
    await wrapper.setProps({
      themeVars: { checkboxLabelColor: '#123456', radioLabelColor: '#123456', checkboxLabelFontSize: '22px', radioLabelFontSize: '22px' }
    })
    expect(normal().color).toBe('rgb(18, 52, 86)')
    expect(normal().fontSize).toBe('22px')
    expect(accent().color).toBe('rgb(255, 102, 0)')
    expect(accent().fontSize).toBe('18px')
    await wrapper.setProps({ theme: 'light', themeVars: {} })
    expect(normal().color).toBe(lightColor)
  })
  it.each(['light', 'dark'] as const)('%s 组件覆盖及依赖重算', (theme) => {
    const tokens = resolveTheme(theme, {
      n1: '2px',
      checkboxButtonPadding: '3px 9px',
      checkboxButtonShapeLeft: '-17px',
      radioButtonShapeRight: '-19px',
      radioCheckedColor: '#123456',
      textareaPadding: '1px 2px 3px 4px',
      textareaInnerColor: '#654321'
    })
    expect(resolveCheckboxLength(tokens['checkbox-button-min-width'])).toBe('148px')
    expect(resolveCheckboxLength(tokens['checkbox-button-padding'])).toBe('3px 9px')
    expect(resolveCheckboxLength(tokens['checkbox-button-shape-left'])).toBe('-17px')
    expect(resolveRadioLength(tokens['radio-button-shape-right'])).toBe('-19px')
    expect(resolveRadioLength(tokens['radio-checked-color'])).toBe('#123456')
    expect(tokens['textarea-padding']).toBe('1px 2px 3px 4px')
    expect(tokens['textarea-inner-color']).toBe('#654321')
  })
  it('连续输入被截成相同值时仍更新原生 value', async () => {
    const wrapper = mount(WdTextarea, { props: { modelValue: 'ab', maxlength: 2, showWordLimit: true } })
    const input = wrapper.get('textarea')
    for (const value of ['abc', 'ab😀']) {
      input.element.value = value
      await input.trigger('input', { detail: { value } })
      await nextTick()
      expect(input.element.value).toBe('ab')
      expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual(['ab'])
    }
  })
  it('重新聚焦使上一轮延迟 blur 失效', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdTextarea, { props: { modelValue: 'abc', clearable: true, clearTrigger: 'focus' } })
    const input = wrapper.get('textarea')
    input.element.dispatchEvent(new CustomEvent('blur', { detail: { cursor: 0 } }))
    input.element.dispatchEvent(new CustomEvent('focus', { detail: {} }))
    await vi.advanceTimersByTimeAsync(160)
    expect(wrapper.emitted('blur')).toBeUndefined()
    expect(wrapper.find('.wd-textarea__clear').exists()).toBe(true)
  })
})

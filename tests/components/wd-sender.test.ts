import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import WdSender from '@/uni_modules/wot-ui/components/wd-sender/wd-sender.vue'
import WdTextarea from '@/uni_modules/wot-ui/components/wd-textarea/wd-textarea.vue'
import type { SenderSlotProps } from '@/uni_modules/wot-ui/components/wd-sender/types'
import { isH5 } from '@/uni_modules/wot-ui/common/util'
import {
  canSenderStop,
  canSenderSubmit,
  normalizeSenderMaxHeight,
  normalizeSenderValue,
  resolveSenderEnterAction,
  resolveSenderH5KeyboardHeight,
  resolveSenderKeyboardHeight
} from '@/uni_modules/wot-ui/components/wd-sender/engine'

const initialGlobals = ['visualViewport', 'innerHeight'].map((name) => ({ name, descriptor: Object.getOwnPropertyDescriptor(window, name) }))
enableAutoUnmount(afterEach)
afterEach(() => {
  for (const { name, descriptor } of initialGlobals) {
    if (descriptor) Object.defineProperty(window, name, descriptor)
    else Reflect.deleteProperty(window, name)
  }
})

const primary = '[data-sender-action="primary"]'
const attachment = '[data-sender-action="attachment"]'
const voice = '[data-sender-action="voice"]'
const draft = '  帮我整理\n今天的笔记 📝  '

describe('Sender 输入与键盘规则', () => {
  it('保留原文，数字高度使用 px，无效值回退', () => {
    expect(normalizeSenderValue(draft)).toBe(draft)
    expect(normalizeSenderValue(null)).toBe('')
    expect(normalizeSenderValue(0)).toBe('0')
    expect(normalizeSenderMaxHeight(' 82.5 ')).toBe('82.5px')
    expect(normalizeSenderMaxHeight('200rpx')).toBe('200rpx')
    expect(normalizeSenderMaxHeight('min(30vh, 125px)')).toBe('min(30vh, 125px)')
    for (const value of [0, -5, NaN, Infinity, '', '0px', 'auto', 'calc()', 'calc(20px', '80px;color:red']) {
      expect(normalizeSenderMaxHeight(value)).toBe('120px')
    }
    expect(normalizeSenderMaxHeight(undefined, 96)).toBe('96px')
    expect(normalizeSenderMaxHeight(undefined, -1)).toBe('120px')
  })

  it('所有状态组合中发送与停止互斥', () => {
    for (const disabled of [true, false]) {
      for (const readonly of [true, false]) {
        for (const loading of [true, false]) {
          const enabled = !disabled && !readonly
          expect(canSenderSubmit(draft, disabled, readonly, loading)).toBe(enabled && !loading)
          expect(canSenderSubmit(' \t\n　', disabled, readonly, loading)).toBe(false)
          expect(canSenderStop(disabled, readonly, loading)).toBe(enabled && loading)
        }
      }
    }
  })

  it('不把输入法候选、已处理的 Enter 和换行作为发送', () => {
    for (const marker of [{ isComposing: true }, { detail: { which: '229' } }, { keyCode: 229 }, { shiftKey: true }, { defaultPrevented: true }]) {
      expect(resolveSenderEnterAction({ key: 'Enter', ...marker }, draft, false, false, false)).toBe('pass')
    }
    expect(resolveSenderEnterAction({ code: 'NumpadEnter' }, draft, false, false, false)).toBe('submit')
    expect(resolveSenderEnterAction({ keyCode: 13, repeat: true }, draft, false, false, false)).toBe('prevent')
    expect(resolveSenderEnterAction({ key: 'Space' }, draft, false, false, false)).toBe('pass')
  })

  it('解析键盘像素和视口重叠，页面已经缩小时不多算一次', () => {
    expect(resolveSenderKeyboardHeight({ detail: { keyboardHeight: '225.8' } })).toBe(226)
    expect(resolveSenderKeyboardHeight({ height: -1 })).toBe(0)
    expect(resolveSenderKeyboardHeight(Infinity)).toBe(0)
    expect(resolveSenderH5KeyboardHeight(800, 500, 40)).toBe(260)
    expect(resolveSenderH5KeyboardHeight(500, 500)).toBe(0)
    expect(resolveSenderH5KeyboardHeight(400, 500)).toBe(0)
    expect(resolveSenderH5KeyboardHeight(800, NaN)).toBe(0)
  })
})

describe('WdSender', () => {
  it('默认空值不回写，使用紧凑多行输入并关闭原生自动推页', async () => {
    const wrapper = mount(WdSender)
    const field = wrapper.getComponent(WdTextarea)
    expect(field.props()).toMatchObject({ modelValue: '', compact: true, autoHeight: true, adjustPosition: false })
    expect(field.props('confirmType')).toBe(isH5 ? undefined : 'send')
    expect((wrapper.get('.wd-sender__input').element as HTMLElement).style.maxHeight).toBe('120px')
    expect(wrapper.get(primary).attributes('disabled')).toBeDefined()
    expect(wrapper.get(primary).attributes('aria-label')).toBe('发送消息')
    expect(wrapper.findAll('button')).toHaveLength(3)
    await wrapper.setProps({ modelValue: ' \n　', placeholder: '输入消息', maxHeight: 84, customClass: 'note', customStyle: 'margin-top:3px;' })
    expect(wrapper.classes()).toContain('note')
    expect((wrapper.element as HTMLElement).style.marginTop).toBe('3px')
    expect((wrapper.get('.wd-sender__input').element as HTMLElement).style.maxHeight).toBe('84px')
    expect(field.props('placeholder')).toBe('输入消息')
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('input')).toBeUndefined()
  })

  it('忽略子组件初始化和双事件中的 update，只透传一次输入，由父级回填与清空', async () => {
    const wrapper = mount(WdSender)
    const field = wrapper.getComponent(WdTextarea)
    const input = wrapper.get('textarea').element
    input.value = draft
    input.dispatchEvent(new CustomEvent('input', { detail: { value: draft } }))
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([[draft]])
    expect(wrapper.emitted('input')).toEqual([[draft]])
    expect(field.props('modelValue')).toBe('')
    expect(input.value).toBe('')
    await wrapper.setProps({ modelValue: draft })
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
    expect(field.props('modelValue')).toBe(draft)
    await wrapper.setProps({ loading: true, modelValue: '' })
    expect(wrapper.get(primary).attributes('aria-label')).toBe('停止生成')
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('stop')).toEqual([[{ value: '' }]])
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it.each(['disabled', 'readonly', 'readOnly'] as const)('%s 禁止编辑、发送、停止和扩展动作', async (prop) => {
    const wrapper = mount(WdSender, { props: { modelValue: draft, [prop]: true } })
    const field = wrapper.getComponent(WdTextarea)
    expect(field.props(prop === 'disabled' ? 'disabled' : 'readonly')).toBe(true)
    field.vm.$emit('input', { value: '不可写' })
    field.vm.$emit('confirm', { value: draft })
    for (const button of wrapper.findAll('button')) {
      expect(button.attributes('disabled')).toBeDefined()
      await button.trigger('click')
    }
    await wrapper.setProps({ loading: true })
    await wrapper.get(primary).trigger('click')
    for (const event of ['input', 'update:modelValue', 'submit', 'stop', 'attachment', 'voice']) expect(wrapper.emitted(event)).toBeUndefined()
  })

  it('附件插槽只替换图标，生成中仍能输入和表达附件、语音意图', async () => {
    const wrapper = mount(WdSender, {
      props: { loading: true },
      slots: { attachment: (scope: SenderSlotProps) => h('span', JSON.stringify(scope)) }
    })
    expect(JSON.parse(wrapper.get(attachment).text())).toEqual({ disabled: false, readonly: false, loading: true })
    wrapper.getComponent(WdTextarea).vm.$emit('input', { value: draft })
    expect(wrapper.emitted('input')).toEqual([[draft]])
    await wrapper.get(attachment).trigger('click')
    await wrapper.get(voice).trigger('click')
    const file = isH5 || process.env.UNI_PLATFORM === 'mp-weixin'
    const capabilities = {
      album: true,
      camera: true,
      file,
      fileDegraded: !file,
      basis: 'conservative-route-default',
      permission: 'runtime-managed',
      runtimeVerified: false
    }
    expect(wrapper.emitted('attachment')).toEqual([[{ capabilities }]])
    expect(wrapper.emitted('voice')).toEqual([[{ intent: 'voice' }]])
    await wrapper.setProps({ showAttachment: false, showVoice: false })
    expect(wrapper.findAll('button')).toHaveLength(1)
  })

  it('聚焦扩高，重复键盘通知替换而不累加；关闭、失焦恢复安全区', async () => {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined })
    const wrapper = mount(WdSender, { props: { safeAreaBottom: 24 } })
    const field = wrapper.getComponent(WdTextarea)
    const style = (wrapper.element as HTMLElement).style
    expect(style.paddingBottom).toBe('24px')
    field.vm.$emit('focus', { cursor: 2 })
    await nextTick()
    expect(wrapper.find('.wd-sender__composer--focused').exists()).toBe(true)
    for (const height of [260, 260, 190, 0, 260]) {
      field.vm.$emit('keyboardheightchange', { height })
      await nextTick()
      expect(style.paddingBottom).toBe(`${height || 24}px`)
    }
    expect(wrapper.emitted('keyboardheightchange')).toHaveLength(5)
    field.vm.$emit('blur', { value: draft })
    field.vm.$emit('keyboardheightchange', { height: 300 })
    await nextTick()
    expect(wrapper.emitted('focus')).toEqual([[{ cursor: 2 }]])
    expect(wrapper.emitted('blur')).toEqual([[{ value: draft }]])
    expect(wrapper.find('.wd-sender__composer--focused').exists()).toBe(false)
    expect(style.paddingBottom).toBe('24px')
  })

  it.skipIf(!isH5)('Enter 仅发送一次，忽略 confirm、连按和输入法；Shift 换行，按按钮不抢焦点', async () => {
    const wrapper = mount(WdSender, { props: { modelValue: draft } })
    const field = wrapper.getComponent(WdTextarea)
    const input = wrapper.get('textarea').element
    const enter = (options: KeyboardEventInit = {}) =>
      input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', ...options }))
    input.dispatchEvent(new Event('compositionstart', { bubbles: true }))
    expect(enter()).toBe(true)
    await wrapper.get(primary).trigger('click')
    input.dispatchEvent(new Event('compositionend', { bubbles: true }))
    expect(enter({ isComposing: true })).toBe(true)
    expect(enter({ shiftKey: true })).toBe(true)
    expect(enter()).toBe(false)
    expect(enter({ repeat: true })).toBe(false)
    field.vm.$emit('confirm', { value: draft })
    expect(wrapper.get(primary).element.dispatchEvent(new MouseEvent('mousedown', { cancelable: true }))).toBe(false)
    await wrapper.setProps({ loading: true })
    expect(enter()).toBe(false)
    await wrapper.setProps({ loading: false, modelValue: ' ' })
    expect(enter()).toBe(false)
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
    expect(wrapper.emitted('stop')).toBeUndefined()
  })

  it.skipIf(isH5)('非 H5 confirm 仅接受当前草稿且过滤输入法候选', () => {
    const wrapper = mount(WdSender, { props: { modelValue: draft } })
    const field = wrapper.getComponent(WdTextarea)
    field.vm.$emit('confirm', { value: draft, keyCode: 229 })
    field.vm.$emit('confirm', { value: '旧草稿' })
    field.vm.$emit('confirm', { value: draft })
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
  })

  it.skipIf(!isH5)('只为聚焦实例计算视口重叠，卸载取消监听与排队回写', async () => {
    const viewport = Object.assign(new EventTarget(), { height: 500, offsetTop: 20 })
    const remove = vi.spyOn(viewport, 'removeEventListener')
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
    const idle = mount(WdSender)
    const wrapper = mount(WdSender, { props: { safeAreaBottom: 30 } })
    wrapper.getComponent(WdTextarea).vm.$emit('focus', {})
    await flushPromises()
    const style = (wrapper.element as HTMLElement).style
    expect(style.paddingBottom).toBe('280px')
    expect((idle.element as HTMLElement).style.paddingBottom).toBe('0px')
    viewport.height = 580
    viewport.dispatchEvent(new Event('resize'))
    viewport.offsetTop = 30
    viewport.dispatchEvent(new Event('scroll'))
    await flushPromises()
    expect(style.paddingBottom).toBe('190px')
    viewport.dispatchEvent(new Event('resize'))
    wrapper.getComponent(WdTextarea).vm.$emit('keyboardheightchange', { height: 210 })
    await flushPromises()
    expect(style.paddingBottom).toBe('210px')
    viewport.height = 800
    window.dispatchEvent(new Event('resize'))
    await flushPromises()
    expect(style.paddingBottom).toBe('30px')
    viewport.dispatchEvent(new Event('resize'))
    wrapper.unmount()
    await flushPromises()
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { formKey } from '../uni_modules/wot-ui-x/components/wd-form/types'
import { formItemDisabledKey } from '../uni_modules/wot-ui-x/components/wd-form-item/types'
import WdSender from '../uni_modules/wot-ui-x/components/wd-sender/wd-sender.vue'
import type { SenderSlotProps } from '../uni_modules/wot-ui-x/components/wd-sender/types'
import WdTextarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'
import {
  canSenderStop,
  canSenderSubmit,
  isSenderImeComposing,
  normalizeSenderMaxHeight,
  normalizeSenderValue,
  resolveSenderEnterAction,
  resolveSenderH5KeyboardHeight,
  resolveSenderKeyboardHeight
} from '../uni_modules/wot-ui-x/components/wd-sender/engine'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const web = platform === 'h5'
const draft = '  帮我整理\n今天的笔记 📝  '
const primary = '[data-sender-action="primary"]'
const attachment = '[data-sender-action="attachment"]'
const voice = '[data-sender-action="voice"]'
const global = { stubs: { 'scroll-view': { props: ['direction', 'scrollTop'], template: '<div><slot /></div>' } } }

describe('Sender 纯逻辑', () => {
  it('保留原文与有效高度，无效值使用默认值', () => {
    expect(normalizeSenderValue(draft)).toBe(draft)
    expect(normalizeSenderValue(null)).toBe('')
    expect(normalizeSenderValue(0)).toBe('0')
    expect(normalizeSenderMaxHeight(' 82.5 ')).toBe('82.5px')
    expect(normalizeSenderMaxHeight('200rpx')).toBe('200rpx')
    expect(normalizeSenderMaxHeight('min(30vh, 125px)')).toBe('min(30vh, 125px)')
    for (const value of [0, -1, NaN, Infinity, '', '0px', 'auto', 'calc()', 'calc(20px', '80px;color:red']) {
      expect(normalizeSenderMaxHeight(value)).toBe('120px')
    }
    expect(normalizeSenderMaxHeight(null, 90)).toBe('90px')
    expect(normalizeSenderMaxHeight(null, -10)).toBe('120px')
  })

  it('发送与停止互斥；Enter 过滤 IME、连按与换行', () => {
    for (const disabled of [false, true]) {
      for (const readonly of [false, true]) {
        for (const loading of [false, true]) {
          expect(canSenderSubmit(draft, disabled, readonly, loading)).toBe(!disabled && !readonly && !loading)
          expect(canSenderSubmit(' \n　', disabled, readonly, loading)).toBe(false)
          expect(canSenderStop(disabled, readonly, loading)).toBe(!disabled && !readonly && loading)
        }
      }
    }
    for (const marker of [{ isComposing: true }, { key: 'Process' }, { keyCode: 229 }, { detail: { which: '229' } }]) {
      expect(isSenderImeComposing(marker)).toBe(true)
      expect(resolveSenderEnterAction({ code: 'Enter', ...marker }, draft, false, false, false)).toBe('pass')
    }
    expect(resolveSenderEnterAction({ keyCode: 13, shiftKey: true }, draft, false, false, false)).toBe('pass')
    expect(resolveSenderEnterAction({ keyCode: 13, repeat: true }, draft, false, false, false)).toBe('prevent')
    expect(resolveSenderEnterAction({ code: 'NumpadEnter' }, draft, false, false, false)).toBe('submit')
  })

  it('键盘高度取非负像素，Web 只计算未被窗口缩放消化的部分', () => {
    expect(resolveSenderKeyboardHeight({ detail: { keyboardHeight: '226.4' } })).toBe(226)
    expect(resolveSenderKeyboardHeight({ height: -3 })).toBe(0)
    expect(resolveSenderKeyboardHeight(NaN)).toBe(0)
    expect(resolveSenderH5KeyboardHeight(800, 500, 40)).toBe(260)
    expect(resolveSenderH5KeyboardHeight(500, 500)).toBe(0)
    expect(resolveSenderH5KeyboardHeight(400, 500)).toBe(0)
    expect(resolveSenderH5KeyboardHeight(800, NaN)).toBe(0)
  })
})

describe('Sender Vue 适配层交互', () => {
  it('默认空值不回写，输入可增高，三个带名称的原生按钮都是叶子', async () => {
    const wrapper = mount(WdSender, { global })
    const field = wrapper.getComponent(WdTextarea)
    expect(field.props()).toMatchObject({ modelValue: '', compact: true, autoHeight: true, adjustPosition: false })
    expect(field.props('confirmType')).toBe(web ? undefined : 'send')
    expect((wrapper.get('.wd-sender__input').element as HTMLElement).style.maxHeight).toBe('120px')
    expect(wrapper.get(primary).attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('button')).toHaveLength(3)
    for (const selector of [attachment, voice, primary]) {
      const button = wrapper.get(selector)
      expect(button.element.children).toHaveLength(0)
      expect(button.text()).toBe(button.attributes('aria-label'))
      expect(button.text().length).toBeGreaterThan(0)
    }
    await wrapper.setProps({ modelValue: ' \n　', maxHeight: 84, customClass: 'note', customStyle: 'margin-top:3px;', placeholder: '输入消息' })
    expect(wrapper.classes()).toContain('note')
    expect((wrapper.element as HTMLElement).style.marginTop).toBe('3px')
    expect((wrapper.get('.wd-sender__input').element as HTMLElement).style.maxHeight).toBe('84px')
    expect(field.props('placeholder')).toBe('输入消息')
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('input')).toBeUndefined()
  })

  it('一次 textarea 输入只发一组事件，发送不清空，父级清空后生成中仍可停止', async () => {
    const wrapper = mount(WdSender, { global })
    const input = wrapper.get('textarea').element
    input.dispatchEvent(new CustomEvent('input', { detail: { value: draft } }))
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toEqual([[draft]])
    expect(wrapper.emitted('input')).toEqual([[draft]])
    expect(wrapper.getComponent(WdTextarea).props('modelValue')).toBe('')
    expect(input.value).toBe('')
    await wrapper.setProps({ modelValue: draft })
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
    expect(wrapper.getComponent(WdTextarea).props('modelValue')).toBe(draft)
    await wrapper.setProps({ loading: true, modelValue: '' })
    expect(wrapper.get(primary).text()).toBe('停止生成')
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('stop')).toEqual([[{ value: '' }]])
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it.each(['disabled', 'readonly', 'readOnly'] as const)('%s 禁止编辑、发送、停止和扩展动作', async (prop) => {
    const wrapper = mount(WdSender, { global, props: { modelValue: draft, [prop]: true } })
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

  it('Form 禁用覆盖全部入口；FormItem false 可以解禁，但不能覆盖自身 disabled', async () => {
    const disabled = ref<boolean>()
    const wrapper = mount(WdSender, {
      props: { modelValue: draft },
      global: { ...global, provide: { [formKey]: ref({ props: { disabled: true } }), [formItemDisabledKey]: { disabled } } },
      slots: { attachment: (scope: SenderSlotProps) => h('span', { class: 'custom' }, String(scope.disabled)) }
    })
    const input = wrapper.get('textarea').element
    const field = wrapper.getComponent(WdTextarea)
    expect(input.disabled).toBe(true)
    field.vm.$emit('input', { value: '不可写' })
    field.vm.$emit('confirm', { value: draft })
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    for (const button of wrapper.findAll('button')) button.element.dispatchEvent(new MouseEvent('click'))
    await wrapper.setProps({ loading: true })
    wrapper.get(primary).element.dispatchEvent(new MouseEvent('click'))
    for (const event of ['input', 'update:modelValue', 'submit', 'stop', 'attachment', 'voice']) expect(wrapper.emitted(event)).toBeUndefined()
    expect(wrapper.get('.custom').text()).toBe('true')
    expect(wrapper.findAll('button:disabled')).toHaveLength(3)
    disabled.value = false
    await wrapper.setProps({ loading: false })
    expect(input.disabled).toBe(false)
    expect(wrapper.get('.custom').text()).toBe('false')
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
    await wrapper.setProps({ disabled: true })
    expect(wrapper.findAll('button:disabled')).toHaveLength(3)
  })

  it('同轮 Enter 或 confirm 与点击只发一次，下一轮可以再次提交', async () => {
    const model = ref(draft)
    const loading = ref(false)
    const host = mount(
      {
        render: () =>
          h(WdSender, {
            modelValue: model.value,
            loading: loading.value,
            onSubmit: () => {
              model.value = ''
              loading.value = true
            }
          })
      },
      { global }
    )
    const sender = host.getComponent(WdSender)
    const trigger = () =>
      web
        ? host.get('textarea').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
        : host.getComponent(WdTextarea).vm.$emit('confirm', { value: draft })
    trigger()
    trigger()
    host.get(primary).element.dispatchEvent(new MouseEvent('click'))
    await nextTick()
    expect(sender.emitted('submit')).toEqual([[{ value: draft }]])
    expect(sender.emitted('stop')).toBeUndefined()
    expect(sender.props('loading')).toBe(true)
    loading.value = false
    model.value = draft
    await nextTick()
    trigger()
    expect(sender.emitted('submit')).toHaveLength(2)
  })

  it('生成中可继续输入，附件插槽独立于命中层，附件与语音只发意图', async () => {
    const wrapper = mount(WdSender, {
      global,
      props: { loading: true },
      slots: { attachment: (scope: SenderSlotProps) => h('span', { class: 'custom' }, JSON.stringify(scope)) }
    })
    expect(JSON.parse(wrapper.get('.custom').text())).toEqual({ disabled: false, loading: true, readonly: false })
    expect(wrapper.get(attachment).element.children).toHaveLength(0)
    wrapper.getComponent(WdTextarea).vm.$emit('input', { value: draft })
    expect(wrapper.emitted('input')).toEqual([[draft]])
    await wrapper.get(attachment).trigger('click')
    await wrapper.get(voice).trigger('click')
    const file = platform !== 'mp-alipay'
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

  it('重复键盘通知不累加，关闭和失焦恢复安全区', async () => {
    vi.stubGlobal('visualViewport', undefined)
    const wrapper = mount(WdSender, { global, props: { safeAreaBottom: 24 } })
    const field = wrapper.getComponent(WdTextarea)
    const style = (wrapper.element as HTMLElement).style
    expect(style.paddingBottom).toBe('24px')
    field.vm.$emit('focus', { cursor: 2 })
    await nextTick()
    expect(wrapper.find('.wd-sender__composer--focused').exists()).toBe(true)
    for (const height of [260, 260, 190, 0, 260]) {
      wrapper.get('textarea').element.dispatchEvent(new CustomEvent('keyboardheightchange', { detail: { height } }))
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

  it.skipIf(web)('键盘通知早于 focus 时只采用本次 focus 的高度，不重用失焦前的通知', async () => {
    const wrapper = mount(WdSender, { global, props: { safeAreaBottom: 16 } })
    const field = wrapper.getComponent(WdTextarea)
    const style = (wrapper.element as HTMLElement).style
    field.vm.$emit('keyboardheightchange', { height: 300 })
    await nextTick()
    expect(style.paddingBottom).toBe('16px')
    field.vm.$emit('focus', { height: 300 })
    await nextTick()
    expect(style.paddingBottom).toBe('300px')
    field.vm.$emit('keyboardheightchange', { height: 250 })
    await nextTick()
    expect(style.paddingBottom).toBe('250px')
    field.vm.$emit('blur', {})
    field.vm.$emit('keyboardheightchange', { height: 300 })
    field.vm.$emit('focus', {})
    await nextTick()
    expect(style.paddingBottom).toBe('16px')
  })

  it.skipIf(web)('非 Web confirm 只提交当前受控草稿，过滤 IME 和过期值', async () => {
    const wrapper = mount(WdSender, { global, props: { modelValue: draft } })
    const confirm = (detail: unknown) => wrapper.get('textarea').element.dispatchEvent(new CustomEvent('confirm', { detail }))
    confirm({ value: draft, isComposing: true })
    confirm({ value: draft, which: 229 })
    confirm({ value: '过期值' })
    confirm({ value: draft })
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
    await wrapper.setProps({ loading: true })
    confirm({ value: draft })
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('stop')).toBeUndefined()
    await wrapper.setProps({ loading: false, modelValue: '下一条' })
    confirm({})
    expect(wrapper.emitted('submit')?.[1]).toEqual([{ value: '下一条' }])
  })

  it.skipIf(!web)('Web Enter 仅发送一次，忽略 confirm、长按和 IME；Shift 换行', async () => {
    const wrapper = mount(WdSender, { global, props: { modelValue: draft } })
    const input = wrapper.get('textarea').element
    const enter = (options: KeyboardEventInit = {}) =>
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...options }))
    input.dispatchEvent(new Event('compositionstart', { bubbles: true }))
    expect(enter()).toBe(true)
    await wrapper.get(primary).trigger('click')
    input.dispatchEvent(new Event('compositionend', { bubbles: true }))
    expect(enter({ isComposing: true })).toBe(true)
    expect(enter({ shiftKey: true })).toBe(true)
    expect(enter()).toBe(false)
    expect(enter({ repeat: true })).toBe(false)
    input.dispatchEvent(new CustomEvent('confirm', { detail: { value: draft } }))
    expect(wrapper.get(primary).element.dispatchEvent(new MouseEvent('mousedown', { cancelable: true }))).toBe(false)
    await wrapper.setProps({ loading: true })
    expect(enter()).toBe(false)
    await wrapper.setProps({ loading: false, modelValue: ' ' })
    expect(enter()).toBe(false)
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
    expect(wrapper.emitted('stop')).toBeUndefined()
  })

  it.skipIf(!web)('Web 仅聚焦实例避让；失焦、卸载清理视口监听', async () => {
    const viewport = Object.assign(new EventTarget(), { height: 500, offsetTop: 20 })
    const remove = vi.spyOn(viewport, 'removeEventListener')
    vi.stubGlobal('visualViewport', viewport)
    vi.stubGlobal('innerHeight', 800)
    const idle = mount(WdSender, { global })
    const wrapper = mount(WdSender, { global, props: { safeAreaBottom: 30 } })
    const field = wrapper.getComponent(WdTextarea)
    field.vm.$emit('focus', {})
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
    field.vm.$emit('keyboardheightchange', { height: 210 })
    await flushPromises()
    expect(style.paddingBottom).toBe('210px')
    viewport.height = 800
    window.dispatchEvent(new Event('resize'))
    await flushPromises()
    expect(style.paddingBottom).toBe('30px')
    field.vm.$emit('blur', {})
    await nextTick()
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function))
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function))
    field.vm.$emit('focus', {})
    await nextTick()
    wrapper.unmount()
    await flushPromises()
    expect(remove).toHaveBeenCalledTimes(4)
  })
})

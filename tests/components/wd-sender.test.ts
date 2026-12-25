import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as Vue from 'vue'
import { FORM_KEY } from '@/uni_modules/wot-ui/components/wd-form/types'
import { FORM_ITEM_DISABLED_KEY } from '@/uni_modules/wot-ui/components/wd-form-item/types'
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

const { defineComponent, h, nextTick, ref, watch } = Vue
const initialGlobals = ['visualViewport', 'innerHeight'].map((name) => ({ name, descriptor: Object.getOwnPropertyDescriptor(window, name) }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  for (const { name, descriptor } of initialGlobals) {
    if (descriptor) Object.defineProperty(window, name, descriptor)
    else Reflect.deleteProperty(window, name)
  }
})

const primary = '[data-sender-action="primary"]'
const attachment = '[data-sender-action="attachment"]'
const voice = '[data-sender-action="voice"]'
const draft = '  帮我整理\n今天的笔记 📝  '

function nativeEdit(input: HTMLTextAreaElement, value: string) {
  input.value = value
  input.addEventListener('input', (event) => event.stopImmediatePropagation(), { capture: true, once: true })
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function pressEnter(input: HTMLTextAreaElement) {
  return input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
}

const delayedTextarea = defineComponent({
  props: { modelValue: String, ignoreCompositionEvent: { type: Boolean, default: true } },
  emits: ['input'],
  setup(props, { emit }) {
    const renderedValue = ref(props.modelValue ?? '')
    let writeback: ReturnType<typeof setTimeout>
    let trailingInput: ReturnType<typeof setTimeout>
    let nextInputAt = 0
    watch(
      () => props.modelValue,
      (value) => {
        clearTimeout(writeback)
        writeback = setTimeout(() => {
          renderedValue.value = value ?? ''
        }, 100)
      }
    )
    function forwardInput(event: Event) {
      const value = (event.target as HTMLTextAreaElement).value
      renderedValue.value = value
      if (props.ignoreCompositionEvent && (event as InputEvent).isComposing) return
      clearTimeout(writeback)
      clearTimeout(trailingInput)
      const now = Date.now()
      const report = () => {
        nextInputAt = now + 100
        emit('input', { value })
      }
      if (now < nextInputAt) trailingInput = setTimeout(report, nextInputAt - now)
      else report()
    }
    return () => h('textarea', { value: renderedValue.value, onInput: forwardInput, onCompositionend: forwardInput })
  }
})

function createUniH5Textarea(vendor: string, fromImage: boolean): Vue.Component {
  const filename = createRequire(import.meta.url).resolve('@dcloudio/uni-h5/dist/uni-h5.es.js')
  const source = readFileSync(filename, 'utf8')
  const { debounce, LINEFEED } = createRequire(filename)('@dcloudio/uni-shared')
  function section(start: string, end: string) {
    const first = source.indexOf(start)
    const last = source.indexOf(end, first)
    if (first < 0 || last < 0) throw new Error(`无法从 uni-h5 提取 ${start}，请核对锁定版本`)
    return source.slice(first, last)
  }
  const runtime = [
    section('function throttle(', 'const passiveOptions$1'),
    section('function getValueString(', 'const props$q ='),
    section('const props$h =', 'const index$g ='),
    'index$h'
  ].join('\n')
  const noop = () => {}
  return runInNewContext(runtime, {
    ...Vue,
    Date,
    setTimeout,
    clearTimeout,
    debounce,
    LINEFEED,
    navigator: { vendor },
    CSS: { supports: (feature: string) => fromImage && feature === 'image-orientation:from-image' },
    extend: Object.assign,
    isFunction: (value: unknown) => typeof value === 'function',
    props$u: {},
    emit$1: [],
    defineBuiltInComponent: defineComponent,
    ResizeSensor: () => null,
    useCustomEvent: (_root: unknown, emit: (name: string, detail: unknown) => void) => {
      return (name: string, _event: Event, detail: unknown) => emit(name, detail)
    },
    useScopedAttrs: () => ({ state: { attrs: {} } }),
    useFormField: noop,
    useUserAction: noop,
    useKeyboard$1: noop,
    UniViewJSBridgeSubscribe: noop
  })
}

function mountDelayedSender(modelValue = 'ab', platform?: { vendor: string; fromImage: boolean }) {
  vi.useFakeTimers()
  const textarea = platform ? createUniH5Textarea(platform.vendor, platform.fromImage) : delayedTextarea
  const wrapper = mount(WdSender, {
    attachTo: document.body,
    props: {
      modelValue,
      placeholder: '输入',
      'onUpdate:modelValue': (value: string) => {
        void wrapper.setProps({ modelValue: value })
      }
    },
    global: { stubs: { WdTextarea: textarea } }
  })
  const input = wrapper.get('textarea').element
  HTMLElement.prototype.focus.call(input)
  function insert(text: string, isComposing = false) {
    const field = wrapper.get('textarea').element
    field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end')
    field.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }))
  }
  return { wrapper, input, insert }
}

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
    expect(field.props('ignoreCompositionEvent')).toBe(!isH5)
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

  it('Form 禁用覆盖全部入口；FormItem false 可以解禁，但不能覆盖自身 disabled', async () => {
    const disabled = ref<boolean>()
    const wrapper = mount(WdSender, {
      props: { modelValue: draft },
      global: { provide: { [FORM_KEY]: { props: { disabled: true } }, [FORM_ITEM_DISABLED_KEY]: { disabled } } },
      slots: { attachment: (scope: SenderSlotProps) => h('span', String(scope.disabled)) }
    })
    const field = wrapper.getComponent(WdTextarea)
    expect(wrapper.get('textarea').element.disabled).toBe(true)
    field.vm.$emit('input', { value: '不可写' })
    field.vm.$emit('confirm', { value: draft })
    pressEnter(wrapper.get('textarea').element)
    for (const button of wrapper.findAll('button')) button.element.dispatchEvent(new MouseEvent('click'))
    await wrapper.setProps({ loading: true })
    wrapper.get(primary).element.dispatchEvent(new MouseEvent('click'))
    for (const event of ['input', 'update:modelValue', 'submit', 'stop', 'attachment', 'voice']) expect(wrapper.emitted(event)).toBeUndefined()
    expect(wrapper.get(attachment).text()).toBe('true')
    expect(wrapper.findAll('button:disabled')).toHaveLength(3)
    disabled.value = false
    await wrapper.setProps({ loading: false })
    expect(wrapper.get('textarea').element.disabled).toBe(false)
    expect(wrapper.get(attachment).text()).toBe('false')
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('submit')).toEqual([[{ value: draft }]])
    await wrapper.setProps({ disabled: true })
    expect(wrapper.findAll('button:disabled')).toHaveLength(3)
  })

  it('同轮 Enter 或 confirm 与点击只发一次，下一轮可以再次提交', async () => {
    const model = ref(draft)
    const loading = ref(false)
    const host = mount({
      render: () =>
        h(WdSender, {
          modelValue: model.value,
          loading: loading.value,
          onSubmit: () => {
            model.value = ''
            loading.value = true
          }
        })
    })
    const sender = host.getComponent(WdSender)
    const trigger = () => (isH5 ? pressEnter(host.get('textarea').element) : host.getComponent(WdTextarea).vm.$emit('confirm', { value: draft }))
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

  it.skipIf(isH5)('键盘通知早于 focus 时只采用本次 focus 的高度，不重用失焦前的通知', async () => {
    const wrapper = mount(WdSender, { props: { safeAreaBottom: 16 } })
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

  it.skipIf(!isH5).each([
    ['ab', 'Enter'],
    ['ab', 'click'],
    ['', 'Enter'],
    ['  ', 'Enter']
  ])('H5 节流期间编辑为 %j 后触发 %s，等待受控回填再决定是否提交', async (value, action) => {
    vi.useFakeTimers()
    const model = ref('')
    const host = mount({
      render: () =>
        h(WdSender, {
          modelValue: model.value,
          'onUpdate:modelValue': (text: string) => {
            model.value = text
          },
          onSubmit: () => {
            model.value = ''
          }
        })
    })
    const sender = host.getComponent(WdSender)
    const field = host.getComponent(WdTextarea)
    const input = host.get('textarea').element
    input.value = 'a'
    input.dispatchEvent(new CustomEvent('input', { detail: { value: 'a' } }))
    await vi.advanceTimersByTimeAsync(20)
    nativeEdit(input, value)
    setTimeout(() => field.vm.$emit('input', { value }), 80)
    await vi.advanceTimersByTimeAsync(21)
    expect(host.get(primary).element.hasAttribute('disabled')).toBe(!value.trim())
    if (action === 'Enter') expect(pressEnter(input)).toBe(false)
    else await host.get(primary).trigger('click')
    expect(sender.emitted('submit')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(60)
    expect(sender.emitted('update:modelValue')).toEqual([['a'], [value]])
    expect(sender.emitted('input')).toEqual([['a'], [value]])
    expect(sender.emitted('submit')).toEqual(value.trim() ? [[{ value }]] : undefined)
    expect(model.value).toBe(value.trim() ? '' : value)
  })

  it.skipIf(!isH5).each([
    { accepted: '', change: 'placeholder', delay: 30 },
    { accepted: '', change: 'placeholder', delay: 120 },
    { accepted: '', change: 'class', delay: 30 },
    { accepted: '', change: 'customClass', delay: 30 },
    { accepted: '', change: 'disabled', delay: 30 },
    { accepted: '', change: 'readonly', delay: 30 },
    { accepted: '', change: 'readOnly', delay: 30 },
    { accepted: '', change: 'placeholder', delay: 30, text: 'abc' },
    { accepted: 'ab', change: 'placeholder', delay: 30 },
    { accepted: '替换', change: 'placeholder', delay: 30 }
  ])('H5 父级确认 $accepted 后 15ms 更新 $change，$delay ms 时从受控值继续输入', async ({ accepted, change, delay, text = 'c' }) => {
    const { wrapper, input, insert } = mountDelayedSender()
    pressEnter(input)
    await nextTick()
    expect(wrapper.emitted('submit')).toEqual([[{ value: 'ab' }]])
    expect(input.value).toBe('ab')
    await wrapper.setProps({ modelValue: accepted, loading: true })
    await vi.advanceTimersByTimeAsync(15)
    expect(input.value).toBe(accepted)
    const blocked = ['disabled', 'readonly', 'readOnly'].includes(change)
    await wrapper.setProps({ [change]: blocked ? true : 'next' })
    await vi.advanceTimersByTimeAsync(5)
    if (blocked) await wrapper.setProps({ [change]: false })
    await vi.advanceTimersByTimeAsync(delay - 20)
    expect(wrapper.get('textarea').element).toBe(input)
    expect(input.value).toBe(accepted)
    insert(text)
    await vi.advanceTimersByTimeAsync(250)
    expect(wrapper.props('modelValue')).toBe(accepted + text)
    expect(input.value).toBe(accepted + text)
    expect(wrapper.emitted('input')).toEqual([[accepted + text]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[accepted + text]])
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it.skipIf(!isH5).each([
    { vendor: 'Apple Computer, Inc.', fromImage: true, replaced: true, accepted: '' },
    { vendor: 'Apple Computer, Inc.', fromImage: true, replaced: true, accepted: 'WXYZ' },
    { vendor: 'Apple Computer, Inc.', fromImage: false, replaced: false, accepted: '' },
    { vendor: 'Google Inc.', fromImage: true, replaced: false, accepted: '' }
  ])('uni-h5 $vendor from-image=$fromImage 禁用再启用不恢复旧稿，父级回填 $accepted', async ({ vendor, fromImage, replaced, accepted }) => {
    const { wrapper, input, insert } = mountDelayedSender('', { vendor, fromImage })
    await nextTick()
    insert('a')
    await vi.advanceTimersByTimeAsync(20)
    insert('b')
    await vi.advanceTimersByTimeAsync(21)
    pressEnter(input)
    expect(wrapper.emitted('submit')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(59)
    expect(wrapper.emitted('submit')).toEqual([[{ value: 'ab' }]])
    await wrapper.setProps({ modelValue: accepted, loading: true })
    if (accepted) input.setSelectionRange(1, 3, 'backward')
    await vi.advanceTimersByTimeAsync(15)
    await wrapper.setProps({ disabled: true })
    const disabled = wrapper.get('textarea').element
    expect(disabled !== input).toBe(replaced)
    expect(disabled.readOnly).toBe(replaced)
    expect(disabled.value).toBe(accepted)
    await vi.advanceTimersByTimeAsync(5)
    await wrapper.setProps({ disabled: false })
    const enabled = wrapper.get('textarea').element
    expect(enabled !== disabled).toBe(replaced)
    expect(enabled.value).toBe(accepted)
    if (replaced) expect(document.activeElement).not.toBe(enabled)
    HTMLElement.prototype.focus.call(enabled)
    await vi.advanceTimersByTimeAsync(10)
    insert('c')
    await vi.advanceTimersByTimeAsync(220)
    expect([enabled.value, wrapper.props('modelValue')]).toEqual([accepted + 'c', accepted + 'c'])
    expect(wrapper.emitted('input')).toEqual([['a'], ['ab'], [accepted + 'c']])
    expect(wrapper.emitted('update:modelValue')).toEqual(wrapper.emitted('input'))
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it.skipIf(!isH5)('H5 点击等待节流确认，清空后连续编辑和更新占位文案不覆盖新输入', async () => {
    const { wrapper, input, insert } = mountDelayedSender('')
    insert('a')
    await vi.advanceTimersByTimeAsync(20)
    insert('b')
    await vi.advanceTimersByTimeAsync(21)
    await wrapper.get(primary).trigger('click')
    expect(wrapper.emitted('submit')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(59)
    expect(wrapper.emitted('submit')).toEqual([[{ value: 'ab' }]])
    await wrapper.setProps({ modelValue: '', loading: true })
    await vi.advanceTimersByTimeAsync(15)
    await wrapper.setProps({ placeholder: '下一条' })
    await vi.advanceTimersByTimeAsync(15)
    insert('c')
    for (const letter of ['d', 'e', 'f']) {
      await vi.advanceTimersByTimeAsync(10)
      insert(letter)
      await wrapper.setProps({ placeholder: `正在生成 ${letter}` })
    }
    expect([input.value, wrapper.props('modelValue')]).toEqual(['cdef', 'c'])
    await vi.advanceTimersByTimeAsync(220)
    expect([input.value, wrapper.props('modelValue')]).toEqual(['cdef', 'cdef'])
    expect(wrapper.emitted('input')).toEqual([['a'], ['ab'], ['c'], ['cdef']])
    expect(wrapper.emitted('update:modelValue')).toEqual(wrapper.emitted('input'))
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it.skipIf(!isH5).each([
    { end: 3, direction: 'backward', expected: 'WcZ' },
    { end: 1, direction: 'none', expected: 'WcXYZ' }
  ] as const)('H5 外部替换后更新占位文案，保留选区 [1,$end] 和方向 $direction', async ({ end, direction, expected }) => {
    const { wrapper, input, insert } = mountDelayedSender()
    await wrapper.setProps({ modelValue: 'WXYZ' })
    input.setSelectionRange(1, end, direction)
    await vi.advanceTimersByTimeAsync(15)
    await wrapper.setProps({ placeholder: '下一条' })
    await vi.advanceTimersByTimeAsync(15)
    expect(document.activeElement).toBe(input)
    expect([input.value, input.selectionStart, input.selectionEnd, input.selectionDirection]).toEqual(['WXYZ', 1, end, direction])
    insert('c')
    await vi.advanceTimersByTimeAsync(150)
    expect([input.value, wrapper.props('modelValue')]).toEqual([expected, expected])
    expect(wrapper.emitted('input')).toEqual([[expected]])
  })

  it.skipIf(!isH5).each(['前', '后'])('H5 合成期首次输入%s更新占位文案，不拼回旧稿或上报中间值', async (timing) => {
    const { wrapper, input, insert } = mountDelayedSender()
    await wrapper.setProps({ modelValue: '', loading: true })
    await vi.advanceTimersByTimeAsync(10)
    input.dispatchEvent(new Event('compositionstart', { bubbles: true }))
    if (timing === '后') insert('拼', true)
    await vi.advanceTimersByTimeAsync(5)
    await wrapper.setProps({ placeholder: '下一条' })
    await vi.advanceTimersByTimeAsync(15)
    expect(input.placeholder).toBe('输入')
    if (timing === '前') insert('拼', true)
    await vi.advanceTimersByTimeAsync(100)
    expect(input.value).toBe('拼')
    expect(wrapper.emitted('input')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    input.dispatchEvent(new Event('compositionend', { bubbles: true }))
    await vi.advanceTimersByTimeAsync(150)
    expect(input.placeholder).toBe('下一条')
    expect([input.value, wrapper.props('modelValue')]).toEqual(['拼', '拼'])
    expect(wrapper.emitted('input')).toEqual([['拼']])
    expect(wrapper.emitted('update:modelValue')).toEqual([['拼']])
  })

  it.skipIf(!isH5)('H5 迟到回调不能恢复已被父级清空的草稿，也不能提交被拒绝或替换的编辑', async () => {
    const wrapper = mount(WdSender, { props: { modelValue: 'a' } })
    const field = wrapper.getComponent(WdTextarea)
    const input = wrapper.get('textarea').element
    nativeEdit(input, 'ab')
    pressEnter(input)
    await wrapper.setProps({ modelValue: '' })
    field.vm.$emit('input', { value: 'ab' })
    await flushPromises()
    expect(wrapper.emitted('input')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(field.props('modelValue')).toBe('')
    await wrapper.setProps({ modelValue: 'a' })
    nativeEdit(input, 'ac')
    pressEnter(input)
    field.vm.$emit('input', { value: 'ac' })
    await flushPromises()
    expect(field.props('modelValue')).toBe('a')
    nativeEdit(input, 'ad')
    pressEnter(input)
    nativeEdit(input, 'ade')
    field.vm.$emit('input', { value: 'ad' })
    field.vm.$emit('input', { value: 'ade' })
    await wrapper.setProps({ modelValue: 'ade' })
    await nextTick()
    expect(wrapper.emitted('input')).toEqual([['ac'], ['ade']])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it.skipIf(!isH5).each([false, true])('H5 生成或禁用取消待发送意图，回填前已解除禁用：%s', async (reenabled) => {
    const wrapper = mount(WdSender, { props: { modelValue: 'a' } })
    const field = wrapper.getComponent(WdTextarea)
    const input = wrapper.get('textarea').element
    nativeEdit(input, 'ab')
    pressEnter(input)
    await wrapper.setProps({ loading: true })
    await wrapper.setProps({ loading: false })
    field.vm.$emit('input', { value: 'ab' })
    await wrapper.setProps({ modelValue: 'ab' })
    await nextTick()
    nativeEdit(input, 'abc')
    pressEnter(input)
    await wrapper.setProps({ disabled: true })
    if (reenabled) await wrapper.setProps({ disabled: false, placeholder: '下一条' })
    field.vm.$emit('input', { value: 'abc' })
    await flushPromises()
    if (!reenabled) await wrapper.setProps({ disabled: false })
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('input')).toEqual([['ab']])
    expect(field.props('modelValue')).toBe('ab')
    pressEnter(input)
    expect(wrapper.emitted('submit')).toEqual([[{ value: 'ab' }]])
  })

  it.skipIf(!isH5)('H5 快速回焦后忽略 Textarea 150ms 迟到 blur，保留 IME 与键盘高度', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSender, { props: { modelValue: draft, safeAreaBottom: 16 }, attachTo: document.body })
    const input = wrapper.get('textarea').element
    const field = wrapper.getComponent(WdTextarea)
    HTMLElement.prototype.focus.call(input)
    HTMLElement.prototype.blur.call(input)
    await vi.advanceTimersByTimeAsync(25)
    HTMLElement.prototype.focus.call(input)
    field.vm.$emit('keyboardheightchange', { height: 300 })
    input.dispatchEvent(new Event('compositionstart', { bubbles: true }))
    await vi.advanceTimersByTimeAsync(130)
    expect(document.activeElement).toBe(input)
    expect(field.emitted('blur')).toHaveLength(1)
    await wrapper.get(primary).trigger('click')
    expect.soft(wrapper.emitted('submit')).toBeUndefined()
    expect.soft(pressEnter(input)).toBe(true)
    expect.soft(wrapper.emitted('blur')).toBeUndefined()
    expect.soft((wrapper.element as HTMLElement).style.paddingBottom).toBe('300px')
    input.dispatchEvent(new Event('compositionend', { bubbles: true }))
    HTMLElement.prototype.blur.call(input)
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toHaveLength(1)
    expect((wrapper.element as HTMLElement).style.paddingBottom).toBe('16px')
  })

  it.skipIf(!isH5)('H5 回焦后再次失焦，只在最后一代 blur 到达时恢复安全区', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSender, { props: { safeAreaBottom: 16 }, attachTo: document.body })
    const input = wrapper.get('textarea').element
    const field = wrapper.getComponent(WdTextarea)
    const style = (wrapper.element as HTMLElement).style
    HTMLElement.prototype.focus.call(input)
    HTMLElement.prototype.blur.call(input)
    await vi.advanceTimersByTimeAsync(25)
    HTMLElement.prototype.focus.call(input)
    field.vm.$emit('keyboardheightchange', { height: 300 })
    await vi.advanceTimersByTimeAsync(35)
    HTMLElement.prototype.blur.call(input)
    await vi.advanceTimersByTimeAsync(100)
    expect(field.emitted('blur')).toHaveLength(1)
    expect(wrapper.emitted('blur')).toBeUndefined()
    expect(style.paddingBottom).toBe('300px')
    await vi.advanceTimersByTimeAsync(50)
    expect(field.emitted('blur')).toHaveLength(2)
    expect(wrapper.emitted('blur')).toEqual(field.emitted('blur')?.slice(1))
    expect(style.paddingBottom).toBe('16px')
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

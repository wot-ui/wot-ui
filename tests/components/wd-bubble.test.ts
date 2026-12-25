import { afterEach, describe, expect, test } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { compile, defineComponent, h, nextTick, ref } from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'
import { compile as compileScss } from 'sass'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import WdBubble from '@/uni_modules/wot-ui/components/wd-bubble/wd-bubble.vue'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'
import WdLoading from '@/uni_modules/wot-ui/components/wd-loading/wd-loading.vue'
import type { BubbleSlotProps } from '@/uni_modules/wot-ui/components/wd-bubble/types'

enableAutoUnmount(afterEach)

const BUBBLE_DIR = resolve('uni-app/src/uni_modules/wot-ui/components/wd-bubble')

function mountH5Bubble() {
  const require = createRequire(import.meta.url)
  const h5Require = createRequire(require.resolve('@dcloudio/uni-h5/package.json'))
  const runtime = readFileSync(h5Require.resolve('@dcloudio/uni-h5/dist/uni-h5.es.js'), 'utf8')
  const normalizer = runtime.slice(runtime.indexOf('function wrapperH5WxsEvent('), runtime.indexOf('function normalizeClickEvent('))
  const normalize = runInNewContext(`${normalizer}\n$nne`, {
    Event,
    KeyboardEvent,
    TouchEvent,
    CustomEvent,
    HTMLElement,
    extend: Object.assign,
    normalizeTarget: h5Require('@dcloudio/uni-shared').normalizeTarget,
    isBuiltInElement: (element: HTMLElement) => element.tagName.startsWith('UNI-')
  }) as (event: KeyboardEvent) => [KeyboardEvent]
  const { Button } = h5Require('@dcloudio/uni-h5')
  const normalized: KeyboardEvent[] = []
  const UniButton = defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      function onKeydown(event: KeyboardEvent) {
        const [wrapped] = normalize(event)
        normalized.push(wrapped)
        const handler = attrs.onKeydown as ((event: KeyboardEvent) => void) | undefined
        handler?.(wrapped)
      }
      return () => h(Button, { ...attrs, onKeydown }, slots)
    }
  })
  const { descriptor } = parse(readFileSync(resolve(BUBBLE_DIR, 'wd-bubble.vue'), 'utf8'))
  const render = compile(descriptor.template!.content.replace(/(<\/?)button\b/g, '$1UniButton'), {
    prefixIdentifiers: true,
    bindingMetadata: compileScript(descriptor, { id: 'wd-bubble' }).bindings
  })
  const H5Bubble = Object.assign({}, WdBubble, { render })
  const wrapper = mount(H5Bubble, {
    props: { content: '原文', copyable: true, retryable: true },
    global: { components: { UniButton } }
  })
  return { wrapper, normalized }
}

describe('WdBubble 角色、正文与空内容', () => {
  test('默认 assistant 渲染文章式正文、默认可选择且无背景类修饰', () => {
    const wrapper = mount(WdBubble, { props: { content: '你好，我是 AI' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-bubble', 'wd-bubble--assistant', 'wd-bubble--done']))
    expect(wrapper.attributes('data-role')).toBe('assistant')
    expect(wrapper.attributes('data-status')).toBe('done')
    expect(wrapper.attributes('data-bubble-key')).toBe('fallback:index:0')

    const body = wrapper.get('.wd-bubble__body')
    expect(body.classes()).toEqual(expect.arrayContaining(['wd-bubble__body', 'wd-bubble__body--assistant']))
    const text = wrapper.get('.wd-bubble__text')
    expect(text.text()).toBe('你好，我是 AI')
    expect(text.attributes('selectable')).toBe('true')
    expect(text.attributes('user-select')).toBe('true')
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__actions').exists()).toBe(false)
  })

  test('user 右对齐气泡默认不可选择，system 使用居中系统样式类', () => {
    const user = mount(WdBubble, { props: { role: 'user', content: '用户提问' } })
    expect(user.classes()).toContain('wd-bubble--user')
    expect(user.get('.wd-bubble__body').classes()).toContain('wd-bubble__body--user')
    expect(user.get('.wd-bubble__content').classes()).toContain('wd-bubble__content--user')
    expect(user.get('.wd-bubble__text').attributes('selectable')).toBe('false')
    expect(user.get('.wd-bubble__text').attributes('user-select')).toBe('false')

    const system = mount(WdBubble, { props: { role: 'system', content: '系统提示' } })
    expect(system.classes()).toContain('wd-bubble--system')
    expect(system.get('.wd-bubble__body').classes()).toContain('wd-bubble__body--system')
    expect(system.get('.wd-bubble__content').classes()).toContain('wd-bubble__content--system')
    expect(system.get('.wd-bubble__text').text()).toBe('系统提示')
  })

  test('空或纯空白 content 且无插槽时不渲染空正文气泡', () => {
    const empty = mount(WdBubble, { props: { content: '', copyable: true, retryable: true } })
    expect(empty.find('.wd-bubble__body').exists()).toBe(false)
    expect(empty.find('.wd-bubble__actions').exists()).toBe(false)

    const whitespace = mount(WdBubble, { props: { content: '   \n\t ' } })
    expect(whitespace.find('.wd-bubble__body').exists()).toBe(false)
    expect(whitespace.find('.wd-bubble__text').exists()).toBe(false)
  })

  test('只为 H5 text 转义反斜杠，真实换行、作用域和事件保留原文', async () => {
    const content = 'C:\\new\\note.txt\n\\\\host\\share\\'
    const wrapper = mount(WdBubble, {
      props: { content, copyable: true },
      slots: { avatar: (scope: BubbleSlotProps) => h('view', { class: 'raw' }, scope.content) }
    })
    const display = wrapper.get('.wd-bubble__text').element.textContent
    const h5 = (process.env.UNI_PLATFORM || 'h5') === 'h5'
    expect(display).toBe(h5 ? 'C:\\\\new\\\\note.txt\n\\\\\\\\host\\\\share\\\\' : content)
    expect(wrapper.get('.raw').element.textContent).toBe(content)
    await wrapper.get('.wd-bubble__action--copy').trigger('click')
    expect(wrapper.emitted('copy')![0][0]).toMatchObject({ content, text: content })
  })

  test('接口传入 null 正文时按空串处理，错误状态可重试', async () => {
    const wrapper = mount(WdBubble, { props: { content: null as unknown as string, copyable: true, retryable: true, status: 'error' } })
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(false)
    await wrapper.get('.wd-bubble__action--retry').trigger('click')
    expect(wrapper.emitted('retry')![0][0]).toMatchObject({ content: '' })
  })

  test('默认插槽覆盖 content 并接收完整作用域参数', () => {
    let captured: BubbleSlotProps | undefined
    const wrapper = mount(WdBubble, {
      props: { role: 'assistant', content: '正文占位', status: 'streaming', messageId: 'm-1' },
      slots: {
        default: (slotProps: BubbleSlotProps) => {
          captured = slotProps
          return h('view', { class: 'slot-body' }, '插槽正文')
        }
      }
    })
    expect(wrapper.find('.wd-bubble__text').exists()).toBe(false)
    expect(wrapper.get('.slot-body').text()).toBe('插槽正文')
    expect(captured).toEqual({
      messageId: 'm-1',
      messageKey: 'business:string:m-1',
      role: 'assistant',
      content: '正文占位',
      status: 'streaming',
      selectable: true,
      allowLongpressMenu: false
    })
  })
})

describe('WdBubble 稳定 ID 与长按契约', () => {
  test('messageId 保留数值 0 与字符串类型，缺失或无效值回退索引键', () => {
    const zero = mount(WdBubble, { props: { messageId: 0 } })
    expect(zero.attributes('data-bubble-key')).toBe('business:number:0')

    const text = mount(WdBubble, { props: { messageId: ' msg-7 ' } })
    expect(text.attributes('data-bubble-key')).toBe('business:string: msg-7 ')

    const blank = mount(WdBubble, { props: { messageId: '   ' } })
    expect(blank.attributes('data-bubble-key')).toBe('fallback:index:0')

    const nan = mount(WdBubble, { props: { messageId: Number.NaN } })
    expect(nan.attributes('data-bubble-key')).toBe('fallback:index:0')
  })

  test('长按正文仅在不可选择时发出 longpress，并携带快照和原始事件', async () => {
    const user = mount(WdBubble, { props: { role: 'user', content: '用户气泡', messageId: 12 } })
    await user.get('.wd-bubble__body').trigger('longpress')
    expect(user.emitted('longpress')).toHaveLength(1)
    expect(user.emitted('longpress')![0][0]).toEqual({
      messageId: 12,
      messageKey: 'business:number:12',
      role: 'user',
      content: '用户气泡',
      status: 'done'
    })
    expect((user.emitted('longpress')![0][1] as Event).type).toBe('longpress')

    const assistant = mount(WdBubble, { props: { content: '助手文章' } })
    await assistant.get('.wd-bubble__body').trigger('longpress')
    expect(assistant.emitted('longpress')).toBeUndefined()
    expect(assistant.get('.wd-bubble__text').attributes('selectable')).toBe('true')
  })

  test('显式 selectable 覆盖角色默认值并同步影响可选择性与长按事件', async () => {
    const assistant = mount(WdBubble, { props: { content: '可选正文', selectable: false } })
    expect(assistant.get('.wd-bubble__text').attributes('selectable')).toBe('false')
    await assistant.get('.wd-bubble__body').trigger('longpress')
    expect(assistant.emitted('longpress')).toHaveLength(1)

    const user = mount(WdBubble, { props: { role: 'user', content: '用户正文', selectable: true } })
    expect(user.get('.wd-bubble__text').attributes('selectable')).toBe('true')
    await user.get('.wd-bubble__body').trigger('longpress')
    expect(user.emitted('longpress')).toBeUndefined()
  })
})

describe('WdBubble 状态呈现与受控更新', () => {
  test('复用实例时按最新角色、正文和业务 ID 发事件，旧快照不变', async () => {
    const wrapper = mount(WdBubble, { props: { role: 'user', messageId: 0, content: '问题', copyable: true } })
    await wrapper.get('.wd-bubble__body').trigger('longpress')
    await wrapper.setProps({ role: 'assistant', messageId: '0', content: '<b>回答</b>', status: 'streaming' })
    const text = wrapper.get('.wd-bubble__text')
    expect(text.classes()).toContain('wd-bubble__text--selectable')
    expect(text.text()).toBe('<b>回答</b>')
    expect(text.find('b').exists()).toBe(false)
    await wrapper.get('.wd-bubble__body').trigger('longpress')
    expect(wrapper.emitted('longpress')).toHaveLength(1)
    expect(wrapper.emitted('longpress')![0][0]).toMatchObject({ messageId: 0, messageKey: 'business:number:0', content: '问题', role: 'user' })
    await wrapper.setProps({ status: 'done', copyText: '回答' })
    await wrapper.get('.wd-bubble__action--copy').trigger('click')
    expect(wrapper.emitted('copy')![0][0]).toEqual({
      messageId: '0',
      messageKey: 'business:string:0',
      role: 'assistant',
      content: '<b>回答</b>',
      status: 'done',
      text: '回答'
    })
  })

  test('pending 与 streaming 展示 Loading，保留局部正文并阻断操作', async () => {
    const wrapper = mount(WdBubble, {
      props: { content: '部分回答', status: 'pending', copyable: true, retryable: true }
    })
    expect(wrapper.getComponent(WdLoading).props('inheritColor')).toBe(true)
    expect(wrapper.getComponent(WdLoading).props('size')).toBe('var(--wot-n-16, 16px)')
    expect(wrapper.get('.wd-bubble__status').classes()).toEqual(expect.arrayContaining(['wd-bubble__status--pending', 'wd-bubble__status--attached']))
    expect(wrapper.get('.wd-bubble__text').text()).toBe('部分回答')
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__action--retry').exists()).toBe(false)

    await wrapper.setProps({ status: 'streaming' })
    expect(wrapper.classes()).toContain('wd-bubble--streaming')
    expect(wrapper.get('.wd-bubble__status').classes()).toContain('wd-bubble__status--streaming')
    expect(wrapper.findComponent(WdLoading).exists()).toBe(true)
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(false)
  })

  test('空内容的 pending 仍渲染正文壳与 Loading，不附加正文间距类', () => {
    const wrapper = mount(WdBubble, { props: { status: 'pending' } })
    expect(wrapper.find('.wd-bubble__body').exists()).toBe(true)
    expect(wrapper.get('.wd-bubble__status').classes()).toContain('wd-bubble__status--pending')
    expect(wrapper.get('.wd-bubble__status').classes()).not.toContain('wd-bubble__status--attached')
    expect(wrapper.findComponent(WdLoading).exists()).toBe(true)
  })

  test('error 无论是否有正文都展示错误图标，允许重试但点击不改写受控状态', async () => {
    const empty = mount(WdBubble, {
      props: { role: 'assistant', status: 'error', retryable: true, messageId: 7 }
    })
    expect(empty.find('.wd-bubble__body').exists()).toBe(true)
    expect(empty.get('.wd-bubble__status').classes()).toContain('wd-bubble__status--error')
    expect(empty.find('.wd-bubble__status').classes()).not.toContain('wd-bubble__status--attached')
    const icon = empty.getComponent(WdIcon)
    expect(icon.props('name')).toBe('close-circle')
    expect(empty.findComponent(WdLoading).exists()).toBe(false)

    await empty.get('.wd-bubble__action--retry').trigger('click')
    expect(empty.emitted('retry')).toHaveLength(1)
    expect(empty.emitted('retry')![0][0]).toEqual({
      messageId: 7,
      messageKey: 'business:number:7',
      role: 'assistant',
      content: '',
      status: 'error'
    })
    expect(empty.props('status')).toBe('error')
    expect(empty.classes()).toContain('wd-bubble--error')
  })

  test('stopped 以停止图标区分，正文仍可选择复制和重试', () => {
    const wrapper = mount(WdBubble, {
      props: {
        content: '已停止回答',
        status: 'stopped',
        copyable: true,
        retryable: true,
        messageId: 'stopped-1'
      }
    })
    expect(wrapper.get('.wd-bubble__status').classes()).toEqual(expect.arrayContaining(['wd-bubble__status--stopped', 'wd-bubble__status--attached']))
    expect(wrapper.getComponent(WdIcon).props('name')).toBe('stop')
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(true)
    expect(wrapper.find('.wd-bubble__action--retry').exists()).toBe(true)
  })

  test('done/idle 不渲染额外状态图标，setProps 切换状态即时更新', async () => {
    const wrapper = mount(WdBubble, { props: { content: '完成', status: 'done' } })
    expect(wrapper.find('.wd-bubble__status').exists()).toBe(false)
    await wrapper.setProps({ status: 'idle' })
    expect(wrapper.classes()).toContain('wd-bubble--idle')
    expect(wrapper.find('.wd-bubble__status').exists()).toBe(false)
    await wrapper.setProps({ status: 'error' })
    expect(wrapper.getComponent(WdIcon).props('name')).toBe('close-circle')
  })
})

describe('WdBubble 复制、重试、插槽与外观覆盖', () => {
  test.skipIf((process.env.UNI_PLATFORM || 'h5') !== 'h5')('锁定 uni-h5 的 uni-button 归一化后仍只激活一次，并清理原生监听', async () => {
    const { wrapper, normalized } = mountH5Bubble()
    await nextTick()
    const press = (button: Element, options: KeyboardEventInit) => {
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...options })
      button.dispatchEvent(event)
      return event.defaultPrevented
    }
    const copy = wrapper.get('uni-button.wd-bubble__action--copy')
    expect(copy.attributes('aria-label')).toBe('复制消息')
    expect(press(copy.element, {})).toBe(true)
    expect(press(copy.element, { repeat: true })).toBe(true)
    press(copy.element, { isComposing: true })
    expect(normalized.map((event) => [event.key, event.repeat, event.isComposing])).toEqual(Array(3).fill(['Enter', undefined, undefined]))
    expect(wrapper.emitted('copy')).toHaveLength(1)
    expect(press(copy.element, { keyCode: 229 })).toBe(false)
    await copy.trigger('click')
    expect(wrapper.emitted('copy')).toHaveLength(2)
    await wrapper.setProps({ copyable: false })
    expect(press(copy.element, {})).toBe(false)
    await wrapper.setProps({ copyable: true })
    expect(press(wrapper.get('.wd-bubble__action--copy').element, { key: ' ' })).toBe(true)
    expect(wrapper.emitted('copy')).toHaveLength(3)
    const retry = wrapper.get('.wd-bubble__action--retry').element
    expect(press(retry, { key: ' ' })).toBe(true)
    expect(wrapper.emitted('retry')).toHaveLength(1)
    wrapper.unmount()
    expect(press(retry, {})).toBe(false)
  })

  test('具名按钮支持 Enter 和空格，忽略重复按键和其他按键', async () => {
    const wrapper = mount(WdBubble, { props: { content: '原文', copyable: true, retryable: true } })
    for (const [action, label, key] of [
      ['copy', '复制消息', 'Enter'],
      ['retry', '重试', ' ']
    ]) {
      const button = wrapper.get(`button.wd-bubble__action--${action}`)
      expect(button.attributes('aria-label')).toBe(label)
      expect(button.attributes('tabindex')).toBe('0')
      expect(button.attributes('role')).toBe('button')
      expect(button.getComponent(WdIcon).props('size')).toBe('var(--wot-n-16, 16px)')
      await button.trigger('keydown', { key: 'Tab' })
      await button.trigger('keydown', { key, isComposing: true })
      await button.trigger('keydown', { key, repeat: true })
      const activate = new KeyboardEvent('keydown', { key, cancelable: true })
      button.element.dispatchEvent(activate)
      expect(activate.defaultPrevented).toBe(true)
      expect(wrapper.emitted(action)).toHaveLength(1)
    }
  })

  test('数字 0 切换到字符串 0 后拒绝旧点击和长按，当前节点仍能触发', async () => {
    const wrapper = mount(WdBubble, { props: { messageId: 0, role: 'user', content: '旧', copyable: true, retryable: true } })
    const triggers = ['.wd-bubble__action--copy', '.wd-bubble__action--retry', '.wd-bubble__body']
    const previous = triggers.map((selector) => wrapper.get(selector))
    await wrapper.setProps({ messageId: '0', content: '新' })
    for (const [index, name] of ['copy', 'retry', 'longpress'].entries()) {
      const type = name === 'longpress' ? 'longpress' : 'click'
      await previous[index].trigger(type)
      expect(wrapper.emitted(name)).toBeUndefined()
      const current = wrapper.get(triggers[index])
      expect(current.attributes('data-bubble-key')).toBe('business:string:0')
      current.element.setAttribute('data-bubble-key', 'business:number:0')
      await current.trigger(type)
      expect(wrapper.emitted(name)).toBeUndefined()
      current.element.setAttribute('data-bubble-key', 'business:string:0')
      await current.trigger(type)
      expect(wrapper.emitted(name)![0][0]).toMatchObject({ messageId: '0', content: '新' })
    }
  })

  test('微信延迟操作保留触发时的数据集，消息键或权限恢复后旧操作仍失效', async () => {
    const wrapper = mount(WdBubble, {
      attachTo: document.body,
      props: { messageId: 0, role: 'user', content: '原文', copyable: true, retryable: true }
    })
    const capture = () => {
      const triggers = ['.wd-bubble__action--copy', '.wd-bubble__action--retry', '.wd-bubble__body']
      return triggers.map((selector) => {
        const element = wrapper.get<HTMLElement>(selector).element
        const event = new Event(selector.endsWith('body') ? 'longpress' : 'click')
        Object.defineProperty(event, 'currentTarget', { value: { dataset: { ...element.dataset } } })
        return () => element.dispatchEvent(event)
      })
    }
    const previousMessage = capture()
    await wrapper.setProps({ messageId: '0' })
    await wrapper.setProps({ messageId: 0 })
    previousMessage.forEach((fire) => fire())
    const revoked = capture()
    await wrapper.setProps({ copyable: false, retryable: false, selectable: true })
    await wrapper.setProps({ copyable: true, retryable: true, selectable: false })
    revoked.forEach((fire) => fire())
    const pending = capture()
    await wrapper.setProps({ status: 'pending' })
    await wrapper.setProps({ status: 'done', content: '新消息' })
    pending.forEach((fire) => fire())
    const copy = wrapper.get<HTMLElement>('.wd-bubble__action--copy').element
    copy.focus()
    const previousText = capture()
    await wrapper.setProps({ content: '最新正文' })
    expect(document.activeElement).toBe(copy)
    previousText.forEach((fire) => fire())
    const current = capture()
    await wrapper.setProps({ customClass: 'highlight' })
    current.forEach((fire) => fire())
    for (const name of ['copy', 'retry', 'longpress']) {
      expect(wrapper.emitted(name)).toHaveLength(1)
      expect(wrapper.emitted(name)![0][0]).toMatchObject({ messageId: 0, content: '最新正文' })
    }
  })

  test('延迟到达的点击重新校验忙碌、权限、可复制文本和正文可见性', async () => {
    const wrapper = mount(WdBubble, { props: { role: 'user', content: '原文', copyable: true, retryable: true } })
    const copy = wrapper.get('.wd-bubble__action--copy')
    const retry = wrapper.get('.wd-bubble__action--retry')
    const body = wrapper.get('.wd-bubble__body')
    await wrapper.setProps({ status: 'pending', content: '' })
    await copy.trigger('click')
    await retry.trigger('click')
    await body.trigger('longpress')
    await wrapper.setProps({ status: 'streaming', content: '片段' })
    await copy.trigger('click')
    await retry.trigger('click')
    await wrapper.setProps({ status: 'done', copyable: false, retryable: false, selectable: true })
    await copy.trigger('click')
    await retry.trigger('click')
    await body.trigger('longpress')
    await wrapper.setProps({ copyable: true, retryable: true, copyText: '   ' })
    await copy.trigger('click')
    await wrapper.setProps({ content: '', copyText: '外部文字', selectable: false })
    await copy.trigger('click')
    await retry.trigger('click')
    await body.trigger('longpress')
    for (const name of ['copy', 'retry', 'longpress']) expect(wrapper.emitted(name)).toBeUndefined()
  })

  test('actions 插槽接管后不响应延迟到达的内置操作', async () => {
    const custom = ref(false)
    const parent = mount(() => h(WdBubble, { content: '原文', copyable: true, retryable: true }, custom.value ? { actions: () => h('view') } : {}))
    const bubble = parent.getComponent(WdBubble)
    const copy = bubble.get('.wd-bubble__action--copy')
    const retry = bubble.get('.wd-bubble__action--retry')
    custom.value = true
    await nextTick()
    expect(bubble.find('.wd-bubble__action').exists()).toBe(false)
    await copy.trigger('click')
    await retry.trigger('click')
    custom.value = false
    await nextTick()
    expect(bubble.find('.wd-bubble__action').exists()).toBe(true)
    await copy.trigger('click')
    await retry.trigger('click')
    expect(bubble.emitted('copy')).toBeUndefined()
    expect(bubble.emitted('retry')).toBeUndefined()
  })

  test('copyable 仅在非忙碌且有可复制文本时展示，copy 仅发出事件与文本', async () => {
    const wrapper = mount(WdBubble, {
      props: { content: '复制我', copyable: true, messageId: 'copy-1' }
    })
    const copy = wrapper.get('.wd-bubble__action--copy')
    await copy.trigger('click')
    expect(wrapper.emitted('copy')).toHaveLength(1)
    expect(wrapper.emitted('copy')![0][0]).toEqual({
      messageId: 'copy-1',
      messageKey: 'business:string:copy-1',
      role: 'assistant',
      content: '复制我',
      status: 'done',
      text: '复制我'
    })
    expect(wrapper.emitted('longpress')).toBeUndefined()

    const override = mount(WdBubble, { props: { content: '原文', copyText: '复制文本', copyable: true } })
    await override.get('.wd-bubble__action--copy').trigger('click')
    expect(override.emitted('copy')![0][0]).toMatchObject({ content: '原文', text: '复制文本' })

    await wrapper.setProps({ status: 'streaming' })
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(false)
  })

  test('copyable 在空正文且无 copyText 时不渲染复制按钮', () => {
    const empty = mount(WdBubble, { props: { content: '', copyable: true } })
    expect(empty.find('.wd-bubble__action--copy').exists()).toBe(false)

    const slotOnly = mount(WdBubble, {
      props: { copyable: true },
      slots: { default: () => h('text', '插槽内容') }
    })
    expect(slotOnly.find('.wd-bubble__action--copy').exists()).toBe(false)

    const slotWithCopyText = mount(WdBubble, {
      props: { copyable: true, copyText: '业务提供的复制文本' },
      slots: { default: () => h('text', '插槽内容') }
    })
    expect(slotWithCopyText.find('.wd-bubble__action--copy').exists()).toBe(true)
  })

  test('avatar 与 actions 插槽可替换默认结构且接收作用域参数', () => {
    let captured: BubbleSlotProps | undefined
    const wrapper = mount(WdBubble, {
      props: {
        role: 'user',
        content: '带头像',
        messageId: 0,
        copyable: true,
        retryable: true
      },
      slots: {
        avatar: (slotProps: BubbleSlotProps) => {
          captured = slotProps
          return h('view', { class: 'slot-avatar' }, '头像')
        },
        actions: (scope: BubbleSlotProps) => h('view', { class: 'slot-actions' }, `${scope.messageKey} · ${scope.status}`)
      }
    })
    expect(wrapper.get('.wd-bubble__avatar').classes()).toContain('wd-bubble__avatar--user')
    expect(wrapper.get('.slot-avatar').text()).toBe('头像')
    expect(wrapper.get('.slot-actions').text()).toBe('business:number:0 · done')
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__action--retry').exists()).toBe(false)
    expect(captured).toMatchObject({
      messageId: 0,
      messageKey: 'business:number:0',
      role: 'user',
      content: '带头像',
      status: 'done',
      selectable: false,
      allowLongpressMenu: true
    })
  })

  test('自定义插槽暂时不输出节点时，不回显原文或内置操作', () => {
    const wrapper = mount(WdBubble, {
      props: { content: '未渲染的原文', status: 'error', copyable: true, retryable: true },
      slots: { default: () => null, actions: () => null }
    })
    expect(wrapper.find('.wd-bubble__text').exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__action').exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__status--error').exists()).toBe(true)
  })

  test('customClass 与 customStyle 落到根节点', () => {
    const wrapper = mount(WdBubble, {
      props: { content: '外观', customClass: 'page-bubble', customStyle: 'opacity:0.5;' }
    })
    expect(wrapper.classes()).toContain('page-bubble')
    expect((wrapper.element as HTMLElement).style.opacity).toBe('0.5')
  })

  test('SCSS 编译产物使用 Wot 主题变量，用户气泡填充、助手无背景并在深色变量下可切换', () => {
    const { css } = compileScss(resolve(BUBBLE_DIR, 'index.scss'))
    expect(css).toContain('.wd-bubble__body--user')
    expect(css).toContain('background-color: var(--wot-bubble-user-bg, var(--wot-filled-content')
    expect(css).toContain('color: var(--wot-bubble-user-color, var(--wot-text-main')
    expect(css).toContain('.wd-bubble__body--assistant')
    expect(css).toMatch(/\.wd-bubble__body--assistant\s*\{[^}]*background-color: transparent/)
    expect(css).toContain('border-radius: var(--wot-bubble-user-radius, var(--wot-radius-super-large')
    expect(css).toContain('font-size: var(--wot-bubble-body-font-size, var(--wot-typography-body-size-extra-large')
    expect(css).toContain('white-space: pre-wrap')
    expect(css).toMatch(/\.wd-bubble__text--selectable\s*\{[^}]*user-select: text/)
    expect(css).toMatch(/\.wd-bubble__status--streaming\s*\{[^}]*--wot-bubble-loading-color/)
    expect(css).toContain('.wd-bubble__status--error')
    expect(css).toContain('--wot-danger-main')
    const theme = compileScss(resolve('uni-app/src/uni_modules/wot-ui/styles/theme/index.scss'))
    const dark = theme.css.match(/\.wot-theme-dark[^{]*\{([^}]+)\}/)?.[1]
    expect(dark).toContain('--wot-filled-content: var(--wot-coolgrey-9)')
    expect(dark).toContain('--wot-text-main: var(--wot-coolgrey-1)')
  })
})

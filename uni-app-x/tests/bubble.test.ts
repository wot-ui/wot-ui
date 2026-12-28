import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdBubble from '../uni_modules/wot-ui-x/components/wd-bubble/wd-bubble.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import type { BubbleSlotProps } from '../uni_modules/wot-ui-x/components/wd-bubble/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const lightTokens = resolveTheme('light')
const darkTokens = resolveTheme('dark')

function css(element: Element, property: string): string {
  return (element as HTMLElement).style.getPropertyValue(property)
}

function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

describe('Bubble 角色、正文与空内容', () => {
  it('默认 assistant 使用文章式无背景正文与具体主题令牌，默认可选择', () => {
    const wrapper = mount(WdBubble, { props: { content: '你好，我是 AI' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['wd-bubble', 'wd-bubble--assistant', 'wd-bubble--done']))
    expect(wrapper.attributes('data-role')).toBe('assistant')
    expect(wrapper.attributes('data-status')).toBe('done')
    expect(wrapper.attributes('data-bubble-key')).toBe('fallback:index:0')

    const body = wrapper.get('.wd-bubble__body').element
    expect(wrapper.get('.wd-bubble__body').classes()).toContain('wd-bubble__body--assistant')
    expect(css(body, 'background-color')).toBe(normalize('background-color', 'transparent'))
    expect(css(body, 'color')).toBe(normalize('color', lightTokens['text-main']))
    expect(css(body, 'font-size')).toBe(lightTokens['typography-body-size-extra-large'])
    expect(css(body, 'line-height')).toBe(lightTokens['typography-body-line-height-size-extra-large'])
    expect(css(body, 'border-radius')).toBe('0px')
    expect(css(body, 'padding-top')).toBe('0px')

    const text = wrapper.get('.wd-bubble__text')
    expect(text.text()).toBe('你好，我是 AI')
    expect(text.attributes('selectable')).toBe('true')
    expect(text.attributes('user-select')).toBe('true')
    expect(css(text.element, 'color')).toBe(normalize('color', lightTokens['text-main']))
    expect(css(text.element, 'font-size')).toBe(lightTokens['typography-body-size-extra-large'])
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__actions').exists()).toBe(false)
  })

  it('user 使用填充气泡与右对齐修改变量，默认不可选择', () => {
    const wrapper = mount(WdBubble, { props: { role: 'user', content: '用户提问' } })
    expect(wrapper.classes()).toContain('wd-bubble--user')
    expect(wrapper.get('.wd-bubble__content').classes()).toContain('wd-bubble__content--user')
    expect(wrapper.get('.wd-bubble__body').classes()).toContain('wd-bubble__body--user')
    const body = wrapper.get('.wd-bubble__body').element
    expect(css(body, 'background-color')).toBe(normalize('background-color', lightTokens['filled-content']))
    expect(css(body, 'color')).toBe(normalize('color', lightTokens['text-main']))
    expect(css(body, 'border-radius')).toBe(lightTokens['radius-super-large'])
    expect(css(body, 'padding-top')).toBe(lightTokens['padding-main'])
    expect(css(body, 'padding-bottom')).toBe(lightTokens['padding-main'])
    expect(css(body, 'padding-left')).toBe(lightTokens['padding-extra-loose'])
    expect(css(body, 'padding-right')).toBe(lightTokens['padding-extra-loose'])
    expect(wrapper.get('.wd-bubble__text').attributes('selectable')).toBe('false')
    expect(wrapper.get('.wd-bubble__text').attributes('user-select')).toBe('false')
  })

  it('system 渲染居中弱化信息条并使用次要文字色与较小字号', () => {
    const wrapper = mount(WdBubble, { props: { role: 'system', content: '系统提示' } })
    expect(wrapper.classes()).toContain('wd-bubble--system')
    expect(wrapper.get('.wd-bubble__content').classes()).toContain('wd-bubble__content--system')
    expect(wrapper.get('.wd-bubble__body').classes()).toContain('wd-bubble__body--system')
    const body = wrapper.get('.wd-bubble__body').element
    expect(css(body, 'background-color')).toBe(normalize('background-color', lightTokens['filled-content']))
    expect(css(body, 'color')).toBe(normalize('color', lightTokens['text-secondary']))
    expect(css(body, 'font-size')).toBe(lightTokens['typography-body-size-main'])
    expect(css(body, 'line-height')).toBe(lightTokens['typography-body-line-height-size-main'])
    expect(css(body, 'border-radius')).toBe(lightTokens['radius-large'])
    expect(css(body, 'padding-top')).toBe(lightTokens['spacing-tight'])
    expect(css(body, 'padding-left')).toBe(lightTokens['padding-loose'])
    const text = wrapper.get('.wd-bubble__text').element
    expect(css(text, 'color')).toBe(normalize('color', lightTokens['text-secondary']))
    expect(css(text, 'font-size')).toBe(lightTokens['typography-body-size-main'])
  })

  it('空或纯空白正文且无插槽时不渲染正文壳；插槽优先并收到完整作用域参数', () => {
    const empty = mount(WdBubble, { props: { content: '', copyable: true, retryable: true } })
    expect(empty.find('.wd-bubble__body').exists()).toBe(false)
    expect(empty.find('.wd-bubble__actions').exists()).toBe(false)
    const whitespace = mount(WdBubble, { props: { content: ' \n\t ' } })
    expect(whitespace.find('.wd-bubble__body').exists()).toBe(false)

    let captured: BubbleSlotProps | undefined
    const slot = mount(WdBubble, {
      props: { role: 'assistant', content: '正文占位', status: 'streaming', messageId: 'm-1' },
      slots: {
        default: (slotProps: BubbleSlotProps) => {
          captured = slotProps
          return h('text', { class: 'slot-body' }, '插槽正文')
        }
      }
    })
    expect(slot.find('.wd-bubble__text').exists()).toBe(false)
    expect(slot.get('.slot-body').text()).toBe('插槽正文')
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

describe('Bubble 稳定 ID 与长按契约', () => {
  it('messageId 保留 0 和字符串类型，空值与非有限值回退索引键', () => {
    expect(mount(WdBubble, { props: { messageId: 0 } }).attributes('data-bubble-key')).toBe('business:number:0')
    expect(mount(WdBubble, { props: { messageId: ' msg-7 ' } }).attributes('data-bubble-key')).toBe('business:string: msg-7 ')
    expect(mount(WdBubble, { props: { messageId: '   ' } }).attributes('data-bubble-key')).toBe('fallback:index:0')
    expect(mount(WdBubble, { props: { messageId: Number.NaN } }).attributes('data-bubble-key')).toBe('fallback:index:0')
  })

  it('长按正文仅在 allowLongpressMenu 时发出 longpress 快照与原始事件', async () => {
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

  it('显式 selectable 覆盖角色默认值并同步到长按门控', async () => {
    const assistant = mount(WdBubble, { props: { content: '可选正文', selectable: false } })
    expect(assistant.get('.wd-bubble__text').attributes('selectable')).toBe('false')
    expect(assistant.get('.wd-bubble__text').attributes('user-select')).toBe('false')
    await assistant.get('.wd-bubble__body').trigger('longpress')
    expect(assistant.emitted('longpress')).toHaveLength(1)

    const user = mount(WdBubble, { props: { role: 'user', content: '用户正文', selectable: true } })
    expect(user.get('.wd-bubble__text').attributes('selectable')).toBe('true')
    await user.get('.wd-bubble__body').trigger('longpress')
    expect(user.emitted('longpress')).toBeUndefined()
  })
})

describe('Bubble 状态、复制与重试', () => {
  it.each([
    ['copy', 'Enter'],
    ['retry', ' ']
  ])('isComposing 为 false 时仍将 keyCode 229 留给输入法，不触发 %s', (action, key) => {
    const wrapper = mount(WdBubble, { props: { content: '原文', copyable: true, retryable: true } })
    const button = wrapper.get(`button.wd-bubble__action--${action}`)
    const event = new KeyboardEvent('keydown', { key, keyCode: 229, isComposing: false, bubbles: true, cancelable: true })
    button.element.dispatchEvent(event)
    expect(wrapper.emitted(action)).toBeUndefined()
    expect(event.defaultPrevented).toBe(false)
  })

  it('原生按钮与图标同层，有名称、可聚焦，Enter 和空格不重复触发', async () => {
    const wrapper = mount(WdBubble, { props: { content: '原文', copyable: true, retryable: true } })
    for (const [action, label, key] of [
      ['copy', '复制消息', 'Enter'],
      ['retry', '重试', ' ']
    ]) {
      const button = wrapper.get(`button.wd-bubble__action--${action}`)
      expect(button.attributes('aria-label')).toBe(label)
      expect(button.attributes('tabindex')).toBe('0')
      expect(button.attributes('role')).toBe('button')
      expect(button.element.children).toHaveLength(0)
      expect(button.text()).toBe(label)
      expect(button.element.previousElementSibling?.getAttribute('aria-hidden')).toBe('true')
      await button.trigger('keydown', { key: 'Tab' })
      await button.trigger('keydown', { key, isComposing: true })
      await button.trigger('keydown', { key, repeat: true })
      const activate = new KeyboardEvent('keydown', { key, cancelable: true })
      button.element.dispatchEvent(activate)
      expect(activate.defaultPrevented).toBe(true)
      expect(wrapper.emitted(action)).toHaveLength(1)
    }
  })

  it('数字 0 切换到字符串 0 后拒绝旧点击和长按，当前节点仍能触发', async () => {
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

  it('延迟点击或长按不能跨消息键往返、权限恢复和同键正文替换', async () => {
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

  it('兼容 Map dataset、kebab-case 与 getAttribute，并 fail-closed 拦截无元数据/过期/卸载事件', async () => {
    const dispatchWithTarget = (element: Element, type: 'click' | 'longpress' | 'keydown', currentTarget: unknown, init?: KeyboardEventInit) => {
      const event = type === 'keydown' ? new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }) : new Event(type)
      Object.defineProperty(event, 'currentTarget', { value: currentTarget, configurable: true })
      element.dispatchEvent(event)
    }

    const getVeiHandler = (element: Element, key: 'onClick' | 'onLongpress') => {
      const record = element as unknown as Record<PropertyKey, unknown>
      const sym = Object.getOwnPropertySymbols(element).find((item) => String(item).includes('vei'))
      const vei = (sym ? record[sym] : record._vei) as Record<string, { value?: (event: unknown) => void }> | undefined
      return vei?.[key]?.value
    }

    const wrapper = mount(WdBubble, {
      attachTo: document.body,
      props: { messageId: 'm-1', role: 'user', content: '原文', copyable: true, retryable: true }
    })
    const copyEl = wrapper.get('.wd-bubble__action--copy').element
    const retryEl = wrapper.get('.wd-bubble__action--retry').element
    const bodyEl = wrapper.get('.wd-bubble__body').element
    const currentKey = copyEl.getAttribute('data-bubble-key')!
    const currentVersion = copyEl.getAttribute('data-bubble-version')!
    const staleVersion = String(Number(currentVersion) + 1)

    const cases: Array<{ name: string; validTarget: unknown; staleTarget: unknown }> = [
      {
        name: 'Map dataset',
        validTarget: {
          dataset: new Map<string, string>([
            ['bubbleKey', currentKey],
            ['bubbleVersion', currentVersion]
          ])
        },
        staleTarget: {
          dataset: new Map<string, string>([
            ['bubbleKey', currentKey],
            ['bubbleVersion', staleVersion]
          ])
        }
      },
      {
        name: 'kebab-case dataset',
        validTarget: { dataset: { 'data-bubble-key': currentKey, 'data-bubble-version': currentVersion } },
        staleTarget: { dataset: { 'data-bubble-key': currentKey, 'data-bubble-version': staleVersion } }
      },
      {
        name: 'getAttribute only',
        validTarget: {
          getAttribute: (attr: string) => (attr === 'data-bubble-key' ? currentKey : attr === 'data-bubble-version' ? currentVersion : null)
        },
        staleTarget: {
          getAttribute: (attr: string) =>
            attr === 'data-bubble-key' ? 'business:string:other' : attr === 'data-bubble-version' ? currentVersion : null
        }
      }
    ]

    for (const [index, item] of cases.entries()) {
      dispatchWithTarget(copyEl, 'click', item.staleTarget)
      dispatchWithTarget(retryEl, 'click', item.staleTarget)
      dispatchWithTarget(bodyEl, 'longpress', item.staleTarget)
      dispatchWithTarget(copyEl, 'keydown', item.staleTarget, { key: 'Enter' })
      expect(wrapper.emitted('copy') ?? [], `${item.name} stale copy`).toHaveLength(index * 2)
      expect(wrapper.emitted('retry') ?? [], `${item.name} stale retry`).toHaveLength(index)
      expect(wrapper.emitted('longpress') ?? [], `${item.name} stale longpress`).toHaveLength(index)

      dispatchWithTarget(copyEl, 'click', item.validTarget)
      dispatchWithTarget(retryEl, 'click', item.validTarget)
      dispatchWithTarget(bodyEl, 'longpress', item.validTarget)
      dispatchWithTarget(copyEl, 'keydown', item.validTarget, { key: ' ' })
      expect(wrapper.emitted('copy') ?? [], `${item.name} valid copy`).toHaveLength(index * 2 + 2)
      expect(wrapper.emitted('retry') ?? [], `${item.name} valid retry`).toHaveLength(index + 1)
      expect(wrapper.emitted('longpress') ?? [], `${item.name} valid longpress`).toHaveLength(index + 1)
    }

    const expectedCopyCount = cases.length * 2
    const expectedRetryCount = cases.length
    const expectedLongpressCount = cases.length

    // 单字段缺失与完全无元数据在当前节点上都必须 fail-closed 拒绝
    for (const target of [{ dataset: { bubbleKey: currentKey } }, { dataset: { bubbleVersion: currentVersion } }, null, {}]) {
      dispatchWithTarget(copyEl, 'click', target)
      dispatchWithTarget(retryEl, 'click', target)
      dispatchWithTarget(bodyEl, 'longpress', target)
      dispatchWithTarget(copyEl, 'keydown', target, { key: 'Enter' })
    }
    expect(wrapper.emitted('copy') ?? []).toHaveLength(expectedCopyCount)
    expect(wrapper.emitted('retry') ?? []).toHaveLength(expectedRetryCount)
    expect(wrapper.emitted('longpress') ?? []).toHaveLength(expectedLongpressCount)

    // 真实 SFC 场景：消息键切换、旧 DOM/旧 handler 保留、流式替换、往返切换、权限恢复后，无元数据事件不得作用于新消息
    const lifecycleEvents: string[] = []
    const lifecycle = mount(WdBubble, {
      attachTo: document.body,
      props: {
        messageId: 0,
        role: 'user',
        content: '旧消息',
        status: 'done',
        copyable: true,
        retryable: true,
        onCopy: (payload) => lifecycleEvents.push(`copy:${payload.messageKey}:${payload.content}`),
        onRetry: (payload) => lifecycleEvents.push(`retry:${payload.messageKey}:${payload.content}`),
        onLongpress: (payload) => lifecycleEvents.push(`longpress:${payload.messageKey}:${payload.content}`)
      }
    })
    const oldCopy = lifecycle.get('.wd-bubble__action--copy').element
    const oldRetry = lifecycle.get('.wd-bubble__action--retry').element
    const oldBody = lifecycle.get('.wd-bubble__body').element
    const oldCopyHandler = getVeiHandler(oldCopy, 'onClick')
    const oldBodyHandler = getVeiHandler(oldBody, 'onLongpress')
    expect(oldCopyHandler).toBeTypeOf('function')
    expect(oldBodyHandler).toBeTypeOf('function')

    await lifecycle.setProps({ messageId: '0', content: '新消息' })
    dispatchWithTarget(oldCopy, 'click', null)
    dispatchWithTarget(oldRetry, 'click', {})
    dispatchWithTarget(oldBody, 'longpress', null)
    oldCopyHandler!({ currentTarget: null, stopPropagation() {} })
    oldBodyHandler!({ currentTarget: {}, stopPropagation() {} })
    expect(lifecycleEvents, 'old DOM/handler after messageId 0 -> "0"').toEqual([])

    const liveCopy = lifecycle.get('.wd-bubble__action--copy').element
    const liveCopyHandlerBeforeStream = getVeiHandler(liveCopy, 'onClick')
    expect(liveCopyHandlerBeforeStream).toBeTypeOf('function')
    await lifecycle.setProps({ status: 'streaming', content: '流式片段' })
    await lifecycle.setProps({ status: 'done', content: '流式完成正文' })
    liveCopyHandlerBeforeStream!({ currentTarget: null, stopPropagation() {} })
    dispatchWithTarget(lifecycle.get('.wd-bubble__action--copy').element, 'click', null)
    dispatchWithTarget(lifecycle.get('.wd-bubble__action--copy').element, 'click', {})
    expect(lifecycleEvents, 'old handler/event across streaming content update').toEqual([])

    // 往返切换与权限恢复后的无元数据延迟事件同样被拦截
    await lifecycle.setProps({ messageId: 0 })
    await lifecycle.setProps({ messageId: '0', copyable: false, retryable: false, selectable: true })
    await lifecycle.setProps({ copyable: true, retryable: true, selectable: false })
    dispatchWithTarget(lifecycle.get('.wd-bubble__action--copy').element, 'click', null)
    dispatchWithTarget(lifecycle.get('.wd-bubble__action--retry').element, 'click', {})
    dispatchWithTarget(lifecycle.get('.wd-bubble__body').element, 'longpress', null)
    expect(lifecycleEvents, 'round-trip and permission restore without metadata').toEqual([])

    // 卸载后无论有无元数据均不触发
    const afterUnmount: string[] = []
    const unmounting = mount(WdBubble, {
      attachTo: document.body,
      props: {
        messageId: 'm-3',
        role: 'user',
        content: '原文',
        copyable: true,
        retryable: true,
        onCopy: () => afterUnmount.push('copy'),
        onRetry: () => afterUnmount.push('retry'),
        onLongpress: () => afterUnmount.push('longpress')
      }
    })
    const unmountCopy = unmounting.get('.wd-bubble__action--copy').element
    const unmountRetry = unmounting.get('.wd-bubble__action--retry').element
    const unmountBody = unmounting.get('.wd-bubble__body').element
    const unmountKey = unmountCopy.getAttribute('data-bubble-key')!
    const unmountVersion = unmountCopy.getAttribute('data-bubble-version')!
    unmounting.unmount()
    dispatchWithTarget(unmountCopy, 'click', null)
    dispatchWithTarget(unmountRetry, 'click', {})
    dispatchWithTarget(unmountBody, 'longpress', null)
    dispatchWithTarget(unmountCopy, 'click', {
      dataset: new Map([
        ['bubbleKey', unmountKey],
        ['bubbleVersion', unmountVersion]
      ])
    })
    expect(afterUnmount).toEqual([])
  })

  it('流式更新 content 时默认插槽只渲染一次且不输出回退文本节点', async () => {
    const content = ref('')
    let slotRenderCount = 0
    const wrapper = mount({
      setup: () => () =>
        h(
          WdBubble,
          { messageId: 'stream-1', role: 'assistant', status: 'streaming', content: content.value },
          {
            default: (slotProps: BubbleSlotProps) => {
              slotRenderCount += 1
              return h('text', { class: 'slot-stream' }, slotProps.content)
            }
          }
        )
    })
    expect(wrapper.find('.wd-bubble__text').exists()).toBe(false)
    expect(wrapper.findAll('.slot-stream')).toHaveLength(1)
    expect(slotRenderCount).toBe(1)

    content.value = '第1段'
    await nextTick()
    expect(wrapper.find('.wd-bubble__text').exists()).toBe(false)
    expect(wrapper.findAll('.slot-stream')).toHaveLength(1)
    expect(wrapper.get('.slot-stream').text()).toBe('第1段')
    expect(slotRenderCount).toBe(2)

    content.value = '第1段第2段'
    await nextTick()
    expect(wrapper.find('.wd-bubble__text').exists()).toBe(false)
    expect(wrapper.findAll('.slot-stream')).toHaveLength(1)
    expect(wrapper.get('.slot-stream').text()).toBe('第1段第2段')
    expect(slotRenderCount).toBe(3)
  })

  it('延迟到达的点击重新校验忙碌、权限、可复制文本和正文可见性', async () => {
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

  it('actions 插槽接管后不响应延迟到达的内置操作', async () => {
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

  it('null 正文按空串处理，X 不转义字面反斜杠', async () => {
    const wrapper = mount(WdBubble, { props: { content: null as unknown as string, copyable: true, retryable: true, status: 'error' } })
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(false)
    await wrapper.get('.wd-bubble__action--retry').trigger('click')
    expect(wrapper.emitted('retry')![0][0]).toMatchObject({ content: '' })
    const content = 'C:\\new\\note.txt\n\\\\host\\share\\'
    await wrapper.setProps({ content })
    expect(wrapper.get('.wd-bubble__text').element.textContent).toBe(content)
    await wrapper.get('.wd-bubble__action--copy').trigger('click')
    expect(wrapper.emitted('copy')![0][0]).toMatchObject({ content, text: content })
  })

  it('复用实例时按最新角色、正文和业务 ID 发事件，旧快照不变', async () => {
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

  it('pending/streaming 展示 Loading 并使用主题色与尺寸，忙碌时隐藏操作', async () => {
    const wrapper = mount(WdBubble, {
      props: { content: '部分回答', status: 'pending', copyable: true, retryable: true }
    })
    const loading = wrapper.findComponent(WdLoading)
    expect(loading.exists()).toBe(true)
    expect(loading.props('color')).toBe(lightTokens['primary-6'])
    expect(loading.props('size')).toBe(lightTokens['n-16'])
    expect(wrapper.get('.wd-bubble__status').classes()).toEqual(expect.arrayContaining(['wd-bubble__status--pending', 'wd-bubble__status--attached']))
    expect(css(wrapper.get('.wd-bubble__status').element, 'margin-top')).toBe(lightTokens['n-4'])
    expect(wrapper.get('.wd-bubble__text').text()).toBe('部分回答')
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__action--retry').exists()).toBe(false)

    await wrapper.setProps({ status: 'streaming' })
    expect(wrapper.classes()).toContain('wd-bubble--streaming')
    expect(wrapper.get('.wd-bubble__status').classes()).toContain('wd-bubble__status--streaming')
    expect(wrapper.findComponent(WdLoading).exists()).toBe(true)
    expect(wrapper.find('.wd-bubble__action--retry').exists()).toBe(false)
  })

  it('空内容 pending 仍展示正文壳与 Loading，不加正文间距', () => {
    const wrapper = mount(WdBubble, { props: { status: 'pending' } })
    expect(wrapper.find('.wd-bubble__body').exists()).toBe(true)
    const status = wrapper.get('.wd-bubble__status')
    expect(status.classes()).toContain('wd-bubble__status--pending')
    expect(status.classes()).not.toContain('wd-bubble__status--attached')
    expect(css(status.element, 'margin-top')).toBe('')
    expect(wrapper.findComponent(WdLoading).exists()).toBe(true)
  })

  it('error 展示 danger 色错误图标；空正文也渲染壳，重试只发意图事件', async () => {
    const empty = mount(WdBubble, {
      props: { role: 'assistant', status: 'error', retryable: true, messageId: 7 }
    })
    expect(empty.find('.wd-bubble__body').exists()).toBe(true)
    expect(empty.get('.wd-bubble__status').classes()).toContain('wd-bubble__status--error')
    expect(empty.get('.wd-bubble__status').classes()).not.toContain('wd-bubble__status--attached')
    const icon = empty.findComponent(WdIcon)
    expect(icon.props('name')).toBe('close-circle')
    expect(icon.props('color')).toBe(lightTokens['danger-main'])
    expect(css(empty.get('.wd-bubble__body').element, 'background-color')).toBe(normalize('background-color', 'transparent'))

    const retry = empty.get('.wd-bubble__action--retry')
    expect(css(retry.element, 'width')).toBe(lightTokens['n-32'])
    expect(css(retry.element, 'height')).toBe(lightTokens['n-32'])
    expect(css(retry.element, 'border-radius')).toBe(normalize('border-radius', lightTokens['radius-full']))
    expect(css(empty.get('.wd-bubble__actions').element, 'margin-top')).toBe(lightTokens['n-4'])
    await retry.trigger('click')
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

  it('stopped 使用次要色停止图标区分，正文仍可复制和重试', () => {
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
    const stopIcon = wrapper.findComponent(WdIcon)
    expect(stopIcon.props('name')).toBe('stop')
    expect(stopIcon.props('color')).toBe(lightTokens['text-secondary'])
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__action--copy').exists()).toBe(true)
    expect(wrapper.find('.wd-bubble__action--retry').exists()).toBe(true)
  })

  it('copyable 仅在非空非忙碌时展示，copy 携带文本且 copyText 可覆盖', async () => {
    const wrapper = mount(WdBubble, {
      props: { content: '复制我', copyable: true, messageId: 'copy-1' }
    })
    const copy = wrapper.get('.wd-bubble__action--copy')
    expect(wrapper.findComponent(WdIcon).props('color')).toBe(lightTokens['text-secondary'])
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

  it('空正文且无 copyText 时不展示复制；仅有插槽并提供 copyText 时允许复制意图', () => {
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
})

describe('Bubble 插槽、自定义样式与深色主题', () => {
  it('avatar 与 actions 插槽替换默认结构、接收作用域参数并输出主题间距', () => {
    let captured: BubbleSlotProps | undefined
    const wrapper = mount(WdBubble, {
      props: { role: 'user', content: '带头像', messageId: 0, copyable: true, retryable: true },
      slots: {
        avatar: (slotProps: BubbleSlotProps) => {
          captured = slotProps
          return h('view', { class: 'slot-avatar' }, '头像')
        },
        actions: (scope: BubbleSlotProps) => h('view', { class: 'slot-actions' }, `${scope.messageKey} · ${scope.status}`)
      }
    })
    const avatar = wrapper.get('.wd-bubble__avatar')
    expect(avatar.classes()).toEqual(expect.arrayContaining(['wd-bubble__avatar', 'wd-bubble__avatar--user']))
    expect(css(avatar.element, 'margin-left')).toBe(lightTokens['spacing-tight'])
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

    const assistant = mount(WdBubble, {
      slots: { avatar: () => h('view', '头像') }
    })
    expect(css(assistant.get('.wd-bubble__avatar').element, 'margin-right')).toBe(lightTokens['spacing-tight'])
  })

  it('自定义插槽暂时不输出节点时，不回显原文或内置操作', () => {
    const wrapper = mount(WdBubble, {
      props: { content: '未渲染的原文', status: 'error', copyable: true, retryable: true },
      slots: { default: () => null, actions: () => null }
    })
    expect(wrapper.find('.wd-bubble__text').exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__action').exists()).toBe(false)
    expect(wrapper.find('.wd-bubble__status--error').exists()).toBe(true)
  })

  it('customClass 与 customStyle 落到根节点', () => {
    const wrapper = mount(WdBubble, {
      props: { content: '外观', customClass: 'page-bubble', customStyle: 'opacity:0.5;' }
    })
    expect(wrapper.classes()).toContain('page-bubble')
    expect((wrapper.element as HTMLElement).style.opacity).toBe('0.5')
  })

  it('深色 Provider 重新解析气泡与操作图标的具体令牌值，不输出嵌套 var()', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: {
        default: () =>
          h(WdBubble, {
            role: 'user',
            content: '暗色气泡',
            copyable: true
          })
      }
    })
    const bubble = wrapper.findComponent(WdBubble)
    const body = bubble.get('.wd-bubble__body').element
    expect(css(body, 'background-color')).toBe(normalize('background-color', darkTokens['filled-content']))
    expect(css(body, 'color')).toBe(normalize('color', darkTokens['text-main']))
    expect(css(bubble.get('.wd-bubble__text').element, 'color')).toBe(normalize('color', darkTokens['text-main']))
    expect(bubble.findComponent(WdIcon).props('color')).toBe(darkTokens['text-secondary'])
    expect(bubble.html()).not.toContain('var(--wot')
  })

  it('深色 Provider 下状态色跟随暗色令牌，themeVars 覆盖保持最终优先级', () => {
    const error = mount(WdConfigProvider, {
      props: { theme: 'dark', themeVars: { filledContent: '#112233' } },
      slots: {
        default: () =>
          h(WdBubble, {
            role: 'user',
            content: '出错',
            status: 'error',
            retryable: true
          })
      }
    })
    const bubble = error.findComponent(WdBubble)
    expect(css(bubble.get('.wd-bubble__body').element, 'background-color')).toBe(normalize('background-color', '#112233'))
    const icons = bubble.findAllComponents(WdIcon)
    expect(icons.some((icon) => icon.props('name') === 'close-circle' && icon.props('color') === darkTokens['danger-main'])).toBe(true)
    expect(icons.some((icon) => icon.props('name') === 'refresh' && icon.props('color') === darkTokens['text-secondary'])).toBe(true)

    const pending = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: () => h(WdBubble, { status: 'pending' }) }
    })
    expect(pending.findComponent(WdLoading).props('color')).toBe(darkTokens['primary-6'])
  })
})

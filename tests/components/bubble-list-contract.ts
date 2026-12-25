import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, type Component } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Measurement = (rects: unknown[]) => void

const ScrollView = defineComponent({
  props: { scrollTop: Number },
  emits: ['scroll', 'touchmove', 'scrolltoupper'],
  setup(_, { slots }) {
    return () => h('div', slots.default?.())
  }
})

export function testBubbleListContract(component: Component) {
  describe('BubbleList scroll-view contract', () => {
    const messages = [
      { id: 'first', content: 'Hello' },
      { id: 'last', content: 'World' }
    ]
    let requests: Measurement[]
    let originalUni: unknown

    enableAutoUnmount(afterEach)
    beforeEach(() => {
      originalUni = Reflect.get(globalThis, 'uni')
      vi.useFakeTimers()
      requests = []
      const node = { boundingClientRect() {} }
      const query = {
        in: () => query,
        select: () => node,
        selectAll: () => node,
        exec: (callback: Measurement) => requests.push(callback)
      }
      vi.stubGlobal('uni', { ...(originalUni as object), createSelectorQuery: () => query })
    })
    afterEach(() => {
      vi.useRealTimers()
      Reflect.set(globalThis, 'uni', originalUni)
    })

    function setup(props: Record<string, unknown> = {}) {
      const wrapper = mount(component, {
        props: { items: messages, height: 100, bottomThreshold: 0, ...props },
        global: { stubs: { 'scroll-view': ScrollView, WdButton: true } },
        slots: {
          default: ({ item, index }: { item: { content: string }; index: number }) => h('span', `${index}:${item.content}`),
          empty: () => h('span', 'No messages'),
          'back-to-bottom': ({ unreadCount, scrollToBottom }: { unreadCount: number; scrollToBottom: () => void }) =>
            h('button', { onClick: scrollToBottom }, `Bottom (${unreadCount})`)
        }
      })
      return { wrapper, scroll: wrapper.getComponent(ScrollView) }
    }

    async function advance(ms = 32) {
      await vi.advanceTimersByTimeAsync(ms)
      await nextTick()
    }

    async function reply(heights: number[]) {
      const commit = requests.shift()
      expect(commit).toBeTypeOf('function')
      commit?.([{ height: 100 }, heights.map((height) => ({ height }))])
      await nextTick()
    }

    it('renders controlled content, coalesces stream updates and follows their measured height', async () => {
      const { wrapper, scroll } = setup({ streaming: true, customClass: 'chat', customStyle: 'width:90%;' })
      expect(wrapper.classes()).toContain('chat')
      expect(wrapper.attributes('style')).toContain('height: 100px')
      expect(wrapper.text()).toContain('0:Hello')
      await wrapper.setProps({ items: [messages[0], { ...messages[1], content: 'Chunk' }] })
      await wrapper.setProps({ items: [messages[0], { ...messages[1], content: 'Latest chunk' }] })
      await advance(31)
      expect(requests).toHaveLength(0)
      await advance(1)
      expect(requests).toHaveLength(1)
      await reply([120, 200])
      expect(scroll.props('scrollTop')).toBe(220)
      expect(wrapper.text()).toContain('1:Latest chunk')
      expect(wrapper.emitted('follow-change')).toBeUndefined()
    })

    it('pauses on user movement, maintains the prepend anchor, and counts only appended items', async () => {
      const { wrapper, scroll } = setup()
      await advance()
      await reply([120, 160])
      scroll.vm.$emit('scroll', { detail: { scrollTop: 180 } })
      scroll.vm.$emit('touchmove')
      scroll.vm.$emit('scroll', { detail: { scrollTop: 54 } })
      await nextTick()
      expect(wrapper.emitted('follow-change')).toEqual([[{ following: false, unreadCount: 0 }]])
      await wrapper.setProps({ items: [{ id: 'old', content: 'History' }, ...messages, { id: 'new', content: 'New' }] })
      await advance()
      await reply([70, 120, 160, 45])
      expect(scroll.props('scrollTop')).toBe(124)
      expect(wrapper.get('button').text()).toBe('Bottom (1)')
      await wrapper.get('button').trigger('click')
      await advance()
      await reply([70, 120, 160, 45])
      expect(scroll.props('scrollTop')).toBe(295)
      expect(wrapper.find('button').exists()).toBe(false)
      expect(wrapper.emitted('follow-change')?.at(-1)).toEqual([{ following: true, unreadCount: 0 }])
      scroll.vm.$emit('scrolltoupper')
      expect(wrapper.emitted('reach-top')).toHaveLength(1)
    })

    it('ignores measurements after stop, session switch, clear, and unmount', async () => {
      const { wrapper, scroll } = setup({ streaming: true, sessionId: 'first' })
      await advance()
      await wrapper.setProps({ streaming: false })
      await reply([480, 480])
      expect(scroll.props('scrollTop')).toBe(0)
      await advance()
      await wrapper.setProps({ sessionId: 'second' })
      await reply([480, 480])
      expect(scroll.props('scrollTop')).toBe(0)
      await advance()
      await wrapper.setProps({ items: [] })
      await reply([480, 480])
      expect(wrapper.text()).toBe('No messages')
      await advance()
      wrapper.unmount()
      await reply([])
      expect(wrapper.emitted('follow-change')).toBeUndefined()
    })

    it('accepts an explicit late resize and rejects an older out-of-order result', async () => {
      const { wrapper, scroll } = setup()
      await advance()
      await reply([150, 160])
      const exposed = wrapper.vm as unknown as { refreshLayout: () => void }
      exposed.refreshLayout()
      await advance()
      const older = requests.shift()
      expect(older).toBeTypeOf('function')
      exposed.refreshLayout()
      await advance()
      await reply([150, 260])
      expect(scroll.props('scrollTop')).toBe(310)
      older?.([{ height: 100 }, [{ height: 110 }, { height: 120 }]])
      await nextTick()
      expect(scroll.props('scrollTop')).toBe(310)
    })
  })
}

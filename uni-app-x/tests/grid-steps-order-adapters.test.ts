import { afterEach, describe, expect, it, vi } from 'vitest'
import { type ComponentInternalInstance, createTextVNode, defineComponent, getCurrentInstance, h, nextTick, ref } from 'vue'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import * as gridElement from '../uni_modules/wot-ui-x/components/wd-grid/order'
import * as gridVNode from '../uni_modules/wot-ui-x/components/wd-grid/order-vnode'
import * as stepsElement from '../uni_modules/wot-ui-x/components/wd-steps/order'
import * as stepsVNode from '../uni_modules/wot-ui-x/components/wd-steps/order-vnode'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})

// 单独验证平台适配器输入/输出；平台组件集成另由 grid-order / steps-order 验证。
for (const [name, element, vnode] of [
  ['Grid', gridElement, gridVNode],
  ['Steps', stepsElement, stepsVNode]
] as const) {
  describe(`${name} 顺序适配器契约`, () => {
    it('元素读取保持深度优先，支持 getAttribute 与 ArrayLike children', () => {
      const tree = {
        id: 'root',
        children: {
          0: { getAttribute: (key: string) => (key === 'id' ? 'a' : null), children: [] },
          1: { id: '', children: [{ id: 'b', children: [] }] },
          2: { children: [] },
          length: 3
        }
      }
      expect(element.readElementOrder(tree)).toEqual(['root', 'a', 'b'])
      expect(element.readElementOrder(null)).toBeNull()
      expect(element.readElementOrder({ children: [] })).toEqual([])
    })

    it('真实已渲染 VNode 穿过包装组件，忽略文本并跟随 keyed 重排', async () => {
      const ids = ref(['a', 'b'])
      let instance: ComponentInternalInstance | null = null
      const Shell = defineComponent({
        setup:
          (_, { slots }) =>
          () =>
            h('div', slots.default?.())
      })
      mount(
        defineComponent({
          setup() {
            instance = getCurrentInstance()
            return () =>
              h('div', { id: 'root' }, [
                createTextVNode('说明'),
                h(Shell, null, { default: () => ids.value.map((id) => h('span', { key: id, id })) })
              ])
          }
        })
      )
      expect(vnode.readVNodeOrder(instance)).toEqual(['root', 'a', 'b'])
      ids.value = ['b', 'a']
      await nextTick()
      expect(vnode.readVNodeOrder(instance)).toEqual(['root', 'b', 'a'])
      expect(vnode.readVNodeOrder(null)).toBeNull()
    })

    it('观察嵌套子节点增删；样式变化和停止观察后不再通知', async () => {
      let instance: ComponentInternalInstance | null = null
      const wrapper = mount(
        defineComponent({
          setup() {
            instance = getCurrentInstance()
            return () => h('div', [h('section')])
          }
        })
      )
      const notify = vi.fn()
      const stop = vnode.observeVNodeOrder(instance, notify)
      wrapper.get('section').element.appendChild(document.createElement('span'))
      await Promise.resolve()
      expect(notify).toHaveBeenCalledTimes(1)
      wrapper.element.setAttribute('style', 'color:red')
      await Promise.resolve()
      expect(notify).toHaveBeenCalledTimes(1)
      stop()
      wrapper.get('section').element.replaceChildren()
      await Promise.resolve()
      expect(notify).toHaveBeenCalledTimes(1)
    })

    it('未挂载或缺少浏览器观察 API 时返回可安全重复调用的清理器', () => {
      const notify = vi.fn()
      vnode.observeVNodeOrder(null, notify)()
      let instance: ComponentInternalInstance | null = null
      mount(
        defineComponent({
          setup() {
            instance = getCurrentInstance()
            return () => h('div')
          }
        })
      )
      vi.stubGlobal('MutationObserver', undefined)
      const stop = vnode.observeVNodeOrder(instance, notify)
      stop()
      stop()
      vi.stubGlobal('Node', undefined)
      vnode.observeVNodeOrder(instance, notify)()
      expect(notify).not.toHaveBeenCalled()
    })
  })
}

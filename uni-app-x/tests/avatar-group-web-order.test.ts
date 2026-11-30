import { describe, expect, it, vi } from 'vitest'
import { h, type ComponentInternalInstance } from 'vue'
import { observeVNodeOrder, readVNodeOrder } from '../uni_modules/wot-ui-x/components/wd-avatar-group/order-vnode'

describe('AvatarGroup Web 插槽独立更新', () => {
  it('纯 DOM 移动通知读取最新 VNode，样式变化不触发，卸载停止观察', async () => {
    const root = document.createElement('div')
    const first = document.createElement('div')
    const second = document.createElement('div')
    root.append(first, second)
    const tree = h('view', [h('view', { id: 'A' }), h('view', { id: 'B' })])
    tree.el = root
    const instance = { subTree: tree } as ComponentInternalInstance
    const notify = vi.fn(() => readVNodeOrder(instance))
    const stop = observeVNodeOrder(instance, notify)
    try {
      // 模拟 uni-view 自己更新插槽：父组件和成员没有重新执行更新钩子。
      tree.children = [h('view', { id: 'B' }), h('view', { id: 'A' })]
      root.insertBefore(second, first)
      await Promise.resolve()
      expect(notify).toHaveBeenCalledTimes(1)
      expect(notify).toHaveLastReturnedWith(['B', 'A'])
      first.style.width = '0px'
      await Promise.resolve()
      expect(notify).toHaveBeenCalledTimes(1)
      stop()
      root.append(second)
      await Promise.resolve()
      expect(notify).toHaveBeenCalledTimes(1)
    } finally {
      stop()
    }
  })
})

import { flushPromises, mount } from '@vue/test-utils'
import WdSidebar from '@/uni_modules/wot-ui/components/wd-sidebar/wd-sidebar.vue'
import WdSidebarItem from '@/uni_modules/wot-ui/components/wd-sidebar-item/wd-sidebar-item.vue'
import { describe, expect, test, vi } from 'vitest'
import { nextTick, ref } from 'vue'

function deferred() {
  let resolve!: (value: boolean) => void
  const promise = new Promise<boolean>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('Sidebar 异步切换', () => {
  function mountSidebar() {
    const beforeChange = vi.fn((): boolean | Promise<boolean> => true)
    const wrapper = mount({
      components: { WdSidebar, WdSidebarItem },
      setup: () => ({ beforeChange }),
      data: () => ({ active: 0 as number | string }),
      template: `
        <wd-sidebar v-model="active" :before-change="beforeChange">
          <wd-sidebar-item :value="0" label="全部" />
          <wd-sidebar-item :value="1" label="推荐" />
          <wd-sidebar-item value="new" label="新品" />
          <wd-sidebar-item :value="3" label="禁用" disabled />
        </wd-sidebar>
      `
    })
    const sidebar = wrapper.findComponent(WdSidebar)
    const click = (index: number) => wrapper.findAll('.wd-sidebar-item')[index].trigger('click')
    function expectSelection(active: number | string, changes: { value: number | string; label: string }[]) {
      expect(wrapper.vm.active).toBe(active)
      expect(sidebar.emitted('update:modelValue') ?? []).toEqual(changes.map(({ value }) => [value]))
      expect(sidebar.emitted('change') ?? []).toEqual(changes.map((change) => [change]))
    }
    return { wrapper, beforeChange, click, expectSelection }
  }

  test.each([
    { mode: 'change 回写', binding: ':model-value="active" @change="active = $event.value"', target: 2, expected: 2, values: [1, 2] },
    { mode: 'v-model 回写', binding: 'v-model="active"', target: 2, expected: 2, values: [1, 2] },
    { mode: '原值回写', target: 2, expected: 2, values: [1, 2] },
    { mode: '转换类型', target: 2, expected: '1', values: [1] },
    { mode: '稍后外部更新', target: 2, expected: 1, values: [1] },
    { mode: '重复点击同一项', target: 1, expected: 1, values: [1, 1] }
  ])('同一轮内先同步放行再异步确认，$mode', async ({ mode, binding, target, expected, values }) => {
    const active = ref<number | string>(0)
    const pending = deferred()
    const beforeChange = vi.fn((): boolean | Promise<boolean> => pending.promise).mockReturnValueOnce(true)
    function update(value: number) {
      if (mode !== '稍后外部更新') {
        active.value = mode === '转换类型' ? String(value) : value
      }
    }
    const wrapper = mount({
      components: { WdSidebar, WdSidebarItem },
      setup: () => ({ active, beforeChange, update }),
      template: `
        <wd-sidebar ${binding ?? ':model-value="active" @update:model-value="update"'} :before-change="beforeChange">
          <wd-sidebar-item :value="0" label="A" />
          <wd-sidebar-item :value="1" label="B" />
          <wd-sidebar-item :value="2" label="C" />
        </wd-sidebar>
      `
    })
    await flushPromises()
    const parent = wrapper.findComponent(WdSidebar)
    const items = wrapper.findAll('.wd-sidebar-item')
    await Promise.all([items[1].trigger('click'), items[target].trigger('click')])
    expect(beforeChange.mock.calls).toEqual([[1], [target]])
    expect(parent.emitted('update:modelValue')).toEqual([[1]])
    if (binding) expect(parent.props('modelValue')).toBe(1)
    if (mode === '稍后外部更新') {
      active.value = 1
      await nextTick()
    }
    pending.resolve(true)
    await flushPromises()

    expect(active.value).toBe(expected)
    expect(parent.emitted('update:modelValue')).toEqual(values.map((value) => [value]))
    expect(parent.emitted('change')).toEqual(values.map((value) => [{ value, label: value === 1 ? 'B' : 'C' }]))
    wrapper.unmount()
  })

  test.each(['先', '后'])('旧请求%s完成时只提交最新点击', async (order) => {
    const { beforeChange, click, expectSelection } = mountSidebar()
    const first = deferred()
    const second = deferred()
    beforeChange.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    await click(1)
    await click(2)
    expect(beforeChange.mock.calls).toEqual([[1], ['new']])
    if (order === '先') {
      first.resolve(true)
      await flushPromises()
      expectSelection(0, [])
    }
    second.resolve(true)
    await flushPromises()
    if (order === '后') {
      first.resolve(true)
      await flushPromises()
    }
    expectSelection('new', [{ value: 'new', label: '新品' }])
  })

  test.each(['false', 'resolve(false)', 'reject'])('新请求被 %s 阻止时不会恢复旧请求', async (mode) => {
    const { beforeChange, click, expectSelection } = mountSidebar()
    const first = deferred()
    beforeChange.mockReturnValueOnce(first.promise).mockImplementationOnce(() => {
      if (mode === 'reject') return Promise.reject(new Error('denied'))
      return mode === 'false' ? false : Promise.resolve(false)
    })
    await click(1)
    await click(2)
    first.resolve(true)
    await flushPromises()
    expectSelection(0, [])
  })

  test('父级在同一轮更新中改值又恢复，子组件未收到变化时保留待确认的切换', async () => {
    const { wrapper, beforeChange, click, expectSelection } = mountSidebar()
    const pending = deferred()
    beforeChange.mockReturnValueOnce(pending.promise)
    await click(1)
    await Promise.all([wrapper.setData({ active: 1 }), wrapper.setData({ active: 0 })])
    pending.resolve(true)
    await flushPromises()
    expectSelection(1, [{ value: 1, label: '推荐' }])
  })

  test.each(['new', 0])('父级更新后最终值为 %s，旧请求不会覆盖选中值', async (active) => {
    const { wrapper, beforeChange, click, expectSelection } = mountSidebar()
    const first = deferred()
    beforeChange.mockReturnValueOnce(first.promise)
    await click(1)
    await wrapper.setData({ active: 'new' })
    if (active === 0) await wrapper.setData({ active })
    first.resolve(true)
    await flushPromises()
    expectSelection(active, [])
  })

  test('点击当前项仍逐次确认并派发事件，之前的异步结果失效', async () => {
    const { beforeChange, click, expectSelection } = mountSidebar()
    const first = deferred()
    beforeChange.mockReturnValueOnce(first.promise)
    await click(1)
    await click(0)
    await click(0)
    first.resolve(true)
    await flushPromises()
    expect(beforeChange.mock.calls).toEqual([[1], [0], [0]])
    const current = { value: 0, label: '全部' }
    expectSelection(0, [current, current])
  })

  test('点击禁用项不发起新请求，也不取消待确认的切换', async () => {
    const { beforeChange, click, expectSelection } = mountSidebar()
    const first = deferred()
    beforeChange.mockReturnValueOnce(first.promise)
    await click(1)
    await click(3)
    first.resolve(true)
    await flushPromises()
    expect(beforeChange.mock.calls).toEqual([[1]])
    expectSelection(1, [{ value: 1, label: '推荐' }])
  })
})

describe('侧边栏组件', () => {
  describe('WdSidebar 组件', () => {
    test('基本渲染', async () => {
      const wrapper = mount(WdSidebar)
      expect(wrapper.classes()).toContain('wd-sidebar')
    })

    test('自定义样式', async () => {
      const wrapper = mount(WdSidebar, {
        props: {
          customClass: 'custom-sidebar',
          customStyle: 'background: red;'
        }
      })
      expect(wrapper.classes()).toContain('custom-sidebar')
      expect(wrapper.attributes('style')).toBe('background: red;')
    })

    test('自定义内容', async () => {
      const wrapper = mount(WdSidebar, {
        slots: {
          default: '<div class="custom-content">自定义内容</div>'
        }
      })
      expect(wrapper.find('.custom-content').exists()).toBeTruthy()
      expect(wrapper.find('.custom-content').text()).toBe('自定义内容')
    })

    test('触发更新事件', async () => {
      const wrapper = mount(WdSidebar)

      // 手动调用 setChange 方法
      await (wrapper.vm as any).setChange(2, '选项3')

      // 验证事件
      const emitted = wrapper.emitted() as Record<string, any[]>
      expect(emitted['update:modelValue']).toBeTruthy()
      expect(emitted['update:modelValue'][0]).toEqual([2])
      expect(emitted['change']).toBeTruthy()
      expect(emitted['change'][0][0]).toEqual({ value: 2, label: '选项3' })
    })

    test('使用 beforeChange 钩子', async () => {
      const beforeChange = vi.fn((value: number | string) => value === 2)

      const wrapper = mount(WdSidebar, {
        props: {
          beforeChange
        }
      })

      // 手动调用 setChange 方法
      await (wrapper.vm as any).setChange(2, '选项3')

      // 验证 beforeChange 被调用
      expect(beforeChange).toHaveBeenCalled()
      expect(beforeChange).toHaveBeenCalledWith(2)

      // 验证事件
      const emitted = wrapper.emitted() as Record<string, any[]>
      expect(emitted['update:modelValue']).toBeTruthy()
      expect(emitted['update:modelValue'][0]).toEqual([2])
    })
  })

  describe('WdSidebar 和 WdSidebarItem 组合使用', () => {
    test('渲染侧边栏和侧边栏项', () => {
      // 创建一个简化版的 SidebarItem 组件
      const MockSidebarItem = {
        name: 'WdSidebarItem',
        template: `
          <div class="wd-sidebar-item">
            {{ label }}
          </div>
        `,
        props: {
          label: String,
          value: [Number, String],
          disabled: Boolean
        }
      }

      const wrapper = mount(WdSidebar, {
        props: {
          modelValue: 1
        },
        slots: {
          default: `
            <mock-sidebar-item label="选项1" :value="0"></mock-sidebar-item>
            <mock-sidebar-item label="选项2" :value="1"></mock-sidebar-item>
            <mock-sidebar-item label="选项3" :value="2"></mock-sidebar-item>
          `
        },
        global: {
          components: {
            MockSidebarItem
          }
        }
      })

      // 检查侧边栏是否存在
      expect(wrapper.classes()).toContain('wd-sidebar')

      // 检查侧边栏项是否存在
      const items = wrapper.findAll('.wd-sidebar-item')
      expect(items.length).toBe(3)

      // 检查标签文本
      expect(items[0].text()).toBe('选项1')
      expect(items[1].text()).toBe('选项2')
      expect(items[2].text()).toBe('选项3')
    })
  })
})

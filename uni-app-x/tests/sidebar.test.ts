import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdSidebar from '../uni_modules/wot-ui-x/components/wd-sidebar/wd-sidebar.vue'
import WdSidebarItem from '../uni_modules/wot-ui-x/components/wd-sidebar-item/wd-sidebar-item.vue'

enableAutoUnmount(afterEach)

interface Item {
  id: string
  value: number | string
  label: string
  disabled?: boolean
}

async function flush() {
  for (let index = 0; index < 6; index++) await nextTick()
}

function mountSidebar(options: { modelValue?: number | string; items?: Item[]; beforeChange?: (value: number | string) => unknown }) {
  const items = ref<Item[]>(
    options.items || [
      { id: 'a', value: 0, label: '标签一' },
      { id: 'b', value: 1, label: '标签二' },
      { id: 'c', value: 2, label: '标签三' }
    ]
  )
  const order: string[] = []
  const wrapper = mount(WdSidebar, {
    props: {
      modelValue: options.modelValue === undefined ? 0 : options.modelValue,
      beforeChange: options.beforeChange as never,
      'onUpdate:modelValue': (value: number | string) => order.push('update:' + String(value)),
      onChange: (payload: { value: number | string; label: string }) => order.push('change:' + String(payload.value))
    },
    slots: {
      default: () => items.value.map((item) => h(WdSidebarItem, { key: item.id, value: item.value, label: item.label, disabled: item.disabled }))
    },
    global: { config: { warnHandler: () => {} } }
  })
  return { items, wrapper, order }
}

function itemAt(wrapper: ReturnType<typeof mountSidebar>['wrapper'], index: number) {
  const items = wrapper.findAll('.wd-sidebar-item')
  expect(items.length).toBeGreaterThan(index)
  return items[index]
}

function activeIndexes(wrapper: ReturnType<typeof mountSidebar>['wrapper']): number[] {
  const result: number[] = []
  wrapper.findAll('.wd-sidebar-item').forEach((item, index) => {
    if (item.classes().includes('wd-sidebar-item--active')) result.push(index)
  })
  return result
}

/** 创建一个可由测试决定何时完成的外部 Promise。 */
function deferred() {
  let resolve!: (value: boolean) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<boolean>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('Sidebar 选中身份与事件顺序', () => {
  it('modelValue 默认 0，按 value 严格相等选中', async () => {
    const { wrapper } = mountSidebar({})
    await flush()
    expect(activeIndexes(wrapper)).toEqual([0])
  })

  it('严格区分数字 0 与字符串 0', async () => {
    const { wrapper } = mountSidebar({ items: [{ id: 'a', value: 0, label: '零' }], modelValue: '0' })
    await flush()
    expect(activeIndexes(wrapper)).toEqual([])
    await wrapper.setProps({ modelValue: 0 })
    await flush()
    expect(activeIndexes(wrapper)).toEqual([0])

    const stringItem = mountSidebar({ items: [{ id: 'a', value: '0', label: '零' }], modelValue: 0 })
    await flush()
    expect(activeIndexes(stringItem.wrapper)).toEqual([])
    await stringItem.wrapper.setProps({ modelValue: '0' })
    await flush()
    expect(activeIndexes(stringItem.wrapper)).toEqual([0])
  })

  it('先发 update:modelValue，再发 change({value,label})', async () => {
    const { wrapper, order } = mountSidebar({})
    await flush()
    await itemAt(wrapper, 2).trigger('click')
    expect(order).toEqual(['update:2', 'change:2'])
    expect(wrapper.emitted('change')?.at(-1)).toEqual([{ value: 2, label: '标签三' }])
  })

  it('点击当前项同样经过拦截并发出两个事件，不被去重', async () => {
    const { wrapper, order } = mountSidebar({ modelValue: 0 })
    await flush()
    await itemAt(wrapper, 0).trigger('click')
    expect(order).toEqual(['update:0', 'change:0'])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0])
  })

  it('禁用项不经过拦截、不发事件', async () => {
    const beforeChange = vi.fn(() => true)
    const { wrapper, order } = mountSidebar({
      items: [
        { id: 'a', value: 0, label: 'A' },
        { id: 'b', value: 1, label: 'B', disabled: true }
      ],
      beforeChange
    })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    expect(beforeChange).not.toHaveBeenCalled()
    expect(order).toEqual([])
  })
})

describe('Sidebar beforeChange 同步与异步拦截', () => {
  it('同步真值通过，假值与无返回值拒绝', async () => {
    const allowed = mountSidebar({ beforeChange: () => true })
    await flush()
    await itemAt(allowed.wrapper, 1).trigger('click')
    expect(allowed.order).toEqual(['update:1', 'change:1'])

    const denied = mountSidebar({ beforeChange: () => false })
    await flush()
    await itemAt(denied.wrapper, 1).trigger('click')
    expect(denied.order).toEqual([])

    const empty = mountSidebar({ beforeChange: () => undefined })
    await flush()
    await itemAt(empty.wrapper, 1).trigger('click')
    expect(empty.order).toEqual([])
  })

  it('未提供 beforeChange 时直接通过', async () => {
    const { wrapper, order } = mountSidebar({})
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    expect(order).toEqual(['update:1', 'change:1'])
  })

  it('同步抛错按拒绝处理，不穿出点击链', async () => {
    const { wrapper, order } = mountSidebar({
      beforeChange: () => {
        throw new Error('boom')
      }
    })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    expect(order).toEqual([])
  })

  it('异步 resolve(true) 通过，resolve(false) 与 reject 拒绝', async () => {
    const accepted = deferred()
    const first = mountSidebar({ beforeChange: () => accepted.promise })
    await flush()
    await itemAt(first.wrapper, 1).trigger('click')
    expect(first.order).toEqual([])
    accepted.resolve(true)
    await flush()
    expect(first.order).toEqual(['update:1', 'change:1'])

    const denied = deferred()
    const second = mountSidebar({ beforeChange: () => denied.promise })
    await flush()
    await itemAt(second.wrapper, 1).trigger('click')
    denied.resolve(false)
    await flush()
    expect(second.order).toEqual([])

    const rejected = deferred()
    const third = mountSidebar({ beforeChange: () => rejected.promise })
    await flush()
    await itemAt(third.wrapper, 1).trigger('click')
    rejected.reject(new Error('nope'))
    await flush()
    expect(third.order).toEqual([])
  })

  it('只有最新请求可以提交，迟到结果被丢弃', async () => {
    const requests: ReturnType<typeof deferred>[] = []
    const { wrapper, order } = mountSidebar({
      beforeChange: () => {
        const request = deferred()
        requests.push(request)
        return request.promise
      }
    })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    await itemAt(wrapper, 2).trigger('click')
    expect(requests).toHaveLength(2)

    requests[0].resolve(true)
    await flush()
    expect(order).toEqual([])

    requests[1].resolve(true)
    await flush()
    expect(order).toEqual(['update:2', 'change:2'])
  })

  it('等待期间父 model 被外部更新时不再提交', async () => {
    const request = deferred()
    const { wrapper, order } = mountSidebar({ beforeChange: () => request.promise })
    await flush()
    await itemAt(wrapper, 2).trigger('click')
    await wrapper.setProps({ modelValue: 1 })
    request.resolve(true)
    await flush()
    expect(order).toEqual([])
    expect(activeIndexes(wrapper)).toEqual([1])
  })

  it('等待期间目标被禁用或移除时不再提交', async () => {
    const disabledRequest = deferred()
    const disabled = mountSidebar({
      items: [
        { id: 'a', value: 0, label: 'A' },
        { id: 'b', value: 1, label: 'B' }
      ],
      beforeChange: () => disabledRequest.promise
    })
    await flush()
    await itemAt(disabled.wrapper, 1).trigger('click')
    disabled.items.value = [
      { id: 'a', value: 0, label: 'A' },
      { id: 'b', value: 1, label: 'B', disabled: true }
    ]
    await flush()
    disabledRequest.resolve(true)
    await flush()
    expect(disabled.order).toEqual([])

    const removedRequest = deferred()
    const removed = mountSidebar({
      items: [
        { id: 'a', value: 0, label: 'A' },
        { id: 'b', value: 1, label: 'B' }
      ],
      beforeChange: () => removedRequest.promise
    })
    await flush()
    await itemAt(removed.wrapper, 1).trigger('click')
    removed.items.value = [{ id: 'a', value: 0, label: 'A' }]
    await flush()
    removedRequest.resolve(true)
    await flush()
    expect(removed.order).toEqual([])
  })

  it('卸载后迟到结果不写状态、不发事件', async () => {
    const request = deferred()
    const { wrapper, order } = mountSidebar({ beforeChange: () => request.promise })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    wrapper.unmount()
    request.resolve(true)
    await flush()
    expect(order).toEqual([])
  })
})

describe('Sidebar 嵌套与独立使用', () => {
  it('嵌套 Sidebar 只向最近的父级提交', async () => {
    const outerOrder: string[] = []
    const innerOrder: string[] = []
    const outer = mount(WdSidebar, {
      props: {
        modelValue: 0,
        'onUpdate:modelValue': (value: number | string) => outerOrder.push(String(value)),
        onChange: (payload: { value: number | string }) => outerOrder.push('change:' + String(payload.value))
      },
      slots: {
        default: () => [
          h(WdSidebarItem, { key: 'o1', value: 0, label: '外一' }),
          h(WdSidebarItem, { key: 'o2', value: 1, label: '外二' }),
          h(
            WdSidebar,
            {
              key: 'inner',
              modelValue: 10,
              'onUpdate:modelValue': (value: number | string) => innerOrder.push(String(value)),
              onChange: (payload: { value: number | string }) => innerOrder.push('change:' + String(payload.value))
            },
            { default: () => [h(WdSidebarItem, { key: 'i1', value: 10, label: '内一' }), h(WdSidebarItem, { key: 'i2', value: 11, label: '内二' })] }
          )
        ]
      },
      global: { config: { warnHandler: () => {} } }
    })
    await flush()
    const innerItem = outer.findAll('.wd-sidebar').at(-1)!.findAll('.wd-sidebar-item')[1]
    await innerItem.trigger('click')
    expect(innerOrder).toEqual(['11', 'change:11'])
    expect(outerOrder).toEqual([])
  })
})

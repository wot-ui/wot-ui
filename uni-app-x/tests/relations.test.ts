import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, type InjectionKey, type Ref } from 'vue'
import { createChildCollection } from '../uni_modules/wot-ui-x/common/child-collection'
import { useChildren, type ChildrenContext } from '../uni_modules/wot-ui-x/composables/use-children'
import { useParent } from '../uni_modules/wot-ui-x/composables/use-parent'

enableAutoUnmount(afterEach)
type Entry = { id: string; read: () => string; validate: () => boolean }
type Context = { label: Ref<string>; select: (id: string) => void }
const key: InjectionKey<ChildrenContext<Context, Entry>> = Symbol('relation-test')

describe('显式子项集合', () => {
  it('拒绝重复身份；旧清理函数不会移除同 ID 的新实例', () => {
    const collection = createChildCollection<{ id: string }>()
    const old = { id: 'A' }
    const remove = collection.register(old)
    expect(() => collection.register({ id: 'A' })).toThrow('重复注册')
    remove()
    const replacement = { id: 'A' }
    collection.register(replacement)
    remove()
    expect(collection.snapshot()).toEqual([replacement])
    expect(collection.snapshot()[0]).toBe(replacement)
  })
  it('同一描述对象重新注册后，旧注销函数仍然只执行一次', () => {
    const collection = createChildCollection<{ id: string }>()
    const entry = { id: 'A' }
    const remove = collection.register(entry)
    remove()
    const removeAgain = collection.register(entry)
    remove()
    expect(collection.snapshot()).toEqual([entry])
    removeAgain()
    expect(collection.snapshot()).toEqual([])
  })
  it('取消订阅及销毁后不再通知；迟到的注册和清理不复活集合', () => {
    const collection = createChildCollection<{ id: string }>()
    const listener = vi.fn()
    const stop = collection.subscribe(listener)
    const remove = collection.register({ id: 'A' })
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
    collection.notify()
    expect(listener).toHaveBeenCalledTimes(1)
    collection.subscribe(listener)
    collection.dispose()
    remove()
    collection.register({ id: 'B' })()
    collection.notify()
    collection.dispose()
    expect(collection.snapshot()).toEqual([])
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

function fixture() {
  const label = ref('父状态')
  const text = ref('有效')
  const items = ref(['A', 'B'])
  const attached = ref(true)
  const select = vi.fn()
  const groups = new Map<string, ReturnType<typeof useChildren<Context, Entry>>>()
  const updates = vi.fn()
  const Shell = defineComponent({
    setup:
      (_, { slots }) =>
      () =>
        h('section', slots.default?.())
  })
  const Child = defineComponent({
    props: { id: { type: String, required: true }, text: { type: String, required: true } },
    setup(props) {
      const parent = useParent(key, { id: props.id, read: () => props.text, validate: () => props.text.length > 0 })
      return () => h('button', { 'data-id': props.id, onClick: () => parent?.select(props.id) }, (parent?.label.value ?? '独立') + props.text)
    }
  })
  const Group = defineComponent({
    props: { id: { type: String, required: true } },
    setup(props, { slots }) {
      const collection = createChildCollection<Entry>()
      collection.subscribe(updates)
      const api = useChildren(key, { label: props.id === 'outer' ? label : ref(props.id), select }, collection)
      groups.set(props.id, api)
      return () => h('div', { 'data-group': props.id }, [h('span', { class: 'count' }, api.members.value.length), slots.default?.()])
    }
  })
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          'main',
          attached.value
            ? [
                h(
                  Group,
                  { id: 'outer' },
                  {
                    default: () => [
                      h(Shell, {}, { default: () => items.value.map((id) => h(Child, { key: id, id, text: text.value })) }),
                      h(Group, { id: 'inner' }, { default: () => h(Child, { id: 'C', text: text.value }) })
                    ]
                  }
                ),
                h(Group, { id: 'sibling' }, { default: () => h(Child, { id: 'D', text: text.value }) })
              ]
            : []
        )
    })
  )
  return { wrapper, label, text, items, attached, select, groups, updates, Child }
}
async function settle() {
  for (let i = 0; i < 5; i++) await nextTick()
}

describe('父子通信契约（Vue/jsdom，不代表 Vapor）', () => {
  it('穿过组件包装与插槽，父状态响应更新，子项可调用父方法', async () => {
    const f = fixture()
    await settle()
    expect(f.groups.get('outer')!.members.value.map((entry) => entry.id)).toEqual(['A', 'B'])
    f.label.value = '更新'
    await settle()
    expect(f.wrapper.get('[data-id="A"]').text()).toBe('更新有效')
    await f.wrapper.get('[data-id="B"]').trigger('click')
    expect(f.select).toHaveBeenCalledWith('B')
  })
  it('父级读取子项最新数据并调用校验方法，不保存组件实例', async () => {
    const f = fixture()
    await settle()
    const entry = f.groups.get('outer')!.members.value[0]
    expect(entry.read()).toBe('有效')
    expect(entry.validate()).toBe(true)
    f.text.value = ''
    await settle()
    expect(entry.read()).toBe('')
    expect(entry.validate()).toBe(false)
    const count = f.updates.mock.calls.length
    await settle()
    expect(f.updates).toHaveBeenCalledTimes(count)
  })
  it('嵌套就近注入，同级父组件互不串组', async () => {
    const f = fixture()
    await settle()
    expect(f.groups.get('inner')!.members.value.map((entry) => entry.id)).toEqual(['C'])
    expect(f.groups.get('sibling')!.members.value.map((entry) => entry.id)).toEqual(['D'])
    expect(f.wrapper.get('[data-id="C"]').text()).toBe('inner有效')
    expect(f.wrapper.get('[data-id="D"]').text()).toBe('sibling有效')
  })
  it('删除、插入及整组重建清理旧成员，不把注册顺序当作渲染顺序', async () => {
    const f = fixture()
    await settle()
    const first = f.groups.get('outer')!
    f.items.value = ['B', 'A']
    await settle()
    expect(f.wrapper.findAll('[data-group="outer"] > section button').map((node) => node.attributes('data-id'))).toEqual(['B', 'A'])
    // 集合只保证成员身份；有序组件必须另行使用元素顺序适配器。
    expect(first.members.value.map((entry) => entry.id)).toEqual(['A', 'B'])
    f.items.value = ['E', 'B']
    await settle()
    expect(new Set(first.members.value.map((entry) => entry.id))).toEqual(new Set(['B', 'E']))
    f.attached.value = false
    await settle()
    expect(first.members.value).toEqual([])
    f.attached.value = true
    await settle()
    expect(f.groups.get('outer')).not.toBe(first)
    expect(f.groups.get('outer')!.members.value.map((entry) => entry.id)).toEqual(['E', 'B'])
    expect(first.members.value).toEqual([])
  })
  it('无父级时返回 null，独立子组件可自行决定降级行为', async () => {
    const f = fixture()
    const child = mount(f.Child, { props: { id: 'alone', text: '内容' } })
    expect(child.text()).toBe('独立内容')
    await child.trigger('click')
    expect(f.select).not.toHaveBeenCalled()
  })
})
